import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { expect, it } from "vitest";

const entry = readFileSync("index.js", "utf8");
const previews = ["1", "account", "dashboard", "ledger", "tabs"];

it.each(previews)("starts %s outside Router and excludes Firebase initialization and data access from its local runtime imports", flag => {
  const visited = new Set();
  function walk(spec, parent) {
    expect(spec).not.toMatch(/^(firebase|@firebase|expo-router)(\/|$)/);
    if (!spec.startsWith(".") && !spec.startsWith("@/")) return;
    const base = spec.startsWith("@/") ? resolve(spec.slice(2)) : resolve(parent, spec);
    if (/\.(png|jpg|ttf)$/.test(base)) return;
    if (base.endsWith(".json")) {
      expect(spec).toBe("./currency-codes.json");
      const entries = Object.entries(JSON.parse(readFileSync(base, "utf8")));
      expect(entries).toHaveLength(20);
      expect(entries.every(([code, digits]) => /^[A-Z]{3}$/.test(code) && digits === 2)).toBe(true);
      return;
    }
    const file = [".ts", ".tsx", ".js", "/index.ts", "/index.tsx"].map(ext => base + ext).find(existsSync);
    expect(file, spec).toBeDefined();
    if (visited.has(file)) return;
    visited.add(file);
    const js = ts.transpileModule(readFileSync(file, "utf8"), { fileName: file, compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
    } }).outputText;
    // Reporting checks instanceof Timestamp. The SDK value type alone does not start a client.
    if (file.endsWith("transaction-statistics.ts")) {
      expect(js.match(/firestore_1\.\w+/g)).toEqual(["firestore_1.Timestamp"]);
      expect(js.match(/require\("firebase\/firestore"\)/g)).toHaveLength(1);
    }
    for (const match of js.matchAll(/require\(["']([^"']+)["']\)/g)) {
      if (match[1] === "firebase/firestore" && file.endsWith("transaction-statistics.ts")) continue;
      walk(match[1], dirname(file));
    }
  }
  const loaded = [];
  runInNewContext(entry, { __DEV__: true, process: { env: { EXPO_PUBLIC_UI_PREVIEW: flag } },
    require(spec) {
      if (spec === "expo") return { registerRootComponent: root => loaded.push(root) };
      walk(spec, resolve("."));
      return { default: spec };
    } });
  expect(loaded).toHaveLength(1);
  expect(loaded[0]).toMatch(/^\.\/dev\//);
  expect(visited.size).toBeGreaterThan(5);
});

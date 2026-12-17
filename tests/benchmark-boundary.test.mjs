import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const { syntheticSource } = createRequire(import.meta.url)("../scripts/benchmark-transformer.cjs");
it("forces the emulator graph and rejects a normal client in the benchmark", () => {
  const source = syntheticSource("config/runtime.js", "");
  expect(source).toContain("../dev/local-firebase");
  expect(source).toContain("../dev/lab-tools");
  expect(source).not.toContain("firebase-client");
  expect(() => syntheticSource("config/firebase-client.ts", "")).toThrow();
  expect(syntheticSource("index.js", "__DEV__")).toBe("__DEV__");
});
it.each(["dev/local-firebase.ts", "services/images-service.ts", "services/currency-service.ts"])(
  "keeps synthetic restrictions under minification for %s", file => {
    const src = readFileSync(file, "utf8");
    expect(syntheticSource(file, src)).toBe(src.replaceAll("__DEV__", "true"));
    expect(() => syntheticSource(file, "")).toThrow();
  });

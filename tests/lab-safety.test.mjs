import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { expect, it } from "vitest";
import { labAddress } from "../dev/lab-address";
import { accepts, chooseNetwork } from "../scripts/lab-network.mjs";
import { assertLocal, fixtures } from "../scripts/lab-data.mjs";

const session = "01234567-1234-1234-1234-0123456789ab";
const network = { address: "192.168.1.4", netmask: "255.255.255.0" };
it("rejects missing sessions, public hosts, malformed addresses and loopback on the phone", () => {
  for (const bad of [undefined, "", "localhost", "0.0.0.0", "127.0.0.1", "192.168.1.300", "10.1.1.1:80",
    "172.32.0.3", "10.1.1.2@example.com", "10.1.1.01", "8.8.8.8"]) expect(() => labAddress(bad, session)).toThrow();
  expect(() => labAddress(network.address, "")).toThrow();
  expect(labAddress(network.address, session).host).toBe(network.address);
});
it("selects a private Wi-Fi interface and restricts relays to its subnet", () => {
  const interfaces = { "Wi-Fi": [network], VPN: [{ address: "172.16.1.3" }] };
  expect(chooseNetwork(undefined, interfaces).address).toBe(network.address);
  expect(() => chooseNetwork("192.168.1.5", interfaces)).toThrow();
  expect(accepts(network, "192.168.1.75")).toBe(true);
  expect(accepts(network, "192.168.2.75")).toBe(false);
  expect(accepts(network, "8.8.8.8")).toBe(false);
});
it("refuses fixture writes without both exact local emulator endpoints and demo project", () => {
  const env = { GCLOUD_PROJECT: "demo-finote-lab", FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
    FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099" };
  expect(() => assertLocal(env)).not.toThrow();
  for (const key of Object.keys(env)) expect(() => assertLocal({ ...env, [key]: "other" })).toThrow();
  expect(() => fixtures("unknown", "uid")).toThrow();
});
it("keeps historical money unconfirmed and 1000 seeded rows consistent with totals", () => {
  const legacy = fixtures("historical", "uid").map(([, v]) => v).find(v => v.name === "Phone pay");
  expect(legacy).not.toHaveProperty("currencyCode");
  expect(legacy).not.toHaveProperty("moneyVersion");
  const rows = fixtures("large", "uid");
  const wallet = rows.pop()[1];
  expect(wallet.transactionCount).toBe(1000);
  expect(rows.reduce((sum, [, v]) => sum + (v.type === "income" ? 1 : -1) * v.amountMinorUnits, 0))
    .toBe(wallet.amountMinorUnits);
});

it("never resolves the default client after a lab connection error and drops tools outside development", () => {
  const code = ts.transpileModule(readFileSync("config/runtime.js", "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  for (const dev of [true, false]) {
    const loaded = [];
    const runtime = {};
    runInNewContext(code, { exports: runtime, __DEV__: dev,
      process: { env: { EXPO_PUBLIC_FINOTE_LAN: network.address, EXPO_PUBLIC_FINOTE_SESSION: session } },
      require(name) {
        loaded.push(name);
        if (name === "../dev/local-firebase") throw new Error("offline");
        return {};
      } });
    if (dev) {
      expect(() => runtime.firebaseClient()).toThrow("offline");
      expect(loaded).toEqual(["../dev/local-firebase"]);
    } else {
      expect(runtime.localTools()).toBeNull();
      runtime.firebaseClient();
      expect(loaded).toEqual(["./firebase-client"]);
    }
  }
});
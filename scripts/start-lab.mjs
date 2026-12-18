import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { chooseNetwork } from "./lab-network.mjs";

const require = createRequire(import.meta.url);
const check = process.argv.includes("--check");
const network = check ? { address: "127.0.0.1" } : chooseNetwork(process.env.FINOTE_LAN_IP);
console.log("Finote local only | demo-finote-lab |", network.address, check ? "loopback check" : "trusted private Wi-Fi only");
const env = { ...process.env };
for (const name of Object.keys(env)) {
  if (/^(EXPO_PUBLIC_|FIREBASE_|GOOGLE_APPLICATION_CREDENTIALS|GCLOUD_PROJECT|FIRESTORE_EMULATOR_HOST|EXPO_PACKAGER_PROXY_URL)/i.test(name)) delete env[name];
}
Object.assign(env, {
  EXPO_NO_DOTENV: "1", EXPO_NO_TELEMETRY: "1", NODE_OPTIONS: "--max-old-space-size=4096",
  XDG_CONFIG_HOME: join(tmpdir(), "finote-demo-config"), FINOTE_LAN_IP: network.address,
});
delete env.FINOTE_BENCHMARK;
if (!check && process.argv.includes("--benchmark")) env.FINOTE_BENCHMARK = "metro";
const cli = join(dirname(require.resolve("firebase-tools")), "bin/firebase.js");
const child = spawn(process.execPath, ["--require", "./scripts/redact-emulator.cjs", cli, "emulators:exec", "--only", "auth,firestore",
  "--project", "demo-finote-lab", "node scripts/serve-lab.mjs" + (check ? " --check" : "")],
{ env, stdio: "inherit" });
child.on("exit", code => { process.exitCode = code ?? 1; });

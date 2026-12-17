import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { accepts, chooseNetwork, relay } from "./lab-network.mjs";
import { confirmHistory } from "./lab-confirm.mjs";
import { assertLocal, seed } from "./lab-data.mjs";

const require = createRequire(import.meta.url);
const lab = require("../dev/lab.json");
const check = process.argv.includes("--check");
assertLocal();
const net = check ? { address: "127.0.0.1" } : chooseNetwork(process.env.FINOTE_LAN_IP);
const session = randomUUID();
const accounts = new Map();
let busy = false;
const control = createServer(async (req, res) => {
  const match = /^\/(open|reset|review|confirm)\/([a-z]+)$/.exec(req.url);
  const send = (status, data = {}) => {
    res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify(data));
  };
  if (!accepts(net, req.socket.remoteAddress) || req.method !== "POST" ||
      req.headers["x-finote-session"] !== session || !match || !Object.hasOwn(lab.scenarios, match[2])) return send(403);
  if (busy) return send(409);
  busy = true;
  try {
    const kind = match[2];
    if (match[1] === "review" || match[1] === "confirm") {
      if (kind !== "historical" || !accounts.has(kind)) return send(403);
      return await confirmHistory(accounts.get(kind), match[1], req.headers, send);
    }
    if (match[1] === "reset" || !accounts.has(kind)) accounts.set(kind, await seed(kind));
    send(200, { email: accounts.get(kind).email, project: lab.project });
  } catch { send(503); } finally { busy = false; }
});
const servers = [[control, lab.control], [relay(net, 9099), lab.auth], [relay(net, 8080), lab.store]];
try {
  for (const [server, port] of servers) {
    server.listen(port, net.address);
    await once(server, "listening");
  }
  accounts.set("standard", await seed("standard"));
  console.log("Local Auth and Firestore ready. Standard account seeded. Other fixtures load on selection.");
  const host = net.address;
  if (check) {
    const { verify } = await import("./verify-lab.mjs");
    await verify(lab, session);
  } else {
    console.log("Phone must reach " + host + " on TCP 8081, 9199, 8180 and 9188. Stop with Ctrl+C.");
    console.log("Scan the Expo Go QR. Look for LOCAL LAB. Use only synthetic information.");
    const expo = join(dirname(require.resolve("expo/package.json")), "bin/cli");
    const env = { ...process.env, REACT_NATIVE_PACKAGER_HOSTNAME: host, EXPO_PUBLIC_FINOTE_LAN: host,
      EXPO_PUBLIC_FINOTE_SESSION: session };
    for (const key of Object.keys(env)) if (/^(FIREBASE_|GOOGLE_|GCLOUD_|FIRESTORE_|CI$)/.test(key)) delete env[key];
    const flags = env.FINOTE_BENCHMARK === "metro" ? ["--no-dev", "--minify"] : [];
    const metro = spawn(process.execPath, [expo, "start", "--go", "--lan", ...flags, "--clear", "--max-workers", "2", "--port", "8081"],
      { env, stdio: "inherit" });
    const [code] = await once(metro, "exit");
    process.exitCode = code ?? 1;
  }
} catch (error) {
  console.error("Lab stopped:", error.code ?? error.message);
  process.exitCode = 1;
} finally {
  for (const [server] of servers) server.close();
  // Active device streams must not keep the relay alive after Metro exits.
  process.exit(process.exitCode ?? 0);
}

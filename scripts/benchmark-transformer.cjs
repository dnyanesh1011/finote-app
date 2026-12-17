/* global __dirname */
const { getDefaultConfig } = require("expo/metro-config");
const { relative, resolve } = require("node:path");
const root = resolve(__dirname, "..");
const base = require(getDefaultConfig(root).transformer.babelTransformerPath);

function syntheticSource(file, src) {
  if (file === "config/runtime.js") return [
    'export function firebaseClient() { return require("../dev/local-firebase"); }',
    'export function localTools() { return require("../dev/lab-tools"); }',
  ].join("\n");
  if (file.startsWith("config/firebase-client")) throw new Error("Non-lab client forbidden.");
  if (["dev/local-firebase.ts", "services/images-service.ts", "services/currency-service.ts"].includes(file)) {
    if (!src.includes("__DEV__")) throw new Error("Lab boundary changed. Inspect before benchmarking.");
    return src.replaceAll("__DEV__", "true");
  }
  return src;
}
exports.syntheticSource = syntheticSource;
exports.transform = args => {
  const file = relative(root, resolve(root, args.filename)).replaceAll("\\", "/");
  return base.transform({ ...args, src: syntheticSource(file, args.src) });
};

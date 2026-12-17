const { getDefaultConfig } = require("expo/metro-config");
const config = getDefaultConfig(__dirname);

// Only the isolated lab launcher may select this transformer. Never an export.
if (process.env.FINOTE_BENCHMARK === "metro") {
  if (process.argv[2] !== "start" || !["--go", "--no-dev", "--minify"].every(flag => process.argv.includes(flag))
    || !process.env.EXPO_PUBLIC_FINOTE_SESSION || !process.env.EXPO_PUBLIC_FINOTE_LAN
    || process.env.EXPO_NO_DOTENV !== "1") throw new Error("Benchmark requires the synthetic Metro launcher.");
  config.cacheVersion += "-synthetic-benchmark";
  config.transformer.babelTransformerPath = require.resolve("./scripts/benchmark-transformer.cjs");
}
module.exports = config;

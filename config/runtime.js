// Keep the development graph behind Metro's compile-time gate. Do not catch
// initialization errors or substitute a default client for a failed emulator.
export function firebaseClient() {
  if (__DEV__ && (process.env.EXPO_PUBLIC_FINOTE_LAN !== undefined || process.env.EXPO_PUBLIC_FINOTE_SESSION !== undefined)) {
    return require("../dev/local-firebase");
  }
  return require("./firebase-client");
}

export function localTools() {
  if (typeof __DEV__ !== "undefined" && __DEV__ && process.env.EXPO_PUBLIC_FINOTE_LAN) {
    return require("../dev/lab-tools");
  }
  return null;
}

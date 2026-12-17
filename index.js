// A standalone development root keeps the fixture gallery outside Router and Auth.
if (__DEV__ && process.env.EXPO_PUBLIC_UI_PREVIEW === "tabs") {
  const { registerRootComponent } = require("expo");
  registerRootComponent(require("./dev/tabs-preview").default);
} else if (__DEV__ && process.env.EXPO_PUBLIC_UI_PREVIEW === "account") {
  const { registerRootComponent } = require("expo");
  registerRootComponent(require("./dev/account-preview").default);
} else if (__DEV__ && process.env.EXPO_PUBLIC_UI_PREVIEW === "ledger") {
  const { registerRootComponent } = require("expo");
  registerRootComponent(require("./dev/ledger-preview").default);
} else if (__DEV__ && process.env.EXPO_PUBLIC_UI_PREVIEW === "dashboard") {
  const { registerRootComponent } = require("expo");
  registerRootComponent(require("./dev/dashboard-preview").default);
} else if (__DEV__ && process.env.EXPO_PUBLIC_UI_PREVIEW === "1") {
  const { registerRootComponent } = require("expo");
  registerRootComponent(require("./dev/showcase").default);
} else {
  require("expo-router/entry");
}

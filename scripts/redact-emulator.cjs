// Loaded only by the local emulator CLI, before any logger transports.
const path = require("node:path");
const { EmulatorLogger } = require(path.join(path.dirname(require.resolve("firebase-tools")), "emulator/emulatorLogger.js"));
const log = EmulatorLogger.prototype.log;
EmulatorLogger.prototype.log = function (type, message, ...args) {
  if (/oobCode|resetPassword|newPassword=/i.test(String(message))) {
    return log.call(this, type, "Synthetic recovery action generated.");
  }
  return log.call(this, type, message, ...args);
};

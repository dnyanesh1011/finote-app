import { initializeApp } from "firebase/app";
import { initializeAuth, connectAuthEmulator, inMemoryPersistence } from "firebase/auth";
import { initializeFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { labAddress } from "./lab-address";
import lab from "./lab.json";

export const { host, session } = labAddress(process.env.EXPO_PUBLIC_FINOTE_LAN, process.env.EXPO_PUBLIC_FINOTE_SESSION);
if (!__DEV__ || lab.project !== "demo-finote-lab") throw new Error("Local testing is restricted to the emulator.");
const app = initializeApp({ projectId: lab.project, apiKey: "demo-key" }, "finote-sandbox");
export const auth = initializeAuth(app, { persistence: inMemoryPersistence });
connectAuthEmulator(auth, "http://" + host + ":" + lab.auth);
export const firestore = initializeFirestore(app, { experimentalForceLongPolling: true });
connectFirestoreEmulator(firestore, host, lab.store);

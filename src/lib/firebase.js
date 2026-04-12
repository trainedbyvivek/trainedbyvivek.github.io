import { getApp, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { connectStorageEmulator, getStorage } from "firebase/storage";
import { config } from "./config.js";

const app = getApps().length ? getApp() : initializeApp(config.firebase);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

if (config.emulators.enabled) {
  if (!globalThis.__authEmulatorConnected__) {
    connectAuthEmulator(auth, `http://${config.emulators.auth.host}:${config.emulators.auth.port}`, { disableWarnings: true });
    auth.settings.appVerificationDisabledForTesting = true;
    globalThis.__authEmulatorConnected__ = true;
  }

  if (!globalThis.__firestoreEmulatorConnected__) {
    connectFirestoreEmulator(db, config.emulators.firestore.host, config.emulators.firestore.port);
    globalThis.__firestoreEmulatorConnected__ = true;
  }

  if (!globalThis.__storageEmulatorConnected__) {
    connectStorageEmulator(storage, config.emulators.storage.host, config.emulators.storage.port);
    globalThis.__storageEmulatorConnected__ = true;
  }
}

export { app, auth, db, storage };

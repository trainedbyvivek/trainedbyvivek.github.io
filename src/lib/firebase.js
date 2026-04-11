import { getApp, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { connectStorageEmulator, getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

const useFirestoreEmulator =
  import.meta.env.DEV && import.meta.env.VITE_USE_FIRESTORE_EMULATOR === "true";
const firestoreHost =
  import.meta.env.VITE_FIRESTORE_EMULATOR_HOST || "127.0.0.1";
const firestorePort = Number(
  import.meta.env.VITE_FIRESTORE_EMULATOR_PORT || 7979,
);
const useAuthEmulator =
  import.meta.env.DEV && import.meta.env.VITE_USE_AUTH_EMULATOR === "true";
const authHost = import.meta.env.VITE_AUTH_EMULATOR_HOST || "127.0.0.1";
const authPort = Number(import.meta.env.VITE_AUTH_EMULATOR_PORT || 9099);
const useStorageEmulator =
  import.meta.env.DEV && import.meta.env.VITE_USE_STORAGE_EMULATOR === "true";
const storageHost = import.meta.env.VITE_STORAGE_EMULATOR_HOST || "127.0.0.1";
const storagePort = Number(import.meta.env.VITE_STORAGE_EMULATOR_PORT || 9199);

if (useFirestoreEmulator && !globalThis.__firestoreEmulatorConnected__) {
  connectFirestoreEmulator(db, firestoreHost, firestorePort);
  globalThis.__firestoreEmulatorConnected__ = true;
}

if (useAuthEmulator && !globalThis.__authEmulatorConnected__) {
  connectAuthEmulator(auth, `http://${authHost}:${authPort}`, {
    disableWarnings: true,
  });
  globalThis.__authEmulatorConnected__ = true;
}

if (useStorageEmulator && !globalThis.__storageEmulatorConnected__) {
  connectStorageEmulator(storage, storageHost, storagePort);
  globalThis.__storageEmulatorConnected__ = true;
}

export { app, auth, db, storage };

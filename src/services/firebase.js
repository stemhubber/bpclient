import { initializeApp } from "firebase/app";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getStorage, connectStorageEmulator } from "firebase/storage";

// The live project. Only production builds use it, or a local run started
// with REACT_APP_FIREBASE_TARGET=live on purpose.
const liveConfig = {
    apiKey: "AIzaSyBQE6CsCGwqyOiLmcUkOUcsgkJ0MS8W1Zc",
    authDomain: "order-sys-ba469.firebaseapp.com",
    projectId: "order-sys-ba469",
    storageBucket: "order-sys-ba469.firebasestorage.app",
    messagingSenderId: "1080021673289",
    appId: "1:1080021673289:web:ceb730ad4102e0bec42698"
  };

// A "demo-" project ID can only reach the local emulators, never a real
// project (docs/10-delivery/handover.md, rule 1).
const emulatorConfig = {
    apiKey: "demo-key",
    authDomain: "demo-bitepilot.firebaseapp.com",
    projectId: "demo-bitepilot",
    storageBucket: "demo-bitepilot.appspot.com",
    appId: "demo-app"
  };

export const usingEmulators =
  process.env.NODE_ENV !== "production" && process.env.REACT_APP_FIREBASE_TARGET !== "live";

const app = initializeApp(usingEmulators ? emulatorConfig : liveConfig);
const db = getFirestore(app);
const auth = getAuth(app);

if (usingEmulators) {
  // The emulators listen on this computer only (firebase.json).
  const host = "127.0.0.1";
  connectFirestoreEmulator(db, host, 8080);
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  // Other files call getStorage(app) themselves and get this same instance.
  connectStorageEmulator(getStorage(app), host, 9199);
}

export { db, app, auth };

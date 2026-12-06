// Firebase is optional: without the VITE_FIREBASE_* variables the app runs in local-only mode.
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getDatabase, ref, onValue, update, serverTimestamp } from 'firebase/database';

const e = import.meta.env;
const configured = e.VITE_FIREBASE_API_KEY && e.VITE_FIREBASE_DATABASE_URL && e.VITE_FIREBASE_PROJECT_ID && e.VITE_FIREBASE_APP_ID;

export let cloud = null;
if (configured) {
  const app = initializeApp({
    apiKey: e.VITE_FIREBASE_API_KEY,
    authDomain: e.VITE_FIREBASE_AUTH_DOMAIN,
    databaseURL: e.VITE_FIREBASE_DATABASE_URL,
    projectId: e.VITE_FIREBASE_PROJECT_ID,
    appId: e.VITE_FIREBASE_APP_ID,
  });
  cloud = {
    auth: getAuth(app),
    db: getDatabase(app),
    fb: { signInAnonymously, onAuthStateChanged, ref, onValue, update, serverTimestamp },
  };
}

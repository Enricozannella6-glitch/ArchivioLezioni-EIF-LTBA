// js/firebase.js
// Questo file viene importato come modulo. Se vuoi usare Firebase,
// sostituisci i valori in `firebaseConfig` con quelli del tuo progetto
// e assicurati di avere abilitato Auth (Email/Password) e Storage.
//
// Se non vuoi usare Firebase ora, lascia i placeholder e il sistema
// userà la modalità "local" (meno sicura) presente in admin.js.

export const USE_FIREBASE = false; // imposta true se hai inserito la config

export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
};

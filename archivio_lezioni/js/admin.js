// js/admin.js
// Admin page logic with two modes:
// - Firebase mode (recommended): USE_FIREBASE=true in js/firebase.js and valid config
// - Local fallback mode (convenience, meno sicuro): uses config/admin.json credentials
//
// IMPORTANT: local fallback is NOT SECURE for production. Anyone with access
// to the repo can read the credentials. Use it only temporaneamente.

import { USE_FIREBASE, firebaseConfig } from './firebase.js';

const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

const loginCard = document.getElementById('loginCard');
const uploadCard = document.getElementById('uploadCard');
const loginForm = document.getElementById('loginForm');
const email = document.getElementById('email');
const password = document.getElementById('password');
const loginError = document.getElementById('loginError');

const uploadForm = document.getElementById('uploadForm');
const courseSel = document.getElementById('course');
const titleInput = document.getElementById('title');
const dateInput = document.getElementById('recordingDate');
const fileInput = document.getElementById('file');
const uploadError = document.getElementById('uploadError');
const uploadSuccess = document.getElementById('uploadSuccess');
const logoutBtn = document.getElementById('logoutBtn');

let firebaseMode = false;
let firebaseAuth = null;
let firebaseStorage = null;

async function enableFirebase() {
  if (!USE_FIREBASE) return;
  try {
    // dynamic import to avoid errors if config absent
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js');
    const { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } = await import('https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js');
    const { getStorage, ref, uploadBytes, updateMetadata } = await import('https://www.gstatic.com/firebasejs/11.0.1/firebase-storage.js');

    const app = initializeApp(firebaseConfig);
    firebaseAuth = getAuth(app);
    firebaseStorage = getStorage(app);

    // wire auth state
    onAuthStateChanged(firebaseAuth, (u) => {
      if (u) {
        loginCard.classList.add('hidden');
        uploadCard.classList.remove('hidden');
      } else {
        uploadCard.classList.add('hidden');
        loginCard.classList.remove('hidden');
      }
    });

    // override handlers with firebase actions
    loginForm.onsubmit = async (e) => {
      e.preventDefault();
      loginError.textContent = '';
      try {
        await signInWithEmailAndPassword(firebaseAuth, email.value, password.value);
      } catch (err) {
        loginError.textContent = 'Accesso negato: ' + (err?.message || 'verifica le credenziali');
      }
    };

    logoutBtn.onclick = async () => {
      await signOut(firebaseAuth);
    };

    uploadForm.onsubmit = async (e) => {
      e.preventDefault();
      uploadError.textContent = '';
      uploadSuccess.textContent = '';

      const file = fileInput.files?.[0];
      if (!file) { uploadError.textContent = 'Seleziona un file audio.'; return; }

      const course = courseSel.value; // eif | ltba | ass
      const title = (titleInput.value || '').trim();
      const recordingDate = dateInput.value; // YYYY-MM-DD
      if (!recordingDate) { uploadError.textContent = 'Inserisci la data della lezione.'; return; }

      const safeName = file.name.replace(/\s+/g,'_');
      const path = `courses/${course}/${recordingDate}_${safeName}`;
      const fileRef = ref(firebaseStorage, path);

      try {
        await uploadBytes(fileRef, file, {
          contentType: file.type || 'audio/mpeg',
          customMetadata: {
            recordingDate,
            title,
          },
        });

        await updateMetadata(fileRef, { customMetadata: { recordingDate, title } });

        uploadSuccess.textContent = 'Caricato!';
        uploadForm.reset();
      } catch (err) {
        uploadError.textContent = 'Errore nel caricamento: ' + (err?.message || 'riprovare');
      }
    };

    firebaseMode = true;
  } catch (e) {
    console.warn('Firebase non disponibile:', e);
    firebaseMode = false;
  }
}

async function enableLocalFallback() {
  // local fallback: load config/admin.json containing {"email":"..","password":".."}
  // If absent, default credentials are used (see README). This is convenient but insecure.
  let creds = null;
  try {
    const resp = await fetch('/config/admin.json');
    if (resp.ok) {
      creds = await resp.json();
    }
  } catch (e) {
    // ignore
  }
  const DEFAULT = { email: 'admin@ltba.local', password: 'Archivio2025!' };
  creds = creds || DEFAULT;

  // simple state
  const logged = { value: false };

  function showLoggedIn() {
    loginCard.classList.add('hidden');
    uploadCard.classList.remove('hidden');
    logged.value = true;
  }
  function showLoggedOut() {
    uploadCard.classList.add('hidden');
    loginCard.classList.remove('hidden');
    logged.value = false;
  }

  loginForm.onsubmit = (e) => {
    e.preventDefault();
    loginError.textContent = '';
    if (email.value === creds.email && password.value === creds.password) {
      showLoggedIn();
    } else {
      loginError.textContent = 'Accesso negato: credenziali errate.';
    }
  };

  logoutBtn.onclick = () => {
    showLoggedOut();
  };

  uploadForm.onsubmit = async (e) => {
    e.preventDefault();
    uploadError.textContent = '';
    uploadSuccess.textContent = '';

    const file = fileInput.files?.[0];
    if (!file) { uploadError.textContent = 'Seleziona un file audio.'; return; }

    const course = courseSel.value; // eif | ltba | ass
    const title = (titleInput.value || '').trim();
    const recordingDate = dateInput.value; // YYYY-MM-DD
    if (!recordingDate) { uploadError.textContent = 'Inserisci la data della lezione.'; return; }

    // Local fallback will store files in browser-only (not persisted) OR
    // provide a download link via object URL. We'll store files in IndexedDB via File System Access
    // is not available here consistently; instead create a zip-like offering is complex.
    // Simplest: create a client-side download that encodes metadata in filename:
    // e.g. courses/{course}/{YYYY-MM-DD}_{filename}
    // and prompt the admin to save the file locally, then later upload to GitHub or Firebase.
    const safeName = file.name.replace(/\s+/g,'_');
    const filename = `courses/${course}/${recordingDate}_${safeName}`;

    // create a link to download the original file with the modified filename
    try {
      const blob = file;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      uploadSuccess.textContent = 'Download creato: salva il file sul tuo PC e poi mettilo nel repo (cartella courses/...).';
      uploadForm.reset();
    } catch (err) {
      uploadError.textContent = 'Errore: ' + (err?.message || 'riprovare');
    }
  };
}

(async () => {
  await enableFirebase();
  if (!firebaseMode) {
    await enableLocalFallback();
  }
})();

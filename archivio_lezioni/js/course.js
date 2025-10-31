// js/course.js
// This file supports two modes:
// - Firebase mode (recommended): if USE_FIREBASE true and firebase is set up, it will read Storage
// - Local mode: reads files from /courses/{course}/ folder (statically served) and expects filenames prefixed with YYYY-MM-DD_
//
// For GitHub Pages: you can create a folder `courses/<eif|ltba|ass>/` and upload audio files named like `2025-10-10_Lezione3.mp3`
// The page will sort by the date prefix.

import { USE_FIREBASE, firebaseConfig } from './firebase.js';

const params = new URLSearchParams(window.location.search);
const course = params.get('course'); // eif | ltba | ass

const titles = {
  eif: 'Economia degli Intermediari Finanziari',
  ltba: 'Laboratorio di Tecnica Bancaria e Assicurativa',
  ass: 'Modulo Aggiuntivo Assicurazione',
};

const courseTitle = document.getElementById('courseTitle');
const list = document.getElementById('list');
const tpl = document.getElementById('itemTpl');
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

if (!course || !titles[course]) {
  courseTitle.textContent = 'Corso non trovato';
} else {
  courseTitle.textContent = titles[course];
}

// Utilities
function formatDate(yyyy_mm_dd){
  if(!yyyy_mm_dd) return 'Data non specificata';
  const [y,m,d] = yyyy_mm_dd.split('-').map(Number);
  if (!y||!m||!d) return yyyy_mm_dd;
  return new Date(y, m-1, d).toLocaleDateString('it-IT', { weekday:'short', year:'numeric', month:'long', day:'numeric' });
}
function prettifyName(name){
  return name.replace(/^[0-9]{4}-[0-9]{2}-[0-9]{2}_/, '').replace(/[_-]+/g,' ').replace(/\.[a-z0-9]+$/i,'');
}
function guessDateFromName(name){
  const m = name.match(/(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : '';
}

async function loadFirebase() {
  try {
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js');
    const { getStorage, ref, listAll, getMetadata, getDownloadURL } = await import('https://www.gstatic.com/firebasejs/11.0.1/firebase-storage.js');
    const app = initializeApp(firebaseConfig);
    const storage = getStorage(app);
    const dirRef = ref(storage, `courses/${course}`);
    const res = await listAll(dirRef);
    const entries = [];
    for (const itemRef of res.items) {
      try {
        const [meta, url] = await Promise.all([getMetadata(itemRef), getDownloadURL(itemRef)]);
        const md = meta.customMetadata || {};
        const recDate = md.recordingDate || guessDateFromName(itemRef.name);
        entries.push({
          name: itemRef.name,
          title: md.title || prettifyName(itemRef.name),
          recordingDate: recDate,
          url,
        });
      } catch (e) {
        console.warn('Impossibile leggere metadata per', itemRef.name, e);
      }
    }
    entries.sort((a,b) => (a.recordingDate || '').localeCompare(b.recordingDate || ''));
    render(entries);
    return true;
  } catch (e) {
    console.warn('Firebase load failed:', e);
    return false;
  }
}

async function loadLocal() {
  // Attempt to fetch index.json in /courses/{course}/index.json which can list files (convenient)
  // If not present, try to read files by trying a static index (not possible). So we support index.json
  try {
    const idxUrl = `/courses/${course}/index.json`;
    const resp = await fetch(idxUrl);
    if (!resp.ok) throw new Error('index.json non trovato');
    const files = await resp.json(); // array of { name: "2025-10-10_Lezione3.mp3", title?: "...", recordingDate?: "YYYY-MM-DD" }
    const entries = files.map(f => {
      const name = f.name;
      return {
        name,
        title: f.title || prettifyName(name),
        recordingDate: f.recordingDate || guessDateFromName(name),
        url: `/courses/${course}/${name}`,
      };
    });
    entries.sort((a,b) => (a.recordingDate || '').localeCompare(b.recordingDate || ''));
    render(entries);
    return true;
  } catch (e) {
    console.warn('Local load failed:', e);
    list.innerHTML = '<p class="muted">Nessun audio trovato. Se usi GitHub Pages, crea `courses/' + course + '/index.json` o usa Firebase.</p>';
    return false;
  }
}

function render(items){
  list.innerHTML = '';
  if (!items.length){
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'Nessun audio presente per questo corso.';
    list.appendChild(p);
    return;
  }

  for (const it of items){
    const node = tpl.content.cloneNode(true);
    node.querySelector('.title').textContent = it.title;
    node.querySelector('.date').textContent = formatDate(it.recordingDate);
    const audio = node.querySelector('audio');
    audio.src = it.url;
    const dl = node.querySelector('a');
    dl.href = it.url;
    dl.download = it.name;
    list.appendChild(node);
  }
}

(async () => {
  if (USE_FIREBASE) {
    const ok = await loadFirebase();
    if (!ok) await loadLocal();
  } else {
    await loadLocal();
  }
})();

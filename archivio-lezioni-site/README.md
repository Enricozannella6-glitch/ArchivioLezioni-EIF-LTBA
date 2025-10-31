
# Archivio Lezioni (EIF / LTBA / ASS) — Upload locale, nessun Firebase

- Upload diretto degli audio **dal sito** (area admin), salvati su `/public/uploads/{corso}`.
- Solo l’**admin** può caricare; tutti possono ascoltare/scaricare.
- **Nessun servizio esterno** (niente Firebase).

## Avvio

1. Scarica questo progetto e apri un terminale nella cartella.
2. Installa le dipendenze:
   ```bash
   npm install
   ```
3. (Opzionale) Imposta le variabili d’ambiente:
   ```bash
   export ADMIN_EMAIL="enricozannella6@gmail.com"
   export ADMIN_PASS="TiamoCiro1@."
   export PORT=3000
   ```
   > Sono già impostati dei default in `server.js` con questi valori.
4. Avvia:
   ```bash
   npm start
   ```
5. Apri `http://localhost:3000`

## Pagine
- `index.html` — home con i tre corsi.
- `course.html?course=eif|ltba|ass` — elenco lezioni con player e download.
- `admin.html` — login e upload (solo admin).

## Sicurezza
- Autenticazione semplice con `express-session`.
- Modifica la password subito (variabili d’ambiente o nel file `server.js`).

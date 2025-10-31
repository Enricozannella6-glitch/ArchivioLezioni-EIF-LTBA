# Archivio Lezioni LTBA & EIF

Questo repo contiene il sito pronto per essere caricato su **GitHub Pages**. Puoi usare **Firebase** per autenticazione e upload (raccomandato) oppure usare la modalità locale per test.

## Due modalità

### 1) Metodo consigliato: Firebase (sicuro)
- Crea un progetto su Firebase e copia la config SDK nel file `js/firebase.js`.
- Imposta `USE_FIREBASE = true` in `js/firebase.js`.
- Abilita Authentication (Email/Password) e Storage.
- In Storage → Rules, incolla `firebase/storage.rules` e sostituisci l'email admin.
- Crea l'utente admin nella console Firebase.

### 2) Modalità locale (comoda ma meno sicura)
- Se non vuoi usare Firebase ora, il sito fornisce una modalità locale:
  - Crea il file `config/admin.json` con contenuto:
```json
{
  "email": "admin@ltba.local",
  "password": "Archivio2025!"
}
```
  - Oppure lascia il file mancare: il sistema userà le credenziali di default `admin@ltba.local` / `Archivio2025!`.
  - In questa modalità, l'upload non va su un server: ti verrà chiesto di **scaricare** il file con un nome che contiene la data (es. `courses/eif/2025-10-30_Lezione3.mp3`). Dovrai poi caricare questi file manualmente nella cartella `courses/` del repo (o su Firebase).

## Come preparare GitHub Pages (se usi metodo locale o vuoi hostare i file statici)
1. Crea un repository nuovo su GitHub.
2. Carica tutti i file.
3. Crea la cartella `courses/eif/`, `courses/ltba/`, `courses/ass/` e carica gli MP3 nominati come `YYYY-MM-DD_titolo.mp3`.
4. Vai su Settings → Pages e abilita Pages dal branch `main` (root).
5. L'URL sarà `https://TUO_USERNAME.github.io/NOME_REPO/`.

## Uso
- Studenti: aprono `index.html` e scelgono il corso.
- Admin: apre `admin.html`, effettua login (Firebase o locale) e carica i file.

## Sicurezza
- **Non** lasciare credenziali in chiaro in un repo pubblico.
- Metodo locale è comodo per test ma non è sicuro per dati sensibili. Se usi Firebase, imposta regole di storage restrittive.

## Note tecniche
- L'ordinamento degli audio è fatto per **data della lezione** (campo nel metadata o prefisso `YYYY-MM-DD_` nel filename).
- In modalità Firebase, admin può caricare direttamente nello storage.
- In modalità locale, admin scarica il file pronto da salvare nel repo.

---
© Archivio Lezioni LTBA & EIF

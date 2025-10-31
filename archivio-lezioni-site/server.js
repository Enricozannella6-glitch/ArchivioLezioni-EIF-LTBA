// server.js
// Archivio Lezioni EIF / LTBA / ASS - Upload locale con autenticazione admin (senza Firebase)
import express from "express";
import session from "express-session";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ====== CONFIGURAZIONE ADMIN ======
// Puoi cambiare con variabili d'ambiente o lasciare i default qui sotto.
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "enricozannella6@gmail.com";
const ADMIN_PASS  = process.env.ADMIN_PASS  || "TiamoCiro1@.";

// ====== SESSIONE ======
app.use(session({
  secret: process.env.SESSION_SECRET || "archivio-lezioni-ultra-secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 4 // 4 ore
  }
}));

// ====== MIDDLEWARE ======
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Static
app.use(express.static(path.join(__dirname, "public"), {
  extensions: ["html"],
}));
// Serviamo anche la cartella uploads in chiaro per il download/streaming
app.use("/uploads", express.static(path.join(__dirname, "public", "uploads")));

// ====== AUTENTICAZIONE ======
function requireAuth(req, res, next) {
  if (req.session?.isAdmin) return next();
  return res.status(401).json({ ok: false, error: "Non autorizzato" });
}

app.post("/login", (req, res) => {
  const { email, password } = req.body || {};
  if (email === ADMIN_EMAIL && password === ADMIN_PASS) {
    req.session.isAdmin = true;
    req.session.email = email;
    return res.json({ ok: true });
  }
  return res.status(401).json({ ok: false, error: "Credenziali non valide" });
});

app.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

// ====== UPLOAD (multer) ======
function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const course = (req.body.course || "").toLowerCase();
    const courseSafe = ["eif", "ltba", "ass"].includes(course) ? course : "eif";
    const dest = path.join(__dirname, "public", "uploads", courseSafe);
    ensureDir(dest);
    cb(null, dest);
  },
  filename: function (req, file, cb) {
    const original = file.originalname || "audio";
    const title = (req.body.title || "").trim() || "lezione";
    const date = (req.body.date || "").trim(); // YYYY-MM-DD
    const ext = path.extname(original) || ".mp3";
    const safeTitle = title.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g,"");
    const safeBase = path.basename(original, path.extname(original)).toLowerCase().replace(/[^a-z0-9]+/g, "_");
    // Filename finale: YYYY-MM-DD_titolo_nomeoriginale.ext
    const filename = `${date || "0000-00-00"}_${safeTitle || "lezione"}_${safeBase}${ext}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 1000 * 1000 * 300 // 300MB
  },
  fileFilter: (req, file, cb) => {
    // accetta audio
    if (/^audio\//.test(file.mimetype) || /\.(mp3|m4a|wav|aac|ogg)$/i.test(file.originalname)) {
      return cb(null, true);
    }
    cb(new Error("Sono accettati solo file audio."));
  }
});

app.post("/upload", requireAuth, upload.single("audio"), (req, res) => {
  try {
    const { course } = req.body;
    if (!req.file) return res.status(400).json({ ok: false, error: "Nessun file caricato" });
    return res.json({ ok: true, file: `/uploads/${course}/${req.file.filename}` });
  } catch (e) {
    return res.status(500).json({ ok: false, error: e?.message || "Errore upload" });
  }
});

// ====== API elenco lezioni per corso ======
function parseDateFromFilename(name) {
  const m = name.match(/^(\d{4}-\d{2}-\d{2})_/);
  if (m) return m[1];
  return null;
}

app.get("/api/courses/:course", (req, res) => {
  const course = (req.params.course || "").toLowerCase();
  if (!["eif", "ltba", "ass"].includes(course)) {
    return res.status(400).json({ ok: false, error: "Corso non valido" });
  }
  const dir = path.join(__dirname, "public", "uploads", course);
  ensureDir(dir);
  const files = fs.readdirSync(dir).filter(f => !f.startsWith("."));
  const items = files.map(fname => {
    const full = path.join(dir, fname);
    const stat = fs.statSync(full);
    const d = parseDateFromFilename(fname) || new Date(stat.mtime).toISOString().slice(0,10);
    return {
      title: fname.replace(/^\d{4}-\d{2}-\d{2}_/, "").replace(/_/g, " ").replace(/\.[a-z0-9]+$/i,""),
      date: d,
      url: `/uploads/${course}/${encodeURIComponent(fname)}`,
      filename: fname
    };
  });
  // Ordina per data crescente
  items.sort((a,b) => a.date.localeCompare(b.date));
  res.json({ ok: true, items });
});

// ====== AVVIO SERVER ======
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Archivio Lezioni attivo su http://localhost:${PORT}`);
});

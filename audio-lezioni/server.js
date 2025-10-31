import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import mime from "mime-types";
import dotenv from "dotenv";
import basicAuth from "basic-auth";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Percorsi principali per i corsi
const courses = ["eif", "ltba"];

// Middleware per gestire le form
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Configurazione Multer per upload file
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const course = req.params.course;
    const uploadPath = `uploads/${course}`;
    fs.mkdirSync(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + ext);
  },
});

const upload = multer({ storage });

// Funzione per autenticare l’admin
function auth(req, res, next) {
  const user = basicAuth(req);
  if (
    user &&
    user.name === process.env.ADMIN_USER &&
    user.pass === process.env.ADMIN_PASS
  ) {
    return next();
  }
  res.set("WWW-Authenticate", 'Basic realm="Admin Area"');
  return res.status(401).send("Accesso non autorizzato");
}

// Funzione per leggere i file con metadati
function getFiles(course) {
  const uploadPath = `uploads/${course}`;
  if (!fs.existsSync(uploadPath)) return [];
  const files = fs.readdirSync(uploadPath);
  return files
    .filter((f) => !f.endsWith(".json"))
    .map((f) => {
      const metadataPath = path.join(uploadPath, `${f}.json`);
      let meta = {};
      if (fs.existsSync(metadataPath)) {
        meta = JSON.parse(fs.readFileSync(metadataPath));
      }
      return {
        filename: f,
        title: meta.title || f,
        lessonDate: meta.lessonDate || "0000-00-00",
      };
    })
    .sort((a, b) => new Date(b.lessonDate) - new Date(a.lessonDate));
}
// Pagina pubblica per ogni corso
app.get("/:course", (req, res) => {
  const course = req.params.course.toLowerCase();
  if (!courses.includes(course)) return res.status(404).send("Corso non trovato");

  const files = getFiles(course);
  const fileListHTML = files
    .map(
      (f) => `
      <li style="margin-bottom: 1rem;">
        <strong>${f.title}</strong><br>
        Data lezione: ${f.lessonDate}<br>
        <audio controls src="/${course}/file/${encodeURIComponent(f.filename)}"></audio><br>
        <a href="/${course}/download/${encodeURIComponent(f.filename)}" download>Scarica</a>
      </li>`
    )
    .join("");

  res.send(`
    <html>
      <head>
        <meta charset="UTF-8" />
        <title>Registrazioni ${course.toUpperCase()}</title>
      </head>
      <body style="font-family: sans-serif; margin: 2rem;">
        <h1>Lezioni ${course.toUpperCase()}</h1>
        <ul style="list-style: none; padding: 0;">${fileListHTML}</ul>
        <hr>
        <a href="/">🏠 Torna alla home</a>
      </body>
    </html>
  `);
});

// Homepage con i due corsi
app.get("/", (req, res) => {
  res.send(`
    <html>
      <head>
        <meta charset="UTF-8" />
        <title>Archivio Audio Lezioni</title>
      </head>
      <body style="font-family: sans-serif; text-align:center; margin-top:5rem;">
        <h1>🎓 Archivio Audio Lezioni</h1>
        <p>Scegli un corso:</p>
        <a href="/eif" style="margin-right:2rem;">Economia degli Intermediari Finanziari (EIF)</a>
        <a href="/ltba">Laboratorio di Tecnica Bancaria e Assicurativa (LTBA)</a>
      </body>
    </html>
  `);
});
// Area admin (protetta)
app.get("/admin/:course", auth, (req, res) => {
  const course = req.params.course.toLowerCase();
  if (!courses.includes(course)) return res.status(404).send("Corso non trovato");

  const files = getFiles(course);
  const fileList = files
    .map(
      (f) => `
      <li style="margin-bottom:1rem;">
        <strong>${f.title}</strong> — ${f.lessonDate}
        <a href="/admin/${course}/delete/${encodeURIComponent(f.filename)}" onclick="return confirm('Eliminare questo file?')">🗑️ Elimina</a>
      </li>`
    )
    .join("");

  res.send(`
    <html>
      <head>
        <meta charset="UTF-8">
        <title>Admin ${course.toUpperCase()}</title>
      </head>
      <body style="font-family: sans-serif; margin:2rem;">
        <h1>Gestione Audio — ${course.toUpperCase()}</h1>
        <form action="/admin/${course}/upload" method="POST" enctype="multipart/form-data">
          <label>Titolo: <input type="text" name="title" required></label><br><br>
          <label>Data lezione: <input type="date" name="lessonDate" required></label><br><br>
          <input type="file" name="audio" accept="audio/*" required><br><br>
          <button type="submit">Carica</button>
        </form>
        <hr>
        <ul style="list-style:none; padding:0;">${fileList}</ul>
        <a href="/">🏠 Torna alla home</a>
      </body>
    </html>
  `);
});

// Upload audio
app.post("/admin/:course/upload", auth, upload.single("audio"), (req, res) => {
  const course = req.params.course.toLowerCase();
  const { title, lessonDate } = req.body;

  const metadata = { title, lessonDate, uploadedAt: new Date().toISOString() };
  const metaPath = path.join(req.file.destination, `${req.file.filename}.json`);
  fs.writeFileSync(metaPath, JSON.stringify(metadata, null, 2));

  res.redirect(`/admin/${course}`);
});

// Eliminazione file
app.get("/admin/:course/delete/:filename", auth, (req, res) => {
  const course = req.params.course.toLowerCase();
  const filename = req.params.filename;
  const filePath = path.join("uploads", course, filename);
  const metaPath = `${filePath}.json`;

  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  if (fs.existsSync(metaPath)) fs.unlinkSync(metaPath);

  res.redirect(`/admin/${course}`);
});

// Servizio dei file audio
app.get("/:course/file/:filename", (req, res) => {
  const { course, filename } = req.params;
  const filePath = path.join("uploads", course, filename);
  if (!fs.existsSync(filePath)) return res.status(404).send("File non trovato");
  res.type(mime.lookup(filePath) || "audio/mpeg");
  res.sendFile(path.resolve(filePath));
});

// Download file
app.get("/:course/download/:filename", (req, res) => {
  const { course, filename } = req.params;
  const filePath = path.join("uploads", course, filename);
  if (!fs.existsSync(filePath)) return res.status(404).send("File non trovato");
  res.download(filePath);
});

// Avvio server
app.listen(PORT, () => {
  console.log(`✅ Server avviato su http://localhost:${PORT}`);
});

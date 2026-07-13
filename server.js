const express = require('express');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));
app.use(express.static('public'));

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// Configure multer
const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// Initialize SQLite database
const db = new sqlite3.Database('sop_documents.db', (err) => {
  if (err) console.error('Database error:', err);
  else console.log('Connected to SQLite database');
});

// Create tables
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS revisions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER NOT NULL,
      version INTEGER NOT NULL,
      filename TEXT NOT NULL,
      file_path TEXT NOT NULL,
      change_notes TEXT,
      created_by TEXT DEFAULT 'system',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (document_id) REFERENCES documents(id)
    )
  `);
});

// API Routes

// Get all documents
app.get('/api/documents', (req, res) => {
  db.all(`
    SELECT d.*, COUNT(r.id) as revision_count, MAX(r.version) as latest_version
    FROM documents d
    LEFT JOIN revisions r ON d.id = r.document_id
    GROUP BY d.id
    ORDER BY d.updated_at DESC
  `, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows || []);
  });
});

// Create new document
app.post('/api/documents', (req, res) => {
  const { title, description } = req.body;
  db.run(
    'INSERT INTO documents (title, description) VALUES (?, ?)',
    [title, description],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, title, description, revision_count: 0 });
    }
  );
});

// Get document with revisions
app.get('/api/documents/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM documents WHERE id = ?', [id], (err, doc) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!doc) return res.status(404).json({ error: 'Document not found' });

    db.all(
      'SELECT * FROM revisions WHERE document_id = ? ORDER BY version DESC',
      [id],
      (err, revisions) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ ...doc, revisions: revisions || [] });
      }
    );
  });
});

// Upload document revision
app.post('/api/documents/:id/upload', upload.single('file'), (req, res) => {
  const { id } = req.params;
  const { change_notes, created_by } = req.body;

  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  // Get latest version
  db.get(
    'SELECT MAX(version) as max_version FROM revisions WHERE document_id = ?',
    [id],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });

      const version = (result?.max_version || 0) + 1;
      const filePath = `uploads/${req.file.filename}`;

      db.run(
        `INSERT INTO revisions (document_id, version, filename, file_path, change_notes, created_by)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, version, req.file.originalname, filePath, change_notes, created_by || 'system'],
        function(err) {
          if (err) return res.status(500).json({ error: err.message });

          // Update document updated_at
          db.run(
            'UPDATE documents SET updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [id],
            (err) => {
              if (err) console.error('Update error:', err);
            }
          );

          res.json({
            id: this.lastID,
            version,
            filename: req.file.originalname,
            created_by: created_by || 'system',
            change_notes
          });
        }
      );
    }
  );
});

// Download revision
app.get('/api/revisions/:revision_id/download', (req, res) => {
  const { revision_id } = req.params;

  db.get('SELECT * FROM revisions WHERE id = ?', [revision_id], (err, revision) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!revision) return res.status(404).json({ error: 'Revision not found' });

    const filePath = path.join(__dirname, revision.file_path);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    res.download(filePath, revision.filename);
  });
});

// Delete document
app.delete('/api/documents/:id', (req, res) => {
  const { id } = req.params;

  db.all('SELECT file_path FROM revisions WHERE document_id = ?', [id], (err, revisions) => {
    if (err) return res.status(500).json({ error: err.message });

    // Delete uploaded files
    revisions?.forEach(r => {
      const filePath = path.join(__dirname, r.file_path);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    });

    // Delete revisions
    db.run('DELETE FROM revisions WHERE document_id = ?', [id], (err) => {
      if (err) return res.status(500).json({ error: err.message });

      // Delete document
      db.run('DELETE FROM documents WHERE id = ?', [id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Document deleted' });
      });
    });
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`SOP Document Manager running on http://localhost:${PORT}`);
});

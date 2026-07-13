# SOP Document Manager

A simple web application to store, manage, and track Standard Operating Procedure (SOP) documents with version history and revision tracking.

## Features

✅ **Document Management**
- Create and manage multiple SOP documents
- Add descriptions and metadata to each document

✅ **Version Control**
- Upload multiple revisions of the same document
- Automatic version numbering (v1, v2, v3...)
- Track change notes for each revision

✅ **Revision History**
- Complete revision history for each document
- Download any previous version
- See who updated the document and when

✅ **Simple & Lightweight**
- No complex setup required
- SQLite database (no external DB needed)
- Works on restricted environments

## Installation

### Prerequisites
- Node.js (v14 or higher)
- npm (comes with Node.js)

### Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```

3. **Open in browser:**
   ```
   http://localhost:3000
   ```

## Usage

### Creating a Document
1. Enter a document title (e.g., "Data Entry SOP")
2. Add an optional description
3. Click "Create Document"

### Uploading Revisions
1. Click on any document to view details
2. Upload a new file in the "Upload New Revision" section
3. Add change notes (e.g., "Added security requirements")
4. Optionally add your name
5. Click "Upload Revision"

### Viewing History
- Click a document to see its complete revision history
- All versions are listed with dates and change notes
- Download any previous version with one click

### Deleting
- Click a document and scroll to the bottom
- Click "Delete Document" to remove it and all revisions

## Project Structure

```
sop-document-manager/
├── server.js              # Express backend server
├── package.json           # Dependencies
├── public/
│   ├── index.html         # Main HTML interface
│   ├── app.js             # Frontend JavaScript
│   └── styles.css         # Styling
├── uploads/               # Stored document files
├── sop_documents.db       # SQLite database (auto-created)
└── README.md
```

## Database Schema

### documents table
- `id` - Unique identifier
- `title` - Document title
- `description` - Optional description
- `created_at` - Creation timestamp
- `updated_at` - Last updated timestamp

### revisions table
- `id` - Unique identifier
- `document_id` - Link to document
- `version` - Version number
- `filename` - Original filename
- `file_path` - Path to stored file
- `change_notes` - What changed in this version
- `created_by` - Who uploaded this version
- `created_at` - Upload timestamp

## Supported File Types

- PDF (.pdf)
- Word (.doc, .docx)
- Excel (.xlsx)
- Text (.txt)
- Any other file type can be added by modifying the upload endpoint

## API Endpoints

### Documents
- `GET /api/documents` - List all documents
- `POST /api/documents` - Create new document
- `GET /api/documents/:id` - Get document with revisions
- `DELETE /api/documents/:id` - Delete document

### Revisions
- `POST /api/documents/:id/upload` - Upload new revision
- `GET /api/revisions/:revision_id/download` - Download revision file

## Configuration

Default port: `3000`

To use a different port, set the PORT environment variable:
```bash
PORT=5000 npm start
```

## Troubleshooting

### Port already in use
```bash
PORT=3001 npm start
```

### Database locked error
- Close all instances of the app and try again
- Delete `sop_documents.db` to start fresh (will lose all data)

### Files not uploading
- Check that the `uploads/` directory has write permissions
- Ensure file size is under 50MB

## Future Enhancements

- User authentication and roles
- Document search and tagging
- Email notifications for updates
- PDF preview
- Diff viewer for document changes
- Export documents as ZIP

## License

MIT

## Support

For issues or questions, please create an issue in the repository.

const API_URL = 'http://localhost:3000/api';

// Load documents on page load
document.addEventListener('DOMContentLoaded', loadDocuments);

// Create new document
async function createDocument() {
  const title = document.getElementById('docTitle').value.trim();
  const description = document.getElementById('docDescription').value.trim();

  if (!title) {
    alert('Please enter a document title');
    return;
  }

  try {
    const response = await fetch(`${API_URL}/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description })
    });

    if (!response.ok) throw new Error('Failed to create document');

    document.getElementById('docTitle').value = '';
    document.getElementById('docDescription').value = '';

    loadDocuments();
  } catch (error) {
    alert('Error creating document: ' + error.message);
  }
}

// Load all documents
async function loadDocuments() {
  try {
    const response = await fetch(`${API_URL}/documents`);
    if (!response.ok) throw new Error('Failed to load documents');

    const documents = await response.json();
    const listDiv = document.getElementById('documentsList');

    if (documents.length === 0) {
      listDiv.innerHTML = '<div class="empty-state">📭 No documents yet. Create one to get started!</div>';
      return;
    }

    listDiv.innerHTML = documents.map(doc => `
      <div class="document-card" onclick="viewDocument(${doc.id})">
        <h3>📄 ${escapeHtml(doc.title)}</h3>
        ${doc.description ? `<p>${escapeHtml(doc.description)}</p>` : ''}
        <div class="document-meta">
          <span>📊 Revisions: ${doc.revision_count || 0}</span>
          <span>⏰ Updated: ${formatDate(doc.updated_at)}</span>
        </div>
      </div>
    `).join('');
  } catch (error) {
    console.error('Error loading documents:', error);
  }
}

// View document details
async function viewDocument(docId) {
  try {
    const response = await fetch(`${API_URL}/documents/${docId}`);
    if (!response.ok) throw new Error('Failed to load document');

    const doc = await response.json();
    showDocumentModal(doc);
  } catch (error) {
    alert('Error loading document: ' + error.message);
  }
}

// Show document detail modal
function showDocumentModal(doc) {
  const modal = document.getElementById('detailModal');
  const content = document.getElementById('detailContent');

  let revisionsHtml = '';
  if (doc.revisions && doc.revisions.length > 0) {
    revisionsHtml = `
      <div class="revisions-section">
        <h3>📜 Revision History</h3>
        ${doc.revisions.map((rev, idx) => `
          <div class="revision-item">
            <div class="revision-header">
              <span class="revision-version">Version ${rev.version}</span>
              <span class="revision-date">${formatDate(rev.created_at)}</span>
            </div>
            <div class="revision-file">📎 ${escapeHtml(rev.filename)}</div>
            ${rev.change_notes ? `<div class="revision-notes"><strong>Notes:</strong> ${escapeHtml(rev.change_notes)}</div>` : ''}
            <div class="revision-actions">
              <button class="btn-small btn-success" onclick="downloadRevision(${rev.id}, '${escapeHtml(rev.filename)}')">⬇️ Download</button>
              ${idx === 0 ? `<span class="badge badge-success">Latest</span>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  content.innerHTML = `
    <div class="detail-header">
      <h2>${escapeHtml(doc.title)}</h2>
      ${doc.description ? `<p>${escapeHtml(doc.description)}</p>` : ''}
      <div class="document-meta">
        <span>📅 Created: ${formatDate(doc.created_at)}</span>
        <span>✏️ Updated: ${formatDate(doc.updated_at)}</span>
      </div>
    </div>

    <div class="upload-section">
      <h3>📤 Upload New Revision</h3>
      <div class="upload-form">
        <input type="file" id="revisionFile" accept=".pdf,.doc,.docx,.txt,.xlsx" required>
        <textarea id="changeNotes" placeholder="Change notes (what changed in this version?)" rows="2"></textarea>
        <input type="text" id="createdBy" placeholder="Your name (optional)" />
        <button onclick="uploadRevision(${doc.id})">📤 Upload Revision</button>
      </div>
    </div>

    ${revisionsHtml}

    <div style="margin-top: 30px; padding-top: 20px; border-top: 2px solid #eee;">
      <button class="btn-danger" onclick="deleteDocument(${doc.id})">🗑️ Delete Document</button>
    </div>
  `;

  modal.classList.add('show');
}

// Upload new revision
async function uploadRevision(docId) {
  const fileInput = document.getElementById('revisionFile');
  const changeNotes = document.getElementById('changeNotes').value.trim();
  const createdBy = document.getElementById('createdBy').value.trim();

  if (!fileInput.files.length) {
    alert('Please select a file to upload');
    return;
  }

  const formData = new FormData();
  formData.append('file', fileInput.files[0]);
  formData.append('change_notes', changeNotes);
  formData.append('created_by', createdBy || 'Unknown');

  try {
    const response = await fetch(`${API_URL}/documents/${docId}/upload`, {
      method: 'POST',
      body: formData
    });

    if (!response.ok) throw new Error('Failed to upload revision');

    alert('✅ Revision uploaded successfully!');
    fileInput.value = '';
    document.getElementById('changeNotes').value = '';
    document.getElementById('createdBy').value = '';
    viewDocument(docId);
  } catch (error) {
    alert('Error uploading revision: ' + error.message);
  }
}

// Download revision
function downloadRevision(revisionId, filename) {
  window.location.href = `${API_URL}/revisions/${revisionId}/download`;
}

// Delete document
async function deleteDocument(docId) {
  if (!confirm('Are you sure you want to delete this document and all its revisions? This cannot be undone.')) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/documents/${docId}`, {
      method: 'DELETE'
    });

    if (!response.ok) throw new Error('Failed to delete document');

    closeModal();
    loadDocuments();
  } catch (error) {
    alert('Error deleting document: ' + error.message);
  }
}

// Close modal
function closeModal() {
  document.getElementById('detailModal').classList.remove('show');
}

// Close modal on outside click
document.addEventListener('click', (e) => {
  const modal = document.getElementById('detailModal');
  if (e.target === modal) {
    closeModal();
  }
});

// Utility functions
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

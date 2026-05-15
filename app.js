// ============================================================
//  app.js — Main Application Logic
//  Uses Claude AI API to extract text and images from posters
// ============================================================

// 🔁 Replace with your Anthropic API key
// ⚠️ For production, use a backend proxy — never expose API keys in frontend!
const CLAUDE_API_KEY = 'YOUR_CLAUDE_API_KEY_HERE';

// App State
let currentFile = null;
let currentFileUrl = null;
let lastExtractionResult = null;

// ============================================================
//  FILE HANDLING
// ============================================================

const fileInput = document.getElementById('fileInput');
const uploadBox = document.getElementById('uploadBox');
const previewWrap = document.getElementById('previewWrap');
const previewImg = document.getElementById('previewImg');
const extractBtn = document.getElementById('extractBtn');

// Click on upload box
uploadBox.addEventListener('click', () => fileInput.click());

// File selected
fileInput.addEventListener('change', (e) => {
  if (e.target.files[0]) handleFile(e.target.files[0]);
});

// Drag & drop
uploadBox.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadBox.classList.add('dragover');
});
uploadBox.addEventListener('dragleave', () => uploadBox.classList.remove('dragover'));
uploadBox.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadBox.classList.remove('dragover');
  if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
});

function handleFile(file) {
  if (file.size > 10 * 1024 * 1024) {
    showToast('❌ File too large. Max 10MB.');
    return;
  }
  currentFile = file;

  // Show preview
  const reader = new FileReader();
  reader.onload = (e) => {
    previewImg.src = e.target.result;
    document.getElementById('fileName').textContent = file.name;
    uploadBox.style.display = 'none';
    previewWrap.style.display = 'flex';
    extractBtn.disabled = false;
  };
  reader.readAsDataURL(file);
}

function removeFile() {
  currentFile = null;
  currentFileUrl = null;
  fileInput.value = '';
  previewWrap.style.display = 'none';
  uploadBox.style.display = 'block';
  extractBtn.disabled = true;
  document.getElementById('results').style.display = 'none';
}

// ============================================================
//  EXTRACTION HANDLER
// ============================================================

async function handleExtract() {
  if (!currentFile) return;

  const wantText = document.getElementById('extractText').checked;
  const wantImages = document.getElementById('extractImages').checked;

  if (!wantText && !wantImages) {
    showToast('Please select at least one extraction option.');
    return;
  }

  // Loading state
  setLoading(true);

  try {
    // Step 1: Convert image to base64
    const base64 = await fileToBase64(currentFile);

    // Step 2: Upload to Supabase Storage
    showToast('📤 Uploading to cloud...');
    currentFileUrl = await uploadFileToSupabase(currentFile);

    // Step 3: Extract using Claude AI
    showToast('🤖 AI extracting content...');
    const result = await extractWithClaude(base64, currentFile.type, wantText, wantImages);

    // Step 4: Show results
    lastExtractionResult = {
      fileName: currentFile.name,
      originalUrl: currentFileUrl,
      extractedText: result.text || '',
      imageUrl: currentFileUrl
    };

    showResults(result, wantText, wantImages);
    showToast('✅ Extraction complete!');

  } catch (err) {
    console.error(err);
    showToast('❌ ' + (err.message || 'Extraction failed. Check your API keys.'));
  } finally {
    setLoading(false);
  }
}

// ============================================================
//  CLAUDE AI EXTRACTION
// ============================================================

async function extractWithClaude(base64Data, mimeType, wantText, wantImages) {
  const parts = [];
  if (wantText) parts.push('1. Extract ALL text you can see in this poster/image. Return it verbatim, preserving line breaks. Label this section with "TEXT:"');
  if (wantImages) parts.push('2. Describe any distinct visual/graphic elements (logos, icons, illustrations, photos) you see, separated from the text. Label with "IMAGES_DESCRIPTION:" and list each visual element.');
  parts.push('If a section is empty, still include the label with "None found."');
  parts.push('Do NOT add any extra commentary. Just the labeled sections.');

  const prompt = parts.join('\n');

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': CLAUDE_API_KEY,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model: 'claude-opus-4-5',
      max_tokens: 2000,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mimeType || 'image/jpeg',
              data: base64Data
            }
          },
          {
            type: 'text',
            text: prompt
          }
        ]
      }]
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || 'Claude API error');
  }

  const data = await response.json();
  const raw = data.content[0]?.text || '';

  return parseClaudeResponse(raw, wantText, wantImages);
}

function parseClaudeResponse(raw, wantText, wantImages) {
  let text = '';
  let imageDesc = '';

  const textMatch = raw.match(/TEXT:([\s\S]*?)(?=IMAGES_DESCRIPTION:|$)/i);
  const imgMatch = raw.match(/IMAGES_DESCRIPTION:([\s\S]*?)$/i);

  if (wantText && textMatch) text = textMatch[1].trim();
  if (wantImages && imgMatch) imageDesc = imgMatch[1].trim();

  return { text, imageDesc };
}

// ============================================================
//  SHOW RESULTS
// ============================================================

function showResults(result, wantText, wantImages) {
  const resultsSection = document.getElementById('results');
  resultsSection.style.display = 'block';

  // Text result
  const textCard = document.getElementById('textCard');
  const extractedText = document.getElementById('extractedText');
  if (wantText) {
    textCard.style.display = 'flex';
    extractedText.value = result.text || 'No text found in this image.';
  } else {
    textCard.style.display = 'none';
  }

  // Image result — show original image + AI description
  const imageCard = document.getElementById('imageCard');
  const extractedImage = document.getElementById('extractedImage');
  const noImageMsg = document.getElementById('noImageMsg');
  const imgDownloadBtn = document.getElementById('imgDownloadBtn');

  if (wantImages) {
    imageCard.style.display = 'flex';
    // Show the original poster as the "extracted" image
    extractedImage.src = previewImg.src;
    extractedImage.style.display = 'block';
    noImageMsg.style.display = 'none';
    imgDownloadBtn.style.display = 'inline-flex';

    // Append image description below
    let descEl = document.getElementById('imgDesc');
    if (!descEl) {
      descEl = document.createElement('p');
      descEl.id = 'imgDesc';
      descEl.style.cssText = 'margin-top:0.75rem;font-size:0.82rem;color:var(--text2);line-height:1.5;';
      document.querySelector('.img-result-body').appendChild(descEl);
    }
    descEl.textContent = result.imageDesc ? '🎨 Visual elements: ' + result.imageDesc : '';
  } else {
    imageCard.style.display = 'none';
  }

  // Smooth scroll to results
  setTimeout(() => resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  document.getElementById('saveMsg').style.display = 'none';
}

// ============================================================
//  HISTORY
// ============================================================

async function loadHistory() {
  try {
    const items = await fetchHistory();
    renderHistory(items);
  } catch (e) {
    console.warn('History load failed (Supabase not configured yet):', e.message);
  }
}

function renderHistory(items) {
  const grid = document.getElementById('historyGrid');
  if (!items || items.length === 0) {
    grid.innerHTML = '<div class="empty-history">No history yet. Upload a poster to get started!</div>';
    return;
  }

  grid.innerHTML = items.map(item => `
    <div class="history-card">
      ${item.original_url
        ? `<img src="${item.original_url}" alt="${item.file_name}" onerror="this.style.display='none'" />`
        : '<div style="height:150px;background:var(--bg3);"></div>'
      }
      <div class="history-card-body">
        <h4>${item.file_name || 'Untitled'}</h4>
        <p>${new Date(item.created_at).toLocaleString()}</p>
        ${item.extracted_text
          ? `<div class="history-card-text">${item.extracted_text}</div>`
          : '<div class="history-card-text" style="opacity:0.5">No text extracted</div>'
        }
        <div class="history-card-actions">
          <button class="btn-hist" onclick="viewHistoryItem(${item.id})">👁 View</button>
          <button class="btn-hist" onclick="deleteHistoryItem(${item.id}, this)">🗑 Delete</button>
        </div>
      </div>
    </div>
  `).join('');
}

function viewHistoryItem(id) {
  showToast('ℹ️ Click the card to view details in a future update!');
}

async function deleteHistoryItem(id, btn) {
  btn.textContent = '...';
  try {
    await deleteExtraction(id);
    showToast('🗑 Deleted.');
    await loadHistory();
  } catch (e) {
    showToast('❌ Delete failed');
    btn.textContent = '🗑 Delete';
  }
}

async function saveToHistory() {
  if (!lastExtractionResult) return;
  try {
    await saveExtractionToDB(lastExtractionResult);
    document.getElementById('saveMsg').style.display = 'inline';
    showToast('💾 Saved to history!');
    await loadHistory();
  } catch (e) {
    showToast('❌ Save failed. Check Supabase config.');
    console.error(e);
  }
}

// ============================================================
//  UTILITIES
// ============================================================

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function setLoading(on) {
  extractBtn.disabled = on;
  document.getElementById('btnText').style.display = on ? 'none' : 'inline';
  document.getElementById('spinner').style.display = on ? 'block' : 'none';
}

function copyText() {
  const text = document.getElementById('extractedText').value;
  navigator.clipboard.writeText(text).then(() => showToast('📋 Copied to clipboard!'));
}

function downloadText() {
  const text = document.getElementById('extractedText').value;
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'extracted-text.txt';
  a.click();
  URL.revokeObjectURL(url);
  showToast('⬇ Downloaded!');
}

function downloadImage() {
  const img = document.getElementById('extractedImage');
  if (!img.src || img.src === window.location.href) return;
  const a = document.createElement('a');
  a.href = img.src;
  a.download = 'extracted-image.jpg';
  a.click();
  showToast('⬇ Image downloaded!');
}

let toastTimer;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

// ============================================================
//  INIT
// ============================================================
window.addEventListener('DOMContentLoaded', () => {
  loadHistory();
});

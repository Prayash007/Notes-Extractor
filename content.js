// Content script for YouTube Lecture Notes extension
// Injects overlay panel on YouTube watch pages

console.log('YouTube Lecture Notes: Content script loaded');

// Global state
let currentVideoUrl = '';
let currentSubject = '';
let notesData = { subjects: {} };
let overlayVisible = true;
let pendingScreenshot = null; // Store screenshot before adding to note

// Wait for page to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

function init() {
  // Check if we're on a YouTube watch page
  if (!window.location.href.includes('youtube.com/watch')) {
    console.log('Not on a YouTube watch page');
    return;
  }
  
  console.log('Initializing YouTube Lecture Notes overlay');
  
  // Load data from storage
  loadNotesData().then(() => {
    createOverlay();
    setupEventListeners();
    updateCurrentVideo();
    autoSelectSubjectForCurrentVideo();
    loadNotesForCurrentVideo();
  });
}

// Load notes data from chrome.storage.local
async function loadNotesData() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['subjects'], (result) => {
      if (result.subjects) {
        notesData.subjects = result.subjects;
        migrateAddedAt();
      }
      console.log('Loaded notes data:', notesData);
      resolve();
    });
  });
}

// Backfill addedAt on legacy notes that don't have it
function migrateAddedAt() {
  let migrated = false;
  for (const subject of Object.keys(notesData.subjects)) {
    const videos = notesData.subjects[subject];
    const urls = Object.keys(videos);
    urls.forEach((url, videoIndex) => {
      const notes = videos[url];
      if (!Array.isArray(notes)) return;
      // Use a base time far in the past, incrementing per video so order is preserved
      const baseTime = videoIndex + 1; // small sequential numbers sort correctly
      notes.forEach((note) => {
        if (!note.addedAt) {
          note.addedAt = baseTime;
          migrated = true;
        }
      });
    });
  }
  if (migrated) {
    chrome.storage.local.set({ subjects: notesData.subjects }, () => {
      console.log('Migrated legacy notes with addedAt timestamps');
    });
  }
}

// Save notes data to chrome.storage.local
function saveNotesData() {
  chrome.storage.local.set({ subjects: notesData.subjects }, () => {
    console.log('Notes saved to storage');
    showTemporaryMessage('Notes saved!');
  });
}

// Create the overlay panel
function createOverlay() {
  // Check if overlay already exists
  if (document.getElementById('yt-notes-overlay')) {
    console.log('Overlay already exists');
    return;
  }
  
  const overlay = document.createElement('div');
  overlay.id = 'yt-notes-overlay';
  overlay.innerHTML = `
    <div class="notes-header">
      <h3>📝 Lecture Notes</h3>
      <button class="notes-close-btn" id="notes-close-btn" title="Close (Alt+N)">×</button>
    </div>
    <div class="notes-content">
      <div class="subject-section">
        <label for="subject-select">Subject:</label>
        <select id="subject-select">
          <option value="">Select or create subject...</option>
        </select>
        <button id="new-subject-btn" title="Create new subject">+</button>
      </div>
      
      <div class="note-input-section">
        <textarea 
          id="note-textarea" 
          placeholder="Type your note here... (Alt+T to add with timestamp)"
        ></textarea>
        <div class="screenshot-preview" id="screenshot-preview">
          <img id="screenshot-img" src="" alt="Screenshot">
          <button class="screenshot-remove" id="screenshot-remove" title="Remove screenshot">×</button>
        </div>
        <div class="button-row">
          <button id="add-note-btn">🕒 Add Timestamped Note</button>
          <button id="screenshot-btn" title="Capture screenshot">📸 Screenshot</button>
        </div>
      </div>
      
      <div class="notes-list-section">
        <h4>Notes for this video:</h4>
        <div id="notes-list"></div>
      </div>
      
      <div class="action-buttons">
        <button id="save-notes-btn">💾 Save</button>
        <button id="export-pdf-btn">📄 Export PDF</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(overlay);
  
  // Add screenshot modal
  const modal = document.createElement('div');
  modal.className = 'screenshot-modal';
  modal.id = 'screenshot-modal';
  modal.innerHTML = `
    <button class="screenshot-modal-close" id="screenshot-modal-close">×</button>
    <img id="screenshot-modal-img" src="" alt="Screenshot">
  `;
  document.body.appendChild(modal);
  
  console.log('Overlay created and added to page');
  
  // Make overlay draggable
  makeDraggable(overlay);
  
  // Populate subject dropdown
  populateSubjectDropdown();
}

// Make overlay draggable
function makeDraggable(element) {
  const header = element.querySelector('.notes-header');
  let isDragging = false;
  let currentX;
  let currentY;
  let initialX;
  let initialY;
  
  header.addEventListener('mousedown', (e) => {
    // Don't drag if clicking on close button
    if (e.target.id === 'notes-close-btn') return;
    
    isDragging = true;
    initialX = e.clientX - element.offsetLeft;
    initialY = e.clientY - element.offsetTop;
    
    header.style.cursor = 'grabbing';
  });
  
  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    
    e.preventDefault();
    currentX = e.clientX - initialX;
    currentY = e.clientY - initialY;
    
    element.style.left = currentX + 'px';
    element.style.top = currentY + 'px';
    element.style.right = 'auto';
  });
  
  document.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      header.style.cursor = 'move';
    }
  });
}

// Setup event listeners
function setupEventListeners() {
  // Close button
  document.getElementById('notes-close-btn')?.addEventListener('click', toggleOverlay);
  
  // Subject dropdown
  document.getElementById('subject-select')?.addEventListener('change', (e) => {
    currentSubject = e.target.value;
    console.log('Subject changed to:', currentSubject);
  });
  
  // New subject button
  document.getElementById('new-subject-btn')?.addEventListener('click', createNewSubject);
  
  // Add note button
  document.getElementById('add-note-btn')?.addEventListener('click', addTimestampedNote);
  
  // Screenshot button
  document.getElementById('screenshot-btn')?.addEventListener('click', captureScreenshot);
  
  // Remove screenshot button
  document.getElementById('screenshot-remove')?.addEventListener('click', removePendingScreenshot);
  
  // Screenshot modal close
  document.getElementById('screenshot-modal-close')?.addEventListener('click', closeScreenshotModal);
  document.getElementById('screenshot-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'screenshot-modal') {
      closeScreenshotModal();
    }
  });
  
  // Enter key in textarea to add note
  document.getElementById('note-textarea')?.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      addTimestampedNote();
    }
  });
  
  // Save button
  document.getElementById('save-notes-btn')?.addEventListener('click', saveNotesData);
  
  // Export PDF button
  document.getElementById('export-pdf-btn')?.addEventListener('click', exportCurrentVideoAsPDF);
  
  // Listen for URL changes (YouTube is a SPA)
  let lastUrl = location.href;
  new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
      lastUrl = url;
      onUrlChange();
    }
  }).observe(document, { subtree: true, childList: true });
  
  // Listen for messages from background script (keyboard shortcuts)
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('Content script received message:', request);
    
    if (request.action === 'toggle-overlay') {
      toggleOverlay();
    } else if (request.action === 'add-note') {
      addTimestampedNote();
    } else if (request.action === 'export-pdf') {
      exportCurrentVideoAsPDF();
    }
    
    sendResponse({ success: true });
  });
}

// Handle URL changes
function onUrlChange() {
  console.log('URL changed, updating video');
  updateCurrentVideo();
  // Reload data from storage in case notes were added from another tab/session
  loadNotesData().then(() => {
    populateSubjectDropdown();
    autoSelectSubjectForCurrentVideo();
    loadNotesForCurrentVideo();
  });
}

// Auto-select the subject that contains notes for the current video
function autoSelectSubjectForCurrentVideo() {
  if (!currentVideoUrl) return;

  // Check if the currently selected subject already has notes for this video
  if (currentSubject && notesData.subjects[currentSubject]?.[currentVideoUrl]?.length > 0) {
    return; // already correct
  }

  // Search all subjects for one that has notes for this video
  for (const subject of Object.keys(notesData.subjects)) {
    const videos = notesData.subjects[subject];
    if (videos[currentVideoUrl] && videos[currentVideoUrl].length > 0) {
      currentSubject = subject;
      const select = document.getElementById('subject-select');
      if (select) select.value = subject;
      console.log('Auto-selected subject for current video:', subject);
      return;
    }
  }
}

// Update current video URL
function updateCurrentVideo() {
  const urlParams = new URLSearchParams(window.location.search);
  const videoId = urlParams.get('v');
  
  if (videoId) {
    currentVideoUrl = `https://www.youtube.com/watch?v=${videoId}`;
    console.log('Current video URL:', currentVideoUrl);
  }
}

// Get current video timestamp
function getCurrentTimestamp() {
  const video = document.querySelector('video');
  if (!video) {
    console.error('Video element not found');
    return '00:00';
  }
  
  const seconds = Math.floor(video.currentTime);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  } else {
    return `${minutes}:${String(secs).padStart(2, '0')}`;
  }
}

// Seek video to timestamp
function seekToTimestamp(timestamp) {
  const video = document.querySelector('video');
  if (!video) {
    console.error('Video element not found');
    return;
  }
  
  // Parse timestamp (supports mm:ss and hh:mm:ss)
  const parts = timestamp.split(':').map(p => parseInt(p, 10));
  let seconds = 0;
  
  if (parts.length === 2) {
    // mm:ss
    seconds = parts[0] * 60 + parts[1];
  } else if (parts.length === 3) {
    // hh:mm:ss
    seconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  
  video.currentTime = seconds;
  console.log('Seeked to:', timestamp, '(', seconds, 'seconds)');
}

// Populate subject dropdown
function populateSubjectDropdown() {
  const select = document.getElementById('subject-select');
  if (!select) return;
  
  // Clear existing options except first
  while (select.options.length > 1) {
    select.remove(1);
  }
  
  // Add subjects from storage
  const subjects = Object.keys(notesData.subjects).sort();
  subjects.forEach(subject => {
    const option = document.createElement('option');
    option.value = subject;
    option.textContent = subject;
    select.appendChild(option);
  });
  
  // Set current subject if exists
  if (currentSubject && subjects.includes(currentSubject)) {
    select.value = currentSubject;
  } else if (subjects.length > 0) {
    select.value = subjects[0];
    currentSubject = subjects[0];
  }
}

// Create new subject
function createNewSubject() {
  const subjectName = prompt('Enter new subject name:');
  if (!subjectName || subjectName.trim() === '') {
    return;
  }
  
  const trimmedName = subjectName.trim();
  
  // Check if subject already exists
  if (notesData.subjects[trimmedName]) {
    alert('Subject already exists!');
    return;
  }
  
  // Create new subject
  notesData.subjects[trimmedName] = {};
  currentSubject = trimmedName;
  
  // Update dropdown
  populateSubjectDropdown();
  
  // Save to storage
  saveNotesData();
  
  console.log('Created new subject:', trimmedName);
}

// Add timestamped note
function addTimestampedNote() {
  const textarea = document.getElementById('note-textarea');
  const noteText = textarea?.value.trim();
  
  if (!noteText) {
    alert('Please enter a note!');
    return;
  }
  
  if (!currentSubject) {
    alert('Please select or create a subject first!');
    return;
  }
  
  if (!currentVideoUrl) {
    alert('Could not detect video URL!');
    return;
  }
  
  const timestamp = getCurrentTimestamp();
  
  // Initialize subject and video if needed
  if (!notesData.subjects[currentSubject]) {
    notesData.subjects[currentSubject] = {};
  }
  if (!notesData.subjects[currentSubject][currentVideoUrl]) {
    notesData.subjects[currentSubject][currentVideoUrl] = [];
  }
  
  // Add note with optional screenshot
  const note = {
    timestamp: timestamp,
    text: noteText,
    addedAt: Date.now()
  };
  
  // Add screenshot if available
  if (pendingScreenshot) {
    note.screenshot = pendingScreenshot;
  }
  
  notesData.subjects[currentSubject][currentVideoUrl].push(note);
  
  // Clear textarea and screenshot
  textarea.value = '';
  removePendingScreenshot();
  
  // Update display
  loadNotesForCurrentVideo();
  
  // Auto-save
  saveNotesData();
  
  console.log('Added note:', note);
}

// Load and display notes for current video
function loadNotesForCurrentVideo() {
  const notesList = document.getElementById('notes-list');
  if (!notesList) return;
  
  // Clear list
  notesList.innerHTML = '';
  
  // Get notes for current video
  let notes = [];
  if (currentSubject && currentVideoUrl) {
    notes = notesData.subjects[currentSubject]?.[currentVideoUrl] || [];
  }
  
  if (notes.length === 0) {
    notesList.innerHTML = '<div class="no-notes">No notes yet. Add your first note!</div>';
    return;
  }
  
  // Sort notes by timestamp
  notes.sort((a, b) => {
    const timeToSeconds = (ts) => {
      const parts = ts.split(':').map(p => parseInt(p, 10));
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      return 0;
    };
    return timeToSeconds(a.timestamp) - timeToSeconds(b.timestamp);
  });
  
  // Display notes
  notes.forEach((note, index) => {
    const noteItem = document.createElement('div');
    noteItem.className = 'note-item';
    
    const noteHeader = document.createElement('div');
    noteHeader.className = 'note-header';
    noteHeader.innerHTML = `
      <span class="note-timestamp" data-timestamp="${note.timestamp}">${note.timestamp}</span>
      <span class="note-text">${escapeHtml(note.text)}</span>
      <button class="note-delete" data-index="${index}" title="Delete note">×</button>
    `;
    
    noteItem.appendChild(noteHeader);
    
    // Add screenshot if available
    if (note.screenshot) {
      const screenshotImg = document.createElement('img');
      screenshotImg.className = 'note-screenshot';
      screenshotImg.src = note.screenshot;
      screenshotImg.alt = 'Note screenshot';
      screenshotImg.addEventListener('click', () => {
        showScreenshotModal(note.screenshot);
      });
      noteItem.appendChild(screenshotImg);
    }
    
    // Add click handler for timestamp
    noteHeader.querySelector('.note-timestamp').addEventListener('click', (e) => {
      seekToTimestamp(e.target.dataset.timestamp);
    });
    
    // Add click handler for delete button
    noteHeader.querySelector('.note-delete').addEventListener('click', (e) => {
      deleteNote(index);
    });
    
    notesList.appendChild(noteItem);
  });
}

// Delete a note
function deleteNote(index) {
  if (!currentSubject || !currentVideoUrl) return;
  
  const notes = notesData.subjects[currentSubject]?.[currentVideoUrl];
  if (!notes || index < 0 || index >= notes.length) return;
  
  if (confirm('Delete this note?')) {
    notes.splice(index, 1);
    loadNotesForCurrentVideo();
    saveNotesData();
  }
}

// Toggle overlay visibility
function toggleOverlay() {
  const overlay = document.getElementById('yt-notes-overlay');
  if (!overlay) return;
  
  overlayVisible = !overlayVisible;
  overlay.classList.toggle('hidden', !overlayVisible);
  
  console.log('Overlay toggled:', overlayVisible ? 'visible' : 'hidden');
}

// Export current video notes as PDF
async function exportCurrentVideoAsPDF() {
  if (!currentSubject || !currentVideoUrl) {
    alert('No subject or video selected!');
    return;
  }
  
  const notes = notesData.subjects[currentSubject]?.[currentVideoUrl];
  if (!notes || notes.length === 0) {
    alert('No notes to export!');
    return;
  }
  
  // Get video title
  const videoTitle = document.querySelector('h1.ytd-video-primary-info-renderer')?.textContent?.trim() 
                  || document.querySelector('yt-formatted-string.ytd-watch-metadata')?.textContent?.trim()
                  || 'YouTube Video';
  
  // Import and use jsPDF
  try {
    await loadJsPDF();
    generatePDF(currentSubject, videoTitle, currentVideoUrl, notes);
  } catch (error) {
    console.error('Error exporting PDF:', error);
    alert('Error exporting PDF. Please try again.');
  }
}

// Load jsPDF library
function loadJsPDF() {
  return new Promise((resolve, reject) => {
    if (window.jspdf) {
      resolve();
      return;
    }
    
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('jspdf.umd.min.js');
    script.onload = () => {
      console.log('jsPDF loaded');
      resolve();
    };
    script.onerror = () => {
      reject(new Error('Failed to load jsPDF. Make sure jspdf.umd.min.js is in the extension folder.'));
    };
    document.head.appendChild(script);
  });
}

/**
 * Strip emoji characters that jsPDF's default font cannot render.
 * Removes emoji presentation chars, dingbats, symbols, etc.
 */
function stripEmojis(text) {
  return text
    .replace(/[\u{1F600}-\u{1F64F}]/gu, '')   // Emoticons
    .replace(/[\u{1F300}-\u{1F5FF}]/gu, '')   // Misc Symbols & Pictographs
    .replace(/[\u{1F680}-\u{1F6FF}]/gu, '')   // Transport & Map
    .replace(/[\u{1F700}-\u{1F77F}]/gu, '')   // Alchemical Symbols
    .replace(/[\u{1F780}-\u{1F7FF}]/gu, '')   // Geometric Shapes Extended
    .replace(/[\u{1F800}-\u{1F8FF}]/gu, '')   // Supplemental Arrows-C
    .replace(/[\u{1F900}-\u{1F9FF}]/gu, '')   // Supplemental Symbols & Pictographs
    .replace(/[\u{1FA00}-\u{1FA6F}]/gu, '')   // Chess Symbols
    .replace(/[\u{1FA70}-\u{1FAFF}]/gu, '')   // Symbols & Pictographs Extended-A
    .replace(/[\u{2600}-\u{26FF}]/gu, '')     // Misc Symbols
    .replace(/[\u{2700}-\u{27BF}]/gu, '')     // Dingbats
    .replace(/[\u{FE00}-\u{FE0F}]/gu, '')     // Variation Selectors
    .replace(/[\u{200D}]/gu, '')              // Zero Width Joiner
    .replace(/[\u{20E3}]/gu, '')              // Combining Enclosing Keycap
    .replace(/[\u{E0020}-\u{E007F}]/gu, '')   // Tags
    .replace(/  +/g, ' ')                     // Collapse double spaces left behind
    .trim();
}

/**
 * Render text with **bold** markdown support and newline handling in jsPDF.
 * Respects line breaks from user input, handles **bold** markers,
 * and supports bullet points (* item).
 * Returns the new y position after rendering.
 */
function renderMarkdownText(doc, text, x, y, maxWidth, fontSize) {
  text = stripEmojis(text); // clean emojis before rendering
  const lineHeight = fontSize * 0.6;
  const bulletIndent = 8;
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageBottom = pageHeight - 20; // leave bottom margin

  function checkPage() {
    if (y > pageBottom) {
      doc.addPage();
      y = 25;
    }
  }

  // Split text into physical lines (respect user's Enter key presses)
  const lines = text.split(/\r?\n/);

  lines.forEach((line, lineIdx) => {
    checkPage();

    // Skip truly empty lines but add vertical spacing
    if (line.trim() === '') {
      y += lineHeight * 0.5;
      return;
    }

    // Detect bullet point lines (starting with * or - followed by space)
    let isBullet = false;
    let lineX = x;
    if (/^\s*[\*\-]\s+/.test(line)) {
      isBullet = true;
      line = line.replace(/^\s*[\*\-]\s+/, '');
      // Draw bullet dot
      doc.setFontSize(fontSize);
      doc.setFont(undefined, 'normal');
      doc.text('\u2022', x, y);
      lineX = x + bulletIndent;
    }

    // Parse **bold** segments within this line
    const segments = [];
    const regex = /\*\*(.+?)\*\*/g;
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        segments.push({ text: line.slice(lastIndex, match.index), bold: false });
      }
      segments.push({ text: match[1], bold: true });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < line.length) {
      segments.push({ text: line.slice(lastIndex), bold: false });
    }
    if (segments.length === 0) {
      segments.push({ text: line, bold: false });
    }

    // Build words array preserving bold metadata
    const words = [];
    segments.forEach(seg => {
      // Split on space boundaries but keep spaces as tokens for accurate measurement
      const parts = seg.text.split(/(\s+)/);
      parts.forEach(part => {
        if (part.length > 0) {
          words.push({ text: part, bold: seg.bold });
        }
      });
    });

    // Word-wrap and render within the available width
    let currentX = lineX;
    const effectiveMaxWidth = maxWidth - (isBullet ? bulletIndent : 0);
    doc.setFontSize(fontSize);

    words.forEach(word => {
      doc.setFont(undefined, word.bold ? 'bold' : 'normal');
      const wordWidth = doc.getTextWidth(word.text);

      // Wrap to next line if this word exceeds available width
      if (currentX + wordWidth > lineX + effectiveMaxWidth && currentX > lineX) {
        currentX = lineX;
        y += lineHeight;
        checkPage();
      }

      doc.text(word.text, currentX, y);
      currentX += wordWidth;
    });

    y += lineHeight; // advance past current line
  });

  doc.setFont(undefined, 'normal');
  return y;
}

// Generate PDF using jsPDF
function generatePDF(subject, videoTitle, videoUrl, notes) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  
  let y = 25;
  const lineHeight = 8;
  const margin = 20;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const maxWidth = pageWidth - 2 * margin;
  
  // Header background
  doc.setFillColor(62, 166, 255);
  doc.rect(0, 0, pageWidth, 35, 'F');
  
  // Title
  doc.setFontSize(22);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('YouTube Lecture Notes', margin, 20);
  
  doc.setTextColor(0, 0, 0);
  y = 45;
  
  // Subject with background
  doc.setFillColor(240, 240, 240);
  doc.roundedRect(margin - 5, y - 8, maxWidth + 10, 12, 2, 2, 'F');
  doc.setFontSize(16);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(62, 166, 255);
  doc.text(`Subject: ${stripEmojis(subject)}`, margin, y);
  doc.setTextColor(0, 0, 0);
  y += 18;
  
  // Video title
  doc.setFontSize(14);
  doc.setFont(undefined, 'bold');
  doc.text('Video:', margin, y);
  y += 8;
  
  doc.setFontSize(12);
  doc.setFont(undefined, 'normal');
  const titleLines = doc.splitTextToSize(stripEmojis(videoTitle), maxWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 7 + 8;
  
  // Video URL
  doc.setFontSize(10);
  doc.setTextColor(62, 166, 255);
  doc.textWithLink(videoUrl, margin, y, { url: videoUrl });
  doc.setTextColor(0, 0, 0);
  y += 12;
  
  // Export date
  doc.setFontSize(9);
  doc.setTextColor(128, 128, 128);
  doc.text(`Exported: ${new Date().toLocaleString()}`, margin, y);
  doc.setTextColor(0, 0, 0);
  y += 15;
  
  // Divider line
  doc.setDrawColor(62, 166, 255);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 10;
  
  // Notes section header
  doc.setFontSize(14);
  doc.setFont(undefined, 'bold');
  doc.text('Notes:', margin, y);
  y += 12;
  
  doc.setFont(undefined, 'normal');
  
  // Sort notes by timestamp
  const sortedNotes = [...notes].sort((a, b) => {
    const timeToSeconds = (ts) => {
      const parts = ts.split(':').map(p => parseInt(p, 10));
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      return 0;
    };
    return timeToSeconds(a.timestamp) - timeToSeconds(b.timestamp);
  });
  
  sortedNotes.forEach((note, index) => {
    // Check if we need a new page
    if (y > 260) {
      doc.addPage();
      y = 25;
    }
    
    // Note box background
    const noteStartY = y - 5;
    
    // Timestamp with badge style
    doc.setFillColor(62, 166, 255);
    doc.roundedRect(margin, y - 4, 25, 8, 1, 1, 'F');
    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text(note.timestamp, margin + 12.5, y + 1, { align: 'center' });
    
    // Note text - larger and more readable with bold markdown support
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.setFont(undefined, 'normal');
    y = renderMarkdownText(doc, note.text, margin + 30, y, maxWidth - 35, 12);
    
    y += 8;
    
    // Add screenshot if available
    if (note.screenshot) {
      // Check if we need a new page for the screenshot
      if (y > 180) {
        doc.addPage();
        y = 25;
      }
      
      try {
        // Smaller screenshot - 60% of page width
        const imgWidth = maxWidth * 0.6;
        const imgHeight = imgWidth * 0.5625; // 16:9 aspect ratio
        
        // Center the image
        const imgX = margin + (maxWidth - imgWidth) / 2;
        
        // Add a subtle border around screenshot
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(0.5);
        doc.rect(imgX - 2, y - 2, imgWidth + 4, imgHeight + 4);
        
        doc.addImage(note.screenshot, 'JPEG', imgX, y, imgWidth, imgHeight);
        y += imgHeight + 12;
      } catch (error) {
        console.error('Error adding screenshot to PDF:', error);
      }
    }
    
    // Add spacing between notes
    y += 5;
    
    // Draw separator line between notes (except last one)
    if (index < sortedNotes.length - 1) {
      doc.setDrawColor(220, 220, 220);
      doc.setLineWidth(0.3);
      doc.line(margin + 10, y, pageWidth - margin - 10, y);
      y += 8;
    }
  });
  
  // Footer on last page
  const totalPages = doc.internal.pages.length - 1;
  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  doc.text(`Generated by YouTube Lecture Notes Extension | Page ${totalPages}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
  
  // Save PDF
  const fileName = `${subject}_${videoTitle.substring(0, 30).replace(/[^a-z0-9]/gi, '_')}_notes.pdf`;
  doc.save(fileName);
  
  console.log('PDF generated:', fileName);
  showTemporaryMessage('PDF exported successfully!');
}

// Utility: Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Capture screenshot of current video frame
async function captureScreenshot() {
  try {
    const video = document.querySelector('video');
    if (!video) {
      alert('Video element not found!');
      return;
    }
    
    // Create canvas to capture video frame
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convert to data URL (base64)
    const screenshotData = canvas.toDataURL('image/jpeg', 0.8);
    
    // Store as pending screenshot
    pendingScreenshot = screenshotData;
    
    // Show preview
    const preview = document.getElementById('screenshot-preview');
    const img = document.getElementById('screenshot-img');
    
    if (preview && img) {
      img.src = screenshotData;
      preview.classList.add('show');
    }
    
    console.log('Screenshot captured');
    showTemporaryMessage('Screenshot captured! Add your note to attach it.');
    
  } catch (error) {
    console.error('Error capturing screenshot:', error);
    alert('Failed to capture screenshot. Please try again.');
  }
}

// Remove pending screenshot
function removePendingScreenshot() {
  pendingScreenshot = null;
  const preview = document.getElementById('screenshot-preview');
  const img = document.getElementById('screenshot-img');
  
  if (preview) {
    preview.classList.remove('show');
  }
  if (img) {
    img.src = '';
  }
}

// Show screenshot in modal
function showScreenshotModal(screenshotData) {
  const modal = document.getElementById('screenshot-modal');
  const img = document.getElementById('screenshot-modal-img');
  
  if (modal && img) {
    img.src = screenshotData;
    modal.classList.add('show');
  }
}

// Close screenshot modal
function closeScreenshotModal() {
  const modal = document.getElementById('screenshot-modal');
  if (modal) {
    modal.classList.remove('show');
  }
}

// Show temporary success message
function showTemporaryMessage(message) {
  const overlay = document.getElementById('yt-notes-overlay');
  if (!overlay) return;
  
  const msgDiv = document.createElement('div');
  msgDiv.textContent = message;
  msgDiv.style.cssText = `
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: #00c853;
    color: white;
    padding: 15px 25px;
    border-radius: 5px;
    font-weight: 600;
    z-index: 10000;
    box-shadow: 0 2px 10px rgba(0,0,0,0.3);
  `;
  
  overlay.appendChild(msgDiv);
  
  setTimeout(() => {
    msgDiv.remove();
  }, 2000);
}

console.log('YouTube Lecture Notes: Content script initialized');

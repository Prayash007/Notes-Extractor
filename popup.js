// Popup dashboard script for YouTube Lecture Notes extension

console.log('Popup script loaded');

let notesData = { subjects: {} };

// Initialize popup
document.addEventListener('DOMContentLoaded', () => {
  console.log('Popup DOM loaded');
  loadAndDisplayData();
  setupEventListeners();
});

// Load data from storage and display
async function loadAndDisplayData() {
  try {
    const result = await chrome.storage.local.get(['subjects']);
    if (result.subjects) {
      notesData.subjects = result.subjects;
      migrateAddedAt();
    }
    console.log('Loaded notes data:', notesData);
    displaySubjects();
  } catch (error) {
    console.error('Error loading data:', error);
  }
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
      const baseTime = videoIndex + 1;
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

// Setup event listeners
function setupEventListeners() {
  // Add subject button
  document.getElementById('add-subject-btn')?.addEventListener('click', addNewSubject);
}

// Display all subjects
function displaySubjects() {
  const container = document.getElementById('subjects-container');
  const emptyState = document.getElementById('empty-state');
  
  if (!container) return;
  
  const subjects = Object.keys(notesData.subjects);
  
  if (subjects.length === 0) {
    emptyState.style.display = 'block';
    // Remove all subject items
    container.querySelectorAll('.subject-item').forEach(item => item.remove());
    return;
  }
  
  emptyState.style.display = 'none';
  
  // Clear existing items except empty state
  container.querySelectorAll('.subject-item').forEach(item => item.remove());
  
  // Sort subjects alphabetically
  subjects.sort();
  
  // Create subject items
  subjects.forEach(subject => {
    const subjectItem = createSubjectItem(subject);
    container.appendChild(subjectItem);
  });
}

// Create subject item element
function createSubjectItem(subject) {
  const videos = notesData.subjects[subject];
  const videoCount = Object.keys(videos).length;
  
  const item = document.createElement('div');
  item.className = 'subject-item';
  item.dataset.subject = subject;
  
  item.innerHTML = `
    <div class="subject-header">
      <div class="subject-title">
        <span class="expand-icon">▶</span>
        <span>${escapeHtml(subject)}</span>
        <span class="video-count">(${videoCount} video${videoCount !== 1 ? 's' : ''})</span>
      </div>
      <div class="subject-actions">
        <button class="btn btn-secondary export-subject-btn" data-subject="${escapeHtml(subject)}">
          📄 Export
        </button>
        <button class="btn btn-danger delete-subject-btn" data-subject="${escapeHtml(subject)}">
          🗑️ Delete
        </button>
      </div>
    </div>
    <div class="videos-list" id="videos-${escapeHtml(subject).replace(/\s+/g, '-')}">
      ${videoCount > 0 ? '' : '<p style="color: #999; text-align: center; padding: 10px;">No videos yet</p>'}
    </div>
  `;
  
  // Toggle expand/collapse on header click
  const header = item.querySelector('.subject-header');
  const videosList = item.querySelector('.videos-list');
  
  header.addEventListener('click', (e) => {
    // Don't toggle if clicking on buttons
    if (e.target.closest('.btn')) return;
    
    header.classList.toggle('expanded');
    videosList.classList.toggle('expanded');
    
    // Load videos if expanding for the first time
    if (videosList.classList.contains('expanded') && videoCount > 0 && !videosList.dataset.loaded) {
      displayVideosForSubject(subject, videosList);
      videosList.dataset.loaded = 'true';
    }
  });
  
  // Export subject button
  item.querySelector('.export-subject-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    exportSubjectAsPDF(subject);
  });
  
  // Delete subject button
  item.querySelector('.delete-subject-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    deleteSubject(subject);
  });
  
  return item;
}

// Get the earliest addedAt timestamp from a video's notes (for sorting)
function getVideoAddedAt(notes) {
  if (!notes || notes.length === 0) return Infinity;
  let earliest = Infinity;
  for (const note of notes) {
    if (note.addedAt && note.addedAt < earliest) {
      earliest = note.addedAt;
    }
  }
  return earliest;
}

// Display videos for a subject
function displayVideosForSubject(subject, container) {
  const videos = notesData.subjects[subject];
  
  if (!videos) return;
  
  container.innerHTML = '';
  
  // Sort videos by when they were first watched (earliest addedAt)
  const videoUrls = Object.keys(videos).sort((a, b) => {
    return getVideoAddedAt(videos[a]) - getVideoAddedAt(videos[b]);
  });
  
  videoUrls.forEach(videoUrl => {
    const notes = videos[videoUrl];
    const videoItem = createVideoItem(subject, videoUrl, notes);
    container.appendChild(videoItem);
  });
}

// Create video item element
function createVideoItem(subject, videoUrl, notes) {
  const item = document.createElement('div');
  item.className = 'video-item';
  
  // Extract video title (would need to fetch from YouTube API in real implementation)
  const videoId = extractVideoId(videoUrl);
  const videoTitle = `Video ${videoId}`;
  
  const noteCount = notes.length;
  const previewNotes = notes.slice(0, 3); // Show first 3 notes
  
  item.innerHTML = `
    <div class="video-title" data-url="${escapeHtml(videoUrl)}">
      ${escapeHtml(videoTitle)}
    </div>
    <div class="video-url">${escapeHtml(videoUrl)}</div>
    <div class="notes-preview">
      <strong>${noteCount} note${noteCount !== 1 ? 's' : ''}</strong>
      ${previewNotes.map(note => `
        <div class="notes-preview-item">
          <span class="notes-preview-timestamp">${escapeHtml(note.timestamp)}</span>
          <span class="notes-preview-text">${escapeHtml(note.text)}</span>
        </div>
      `).join('')}
      ${noteCount > 3 ? `<div class="show-all-notes">Show all ${noteCount} notes...</div>` : ''}
    </div>
  `;
  
  // Click video title to open in new tab
  item.querySelector('.video-title').addEventListener('click', () => {
    chrome.tabs.create({ url: videoUrl });
  });
  
  // Show all notes
  const showAllBtn = item.querySelector('.show-all-notes');
  if (showAllBtn) {
    showAllBtn.addEventListener('click', () => {
      showAllNotesForVideo(subject, videoUrl, notes);
    });
  }
  
  return item;
}

// Show all notes for a video (expanded view)
function showAllNotesForVideo(subject, videoUrl, notes) {
  const videoItems = document.querySelectorAll('.video-item');
  
  videoItems.forEach(item => {
    const titleEl = item.querySelector('.video-title');
    if (titleEl && titleEl.dataset.url === videoUrl) {
      const preview = item.querySelector('.notes-preview');
      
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
      
      preview.innerHTML = `
        <strong>${notes.length} note${notes.length !== 1 ? 's' : ''}</strong>
        ${sortedNotes.map(note => `
          <div class="note-item-detailed">
            <span class="note-timestamp">${escapeHtml(note.timestamp)}</span>
            <span class="note-text">${escapeHtml(note.text)}</span>
          </div>
          ${note.screenshot ? `<img src="${note.screenshot}" style="max-width: 100%; margin-top: 5px; border-radius: 4px; border: 1px solid #3ea6ff;" alt="Screenshot">` : ''}
        `).join('')}
      `;
    }
  });
}

// Add new subject
function addNewSubject() {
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
  
  // Save to storage
  chrome.storage.local.set({ subjects: notesData.subjects }, () => {
    console.log('New subject created:', trimmedName);
    displaySubjects();
  });
}

// Delete subject
function deleteSubject(subject) {
  if (!confirm(`Delete subject "${subject}" and all its notes?`)) {
    return;
  }
  
  delete notesData.subjects[subject];
  
  // Save to storage
  chrome.storage.local.set({ subjects: notesData.subjects }, () => {
    console.log('Subject deleted:', subject);
    displaySubjects();
  });
}

// Export subject as PDF
async function exportSubjectAsPDF(subject) {
  const videos = notesData.subjects[subject];
  
  if (!videos || Object.keys(videos).length === 0) {
    alert('No videos with notes in this subject!');
    return;
  }
  
  try {
    await loadJsPDF();
    generateSubjectPDF(subject, videos);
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

// Generate PDF for entire subject
function generateSubjectPDF(subject, videos) {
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
  
  // Export info
  doc.setFontSize(11);
  doc.setFont(undefined, 'normal');
  doc.text(`Exported: ${new Date().toLocaleString()}`, margin, y);
  y += 8;
  
  const videoCount = Object.keys(videos).length;
  doc.setFontSize(11);
  doc.setTextColor(62, 166, 255);
  doc.text(`Total videos: ${videoCount}`, margin, y);
  doc.setTextColor(0, 0, 0);
  y += 15;
  
  // Divider line
  doc.setDrawColor(62, 166, 255);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 12;
  
  // Process each video in chronological watch order (first watched on top)
  const videoUrls = Object.keys(videos).sort((a, b) => {
    return getVideoAddedAt(videos[a]) - getVideoAddedAt(videos[b]);
  });
  
  videoUrls.forEach((videoUrl, videoIndex) => {
    const notes = videos[videoUrl];
    
    if (notes.length === 0) return;
    
    // Check if we need a new page for video header
    if (y > 230) {
      doc.addPage();
      y = 25;
    }
    
    // Video separator box
    if (videoIndex > 0) {
      doc.setDrawColor(220, 220, 220);
      doc.setLineWidth(0.5);
      doc.line(margin, y - 5, pageWidth - margin, y - 5);
      y += 5;
    }
    
    // Video header with background
    doc.setFillColor(245, 245, 245);
    doc.roundedRect(margin - 5, y - 6, maxWidth + 10, 18, 2, 2, 'F');
    
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(62, 166, 255);
    doc.text(`Video ${videoIndex + 1}`, margin, y);
    y += 10;
    
    // Video URL
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(100, 100, 100);
    const urlLines = doc.splitTextToSize(videoUrl, maxWidth - 10);
    doc.text(urlLines[0] + (urlLines.length > 1 ? '...' : ''), margin + 5, y);
    doc.setTextColor(0, 0, 0);
    y += 10;
    
    // Notes count
    doc.setFontSize(10);
    doc.setTextColor(128, 128, 128);
    doc.text(`${notes.length} note${notes.length !== 1 ? 's' : ''}`, margin + 5, y);
    doc.setTextColor(0, 0, 0);
    y += 12;
    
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
    
    // Notes
    sortedNotes.forEach((note) => {
      // Check if we need a new page
      if (y > 250) {
        doc.addPage();
        y = 25;
      }
      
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
        if (y > 170) {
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
      
      // Draw separator line between notes in same video
      if (sortedNotes.indexOf(note) < sortedNotes.length - 1) {
        doc.setDrawColor(230, 230, 230);
        doc.setLineWidth(0.2);
        doc.line(margin + 15, y, pageWidth - margin - 15, y);
        y += 6;
      }
    });
    
    y += 10; // Space between videos
  });
  
  // Footer on last page
  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  doc.text('Generated by YouTube Lecture Notes Extension', pageWidth / 2, pageHeight - 10, { align: 'center' });
  
  // Save PDF
  const fileName = `${subject.replace(/[^a-z0-9]/gi, '_')}_all_notes.pdf`;
  doc.save(fileName);
  
  console.log('PDF generated:', fileName);
}

// Extract video ID from URL
function extractVideoId(url) {
  const match = url.match(/[?&]v=([^&]+)/);
  return match ? match[1] : 'unknown';
}

// Utility: Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

console.log('Popup script initialized');

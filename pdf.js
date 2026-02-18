// PDF utility module for YouTube Lecture Notes extension
// This file provides PDF generation functionality using jsPDF

/**
 * Load jsPDF library dynamically
 * @returns {Promise} Resolves when jsPDF is loaded
 */
export async function loadJsPDF() {
  return new Promise((resolve, reject) => {
    if (window.jspdf) {
      resolve();
      return;
    }
    
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    script.onload = () => {
      console.log('jsPDF loaded successfully');
      resolve();
    };
    script.onerror = () => {
      reject(new Error('Failed to load jsPDF library'));
    };
    document.head.appendChild(script);
  });
}

/**
 * Generate PDF for a single video's notes
 * @param {string} subject - Subject name
 * @param {string} videoTitle - Video title
 * @param {string} videoUrl - Video URL
 * @param {Array} notes - Array of note objects with timestamp and text
 */
export function generateVideoPDF(subject, videoTitle, videoUrl, notes) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  
  let y = 20;
  const lineHeight = 7;
  const margin = 20;
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - 2 * margin;
  
  // Title
  doc.setFontSize(18);
  doc.setFont(undefined, 'bold');
  doc.text('YouTube Lecture Notes', margin, y);
  y += lineHeight * 2;
  
  // Subject
  doc.setFontSize(14);
  doc.text(`Subject: ${subject}`, margin, y);
  y += lineHeight * 1.5;
  
  // Video title
  doc.setFontSize(12);
  doc.setFont(undefined, 'normal');
  const titleLines = doc.splitTextToSize(`Video: ${videoTitle}`, maxWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * lineHeight + 5;
  
  // Video URL
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 255);
  doc.textWithLink(videoUrl, margin, y, { url: videoUrl });
  doc.setTextColor(0, 0, 0);
  y += lineHeight * 2;
  
  // Export date
  doc.setFontSize(9);
  doc.text(`Exported: ${new Date().toLocaleString()}`, margin, y);
  y += lineHeight * 2;
  
  // Notes section
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.text('Notes:', margin, y);
  y += lineHeight * 1.5;
  
  doc.setFont(undefined, 'normal');
  doc.setFontSize(10);
  
  // Sort notes by timestamp
  const sortedNotes = sortNotesByTimestamp(notes);
  
  sortedNotes.forEach((note, index) => {
    // Check if we need a new page
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
    
    // Timestamp
    doc.setFont(undefined, 'bold');
    doc.text(`[${note.timestamp}]`, margin, y);
    
    // Note text
    doc.setFont(undefined, 'normal');
    const noteLines = doc.splitTextToSize(note.text, maxWidth - 30);
    doc.text(noteLines, margin + 25, y);
    
    y += Math.max(noteLines.length * lineHeight, lineHeight) + 5;
  });
  
  // Save PDF
  const fileName = sanitizeFileName(`${subject}_${videoTitle}_notes.pdf`);
  doc.save(fileName);
  
  console.log('PDF generated:', fileName);
  return fileName;
}

/**
 * Generate PDF for all videos in a subject
 * @param {string} subject - Subject name
 * @param {Object} videos - Object with video URLs as keys and notes arrays as values
 */
export function generateSubjectPDF(subject, videos) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  
  let y = 20;
  const lineHeight = 7;
  const margin = 20;
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - 2 * margin;
  
  // Title page
  doc.setFontSize(20);
  doc.setFont(undefined, 'bold');
  doc.text('YouTube Lecture Notes', margin, y);
  y += lineHeight * 2;
  
  // Subject
  doc.setFontSize(16);
  doc.text(`Subject: ${subject}`, margin, y);
  y += lineHeight * 2;
  
  // Export info
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.text(`Exported: ${new Date().toLocaleString()}`, margin, y);
  y += lineHeight;
  
  const videoCount = Object.keys(videos).length;
  doc.text(`Total videos: ${videoCount}`, margin, y);
  y += lineHeight * 3;
  
  // Sort videos by when they were first watched (earliest addedAt)
  const videoUrls = Object.keys(videos).sort((a, b) => {
    const getAddedAt = (notes) => {
      if (!notes || notes.length === 0) return Infinity;
      let earliest = Infinity;
      for (const note of notes) {
        if (note.addedAt && note.addedAt < earliest) earliest = note.addedAt;
      }
      return earliest;
    };
    return getAddedAt(videos[a]) - getAddedAt(videos[b]);
  });
  
  videoUrls.forEach((videoUrl, videoIndex) => {
    const notes = videos[videoUrl];
    
    if (notes.length === 0) return;
    
    // Check if we need a new page for video header
    if (y > 240) {
      doc.addPage();
      y = 20;
    }
    
    // Video separator
    if (videoIndex > 0) {
      doc.setDrawColor(62, 166, 255);
      doc.line(margin, y, pageWidth - margin, y);
      y += lineHeight;
    }
    
    // Video header
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text(`Video ${videoIndex + 1}`, margin, y);
    y += lineHeight * 1.5;
    
    // Video URL
    doc.setFontSize(9);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(0, 0, 255);
    const urlLines = doc.splitTextToSize(videoUrl, maxWidth);
    doc.textWithLink(urlLines[0], margin, y, { url: videoUrl });
    doc.setTextColor(0, 0, 0);
    y += lineHeight * 1.5;
    
    // Notes count
    doc.setFontSize(10);
    doc.text(`${notes.length} note${notes.length !== 1 ? 's' : ''}`, margin, y);
    y += lineHeight * 1.5;
    
    // Sort notes by timestamp
    const sortedNotes = sortNotesByTimestamp(notes);
    
    // Notes
    sortedNotes.forEach((note) => {
      // Check if we need a new page
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      
      // Timestamp
      doc.setFont(undefined, 'bold');
      doc.text(`[${note.timestamp}]`, margin, y);
      
      // Note text
      doc.setFont(undefined, 'normal');
      const noteLines = doc.splitTextToSize(note.text, maxWidth - 30);
      doc.text(noteLines, margin + 25, y);
      
      y += Math.max(noteLines.length * lineHeight, lineHeight) + 3;
    });
    
    y += lineHeight; // Space between videos
  });
  
  // Save PDF
  const fileName = sanitizeFileName(`${subject}_all_notes.pdf`);
  doc.save(fileName);
  
  console.log('Subject PDF generated:', fileName);
  return fileName;
}

/**
 * Sort notes by timestamp
 * @param {Array} notes - Array of note objects
 * @returns {Array} Sorted array of notes
 */
function sortNotesByTimestamp(notes) {
  return [...notes].sort((a, b) => {
    const timeToSeconds = (ts) => {
      const parts = ts.split(':').map(p => parseInt(p, 10));
      if (parts.length === 2) {
        // mm:ss
        return parts[0] * 60 + parts[1];
      } else if (parts.length === 3) {
        // hh:mm:ss
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
      }
      return 0;
    };
    return timeToSeconds(a.timestamp) - timeToSeconds(b.timestamp);
  });
}

/**
 * Sanitize filename for safe file saving
 * @param {string} filename - Original filename
 * @returns {string} Sanitized filename
 */
function sanitizeFileName(filename) {
  return filename
    .substring(0, 100) // Limit length
    .replace(/[^a-z0-9_\-\.]/gi, '_') // Replace invalid characters
    .replace(/_+/g, '_') // Remove duplicate underscores
    .replace(/^_|_$/g, ''); // Remove leading/trailing underscores
}

/**
 * Parse timestamp string to seconds
 * @param {string} timestamp - Timestamp in format mm:ss or hh:mm:ss
 * @returns {number} Time in seconds
 */
export function timestampToSeconds(timestamp) {
  const parts = timestamp.split(':').map(p => parseInt(p, 10));
  
  if (parts.length === 2) {
    // mm:ss
    return parts[0] * 60 + parts[1];
  } else if (parts.length === 3) {
    // hh:mm:ss
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  
  return 0;
}

/**
 * Format seconds to timestamp string
 * @param {number} seconds - Time in seconds
 * @returns {string} Formatted timestamp (mm:ss or hh:mm:ss)
 */
export function secondsToTimestamp(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  } else {
    return `${minutes}:${String(secs).padStart(2, '0')}`;
  }
}

// Export default object with all functions
export default {
  loadJsPDF,
  generateVideoPDF,
  generateSubjectPDF,
  timestampToSeconds,
  secondsToTimestamp
};

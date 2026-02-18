# YouTube Lecture Notes - Chrome Extension

A Chrome Extension (Manifest V3) that helps you take quick, timestamped notes while watching YouTube lectures, organize them by subject, and export notes as PDF.

## Features

### 📝 Note Taking
- **Floating Overlay Panel** on YouTube watch pages
- **Draggable and resizable** panel
- **Timestamped Notes** - Automatically captures current video playback time
- **Screenshot Capture** - Attach video frame screenshots to your notes
- **Click timestamp** to jump to that point in the video
- **Click screenshot** to view full size
- **Subject Organization** - Group notes by subjects (e.g., "Machine Learning", "Data Structures")

### 💾 Storage
- Notes auto-save locally using Chrome's storage API
- Organized by Subject → Video URL → Notes
- All data stored locally on your device

### 📊 Dashboard
- **Extension Popup** shows all subjects and videos
- View all notes for each video
- Quick access to all your learning materials

### 📄 Export
- **Export to PDF** - Individual videos or entire subjects
- Includes video title, URL, and all timestamped notes
- **Includes screenshots** embedded in the PDF
- Professional formatting with jsPDF

### ⌨️ Keyboard Shortcuts
- `Alt + N` → Toggle notes overlay
- `Alt + T` → Add timestamped note
- `Alt + E` → Export current video notes as PDF

## Installation

1. **Download/Clone** this extension folder to your computer

2. **Create placeholder icons** (or add your own):
   - Create an `icons` folder in the extension directory
   - Add three icon files: `icon16.png`, `icon48.png`, `icon128.png`
   - Or use any square PNG images and name them accordingly

3. **Open Chrome** and navigate to `chrome://extensions/`

4. **Enable Developer Mode** (toggle in top-right corner)

5. **Click "Load unpacked"**

6. **Select the extension folder** (the folder containing `manifest.json`)

7. **Done!** The extension is now installed and ready to use

## Usage

### Taking Notes

1. Visit any YouTube video page (e.g., `https://www.youtube.com/watch?v=...`)

2. The notes overlay will automatically appear on the right side of the page

3. **Create or Select a Subject**:
   - Click the "+" button to create a new subject
   - Or select an existing subject from the dropdown

4. **Type your note** in the textarea (now larger for easier typing!)

5. **Optional: Capture a screenshot**:
   - Click the "📸 Screenshot" button to capture the current video frame
   - The screenshot preview will appear below the textarea
   - You can remove it by clicking the "×" button on the preview

6. **Click "Add Timestamped Note"** (or press `Alt + T`)
   - The current video timestamp is automatically captured
   - Your note (with optional screenshot) is saved immediately

7. **View your notes** below the textarea
   - Click any timestamp to jump to that point in the video
   - Click any screenshot to view it full-size
   - Click the "×" button to delete a note

### Managing Notes

1. **Click the extension icon** in your browser toolbar to open the dashboard

2. **View all subjects** and their videos

3. **Click a subject header** to expand and see all videos with notes

4. **Export options**:
   - Export a single video's notes (from the overlay on YouTube)
   - Export all notes for a subject (from the dashboard)

5. **Delete subjects** if no longer needed

### Organizing Your Notes

- Create subjects for different courses or topics
- All notes for videos within a subject are grouped together
- Notes persist across browser sessions
- Data stored locally - your privacy is protected

## File Structure

```
notes_ext/
├── manifest.json       # Extension configuration (Manifest V3)
├── background.js       # Service worker for keyboard shortcuts
├── content.js          # Main script for YouTube page overlay
├── popup.html          # Dashboard HTML
├── popup.js            # Dashboard functionality
├── popup.css           # Dashboard styling
├── style.css           # Overlay panel styling
├── pdf.js              # PDF export utilities
└── icons/              # Extension icons (you need to add these)
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

## Technical Details

- **Manifest Version**: V3
- **Permissions**: `activeTab`, `storage`, `scripting`
- **Host Permissions**: `*://www.youtube.com/*`
- **Libraries**: jsPDF (loaded from CDN for PDF generation)
- **Storage**: Chrome's `chrome.storage.local` API

## Data Structure

Notes are stored in the following structure:

```json
{
  "subjects": {
    "Machine Learning": {
      "https://www.youtube.com/watch?v=abc123": [
        { 
          "timestamp": "14:22", 
          "text": "Gradient Descent intuition",
          "screenshot": "data:image/jpeg;base64,..." 
        },
        { 
          "timestamp": "25:40", 
          "text": "Learning rate trade-off" 
        }
      ]
    },
    "Data Structures": {
      "https://www.youtube.com/watch?v=xyz789": [
        { "timestamp": "05:15", "text": "Binary tree traversal" }
      ]
    }
  }
}
```

## Creating Icons (Optional)

If you don't have custom icons, you can:

1. Create simple placeholder images using any image editor
2. Use free icon generators online
3. Or temporarily modify `manifest.json` to remove the icons section

**Quick placeholder method**:
- Create 16x16, 48x48, and 128x128 pixel PNG files
- Fill them with any color or simple design
- Save as `icon16.png`, `icon48.png`, `icon128.png` in an `icons/` folder

## Browser Compatibility

- **Chrome**: ✅ Fully supported
- **Edge**: ✅ Should work (Chromium-based)
- **Brave**: ✅ Should work (Chromium-based)
- **Firefox**: ❌ Requires Manifest V2 conversion

## Privacy

- All data is stored locally on your device
- No data is sent to external servers
- No tracking or analytics
- jsPDF library loaded from CDN only when exporting PDF

## Troubleshooting

### Extension doesn't load
- Make sure all files are in the same folder
- Check that `manifest.json` is valid JSON
- Try reloading the extension from `chrome://extensions/`

### Overlay doesn't appear on YouTube
- Make sure you're on a YouTube watch page (URL contains `/watch?v=`)
- Check browser console (F12) for any errors
- Try refreshing the YouTube page

### Notes not saving
- Check that the extension has storage permissions
- Look for errors in the browser console
- Try reinstalling the extension

### PDF export fails
- Make sure you have an internet connection (for jsPDF CDN)
- Check browser console for errors
- Try exporting with fewer notes first

## License

This is an educational MVP project. Feel free to modify and use as needed.

## Future Enhancements

Possible improvements for future versions:
- Dark/light theme toggle
- Video thumbnails in dashboard
- Search/filter notes
- Sync across devices
- Export to other formats (Markdown, JSON)
- Automatic video title fetching
- Tags/categories for notes
- Backup/restore functionality

---

**Happy Learning! 📚**

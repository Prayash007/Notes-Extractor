# Quick Installation Guide

## Step 1: Generate Icons

1. Open `icon-generator.html` in your web browser (Chrome recommended)
2. Click the "Download" button under each icon size
3. Save the three files (`icon16.png`, `icon48.png`, `icon128.png`) to the `icons/` folder

**Alternative**: If you skip this step, the extension will still work, but you'll need to temporarily remove or comment out the `"icons"` section in `manifest.json`.

## Step 2: Load Extension in Chrome

1. Open Chrome and go to: `chrome://extensions/`

2. Enable **Developer mode** (toggle in the top-right corner)

3. Click **"Load unpacked"**

4. Navigate to and select the `notes_ext` folder (the one containing `manifest.json`)

5. The extension should now appear in your extensions list!

## Step 3: Pin the Extension (Optional)

1. Click the puzzle piece icon 🧩 in Chrome's toolbar
2. Find "YouTube Lecture Notes" in the list
3. Click the pin icon 📌 to keep it visible

## Step 4: Test It Out!

1. Go to any YouTube video (e.g., `https://www.youtube.com/watch?v=dQw4w9WgXcQ`)

2. You should see the notes overlay panel on the right side

3. Try these features:
   - Create a new subject (click the "+" button)
   - Type a note and click "Add Timestamped Note"
   - Click a timestamp to jump to that point in the video
   - Click the extension icon to view your dashboard
   - Export your notes as PDF

## Troubleshooting

### Icons not showing?
- Make sure the icon files are in the `icons/` folder
- Check that filenames match exactly: `icon16.png`, `icon48.png`, `icon128.png`
- Or remove the `"icons"` section from `manifest.json` temporarily

### Overlay not appearing on YouTube?
- Make sure you're on a video page (URL should contain `/watch?v=`)
- Refresh the YouTube page
- Check the browser console (F12) for errors

### Can't load the extension?
- Make sure all files are in the same folder
- Check that `manifest.json` is valid (no syntax errors)
- Try restarting Chrome

## Keyboard Shortcuts

Once installed, you can use these shortcuts on YouTube video pages:

- **Alt + N** → Toggle notes overlay
- **Alt + T** → Add timestamped note
- **Alt + E** → Export current video notes as PDF

## Next Steps

1. Start watching a YouTube lecture
2. Create subjects for your courses
3. Take notes with timestamps
4. Export your notes as PDF for studying

**Enjoy learning! 📚**

---

## Project Structure

```
notes_ext/
├── manifest.json           ← Extension configuration
├── background.js           ← Handles keyboard shortcuts
├── content.js              ← Main overlay functionality
├── style.css               ← Overlay styling
├── popup.html              ← Dashboard HTML
├── popup.js                ← Dashboard logic
├── popup.css               ← Dashboard styling
├── pdf.js                  ← PDF export utilities
├── README.md               ← Full documentation
├── INSTALL.md              ← This file
├── icon-generator.html     ← Tool to create icons
└── icons/                  ← Icon files (create these!)
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

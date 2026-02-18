# 🚀 Quick Start - YouTube Lecture Notes

## Get Started in 3 Minutes!

### Step 1: Generate Icons (1 minute)
1. Open **`icon-generator.html`** in Chrome
2. Click "Download" under each icon (16px, 48px, 128px)
3. Save all three PNG files to the **`icons/`** folder

### Step 2: Load Extension (30 seconds)
1. Open Chrome → `chrome://extensions/`
2. Enable **"Developer mode"** (top-right toggle)
3. Click **"Load unpacked"**
4. Select the **`notes_ext`** folder
5. Done! ✅

### Step 3: Start Taking Notes (1 minute)
1. Go to any YouTube video
2. See the notes panel on the right side
3. Click **"+"** to create a subject (e.g., "Math")
4. Type a note
5. Click **"Add Timestamped Note"**
6. Your note is saved with the current video timestamp!

---

## 🎯 What You Can Do

### On YouTube Videos:
- ✍️ **Take notes** with automatic timestamps
- ⏱️ **Click timestamps** to jump to that moment in the video
- 📁 **Organize** notes by subjects
- 💾 **Auto-save** - no need to worry about losing notes
- 📄 **Export to PDF** - perfect for studying

### In the Extension Popup:
- 📚 **View all subjects** and their videos
- 🔍 **Browse notes** from all your lectures
- 📊 **Export entire subjects** as PDF
- 🗑️ **Delete old subjects** you don't need

### With Keyboard Shortcuts:
- **Alt + N** → Show/hide notes panel
- **Alt + T** → Add note instantly
- **Alt + E** → Export current video notes

---

## 📖 Example Usage

**Scenario**: You're watching a Machine Learning lecture

1. **Visit**: `https://www.youtube.com/watch?v=abc123`
2. **Create Subject**: Click "+", name it "Machine Learning"
3. **Take Notes**:
   - At 5:30 → Type "Gradient descent basics" → Add note
   - At 12:45 → Type "Learning rate explanation" → Add note
   - At 20:15 → Type "Cost function minimization" → Add note
4. **Review**: Click any timestamp to jump back
5. **Export**: Click "Export PDF" for offline studying
6. **Next Time**: Your notes are waiting when you return!

---

## 🎨 Your Extension Structure

```
notes_ext/
├── 📄 manifest.json          ← Extension config
├── ⚙️ background.js          ← Handles shortcuts
├── 🎬 content.js             ← YouTube overlay
├── 🎨 style.css              ← Overlay design
├── 🪟 popup.html             ← Dashboard view
├── 📊 popup.js               ← Dashboard logic
├── 💅 popup.css              ← Dashboard design
├── 📑 pdf.js                 ← PDF export
├── 🖼️ icons/                 ← Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── 📚 Documentation files
```

---

## 💡 Pro Tips

1. **Drag the panel** anywhere on screen that's comfortable
2. **Resize** to fit your workflow
3. **Use Alt+T** for super-fast note-taking
4. **Export regularly** to have offline backups
5. **Organize** with descriptive subject names
6. **Click timestamps** to review specific moments

---

## ❓ Need Help?

- **Full Documentation**: See `README.md`
- **Installation Guide**: See `INSTALL.md`
- **Feature List**: See `FEATURES.md`
- **Test Data**: See `sample-data.js`

---

## 🎉 You're All Set!

Start learning more effectively with timestamped notes on YouTube! 📚✨

---

**Made with ❤️ for learners everywhere**

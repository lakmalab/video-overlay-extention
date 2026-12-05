# 🚀 Quick Start Guide - Video Overlay Player Extension

## Installation (Do this first!)

1. Open Chrome and go to `chrome://extensions/`
2. Enable **"Developer mode"** (toggle in top-right corner)
3. Click **"Load unpacked"**
4. Select: **`C:/Users/Lakmal/.lmstudio/apps/bionic/projects/d49037d8-47f4-5808-9028-c707de117f8f/workspace/video-overlay-extension`**

## Testing the Extension

### Option 1: Use the Test Page (Recommended for debugging)
1. Open this file in Chrome: `C:/Users/Lakmal/.lmstudio/apps/bionic/projects/d49037d8-47f4-5808-9028-c707de117f8f/workspace/video-overlay-extension/test-page.html`
2. Click the extension icon in your toolbar
3. Check **"Enable Overlay"** and click "Auto-enable"
4. The overlay should appear on all three video players!

### Option 2: Test on Any Website
1. Go to any website with a video (YouTube, Vimeo, Netflix, etc.)
2. Click the extension icon in your toolbar
3. Check **"Enable Overlay"**
4. Refresh the page (F5)
5. The overlay should appear!

## Troubleshooting

### ❌ "Overlay is enabled" but no player appears?

**Solution 1: Reload the Extension**
1. Go to `chrome://extensions/`
2. Find "Video Overlay Player" card
3. Click the **refresh icon** (🔄) next to it
4. Refresh the webpage you're testing on

**Solution 2: Clear Chrome Storage**
1. In address bar, type: `chrome://settings/content/privacy`
2. Scroll down and click **"Clear data"**
3. Reload your test page

**Solution 3: Check Console for Errors**
1. Press `F12` to open DevTools
2. Go to the **Console** tab
3. Look for messages starting with 🎬, ✅, ❌
4. Share any error messages you see

### ❌ "Content script not responding"?

This usually means the content script isn't running. Try:
1. Reload the page (F5)
2. Make sure no other extensions are blocking it
3. Check if `chrome://extensions/` shows the extension as enabled

## How to Use Once Working

### Basic Controls (on the overlay):
- **👁️ Eye button**: Show/hide the overlay
- **▶️ Play/Pause**: Control video playback
- **1x Speed**: Click to cycle through speeds (0.5x, 1x, 1.25x, 1.5x, 2x)
- **⛶ Fullscreen**: Toggle fullscreen mode
- **🌙/☀️ Theme**: Switch between dark/light themes
- **Quality dropdown**: Choose video quality (Auto, 1080p, 720p, etc.)
- **✕ Close button**: Remove the overlay completely

### Popup Settings:
- **Enable Overlay**: Turn on/off the custom player
- **Auto-Enable**: Automatically enable when you visit pages with videos
- **Overlay Position**: Choose where it appears (Top Right, Top Left, Bottom Right, etc.)
- **Overlay Priority**: Set z-index to control layering

## Debug Mode

To see what's happening in real-time:

1. Open the test page: `test-page.html`
2. Press `F12` to open DevTools
3. Go to **Console** tab
4. You should see messages like:
   - 🎬 Video Overlay Player content script loaded
   - 🚀 Initializing Video Overlay Player...
   - ✅ Overlay injected successfully

If you don't see these messages, the extension isn't loading properly!

## Need Help?

Check the console (F12) for debug messages. Common patterns:
- `📺 Found video` = Extension detected a video ✓
- `✅ Overlay injected` = Custom player is showing ✓
- `❌ No video elements found` = Page has no detectable videos ⚠️

---

**Enjoy your custom video overlay!** 🎬✨
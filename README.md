# Video Overlay Player - Chrome Extension

A Chrome extension that overlays a custom video player on detected video players in web pages.

## Features

- ✅ Automatically detects video players on any webpage
- 🎬 Custom overlay player with modern UI
- 🗣️ Optional on-device automatic captions using Chrome's Web Speech API
- ⚙️ Configurable settings (position, z-index, auto-enable)
- 🎨 Beautiful gradient design with glass morphism effects
- 📱 Responsive and mobile-friendly
- 🔌 Full control via popup menu
- ✨ **4 Overlay Styles**: Modern, Minimal, Glass, Dark themes

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top-right corner)
3. Click "Load unpacked"
4. Select the `video-overlay-extension` folder
5. The extension is now installed!

## Usage

### Basic Use
- Visit any webpage with a video player
- The custom overlay will automatically appear when enabled
- Click the toggle button (👁️) to show/hide the overlay

### Popup Settings
Click the extension icon in the toolbar to access settings:

- **Enable Overlay**: Toggle on/off the custom player
- **Auto-Enable**: Automatically enable on page load
- **Ignore domain**: Disable the overlay on the current website; click again to restore it
- **Overlay Position**: Choose where the overlay appears (top-left, top-right, bottom-left, bottom-right, center)
- **Overlay Priority**: Set z-index to control layering order
- **Subtitle Style**: Customize subtitle appearance (size, color, background, position)
- **Automatic Captions**: In the overlay's subtitles menu, choose the spoken language and select **Generate captions**. Chrome may download its language model the first time. Recognition is configured for on-device processing; video audio is not sent to an external transcription service. Requires Chrome 139+ and a video that exposes an audio track. Captions follow interim speech recognition and show a rolling window of up to 12 recent words rather than keeping earlier dialogue on screen; they are not saved as an SRT/VTT file.
- **Subtitle Sync**: Readable native tracks are rendered by the overlay; standard remote VTT/SRT tracks are fetched if the browser hides their cues. Site caption menus, including YouTube's, are exposed when captions are not published as text tracks. Site-rendered captions can only be styled or synced when their cue timings are available; otherwise load an SRT/VTT file for timing controls.
- **Overlay Style**: Choose between 4 visual themes:
  - **Modern** (default): Gradient backgrounds with blur effects
  - **Minimal**: Clean, flat design with subtle shadows
  - **Glass**: Frosted glass effect with light transparency
  - **Dark**: High contrast dark theme

### Overlay Controls
Once enabled, the overlay provides:

- **Play/Pause**: Control video playback
- **Speed Selector**: Adjust playback speed (0.5x - 2x)
- **Fullscreen**: Toggle fullscreen mode
- **Theme Toggle**: Switch between dark/light themes
- **Quality Selector**: Choose video quality (Auto, 1080p, 720p, etc.)

## File Structure

```
video-overlay-extension/
├── manifest.json          # Extension configuration
├── background.js          # Background service worker
├── content/              # Content script modules (loaded in this order, shared scope)
│   ├── core.js           # Constants, settings, shared state & helpers
│   ├── site-dom.js       # Native controls hiding / site DOM detection
│   ├── prefetch.js       # Buffer prefetcher
│   ├── subtitles.js      # Subtitle parsing, track discovery, site scraping
│   ├── overlay.js        # Overlay player DOM & controls
│   └── player.js         # Scan loop, fullscreen, storage/message listeners
├── styles.css            # Overlay styling
├── popup.html            # Settings popup UI
├── popup.js              # Popup logic
└── icons/                # Raster icons used by the browser action
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

## How It Works

1. **Content Script** (`content/` modules):
   - Scans the page for video elements using multiple selectors
   - Injects a custom overlay player when enabled
   - Handles user interactions with overlay controls
   - Monitors DOM changes for new videos
   - Applies selected overlay style (Modern, Minimal, Glass, or Dark)

2. **Background Script** (`background.js`):
   - Manages extension lifecycle
   - Stores overlay state in Chrome storage
   - Communicates between popup and content scripts

2. **Background Script** (`background.js`):
   - Manages extension lifecycle
   - Stores overlay state in Chrome storage
   - Communicates between popup and content scripts

3. **Popup** (`popup.html/js`):
   - Provides settings interface
   - Allows users to configure overlay behavior
   - Sends commands to content scripts via messaging API

## Customization

### Modifying Video Selectors
Edit `content.js` and update the `CONFIG.videoSelectors` array:

```javascript
const CONFIG = {
  videoSelectors: [
    'video',                    // Standard HTML5 video
    '.video-player',            # Custom class selector
    '[data-video]',             # Data attribute selector
    'iframe[src*="youtube"]',   # YouTube iframes
    'iframe[src*="vimeo"]'      # Vimeo iframes
  ]
};
```

### Styling the Overlay
Edit `styles.css` to customize:
- Colors and gradients
- Font sizes and styles
- Animations
- Responsive breakpoints

## Troubleshooting

**Overlay not appearing?**
1. Check that "Enable Overlay" is checked in popup settings
2. Refresh the page after enabling
3. Ensure no other extensions are blocking the overlay

**Controls not working?**
1. Try toggling the overlay off and on again
2. Clear Chrome storage: `chrome://settings/content/privacy` → Site Settings → Storage → Clear data
3. Reload the page

## Overlay Styles Detail

### Modern (Default)
- Gradient backgrounds with smooth transitions
- Purple/pink accent colors
- Glass morphism blur effects
- Best for: Dark-themed websites, streaming platforms

### Minimal
- Clean, flat design
- Subtle shadows and borders
- Light color palette
- Best for: Professional sites, documentation pages

### Glass
- Frosted glass effect with light transparency
- White/light backgrounds
- Soft blur effects
- Best for: Light-themed websites, portfolios

### Dark
- High contrast dark theme
- Red accent progress bar
- Deep black backgrounds
- Best for: Gaming sites, media platforms

## Browser Compatibility

- ✅ Chrome 88+
- ✅ Edge 88+ (Chromium-based)
- ❌ Firefox (requires different manifest format)
- ❌ Safari (requires WebExtension API support)

## License

MIT License - Feel free to modify and distribute!

---

Made with ❤️ for better video watching experiences
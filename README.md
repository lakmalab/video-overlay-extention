# TopFrame — Video Overlay for Chrome

<p align="center">
  <img src="popupImage_dark.png" alt="TopFrame settings popup" width="420">
</p>

TopFrame overlays a custom player on top of the HTML5 videos found on any webpage — your own controls, a styled subtitle engine with sync tools, buffer preloading, and four visual themes. Nothing is replaced on the site itself; the overlay sits on top and can be ignored or disabled per-domain.

## Features

- 🎬 **Custom overlay player** on any detected `<video>` — play/pause, ±10s seek, speed, fullscreen, loop, zoom/page-fill, and download
- 💬 **Subtitle engine** — restyle subtitles (size 10–72px, color, background, position), sync them with a ±offset and drag timeline, or load your own SRT/VTT files
- 🌐 **OpenSubtitles search** built into the subtitles menu, with optional API key
- 🗣️ **On-device automatic captions** via Chrome's speech recognition (no audio leaves the machine)
- ⏩ **5-minute buffer prefetch** — range-requests video chunks ahead of playback
- 🎨 **4 overlay themes**: Modern, Minimal, Glass, Dark
- ⚙️ **Per-domain control** — ignore any site with one click
- 📱 Works in all frames, responsive down to small embeds

## Popup at a glance

<p align="center">
  <img src="popupImage_dark.png" alt="Popup — dark theme" width="240">
  <img src="popupImage_dark_bluepurple.png" alt="Popup — blue-purple accent" width="240">
</p>

| Control | What it does |
|---|---|
| **Overlay Engine** | Master on/off switch |
| **Auto-Attach** | Inject the overlay automatically on page load |
| **Strip Native** | Hide the site's default control bar |
| **Idle Fade** | Auto-hide the overlay HUD when the mouse is idle |
| **5m Buffer** | Preload video chunks up to 5 minutes ahead |
| **Layer Priority** | Normal / Elevated / Max Top z-index presets |
| **Overlay Style** | Pick one of the 4 visual themes |
| **Advanced Settings** | Seek amounts, z-index, auto-captions, ignore list |
| **Ignore domain** | Disable the overlay on the current site (click again to restore) |

The counter and refresh button in the header show how many videos were detected in the current tab.

## Installation

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select this folder
5. Visit any page with a video — the overlay appears automatically

> TopFrame requests the `downloads` permission so the download button can hand URLs to Chrome's download manager.

## Using the overlay

- **Playback** — play/pause, rewind/forward (default 10s, configurable), speed menu (0.5x–2x), loop, fullscreen
- **Zoom / Aspect** — Fit, Fill (crop), or 125–200% scaling; page-fill expands the video to the whole viewport
- **Subtitles (CC)** — three tabs:
  - **Tracks** — pick a native/subtitle track, or generate on-device captions; load external SRT/VTT files
  - **Search** — query OpenSubtitles by title (optionally with an API key) and load results
  - **Style** — size slider + stepper (10–72px), background, position, color, plus a **Sync Offset** row and a draggable cue timeline for fine sync adjustments
- **Download** — saves the video source; for MSE/HLS sites it falls back to the real media URL the page fetched, or saves the HLS playlist for conversion with VLC/ffmpeg

## Overlay themes

| Theme | Look | Best for |
|---|---|---|
| **Modern** (default) | Gradients, glass blur, indigo accents | Streaming platforms, dark sites |
| **Minimal** | Flat, subtle shadows, quiet colors | Docs, professional sites |
| **Glass** | Frosted transparency | Light-themed sites |
| **Dark** | High contrast, red accent | Media and gaming sites |

## Project structure

```
video-overlay-extension/
├── manifest.json          # Extension configuration (MV3)
├── background.js          # Service worker: storage defaults, download + subtitle fetching, tab video counts
├── content/               # Content script modules — loaded in this order, shared scope
│   ├── core.js            # Constants, settings, shared state & helpers
│   ├── site-dom.js        # Native controls hiding / site DOM detection
│   ├── prefetch.js        # Buffer prefetcher
│   ├── subtitles.js       # SRT/VTT parsing, track discovery, OpenSubtitles & quality scraping
│   ├── overlay.js         # Overlay player DOM & controls
│   └── player.js          # Scan loop, fullscreen, storage/message listeners, init
├── styles.css             # Overlay + popup styling
├── popup.html / popup.js  # Settings popup UI
├── icons/                 # Browser action icons (SVG + PNG)
└── popupImage_*.png       # Popup screenshots used in this README
```

**How it fits together:** `content/` modules scan the page and inject the overlay; `background.js` owns storage defaults, performs downloads and cross-origin subtitle fetches, and relays per-tab video counts to the popup; the popup configures everything via `chrome.storage` and messaging.

## Customization

- **Styling** — everything visual lives in `styles.css` (colors, gradients, blur, breakpoints). Themes are defined in `OVERLAY_STYLES` in `content/core.js`.
- **Defaults** — `DEFAULT_SETTINGS` exists in both `content/core.js` and `background.js`; the background copy seeds fresh installs.
- **Subtitle defaults** — `DEFAULT_SUB_STYLE` in `content/core.js`.

## Troubleshooting

- **Overlay not appearing** — check the Overlay Engine toggle, refresh the page, and make sure the site isn't in the ignore list.
- **Subtitles not syncing** — site-rendered captions can only be styled/synced when their cue timings are exposed; otherwise load the SRT/VTT file directly in the Tracks tab.
- **Download fails on some sites** — stream URLs on protected sites are often tokenized or expire; this is a site-side limitation.
- **Captions unavailable** — on-device speech recognition requires Chrome 139+ and a video that exposes an audio track.

See [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for more.

## Compatibility

- ✅ Chrome / Chromium 88+ (Edge, Brave, etc.)
- ✅ Chrome 139+ for on-device automatic captions
- ❌ Firefox / Safari (not ported)

## License

MIT — modify and distribute freely.

---

Made with ❤️ for better video watching
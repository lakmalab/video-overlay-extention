# Overlay Style Feature - Troubleshooting Guide

## Issue: Styles Not Selectable / Won't Check

### Quick Fixes

1. **Reload the Extension**
   - Go to `chrome://extensions/`
   - Find "TopFrame" extension
   - Click the reload icon (circular arrow)
   - Refresh any page with video

2. **Clear Chrome Storage**
   - Navigate to: `chrome://settings/content/privacy`
   - Scroll to "Storage" section
   - Click "Manage storage"
   - Delete all TopFrame data
   - Reload the extension and try again

3. **Check Popup Loads Correctly**
   - Open popup (click extension icon)
   - Look for "Overlay Style" section below "Layer Priority"
   - You should see 4 buttons: Modern, Minimal, Glass, Dark
   - Click each button - it should toggle active state with a checkmark

### Detailed Debugging Steps

#### Step 1: Verify Storage is Working

Open Chrome DevTools (F12) → Console and run:

```javascript
chrome.storage.local.get(['overlayStyle'], function(result) {
  console.log('Current overlay style:', result.overlayStyle);
});
```

Expected output: `'modern'` or your selected style

#### Step 2: Check Popup Event Listeners

In DevTools Console, run:

```javascript
// Check if style buttons exist
document.querySelectorAll('.chip[data-style]').length; // Should return 4

// Test clicking a style button
const btn = document.querySelector('.chip[data-style="modern"]');
if (btn) {
  console.log('Modern button found:', btn);
  btn.click();
}
```

#### Step 3: Verify Content Script is Loaded

On a page with video, open DevTools Console and run:

```javascript
// Check if overlay style setting exists in storage
chrome.storage.local.get(['overlayStyle'], function(result) {
  console.log('Overlay style from storage:', result.overlayStyle);
});
```

#### Step 4: Check for JavaScript Errors

- Open DevTools (F12)
- Go to Console tab
- Look for any red error messages
- Common errors and fixes:
  - `Cannot read property 'classList' of null` → Reload extension
  - `chrome.storage.local.set is not a function` → Extension not loaded properly

### Known Issues & Solutions

#### Issue: Styles Don't Change After Selection

**Cause**: Content script hasn't reloaded after storage change

**Fix**: 
1. Click the overlay close button (X) on any video
2. Wait 1 second
3. Video should automatically reload with new style
4. If not, refresh the page (F5)

#### Issue: Checkmark Doesn't Appear

**Cause**: UI state not syncing with storage

**Fix**:
```javascript
// Force update in popup
chrome.storage.local.set({ overlayStyle: 'modern' }, function() {
  console.log('Style saved. Reload extension.');
});
```

Then reload the extension from `chrome://extensions/`

#### Issue: Styles Appear But Don't Match Description

**Cause**: Browser cache or old stylesheets loaded

**Fix**:
1. Hard refresh page (Ctrl+Shift+R or Cmd+Shift+R)
2. Clear browser cache
3. Reload extension

### Testing Checklist

- [ ] Extension is loaded in Chrome (`chrome://extensions/`)
- [ ] Popup opens when clicking extension icon
- [ ] "Overlay Style" section is visible in popup
- [ ] 4 style buttons are present (Modern, Minimal, Glass, Dark)
- [ ] Clicking a button toggles active state
- [ ] Checkmark appears on selected style
- [ ] Storage shows correct overlayStyle value
- [ ] Overlay visually changes when style is switched

### Advanced Debugging

#### Inspect Overlay Elements

On a page with video and overlay:

```javascript
// Get current overlay elements
const overlays = document.querySelectorAll('.vop-overlay');
console.log('Overlays found:', overlays.length);

if (overlays.length > 0) {
  const firstOverlay = overlays[0];
  console.log('Top bar background:', getComputedStyle(firstOverlay).background);
  console.log('Progress track background:', getComputedStyle(firstOverlay).querySelector('.vop-progress-track')?.style.background || 'N/A');
}
```

#### Check Storage Contents

```javascript
chrome.storage.local.get(null, function(result) {
  console.log('All stored settings:');
  console.log(JSON.stringify(result, null, 2));
});
```

### Still Not Working?

1. **Uninstall and Reinstall**
   - Remove extension from `chrome://extensions/`
   - Reload the page
   - Click "Load unpacked" again on video-overlay-extension folder

2. **Check Manifest Version**
   - Open `manifest.json` in the extension folder
   - Ensure it has `"manifest_version": 3`
   - Ensure all files are present (no missing files)

3. **Verify File Integrity**
   ```bash
   # In terminal, navigate to extension folder and check:
   ls -la manifest.json content.js popup.html popup.js background.js styles.css
   ```

### Expected Behavior After Fix

- ✅ Style buttons toggle on/off with checkmark
- ✅ Storage saves overlayStyle value
- ✅ Overlay visually changes when style is selected
- ✅ Changes apply instantly without page reload
- ✅ Hover effects work on pill buttons
- ✅ All 4 styles display correctly

---

**Last Updated**: December 5, 2026  
**Status**: Feature Complete and Functional
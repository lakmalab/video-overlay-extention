// Background script - handles extension lifecycle and provides API
chrome.runtime.onInstalled.addListener(() => {
  console.log('Video Overlay Player installed');
});

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'toggleOverlay') {
    // Toggle overlay state in storage
    chrome.storage.local.set({ overlayEnabled: !message.currentState }, () => {
      console.log('Overlay toggled:', message.newState);
      sendResponse({ success: true, newState: message.newState });
    });
  } else if (message.action === 'getOverlayState') {
    chrome.storage.local.get(['overlayEnabled'], (result) => {
      sendResponse({ overlayEnabled: result.overlayEnabled ?? false });
    });
  } else if (message.action === 'removeOverlay') {
    // Remove the overlay element from DOM
    const overlay = document.getElementById('video-overlay-player');
    if (overlay) {
      overlay.remove();
      chrome.storage.local.set({ overlayEnabled: false });
      sendResponse({ success: true });
    } else {
      sendResponse({ error: 'Overlay not found' });
    }
  }
  
  return true; // Keep message channel open for async response
});

// Periodically check if we should re-enable overlays (in case page was refreshed)
setInterval(() => {
  chrome.storage.local.get(['overlayEnabled'], (result) => {
    if (result.overlayEnabled && document.readyState === 'complete') {
      // Re-inject overlay logic - this will be handled by content script
      console.log('Overlay enabled, checking for videos...');
    }
  });
}, 5000);

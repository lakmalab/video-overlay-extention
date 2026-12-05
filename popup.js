// Popup script - handles extension settings
(function() {
  'use strict';

  // Load overlay state from storage
  function loadState() {
    chrome.storage.local.get(['overlayEnabled', 'autoEnable', 'position', 'zIndex'], (result) => {
      const overlayToggle = document.getElementById('overlay-toggle');
      const autoEnableToggle = document.getElementById('auto-enable-toggle');
      const positionSelect = document.getElementById('position-select');
      const zIndexSelect = document.getElementById('zindex-select');
      const statusDisplay = document.getElementById('status-display');

      // Set toggle states
      overlayToggle.checked = result.overlayEnabled ?? false;
      autoEnableToggle.checked = result.autoEnable ?? true;
      
      // Set position (default: top-right)
      const defaultPosition = 'top-right';
      const savedPosition = result.position || defaultPosition;
      positionSelect.value = savedPosition;

      // Set z-index (default: highest)
      const defaultZIndex = 2147483647;
      const savedZIndex = result.zIndex ?? defaultZIndex;
      zIndexSelect.value = savedZIndex;

      // Update status display
      updateStatus(result.overlayEnabled);
    });
  }

  // Toggle overlay enable/disable
  function toggleOverlay() {
    const isChecked = document.getElementById('overlay-toggle').checked;
    
    chrome.storage.local.set({
      overlayEnabled: isChecked,
      autoEnable: true // Reset auto-enable when manually toggled
    }, () => {
      console.log('Overlay enabled:', isChecked);
      
      if (isChecked) {
        // Send message to content script to inject overlay
        chrome.tabs.query({}, (tabs) => {
          tabs.forEach(tab => {
            if (tab.id && tab.url) {
              chrome.tabs.sendMessage(tab.id, {
                action: 'toggleOverlay',
                newState: true
              }).catch(err => console.log('Message not sent to content script:', err));
            }
          });
        });
      }

      updateStatus(isChecked);
    });
  }

  // Toggle auto-enable setting
  function toggleAutoEnable() {
    const isChecked = document.getElementById('auto-enable-toggle').checked;
    
    chrome.storage.local.set({
      autoEnable: isChecked,
      overlayEnabled: false // Disable overlay if auto-enable is turned off
    }, () => {
      console.log('Auto-enable:', isChecked);
      
      if (!isChecked) {
        removeOverlay();
      }

      updateStatus(false);
    });
  }

  // Change overlay position
  function changePosition() {
    const position = document.getElementById('position-select').value;
    
    chrome.storage.local.set({ position: position }, () => {
      console.log('Position changed to:', position);
      
      if (document.getElementById('overlay-toggle').checked) {
        // Re-inject overlay with new position
        chrome.tabs.query({}, (tabs) => {
          tabs.forEach(tab => {
            if (tab.id && tab.url) {
              chrome.tabs.sendMessage(tab.id, {
                action: 'toggleOverlay',
                newState: true
              }).catch(err => console.log('Message not sent:', err));
            }
          });
        });
      }
    });
  }

  // Change z-index
  function changeZIndex() {
    const zIndex = parseInt(document.getElementById('zindex-select').value);
    
    chrome.storage.local.set({ zIndex: zIndex }, () => {
      console.log('Z-index changed to:', zIndex);
      
      if (document.getElementById('overlay-toggle').checked) {
        // Re-inject overlay with new z-index
        chrome.tabs.query({}, (tabs) => {
          tabs.forEach(tab => {
            if (tab.id && tab.url) {
              chrome.tabs.sendMessage(tab.id, {
                action: 'toggleOverlay',
                newState: true
              }).catch(err => console.log('Message not sent:', err));
            }
          });
        });
      }
    });
  }

  // Update status display
  function updateStatus(enabled) {
    const statusDisplay = document.getElementById('status-display');
    
    if (enabled) {
      statusDisplay.textContent = '✅ Overlay is enabled';
      statusDisplay.className = 'status active';
    } else {
      statusDisplay.textContent = '❌ Overlay is disabled';
      statusDisplay.className = 'status inactive';
    }
  }

  // Remove overlay from all tabs
  function removeOverlay() {
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        if (tab.id && tab.url) {
          chrome.tabs.sendMessage(tab.id, {
            action: 'removeOverlay'
          }).catch(err => console.log('Message not sent:', err));
        }
      });
    });
  }

  // Listen for messages from content script
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'overlayStatus') {
      updateStatus(message.overlayEnabled);
      sendResponse({ success: true });
    }
    
    return true;
  });

  // Initialize on load
  loadState();

})();
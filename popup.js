// Popup script - handles extension settings and active tab status
(function() {
  'use strict';

  const DEFAULT_SETTINGS = {
    overlayEnabled: true,
    autoEnable: true,
    hideNativeControls: true,
    autoHideControls: true,
    preload5Min: true,
    zIndex: 2147483647
  };

  const overlayToggle = document.getElementById('overlay-toggle');
  const autoEnableToggle = document.getElementById('auto-enable-toggle');
  const hideNativeToggle = document.getElementById('hide-native-toggle');
  const autoHideToggle = document.getElementById('auto-hide-toggle');
  const preload5MinToggle = document.getElementById('preload-5min-toggle');
  const zIndexSelect = document.getElementById('zindex-select');
  const refreshBtn = document.getElementById('refresh-btn');
  const statusDisplay = document.getElementById('status-display');
  const statusText = document.getElementById('status-text');
  const videoCountBadge = document.getElementById('video-count-badge');

  function updateStatus(enabled) {
    if (enabled) {
      statusDisplay.className = 'status-bar active';
      statusText.textContent = 'Custom player overlay active';
    } else {
      statusDisplay.className = 'status-bar inactive';
      statusText.textContent = 'Overlay is disabled';
    }
  }

  function updateVideoCount(count) {
    const n = Number.isFinite(count) ? count : 0;
    videoCountBadge.textContent = `${n} ${n === 1 ? 'video' : 'videos'}`;
  }

  function sendToActiveTab(message, callback) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || !tab.id) {
        if (callback) callback(null);
        return;
      }
      chrome.tabs.sendMessage(tab.id, message, (response) => {
        if (chrome.runtime.lastError) {
          // Content script may not be injected on restricted pages (chrome://, etc.)
          if (callback) callback(null);
          return;
        }
        if (callback) callback(response);
      });
    });
  }

  function broadcastToAllTabs(message) {
    chrome.tabs.query({}, (tabs) => {
      if (!tabs) return;
      tabs.forEach((tab) => {
        if (!tab.id) return;
        chrome.tabs.sendMessage(tab.id, message, () => {
          // Ignore errors for tabs without content script
          void chrome.runtime.lastError;
        });
      });
    });
  }

  function queryActiveTabStatus() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || typeof tab.id !== 'number') {
        updateVideoCount(0);
        return;
      }
      chrome.runtime.sendMessage({ action: 'getTabVideoCount', tabId: tab.id }, (response) => {
        if (chrome.runtime.lastError || !response) {
          updateVideoCount(0);
          return;
        }
        updateVideoCount(response.videoCount);
      });
    });
  }

  function loadState() {
    chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS), (result) => {
      const settings = { ...DEFAULT_SETTINGS, ...result };

      overlayToggle.checked = Boolean(settings.overlayEnabled);
      autoEnableToggle.checked = Boolean(settings.autoEnable);
      hideNativeToggle.checked = Boolean(settings.hideNativeControls);
      autoHideToggle.checked = Boolean(settings.autoHideControls);
      preload5MinToggle.checked = Boolean(settings.preload5Min);
      zIndexSelect.value = String(settings.zIndex);

      updateStatus(settings.overlayEnabled);
      queryActiveTabStatus();
    });
  }

  overlayToggle.addEventListener('change', () => {
    const isChecked = overlayToggle.checked;
    chrome.storage.local.set({ overlayEnabled: isChecked }, () => {
      updateStatus(isChecked);
      broadcastToAllTabs({
        action: isChecked ? 'toggleOverlay' : 'removeOverlay',
        newState: isChecked
      });
      setTimeout(queryActiveTabStatus, 150);
    });
  });

  autoEnableToggle.addEventListener('change', () => {
    const isChecked = autoEnableToggle.checked;
    chrome.storage.local.set({ autoEnable: isChecked });
  });

  hideNativeToggle.addEventListener('change', () => {
    const isChecked = hideNativeToggle.checked;
    chrome.storage.local.set({ hideNativeControls: isChecked }, () => {
      broadcastToAllTabs({ action: 'updateSettings' });
    });
  });

  autoHideToggle.addEventListener('change', () => {
    const isChecked = autoHideToggle.checked;
    chrome.storage.local.set({ autoHideControls: isChecked }, () => {
      broadcastToAllTabs({ action: 'updateSettings' });
    });
  });

  preload5MinToggle.addEventListener('change', () => {
    const isChecked = preload5MinToggle.checked;
    chrome.storage.local.set({ preload5Min: isChecked }, () => {
      broadcastToAllTabs({ action: 'updateSettings' });
    });
  });

  zIndexSelect.addEventListener('change', () => {
    const zIndex = parseInt(zIndexSelect.value, 10) || 2147483647;
    chrome.storage.local.set({ zIndex }, () => {
      broadcastToAllTabs({ action: 'updateSettings' });
    });
  });

  refreshBtn.addEventListener('click', () => {
    sendToActiveTab({ action: 'rescanVideos' }, () => {
      setTimeout(queryActiveTabStatus, 150);
    });
  });

  loadState();
})();

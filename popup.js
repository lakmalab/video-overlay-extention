(function () {
  'use strict';

  var DEFAULT_SETTINGS = {
    overlayEnabled: true,
    autoEnable: true,
    hideNativeControls: true,
    autoHideControls: true,
    preload5Min: true,
    themeMode: 'light',
    zIndex: 2147483647,
    ignoredDomains: [],
    overlayStyle: 'modern',
    backwardSeekTime: 10,
    forwardSeekTime: 10
  };
  var overlayToggle = document.getElementById('overlay-toggle');
  var statusText = document.getElementById('status-text');
  var scanCount = document.getElementById('scan-count');
  var themeToggle = document.getElementById('theme-toggle');
  var ignoreDomainButton = document.getElementById('ignore-domain-btn');
  var fwdSeekInput = document.getElementById('fwd-seek-input');
  var rewSeekInput = document.getElementById('rew-seek-input');
  var activeDomain = null;
  var ignoredDomains = [];
  var overlayStyle = 'modern';

  function showStorageError() {
    statusText.textContent = '● ERROR // SETTINGS NOT SAVED';
  }

  function saveSettings(settings, onSuccess, onFailure) {
    chrome.storage.local.set(settings, function () {
      if (chrome.runtime.lastError) {
        if (onFailure) onFailure();
        showStorageError();
        return;
      }
      if (onSuccess) onSuccess();
    });
  }

  function renderOverlayStatus() {
    var isEnabled = overlayToggle.checked;
    document.querySelector('.led').style.backgroundColor = isEnabled ? '#00c853' : '#999';
    statusText.textContent = isEnabled ? '● READY // ACTIVE' : '● STANDBY';
  }

  function renderTheme(mode) {
    var isDark = mode === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    themeToggle.dataset.mode = isDark ? 'dark' : 'light';
    themeToggle.textContent = isDark ? '☀' : '☾';
    themeToggle.setAttribute('aria-pressed', String(isDark));
    themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    themeToggle.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  }

  function renderZIndex(value) {
    var buttons = document.querySelectorAll('.dial-btn');
    buttons.forEach(function (button) {
      var isSelected = Number(button.dataset.zIndex) === Number(value);
      button.classList.toggle('active', isSelected);
      button.setAttribute('aria-pressed', String(isSelected));
    });
    document.getElementById('zindex-title').textContent = 'z: ' + value;
  }

  function updateStyleButtons() {
    var buttons = document.querySelectorAll('.chip[data-style]');
    buttons.forEach(function (btn) {
      var isSelected = btn.dataset.style === overlayStyle;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.querySelector('.check-box').textContent = isSelected ? '✓' : '';
    });
  }

  function updateVideoCount() {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (chrome.runtime.lastError || !tabs || !tabs[0] || tabs[0].id === undefined) {
        return;
      }
      chrome.tabs.sendMessage(tabs[0].id, { action: 'getStatus' }, function (response) {
        if (chrome.runtime.lastError || !response) {
          return;
        }
        if (response.videoCount !== undefined) {
          scanCount.textContent = response.videoCount + ' VID';
        }
      });
    });
  }

  function normalizeDomain(domain) {
    return typeof domain === 'string'
      ? domain.toLowerCase().replace(/\.$/, '').replace(/^www\./, '')
      : '';
  }

  function renderIgnoreDomainButton() {
    if (!activeDomain) {
      ignoreDomainButton.disabled = true;
      ignoreDomainButton.textContent = 'Domain unavailable';
      ignoreDomainButton.title = 'Ignoring is available on regular websites';
      ignoreDomainButton.setAttribute('aria-pressed', 'false');
      return;
    }

    var isIgnored = ignoredDomains.some(function (domain) {
      return normalizeDomain(domain) === activeDomain;
    });
    ignoreDomainButton.disabled = false;
    ignoreDomainButton.textContent = isIgnored ? 'Unignore domain' : 'Ignore domain';
    ignoreDomainButton.title = (isIgnored ? 'Enable TopFrame on ' : 'Ignore ') + activeDomain;
    ignoreDomainButton.setAttribute('aria-pressed', String(isIgnored));
  }

  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    if (!chrome.runtime.lastError && tabs && tabs[0] && tabs[0].url) {
      try {
        var tabUrl = new URL(tabs[0].url);
        if (tabUrl.protocol === 'http:' || tabUrl.protocol === 'https:') {
          activeDomain = normalizeDomain(tabUrl.hostname);
        }
      } catch (error) {
        activeDomain = null;
      }
    }
    renderIgnoreDomainButton();
  });

  chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS), function (result) {
    if (chrome.runtime.lastError) {
      showStorageError();
      return;
    }

    var settings = Object.assign({}, DEFAULT_SETTINGS, result);
    overlayToggle.checked = settings.overlayEnabled;
    ignoredDomains = Array.isArray(settings.ignoredDomains) ? settings.ignoredDomains : [];
    overlayStyle = settings.overlayStyle || 'modern';
    renderOverlayStatus();
    renderTheme(settings.themeMode);
    renderZIndex(settings.zIndex);
    renderIgnoreDomainButton();

    // Initialize dropdown with saved style
    var styleSelect = document.getElementById('overlay-style-select');
    if (styleSelect) {
      styleSelect.value = overlayStyle;
      // Show cards on initial load to display current selection
      //toggleStyleCards(true);
    }

    if (fwdSeekInput) fwdSeekInput.value = settings.forwardSeekTime;
    if (rewSeekInput) rewSeekInput.value = settings.backwardSeekTime;

    var missingSettings = {};
    Object.keys(DEFAULT_SETTINGS).forEach(function (key) {
      if (result[key] === undefined) missingSettings[key] = DEFAULT_SETTINGS[key];
    });
    if (Object.keys(missingSettings).length) saveSettings(missingSettings);

    document.querySelectorAll('.chip[data-setting]').forEach(function (feature) {
      var isEnabled = Boolean(settings[feature.dataset.setting]);
      feature.classList.toggle('active', isEnabled);
      feature.setAttribute('aria-pressed', String(isEnabled));
      feature.querySelector('.check-box').textContent = isEnabled ? '✓' : '';
    });
  });

  // Fetch initial video count from content script
  updateVideoCount();

  overlayToggle.addEventListener('change', function () {
    var newState = overlayToggle.checked;
    saveSettings({ overlayEnabled: newState }, function () {
      renderOverlayStatus();
    }, function () {
      overlayToggle.checked = !newState;
      renderOverlayStatus();
    });
  });

  themeToggle.addEventListener('click', function () {
    var newMode = themeToggle.dataset.mode === 'dark' ? 'light' : 'dark';
    saveSettings({ themeMode: newMode }, function () {
      renderTheme(newMode);
    }, function () {
      renderTheme(newMode === 'dark' ? 'light' : 'dark');
    });
  });

  ignoreDomainButton.addEventListener('click', function () {
    if (!activeDomain) return;

    var isIgnored = ignoredDomains.some(function (domain) {
      return normalizeDomain(domain) === activeDomain;
    });
    var updatedDomains = isIgnored
      ? ignoredDomains.filter(function (domain) { return normalizeDomain(domain) !== activeDomain; })
      : ignoredDomains.concat(activeDomain);

    ignoreDomainButton.disabled = true;
    saveSettings({ ignoredDomains: updatedDomains }, function () {
      ignoredDomains = updatedDomains;
      renderIgnoreDomainButton();
    }, function () {
      renderIgnoreDomainButton();
    });
  });

  if (fwdSeekInput) {
    fwdSeekInput.addEventListener('change', function () {
      saveSettings({ forwardSeekTime: Number(this.value) });
    });
  }

  if (rewSeekInput) {
    rewSeekInput.addEventListener('change', function () {
      saveSettings({ backwardSeekTime: Number(this.value) });
    });
  }

  document.querySelectorAll('.chip[data-setting]').forEach(function (feature) {
    feature.addEventListener('click', function () {
      var setting = feature.dataset.setting;
      var newState = !feature.classList.contains('active');
      feature.classList.toggle('active', newState);
      feature.setAttribute('aria-pressed', String(newState));
      feature.querySelector('.check-box').textContent = newState ? '✓' : '';
      saveSettings((function () {
        var update = {};
        update[setting] = newState;
        return update;
      })(), null, function () {
        feature.classList.toggle('active', !newState);
        feature.setAttribute('aria-pressed', String(!newState));
        feature.querySelector('.check-box').textContent = newState ? '' : '✓';
      });
    });
  });

  // Dropdown change event listener for overlay style selection
  var styleSelect = document.getElementById('overlay-style-select');
  if (styleSelect) {
    styleSelect.addEventListener('change', function (e) {
      var newStyle = this.value;
      var previousStyle = overlayStyle;
      overlayStyle = newStyle;

      // Remove the old updateStyleButtons call since we're using dropdown now
      saveSettings({ overlayStyle: newStyle }, function () {
        // Send message to background script to refresh all overlays instantly
        chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
          if (tabs && tabs[0] && tabs[0].id) {
            chrome.runtime.sendMessage({ action: 'refreshOverlayStyle', overlayStyle: newStyle });
          }
        });
      }, function () {
        // Fallback on save error
        overlayStyle = previousStyle;
      });
    });
  }
  document.querySelectorAll('.chip[data-style]').forEach(function (styleBtn) {
    styleBtn.addEventListener('click', function (e) {
      e.preventDefault();
      var selectedButton = this;
      var newStyle = selectedButton.dataset.style;

      // Hide the cards after selection
      toggleStyleCards(false);

      var previousStyle = overlayStyle;
      overlayStyle = newStyle;
      updateStyleButtons();
      saveSettings({ overlayStyle: newStyle }, function () {
        // Send message to background script to refresh all overlays
        chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
          if (tabs && tabs[0] && tabs[0].id) {
            chrome.runtime.sendMessage({ action: 'refreshOverlayStyle', overlayStyle: newStyle });
          }
        });
      }, function () {
        // Fallback on save error
        overlayStyle = previousStyle;
      });
    });
  });

  document.querySelectorAll('.dial-btn[data-z-index]').forEach(function (button) {
    button.addEventListener('click', function () {
      var value = Number(button.dataset.zIndex);
      saveSettings({ zIndex: value }, function () {
        renderZIndex(value);
      }, function () {
        var activeButton = document.querySelector('.dial-btn.active');
        renderZIndex(activeButton ? activeButton.dataset.zIndex : DEFAULT_SETTINGS.zIndex);
      });
    });
  });

  document.getElementById('rescan-btn').addEventListener('click', function () {
    var button = this;
    button.disabled = true;
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (chrome.runtime.lastError || !tabs || !tabs[0] || tabs[0].id === undefined) {
        scanCount.textContent = 'Unavailable';
        button.disabled = false;
        return;
      }
      chrome.tabs.sendMessage(tabs[0].id, { action: 'rescanVideos' }, function (response) {
        if (chrome.runtime.lastError || !response || !response.success) {
          scanCount.textContent = 'Unavailable';
        } else {
          scanCount.textContent = response.videoCount + ' VID';
        }
        button.disabled = false;
      });
    });
  });

  var toggleBtn = document.getElementById('toggle-advanced-btn');
  var advancedSettings = document.getElementById('advanced-settings');
  var basicSettings = document.getElementById('basic-settings');
  if (toggleBtn && advancedSettings) {
    toggleBtn.addEventListener('click', function () {
      var isHidden = advancedSettings.style.display === 'none';
      advancedSettings.style.display = isHidden ? 'block' : 'none';
      basicSettings.style.display = isHidden ? 'none' : 'block';
      toggleBtn.textContent = isHidden ? 'Hide Advanced Settings' : '⚙ Advanced Settings';
    });
  }
})();
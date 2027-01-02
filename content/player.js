// Page fill, fullscreen, video scan loop, storage/message listeners, init
// Part of the TopFrame content script. Loaded in manifest order; shares global scope with the other content/ modules.
'use strict';

  function setPageScrollLock(locked) {
    document.documentElement.classList.toggle('vop-page-fill-lock', locked);
    if (document.body) {
      document.body.classList.toggle('vop-page-fill-lock', locked);
    }
  }

  function applyIframePageFill(enabled, frameUrl) {
    if (window.self !== window.top) return;
    if (activePageFillIframe) {
      activePageFillIframe.classList.remove('vop-page-fill-iframe');
      activePageFillIframe = null;
    }
    if (!enabled) {
      setPageScrollLock(false);
      return;
    }

    const iframes = Array.from(document.querySelectorAll('iframe'));
    let target = null;
    if (frameUrl) {
      target = iframes.find((f) => f.src === frameUrl || (f.src && frameUrl.startsWith(f.src.split('#')[0])));
    }
    if (!target) {
      target = iframes
        .filter((f) => {
          const r = f.getBoundingClientRect();
          return r.width >= 200 && r.height >= 120;
        })
        .sort((a, b) => {
          const ra = a.getBoundingClientRect();
          const rb = b.getBoundingClientRect();
          return (rb.width * rb.height) - (ra.width * ra.height);
        })[0] || null;
    }

    if (target) {
      activePageFillIframe = target;
      target.classList.add('vop-page-fill-iframe');
      setPageScrollLock(true);
    }
  }

  function togglePageFill(video, forceState) {
    const shouldEnable = typeof forceState === 'boolean' ? forceState : activePageFillVideo !== video;

    if (activePageFillVideo && activePageFillVideo !== video) {
      activePageFillVideo.classList.remove('vop-page-fill-video');
    }

    if (shouldEnable) {
      activePageFillVideo = video;
      video.classList.add('vop-page-fill-video');
      setPageScrollLock(true);
    } else {
      video.classList.remove('vop-page-fill-video');
      if (activePageFillVideo === video) {
        activePageFillVideo = null;
      }
      setPageScrollLock(false);
    }

    if (window.self !== window.top) {
      try {
        chrome.runtime.sendMessage({ action: 'toggleIframePageFill', enabled: shouldEnable }, () => {
          void chrome.runtime.lastError;
        });
      } catch (_) {}
    }

    overlays.forEach((inst) => {
      inst.syncUI();
      inst.syncPosition();
    });
  }

  function toggleFullscreen(video) {
    if (!document.fullscreenElement) {
      activeFullscreenVideo = video;
      video.classList.add('vop-fullscreen-video');
      // Fullscreen documentElement so both the video and our .vop-overlay stay in the Top Layer
      document.documentElement.requestFullscreen().catch(() => {
        video.classList.remove('vop-fullscreen-video');
        activeFullscreenVideo = null;
        // Fallback to native video fullscreen if documentElement fullscreen is blocked
        if (video.dataset.vopHadControls === '1') {
          video.controls = true;
        }
        video.requestFullscreen().catch((err) => {
          console.warn('[Video Overlay Player] Fullscreen error:', err.message);
        });
      });
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && activeFullscreenVideo) {
      activeFullscreenVideo.classList.remove('vop-fullscreen-video');
      activeFullscreenVideo = null;
    }
    overlays.forEach((inst) => {
      if (!document.fullscreenElement) {
        applyNativeControlsPreference(inst.video);
      }
      inst.syncUI();
      inst.syncPosition();
    });
  });

  function removeOverlayForVideo(video) {
    const inst = overlays.get(video);
    if (inst) {
      inst.destroy();
      overlays.delete(video);
    }
    if (overlays.size === 0 && syncRafId !== null) {
      cancelAnimationFrame(syncRafId);
      syncRafId = null;
    }
  }

  function removeAllOverlays() {
    Array.from(overlays.keys()).forEach((video) => removeOverlayForVideo(video));
  }

  function startPositionSyncLoop() {
    if (syncRafId !== null) return;
    function tick() {
      if (overlays.size === 0 || !settings.overlayEnabled) {
        syncRafId = null;
        return;
      }
      overlays.forEach((inst, video) => {
        if (!video.isConnected) {
          removeOverlayForVideo(video);
        } else {
          inst.syncPosition();
        }
      });
      syncRafId = requestAnimationFrame(tick);
    }
    syncRafId = requestAnimationFrame(tick);
  }

  function findAllVideos(root = document) {
    const found = [];
    const seen = new Set();

    function walk(node) {
      if (!node || !node.querySelectorAll) return;
      node.querySelectorAll('video').forEach((v) => {
        if (!seen.has(v)) {
          seen.add(v);
          found.push(v);
        }
      });
      node.querySelectorAll('*').forEach((el) => {
        if (el.shadowRoot) {
          walk(el.shadowRoot);
        }
      });
    }

    walk(root);
    return found;
  }

  function reportFrameVideoCount(count) {
    try {
      chrome.runtime.sendMessage({ action: 'frameVideoCount', count }, () => {
        void chrome.runtime.lastError;
      });
    } catch (_) {}
  }

  function scanForVideos() {
    const videos = findAllVideos();
    reportFrameVideoCount(videos.length);

    if (!settings.overlayEnabled || isCurrentDomainIgnored()) {
      removeAllOverlays();
      return videos.length;
    }

    // Clean up disconnected overlays
    overlays.forEach((_, video) => {
      if (!video.isConnected) {
        removeOverlayForVideo(video);
      }
    });

    videos.forEach((video) => {
      if (isVideoEligible(video)) {
        const inst = createOverlayForVideo(video);
        applyNativeControlsPreference(video);
        inst.syncPosition();
        inst.syncUI();
      }
    });

    return videos.length;
  }

  function scheduleScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      if (settings.overlayEnabled) {
        scanForVideos();
      } else {
        removeAllOverlays();
      }
    }, 250);
  }

  function loadSettingsAndInit() {
    chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS), (result) => {
      settings = { ...DEFAULT_SETTINGS, ...result };
      if (settings.overlayEnabled) {
        scanForVideos();
      }
    });
  }

  // React to storage updates from popup
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace !== 'local') return;
    let changed = false;
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      if (changes[key]) {
        settings[key] = changes[key].newValue;
        changed = true;
      }
    }

    // Handle overlay style change specifically
    if (changes.overlayStyle) {
      const newOverlayStyle = settings.overlayStyle || 'modern';
      overlays.forEach((inst) => {
        inst.updateOverlayStyle(newOverlayStyle);
      });
      // Also send message to background script to refresh all tabs
      chrome.runtime.sendMessage({ action: 'refreshOverlayStyle', overlayStyle: newOverlayStyle }, () => {
        // Silently ignore errors
      });
    }
    if (!changed) return;

    if (!settings.overlayEnabled || isCurrentDomainIgnored()) {
      removeAllOverlays();
    } else {
      overlays.forEach((inst) => applyNativeControlsPreference(inst.video));
      scanForVideos();
    }
  });

  // React to direct messages from popup
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'toggleOverlay') {
      settings.overlayEnabled = Boolean(message.newState);
      if (settings.overlayEnabled) {
        const count = scanForVideos();
        sendResponse({ success: true, videoCount: count });
      } else {
        removeAllOverlays();
        sendResponse({ success: true, videoCount: document.querySelectorAll('video').length });
      }
      return true;
    }

    if (message.action === 'removeOverlay') {
      settings.overlayEnabled = false;
      removeAllOverlays();
      sendResponse({ success: true, videoCount: document.querySelectorAll('video').length });
      return true;
    }

    if (message.action === 'updateSettings') {
      loadSettingsAndInit();
      sendResponse({ success: true });
      return true;
    }

    if (message.action === 'rescanVideos') {
      const count = scanForVideos();
      sendResponse({ success: true, videoCount: count });
      return true;
    }

    if (message.action === 'getStatus') {
      sendResponse({
        overlayEnabled: settings.overlayEnabled,
        videoCount: document.querySelectorAll('video').length,
        activeOverlays: overlays.size
      });
      return true;
    }

    // Handle refresh overlay style request from background script
    if (message.action === 'refreshOverlay') {
      const newOverlayStyle = message.overlayStyle || settings.overlayStyle || 'modern';
      overlays.forEach((inst) => {
        inst.updateOverlayStyle(newOverlayStyle);
      });
      settings.overlayStyle = newOverlayStyle;
      sendResponse({ success: true });
      return true;
    }

    if (message.action === 'applyIframePageFill') {
      applyIframePageFill(Boolean(message.enabled), message.frameUrl);
      sendResponse({ success: true });
      return true;
    }

    return false;
  });

  // Ensure any video that starts playing or loads metadata gets overlaid immediately
  ['play', 'playing', 'loadedmetadata', 'canplay'].forEach((evtName) => {
    document.addEventListener(evtName, (e) => {
      if (!settings.overlayEnabled || isCurrentDomainIgnored()) return;
      const target = e.target;
      if (target && target.tagName === 'VIDEO' && !dismissedVideos.has(target)) {
        if (isVideoEligible(target)) {
          createOverlayForVideo(target);
        }
        reportFrameVideoCount(findAllVideos().length);
      }
    }, true);
  });

  window.addEventListener('scroll', () => {
    overlays.forEach((inst) => inst.syncPosition());
  }, { passive: true, capture: true });

  window.addEventListener('resize', () => {
    overlays.forEach((inst) => inst.syncPosition());
  }, { passive: true });

  const observer = new MutationObserver(scheduleScan);
  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadSettingsAndInit);
  } else {
    loadSettingsAndInit();
  }


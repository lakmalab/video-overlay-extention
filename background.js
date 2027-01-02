// Background service worker - handles extension lifecycle, defaults, and per-tab frame video counts

const DEFAULT_SETTINGS = {
  overlayEnabled: true,
  autoEnable: true,
  hideNativeControls: true,
  autoHideControls: true,
  preload5Min: true,
  ignoredDomains: [],
  openSubtitlesApiKey: '',
  zIndex: 2147483647,
  overlayStyle: 'modern'
};

// Map<tabId, Map<frameId, number>>
const tabFrameCounts = new Map();

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS), (existing) => {
    const toSet = {};
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      if (existing[key] === undefined) {
        toSet[key] = value;
      }
    }
    if (Object.keys(toSet).length > 0) {
      chrome.storage.local.set(toSet);
    }
  });
});

chrome.tabs.onRemoved.addListener((tabId) => {
  tabFrameCounts.delete(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading') {
    tabFrameCounts.delete(tabId);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'frameVideoCount' && sender.tab && typeof sender.tab.id === 'number') {
    const tabId = sender.tab.id;
    const frameId = typeof sender.frameId === 'number' ? sender.frameId : 0;
    let frames = tabFrameCounts.get(tabId);
    if (!frames) {
      frames = new Map();
      tabFrameCounts.set(tabId, frames);
    }
    frames.set(frameId, Number(message.count) || 0);
    sendResponse({ success: true });
    return false;
  }

  if (message.action === 'getTabVideoCount') {
    const tabId = message.tabId;
    const frames = tabFrameCounts.get(tabId);
    let total = 0;
    if (frames) {
      frames.forEach((n) => {
        total += n;
      });
    }
    sendResponse({ videoCount: total });
    return false;
  }

  if (message.action === 'getOverlayState') {
    chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS), (result) => {
      sendResponse({ ...DEFAULT_SETTINGS, ...result });
    });
    return true;
  }

  // Handle overlay style change - notify all tabs to refresh overlays
  if (message.action === 'refreshOverlayStyle') {
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach((tab) => {
        if (tab.id && tab.url) {
          chrome.tabs.sendMessage(tab.id, {
            action: 'refreshOverlay',
            overlayStyle: message.overlayStyle
          }, () => {
            // Silently ignore errors for tabs without content scripts
          });
        }
      });
    });
    sendResponse({ success: true });
    return true;
  }

  if (message.action === 'toggleOverlay') {
    const newState = typeof message.newState === 'boolean' ? message.newState : true;
    chrome.storage.local.set({ overlayEnabled: newState }, () => {
      sendResponse({ success: true, newState });
    });
    return true;
  }

  if (message.action === 'removeOverlay') {
    chrome.storage.local.set({ overlayEnabled: false }, () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (message.action === 'toggleIframePageFill' && sender.tab && typeof sender.tab.id === 'number') {
    chrome.tabs.sendMessage(
      sender.tab.id,
      { action: 'applyIframePageFill', enabled: Boolean(message.enabled), frameUrl: sender.url || '' },
      { frameId: 0 },
      () => {
        void chrome.runtime.lastError;
      }
    );
    sendResponse({ success: true });
    return false;
  }

  if (message.action === 'downloadVideo') {
    const { url, filename } = message;
    if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) {
      sendResponse({ error: 'UNSUPPORTED_URL' });
      return false;
    }
    const safeName = (filename || 'video.mp4').replace(/[<>:"/\\|?*\x00-\x1F]/g, '_');
    chrome.downloads.download({ url, filename: safeName, saveAs: true }, (downloadId) => {
      if (chrome.runtime.lastError) {
        sendResponse({ error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ success: true, downloadId });
      }
    });
    return true;
  }

  if (message.action === 'fetchSubtitleTrack') {
    let url;
    try {
      url = new URL(message.url);
    } catch (_) {
      sendResponse({ error: 'INVALID_SUBTITLE_URL' });
      return false;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      sendResponse({ error: 'UNSUPPORTED_SUBTITLE_URL' });
      return false;
    }

    (async () => {
      try {
        let res;
        try {
          res = await fetch(url.href, { credentials: 'include' });
          if (!res.ok) {
            res = await fetch(url.href, { credentials: 'omit' });
          }
        } catch (_) {
          res = await fetch(url.href, { credentials: 'omit' });
        }
        if (!res.ok) {
          sendResponse({ error: `Subtitle track request failed (${res.status})` });
          return;
        }
        const contentLength = Number(res.headers.get('content-length'));
        if (Number.isFinite(contentLength) && contentLength > 5_000_000) {
          sendResponse({ error: 'Subtitle track is too large to load' });
          return;
        }
        const text = await res.text();
        if (text.length > 5_000_000) {
          sendResponse({ error: 'Subtitle track is too large to load' });
          return;
        }
        sendResponse({ text });
      } catch (err) {
        sendResponse({ error: err.message || 'Subtitle track request failed' });
      }
    })();
    return true;
  }

  if (message.action === 'openSubtitlesSearch') {
    (async () => {
      try {
        const { query, language, apiKey } = message;
        const stored = await chrome.storage.local.get(['openSubtitlesApiKey']);
        const key = (apiKey || stored.openSubtitlesApiKey || '').trim();
        if (!key) {
          sendResponse({ error: 'API_KEY_REQUIRED' });
          return;
        }
        const params = new URLSearchParams({ query: query || '' });
        if (language && language !== 'all') {
          params.set('languages', language);
        }
        const res = await fetch(`https://api.opensubtitles.com/api/v1/subtitles?${params.toString()}`, {
          headers: {
            'Api-Key': key,
            'Accept': 'application/json',
            'User-Agent': 'VideoOverlayPlayer v1.0'
          }
        });
        if (!res.ok) {
          const errText = await res.text();
          sendResponse({ error: `HTTP ${res.status}: ${errText.slice(0, 120)}` });
          return;
        }
        const data = await res.json();
        sendResponse({ results: data.data || [] });
      } catch (err) {
        sendResponse({ error: err.message || 'Search failed' });
      }
    })();
    return true;
  }

  if (message.action === 'openSubtitlesDownload') {
    (async () => {
      try {
        const { fileId, apiKey } = message;
        const stored = await chrome.storage.local.get(['openSubtitlesApiKey']);
        const key = (apiKey || stored.openSubtitlesApiKey || '').trim();
        if (!key) {
          sendResponse({ error: 'API_KEY_REQUIRED' });
          return;
        }
        const res = await fetch('https://api.opensubtitles.com/api/v1/download', {
          method: 'POST',
          headers: {
            'Api-Key': key,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'User-Agent': 'VideoOverlayPlayer v1.0'
          },
          body: JSON.stringify({ file_id: fileId })
        });
        if (!res.ok) {
          const errText = await res.text();
          sendResponse({ error: `HTTP ${res.status}: ${errText.slice(0, 120)}` });
          return;
        }
        const data = await res.json();
        if (!data.link) {
          sendResponse({ error: 'No download link returned' });
          return;
        }
        const subRes = await fetch(data.link);
        if (!subRes.ok) {
          sendResponse({ error: `Subtitle download failed (${subRes.status})` });
          return;
        }
        const text = await subRes.text();
        sendResponse({ text, fileName: data.file_name || 'subtitle.srt' });
      } catch (err) {
        sendResponse({ error: err.message || 'Download failed' });
      }
    })();
    return true;
  }

  return false;
});

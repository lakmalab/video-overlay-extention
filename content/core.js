// Constants, settings, state, and small helpers (shared by all other modules)
// Part of the TopFrame content script. Loaded in manifest order; shares global scope with the other content/ modules.
'use strict';


  const DEFAULT_SETTINGS = {
    overlayEnabled: true,
    autoEnable: true,
    hideNativeControls: true,
    autoHideControls: true,
    preload5Min: true,
    ignoredDomains: [],
    zIndex: 2147483647,
    overlayStyle: 'modern', // Options: 'modern', 'minimal', 'glass', 'dark'
    backwardSeekTime: 10,
    forwardSeekTime: 10
  };

  const PRELOAD_AHEAD_SECONDS = 300; // 5 minutes lookahead

  const ICONS = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z"/></svg>',
    replay10: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><text x="12" y="15.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" stroke="none">10</text></svg>',
    forward10: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/><text x="12" y="15.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="currentColor" stroke="none">10</text></svg>',
    volumeHigh: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>',
    volumeMute: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>',
    pip: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 7h-8v6h8V7zm2-4H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14z"/></svg>',
    fullscreen: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>',
    fullscreenExit: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z"/></svg>',
    pageFill: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 10V8h2m8 6v2h-2"/></svg>',
    pageFillExit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 8v2H7m8 6v-2h2"/></svg>',
    loop: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
    cc: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1z"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/><path d="M12 10h-2v2H9v-2H7V9h2V7h1v2h2v1z"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 20h14v-2H5v2zm7-18v10.17l3.59-3.58L17 10l-5 5-5-5 1.41-1.41L11 12.17V2h1z"/></svg>'
  };

  const DEFAULT_SUB_STYLE = {
    fontSize: 18,
    color: '#ffffff',
    bg: 'rgba(0, 0, 0, 0.72)',
    bottom: 72
  };

  // Overlay style presets - DRASTICALLY different UI designs
  const OVERLAY_STYLES = {
    modern: {
      name: 'Modern',
      topBarBg: 'linear-gradient(to bottom, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0.25) 65%, transparent 100%)',
      bottomBarBg: 'linear-gradient(to top, rgba(10, 12, 18, 0.94) 0%, rgba(10, 12, 18, 0.6) 65%, transparent 100%)',
      iconHoverBg: 'rgba(99, 102, 241, 0.2)',
      progressTrackBg: 'rgba(255, 255, 255, 0.22)',
      progressFilled: 'linear-gradient(90deg, #6366f1 0%, #a855f7 100%)',
      popoverBg: 'rgba(15, 17, 26, 0.95)',
      pillBtnBg: 'rgba(99, 102, 241, 0.15)',
      pillBtnHover: 'rgba(99, 102, 241, 0.3)',
      textColor: '#ffffff',
      fontSize: '13px'
    },
    minimal: {
      name: 'Minimal',
      topBarBg: 'transparent',
      bottomBarBg: 'transparent',
      iconHoverBg: 'rgba(0, 0, 0, 0.05)',
      progressTrackBg: '#e2e8f0',
      progressFilled: '#6366f1',
      popoverBg: 'rgba(255, 255, 255, 0.98)',
      pillBtnBg: 'rgba(0, 0, 0, 0.03)',
      pillBtnHover: 'rgba(0, 0, 0, 0.06)',
      textColor: '#1e293b',
      fontSize: '11px'
    },
    glass: {
      name: 'Glass',
      topBarBg: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.6) 45%, rgba(255, 255, 255, 0.3) 100%)',
      bottomBarBg: 'linear-gradient(to top, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.7) 100%)',
      iconHoverBg: 'rgba(255, 255, 255, 0.4)',
      progressTrackBg: 'rgba(236, 240, 241, 0.6)',
      progressFilled: 'linear-gradient(90deg, #8b5cf6 0%, #ec4899 100%)',
      popoverBg: 'rgba(255, 255, 255, 0.88)',
      pillBtnBg: 'rgba(255, 255, 255, 0.3)',
      pillBtnHover: 'rgba(255, 255, 255, 0.45)',
      textColor: '#1e293b',
      fontSize: '14px'
    },
    dark: {
      name: 'Dark',
      topBarBg: 'linear-gradient(to bottom, rgba(30, 30, 35, 1) 0%, rgba(20, 20, 25, 0.95) 70%, transparent 100%)',
      bottomBarBg: 'linear-gradient(to top, rgba(30, 30, 35, 1) 0%, rgba(20, 20, 25, 0.9) 70%, transparent 100%)',
      iconHoverBg: 'rgba(255, 68, 68, 0.15)',
      progressTrackBg: 'rgba(255, 68, 68, 0.15)',
      progressFilled: '#f43f5e',
      popoverBg: 'rgba(30, 30, 35, 0.98)',
      pillBtnBg: 'rgba(255, 68, 68, 0.1)',
      pillBtnHover: 'rgba(255, 68, 68, 0.2)',
      textColor: '#f43f5e',
      fontSize: '12px'
    }
  };

  let settings = { ...DEFAULT_SETTINGS };
  const overlays = new Map(); // HTMLVideoElement -> instance
  const dismissedVideos = new WeakSet();
  let activeFullscreenVideo = null;
  let activePageFillVideo = null;
  let activePageFillIframe = null;
  let syncRafId = null;
  let scanTimer = null;

  function normalizeHostname(hostname) {
    return hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
  }

  function isCurrentDomainIgnored() {
    const ancestors = location.ancestorOrigins;
    let hostname = location.hostname;
    if (ancestors && ancestors.length) {
      try {
        hostname = new URL(ancestors[ancestors.length - 1]).hostname;
      } catch (_) {
        hostname = location.hostname;
      }
    }
    hostname = normalizeHostname(hostname);

    return hostname && Array.isArray(settings.ignoredDomains) &&
      settings.ignoredDomains.some((domain) => {
        const ignoredHostname = typeof domain === 'string'
          ? normalizeHostname(domain)
          : '';
        return ignoredHostname &&
          (hostname === ignoredHostname || hostname.endsWith(`.${ignoredHostname}`));
      });
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  function getVideoTitle(video) {
    if (video.dataset.title) return video.dataset.title.trim();
    if (video.getAttribute('title')) return video.getAttribute('title').trim();
    if (video.getAttribute('aria-label')) return video.getAttribute('aria-label').trim();

    const section = video.closest('section, article, .video-container, .test-section, [data-video-title]');
    if (section) {
      const heading = section.querySelector('[data-video-title], .video-title, h1, h2, h3');
      if (heading && heading.textContent.trim()) {
        return heading.textContent.trim();
      }
    }

    if (document.title) return document.title.trim();
    return 'HTML5 Video';
  }

  function getResolutionLabel(video) {
    const h = video.videoHeight || 0;
    if (h >= 2160) return '4K';
    if (h >= 1440) return '1440p';
    if (h >= 1080) return '1080p';
    if (h >= 720) return '720p';
    if (h >= 480) return '480p';
    if (h > 0) return `${h}p`;
    return '';
  }

  function isVideoEligible(video) {
    if (!video || !video.isConnected) return false;
    if (video.hasAttribute('data-video-overlay-ignore')) return false;
    if (dismissedVideos.has(video)) return false;

    const style = window.getComputedStyle(video);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }

    const rect = video.getBoundingClientRect();
    // Always attach if playing, otherwise require a reasonable player size
    if (!video.paused && rect.width > 40 && rect.height > 40) return true;
    return rect.width >= 150 && rect.height >= 90;
  }

  async function safeTogglePlay(video) {
    try {
      if (video.paused || video.ended) {
        await video.play();
      } else {
        video.pause();
      }
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        console.warn('[Video Overlay Player] Playback error:', err.message);
      }
    }
  }



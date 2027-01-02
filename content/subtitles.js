// Subtitle parsing (SRT/VTT), native track discovery, site caption/quality scraping
// Part of the TopFrame content script. Loaded in manifest order; shares global scope with the other content/ modules.
'use strict';

  function parseSubTime(ts) {
    const clean = ts.trim().replace(',', '.');
    const parts = clean.split(':');
    if (parts.length === 3) {
      return parseFloat(parts[0]) * 3600 + parseFloat(parts[1]) * 60 + parseFloat(parts[2]);
    }
    if (parts.length === 2) {
      return parseFloat(parts[0]) * 60 + parseFloat(parts[1]);
    }
    return 0;
  }

  function parseSubtitles(rawText) {
    if (!rawText) return [];
    const trimmed = rawText.trim();
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.cues) ? parsed.cues : (Array.isArray(parsed?.subtitles) ? parsed.subtitles : null));
        if (list) {
          const jsonCues = [];
          for (const item of list) {
            if (!item || typeof item !== 'object') continue;
            const rawStart = item.start ?? item.startTime ?? item.from;
            const rawEnd = item.end ?? item.endTime ?? item.to;
            const start = typeof rawStart === 'string' ? parseSubTime(rawStart) : Number(rawStart);
            const end = typeof rawEnd === 'string' ? parseSubTime(rawEnd) : Number(rawEnd);
            const body = String(item.text ?? item.content ?? item.line ?? '').replace(/<[^>]+>/g, '').trim();
            if (body && Number.isFinite(start) && Number.isFinite(end)) {
              jsonCues.push({ start, end, text: body });
            }
          }
          if (jsonCues.length > 0) return jsonCues;
        }
      } catch (_) {}
    }

    const text = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/^\uFEFF/, '');
    const timestampMap = text.match(/^\s*X-TIMESTAMP-MAP\s*=\s*LOCAL:([^,\s]+)\s*,\s*MPEGTS:(\d+)/im);
    const timestampOffset = timestampMap
      ? (Number(timestampMap[2]) % 8589934592) / 90000 - parseSubTime(timestampMap[1])
      : 0;
    const blocks = text.split(/\n{2,}/);
    const cues = [];

    for (const block of blocks) {
      const lines = block.split('\n').map((l) => l.trimEnd());
      if (lines.length === 0) continue;
      if (/^WEBVTT|^NOTE|^STYLE/i.test(lines[0])) continue;

      let timeLineIdx = lines.findIndex((l) => l.includes('-->'));
      if (timeLineIdx === -1) continue;

      const timeLine = lines[timeLineIdx];
      const match = timeLine.match(/(\d{1,2}:?\d{2}:\d{2}[.,]\d{1,3}|\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*(\d{1,2}:?\d{2}:\d{2}[.,]\d{1,3}|\d{1,2}:\d{2}[.,]\d{1,3})/);
      if (!match) continue;

      const start = parseSubTime(match[1]) + timestampOffset;
      const end = parseSubTime(match[2]) + timestampOffset;
      const body = lines.slice(timeLineIdx + 1).join('\n').replace(/<[^>]+>/g, '').trim();
      if (body && Number.isFinite(start) && Number.isFinite(end)) {
        cues.push({ start, end, text: body });
      }
    }
    return cues;
  }

  function isHlsSubtitleSegmentUrl(url) {
    return typeof url === 'string' && /\/seg-\d+\.vtt(?:[?#]|$)/i.test(url);
  }

  function discoverResourceSubtitleUrls() {
    if (typeof performance === 'undefined' || !performance.getEntriesByType) return [];
    const entries = performance.getEntriesByType('resource') || [];
    const candidates = [];
    const seen = new Set();

    // Reverse order so most recently fetched subtitle track comes first
    for (let i = entries.length - 1; i >= 0; i--) {
      const entry = entries[i];
      const url = entry && entry.name;
      if (!url || seen.has(url) || !/^https?:/i.test(url)) continue;
      if (isHlsSubtitleSegmentUrl(url)) continue;
      if (/\.(js|css|png|jpg|jpeg|webp|gif|svg|woff2?|mp4|m4s|ts|m3u8)(\?|$)/i.test(url)) continue;
      if (/(\.vtt|\.srt|subtitle|caption|timedtext|wyzie|subdl|opensubtitles|\/sub\/|[?&]sub=)/i.test(url)) {
        seen.add(url);
        candidates.push(url);
      }
    }
    return candidates;
  }

  // Find real media URLs the page has fetched over the network. Blob:/MSE players
  // expose no useful <video>.src, so we inspect the resource timing entries instead.
  function findStreamSourceUrls() {
    const result = { direct: null, manifest: null, dash: false };
    if (typeof performance === 'undefined' || !performance.getEntriesByType) return result;
    const entries = performance.getEntriesByType('resource') || [];
    const direct = [];
    const manifests = [];
    const seen = new Set();

    entries.forEach((entry) => {
      const url = entry && entry.name;
      if (!url || seen.has(url) || !/^https?:/i.test(url)) return;
      seen.add(url);
      if (/\.(mp4|webm|m4v|mov|mkv)([?#]|$)/i.test(url)) {
        direct.push({ url, size: Number(entry.encodedBodySize) || 0, at: entry.startTime || 0 });
      } else if (/\.m3u8([?#]|$)/i.test(url)) {
        manifests.push({ url, size: Number(entry.encodedBodySize) || 0, at: entry.startTime || 0 });
      } else if (/\.mpd([?#]|$)/i.test(url)) {
        result.dash = true;
      }
    });

    const pick = (list) => {
      if (list.length === 0) return null;
      // Largest known payload wins; cross-origin entries hide their size (0),
      // in which case the most recently requested URL is usually the active stream.
      return list.slice().sort((a, b) => (b.size - a.size) || (b.at - a.at))[0].url;
    };

    result.direct = pick(direct);
    result.manifest = pick(manifests);
    return result;
  }

  function scrapeQualityButtonsFromRoots(roots) {
    const options = [];
    const seen = new Set();
    const qualityRegex = /^(auto(?:\s*\(\d+p\))?|\d{3,4}p(?:\s*hd)?|4k|2k|uhd|fhd|hd|sd|high|medium|low)$/i;

    roots.forEach((root) => {
      if (!root || !root.querySelectorAll || root.classList?.contains('vop-overlay')) return;
      root.querySelectorAll('button, [role="menuitem"], [role="menuitemradio"], [role="option"], li, a').forEach((el) => {
        if (el.closest('.vop-overlay')) return;
        const rawText = (el.getAttribute('data-quality') || el.getAttribute('data-value') || el.textContent || '').trim();
        // Clean whitespace/newlines
        const txt = rawText.replace(/\s+/g, ' ');
        if (txt && qualityRegex.test(txt) && !seen.has(txt.toLowerCase())) {
          seen.add(txt.toLowerCase());
          const isActive =
            el.getAttribute('aria-checked') === 'true' ||
            el.getAttribute('aria-selected') === 'true' ||
            /active|selected|checked/i.test(el.className || '');
          options.push({ type: 'dom', label: txt, element: el, isActive });
        }
      });
    });
    return options;
  }

  function findSettingsTriggers(roots) {
    const triggers = [];
    roots.forEach((root) => {
      if (!root || !root.querySelectorAll || root.classList?.contains('vop-overlay')) return;
      root.querySelectorAll('button, [role="button"]').forEach((btn) => {
        if (btn.closest('.vop-overlay')) return;
        const meta = `${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('title') || ''} ${btn.getAttribute('data-plyr') || ''} ${typeof btn.className === 'string' ? btn.className : ''} ${btn.textContent || ''}`.toLowerCase();
        if (/(quality|setting|gear|resolution|hd)/.test(meta)) {
          triggers.push(btn);
        }
      });
    });
    return triggers;
  }

  let cachedDomOpts = null;

  async function discoverQualityOptionsAsync(video) {
    const options = [];
    const sources = Array.from(video.querySelectorAll('source'));
    sources.forEach((srcEl, idx) => {
      const label = srcEl.getAttribute('label') || srcEl.getAttribute('data-quality') || srcEl.getAttribute('res') || srcEl.getAttribute('size') || `Source ${idx + 1}`;
      if (srcEl.src) {
        options.push({ type: 'source', label, src: srcEl.src, isActive: video.currentSrc === srcEl.src });
      }
    });
    if (options.length > 0) return options;

    // Collect hidden player containers + body portals (for React/Radix/HeadlessUI menus)
    const getSearchRoots = () => {
      const roots = [];
      const hidden = hiddenSiteControlsMap.get(video);
      if (hidden) hidden.forEach((el) => roots.push(el));
      if (video.parentElement) roots.push(video.parentElement);
      Array.from(document.body.children).forEach((el) => {
        if (!el.classList.contains('vop-overlay') && el !== video) {
          roots.push(el);
        }
      });
      return roots;
    };

    if (cachedDomOpts) return cachedDomOpts;

    let domOpts = scrapeQualityButtonsFromRoots(getSearchRoots());
    if (domOpts.length > 1) {
      cachedDomOpts = domOpts;
      return domOpts;
    }

    // Probe site's hidden Settings/Quality button to surface lazy-rendered quality items
    const triggers = findSettingsTriggers(getSearchRoots());
    for (const trigger of triggers.slice(0, 3)) {
      try {
        trigger.click();
        await new Promise((r) => setTimeout(r, 90));
        domOpts = scrapeQualityButtonsFromRoots(getSearchRoots());
        if (domOpts.length > 1) {
          cachedDomOpts = domOpts;
          return domOpts;
        }
        // Check if a "Quality" submenu button appeared inside settings
        const subQuality = findSettingsTriggers(getSearchRoots()).find(
          (b) => b !== trigger && /quality|resolution/i.test(`${b.textContent || ''} ${b.getAttribute('aria-label') || ''}`)
        );
        if (subQuality) {
          subQuality.click();
          await new Promise((r) => setTimeout(r, 80));
          domOpts = scrapeQualityButtonsFromRoots(getSearchRoots());
          if (domOpts.length > 1) {
            cachedDomOpts = domOpts;
            return domOpts;
          }
        }
      } catch (_) {}
    }

    return domOpts;
  }

  function scrapeSubtitleButtonsFromRoots(roots) {
    const options = [];
    const seen = new Set();
    const langNames = /^(off|none|english|spanish|espaÃ±ol|french|franÃ§ais|german|deutsch|portuguese|portuguÃªs|italian|italiano|russian|Ñ€ÑƒÑÑÐºÐ¸Ð¹|arabic|Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©|hindi|à¤¹à¤¿à¤¨à¥à¤¦à¥€|japanese|æ—¥æœ¬èªž|korean|í•œêµ­ì–´|chinese|ä¸­æ–‡|dutch|nederlands|turkish|tÃ¼rkÃ§e|polish|polski|vietnamese|tiáº¿ng viá»‡t|thai|indonesian|bahasa|swedish|norwegian|danish|finnish|greek|hebrew|czech|romanian|hungarian|ukrainian|malay|tagalog|bengali|tamil|telugu|urdu|persian)(\s*[\(\[].*[\)\]])?$/i;

    roots.forEach((root) => {
      if (!root || !root.querySelectorAll || root.classList?.contains('vop-overlay')) return;
      root.querySelectorAll('button, [role="menuitem"], [role="menuitemradio"], [role="option"], [role="radio"], [data-lang], [data-subtitle], [data-language]').forEach((el) => {
        if (el.closest('.vop-overlay')) return;
        if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;

        const txt = (
          el.getAttribute('data-lang') ||
          el.getAttribute('data-language') ||
          el.getAttribute('data-subtitle') ||
          el.textContent ||
          ''
        ).trim().replace(/\s+/g, ' ');
        if (!txt || txt.length > 36) return;
        if (/^(\d{3,4}p|4k|2k|uhd|fhd|hd|sd|\d+(\.\d+)?x|\d+:\d+)$/i.test(txt)) return;

        const inMenu = Boolean(el.closest('[role="menu"], [role="listbox"], .plyr__menu, .vjs-menu, .jw-menu, [class*="subtitle" i], [class*="caption" i]'));
        const hasTrackAttr = el.hasAttribute('data-lang') || el.hasAttribute('data-language') || el.hasAttribute('data-subtitle') || el.getAttribute('role') === 'menuitemradio';
        if (!inMenu && !hasTrackAttr) return;

        if ((langNames.test(txt) || hasTrackAttr) && !seen.has(txt.toLowerCase())) {
          seen.add(txt.toLowerCase());
          const isActive =
            el.getAttribute('aria-checked') === 'true' ||
            el.getAttribute('aria-selected') === 'true' ||
            /active|selected|checked/i.test(typeof el.className === 'string' ? el.className : '');
          options.push({ type: 'dom', label: txt, element: el, isActive });
        }
      });
    });
    return options;
  }

  function findSubtitleTriggers(roots) {
    const triggers = [];
    const seen = new Set();
    roots.forEach((root) => {
      if (!root || !root.querySelectorAll || root.classList?.contains('vop-overlay')) return;
      root.querySelectorAll('button, [role="button"], [role="menuitem"]').forEach((btn) => {
        if (seen.has(btn) || btn.closest('.vop-overlay')) return;
        const meta = `${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('title') || ''} ${btn.getAttribute('data-plyr') || ''} ${typeof btn.className === 'string' ? btn.className : ''} ${btn.textContent || ''}`.toLowerCase();
        if (/(subtitle|caption|\bcc\b|\bsub\b)/.test(meta)) {
          seen.add(btn);
          triggers.push(btn);
        }
      });
    });
    return triggers;
  }

  function findSubtitleMenuItems(roots) {
    const items = [];
    roots.forEach((root) => {
      if (!root || !root.querySelectorAll || root.classList?.contains('vop-overlay')) return;
      root.querySelectorAll('[role="menuitem"], [role="menuitemradio"], [role="option"], button').forEach((item) => {
        if (item.closest('.vop-overlay')) return;
        const label = (item.textContent || '').trim().replace(/\s+/g, ' ');
        if (/^(subtitles?|captions?)(\s*\/\s*(cc|closed captions?|subtitles?))?(\s*\(\d+\))?$/i.test(label)) {
          items.push(item);
        }
      });
    });
    return items;
  }

  async function discoverSiteSubtitlesAsync(video) {
    const videoRect = video.getBoundingClientRect();
    const getSearchRoots = () => {
      const roots = [];
      const seen = new Set();
      const addRoot = (r) => {
        if (r && !seen.has(r) && !r.classList?.contains('vop-overlay') && r !== video) {
          seen.add(r);
          roots.push(r);
        }
      };

      const hidden = hiddenSiteControlsMap.get(video);
      if (hidden) hidden.forEach(addRoot);

      // Only walk up containers that closely wrap the video player (not the whole page layout)
      let curr = video.parentElement;
      let depth = 0;
      while (curr && depth < 6 && curr !== document.body && curr !== document.documentElement) {
        const r = curr.getBoundingClientRect();
        if (r.width <= videoRect.width + 80 && r.height <= videoRect.height + 120) {
          addRoot(curr);
          if (curr.shadowRoot) addRoot(curr.shadowRoot);
        }
        curr = curr.parentElement;
        depth++;
      }

      const playerRoot = video.closest('#movie_player, .html5-video-player, .plyr, .video-js, .jwplayer');
      if (playerRoot) addRoot(playerRoot);

      // Only check floating ARIA menus/listboxes on body (not unrelated page sections)
      document.body.querySelectorAll(':scope > [role="menu"], :scope > [role="listbox"], :scope > [data-radix-popper-content-wrapper]').forEach(addRoot);
      return roots;
    };

    let domOpts = scrapeSubtitleButtonsFromRoots(getSearchRoots());
    if (domOpts.length > 1) return domOpts;

    const ccTriggers = findSubtitleTriggers(getSearchRoots());
    for (const trigger of ccTriggers.slice(0, 3)) {
      try {
        trigger.click();
        await new Promise((r) => setTimeout(r, 110));
        domOpts = scrapeSubtitleButtonsFromRoots(getSearchRoots());
        if (domOpts.length > 1) return domOpts;
      } catch (_) {}
    }

    // Also try Settings -> Subtitles/Captions submenu
    const settingsTriggers = findSettingsTriggers(getSearchRoots());
    for (const trigger of settingsTriggers.slice(0, 2)) {
      try {
        trigger.click();
        await new Promise((r) => setTimeout(r, 110));
        const subMenuBtn = findSubtitleMenuItems(getSearchRoots())[0];
        if (subMenuBtn) {
          subMenuBtn.click();
          await new Promise((r) => setTimeout(r, 90));
          domOpts = scrapeSubtitleButtonsFromRoots(getSearchRoots());
          if (domOpts.length > 1) return domOpts;
        }
      } catch (_) {}
    }

    return domOpts.length > 1 ? domOpts : [];
  }



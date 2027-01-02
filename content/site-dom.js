// Site DOM interaction: subtitle element detection, hiding/overlaying native controls
// Part of the TopFrame content script. Loaded in manifest order; shares global scope with the other content/ modules.
'use strict';

  const hiddenSiteControlsMap = new WeakMap(); // HTMLVideoElement -> Set<HTMLElement>

  function isSubtitleElement(el) {
    const idAndClass = `${el.id || ''} ${typeof el.className === 'string' ? el.className : ''}`.toLowerCase();
    if (/(subtitle|caption|cue|vtt|timedtext)/.test(idAndClass)) {
      // Only treat as subtitle display if it doesn't contain interactive buttons/sliders
      if (!el.querySelector('button, input, [role="slider"], [role="button"]')) {
        return true;
      }
    }
    return false;
  }

  function findSiteSubtitleElements(video) {
    const videoRect = video.getBoundingClientRect();
    if (videoRect.width < 40 || videoRect.height < 40) return [];

    const inIframe = window.self !== window.top;
    const containers = [];
    let curr = video.parentElement;
    let depth = 0;
    while (curr && depth < 16) {
      containers.push(curr);
      if (curr === document.body || curr === document.documentElement) break;
      curr = curr.parentElement;
      depth++;
    }
    if (document.body && !containers.includes(document.body)) {
      containers.push(document.body);
    }

    const matched = [];
    const seen = new Set();
    const selector = '[class*="subtitle" i], [class*="caption" i], [class*="vtt" i], [class*="timedtext" i], [class*="cue" i], [id*="subtitle" i], [id*="caption" i]';

    containers.forEach((container) => {
      container.querySelectorAll(selector).forEach((el) => {
        if (seen.has(el) || el.closest('.vop-overlay') || el === video || el.contains(video)) return;
        if (el.querySelector('button, input, [role="slider"], [role="button"]')) return;
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        const insideVideo =
          r.left >= videoRect.left - 16 &&
          r.right <= videoRect.right + 16 &&
          r.top >= videoRect.top - 16 &&
          r.bottom <= videoRect.bottom + 16;
        if (insideVideo || inIframe) {
          seen.add(el);
          matched.push(el);
        }
      });
    });

    // Keep only innermost matched elements so nested wrappers don't duplicate text
    return matched.filter((el) => !matched.some((other) => other !== el && el.contains(other)));
  }

  function hideOverlappingSiteControls(video) {
    let hiddenSet = hiddenSiteControlsMap.get(video);
    if (!hiddenSet) {
      hiddenSet = new Set();
      hiddenSiteControlsMap.set(video, hiddenSet);
    }

    const videoRect = video.getBoundingClientRect();
    if (videoRect.width < 40 || videoRect.height < 40) return;

    const inIframe = window.self !== window.top;
    const containers = [];
    let curr = video.parentElement;
    let depth = 0;

    // Walk up all ancestor containers (up to 16 levels) to catch deeply nested React/player wrappers
    while (curr && depth < 16) {
      containers.push(curr);
      if (curr === document.body || curr === document.documentElement) break;
      curr = curr.parentElement;
      depth++;
    }
    if (document.body && !containers.includes(document.body)) {
      containers.push(document.body);
    }

    containers.forEach((container) => {
      Array.from(container.children).forEach((child) => {
        if (
          child === video ||
          child.classList.contains('vop-overlay') ||
          child.contains(video) ||
          child.tagName === 'SCRIPT' ||
          child.tagName === 'STYLE' ||
          child.tagName === 'LINK' ||
          isSubtitleElement(child)
        ) {
          return;
        }

        const r = child.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;

        const overlaps =
          r.right > videoRect.left + 2 &&
          r.left < videoRect.right - 2 &&
          r.bottom > videoRect.top + 2 &&
          r.top < videoRect.bottom - 2;

        if (!overlaps) return;

        // Check if this element is geometrically contained within the video player box
        const containedInVideo =
          r.left >= videoRect.left - 16 &&
          r.right <= videoRect.right + 16 &&
          r.top >= videoRect.top - 16 &&
          r.bottom <= videoRect.bottom + 16;

        const cs = window.getComputedStyle(child);
        const isPositioned = cs.position === 'absolute' || cs.position === 'fixed' || cs.position === 'sticky';
        const hasInteractiveControls = Boolean(
          child.matches('button, input, [role="button"], [role="slider"]') ||
          child.querySelector('button, input, [role="button"], [role="slider"], svg')
        );

        if (hasInteractiveControls && (containedInVideo || (inIframe && isPositioned))) {
          child.classList.add('vop-hidden-site-control');
          hiddenSet.add(child);
        }
      });
    });
  }

  function restoreOverlappingSiteControls(video) {
    const hiddenSet = hiddenSiteControlsMap.get(video);
    if (!hiddenSet) return;
    hiddenSet.forEach((el) => el.classList.remove('vop-hidden-site-control'));
    hiddenSet.clear();
  }

  function applyNativeControlsPreference(video) {
    if (settings.overlayEnabled && settings.hideNativeControls) {
      if (video.dataset.vopHadControls === undefined) {
        video.dataset.vopHadControls = video.hasAttribute('controls') ? '1' : '0';
      }
      video.controls = false;
      video.classList.add('vop-hide-native');
      hideOverlappingSiteControls(video);
    } else {
      restoreNativeControls(video);
    }
  }

  function restoreNativeControls(video) {
    video.classList.remove('vop-hide-native');
    restoreOverlappingSiteControls(video);
    if (video.dataset.vopHadControls === '1') {
      video.controls = true;
    }
    delete video.dataset.vopHadControls;
  }

  function getBufferedAheadSeconds(video) {
    if (!video.buffered || video.buffered.length === 0) return 0;
    const t = video.currentTime || 0;
    for (let i = 0; i < video.buffered.length; i++) {
      const start = video.buffered.start(i);
      const end = video.buffered.end(i);
      if (t >= start - 0.5 && t <= end) {
        return Math.max(0, end - t);
      }
    }
    return 0;
  }



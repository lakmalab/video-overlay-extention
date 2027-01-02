// createOverlayForVideo: overlay DOM, controls, subtitle styling, timeline
// Part of the TopFrame content script. Loaded in manifest order; shares global scope with the other content/ modules.
'use strict';

  function createOverlayForVideo(video) {
    if (overlays.has(video)) return overlays.get(video);

    const root = document.createElement('div');
    root.className = 'vop-overlay vop-visible';
    root.setAttribute('tabindex', '0');
    root.style.zIndex = String(settings.zIndex || 2147483647);

    root.innerHTML = `
      <div class="vop-top-bar">
        <div class="vop-title-wrap">
          <span class="vop-title"></span>
          <span class="vop-badge" style="display:none;"></span>
          <span class="vop-buffer-pill" style="display:none;" title="5-minute lookahead buffer"></span>
        </div>
        <div class="vop-top-actions">
          <button class="vop-icon-btn vop-download-btn" title="Download Video" type="button">${ICONS.download}</button>
          <button class="vop-icon-btn vop-loop-btn" title="Toggle Loop" type="button">${ICONS.loop}</button>
          <button class="vop-icon-btn vop-pip-btn" title="Picture-in-Picture" type="button">${ICONS.pip}</button>
          <button class="vop-icon-btn vop-close-btn" title="Hide Overlay for this Video" type="button">${ICONS.close}</button>
        </div>
      </div>

      <button class="vop-center-play" title="Play / Pause" type="button">${ICONS.play}</button>
      <div class="vop-pulse" aria-hidden="true"></div>
      <div class="vop-toast" aria-live="polite"></div>
      <div class="vop-subtitle-display" aria-live="polite"></div>

      <div class="vop-bottom-bar">
        <div class="vop-progress-wrap" role="slider" aria-label="Seek">
          <div class="vop-progress-tooltip">0:00</div>
          <div class="vop-progress-track">
            <div class="vop-progress-buffered"></div>
            <div class="vop-progress-filled"></div>
          </div>
          <div class="vop-progress-thumb"></div>
        </div>

        <div class="vop-subtitle-timeline" aria-label="Subtitle sync timeline">
          <div class="vop-subtitle-timeline-heading">
            <span>Subtitle timeline</span>
            <span class="vop-subtitle-timeline-offset"></span>
          </div>
          <div class="vop-subtitle-timeline-ruler" role="slider" tabindex="0" aria-label="Seek by subtitle time">
            <div class="vop-subtitle-timeline-ticks"></div>
            <div class="vop-subtitle-timeline-playhead"></div>
          </div>
          <div class="vop-subtitle-timeline-track" aria-label="Drag subtitle cues horizontally to sync">
            <div class="vop-subtitle-timeline-cues"></div>
            <div class="vop-subtitle-timeline-playhead"></div>
          </div>
          <div class="vop-subtitle-timeline-empty" aria-live="polite"></div>
          <div class="vop-subtitle-timeline-help">Drag ruler to seek Â· drag subtitle lane to sync</div>
        </div>

        <div class="vop-controls-row">
          <div class="vop-controls-left">
            <button class="vop-icon-btn vop-play-btn" title="Play / Pause (Space)" type="button">${ICONS.play}</button>
            <button class="vop-icon-btn vop-rew-btn" title="Rewind 10s" type="button">${ICONS.replay10}</button>
            <button class="vop-icon-btn vop-fwd-btn" title="Forward 10s" type="button">${ICONS.forward10}</button>

            <div class="vop-volume-group">
              <button class="vop-icon-btn vop-mute-btn" title="Mute / Unmute (M)" type="button">${ICONS.volumeHigh}</button>
              <input class="vop-volume-slider" type="range" min="0" max="1" step="0.02" value="1" aria-label="Volume">
            </div>

            <span class="vop-time"><span class="vop-current-time">0:00</span><span class="vop-time-separator"> / </span><span class="vop-duration-time">0:00</span></span>
          </div>

          <div class="vop-controls-right">
            <div class="vop-controls-pill">
            <div class="vop-menu-wrap vop-cc-wrap">
              <button class="vop-icon-btn vop-cc-btn" title="Subtitles &amp; OpenSubtitles" type="button">${ICONS.cc}</button>
              <div class="vop-popover vop-cc-popover">
                <div class="vop-cc-tabs" role="tablist">
                  <button class="vop-cc-tab active" data-cc-tab="tracks" type="button" role="tab">Tracks</button>
                  <button class="vop-cc-tab" data-cc-tab="search" type="button" role="tab">Search</button>
                  <button class="vop-cc-tab" data-cc-tab="style" type="button" role="tab">Style</button>
                </div>

                <div class="vop-cc-panel active" data-cc-panel="tracks">
                  <div class="vop-native-tracks"></div>
                  <div class="vop-cc-search-row" style="padding-top:6px;border-top:1px solid rgba(255,255,255,0.08);">
                    <button class="vop-mini-btn vop-local-sub-btn" type="button" style="width:100%;">Load .SRT / .VTT File</button>
                    <input class="vop-local-sub-input" type="file" accept=".srt,.vtt" style="display:none;">
                  </div>
                  <div class="vop-cc-section" style="padding-top:6px;border-top:1px solid rgba(255,255,255,0.08);border-bottom:none;padding-bottom:0;">
                    <div class="vop-popover-title">Live Speech Captions</div>
                    <div class="vop-cc-search-row">
                      <select class="vop-select vop-speech-language" aria-label="Caption language">
                        <option value="en-US">English</option>
                        <option value="es-ES">Spanish</option>
                        <option value="fr-FR">French</option>
                        <option value="de-DE">German</option>
                        <option value="pt-BR">Portuguese</option>
                        <option value="hi-IN">Hindi</option>
                        <option value="ja-JP">Japanese</option>
                        <option value="ko-KR">Korean</option>
                        <option value="zh-CN">Chinese</option>
                      </select>
                      <button class="vop-mini-btn vop-speech-toggle" type="button">Generate</button>
                    </div>
                    <div class="vop-cc-status vop-speech-status" aria-live="polite">On-device Chrome speech</div>
                  </div>
                </div>

                <div class="vop-cc-panel" data-cc-panel="search">
                  <div class="vop-cc-search-row">
                    <input class="vop-input vop-os-query" type="text" placeholder="Movie or show title...">
                    <select class="vop-select vop-os-lang">
                      <option value="en">EN</option>
                      <option value="es">ES</option>
                      <option value="fr">FR</option>
                      <option value="de">DE</option>
                      <option value="pt">PT</option>
                      <option value="ar">AR</option>
                      <option value="hi">HI</option>
                      <option value="ja">JA</option>
                      <option value="ko">KO</option>
                      <option value="zh">ZH</option>
                      <option value="all">All</option>
                    </select>
                    <button class="vop-mini-btn vop-os-search-btn" type="button">Go</button>
                  </div>
                  <div class="vop-cc-search-row vop-os-key-row">
                    <input class="vop-input vop-os-key" type="password" placeholder="OpenSubtitles API Key (optional)">
                    <button class="vop-mini-btn vop-os-save-key" type="button">Save</button>
                  </div>
                  <div class="vop-cc-status vop-os-status"></div>
                  <div class="vop-cc-results vop-os-results"></div>
                </div>

                <div class="vop-cc-panel" data-cc-panel="style">
                  <div class="vop-popover-title">Sync Offset</div>
                  <div class="vop-cc-sync-row">
                    <div class="vop-sub-delay-controls">
                      <button class="vop-mini-btn vop-sub-delay-minus" type="button">-0.5s</button>
                      <span class="vop-sub-offset">0.0s</span>
                      <button class="vop-mini-btn vop-sub-delay-plus" type="button">+0.5s</button>
                    </div>
                    <label class="vop-sub-step-label">Step
                      <select class="vop-select vop-sub-delay-step" aria-label="Subtitle delay adjustment step">
                        <option value="0.1">0.1s</option>
                        <option value="0.25">0.25s</option>
                        <option value="0.5" selected>0.5s</option>
                        <option value="1">1s</option>
                        <option value="2">2s</option>
                      </select>
                    </label>
                    <button class="vop-mini-btn vop-sub-delay-reset" type="button" title="Reset subtitle delay">Reset</button>
                  </div>
                  <div class="vop-popover-title">Appearance</div>
                  <div class="vop-cc-style-grid">
                    <div class="vop-cc-style-item">
                      <span>Size</span>
                      <div class="vop-sub-size-controls">
                        <button class="vop-mini-btn vop-sub-size-minus" type="button" aria-label="Decrease size">âˆ’</button>
                        <span class="vop-sub-size-display">18px</span>
                        <button class="vop-mini-btn vop-sub-size-plus" type="button" aria-label="Increase size">+</button>
                        <label class="vop-sub-size-step-label">Step
                          <select class="vop-select vop-sub-size-step" aria-label="Subtitle size adjustment step">
                            <option value="1">1px</option>
                            <option value="2" selected>2px</option>
                            <option value="5">5px</option>
                            <option value="10">10px</option>
                          </select>
                        </label>
                      </div>
                      <input class="vop-sub-size-slider" type="range" min="10" max="72" step="1" value="18" aria-label="Subtitle size">
                      <button class="vop-mini-btn vop-sub-size-reset" type="button" title="Reset subtitle size">Reset</button>
                    </div>
                    <div class="vop-cc-style-item">
                      <span>Background</span>
                      <select class="vop-select vop-sub-bg">
                        <option value="rgba(0, 0, 0, 0.72)" selected>Dark Box</option>
                        <option value="rgba(0, 0, 0, 0.35)">Translucent</option>
                        <option value="transparent">None (Outline)</option>
                      </select>
                    </div>
                    <div class="vop-cc-style-item">
                      <span>Position</span>
                      <select class="vop-select vop-sub-pos">
                        <option value="44">Low</option>
                        <option value="72" selected>Default</option>
                        <option value="110">High</option>
                      </select>
                    </div>
                    <div class="vop-cc-style-item">
                      <span>Color</span>
                      <div class="vop-color-dots">
                        <button type="button" class="vop-color-dot active" data-color="#ffffff" style="background:#ffffff;" title="White"></button>
                        <button type="button" class="vop-color-dot" data-color="#fde047" style="background:#fde047;" title="Yellow"></button>
                        <button type="button" class="vop-color-dot" data-color="#67e8f9" style="background:#67e8f9;" title="Cyan"></button>
                        <button type="button" class="vop-color-dot" data-color="#86efac" style="background:#86efac;" title="Green"></button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <span class="vop-pill-divider" aria-hidden="true"></span>

            <div class="vop-menu-wrap vop-zoom-wrap">
              <button class="vop-pill-btn vop-zoom-btn" title="Zoom / Aspect" type="button"><span class="vop-zoom-btn-label">100%</span><svg class="vop-pill-subicon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
              <div class="vop-popover vop-zoom-menu">
                <div class="vop-popover-title">Video Zoom</div>
                <button class="vop-menu-item active" data-zoom="1" data-fit="contain" type="button">Fit (100%)</button>
                <button class="vop-menu-item" data-zoom="1" data-fit="cover" type="button">Fill (Crop)</button>
                <button class="vop-menu-item" data-zoom="1.25" data-fit="contain" type="button">125%</button>
                <button class="vop-menu-item" data-zoom="1.5" data-fit="contain" type="button">150%</button>
                <button class="vop-menu-item" data-zoom="2" data-fit="contain" type="button">200%</button>
                <div class="vop-zoom-stepper">
                  <button class="vop-mini-btn vop-zoom-out" type="button">-</button>
                  <span class="vop-zoom-val" style="font-size:11px;font-weight:600;">100%</span>
                  <button class="vop-mini-btn vop-zoom-in" type="button">+</button>
                </div>
              </div>
            </div>

            <span class="vop-pill-divider" aria-hidden="true"></span>

            <div class="vop-menu-wrap vop-quality-wrap">
              <button class="vop-pill-btn vop-quality-btn" title="Video Quality" type="button"><span class="vop-quality-btn-label">HD</span><svg class="vop-pill-subicon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"/></svg></button>
              <div class="vop-popover vop-quality-menu"></div>
            </div>

            <span class="vop-pill-divider" aria-hidden="true"></span>

            <div class="vop-speed-wrap">
              <button class="vop-pill-btn vop-speed-btn" title="Playback Speed" type="button">1x</button>
              <div class="vop-speed-menu">
                ${[0.5, 0.75, 1, 1.25, 1.5, 2].map(s => `<button class="vop-speed-option" data-speed="${s}" type="button">${s}x</button>`).join('')}
              </div>
            </div>
            </div>
            <button class="vop-icon-btn vop-page-fill-btn" title="Fill Page (T)" type="button">${ICONS.pageFill}</button>
            <button class="vop-icon-btn vop-fs-btn" title="Fullscreen (F)" type="button">${ICONS.fullscreen}</button>
          </div>
        </div>
      </div>
    `;

    const els = {
      root,
      title: root.querySelector('.vop-title'),
      badge: root.querySelector('.vop-badge'),
      bufferPill: root.querySelector('.vop-buffer-pill'),
      downloadBtn: root.querySelector('.vop-download-btn'),
      loopBtn: root.querySelector('.vop-loop-btn'),
      pipBtn: root.querySelector('.vop-pip-btn'),
      closeBtn: root.querySelector('.vop-close-btn'),
      centerPlay: root.querySelector('.vop-center-play'),
      pulse: root.querySelector('.vop-pulse'),
      toast: root.querySelector('.vop-toast'),
      subtitleDisplay: root.querySelector('.vop-subtitle-display'),
      progressWrap: root.querySelector('.vop-progress-wrap'),
      progressTooltip: root.querySelector('.vop-progress-tooltip'),
      progressBuffered: root.querySelector('.vop-progress-buffered'),
      progressTrack: root.querySelector('.vop-progress-track'),
      progressFilled: root.querySelector('.vop-progress-filled'),
      progressThumb: root.querySelector('.vop-progress-thumb'),
      subtitleTimeline: root.querySelector('.vop-subtitle-timeline'),
      subtitleTimelineRuler: root.querySelector('.vop-subtitle-timeline-ruler'),
      subtitleTimelineTicks: root.querySelector('.vop-subtitle-timeline-ticks'),
      subtitleTimelineTrack: root.querySelector('.vop-subtitle-timeline-track'),
      subtitleTimelineCues: root.querySelector('.vop-subtitle-timeline-cues'),
      subtitleTimelineOffset: root.querySelector('.vop-subtitle-timeline-offset'),
      subtitleTimelineEmpty: root.querySelector('.vop-subtitle-timeline-empty'),
      playBtn: root.querySelector('.vop-play-btn'),
      rewBtn: root.querySelector('.vop-rew-btn'),
      fwdBtn: root.querySelector('.vop-fwd-btn'),
      muteBtn: root.querySelector('.vop-mute-btn'),
      volumeSlider: root.querySelector('.vop-volume-slider'),
      time: root.querySelector('.vop-time'),
      currentTime: root.querySelector('.vop-current-time'),
      durationTime: root.querySelector('.vop-duration-time'),
      ccBtn: root.querySelector('.vop-cc-btn'),
      ccMenu: root.querySelector('.vop-cc-popover'),
      ccTabs: root.querySelectorAll('.vop-cc-tab'),
      ccPanels: root.querySelectorAll('.vop-cc-panel'),
      nativeTracks: root.querySelector('.vop-native-tracks'),
      speechLanguage: root.querySelector('.vop-speech-language'),
      speechToggle: root.querySelector('.vop-speech-toggle'),
      speechStatus: root.querySelector('.vop-speech-status'),
      osQuery: root.querySelector('.vop-os-query'),
      osLang: root.querySelector('.vop-os-lang'),
      osSearchBtn: root.querySelector('.vop-os-search-btn'),
      osKeyRow: root.querySelector('.vop-os-key-row'),
      osKeyInput: root.querySelector('.vop-os-key'),
      osSaveKeyBtn: root.querySelector('.vop-os-save-key'),
      osStatus: root.querySelector('.vop-os-status'),
      osResults: root.querySelector('.vop-os-results'),
      localSubBtn: root.querySelector('.vop-local-sub-btn'),
      localSubInput: root.querySelector('.vop-local-sub-input'),
      subDelayMinus: root.querySelector('.vop-sub-delay-minus'),
      subDelayPlus: root.querySelector('.vop-sub-delay-plus'),
      subDelayReset: root.querySelector('.vop-sub-delay-reset'),
      subDelayStep: root.querySelector('.vop-sub-delay-step'),
      subOffset: root.querySelector('.vop-sub-offset'),
      subSizeMinus: root.querySelector('.vop-sub-size-minus'),
      subSizePlus: root.querySelector('.vop-sub-size-plus'),
      subSizeDisplay: root.querySelector('.vop-sub-size-display'),
      subSizeStep: root.querySelector('.vop-sub-size-step'),
      subSizeSlider: root.querySelector('.vop-sub-size-slider'),
      subSizeReset: root.querySelector('.vop-sub-size-reset'),
      subBg: root.querySelector('.vop-sub-bg'),
      subPos: root.querySelector('.vop-sub-pos'),
      subColorDots: root.querySelectorAll('.vop-color-dot'),
      zoomBtn: root.querySelector('.vop-zoom-btn'),
      zoomBtnLabel: root.querySelector('.vop-zoom-btn-label'),
      zoomMenu: root.querySelector('.vop-zoom-menu'),
      zoomVal: root.querySelector('.vop-zoom-val'),
      zoomOut: root.querySelector('.vop-zoom-out'),
      zoomIn: root.querySelector('.vop-zoom-in'),
      qualityBtn: root.querySelector('.vop-quality-btn'),
      qualityBtnLabel: root.querySelector('.vop-quality-btn-label'),
      qualityMenu: root.querySelector('.vop-quality-menu'),
      speedWrap: root.querySelector('.vop-speed-wrap'),
      speedBtn: root.querySelector('.vop-speed-btn'),
      speedMenu: root.querySelector('.vop-speed-menu'),
      pageFillBtn: root.querySelector('.vop-page-fill-btn'),
      fsBtn: root.querySelector('.vop-fs-btn')
    };

    let hideTimer = null;
    let isSeeking = false;
    let currentZoom = 1;
    let currentFit = 'contain';
    const origTransform = video.style.transform;
    const origTransformOrigin = video.style.transformOrigin;
    const origClipPath = video.style.clipPath;
    const origObjectFit = video.style.objectFit;
    let customCues = [];
    let activeNativeTrack = null;
    let activeNativeTrackElement = null;
    let activeNativeCueListener = null;
    let nativeTrackFallbackTimer = null;
    let nativeTrackSelectionId = 0;
    let nativeCueFallback = false;
    let subOffsetSeconds = 0;
    const mirroredSiteSubElements = new Set();
    const recordedSiteCues = [];
    const probedSiteSubUrls = new Set();
    let isProbingSiteSubs = false;
    let subtitleSelectionGeneration = 0;
    let activeRecordedCue = null;
    let lastSiteSubText = '';
    let delayedSiteSubText = '';
    let siteSubDelayTimer = null;
    let speechRecognitionConstructor = null;
    let speechRecognition = null;
    let speechStream = null;
    let speechCaptionsEnabled = false;
    let speechCaptionText = '';
    let speechCaptionTimer = null;
    let speechRestartTimer = null;
    const speechMirroredSiteElements = new Set();
    let subtitleTimelineDrag = null;
    let lastTimelineRenderBucket = -1;
    const SUBTITLE_TIMELINE_SECONDS = 60;
    let selectedQualityLabel = '';
    let toastTimer = null;
    let subStyle = { ...DEFAULT_SUB_STYLE };
    let overlayStyle = settings.overlayStyle || 'modern';
    let currentOverlayStyle = OVERLAY_STYLES[overlayStyle] || OVERLAY_STYLES.modern;

    function collectStyleElements() {
      els.controlsPill = root.querySelector('.vop-controls-pill');
      els.iconBtns = root.querySelectorAll('.vop-icon-btn');
      els.popoverElements = root.querySelectorAll('.vop-popover');
      els.topBar = root.querySelector('.vop-top-bar');
      els.bottomBar = root.querySelector('.vop-bottom-bar');
      els.iconBtns.forEach(btn => {
        btn.addEventListener('mouseenter', () => {
          if (!btn.classList.contains('active')) btn.style.background = currentOverlayStyle.iconHoverBg;
        });
        btn.addEventListener('mouseleave', () => { btn.style.background = ''; });
      });
    }
    collectStyleElements();

    function showToast(msg) {
      els.toast.textContent = msg;
      els.toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        els.toast.classList.remove('show');
      }, 2800);
    }

    function applyOverlayStyle() {
      const style = currentOverlayStyle;
      root.classList.remove('vop-style-modern', 'vop-style-minimal', 'vop-style-glass', 'vop-style-dark');
      root.classList.add(`vop-style-${overlayStyle}`);
      els.topBar.style.background = style.topBarBg;
      els.bottomBar.style.background = style.bottomBarBg;
      els.progressTrack.style.background = style.progressTrackBg;
      els.progressFilled.style.background = style.progressFilled;
      els.popoverElements.forEach((el) => {
        el.style.background = style.popoverBg;
      });
      if (els.controlsPill) {
        els.controlsPill.style.background = style.pillBtnBg;
      }

      // Apply text color changes based on style
      els.topBar.querySelectorAll('.vop-title, .vop-badge').forEach(el => {
        el.style.color = style.textColor;
      });

      // Apply font size changes for more drastic differences
      els.topBar.querySelectorAll('.vop-title').forEach(el => {
        el.style.fontSize = style.fontSize;
      });

      // Also change progress tooltip and time display colors
      if (els.progressTooltip) {
        els.progressTooltip.style.color = style.textColor;
      }
      if (els.time) {
        els.time.style.color = style.textColor;
      }

      // Change popover titles based on style
      const popovers = root.querySelectorAll('.vop-popover');
      popovers.forEach(popover => {
        const title = popover.querySelector('.vop-popover-title');
        if (title) {
          title.style.color = style.name.toLowerCase() === 'dark' ? '#f43f5e' : (style.name.toLowerCase() === 'glass' ? '#64748b' : '#94a3b8');
        }
      });
    }

    function updateOverlayStyle(styleName) {
      overlayStyle = Object.prototype.hasOwnProperty.call(OVERLAY_STYLES, styleName) ? styleName : 'modern';
      currentOverlayStyle = OVERLAY_STYLES[overlayStyle];
      settings.overlayStyle = overlayStyle;
      applyOverlayStyle();
    }

    function applySubtitleStyle(next) {
      subStyle = { ...subStyle, ...next };
      video.classList.remove(
        'vop-native-color-white', 'vop-native-color-yellow', 'vop-native-color-cyan', 'vop-native-color-green',
        'vop-native-bg-dark', 'vop-native-bg-translucent', 'vop-native-bg-none',
        'vop-native-pos-low', 'vop-native-pos-default', 'vop-native-pos-high'
      );
      video.classList.add(
        `vop-native-color-${{
          '#ffffff': 'white',
          '#fde047': 'yellow',
          '#67e8f9': 'cyan',
          '#86efac': 'green'
        }[subStyle.color] || 'white'}`,
        `vop-native-bg-${{
          'rgba(0, 0, 0, 0.72)': 'dark',
          'rgba(0, 0, 0, 0.35)': 'translucent',
          transparent: 'none'
        }[subStyle.bg] || 'dark'}`,
        `vop-native-pos-${{ 44: 'low', 72: 'default', 110: 'high' }[Number(subStyle.bottom)] || 'default'}`
      );
      // Support arbitrary font sizes for native ::cue rendering (not just 14/18/22/28)
      let cueStyle = document.getElementById('vop-sub-cue-style');
      if (!cueStyle) {
        cueStyle = document.createElement('style');
        cueStyle.id = 'vop-sub-cue-style';
        (document.head || document.documentElement).appendChild(cueStyle);
      }
      cueStyle.textContent = `video.vop-native-cue-style::cue { font-size: ${Number(subStyle.fontSize) || 18}px !important; }`;

      els.subtitleDisplay.style.fontSize = `${subStyle.fontSize}px`;
      els.subtitleDisplay.style.color = subStyle.color;
      els.subtitleDisplay.style.background = subStyle.bg;
      els.subtitleDisplay.style.bottom = `${subStyle.bottom}px`;
      els.subtitleDisplay.style.textShadow = subStyle.bg === 'transparent'
        ? '0 2px 4px #000, 0 0 8px #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000'
        : '0 1px 4px rgba(0, 0, 0, 0.9)';

      els.subSizeDisplay.textContent = `${subStyle.fontSize}px`;
      if (els.subSizeSlider) els.subSizeSlider.value = String(subStyle.fontSize);
      els.subBg.value = subStyle.bg;
      els.subPos.value = String(subStyle.bottom);
      els.subColorDots.forEach((dot) => {
        dot.classList.toggle('active', dot.dataset.color === subStyle.color);
      });
    }

    function setActiveNativeTrack(track, trackElement) {
      clearTimeout(nativeTrackFallbackTimer);
      nativeTrackFallbackTimer = null;
      if (activeNativeTrack && activeNativeCueListener) {
        activeNativeTrack.removeEventListener('cuechange', activeNativeCueListener);
      }
      nativeTrackSelectionId += 1;
      const selectionId = nativeTrackSelectionId;
      activeNativeTrack = track;
      activeNativeTrackElement = trackElement || null;
      activeNativeCueListener = track ? renderSubtitleCue : null;
      nativeCueFallback = false;
      video.classList.remove('vop-native-cue-style');
      if (track) {
        track.addEventListener('cuechange', activeNativeCueListener);

        // 1. Cues already readable in JS: render in overlay immediately
        if (track.cues && track.cues.length > 0) {
          video.classList.remove('vop-native-cue-style');
          track.mode = 'hidden';
          renderSubtitleCue(true);
          return;
        }

        // 2. Cross-origin <track> (track.cues === null) with a src URL: fetch immediately via background
        if (track.cues === null && activeNativeTrackElement && activeNativeTrackElement.src) {
          if (isHlsSubtitleSegmentUrl(activeNativeTrackElement.src)) {
            track.mode = 'showing';
            return;
          }
          track.mode = 'hidden';
          loadNativeTrackSource(track, activeNativeTrackElement, selectionId);
          return;
        }

        // 3. Keep the track showing while dynamic players load its cues.
        track.mode = 'showing';
        const waitStartedAt = Date.now();
        const waitForTrackCues = () => {
          if (nativeTrackSelectionId !== selectionId || activeNativeTrack !== track) return;
          if (track.cues && track.cues.length > 0) {
            nativeTrackFallbackTimer = null;
            video.classList.remove('vop-native-cue-style');
            track.mode = 'hidden';
            renderSubtitleCue(true);
            return;
          }
          // If <track> became CORS-blocked (null) or didn't populate within 800ms, fetch its src
          if (activeNativeTrackElement && activeNativeTrackElement.src && (track.cues === null || Date.now() - waitStartedAt >= 800)) {
            nativeTrackFallbackTimer = null;
            loadNativeTrackSource(track, activeNativeTrackElement, selectionId);
            return;
          }
          if (Date.now() - waitStartedAt < 2500) {
            nativeTrackFallbackTimer = setTimeout(waitForTrackCues, 150);
            return;
          }
          nativeTrackFallbackTimer = null;
          // Keep the selected track visible if this segment has no readable cues yet.
          if (track.cues !== null) {
            nativeCueFallback = false;
            track.mode = 'showing';
            return;
          }
          nativeCueFallback = true;
          video.classList.add('vop-native-cue-style');
          track.mode = 'showing';
          els.subtitleDisplay.style.display = 'none';
          loadNativeTrackSource(track, activeNativeTrackElement, selectionId);
        };
        waitForTrackCues();
      }
    }

    function loadNativeTrackSource(track, trackElement, selectionId) {
      const sourceUrl = trackElement && trackElement.src;
      if (!sourceUrl) {
        showToast('This native track hides its cue timing. Load an SRT/VTT file to enable subtitle sync.');
        return;
      }

      const useSubtitleText = (text) => {
        if (nativeTrackSelectionId !== selectionId || activeNativeTrack !== track) return;
        const cues = parseSubtitles(text);
        if (cues.length === 0) {
          showToast('The native subtitle file has no readable cues. Load an SRT/VTT file to enable subtitle sync.');
          return;
        }

        customCues = cues;
        nativeCueFallback = false;
        video.classList.remove('vop-native-cue-style');
        track.mode = 'hidden';
        Array.from(video.textTracks || []).forEach((otherTrack) => {
          if (otherTrack !== track) otherTrack.mode = 'disabled';
        });
        els.ccBtn.classList.add('active');
        renderSubtitleCue(true);
      };

      const showNativeSourceError = () => {
        if (nativeTrackSelectionId === selectionId && activeNativeTrack === track) {
          nativeCueFallback = true;
          video.classList.add('vop-native-cue-style');
          track.mode = 'showing';
          els.subtitleDisplay.style.display = 'none';
          showToast('Could not read the native subtitle file. Load an SRT/VTT file to enable subtitle sync.');
        }
      };

      if (/^(blob|data):/i.test(sourceUrl)) {
        fetch(sourceUrl)
          .then((response) => {
            if (!response.ok) throw new Error(`Subtitle request failed (${response.status})`);
            return response.text();
          })
          .then(useSubtitleText)
          .catch(showNativeSourceError);
        return;
      }

      chrome.runtime.sendMessage({ action: 'fetchSubtitleTrack', url: sourceUrl }, (response) => {
        if (chrome.runtime.lastError || !response || response.error) {
          showNativeSourceError();
          return;
        }
        useSubtitleText(response.text);
      });
    }

    let subDelayStep = 0.5;
    chrome.storage.local.get(['subtitleStyle', 'overlayStyle', 'subtitleDelayStep'], (res) => {
      if (chrome.runtime.lastError) {
        showToast('Could not load subtitle settings.');
        return;
      }
      if (res && res.subtitleStyle) {
        applySubtitleStyle(res.subtitleStyle);
      } else {
        applySubtitleStyle(DEFAULT_SUB_STYLE);
      }
      const savedDelayStep = Number(res && res.subtitleDelayStep);
      if ([0.1, 0.25, 0.5, 1, 2].includes(savedDelayStep)) {
        subDelayStep = savedDelayStep;
        els.subDelayStep.value = String(subDelayStep);
      }
      if (res && res.overlayStyle) {
        overlayStyle = res.overlayStyle;
        currentOverlayStyle = OVERLAY_STYLES[overlayStyle] || OVERLAY_STYLES.modern;
      }
      applyOverlayStyle();
      renderSubtitleOffset();
    });

    function closeAllPopovers(except) {
      [els.speedMenu, els.ccMenu, els.zoomMenu, els.qualityMenu].forEach((m) => {
        if (m !== except) m.classList.remove('open');
      });
      root.classList.remove('vop-sub-timeline-open');
    }

    function applyZoom(zoom, fit) {
      currentZoom = Math.min(3, Math.max(0.5, Math.round(zoom * 100) / 100));
      currentFit = fit || currentFit;
      video.style.transformOrigin = 'center center';
      video.style.transform = currentZoom === 1 ? origTransform : `scale(${currentZoom})`;
      if (currentZoom > 1) {
        const insetPct = ((currentZoom - 1) / (2 * currentZoom)) * 100;
        video.style.clipPath = `inset(${insetPct.toFixed(4)}%)`;
      } else {
        video.style.clipPath = origClipPath;
      }
      video.style.objectFit = currentFit === 'cover' ? 'cover' : (origObjectFit || 'contain');
      const label = currentFit === 'cover' && currentZoom === 1 ? 'Fill' : `${Math.round(currentZoom * 100)}%`;
      els.zoomBtnLabel.textContent = label;
      els.zoomVal.textContent = `${Math.round(currentZoom * 100)}%`;
      els.zoomMenu.querySelectorAll('.vop-menu-item').forEach((item) => {
        const iz = parseFloat(item.dataset.zoom);
        const ifit = item.dataset.fit;
        item.classList.toggle('active', iz === currentZoom && ifit === currentFit);
      });
      syncPosition();
    }

    const cachedNetworkSubTracks = new Map(); // url -> { label, cues }

    function inferSubtitleLabelFromUrl(url, idx) {
      try {
        const u = new URL(url);
        const langParam = u.searchParams.get('lang') || u.searchParams.get('language') || u.searchParams.get('srclang') || u.searchParams.get('sub');
        const fileName = u.pathname.split('/').pop() || '';
        const cleanFile = fileName.replace(/\.(vtt|srt|json)$/i, '');
        if (langParam && langParam.length <= 16) return `Stream Sub (${langParam.toUpperCase()})`;
        if (cleanFile && cleanFile.length <= 24) return `Stream Sub (${cleanFile})`;
      } catch (_) {}
      return `Stream Subtitle ${idx + 1}`;
    }

    async function renderNativeTracks() {
      // Filter to actual subtitle/caption tracks (ignore metadata/chapters/thumbnails)
      const trackEls = Array.from(video.querySelectorAll('track'));
      const tracks = Array.from(video.textTracks || []).filter(
        (t) => !t.kind || t.kind === 'subtitles' || t.kind === 'captions'
      );

      els.nativeTracks.innerHTML = '<div class="vop-cc-status">Scanning native &amp; site subtitles...</div>';

      // Also probe any network-fetched .vtt/.srt/subtitle URLs from the player
      const resourceUrls = discoverResourceSubtitleUrls().slice(0, 5);
      const networkSubOpts = [];
      for (let i = 0; i < resourceUrls.length; i++) {
        const url = resourceUrls[i];
        if (cachedNetworkSubTracks.has(url)) {
          const cached = cachedNetworkSubTracks.get(url);
          if (cached && cached.cues.length > 0) networkSubOpts.push({ url, ...cached });
          continue;
        }
        const res = await new Promise((resolve) => {
          chrome.runtime.sendMessage({ action: 'fetchSubtitleTrack', url }, (r) => {
            if (chrome.runtime.lastError) resolve(null);
            else resolve(r);
          });
        });
        const cues = res && res.text ? parseSubtitles(res.text) : [];
        const entry = { label: inferSubtitleLabelFromUrl(url, i), cues };
        cachedNetworkSubTracks.set(url, entry);
        if (cues.length > 0) {
          networkSubOpts.push({ url, ...entry });
        }
      }

      // Discover site menu items after network probing so their DOM references are fresh.
      const siteSubOpts = tracks.length < 2 ? await discoverSiteSubtitlesAsync(video) : [];

      if (tracks.length === 0 && siteSubOpts.length === 0 && networkSubOpts.length === 0) {
        els.nativeTracks.innerHTML = '<div class="vop-cc-status">No native or site subtitles found</div>';
        return;
      }

      els.nativeTracks.innerHTML = '';

      if (tracks.length > 0) {
        const anyActive = Boolean(activeNativeTrack) || tracks.some((t) => t.mode === 'showing');
        const offBtn = document.createElement('button');
        offBtn.type = 'button';
        offBtn.className = `vop-menu-item${!anyActive && customCues.length === 0 ? ' active' : ''}`;
        offBtn.textContent = 'Off';
        offBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          subtitleSelectionGeneration += 1;
          tracks.forEach((t) => { t.mode = 'disabled'; });
          setActiveNativeTrack(null);
          customCues = [];
          els.ccBtn.classList.remove('active');
          renderSubtitleCue(true);
          renderNativeTracks();
        });
        els.nativeTracks.appendChild(offBtn);

        tracks.forEach((track, idx) => {
          const trackEl = trackEls.find((el) => el.track === track) || trackEls[idx] || null;
          const label =
            track.label ||
            (trackEl && (trackEl.label || trackEl.srclang)) ||
            track.language ||
            `Track ${idx + 1}`;
          const isSelected = activeNativeTrack === track || track.mode === 'showing';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `vop-menu-item${isSelected ? ' active' : ''}`;
          btn.textContent = track.language && !label.toLowerCase().includes(track.language.toLowerCase())
            ? `${label} (${track.language.toUpperCase()})`
            : label;
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            subtitleSelectionGeneration += 1;
            customCues = [];
            setActiveNativeTrack(track, trackEl);
            tracks.forEach((t, i) => {
              if (i !== idx) t.mode = 'disabled';
            });
            els.ccBtn.classList.add('active');
            renderSubtitleCue(true);
            renderNativeTracks();
          });
          els.nativeTracks.appendChild(btn);
        });
      }

      if (networkSubOpts.length > 0) {
        networkSubOpts.forEach((netOpt) => {
          const isLoaded = customCues === netOpt.cues;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `vop-menu-item${isLoaded ? ' active' : ''}`;
          btn.textContent = `${netOpt.label} (${netOpt.cues.length} cues)`;
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            subtitleSelectionGeneration += 1;
            tracks.forEach((t) => { t.mode = 'disabled'; });
            setActiveNativeTrack(null);
            customCues = netOpt.cues;
            els.ccBtn.classList.add('active');
            renderSubtitleCue(true);
            renderNativeTracks();
          });
          els.nativeTracks.appendChild(btn);
        });
      }

      if (siteSubOpts.length > 0) {
        siteSubOpts.forEach((opt) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `vop-menu-item${opt.isActive ? ' active' : ''}`;
          btn.textContent = opt.label;
          btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            subtitleSelectionGeneration += 1;
            const currentOptions = await discoverSiteSubtitlesAsync(video);
            const normalizedLabel = opt.label.trim().replace(/\s+/g, ' ').toLowerCase();
            const currentOption = currentOptions.find(
              (candidate) => candidate.label.trim().replace(/\s+/g, ' ').toLowerCase() === normalizedLabel
            );
            const targetElement = currentOption && currentOption.element
              ? currentOption.element
              : (opt.element && opt.element.isConnected ? opt.element : null);
            if (!targetElement || !targetElement.isConnected) {
              showToast(`Could not select ${opt.label}. Reopen the subtitle menu and try again.`);
              return;
            }

            customCues = [];
            recordedSiteCues.length = 0;
            activeRecordedCue = null;
            probedSiteSubUrls.clear();
            setActiveNativeTrack(null);
            tracks.forEach((t) => { t.mode = 'disabled'; });
            targetElement.click();
            els.ccBtn.classList.toggle('active', !/^(off|none|disable)/i.test(opt.label));
            renderSubtitleCue(true);
            renderNativeTracks();
            els.ccMenu.classList.remove('open');
            root.classList.remove('vop-sub-timeline-open');
          });
          els.nativeTracks.appendChild(btn);
        });
      }
    }

    async function renderQualityMenu() {
      const resLabel = selectedQualityLabel || getResolutionLabel(video) || 'Auto';
      els.qualityBtnLabel.textContent = resLabel;
      els.qualityMenu.innerHTML = '<div class="vop-popover-title">Quality</div><div class="vop-cc-status" style="padding:4px 6px;">Detecting qualities...</div>';

      const opts = await discoverQualityOptionsAsync(video);
      els.qualityMenu.innerHTML = '<div class="vop-popover-title">Quality</div>';

      if (opts.length === 0) {
        const info = document.createElement('div');
        info.className = 'vop-cc-status';
        info.style.padding = '4px 6px';
        info.textContent = `${resLabel} (Current Stream)`;
        els.qualityMenu.appendChild(info);
        return;
      }

      const hasExplicitActive = opts.some((o) => o.isActive || (selectedQualityLabel && o.label.toLowerCase() === selectedQualityLabel.toLowerCase()));

      opts.forEach((opt) => {
        const isSelected = selectedQualityLabel
          ? opt.label.toLowerCase() === selectedQualityLabel.toLowerCase()
          : (opt.isActive || (!hasExplicitActive && opt.label.toLowerCase() === resLabel.toLowerCase()));

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `vop-menu-item${isSelected ? ' active' : ''}`;
        btn.textContent = opt.label;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (opt.type === 'source') {
            const t = video.currentTime || 0;
            const wasPaused = video.paused;
            video.src = opt.src;
            video.currentTime = t;
            if (!wasPaused) safeTogglePlay(video);
          } else if (opt.type === 'dom' && opt.element) {
            opt.element.click();
          }
          selectedQualityLabel = opt.label;
          els.qualityBtnLabel.textContent = opt.label;
          els.qualityMenu.querySelectorAll('.vop-menu-item').forEach((m) => m.classList.remove('active'));
          btn.classList.add('active');
          els.qualityMenu.classList.remove('open');
        });
        els.qualityMenu.appendChild(btn);
      });
    }

    function autoLoadSiteSubtitleFromNetwork(liveText) {
      if (isProbingSiteSubs || customCues.length > 0 || activeNativeTrack) return;
      const urls = discoverResourceSubtitleUrls().filter((u) => !probedSiteSubUrls.has(u));
      if (urls.length === 0) return;

      isProbingSiteSubs = true;
      const selectionGeneration = subtitleSelectionGeneration;
      const snippet = (liveText || '').replace(/\s+/g, ' ').trim().slice(0, 28).toLowerCase();

      (async () => {
        try {
          for (const url of urls.slice(0, 6)) {
            probedSiteSubUrls.add(url);
            const res = await new Promise((resolve) => {
              chrome.runtime.sendMessage({ action: 'fetchSubtitleTrack', url }, (r) => {
                if (chrome.runtime.lastError) resolve(null);
                else resolve(r);
              });
            });
            if (!res || !res.text) continue;
            const cues = parseSubtitles(res.text);
            if (cues.length === 0) continue;

            if (
              selectionGeneration === subtitleSelectionGeneration &&
              customCues.length === 0 &&
              !activeNativeTrack &&
              snippet &&
              cues.some((c) => c.text.replace(/\s+/g, ' ').toLowerCase().includes(snippet))
            ) {
              customCues = cues;
              els.ccBtn.classList.add('active');
              renderSubtitleCue(true);
              return;
            }
          }
        } finally {
          isProbingSiteSubs = false;
        }
      })();
    }

    function renderSpeechCaptionControls() {
      els.speechToggle.textContent = speechCaptionsEnabled ? 'Stop captions' : 'Generate captions';
      els.speechToggle.setAttribute('aria-pressed', String(speechCaptionsEnabled));
      els.speechLanguage.disabled = speechCaptionsEnabled;
    }

    function unmirrorSpeechSiteSubtitles() {
      speechMirroredSiteElements.forEach((element) => element.classList.remove('vop-mirrored-site-subtitle'));
      speechMirroredSiteElements.clear();
    }

    function stopSpeechCapture() {
      clearTimeout(speechRestartTimer);
      speechRestartTimer = null;
      if (speechRecognition) {
        const recognition = speechRecognition;
        speechRecognition = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.abort();
      }
      if (speechStream) {
        speechStream.getTracks().forEach((track) => track.stop());
        speechStream = null;
      }
    }

    function stopSpeechCaptions(status) {
      speechCaptionsEnabled = false;
      clearTimeout(speechCaptionTimer);
      speechCaptionTimer = null;
      speechCaptionText = '';
      unmirrorSpeechSiteSubtitles();
      stopSpeechCapture();
      renderSpeechCaptionControls();
      els.speechStatus.textContent = status;
      renderSubtitleCue();
    }

    function startSpeechRecognition() {
      if (!speechCaptionsEnabled || !speechStream || speechRecognition || video.paused || video.ended) return;
      const audioTrack = speechStream.getAudioTracks()[0];
      if (!audioTrack || audioTrack.readyState !== 'live') {
        stopSpeechCaptions('This video does not expose a live audio track for captioning.');
        return;
      }

      const recognition = new speechRecognitionConstructor();
      recognition.lang = els.speechLanguage.value;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.processLocally = true;
      recognition.onresult = (event) => {
        const latest = event.results[event.results.length - 1];
        const transcript = latest && latest[0] ? latest[0].transcript.trim().replace(/\s+/g, ' ') : '';
        const words = transcript ? transcript.split(' ') : [];
        const text = words.length > 12 ? `â€¦ ${words.slice(-12).join(' ')}` : transcript;
        if (!text) return;
        speechCaptionText = text;
        clearTimeout(speechCaptionTimer);
        speechCaptionTimer = setTimeout(() => {
          speechCaptionText = '';
          unmirrorSpeechSiteSubtitles();
          renderSubtitleCue();
        }, latest.isFinal ? 4500 : 1800);
        renderSubtitleCue();
      };
      recognition.onerror = (event) => {
        if (event.error === 'no-speech' || event.error === 'aborted') return;
        const messages = {
          'language-not-supported': 'Chrome does not have an on-device model for this language.',
          'not-allowed': 'Chrome blocked on-device speech recognition for this page.',
          'service-not-allowed': 'Chrome could not start on-device speech recognition.',
          'audio-capture': 'Could not read audio from this video.'
        };
        stopSpeechCaptions(messages[event.error] || `Captioning failed: ${event.error}.`);
      };
      recognition.onend = () => {
        if (speechRecognition !== recognition) return;
        speechRecognition = null;
        if (speechCaptionsEnabled && !video.paused && !video.ended) {
          speechRestartTimer = setTimeout(startSpeechRecognition, 250);
        }
      };

      try {
        recognition.start(audioTrack);
        speechRecognition = recognition;
        els.speechStatus.textContent = 'Listening locally. Captions will appear as speech is recognized.';
      } catch (error) {
        stopSpeechCaptions(`Could not start captioning: ${error.message || 'unsupported audio track'}.`);
      }
    }

    function startSpeechCaptions() {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition || typeof SpeechRecognition.install !== 'function') {
        els.speechStatus.textContent = 'On-device captions require Chrome 139 or newer.';
        return;
      }
      const capture = video.captureStream || video.mozCaptureStream;
      if (!capture) {
        els.speechStatus.textContent = 'This browser cannot capture this videoâ€™s audio for captioning.';
        return;
      }

      speechRecognitionConstructor = SpeechRecognition;
      speechCaptionsEnabled = true;
      renderSpeechCaptionControls();
      try {
        speechStream = capture.call(video);
      } catch (error) {
        stopSpeechCaptions(`Could not capture video audio: ${error.message || 'capture failed'}.`);
        return;
      }
      if (!speechStream.getAudioTracks().length) {
        stopSpeechCaptions('This video does not expose an audio track for captioning.');
        return;
      }

      els.speechStatus.textContent = 'Checking Chromeâ€™s on-device language model...';
      let installation;
      try {
        installation = SpeechRecognition.install({
          langs: [els.speechLanguage.value],
          processLocally: true
        });
      } catch (error) {
        stopSpeechCaptions(`Could not prepare the on-device language model: ${error.message || 'installation failed'}.`);
        return;
      }
      Promise.resolve(installation).then((installed) => {
        if (!speechCaptionsEnabled) return;
        if (!installed) {
          stopSpeechCaptions('Chrome could not install an on-device model for this language.');
          return;
        }
        if (video.paused || video.ended) {
          els.speechStatus.textContent = 'Ready. Play the video to generate captions.';
        } else {
          startSpeechRecognition();
        }
      }).catch((error) => {
        if (speechCaptionsEnabled) {
          stopSpeechCaptions(`Could not prepare the on-device language model: ${error.message || 'installation failed'}.`);
        }
      });
    }

    els.speechToggle.addEventListener('click', (event) => {
      event.stopPropagation();
      if (speechCaptionsEnabled) {
        stopSpeechCaptions('Automatic captions stopped.');
      } else {
        startSpeechCaptions();
      }
    });

    const preferredSpeechLanguage = (document.documentElement.lang || navigator.language || '').toLowerCase();
    const matchingSpeechLanguage = Array.from(els.speechLanguage.options).find((option) => (
      option.value.toLowerCase() === preferredSpeechLanguage ||
      option.value.split('-')[0].toLowerCase() === preferredSpeechLanguage.split('-')[0]
    ));
    if (matchingSpeechLanguage) els.speechLanguage.value = matchingSpeechLanguage.value;
    renderSpeechCaptionControls();

    function renderSubtitleCue(forceTimeline) {
      renderSubtitleTimeline(forceTimeline);
      if (speechCaptionText) {
        video.classList.add('vop-hide-native-cues');
        findSiteSubtitleElements(video).forEach((element) => {
          element.classList.add('vop-mirrored-site-subtitle');
          speechMirroredSiteElements.add(element);
        });
        els.subtitleDisplay.classList.add('vop-generated-caption');
        els.subtitleDisplay.textContent = speechCaptionText;
        els.subtitleDisplay.style.display = 'block';
        return;
      }
      els.subtitleDisplay.classList.remove('vop-generated-caption');
      const t = (video.currentTime || 0) - subOffsetSeconds;
      if (activeNativeTrack && !nativeCueFallback && activeNativeTrack.mode !== 'hidden') {
        const cues = activeNativeTrack.cues ? Array.from(activeNativeTrack.cues) : [];
        if (cues.length > 0) {
          video.classList.remove('vop-native-cue-style');
          activeNativeTrack.mode = 'hidden';
        }
      }

      // 1. Custom cues (OpenSubtitles, local .srt/.vtt, or auto-captured site subtitle file)
      if (customCues.length > 0) {
        video.classList.add('vop-hide-native-cues');
        findSiteSubtitleElements(video).forEach((el) => {
          el.classList.add('vop-mirrored-site-subtitle');
          mirroredSiteSubElements.add(el);
        });
        const active = customCues.filter((c) => t >= c.start && t <= c.end);
        if (active.length > 0) {
          els.subtitleDisplay.textContent = active.map((c) => c.text).join('\n');
          els.subtitleDisplay.style.display = 'block';
        } else {
          els.subtitleDisplay.style.display = 'none';
        }
        return;
      }
      video.classList.remove('vop-hide-native-cues');

      // 2. Render readable native cues in the overlay for style and sync control.
      if (activeNativeTrack) {
        const cues = activeNativeTrack.cues ? Array.from(activeNativeTrack.cues) : [];
        if (cues.length) {
          clearTimeout(nativeTrackFallbackTimer);
          nativeTrackFallbackTimer = null;
          if (nativeCueFallback) {
            nativeCueFallback = false;
            video.classList.remove('vop-native-cue-style');
            if (activeNativeTrack.mode !== 'hidden') activeNativeTrack.mode = 'hidden';
          }
          if (activeNativeTrack.mode !== 'hidden') activeNativeTrack.mode = 'hidden';
          const active = cues.filter((c) => t >= c.startTime && t <= c.endTime);
          if (active.length > 0) {
            els.subtitleDisplay.textContent = active.map((c) => (c.text || '').replace(/<[^>]+>/g, '')).join('\n');
            els.subtitleDisplay.style.display = 'block';
          } else {
            els.subtitleDisplay.style.display = 'none';
          }
          return;
        }
        if (nativeCueFallback) {
          els.subtitleDisplay.style.display = 'none';
          els.subtitleDisplay.textContent = '';
          return;
        }
      }

      // 3. Mirror site DOM subtitles (e.g. React/HLS players that render captions in HTML divs)
      const siteSubEls = findSiteSubtitleElements(video);
      if (siteSubEls.length > 0) {
        const liveText = siteSubEls
          .map((el) => (el.innerText || el.textContent || '').trim())
          .filter(Boolean)
          .join('\n')
          .trim();

        if (liveText) {
          siteSubEls.forEach((el) => {
            el.classList.add('vop-mirrored-site-subtitle');
            mirroredSiteSubElements.add(el);
          });
        } else {
          siteSubEls.forEach((el) => {
            el.classList.remove('vop-mirrored-site-subtitle');
            mirroredSiteSubElements.delete(el);
          });
        }

        const now = video.currentTime || 0;
        if (liveText !== lastSiteSubText) {
          if (activeRecordedCue) {
            activeRecordedCue.end = Math.max(activeRecordedCue.start + 0.4, now);
            activeRecordedCue = null;
          }
          if (liveText) {
            activeRecordedCue = { start: now, end: now + 2.5, text: liveText };
            recordedSiteCues.push(activeRecordedCue);
            if (recordedSiteCues.length > 500) recordedSiteCues.shift();
            autoLoadSiteSubtitleFromNetwork(liveText);
          }
          renderSubtitleTimeline(true);
        } else if (activeRecordedCue && liveText) {
          activeRecordedCue.end = Math.max(activeRecordedCue.end, now + 0.5);
        }

        if (subOffsetSeconds > 0) {
          if (liveText !== lastSiteSubText) {
            lastSiteSubText = liveText;
            clearTimeout(siteSubDelayTimer);
            const captured = liveText;
            siteSubDelayTimer = setTimeout(() => {
              delayedSiteSubText = captured;
              if (delayedSiteSubText) {
                els.subtitleDisplay.textContent = delayedSiteSubText;
                els.subtitleDisplay.style.display = 'block';
              } else {
                els.subtitleDisplay.style.display = 'none';
              }
            }, subOffsetSeconds * 1000);
          }
          if (delayedSiteSubText) {
            els.subtitleDisplay.textContent = delayedSiteSubText;
            els.subtitleDisplay.style.display = 'block';
          } else {
            els.subtitleDisplay.style.display = 'none';
          }
        } else {
          lastSiteSubText = liveText;
          delayedSiteSubText = liveText;
          if (liveText) {
            els.subtitleDisplay.textContent = liveText;
            els.subtitleDisplay.style.display = 'block';
          } else {
            els.subtitleDisplay.style.display = 'none';
          }
        }
        return;
      }

      els.subtitleDisplay.style.display = 'none';
      els.subtitleDisplay.textContent = '';
    }

    function getSubtitleTimelineCues() {
      if (customCues.length > 0) {
        return customCues.map((cue) => ({ start: cue.start, end: cue.end, text: cue.text }));
      }
      if (activeNativeTrack && activeNativeTrack.cues) {
        return Array.from(activeNativeTrack.cues).map((cue) => ({
          start: cue.startTime,
          end: cue.endTime,
          text: String(cue.text || '').replace(/<[^>]+>/g, ' ')
        }));
      }
      if (recordedSiteCues.length > 0) {
        return recordedSiteCues.map((cue) => ({ start: cue.start, end: cue.end, text: cue.text }));
      }
      return [];
    }

    function getSubtitleTimelineWindow() {
      const duration = video.duration;
      const current = video.currentTime || 0;
      if (!Number.isFinite(duration) || duration <= 0) return null;
      const span = Math.min(SUBTITLE_TIMELINE_SECONDS, duration);
      const start = Math.max(0, Math.min(current - span / 2, duration - span));
      return { start, end: start + span, current };
    }

    function renderSubtitleTimeline(force) {
      if (!root.classList.contains('vop-sub-timeline-open')) return;
      const current = video.currentTime || 0;
      const bucket = Math.floor(current * 2);
      if (!force && bucket === lastTimelineRenderBucket) return;
      lastTimelineRenderBucket = bucket;

      const window = getSubtitleTimelineWindow();
      const cues = getSubtitleTimelineCues().filter((cue) =>
        Number.isFinite(cue.start) && Number.isFinite(cue.end) && cue.end >= cue.start
      );
      els.subtitleTimelineTicks.textContent = '';
      els.subtitleTimelineCues.textContent = '';

      if (!window || cues.length === 0) {
        els.subtitleTimeline.classList.add('is-empty');
        els.subtitleTimelineEmpty.textContent = !window
          ? 'Timeline is unavailable until the video duration is known.'
          : nativeCueFallback
            ? 'This native track does not expose cue timing. Load an SRT/VTT file to use the timeline.'
            : activeNativeTrack
              ? 'Waiting for the native subtitle track to expose its cue timing.'
            : 'Select a subtitle track or load an SRT/VTT file to see its cues.';
        return;
      }

      els.subtitleTimeline.classList.remove('is-empty');
      const span = window.end - window.start;
      const toPercent = (time) => Math.min(100, Math.max(0, ((time - window.start) / span) * 100));
      const playheadPosition = `${toPercent(window.current)}%`;
      els.subtitleTimelineRuler.querySelector('.vop-subtitle-timeline-playhead').style.left = playheadPosition;
      els.subtitleTimelineTrack.querySelector('.vop-subtitle-timeline-playhead').style.left = playheadPosition;
      els.subtitleTimelineRuler.setAttribute('aria-valuemin', '0');
      els.subtitleTimelineRuler.setAttribute('aria-valuemax', String(Math.floor(video.duration)));
      els.subtitleTimelineRuler.setAttribute('aria-valuenow', String(Math.floor(window.current)));
      els.subtitleTimelineRuler.setAttribute('aria-valuetext', formatTime(window.current));

      const firstTick = Math.ceil(window.start / 10) * 10;
      for (let time = firstTick; time <= window.end; time += 10) {
        const tick = document.createElement('div');
        tick.className = 'vop-subtitle-timeline-tick';
        tick.style.left = `${toPercent(time)}%`;
        const label = document.createElement('span');
        label.textContent = formatTime(time);
        tick.appendChild(label);
        els.subtitleTimelineTicks.appendChild(tick);
      }

      const laneEnds = [-Infinity, -Infinity];
      cues
        .filter((cue) => cue.end + subOffsetSeconds >= window.start && cue.start + subOffsetSeconds <= window.end)
        .sort((a, b) => a.start - b.start)
        .forEach((cue) => {
          const cueStart = cue.start + subOffsetSeconds;
          const cueEnd = cue.end + subOffsetSeconds;
          let lane = laneEnds.findIndex((end) => cueStart >= end);
          if (lane < 0) lane = 0;
          laneEnds[lane] = cueEnd;

          const item = document.createElement('div');
          item.className = 'vop-subtitle-timeline-cue';
          if (window.current >= cueStart && window.current <= cueEnd) item.classList.add('current');
          item.style.left = `${toPercent(Math.max(cueStart, window.start))}%`;
          item.style.width = `${Math.max(1.5, toPercent(Math.min(cueEnd, window.end)) - toPercent(Math.max(cueStart, window.start)))}%`;
          item.style.top = `${3 + lane * 19}px`;
          const cueText = String(cue.text || '').replace(/\s+/g, ' ').trim();
          item.textContent = cueText;
          item.title = `${formatTime(cueStart)} â€” ${cueText}`;
          els.subtitleTimelineCues.appendChild(item);
        });
    }

    function showControls() {
      root.classList.add('vop-visible');
      clearTimeout(hideTimer);
      if (settings.autoHideControls && !video.paused && !video.ended && !isSeeking) {
        hideTimer = setTimeout(() => {
          root.classList.remove('vop-visible');
          closeAllPopovers();
        }, 2500);
      }
    }

    function flashPulse(iconSvg) {
      els.pulse.innerHTML = iconSvg;
      els.pulse.classList.remove('animate');
      void els.pulse.offsetWidth;
      els.pulse.classList.add('animate');
    }

    function syncUI() {
      const isPaused = video.paused || video.ended;
      els.playBtn.innerHTML = isPaused ? ICONS.play : ICONS.pause;
      els.centerPlay.style.display = isPaused ? 'flex' : 'none';
      root.classList.toggle('vop-paused', isPaused);

      const duration = video.duration;
      const current = video.currentTime || 0;
      const pct = Number.isFinite(duration) && duration > 0 ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;

      if (!isSeeking) {
        els.progressFilled.style.width = `${pct}%`;
        els.progressThumb.style.left = `${pct}%`;
      }

      if (Number.isFinite(duration) && duration > 0 && video.buffered && video.buffered.length > 0) {
        const bufferedEnd = video.buffered.end(video.buffered.length - 1);
        const bufPct = Math.min(100, Math.max(0, (bufferedEnd / duration) * 100));
        els.progressBuffered.style.width = `${bufPct}%`;
      }

      els.currentTime.textContent = formatTime(current);
      els.durationTime.textContent = formatTime(duration);
      renderSubtitleCue();

      const muted = video.muted || video.volume === 0;
      els.muteBtn.innerHTML = muted ? ICONS.volumeMute : ICONS.volumeHigh;
      els.volumeSlider.value = muted ? '0' : String(video.volume);

      els.speedBtn.textContent = `${video.playbackRate}x`;
      els.speedMenu.querySelectorAll('.vop-speed-option').forEach((opt) => {
        opt.classList.toggle('active', parseFloat(opt.dataset.speed) === video.playbackRate);
      });

      els.loopBtn.classList.toggle('active', Boolean(video.loop));
      const isPageFill = activePageFillVideo === video;
      els.pageFillBtn.innerHTML = isPageFill ? ICONS.pageFillExit : ICONS.pageFill;
      els.pageFillBtn.classList.toggle('active', isPageFill);
      els.fsBtn.innerHTML = document.fullscreenElement ? ICONS.fullscreenExit : ICONS.fullscreen;

      const res = getResolutionLabel(video);
      if (res) {
        els.badge.textContent = res;
        els.badge.style.display = 'inline-flex';
        if (!selectedQualityLabel) {
          els.qualityBtnLabel.textContent = res;
        }
      }

      if (settings.preload5Min && Number.isFinite(duration) && duration > 0) {
        const ahead = Math.min(PRELOAD_AHEAD_SECONDS, getBufferedAheadSeconds(video));
        const note = typeof prefetcher !== 'undefined' && prefetcher.getStatusNote ? prefetcher.getStatusNote() : '';
        els.bufferPill.style.display = 'inline-flex';
        if (note) {
          els.bufferPill.textContent = note;
        } else {
          els.bufferPill.textContent = ahead >= PRELOAD_AHEAD_SECONDS - 2
            ? 'âš¡ 5m+ Buffered'
            : `âš¡ +${formatTime(ahead)} / 5:00`;
        }
      } else {
        els.bufferPill.style.display = 'none';
      }

      if (isPaused) {
        root.classList.add('vop-visible');
        clearTimeout(hideTimer);
      }
    }

    function syncPosition() {
      if (!video.isConnected || !settings.overlayEnabled) return;

      if ((activeFullscreenVideo === video && document.fullscreenElement) || activePageFillVideo === video) {
        root.style.display = 'flex';
        root.style.top = '0px';
        root.style.left = '0px';
        root.style.width = '100vw';
        root.style.height = '100vh';
        root.style.zIndex = '2147483647';
        root.style.borderRadius = '0px';
        return;
      }

      const style = window.getComputedStyle(video);
      if (style.display === 'none' || style.visibility === 'hidden') {
        root.style.display = 'none';
        return;
      }

      const rawRect = video.getBoundingClientRect();
      // Recover unscaled player slot box when video is zoomed via transform: scale(currentZoom)
      const scale = currentZoom || 1;
      const width = rawRect.width / scale;
      const height = rawRect.height / scale;
      const left = rawRect.left + (rawRect.width - width) / 2;
      const top = rawRect.top + (rawRect.height - height) / 2;
      const right = left + width;
      const bottom = top + height;

      const offscreen =
        width < 40 ||
        height < 40 ||
        bottom <= 0 ||
        top >= window.innerHeight ||
        right <= 0 ||
        left >= window.innerWidth;

      if (offscreen) {
        root.style.display = 'none';
        return;
      }

      root.style.display = 'flex';
      root.style.top = `${top}px`;
      root.style.left = `${left}px`;
      root.style.width = `${width}px`;
      root.style.height = `${height}px`;
      root.style.zIndex = String(settings.zIndex || 2147483647);

      const borderRadius = style.borderRadius;
      root.style.borderRadius = borderRadius && borderRadius !== '0px' ? borderRadius : '0px';
    }

    // Stop click propagation from control bars so clicking controls doesn't trigger video surface click
    [root.querySelector('.vop-top-bar'), root.querySelector('.vop-bottom-bar')].forEach((bar) => {
      bar.addEventListener('click', (e) => e.stopPropagation());
      bar.addEventListener('dblclick', (e) => e.stopPropagation());
    });

    // Click on overlay surface toggles play/pause
    root.addEventListener('click', (e) => {
      e.stopPropagation();
      closeAllPopovers();
      const willPlay = video.paused || video.ended;
      safeTogglePlay(video);
      flashPulse(willPlay ? ICONS.play : ICONS.pause);
      showControls();
    });

    root.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      toggleFullscreen(video);
    });

    root.addEventListener('mousemove', showControls);
    root.addEventListener('mouseenter', showControls);
    root.addEventListener('mouseleave', () => {
      if (settings.autoHideControls && !video.paused && !video.ended && !isSeeking) {
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
          root.classList.remove('vop-visible');
          closeAllPopovers();
        }, 500);
      }
    });

    els.centerPlay.addEventListener('click', (e) => {
      e.stopPropagation();
      safeTogglePlay(video);
      showControls();
    });

    els.playBtn.addEventListener('click', () => {
      safeTogglePlay(video);
      showControls();
    });

    els.rewBtn.addEventListener('click', () => {
      video.currentTime = Math.max(0, (video.currentTime || 0) - settings.backwardSeekTime);
      showControls();
    });

    els.fwdBtn.addEventListener('click', () => {
      const max = Number.isFinite(video.duration) ? video.duration : Infinity;
      video.currentTime = Math.min(max, (video.currentTime || 0) + settings.forwardSeekTime);
      showControls();
    });

    els.muteBtn.addEventListener('click', () => {
      video.muted = !video.muted;
      if (!video.muted && video.volume === 0) {
        video.volume = 0.5;
      }
      showControls();
    });

    els.volumeSlider.addEventListener('input', () => {
      const val = parseFloat(els.volumeSlider.value);
      video.volume = val;
      video.muted = val === 0;
      showControls();
    });

    els.speedBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !els.speedMenu.classList.contains('open');
      closeAllPopovers();
      if (willOpen) els.speedMenu.classList.add('open');
      showControls();
    });

    // Zoom controls
    els.zoomBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !els.zoomMenu.classList.contains('open');
      closeAllPopovers();
      if (willOpen) els.zoomMenu.classList.add('open');
      showControls();
    });

    els.zoomMenu.querySelectorAll('.vop-menu-item').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        applyZoom(parseFloat(btn.dataset.zoom), btn.dataset.fit);
        showControls();
      });
    });

    els.zoomOut.addEventListener('click', (e) => {
      e.stopPropagation();
      applyZoom(currentZoom - 0.1, currentFit);
    });

    els.zoomIn.addEventListener('click', (e) => {
      e.stopPropagation();
      applyZoom(currentZoom + 0.1, currentFit);
    });

    // Quality selector
    els.qualityBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !els.qualityMenu.classList.contains('open');
      closeAllPopovers();
      if (willOpen) {
        renderQualityMenu();
        els.qualityMenu.classList.add('open');
      }
      showControls();
    });

    // Subtitles (Native + OpenSubtitles + Local SRT/VTT)
    els.ccBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !els.ccMenu.classList.contains('open');
      closeAllPopovers();
      if (willOpen) {
        renderNativeTracks();
        if (!els.osQuery.value) {
          els.osQuery.value = getVideoTitle(video);
        }
        chrome.storage.local.get(['openSubtitlesApiKey'], (res) => {
          if (res && res.openSubtitlesApiKey) {
            els.osKeyRow.style.display = 'none';
          }
        });
        els.ccMenu.classList.add('open');
        const activeTab = root.querySelector('.vop-cc-tab.active');
        if (activeTab && activeTab.dataset.ccTab === 'style') {
          root.classList.add('vop-sub-timeline-open');
          renderSubtitleTimeline(true);
        }
      }
      showControls();
    });

    els.osSaveKeyBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const key = els.osKeyInput.value.trim();
      if (!key) return;
      chrome.storage.local.set({ openSubtitlesApiKey: key }, () => {
        els.osStatus.textContent = 'API key saved!';
        els.osKeyRow.style.display = 'none';
      });
    });

    function runOpenSubtitlesSearch() {
      const query = els.osQuery.value.trim();
      if (!query) {
        els.osStatus.textContent = 'Enter a title to search.';
        return;
      }
      els.osStatus.textContent = 'Searching OpenSubtitles...';
      els.osResults.innerHTML = '';

      chrome.runtime.sendMessage(
        {
          action: 'openSubtitlesSearch',
          query,
          language: els.osLang.value,
          apiKey: els.osKeyInput.value.trim()
        },
        (response) => {
          if (chrome.runtime.lastError || !response) {
            els.osStatus.textContent = 'Extension background error.';
            return;
          }
          if (response.error === 'API_KEY_REQUIRED') {
            els.osKeyRow.style.display = 'flex';
            els.osStatus.textContent = 'Enter your free OpenSubtitles API key above, or load a .srt/.vtt file below.';
            return;
          }
          if (response.error) {
            els.osStatus.textContent = response.error;
            return;
          }
          const items = response.results || [];
          if (items.length === 0) {
            els.osStatus.textContent = 'No subtitles found.';
            return;
          }
          els.osStatus.textContent = `Found ${items.length} results:`;
          items.slice(0, 12).forEach((item) => {
            const attrs = item.attributes || {};
            const file = attrs.files && attrs.files[0];
            if (!file || !file.file_id) return;

            const row = document.createElement('div');
            row.className = 'vop-cc-result-item';
            const name = document.createElement('span');
            name.className = 'vop-cc-result-name';
            name.textContent = `[${(attrs.language || '?').toUpperCase()}] ${attrs.release || attrs.feature_details?.title || 'Subtitle'}`;
            name.title = name.textContent;

            const loadBtn = document.createElement('button');
            loadBtn.type = 'button';
            loadBtn.className = 'vop-mini-btn';
            loadBtn.textContent = 'Load';
            loadBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              loadBtn.textContent = '...';
              chrome.runtime.sendMessage(
                { action: 'openSubtitlesDownload', fileId: file.file_id, apiKey: els.osKeyInput.value.trim() },
                (dlRes) => {
                  if (chrome.runtime.lastError || !dlRes || dlRes.error) {
                    els.osStatus.textContent = (dlRes && dlRes.error) || 'Download failed';
                    loadBtn.textContent = 'Load';
                    return;
                  }
                  subtitleSelectionGeneration += 1;
                  customCues = parseSubtitles(dlRes.text);
                  setActiveNativeTrack(null);
                  Array.from(video.textTracks || []).forEach((t) => { t.mode = 'disabled'; });
                  renderSubtitleCue(true);
                  els.ccBtn.classList.add('active');
                  els.osStatus.textContent = `Loaded ${customCues.length} cues (${dlRes.fileName})`;
                  loadBtn.textContent = 'Loaded';
                }
              );
            });

            row.appendChild(name);
            row.appendChild(loadBtn);
            els.osResults.appendChild(row);
          });
        }
      );
    }

    els.osSearchBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      runOpenSubtitlesSearch();
    });

    els.osQuery.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        runOpenSubtitlesSearch();
      }
    });

    els.osKeyInput.addEventListener('keydown', (e) => e.stopPropagation());

    els.localSubBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      els.localSubInput.click();
    });

    els.localSubInput.addEventListener('change', () => {
      const file = els.localSubInput.files && els.localSubInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        subtitleSelectionGeneration += 1;
        customCues = parseSubtitles(String(reader.result || ''));
        setActiveNativeTrack(null);
        Array.from(video.textTracks || []).forEach((t) => { t.mode = 'disabled'; });
        renderSubtitleCue(true);
        els.ccBtn.classList.add('active');
        els.osStatus.textContent = `Loaded ${customCues.length} cues from ${file.name}`;
      };
      reader.readAsText(file);
    });

    els.subDelayMinus.addEventListener('click', (e) => {
      e.stopPropagation();
      adjustSubtitleDelay(-subDelayStep);
    });

    els.subDelayPlus.addEventListener('click', (e) => {
      e.stopPropagation();
      adjustSubtitleDelay(subDelayStep);
    });

    function renderSubtitleOffset() {
      const offset = `${subOffsetSeconds >= 0 ? '+' : ''}${subOffsetSeconds.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}s`;
      els.subOffset.textContent = offset;
      els.subtitleTimelineOffset.textContent = `Offset ${offset}`;
      els.subDelayMinus.textContent = `-${subDelayStep}s`;
      els.subDelayPlus.textContent = `+${subDelayStep}s`;
      renderSubtitleTimeline(true);
    }

    function adjustSubtitleDelay(change) {
      if (nativeCueFallback) {
        showToast('This native track does not expose cue timing. Load an SRT/VTT file to sync it.');
        return;
      }
      if (activeNativeTrack && customCues.length === 0) {
        const cues = activeNativeTrack.cues ? Array.from(activeNativeTrack.cues) : [];
        if (cues.length === 0) {
          showToast('Waiting for native subtitle timing. Load an SRT/VTT file if it remains unavailable.');
          return;
        }
      }
      subOffsetSeconds = Math.round((subOffsetSeconds + change) * 100) / 100;
      renderSubtitleOffset();
      renderSubtitleCue();
    }

    els.subDelayStep.addEventListener('change', (e) => {
      e.stopPropagation();
      subDelayStep = Number(els.subDelayStep.value);
      renderSubtitleOffset();
      chrome.storage.local.set({ subtitleDelayStep: subDelayStep }, () => {
        if (chrome.runtime.lastError) showToast('Could not save subtitle sync step.');
      });
    });

    els.subDelayReset.addEventListener('click', (e) => {
      e.stopPropagation();
      subOffsetSeconds = 0;
      renderSubtitleOffset();
      renderSubtitleCue();
    });

    function beginSubtitleTimelineDrag(event, type) {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      if (type === 'sync' && getSubtitleTimelineCues().length === 0) {
        showToast('Subtitle cue timing is not available yet.');
        return;
      }

      const timelineWindow = getSubtitleTimelineWindow();
      const rect = event.currentTarget.getBoundingClientRect();
      if (!timelineWindow || rect.width <= 0) return;

      subtitleTimelineDrag = {
        type,
        pointerId: event.pointerId,
        target: event.currentTarget,
        startX: event.clientX,
        rectLeft: rect.left,
        rectWidth: rect.width,
        startOffset: subOffsetSeconds,
        windowStart: timelineWindow.start,
        windowEnd: timelineWindow.end
      };
      isSeeking = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      updateSubtitleTimelineDrag(event);
      showControls();
    }

    function updateSubtitleTimelineDrag(event) {
      if (!subtitleTimelineDrag || subtitleTimelineDrag.pointerId !== event.pointerId) return;
      const drag = subtitleTimelineDrag;
      if (drag.type === 'seek') {
        const ratio = Math.min(1, Math.max(0, (event.clientX - drag.rectLeft) / drag.rectWidth));
        video.currentTime = Math.min(video.duration, Math.max(0, drag.windowStart + ratio * (drag.windowEnd - drag.windowStart)));
        syncUI();
        renderSubtitleTimeline(true);
        return;
      }

      const change = ((event.clientX - drag.startX) / drag.rectWidth) * (drag.windowEnd - drag.windowStart);
      subOffsetSeconds = Math.round((drag.startOffset + change) * 100) / 100;
      renderSubtitleOffset();
      renderSubtitleCue();
    }

    function endSubtitleTimelineDrag(event) {
      if (!subtitleTimelineDrag || subtitleTimelineDrag.pointerId !== event.pointerId) return;
      const target = subtitleTimelineDrag.target;
      subtitleTimelineDrag = null;
      isSeeking = false;
      if (target.hasPointerCapture(event.pointerId)) {
        target.releasePointerCapture(event.pointerId);
      }
      syncUI();
      showControls();
    }

    els.subtitleTimelineRuler.addEventListener('pointerdown', (event) => {
      beginSubtitleTimelineDrag(event, 'seek');
    });
    els.subtitleTimelineTrack.addEventListener('pointerdown', (event) => {
      beginSubtitleTimelineDrag(event, 'sync');
    });
    [els.subtitleTimelineRuler, els.subtitleTimelineTrack].forEach((timelinePart) => {
      timelinePart.addEventListener('pointermove', updateSubtitleTimelineDrag);
      timelinePart.addEventListener('pointerup', endSubtitleTimelineDrag);
      timelinePart.addEventListener('pointercancel', endSubtitleTimelineDrag);
    });
    els.subtitleTimelineRuler.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      const change = event.key === 'ArrowLeft' ? -1 : 1;
      video.currentTime = Math.min(video.duration, Math.max(0, (video.currentTime || 0) + change));
      syncUI();
      renderSubtitleTimeline(true);
    });

    els.ccTabs.forEach((tabBtn) => {
      tabBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const targetTab = tabBtn.dataset.ccTab;
        els.ccTabs.forEach((b) => b.classList.toggle('active', b === tabBtn));
        els.ccPanels.forEach((p) => p.classList.toggle('active', p.dataset.ccPanel === targetTab));
        const showTimeline = targetTab === 'style' && els.ccMenu.classList.contains('open');
        root.classList.toggle('vop-sub-timeline-open', showTimeline);
        if (showTimeline) renderSubtitleTimeline(true);
      });
    });

    // Subtitle style controls
    function saveSubStyle(patch) {
      applySubtitleStyle(patch);
      chrome.storage.local.set({ subtitleStyle: subStyle }, () => {
        if (chrome.runtime.lastError) showToast('Could not save subtitle style.');
      });
    }

    const SUB_SIZE_MIN = 10;
    const SUB_SIZE_MAX = 72;
    const SUB_SIZE_DEFAULT = 18;

    function getSubtitleSizeStep() {
      return parseInt(els.subSizeStep.value, 10) || 2;
    }

    function updateSubtitleSize(delta) {
      const currentSize = Number(subStyle.fontSize) || SUB_SIZE_DEFAULT;
      const newSize = Math.max(SUB_SIZE_MIN, Math.min(SUB_SIZE_MAX, Math.round(currentSize) + delta));
      saveSubStyle({ fontSize: newSize });
    }

    els.subSizeMinus.addEventListener('click', (e) => {
      e.stopPropagation();
      updateSubtitleSize(-getSubtitleSizeStep());
    });

    els.subSizePlus.addEventListener('click', (e) => {
      e.stopPropagation();
      updateSubtitleSize(getSubtitleSizeStep());
    });

    els.subSizeReset.addEventListener('click', (e) => {
      e.stopPropagation();
      saveSubStyle({ fontSize: SUB_SIZE_DEFAULT });
    });

    els.subSizeStep.addEventListener('change', (e) => {
      e.stopPropagation();
    });

    els.subSizeSlider.addEventListener('input', (e) => {
      e.stopPropagation();
      els.subSizeDisplay.textContent = `${els.subSizeSlider.value}px`;
    });

    els.subSizeSlider.addEventListener('change', (e) => {
      e.stopPropagation();
      saveSubStyle({ fontSize: parseInt(els.subSizeSlider.value, 10) || SUB_SIZE_DEFAULT });
    });

    els.subBg.addEventListener('change', (e) => {
      e.stopPropagation();
      saveSubStyle({ bg: els.subBg.value });
    });

    els.subPos.addEventListener('change', (e) => {
      e.stopPropagation();
      saveSubStyle({ bottom: parseInt(els.subPos.value, 10) || 72 });
    });

    els.subColorDots.forEach((dot) => {
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        saveSubStyle({ color: dot.dataset.color });
      });
    });

    // Download video button
    els.downloadBtn.addEventListener('click', () => {
      const src = video.currentSrc || video.src;
      const rawTitle = (getVideoTitle(video) || 'video').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_');
      const baseName = rawTitle || 'video';

      const startDownload = (url, ext, doneMsg) => {
        showToast('Starting download...');
        chrome.runtime.sendMessage({ action: 'downloadVideo', url, filename: `${baseName}.${ext}` }, (res) => {
          if (chrome.runtime.lastError || !res || res.error) {
            const msg = (res && res.error === 'UNSUPPORTED_URL')
              ? 'Download failed: unsupported URL.'
              : ((res && res.error) || 'Download failed.');
            showToast(msg);
          } else {
            showToast(doneMsg || `Downloading ${baseName}.${ext}`);
          }
        });
      };

      if (src && !src.startsWith('blob:') && !src.startsWith('data:')) {
        const extMatch = src.split('?')[0].match(/\.(mp4|webm|m4v|mov|mkv)$/i);
        startDownload(src, extMatch ? extMatch[1] : 'mp4');
        return;
      }

      // blob:/MSE player: fall back to the real media URLs the page has fetched
      const sources = findStreamSourceUrls();
      if (sources.direct) {
        const extMatch = sources.direct.split('?')[0].match(/\.(mp4|webm|m4v|mov|mkv)$/i);
        startDownload(sources.direct, extMatch ? extMatch[1] : 'mp4', 'Downloading stream source...');
        return;
      }
      if (sources.manifest) {
        startDownload(sources.manifest, 'm3u8', 'Saved the HLS playlist — convert it with VLC or ffmpeg.');
        return;
      }
      showToast(sources.dash
        ? 'This stream is DASH-encoded and cannot be saved as a single file.'
        : 'No downloadable media URL found on this page.');
    });

    els.speedMenu.querySelectorAll('.vop-speed-option').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        video.playbackRate = parseFloat(btn.dataset.speed);
        els.speedMenu.classList.remove('open');
        syncUI();
        showControls();
      });
    });

    els.loopBtn.addEventListener('click', () => {
      video.loop = !video.loop;
      syncUI();
      showControls();
    });

    els.pipBtn.addEventListener('click', async () => {
      try {
        if (document.pictureInPictureElement === video) {
          await document.exitPictureInPicture();
        } else if (document.pictureInPictureEnabled) {
          await video.requestPictureInPicture();
        }
      } catch (err) {
        console.warn('[Video Overlay Player] PiP error:', err.message);
      }
    });

    els.pageFillBtn.addEventListener('click', () => {
      togglePageFill(video);
    });

    els.fsBtn.addEventListener('click', () => {
      toggleFullscreen(video);
    });

    els.closeBtn.addEventListener('click', () => {
      dismissedVideos.add(video);
      removeOverlayForVideo(video);
    });

    // Progress bar seeking
    function seekFromPointer(clientX) {
      const rect = els.progressWrap.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const pct = ratio * 100;
      els.progressFilled.style.width = `${pct}%`;
      els.progressThumb.style.left = `${pct}%`;

      if (Number.isFinite(video.duration) && video.duration > 0) {
        const targetTime = ratio * video.duration;
        video.currentTime = targetTime;
        els.currentTime.textContent = formatTime(targetTime);
        els.durationTime.textContent = formatTime(video.duration);
      }
    }

    els.progressWrap.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      isSeeking = true;
      els.progressWrap.setPointerCapture(e.pointerId);
      seekFromPointer(e.clientX);
      showControls();
    });

    els.progressWrap.addEventListener('pointermove', (e) => {
      const rect = els.progressWrap.getBoundingClientRect();
      if (rect.width > 0 && Number.isFinite(video.duration) && video.duration > 0) {
        const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        els.progressTooltip.textContent = formatTime(ratio * video.duration);
        els.progressTooltip.style.left = `${ratio * 100}%`;
      }
      if (isSeeking) {
        seekFromPointer(e.clientX);
      }
    });

    els.progressWrap.addEventListener('pointerup', (e) => {
      if (!isSeeking) return;
      isSeeking = false;
      try {
        els.progressWrap.releasePointerCapture(e.pointerId);
      } catch (_) {}
      syncUI();
      showControls();
    });

    // Keyboard shortcuts when overlay is focused
    root.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyK', 'KeyM', 'KeyF', 'KeyT'].includes(e.code)) {
        e.preventDefault();
        e.stopPropagation();
      }
      switch (e.code) {
        case 'Space':
        case 'KeyK':
          safeTogglePlay(video);
          break;
        case 'KeyM':
          video.muted = !video.muted;
          break;
        case 'KeyF':
          toggleFullscreen(video);
          break;
        case 'KeyT':
          togglePageFill(video);
          break;
        case 'Escape':
          if (activePageFillVideo === video && !document.fullscreenElement) {
            togglePageFill(video, false);
          }
          break;
        case 'ArrowLeft':
          video.currentTime = Math.max(0, (video.currentTime || 0) - settings.backwardSeekTime);
          break;
        case 'ArrowRight':
          video.currentTime = Math.min(video.duration || Infinity, (video.currentTime || 0) + settings.forwardSeekTime);
          break;
        case 'ArrowUp':
          video.muted = false;
          video.volume = Math.min(1, video.volume + 0.1);
          break;
        case 'ArrowDown':
          video.volume = Math.max(0, video.volume - 0.1);
          break;
      }
      showControls();
    });

    // Video event listeners & 5-min lookahead prefetcher
    const prefetcher = createBufferPrefetcher(video);
    const onVideoEvent = () => {
      syncUI();
      prefetcher.schedule();
    };
    const onPauseEvent = () => {
      onVideoEvent();
      if (speechCaptionsEnabled && speechRecognition) {
        els.speechStatus.textContent = video.ended ? 'Video ended. Captions will resume on playback.' : 'Paused. Captions will resume on playback.';
        speechRecognition.stop();
      }
    };
    const onPlayEvent = () => {
      syncUI();
      showControls();
      prefetcher.schedule();
      startSpeechRecognition();
    };
    const onSeeked = () => {
      syncUI();
      prefetcher.resetForSeek();
    };
    const events = ['play', 'pause', 'ended', 'timeupdate', 'progress', 'volumechange', 'ratechange', 'loadedmetadata', 'durationchange', 'waiting', 'stalled'];
    const getVideoEventHandler = (evt) => (
      evt === 'play' ? onPlayEvent : (evt === 'pause' || evt === 'ended' ? onPauseEvent : onVideoEvent)
    );
    events.forEach((evt) => {
      video.addEventListener(evt, getVideoEventHandler(evt));
    });
    video.addEventListener('seeked', onSeeked);

    // Keep native controls hidden even if site JS re-adds the controls attribute
    const attrObserver = new MutationObserver(() => {
      if (settings.overlayEnabled && settings.hideNativeControls && video.controls && !document.fullscreenElement) {
        video.controls = false;
        video.classList.add('vop-hide-native');
      }
    });
    attrObserver.observe(video, { attributes: true, attributeFilter: ['controls'] });

    function syncNativeTrackSelection() {
      const tracks = Array.from(video.textTracks || []);
      const showingTrack = tracks.find((track) => track.mode === 'showing');
      if (showingTrack && showingTrack !== activeNativeTrack) {
        customCues = [];
        const trackElement = Array.from(video.querySelectorAll('track'))
          .find((element) => element.track === showingTrack) || null;
        tracks.forEach((track) => {
          if (track !== showingTrack) track.mode = 'disabled';
        });
        setActiveNativeTrack(showingTrack, trackElement);
        els.ccBtn.classList.add('active');
        return true;
      }

      if (!showingTrack && activeNativeTrack && activeNativeTrack.mode === 'disabled') {
        setActiveNativeTrack(null);
        customCues = [];
        els.ccBtn.classList.remove('active');
        return true;
      }
      return false;
    }

    const onTrackListChange = () => {
      syncNativeTrackSelection();
      if (els.ccMenu.classList.contains('open')) {
        renderNativeTracks();
      }
      renderSubtitleCue(true);
    };
    if (video.textTracks && video.textTracks.addEventListener) {
      video.textTracks.addEventListener('addtrack', onTrackListChange);
      video.textTracks.addEventListener('removetrack', onTrackListChange);
      video.textTracks.addEventListener('change', onTrackListChange);
    }

    const resizeObserver = new ResizeObserver(() => syncPosition());
    resizeObserver.observe(video);

    els.title.textContent = getVideoTitle(video);
    applyNativeControlsPreference(video);
    document.body.appendChild(root);
    syncNativeTrackSelection();
    syncUI();
    syncPosition();
    prefetcher.schedule();

    const instance = {
      video,
      root,
      syncUI,
      syncPosition,
      updateOverlayStyle,
      destroy() {
        clearTimeout(hideTimer);
        clearTimeout(toastTimer);
        clearTimeout(siteSubDelayTimer);
        clearTimeout(speechCaptionTimer);
        speechCaptionsEnabled = false;
        speechCaptionText = '';
        unmirrorSpeechSiteSubtitles();
        stopSpeechCapture();
        if (activePageFillVideo === video) {
          togglePageFill(video, false);
        }
        video.classList.remove('vop-hide-native-cues');
        mirroredSiteSubElements.forEach((el) => el.classList.remove('vop-mirrored-site-subtitle'));
        mirroredSiteSubElements.clear();
        setActiveNativeTrack(null);
        prefetcher.destroy();
        attrObserver.disconnect();
        resizeObserver.disconnect();
        if (video.textTracks && video.textTracks.removeEventListener) {
          video.textTracks.removeEventListener('addtrack', onTrackListChange);
          video.textTracks.removeEventListener('removetrack', onTrackListChange);
          video.textTracks.removeEventListener('change', onTrackListChange);
        }
        video.removeEventListener('seeked', onSeeked);
        events.forEach((evt) => {
          video.removeEventListener(evt, getVideoEventHandler(evt));
        });
        video.style.transform = origTransform;
        video.style.transformOrigin = origTransformOrigin;
        video.style.clipPath = origClipPath;
        video.style.objectFit = origObjectFit;
        restoreNativeControls(video);
        root.remove();
      }
    };

    overlays.set(video, instance);
    startPositionSyncLoop();
    return instance;
  }



// Content script - handles video detection and overlay injection
(function() {
  'use strict';

  // Configuration
  const CONFIG = {
    overlaySelector: '#video-overlay-player',
    videoSelectors: [
      'video',
      '.video-player',
      '[data-video]',
      'iframe[src*="youtube"]',
      'iframe[src*="vimeo"]'
    ],
    overlayZIndex: 2147483647, // Highest possible z-index
    overlayPosition: 'absolute',
    overlayWidth: '100%',
    overlayHeight: '100%'
  };

  let overlayEnabled = false;
  let currentVideoElement = null;

  // Initialize when DOM is ready
  function init() {
    checkOverlayState();
    
    // Listen for storage changes (from background script)
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace === 'local' && changes.overlayEnabled) {
        overlayEnabled = changes.overlayEnabled.newValue;
        console.log('Overlay state changed:', overlayEnabled);
        
        if (overlayEnabled) {
          // Find the first video element and inject overlay
          const videoElement = findVideoElement();
          if (videoElement) {
            injectOverlay(videoElement);
          }
        } else {
          removeOverlay();
        }
      }
    });

    // Listen for messages from background script
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.action === 'toggleOverlay') {
        overlayEnabled = message.newState;
        
        if (overlayEnabled && currentVideoElement) {
          injectOverlay(currentVideoElement);
        } else if (!overlayEnabled) {
          removeOverlay();
        }
        
        sendResponse({ success: true });
      } else if (message.action === 'removeOverlay') {
        removeOverlay();
        sendResponse({ success: true });
      }
      
      return true;
    });

    // Watch for new video elements added to DOM
    const observer = new MutationObserver(checkForNewVideos);
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    console.log('Video Overlay Player initialized');
  }

  // Check overlay state from storage
  function checkOverlayState() {
    chrome.storage.local.get(['overlayEnabled'], (result) => {
      overlayEnabled = result.overlayEnabled ?? false;
      
      if (overlayEnabled && currentVideoElement) {
        injectOverlay(currentVideoElement);
      } else if (!overlayEnabled) {
        removeOverlay();
      }
    });
  }

  // Find a video element on the page
  function findVideoElement() {
    for (const selector of CONFIG.videoSelectors) {
      const elements = document.querySelectorAll(selector);
      for (const element of elements) {
        if (!element.classList.contains('video-overlay-ignore')) {
          return element;
        }
      }
    }
    return null;
  }

  // Inject the overlay player
  function injectOverlay(videoElement) {
    // Check if overlay already exists
    const existingOverlay = document.querySelector(CONFIG.overlaySelector);
    if (existingOverlay) {
      console.log('Overlay already exists');
      return;
    }

    // Create overlay container
    const overlayContainer = document.createElement('div');
    overlayContainer.id = 'video-overlay-player';
    overlayContainer.style.cssText = `
      position: ${CONFIG.overlayPosition};
      width: ${CONFIG.overlayWidth};
      height: ${CONFIG.overlayHeight};
      z-index: ${CONFIG.overlayZIndex};
      pointer-events: none; /* Let clicks pass through to video */
      display: flex;
      align-items: center;
      justify-content: center;
    `;

    // Create overlay content
    const overlayContent = document.createElement('div');
    overlayContent.style.cssText = `
      pointer-events: auto;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 12px;
      padding: 20px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
      min-width: 300px;
      max-width: 400px;
    `;

    // Header with title and toggle button
    const header = document.createElement('div');
    header.style.cssText = 'display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;';
    
    const title = document.createElement('h3');
    title.textContent = '🎬 Custom Video Player';
    title.style.margin = '0';
    title.style.color = '#fff';
    title.style.fontWeight = '600';

    const toggleButton = createToggleButton();
    header.appendChild(title);
    header.appendChild(toggleButton);

    // Video info section
    const infoSection = document.createElement('div');
    infoSection.style.cssText = 'margin-bottom: 15px; color: #fff; font-size: 14px;';
    
    const videoTitle = document.createElement('p');
    videoTitle.textContent = 'Video Title (if available)';
    videoTitle.style.margin = '0 0 8px 0';

    const videoDuration = document.createElement('p');
    videoDuration.textContent = ''; // Will be populated if duration is available
    videoDuration.style.margin = '0';
    infoSection.appendChild(videoTitle);
    infoSection.appendChild(videoDuration);

    // Controls section
    const controlsSection = document.createElement('div');
    controlsSection.style.cssText = 'display: flex; gap: 10px; margin-bottom: 15px;';
    
    const playButton = createControlButton('▶', 'Play/Pause Video');
    const speedButton = createSpeedButton();
    const fullscreenButton = createFullscreenButton();
    
    controlsSection.appendChild(playButton);
    controlsSection.appendChild(speedButton);
    controlsSection.appendChild(fullscreenButton);

    // Settings section
    const settingsSection = document.createElement('div');
    settingsSection.style.cssText = 'display: flex; gap: 10px;';
    
    const themeToggle = createThemeToggle();
    const qualitySelector = createQualitySelector();
    
    settingsSection.appendChild(themeToggle);
    settingsSection.appendChild(qualitySelector);

    // Close button
    const closeButton = document.createElement('button');
    closeButton.textContent = '✕';
    closeButton.style.cssText = `
      background: rgba(255, 255, 255, 0.2);
      border: none;
      color: white;
      font-size: 24px;
      cursor: pointer;
      padding: 5px 10px;
      border-radius: 8px;
      margin-left: auto;
    `;
    closeButton.onclick = () => removeOverlay();

    // Assemble overlay
    overlayContent.appendChild(header);
    overlayContent.appendChild(infoSection);
    overlayContent.appendChild(controlsSection);
    overlayContent.appendChild(settingsSection);
    overlayContent.appendChild(closeButton);
    
    overlayContainer.appendChild(overlayContent);
    document.body.appendChild(overlayContainer);

    // Populate video info if available
    populateVideoInfo(videoElement);

    // Add event listeners to controls
    setupControlListeners();

    console.log('Overlay injected successfully');
  }

  // Create toggle button for overlay visibility
  function createToggleButton() {
    const btn = document.createElement('button');
    btn.textContent = '👁️';
    btn.style.cssText = `
      background: rgba(255, 255, 255, 0.2);
      border: none;
      color: white;
      font-size: 16px;
      cursor: pointer;
      padding: 8px 12px;
      border-radius: 8px;
      transition: background 0.3s;
    `;
    btn.title = 'Toggle overlay visibility';
    btn.onclick = () => {
      const overlay = document.getElementById('video-overlay-player');
      if (overlay) {
        overlay.style.display = overlay.style.display === 'none' ? 'flex' : 'none';
      }
    };
    return btn;
  }

  // Create play/pause button
  function createControlButton(icon, title) {
    const btn = document.createElement('button');
    btn.innerHTML = icon;
    btn.style.cssText = `
      background: rgba(255, 255, 255, 0.9);
      border: none;
      color: #333;
      font-size: 18px;
      cursor: pointer;
      padding: 10px 16px;
      border-radius: 8px;
      transition: all 0.3s;
    `;
    btn.title = title;
    return btn;
  }

  // Create speed selector button
  function createSpeedButton() {
    const btn = document.createElement('button');
    btn.textContent = '1x';
    btn.style.cssText = `
      background: rgba(255, 255, 255, 0.9);
      border: none;
      color: #333;
      font-size: 14px;
      cursor: pointer;
      padding: 8px 12px;
      border-radius: 8px;
    `;
    btn.title = 'Playback speed';
    return btn;
  }

  // Create fullscreen button
  function createFullscreenButton() {
    const btn = document.createElement('button');
    btn.textContent = '⛶';
    btn.style.cssText = `
      background: rgba(255, 255, 255, 0.9);
      border: none;
      color: #333;
      font-size: 16px;
      cursor: pointer;
      padding: 8px 12px;
      border-radius: 8px;
    `;
    btn.title = 'Fullscreen';
    return btn;
  }

  // Create theme toggle
  function createThemeToggle() {
    const btn = document.createElement('button');
    btn.textContent = '🌙/☀️';
    btn.style.cssText = `
      background: rgba(255, 255, 255, 0.9);
      border: none;
      color: #333;
      font-size: 14px;
      cursor: pointer;
      padding: 8px 12px;
      border-radius: 8px;
    `;
    btn.title = 'Toggle theme';
    return btn;
  }

  // Create quality selector
  function createQualitySelector() {
    const select = document.createElement('select');
    select.style.cssText = `
      background: rgba(255, 255, 255, 0.9);
      border: none;
      color: #333;
      font-size: 14px;
      cursor: pointer;
      padding: 8px 12px;
      border-radius: 8px;
    `;
    
    const options = ['Auto', '1080p', '720p', '480p', '360p'];
    options.forEach(quality => {
      const option = document.createElement('option');
      option.value = quality;
      option.textContent = quality;
      select.appendChild(option);
    });
    
    return select;
  }

  // Populate video information if available
  function populateVideoInfo(videoElement) {
    try {
      // Get video title from data attributes or parent elements
      let title = '';
      
      // Check for common title patterns
      const titleElements = [
        ...document.querySelectorAll('[data-video-title]'),
        ...document.querySelectorAll('.video-title, .title, h1, h2, h3'),
        document.title
      ];
      
      if (titleElements.length > 0) {
        title = titleElements[0].textContent?.trim() || 'Video';
      } else if (videoElement.dataset.title) {
        title = videoElement.dataset.title;
      }

      // Set title with fallback
      const videoTitleEl = document.querySelector('#video-overlay-player .video-title');
      if (videoTitleEl) {
        videoTitleEl.textContent = title || 'Video Title';
      }

      // Get duration if available
      let durationText = '';
      try {
        const duration = videoElement.duration;
        if (!isNaN(duration)) {
          const minutes = Math.floor(duration / 60);
          const seconds = Math.floor(duration % 60);
          durationText = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        }
      } catch (e) {}

      // Set duration if available
      const videoDurationEl = document.querySelector('#video-overlay-player .video-duration');
      if (videoDurationEl && durationText) {
        videoDurationEl.textContent = `⏱️ ${durationText}`;
      }

    } catch (error) {
      console.warn('Could not populate video info:', error);
    }
  }

  // Setup event listeners for controls
  function setupControlListeners() {
    const overlay = document.getElementById('video-overlay-player');
    if (!overlay || !currentVideoElement) return;

    // Play/Pause button
    const playBtn = overlay.querySelector('[title="Play/Pause Video"]');
    if (playBtn && currentVideoElement) {
      playBtn.onclick = () => {
        if (currentVideoElement.paused) {
          currentVideoElement.play();
        } else {
          currentVideoElement.pause();
        }
      };
    }

    // Speed button - show speed options
    const speedBtn = overlay.querySelector('[title="Playback speed"]');
    if (speedBtn) {
      speedBtn.onclick = () => {
        const speeds = [0.5, 1, 1.25, 1.5, 2];
        let currentIndex = speeds.indexOf(currentVideoElement.playbackRate);
        
        // Cycle through speeds
        currentIndex = (currentIndex + 1) % speeds.length;
        currentVideoElement.playbackRate = speeds[currentIndex];
        speedBtn.textContent = speeds[currentIndex] + 'x';
      };
    }

    // Fullscreen button
    const fullscreenBtn = overlay.querySelector('[title="Fullscreen"]');
    if (fullscreenBtn && currentVideoElement) {
      fullscreenBtn.onclick = () => {
        if (!document.fullscreenElement) {
          currentVideoElement.requestFullscreen();
        } else {
          document.exitFullscreen();
        }
      };
    }

    // Theme toggle
    const themeToggle = overlay.querySelector('[title="Toggle theme"]');
    if (themeToggle) {
      let isDark = true;
      themeToggle.onclick = () => {
        isDark = !isDark;
        const body = document.body;
        if (isDark) {
          body.style.backgroundColor = '#1a1a2e';
          body.style.color = '#fff';
        } else {
          body.style.backgroundColor = '#f5f5f5';
          body.style.color = '#333';
        }
      };
    }

    // Quality selector - simulate quality change (for demonstration)
    const qualitySelector = overlay.querySelector('select');
    if (qualitySelector) {
      qualitySelector.onchange = () => {
        console.log('Quality changed to:', qualitySelector.value);
        // In a real implementation, this would fetch different video sources
      };
    }

    // Close button
    const closeButton = overlay.querySelector('#close-button');
    if (closeButton) {
      closeButton.onclick = () => removeOverlay();
    }
  }

  // Remove the overlay
  function removeOverlay() {
    const overlay = document.getElementById('video-overlay-player');
    if (overlay) {
      overlay.remove();
      
      // Clear current video reference
      currentVideoElement = null;
      
      console.log('Overlay removed');
    }
  }

  // Check for new videos added to DOM
  function checkForNewVideos() {
    const videoElement = findVideoElement();
    
    if (videoElement && !currentVideoElement) {
      currentVideoElement = videoElement;
      console.log('Found new video element');
      
      if (overlayEnabled) {
        injectOverlay(videoElement);
      }
    } else if (!videoElement && currentVideoElement) {
      // No more videos found, remove overlay
      removeOverlay();
      currentVideoElement = null;
    }
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
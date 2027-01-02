// Buffer prefetcher: range-requests video chunks ahead of playback
// Part of the TopFrame content script. Loaded in manifest order; shares global scope with the other content/ modules.
'use strict';

  function createBufferPrefetcher(video) {
    const CHUNK_BYTES = 2097152; // 2 MB per range chunk
    let abortCtrl = null;
    let timerId = null;
    let stallTimerId = null;
    let totalBytes = 0;
    let probedSrc = '';
    let rangeSupported = true;
    let nextByte = 0;
    let destroyed = false;
    let statusNote = '';
    let statusNoteTimer = null;

    function setNote(note, ms = 2500) {
      statusNote = note;
      clearTimeout(statusNoteTimer);
      if (note) {
        statusNoteTimer = setTimeout(() => { statusNote = ''; }, ms);
      }
    }

    function tryJumpBufferedGap() {
      if (video.paused || !video.buffered || video.buffered.length === 0) return false;
      const t = video.currentTime || 0;
      for (let i = 0; i < video.buffered.length; i++) {
        const start = video.buffered.start(i);
        const end = video.buffered.end(i);
        // If there's a buffered range starting just ahead (0.05s to 4.0s gap), jump across the gap
        if (start > t + 0.05 && start <= t + 4.0 && end > start + 0.3) {
          video.currentTime = start + 0.05;
          safeTogglePlay(video);
          setNote('âš¡ Gap Fixed');
          return true;
        }
      }
      return false;
    }

    function onWaitingOrStalled() {
      if (destroyed || video.paused) return;
      clearTimeout(stallTimerId);
      setNote('âš¡ Buffering...', 4000);
      stallTimerId = setTimeout(() => {
        if (destroyed || video.paused) return;
        if (!tryJumpBufferedGap()) {
          const ahead = getBufferedAheadSeconds(video);
          if (ahead >= 1.2) {
            safeTogglePlay(video);
            setNote('âš¡ Resumed');
          }
        }
      }, 1200);
    }

    function onPlayingRecovered() {
      clearTimeout(stallTimerId);
      if (statusNote === 'âš¡ Buffering...') {
        statusNote = '';
      }
    }

    video.addEventListener('waiting', onWaitingOrStalled);
    video.addEventListener('stalled', onWaitingOrStalled);
    video.addEventListener('playing', onPlayingRecovered);
    video.addEventListener('canplay', onPlayingRecovered);

    async function probeTotalBytes(src) {
      if (probedSrc === src && totalBytes > 0) return totalBytes;
      probedSrc = src;
      totalBytes = 0;
      rangeSupported = true;
      nextByte = 0;

      try {
        const res = await fetch(src, {
          method: 'GET',
          headers: { Range: 'bytes=0-0' },
          signal: abortCtrl.signal
        });
        if (res.status === 206) {
          const cr = res.headers.get('Content-Range');
          const match = cr && cr.match(/\/(\d+)$/);
          if (match) {
            totalBytes = parseInt(match[1], 10);
            return totalBytes;
          }
        }
        rangeSupported = false;
      } catch (_) {
        rangeSupported = false;
      }
      return 0;
    }

    async function fetchChunk(src, start, end) {
      await fetch(src, {
        method: 'GET',
        headers: { Range: `bytes=${start}-${end}` },
        signal: abortCtrl.signal
      });
    }

    async function step() {
      if (destroyed || !settings.overlayEnabled || !settings.preload5Min) return;

      if (video.preload !== 'auto') {
        video.preload = 'auto';
      }

      const src = video.currentSrc || video.src;
      if (!src || src.startsWith('blob:') || src.startsWith('data:')) {
        return;
      }

      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) return;

      const bufferedAhead = getBufferedAheadSeconds(video);
      if (bufferedAhead >= PRELOAD_AHEAD_SECONDS) return;

      if (!rangeSupported && probedSrc === src) return;

      abortCtrl = new AbortController();
      const size = await probeTotalBytes(src);
      if (!size || !rangeSupported || destroyed) return;

      const bytesPerSec = size / duration;
      const targetTime = Math.min(duration, (video.currentTime || 0) + PRELOAD_AHEAD_SECONDS);
      const targetByte = Math.min(size - 1, Math.floor(targetTime * bytesPerSec));
      const minStartByte = Math.floor(((video.currentTime || 0) + bufferedAhead) * bytesPerSec);

      if (nextByte < minStartByte || nextByte > targetByte + CHUNK_BYTES * 2) {
        nextByte = minStartByte;
      }

      if (nextByte >= targetByte) return;

      // Fast-start burst (2 parallel chunks) when < 60s buffered, steady 1 chunk after
      const parallelCount = bufferedAhead < 60 ? 2 : 1;
      const tasks = [];
      for (let i = 0; i < parallelCount && nextByte < targetByte; i++) {
        const start = nextByte;
        const end = Math.min(targetByte, start + CHUNK_BYTES - 1);
        nextByte = end + 1;
        tasks.push(fetchChunk(src, start, end));
      }

      try {
        await Promise.all(tasks);
      } catch (_) {
        return;
      }

      if (!destroyed && nextByte < targetByte) {
        timerId = setTimeout(step, 150);
      }
    }

    function schedule() {
      clearTimeout(timerId);
      if (!destroyed && settings.overlayEnabled && settings.preload5Min) {
        timerId = setTimeout(step, 250);
      }
    }

    function resetForSeek() {
      if (abortCtrl) abortCtrl.abort();
      nextByte = 0;
      schedule();
    }

    function getStatusNote() {
      return statusNote;
    }

    return {
      schedule,
      resetForSeek,
      getStatusNote,
      destroy() {
        destroyed = true;
        clearTimeout(timerId);
        clearTimeout(stallTimerId);
        clearTimeout(statusNoteTimer);
        video.removeEventListener('waiting', onWaitingOrStalled);
        video.removeEventListener('stalled', onWaitingOrStalled);
        video.removeEventListener('playing', onPlayingRecovered);
        video.removeEventListener('canplay', onPlayingRecovered);
        if (abortCtrl) abortCtrl.abort();
      }
    };
  }



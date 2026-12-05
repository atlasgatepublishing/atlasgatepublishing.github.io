// Atlas Gate Publishing: listen to this story.
// Plays a recorded reading of the story, hosted with the site as an
// ordinary audio file. It plays in any browser, including phone
// browsers and in app browsers, because it does not depend on a voice
// built into the reader's device.
//
// Rebuilt December 5, 2026. The earlier version read the page aloud
// with the speech voice built into each reader's own browser. Testing
// on December 5, 2026 showed the Android in app browser has no such
// voice at all, and a desktop test browser had no working voice
// either, so for many readers the button could never play anything.
// A recorded reading fixes that for everyone: the same file plays the
// same way on every device.
//
// The reading for a page lives at assets/audio/<page name>.mp3. The
// publish checklist requires that file to be generated and uploaded
// before a story is announced, and this script says so in plain words
// in the bar if the file is not there.
(function () {
  var btn = document.getElementById('listen-btn');
  if (!btn) { return; }
  var stopBtn = document.getElementById('listen-stop');
  var speedSel = document.getElementById('listen-speed');
  var speedWrap = document.getElementById('listen-speed-wrap');
  var bar = btn.parentNode;

  // The bar always appears.
  btn.hidden = false;
  if (stopBtn) { stopBtn.hidden = false; }
  if (speedWrap) { speedWrap.hidden = false; }

  var pageName = 'index';
  var pathParts = window.location.pathname.split('/');
  var lastPart = pathParts[pathParts.length - 1];
  if (lastPart && lastPart.indexOf('.html') !== -1) {
    pageName = lastPart.replace(/\.html$/, '');
  }
  var audio = new Audio();
  audio.preload = 'metadata';
  audio.src = 'assets/audio/' + pageName + '.mp3';

  var note = document.createElement('span');
  note.className = 'listen-time';
  note.style.display = 'none';
  if (bar) { bar.appendChild(note); }
  function showNote(text) {
    note.textContent = text;
    note.style.display = '';
  }
  function hideNote() { note.style.display = 'none'; }

  // Time note: the word count estimate first, then the real length of
  // the recording once the browser has read the file's header.
  var timeSpan = document.createElement('span');
  timeSpan.className = 'listen-time';
  if (bar) { bar.appendChild(timeSpan); }
  (function estimateTime() {
    var art = document.querySelector('article');
    if (!art) { return; }
    var words = 0;
    var kids = art.children;
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (el.tagName === 'H2') {
        var h = el.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
        if (h.indexOf('records') === 0 || h.indexOf('the records') === 0) { break; }
      }
      if (el.tagName === 'P' || el.tagName === 'BLOCKQUOTE' || el.tagName === 'H2') {
        if (el.classList.contains('byline') || el.classList.contains('kicker')) { continue; }
        var txt = el.textContent.replace(/\s+/g, ' ').trim();
        if (txt) { words += txt.split(/\s+/).length; }
      }
    }
    if (words) {
      var minutes = Math.max(1, Math.round(words / 150));
      timeSpan.textContent = 'About ' + minutes + ' min at normal speed';
    }
  })();
  audio.addEventListener('loadedmetadata', function () {
    if (isFinite(audio.duration) && audio.duration > 0) {
      var minutes = Math.max(1, Math.round(audio.duration / 60));
      timeSpan.textContent = 'About ' + minutes + ' min at normal speed';
    }
  });

  function currentRate() {
    if (!speedSel) { return 1; }
    var r = parseFloat(speedSel.value);
    return isNaN(r) ? 1 : r;
  }

  var started = false;
  function setLabel(playing, paused) {
    if (!playing) { btn.innerHTML = '&#9654; Listen to this story'; return; }
    btn.innerHTML = paused ? '&#9654; Keep listening' : '&#10073;&#10073; Pause';
  }
  setLabel(false, false);

  var loadFailed = false;
  audio.addEventListener('error', function () {
    loadFailed = true;
    started = false;
    setLabel(false, false);
    showNote('The recording for this story could not be loaded. Please try again in a minute.');
  });

  btn.addEventListener('click', function () {
    hideNote();
    if (loadFailed) {
      showNote('The recording for this story could not be loaded. Please try again in a minute.');
      return;
    }
    if (audio.paused || audio.ended) {
      if (audio.ended) { try { audio.currentTime = 0; } catch (e) {} }
      audio.playbackRate = currentRate();
      var p = audio.play();
      if (p && p.catch) {
        p.catch(function () {
          setLabel(false, false);
          showNote('The recording would not start. Please try again in a minute.');
        });
      }
      started = true;
      setLabel(true, false);
    } else {
      audio.pause();
      setLabel(true, true);
    }
  });

  audio.addEventListener('ended', function () {
    started = false;
    setLabel(false, false);
  });

  if (stopBtn) {
    stopBtn.addEventListener('click', function () {
      audio.pause();
      try { audio.currentTime = 0; } catch (e) {}
      started = false;
      setLabel(false, false);
    });
  }

  if (speedSel) {
    speedSel.addEventListener('change', function () {
      audio.playbackRate = currentRate();
    });
  }
})();

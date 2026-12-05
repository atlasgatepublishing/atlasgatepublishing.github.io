// Atlas Gate Publishing: listen to this story.
// Reads the story aloud with the voice built into the reader's own device.
// No audio files, no tracking, nothing leaves the reader's browser.
//
// Rebuilt December 4, 2026 after a reader report that the button did not
// appear or did not work. Failure modes found in the old script and fixed:
// 1. The buttons started hidden and were only unhidden when the browser
//    exposed speechSynthesis. In browsers and in app webviews without it,
//    the bar never appeared at all and nothing explained why. The bar now
//    always appears; where there is truly no voice, pressing Listen says
//    so in plain words inside the bar.
// 2. When a browser had speechSynthesis but no working voice, every
//    utterance failed and the old error handler skipped ahead through the
//    whole story in seconds, silently. Three failures in a row now stop
//    playback and show a plain message instead.
// 3. Pause used speechSynthesis.pause(), which does not work on Android
//    Chrome. Pause now stops the voice and remembers the sentence, and
//    Keep listening speaks that sentence again, which works everywhere.
// 4. The old script preferred a remote Google voice, the kind Chrome is
//    known to stall on during long reading. A voice on the reader's own
//    device is preferred now, and a timer nudges Chrome every ten seconds
//    while reading so a long story does not stall.
// 5. The sentence splitter cut "No. 1" and similar abbreviations into
//    pieces. Common abbreviations and initials no longer split.
// 6. Changing the speed now restarts the current sentence at the new
//    speed instead of waiting for the next one.
(function () {
  var btn = document.getElementById('listen-btn');
  if (!btn) { return; }
  var stopBtn = document.getElementById('listen-stop');
  var speedSel = document.getElementById('listen-speed');
  var speedWrap = document.getElementById('listen-speed-wrap');
  var bar = btn.parentNode;

  // The bar always appears, whatever the browser can or cannot do.
  btn.hidden = false;
  if (stopBtn) { stopBtn.hidden = false; }
  if (speedWrap) { speedWrap.hidden = false; }

  var note = document.createElement('span');
  note.className = 'listen-time';
  note.style.display = 'none';
  if (bar) { bar.appendChild(note); }
  function showNote(text) {
    note.textContent = text;
    note.style.display = '';
  }
  function hideNote() { note.style.display = 'none'; }

  var hasSpeech = ('speechSynthesis' in window) && ('SpeechSynthesisUtterance' in window);

  function currentRate() {
    if (!speedSel) { return 1; }
    var r = parseFloat(speedSel.value);
    return isNaN(r) ? 1 : r;
  }

  var ABBR = { no: 1, mr: 1, mrs: 1, ms: 1, dr: 1, st: 1, sr: 1, jr: 1, vs: 1, dept: 1, fig: 1, approx: 1, hon: 1, sen: 1, rep: 1, gov: 1, gen: 1, sgt: 1, lt: 1, capt: 1, col: 1, ave: 1, blvd: 1, rd: 1, inc: 1, ltd: 1, co: 1 };

  function isSentenceEnd(candidate) {
    // candidate ends with . ! or ? ; decide whether it really ends a sentence.
    var m = candidate.match(/([A-Za-z][A-Za-z.]*)\.$/);
    if (!m) { return true; }
    var word = m[1].replace(/\./g, '').toLowerCase();
    if (ABBR[word]) { return false; }
    if (/^[a-z]$/.test(word)) { return false; } // an initial, as in Sean P.
    if (/^(u\.?s|u\.?s\.?a|d\.?c)$/i.test(m[1])) { return false; }
    return true;
  }

  function sentences(t) {
    var out = [];
    var re = /[.!?]+(?=\s+[A-Z0-9"“(]|\s*$)/g;
    var last = 0;
    var m;
    while ((m = re.exec(t)) !== null) {
      var end = m.index + m[0].length;
      var candidate = t.slice(last, end);
      if (!/[.!]$/.test(m[0]) || isSentenceEnd(candidate)) {
        var s = candidate.trim();
        if (s) { out.push(s); }
        last = end;
      }
    }
    var tail = t.slice(last).trim();
    if (tail) { out.push(tail); }
    return out;
  }

  var chunks = [];
  function collect() {
    var art = document.querySelector('article');
    if (!art) { return; }
    var kids = art.children;
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      var tag = el.tagName;
      if (tag === 'H2') {
        var h = el.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
        if (h.indexOf('records') === 0 || h.indexOf('the records') === 0) { break; }
        chunks.push(el.textContent.replace(/\s+/g, ' ').trim());
        continue;
      }
      if (tag === 'P' || tag === 'BLOCKQUOTE') {
        if (el.classList.contains('byline') || el.classList.contains('kicker')) { continue; }
        var txt = el.textContent.replace(/\s+/g, ' ').trim();
        if (txt) {
          var parts = sentences(txt);
          for (var j = 0; j < parts.length; j++) { chunks.push(parts[j]); }
        }
      }
    }
  }
  try { collect(); } catch (e) { chunks = []; }

  // Running time estimate, computed once from the exact chunks that will
  // be spoken: total words across all chunks, at 150 words per minute,
  // rounded to the nearest whole minute, minimum 1.
  if (chunks.length && bar) {
    var wordCount = 0;
    for (var w = 0; w < chunks.length; w++) {
      var words = chunks[w].split(/\s+/);
      for (var x = 0; x < words.length; x++) { if (words[x]) { wordCount++; } }
    }
    var minutes = Math.max(1, Math.round(wordCount / 150));
    var timeSpan = document.createElement('span');
    timeSpan.className = 'listen-time';
    timeSpan.textContent = 'About ' + minutes + ' min at normal speed';
    bar.appendChild(timeSpan);
  }

  function setLabel(playing, paused) {
    if (!playing) { btn.innerHTML = '&#9654; Listen to this story'; return; }
    btn.innerHTML = paused ? '&#9654; Keep listening' : '&#10073;&#10073; Pause';
  }
  setLabel(false, false);

  if (!hasSpeech) {
    btn.addEventListener('click', function () {
      showNote('This browser does not have a read aloud voice built in, so listening is not available here. Opening this page in Chrome or Safari usually fixes it.');
    });
    return;
  }

  function pickVoice() {
    var vs = [];
    try { vs = speechSynthesis.getVoices() || []; } catch (e) { vs = []; }
    var i;
    // A voice living on the reader's own device first: remote voices are
    // the ones Chrome stalls on during long reading.
    for (i = 0; i < vs.length; i++) { if (/en[-_]US/i.test(vs[i].lang) && vs[i].localService) { return vs[i]; } }
    for (i = 0; i < vs.length; i++) { if (/^en/i.test(vs[i].lang) && vs[i].localService) { return vs[i]; } }
    for (i = 0; i < vs.length; i++) { if (/en[-_]US/i.test(vs[i].lang) && vs[i].default) { return vs[i]; } }
    for (i = 0; i < vs.length; i++) { if (/^en/i.test(vs[i].lang)) { return vs[i]; } }
    for (i = 0; i < vs.length; i++) { if (vs[i].default) { return vs[i]; } }
    return vs.length ? vs[0] : null;
  }
  // Voices often arrive after the page loads. Nothing to store; the voice
  // is picked fresh each time a sentence starts.
  if (typeof speechSynthesis.onvoiceschanged !== 'undefined') {
    speechSynthesis.onvoiceschanged = function () {};
  }

  var idx = 0;
  var playing = false;
  var paused = false;
  var generation = 0; // bumped on every stop or restart, so events from a cancelled sentence are ignored
  var errorStreak = 0;
  var watchdog = null;

  function startWatchdog() {
    stopWatchdog();
    watchdog = setInterval(function () {
      if (playing && !paused && speechSynthesis.speaking) {
        // Chrome is known to stall during long reading; a resume call
        // every ten seconds keeps it going.
        try { speechSynthesis.resume(); } catch (e) {}
      }
    }, 10000);
  }
  function stopWatchdog() {
    if (watchdog) { clearInterval(watchdog); watchdog = null; }
  }

  function reset() {
    playing = false;
    paused = false;
    idx = 0;
    errorStreak = 0;
    stopWatchdog();
    setLabel(false, false);
  }

  function failStop() {
    generation++;
    try { speechSynthesis.cancel(); } catch (e) {}
    reset();
    showNote('No working voice was found in this browser, so listening stopped. Opening this page in Chrome or Safari usually fixes it.');
  }

  function speakNext() {
    if (!playing || paused) { return; }
    if (idx >= chunks.length) { reset(); return; }
    var gen = generation;
    var u = new SpeechSynthesisUtterance(chunks[idx]);
    var v = pickVoice();
    if (v) {
      try { u.voice = v; u.lang = v.lang; } catch (e) { /* fall back to the browser's default voice */ }
    }
    u.rate = currentRate();
    u.onstart = function () { if (gen === generation) { errorStreak = 0; } };
    u.onend = function () {
      if (gen !== generation || !playing || paused) { return; }
      idx++;
      speakNext();
    };
    u.onerror = function (ev) {
      if (gen !== generation || !playing || paused) { return; }
      if (ev && (ev.error === 'interrupted' || ev.error === 'canceled')) { return; }
      errorStreak++;
      if (errorStreak >= 3) { failStop(); return; }
      idx++;
      speakNext();
    };
    try { speechSynthesis.speak(u); } catch (e) {
      errorStreak++;
      if (errorStreak >= 3) { failStop(); return; }
      idx++;
      speakNext();
    }
  }

  btn.addEventListener('click', function () {
    hideNote();
    if (!chunks.length) {
      showNote('There is nothing on this page for the voice to read.');
      return;
    }
    if (!playing) {
      generation++;
      try { speechSynthesis.cancel(); } catch (e) {}
      playing = true;
      paused = false;
      idx = 0;
      errorStreak = 0;
      setLabel(true, false);
      startWatchdog();
      speakNext();
    } else if (!paused) {
      // Pause by stopping the voice and remembering the sentence:
      // speechSynthesis.pause() does not work on Android Chrome.
      paused = true;
      generation++;
      try { speechSynthesis.cancel(); } catch (e) {}
      stopWatchdog();
      setLabel(true, true);
    } else {
      paused = false;
      setLabel(true, false);
      startWatchdog();
      speakNext();
    }
  });

  if (stopBtn) {
    stopBtn.addEventListener('click', function () {
      generation++;
      try { speechSynthesis.cancel(); } catch (e) {}
      reset();
    });
  }

  if (speedSel) {
    speedSel.addEventListener('change', function () {
      if (playing && !paused) {
        // Restart the current sentence at the new speed.
        generation++;
        try { speechSynthesis.cancel(); } catch (e) {}
        speakNext();
      }
    });
  }

  window.addEventListener('beforeunload', function () {
    try { speechSynthesis.cancel(); } catch (e) {}
  });
})();

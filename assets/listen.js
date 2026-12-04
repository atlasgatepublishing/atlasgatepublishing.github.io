// Atlas Gate Publishing: listen to this story.
// Reads the story aloud with the voice built into the reader's own device.
// No audio files, no tracking, nothing leaves the reader's browser.
(function () {
  if (!('speechSynthesis' in window)) { return; }
  var btn = document.getElementById('listen-btn');
  var stopBtn = document.getElementById('listen-stop');
  var speedSel = document.getElementById('listen-speed');
  var speedWrap = document.getElementById('listen-speed-wrap');
  if (!btn) { return; }
  btn.hidden = false;
  if (stopBtn) { stopBtn.hidden = false; }
  if (speedWrap) { speedWrap.hidden = false; }

  function currentRate() {
    if (!speedSel) { return 1; }
    var r = parseFloat(speedSel.value);
    return isNaN(r) ? 1 : r;
  }

  var chunks = [];
  var idx = 0;
  var playing = false;
  var paused = false;

  function sentences(t) {
    var out = [];
    var re = /[.!?]+(?=\s+[A-Z0-9"“(]|\s*$)/g;
    var last = 0;
    var m;
    while ((m = re.exec(t)) !== null) {
      var end = m.index + m[0].length;
      var s = t.slice(last, end).trim();
      if (s) { out.push(s); }
      last = end;
    }
    var tail = t.slice(last).trim();
    if (tail) { out.push(tail); }
    return out;
  }

  function collect() {
    var art = document.querySelector('article');
    if (!art) { return; }
    var stop = false;
    var kids = art.children;
    for (var i = 0; i < kids.length; i++) {
      if (stop) { break; }
      var el = kids[i];
      var tag = el.tagName;
      if (tag === 'H2') {
        var h = el.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
        if (h.indexOf('records') === 0 || h.indexOf('the records') === 0) { stop = true; break; }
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

  function pickVoice() {
    var vs = speechSynthesis.getVoices();
    var i;
    for (i = 0; i < vs.length; i++) { if (/en[-_]US/i.test(vs[i].lang) && /google/i.test(vs[i].name)) { return vs[i]; } }
    for (i = 0; i < vs.length; i++) { if (/en[-_]US/i.test(vs[i].lang) && vs[i].default) { return vs[i]; } }
    for (i = 0; i < vs.length; i++) { if (/^en/i.test(vs[i].lang)) { return vs[i]; } }
    return null;
  }

  function setLabel() {
    if (!playing) { btn.innerHTML = '&#9654; Listen to this story'; return; }
    btn.innerHTML = paused ? '&#9654; Keep listening' : '&#10073;&#10073; Pause';
  }

  function reset() {
    playing = false;
    paused = false;
    idx = 0;
    setLabel();
  }

  function speakNext() {
    if (!playing || paused) { return; }
    if (idx >= chunks.length) { reset(); return; }
    var u = new SpeechSynthesisUtterance(chunks[idx]);
    var v = pickVoice();
    if (v) { u.voice = v; }
    u.rate = currentRate();
    u.onend = function () { if (playing && !paused) { idx++; speakNext(); } };
    u.onerror = function () { if (playing && !paused) { idx++; speakNext(); } };
    speechSynthesis.speak(u);
  }

  collect();

  // Running time estimate, computed once from the exact chunks that will
  // be spoken: total words across all chunks, at 150 words per minute,
  // rounded to the nearest whole minute, minimum 1.
  if (chunks.length && btn.parentNode) {
    var wordCount = 0;
    for (var w = 0; w < chunks.length; w++) {
      var words = chunks[w].split(/\s+/);
      for (var x = 0; x < words.length; x++) { if (words[x]) { wordCount++; } }
    }
    var minutes = Math.max(1, Math.round(wordCount / 150));
    var timeSpan = document.createElement('span');
    timeSpan.className = 'listen-time';
    timeSpan.textContent = 'About ' + minutes + ' min at normal speed';
    btn.parentNode.appendChild(timeSpan);
  }

  btn.addEventListener('click', function () {
    if (!playing) {
      if (!chunks.length) { return; }
      speechSynthesis.cancel();
      playing = true;
      paused = false;
      idx = 0;
      setLabel();
      speakNext();
    } else if (!paused) {
      paused = true;
      speechSynthesis.pause();
      setLabel();
    } else {
      paused = false;
      speechSynthesis.resume();
      setLabel();
    }
  });

  if (stopBtn) {
    stopBtn.addEventListener('click', function () {
      speechSynthesis.cancel();
      reset();
    });
  }

  window.addEventListener('beforeunload', function () { speechSynthesis.cancel(); });
  if (typeof speechSynthesis.onvoiceschanged !== 'undefined') {
    speechSynthesis.onvoiceschanged = function () {};
  }
  setLabel();
})();

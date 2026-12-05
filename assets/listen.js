// Atlas Gate Publishing: listen to this story.
// Every story page carries two recorded readings, hosted with the
// site as ordinary audio files: one for the short version, at the
// top of the page, and one for the full story, set right under the
// short version where the full story begins. The reader chooses
// which to hear. Recordings play in any browser, including phone
// browsers and in app browsers, because they do not depend on a
// voice built into the reader's device.
//
// History: the first version read the page aloud with the speech
// voice built into each reader's own browser. Testing on December
// 5, 2026 showed the Android in app browser has no such voice at
// all, so the button could never play anything there. The second
// version played one recording of the whole page. Terry then asked
// for the choice readers have in print: the short version on its
// own, or the full story. This version is that split.
//
// The recordings live at assets/audio/<page name>-short.mp3 and
// assets/audio/<page name>-full.mp3. The publish checklist requires
// both files to be generated and uploaded before a story is
// announced, and a bar says so in plain words if its file is not
// there. Only one reading plays at a time: starting one stops the
// other.
(function () {
  var bars = document.querySelectorAll('.listenbar');
  if (!bars.length) { return; }
  var players = [];

  function setupPlayer(bar) {
    var btn = bar.querySelector('.listen-btn');
    var stopBtn = bar.querySelector('.listen-stop');
    var speedSel = bar.querySelector('select');
    if (!btn) { return; }
    var label = bar.getAttribute('data-label') || 'Listen to this story';
    var src = bar.getAttribute('data-audio');
    if (!src) { return; }

    var audio = new Audio();
    audio.preload = 'metadata';
    audio.src = src;

    var note = document.createElement('span');
    note.className = 'listen-time';
    note.style.display = 'none';
    bar.appendChild(note);
    function showNote(text) {
      note.textContent = text;
      note.style.display = '';
    }
    function hideNote() { note.style.display = 'none'; }

    var timeSpan = document.createElement('span');
    timeSpan.className = 'listen-time';
    bar.appendChild(timeSpan);
    var est = parseInt(bar.getAttribute('data-minutes') || '', 10);
    if (!isNaN(est) && est > 0) {
      timeSpan.textContent = 'About ' + est + ' min at normal speed';
    }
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

    function setLabel(playing, paused) {
      if (!playing) { btn.innerHTML = '&#9654; ' + label; return; }
      btn.innerHTML = paused ? '&#9654; Keep listening' : '&#10073;&#10073; Pause';
    }
    setLabel(false, false);

    var loadFailed = false;
    audio.addEventListener('error', function () {
      loadFailed = true;
      setLabel(false, false);
      showNote('The recording could not be loaded. Please try again in a minute.');
    });

    var player = {
      stop: function () {
        audio.pause();
        try { audio.currentTime = 0; } catch (e) {}
        setLabel(false, false);
      },
      pauseOnly: function () {
        if (!audio.paused && !audio.ended) {
          audio.pause();
          setLabel(true, true);
        }
      }
    };
    players.push(player);

    btn.addEventListener('click', function () {
      hideNote();
      if (loadFailed) {
        showNote('The recording could not be loaded. Please try again in a minute.');
        return;
      }
      if (audio.paused || audio.ended) {
        for (var i = 0; i < players.length; i++) {
          if (players[i] !== player) { players[i].pauseOnly(); }
        }
        if (audio.ended) { try { audio.currentTime = 0; } catch (e) {} }
        audio.playbackRate = currentRate();
        var p = audio.play();
        if (p && p.catch) {
          p.catch(function () {
            setLabel(false, false);
            showNote('The recording would not start. Please try again in a minute.');
          });
        }
        setLabel(true, false);
      } else {
        audio.pause();
        setLabel(true, true);
      }
    });

    audio.addEventListener('ended', function () { setLabel(false, false); });

    if (stopBtn) {
      stopBtn.addEventListener('click', function () { player.stop(); });
    }
    if (speedSel) {
      speedSel.addEventListener('change', function () {
        audio.playbackRate = currentRate();
      });
    }
  }

  for (var i = 0; i < bars.length; i++) { setupPlayer(bars[i]); }
})();

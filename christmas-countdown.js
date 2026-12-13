/* Atlas Gate Publishing: Christmas countdown bar.
   Builds a slim bar as the very first element of the page and ticks it
   once a second toward Christmas Day: December 25, 2026, 00:00 in
   Springfield (America/Chicago, CST = UTC-6 in December), which is
   2026-12-25T06:00:00Z. On Christmas Day itself it wishes visitors a
   Merry Christmas; after December 26 it takes itself off the page. */
(function () {
  var TARGET = Date.UTC(2026, 11, 25, 6, 0, 0);
  var DAY_END = Date.UTC(2026, 11, 26, 6, 0, 0);
  var bar = document.createElement("div");
  bar.className = "agp-xmas-countdown";
  bar.setAttribute("role", "timer");
  bar.setAttribute("aria-label", "Countdown to Christmas Day");
  document.body.insertBefore(bar, document.body.firstChild);

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function unit(n, word) {
    return '<span class="cd-num">' + n + '</span> <span class="cd-word">' +
      word + (n === 1 ? "" : "s") + '</span>';
  }
  function tick() {
    var now = Date.now();
    if (now >= DAY_END) {
      if (bar.parentNode) bar.parentNode.removeChild(bar);
      return;
    }
    if (now >= TARGET) {
      bar.innerHTML = '<span class="cd-label">Merry Christmas</span>' +
        '<span class="cd-msg">from all of us at Atlas Gate Publishing</span>';
      return;
    }
    var s = Math.floor((TARGET - now) / 1000);
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60); s -= m * 60;
    bar.innerHTML =
      unit(d, "day") + " &nbsp;" + unit(h, "hour") + " &nbsp;" +
      unit(m, "minute") + " &nbsp;" + unit(pad(s), "second") +
      ' <span class="cd-label">until Christmas Day</span>';
    setTimeout(tick, 1000);
  }
  tick();
})();

/* Atlas Gate Publishing: New Year countdown bar.
   Builds a slim bar as the very first element of the page and ticks it
   once a second toward New Year's Day: January 1, 2027, 00:00 in
   Springfield (America/Chicago, CST = UTC-6), which is
   2027-01-01T06:00:00Z. On New Year's Day itself it wishes visitors a
   Happy New Year; after January 2 it takes itself off the page. */
(function () {
  var TARGET = Date.UTC(2027, 0, 1, 6, 0, 0);
  var DAY_END = Date.UTC(2027, 0, 2, 6, 0, 0);
  var bar = document.createElement("div");
  bar.className = "agp-ny-countdown";
  bar.setAttribute("role", "timer");
  bar.setAttribute("aria-label", "Countdown to the New Year");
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
      bar.innerHTML = '<span class="cd-label">Happy New Year</span>' +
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
      ' <span class="cd-label">until the New Year</span>';
    setTimeout(tick, 1000);
  }
  tick();
})();

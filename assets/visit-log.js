/*
 * Visit log beacons for Atlas Gate Publishing.
 *
 * Sends small beacons to /api/log while a page is read: one when the
 * page loads ("view"), one when a link is followed ("click", with
 * the link target), one at each reading depth mark of 25, 50, 75,
 * and 100 percent ("scroll", with the percent), and one when the
 * reader leaves ("leave", with the seconds spent on the page). The
 * server side function adds the time and the network address the
 * visit came from and keeps a private log for the outlet. This
 * script shows nothing on the page and writes nothing to the
 * console. Beacons use navigator.sendBeacon where available, with a
 * keepalive fetch as fallback, so following a link is never delayed
 * or blocked by a beacon.
 */
(function () {
  var page = window.location.pathname;
  var started = new Date().getTime();

  function send(obj) {
    try {
      var payload = JSON.stringify(obj);
      var sent = false;
      if (navigator.sendBeacon) {
        var blob = new Blob([payload], { type: "application/json" });
        sent = navigator.sendBeacon("/api/log", blob);
      }
      if (!sent && window.fetch) {
        window
          .fetch("/api/log", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: payload,
            keepalive: true,
          })
          .catch(function () {});
      }
    } catch (e) {
      /* A failed beacon must never affect the page. */
    }
  }

  /* The page load itself. */
  send({ p: page, ev: "view" });

  /* Link clicks. Capture phase, so the beacon is queued before the
   * browser starts leaving the page, and nothing here stops or
   * changes the navigation. */
  document.addEventListener(
    "click",
    function (event) {
      try {
        var node = event.target;
        var link = null;
        while (node && node !== document) {
          if (node.tagName && node.tagName.toLowerCase() === "a" && node.href) {
            link = node;
            break;
          }
          node = node.parentNode;
        }
        if (link) {
          send({ p: page, ev: "click", d: link.href });
        }
      } catch (e) {
        /* A failed beacon must never affect the page. */
      }
    },
    true
  );

  /* Reading depth. Each mark is reported once, the first time the
   * reader passes it. Scroll checks are throttled through
   * requestAnimationFrame so scrolling stays smooth. */
  var marks = [25, 50, 75, 100];
  var reported = {};
  var ticking = false;
  function checkDepth() {
    ticking = false;
    try {
      var doc = document.documentElement;
      var viewHeight = window.innerHeight || doc.clientHeight || 0;
      var fullHeight = Math.max(doc.scrollHeight || 0, viewHeight);
      var depth = 100;
      if (fullHeight > viewHeight && viewHeight > 0) {
        var scrolled = (window.pageYOffset || doc.scrollTop || 0) + viewHeight;
        depth = Math.floor((scrolled / fullHeight) * 100);
        if (depth > 100) depth = 100;
      }
      for (var i = 0; i < marks.length; i++) {
        var mark = marks[i];
        if (depth >= mark && !reported[mark]) {
          reported[mark] = true;
          send({ p: page, ev: "scroll", d: String(mark) });
        }
      }
    } catch (e) {
      /* A failed beacon must never affect the page. */
    }
  }
  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        ticking = true;
        if (window.requestAnimationFrame) {
          window.requestAnimationFrame(checkDepth);
        } else {
          checkDepth();
        }
      }
    },
    { passive: true }
  );
  checkDepth();

  /* Time on the page, sent when the page is hidden or unloaded.
   * Guarded so the two events together still send only one beacon. */
  var left = false;
  function sendLeave() {
    if (left) return;
    left = true;
    var seconds = Math.round((new Date().getTime() - started) / 1000);
    if (seconds < 0) seconds = 0;
    send({ p: page, ev: "leave", d: String(seconds) });
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") {
      sendLeave();
    } else {
      /* The reader came back, so a later departure counts again. */
      left = false;
    }
  });
  window.addEventListener("pagehide", sendLeave);
  window.addEventListener("beforeunload", sendLeave);
})();

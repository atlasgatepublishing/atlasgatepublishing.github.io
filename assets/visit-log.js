/*
 * Visit log beacons for Atlas Gate Publishing.
 *
 * Sends small beacons to /api/log while a page is read: one when the
 * page loads ("view"), one when a link is followed ("click", with
 * the link target), one at each reading depth mark of 25, 50, 75,
 * and 100 percent ("scroll", with the percent), one when the
 * reader leaves ("leave", with the seconds spent on the page),
 * and one the first time a story recording is played on the page
 * ("play", with the audio file name). A click on the submit button
 * of an email signup block sends one more ("signup", with the
 * service name, "buttondown" or "mailerlite", taken from the
 * block's data-ag-signup attribute).
 *
 * Every beacon carries a persistent anonymous visitor ID in "v".
 * The ID is a random string kept in the reader's own browser, in
 * local storage and in a cookie, so the outlet can tell a first
 * visit from a return visit. It holds no name and nothing else
 * about the reader. The "view" beacon also carries "r" (1 when the
 * ID already existed before this page load, 0 when it was just
 * created) and "t" (the landing tags on the address the reader
 * arrived with: the fbclid value and the utm_source, utm_medium,
 * and utm_campaign values, when present). The "leave" beacon also
 * carries "f" (1 when the reader reached the end of the page during
 * this read, 0 otherwise).
 *
 * The server side function adds the time and the network address the
 * visit came from and keeps a private log for the outlet. This
 * script shows nothing on the page and writes nothing to the
 * console. Beacons use navigator.sendBeacon where available, with a
 * keepalive fetch as fallback, so following a link is never delayed
 * or blocked by a beacon.
 */
(function () {
  var page = window.location.pathname;
  var started = new Date().getTime();

  /* The persistent anonymous visitor ID. Local storage is read
   * first, then the cookie. When neither holds an ID, a new random
   * one is made and stored in both. Every storage access is
   * guarded: when the browser allows neither store, a per page load
   * ID is used and the script carries on. */
  var VID_KEY = "ag_vid";

  function randomId() {
    var hex = "";
    try {
      if (window.crypto && window.crypto.getRandomValues) {
        var bytes = new Uint8Array(10);
        window.crypto.getRandomValues(bytes);
        for (var i = 0; i < bytes.length; i++) {
          var h = bytes[i].toString(16);
          hex += h.length === 1 ? "0" + h : h;
        }
        return hex;
      }
    } catch (e) {
      /* Fall through to the Math.random version below. */
    }
    while (hex.length < 20) {
      hex += Math.floor(Math.random() * 4294967295).toString(16);
    }
    return hex.slice(0, 20);
  }

  function readLocal() {
    try {
      return window.localStorage.getItem(VID_KEY) || "";
    } catch (e) {
      return "";
    }
  }

  function writeLocal(id) {
    try {
      window.localStorage.setItem(VID_KEY, id);
    } catch (e) {
      /* Storage may be unavailable; the cookie may still work. */
    }
  }

  function readCookie() {
    try {
      var parts = document.cookie ? document.cookie.split(";") : [];
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i].replace(/^\s+/, "");
        if (part.indexOf(VID_KEY + "=") === 0) {
          return decodeURIComponent(part.slice(VID_KEY.length + 1));
        }
      }
    } catch (e) {
      /* Cookies may be unavailable. */
    }
    return "";
  }

  function writeCookie(id) {
    try {
      document.cookie =
        VID_KEY +
        "=" +
        encodeURIComponent(id) +
        "; Max-Age=31536000; Path=/; SameSite=Lax";
    } catch (e) {
      /* Cookies may be unavailable. */
    }
  }

  var visitorId = readLocal() || readCookie();
  var visitorIsNew = !visitorId;
  if (visitorIsNew) {
    visitorId = randomId();
  }
  writeLocal(visitorId);
  writeCookie(visitorId);

  /* The landing tags on the address the reader arrived with. Only
   * the fbclid value and the utm_source, utm_medium, and
   * utm_campaign values are taken, joined as name=value pairs. */
  function landingTags() {
    try {
      var params = new URLSearchParams(window.location.search || "");
      var names = ["fbclid", "utm_source", "utm_medium", "utm_campaign"];
      var pairs = [];
      for (var i = 0; i < names.length; i++) {
        var value = params.get(names[i]);
        if (value) pairs.push(names[i] + "=" + value);
      }
      return pairs.join(",");
    } catch (e) {
      return "";
    }
  }

  function send(obj) {
    try {
      obj.v = visitorId;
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
  send({
    p: page,
    ev: "view",
    r: visitorIsNew ? 0 : 1,
    t: landingTags(),
  });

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

  /* Email signup buttons. A signup block carries a
   * data-ag-signup attribute naming the service. When the click
   * lands on a submit button inside such a block, one beacon goes
   * out with the service name, so button clicks can be counted per
   * service and per page against the signups the services report.
   * Clicks anywhere else in the block, including the email field,
   * send nothing. Capture phase, like the link clicks above, and
   * nothing here touches the form itself. */
  document.addEventListener(
    "click",
    function (event) {
      try {
        var node = event.target;
        var button = null;
        var service = "";
        while (node && node !== document) {
          if (!button && node.tagName) {
            var tag = node.tagName.toLowerCase();
            var type = "";
            if (node.getAttribute) {
              type = (node.getAttribute("type") || "").toLowerCase();
            }
            if (
              (tag === "button" && type !== "button") ||
              (tag === "input" && type === "submit")
            ) {
              button = node;
            }
          }
          if (node.getAttribute && node.getAttribute("data-ag-signup")) {
            service = node.getAttribute("data-ag-signup");
            break;
          }
          node = node.parentNode;
        }
        if (button && service) {
          send({ p: page, ev: "signup", d: service });
        }
      } catch (e) {
        /* A failed beacon must never affect the page. */
      }
    },
    true
  );

  /* Story recordings. The play event does not bubble, so it is
   * heard in the capture phase. One beacon per recording per page
   * load, the first time it starts playing, with the file name so
   * plays can be counted per story. */
  document.addEventListener(
    "play",
    function (event) {
      try {
        var el = event.target;
        if (!el || !el.tagName || el.tagName.toLowerCase() !== "audio") {
          return;
        }
        if (el.__agPlaySent) return;
        el.__agPlaySent = true;
        var src = el.currentSrc || el.src || "";
        if (src) {
          send({ p: page, ev: "play", d: src });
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
   * Guarded so the two events together still send only one beacon.
   * The "f" field says whether the reader reached the end of the
   * page during this read. */
  var left = false;
  function sendLeave() {
    if (left) return;
    left = true;
    var seconds = Math.round((new Date().getTime() - started) / 1000);
    if (seconds < 0) seconds = 0;
    send({
      p: page,
      ev: "leave",
      d: String(seconds),
      f: reported[100] ? 1 : 0,
    });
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

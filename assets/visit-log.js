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
 * block's data-ag-signup attribute). On story and records pages,
 * copying text sends one more ("copy", with the start of the
 * copied text), and starting to print the page sends one more
 * ("print"). On pages that carry no personal form, a session
 * replay module at the end of this script also records the shape
 * of the read (scroll samples, pointer positions, taps, pauses)
 * and sends it in batches as "replay" beacons; it never records
 * keystrokes or form content, and it stays off entirely on pages
 * with personal forms such as the tips and ask pages.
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
 * Every beacon also carries "fp", a device fingerprint: a hash,
 * made here in the browser, of what the browser freely reports
 * about the device (a small canvas drawing, the graphics renderer
 * string, the screen size, the timezone, the language, the
 * platform, and the processor count). The visitor ID above is
 * random and is not derived from this fingerprint; the fingerprint
 * is a second, separate signal that lets the outlet recognise the
 * same device even when the stored ID has been cleared. Every
 * beacon also carries the browser's own timezone name in "tz", its
 * language in "lg", its full language list in "lgs", the screen
 * size in "sc", and the network kind the browser reports in "cn",
 * when the browser offers them. No location permission is ever
 * asked for; nothing here requests the reader's position.
 *
 * A link the outlet sends to one person can carry a recipient code
 * (a "?r=" value in the address, or a "#rc=" value after the page
 * name). When a page is opened with such a code, the code is kept
 * in the browser's session storage and sent as "rc" on every beacon
 * for the rest of that browser session, so the outlet can tell the
 * link it sent was opened. The server side keeps the code in the
 * log line's "tag" field.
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

  /* A small string hash (cyrb53), used only for the fingerprint
   * below. Run twice with different seeds and joined, so the
   * fingerprint is long enough that two different devices are
   * unlikely to share one. */
  function hash53(str, seed) {
    var h1 = 0xdeadbeef ^ seed;
    var h2 = 0x41c6ce57 ^ seed;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 =
      Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
      Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 =
      Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
      Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16);
  }

  /* The device fingerprint. Built once per page load from what the
   * browser freely reports: a canvas drawing (fonts and rendering
   * differ by device), the WebGL renderer and vendor strings, the
   * screen and window sizes, the timezone, the language, the
   * platform, the processor count, and the touch point count. The
   * parts are joined and hashed; only the hash ever leaves the
   * browser. Any part the browser will not give is simply left
   * out. */
  function buildFingerprint() {
    var parts = [];
    try {
      var canvas = document.createElement("canvas");
      canvas.width = 280;
      canvas.height = 60;
      var ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.textBaseline = "top";
        ctx.fillStyle = "#f60";
        ctx.fillRect(120, 1, 62, 20);
        ctx.fillStyle = "#069";
        ctx.font = "11pt 'Times New Roman', serif";
        ctx.fillText("Atlas Gate Publishing", 2, 15);
        ctx.fillStyle = "rgba(102, 204, 0, 0.7)";
        ctx.font = "18pt Arial, sans-serif";
        ctx.fillText("Atlas Gate Publishing", 4, 35);
        parts.push(canvas.toDataURL());
      }
    } catch (e) {
      /* Canvas may be blocked; the other parts still serve. */
    }
    try {
      var glCanvas = document.createElement("canvas");
      var gl =
        glCanvas.getContext("webgl") ||
        glCanvas.getContext("experimental-webgl");
      if (gl) {
        var dbg = gl.getExtension("WEBGL_debug_renderer_info");
        if (dbg) {
          parts.push(String(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || ""));
          parts.push(
            String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "")
          );
        } else {
          parts.push(String(gl.getParameter(gl.VENDOR) || ""));
          parts.push(String(gl.getParameter(gl.RENDERER) || ""));
        }
        parts.push(String(gl.getParameter(gl.VERSION) || ""));
      }
    } catch (e) {
      /* WebGL may be unavailable; the other parts still serve. */
    }
    try {
      if (window.screen) {
        parts.push(
          [
            window.screen.width,
            window.screen.height,
            window.screen.availWidth,
            window.screen.availHeight,
            window.screen.colorDepth,
            window.devicePixelRatio || 1,
          ].join("x")
        );
      }
    } catch (e) {
      /* Screen details may be unavailable. */
    }
    try {
      parts.push(String(new Date().getTimezoneOffset()));
      if (window.Intl && Intl.DateTimeFormat) {
        parts.push(
          String(Intl.DateTimeFormat().resolvedOptions().timeZone || "")
        );
      }
    } catch (e) {
      /* Timezone details may be unavailable. */
    }
    try {
      parts.push(String(navigator.language || ""));
      parts.push(String((navigator.languages || []).join(",")));
      parts.push(String(navigator.platform || ""));
      parts.push(String(navigator.hardwareConcurrency || ""));
      parts.push(String(navigator.maxTouchPoints || 0));
      if (typeof navigator.deviceMemory === "number") {
        parts.push(String(navigator.deviceMemory));
      }
    } catch (e) {
      /* Navigator details may be unavailable. */
    }
    return hash53(parts.join("|"), 7) + hash53(parts.join("|"), 131);
  }

  var fingerprint = "";
  try {
    fingerprint = buildFingerprint();
  } catch (e) {
    fingerprint = "";
  }

  /* What the browser freely reports about itself, sent on every
   * beacon: its timezone name, its language and language list, the
   * screen size, and the network kind (such as "4g") where the
   * browser offers one. No position is ever requested. */
  var browserFacts = { tz: "", lg: "", lgs: "", sc: "", cn: "" };
  try {
    if (window.Intl && Intl.DateTimeFormat) {
      browserFacts.tz = String(
        Intl.DateTimeFormat().resolvedOptions().timeZone || ""
      );
    }
  } catch (e) {
    /* Left empty. */
  }
  try {
    browserFacts.lg = String(navigator.language || "");
    browserFacts.lgs = String((navigator.languages || []).join(","));
  } catch (e) {
    /* Left empty. */
  }
  try {
    if (window.screen) {
      browserFacts.sc = window.screen.width + "x" + window.screen.height;
    }
  } catch (e) {
    /* Left empty. */
  }
  try {
    if (navigator.connection && navigator.connection.effectiveType) {
      browserFacts.cn = String(navigator.connection.effectiveType);
    }
  } catch (e) {
    /* Left empty. */
  }

  /* The recipient code. A link the outlet sends to one person can
   * carry the code as "?r=" in the address or "#rc=" after the
   * page name. When one is found it is kept in session storage, so
   * every page opened in the same browser session carries it, and
   * it is sent as "rc" on every beacon. Only letters, numbers,
   * dashes, and underscores are kept, up to 60 characters. */
  var RC_KEY = "ag_rc";

  function cleanCode(raw) {
    return String(raw || "")
      .replace(/[^A-Za-z0-9_-]/g, "")
      .slice(0, 60);
  }

  function readRecipientCode() {
    try {
      var params = new URLSearchParams(window.location.search || "");
      var code = cleanCode(params.get("r") || "");
      if (!code && window.location.hash) {
        var match = /[#&]rc=([^&]+)/.exec(window.location.hash);
        if (match) {
          try {
            code = cleanCode(decodeURIComponent(match[1]));
          } catch (e) {
            code = cleanCode(match[1]);
          }
        }
      }
      if (code) {
        try {
          window.sessionStorage.setItem(RC_KEY, code);
        } catch (e) {
          /* Session storage may be unavailable; this page still
           * carries the code. */
        }
        return code;
      }
      try {
        return cleanCode(window.sessionStorage.getItem(RC_KEY) || "");
      } catch (e) {
        return "";
      }
    } catch (e) {
      return "";
    }
  }

  var recipientCode = readRecipientCode();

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
      if (fingerprint) obj.fp = fingerprint;
      if (recipientCode) obj.rc = recipientCode;
      if (browserFacts.tz) obj.tz = browserFacts.tz;
      if (browserFacts.lg) obj.lg = browserFacts.lg;
      if (browserFacts.lgs) obj.lgs = browserFacts.lgs;
      if (browserFacts.sc) obj.sc = browserFacts.sc;
      if (browserFacts.cn) obj.cn = browserFacts.cn;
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

  /* Copies, on story and records pages only. When the reader
   * copies, one beacon goes out with the first 120 characters of
   * what was copied, so the outlet can see which passages travel.
   * The copy itself is never touched or blocked. */
  function isStoryOrRecordsPage() {
    return (
      page.indexOf("/records/") === 0 ||
      /^\/(story-[^/]*|records|records-tracker|norma-lipskis-story)\.html$/.test(
        page
      )
    );
  }
  document.addEventListener("copy", function () {
    try {
      if (!isStoryOrRecordsPage()) return;
      var text = "";
      if (window.getSelection) {
        var selection = window.getSelection();
        if (selection) text = selection.toString() || "";
      }
      send({ p: page, ev: "copy", d: text.slice(0, 120) });
    } catch (e) {
      /* A failed beacon must never affect the page. */
    }
  });

  /* Printing. When the reader starts to print the page, one
   * beacon goes out. Nothing here changes the print itself. */
  window.addEventListener("beforeprint", function () {
    try {
      send({ p: page, ev: "print" });
    } catch (e) {
      /* A failed beacon must never affect the page. */
    }
  });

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

  /* Session replay. On pages that carry no personal form, this
   * records the shape of the read itself: samples of the scroll
   * position, pointer movements (throttled), taps and clicks with
   * their position on the page, and pauses (the gaps between
   * samples), batched every few seconds and sent as "replay"
   * beacons. Each batch carries a per page load session ID in "s",
   * a batch number in "n", the document height in "h" and the
   * viewport width in "w", and the samples in "e": each sample is
   * [milliseconds since page load, kind, ...] where kind "s" is a
   * scroll sample (with the depth percent), "m" a pointer position,
   * "c" a tap or click, and "v" a visibility change (1 shown,
   * 0 hidden). Positions are in thousandths of the page width and
   * of the full document height.
   *
   * Hard limits, by design: no keystrokes are ever recorded; no
   * form content of any kind is recorded; a pointer event that
   * lands on a form field is never recorded; and recording is off
   * entirely on any page that carries a personal form: the tips
   * page, the contact page, and the ask page by address, and any
   * other page where a field that takes personal text (a text,
   * email, telephone, file, date, or similar input, a select, or
   * a textarea) appears outside the email signup blocks. The
   * signup blocks are recognised by their data-ag-signup
   * attribute, by a signup form action (buttondown or mailerlite),
   * or by a "signup" class, and fields inside them never disable
   * recording and are never themselves recorded. */
  (function initReplay() {
    try {
      var HARD_OFF = {
        "/tips.html": 1,
        "/contact.html": 1,
        "/ask.html": 1,
      };
      if (HARD_OFF[page]) return;

      function insideSignup(el) {
        var node = el;
        while (node && node !== document) {
          if (node.getAttribute) {
            if (node.getAttribute("data-ag-signup")) return true;
            if (node.tagName && node.tagName.toLowerCase() === "form") {
              var action = node.getAttribute("action") || "";
              var cls = node.getAttribute("class") || "";
              if (
                /buttondown|mailerlite/i.test(action) ||
                /signup/.test(cls)
              ) {
                return true;
              }
            }
          }
          node = node.parentNode;
        }
        return false;
      }

      var personalFieldTypes = {
        text: 1, email: 1, tel: 1, password: 1, search: 1,
        number: 1, date: 1, file: 1, url: 1,
      };
      var fields = document.querySelectorAll("input, textarea, select");
      for (var i = 0; i < fields.length; i++) {
        var field = fields[i];
        var ftag = field.tagName.toLowerCase();
        var ftype = (field.getAttribute("type") || "text").toLowerCase();
        var personal =
          ftag === "textarea" ||
          ftag === "select" ||
          (ftag === "input" && personalFieldTypes[ftype]);
        if (personal && !insideSignup(field)) {
          /* A personal form lives on this page: no recording. */
          return;
        }
      }

      var sid = randomId();
      var seq = 0;
      var batches = 0;
      var MAX_BATCHES = 90;
      var buffer = [];

      function nowMs() {
        return new Date().getTime() - started;
      }
      function docHeight() {
        var doc = document.documentElement;
        return Math.max(
          doc ? doc.scrollHeight || 0 : 0,
          document.body ? document.body.scrollHeight || 0 : 0,
          1
        );
      }
      function depthPct() {
        var doc = document.documentElement;
        var viewHeight = window.innerHeight || (doc && doc.clientHeight) || 0;
        var full = docHeight();
        if (full <= viewHeight || viewHeight === 0) return 100;
        var scrolled =
          (window.pageYOffset || (doc && doc.scrollTop) || 0) + viewHeight;
        var pct = Math.floor((scrolled / full) * 100);
        return pct > 100 ? 100 : pct;
      }
      function posX(clientX) {
        var w = window.innerWidth || 1;
        var v = Math.round((clientX / w) * 1000);
        return v < 0 ? 0 : v > 1000 ? 1000 : v;
      }
      function posY(clientY) {
        var doc = document.documentElement;
        var top = window.pageYOffset || (doc && doc.scrollTop) || 0;
        var v = Math.round(((clientY + top) / docHeight()) * 1000);
        return v < 0 ? 0 : v > 1000 ? 1000 : v;
      }
      function isFieldTarget(event) {
        var node = event.target;
        while (node && node !== document) {
          if (node.tagName) {
            var t = node.tagName.toLowerCase();
            if (t === "input" || t === "textarea" || t === "select") {
              return true;
            }
            if (node.isContentEditable) return true;
          }
          node = node.parentNode;
        }
        return false;
      }

      function flush() {
        if (!buffer.length || batches >= MAX_BATCHES) {
          buffer = [];
          return;
        }
        var batch = {
          s: sid,
          n: seq,
          h: docHeight(),
          w: window.innerWidth || 0,
          e: buffer,
        };
        buffer = [];
        seq += 1;
        batches += 1;
        send({ p: page, ev: "replay", d: JSON.stringify(batch) });
      }
      function push(sample) {
        buffer.push(sample);
        if (buffer.length >= 60) flush();
      }

      /* Scroll samples: kept when the depth moved at least two
       * points or half a second passed since the last sample. */
      var lastScrollAt = 0;
      var lastPct = -1;
      var scrollTicking = false;
      function sampleScroll() {
        scrollTicking = false;
        var pct = depthPct();
        var t = nowMs();
        if (
          pct !== lastPct &&
          (Math.abs(pct - lastPct) >= 2 || t - lastScrollAt >= 500)
        ) {
          lastPct = pct;
          lastScrollAt = t;
          push([t, "s", pct]);
        }
      }
      window.addEventListener(
        "scroll",
        function () {
          if (!scrollTicking) {
            scrollTicking = true;
            if (window.requestAnimationFrame) {
              window.requestAnimationFrame(sampleScroll);
            } else {
              sampleScroll();
            }
          }
        },
        { passive: true }
      );
      push([nowMs(), "s", depthPct()]);
      lastPct = depthPct();
      lastScrollAt = nowMs();

      /* Pointer movement, coalesced: the latest position is kept
       * and sampled on a timer, never more than five a second. */
      var lastMove = null;
      document.addEventListener(
        "pointermove",
        function (event) {
          try {
            if (isFieldTarget(event)) return;
            lastMove = [posX(event.clientX), posY(event.clientY)];
          } catch (e) {
            /* Recording must never affect the page. */
          }
        },
        { passive: true }
      );
      window.setInterval(function () {
        if (lastMove) {
          push([nowMs(), "m", lastMove[0], lastMove[1]]);
          lastMove = null;
        }
      }, 200);

      /* Taps and clicks, with their position on the page. */
      document.addEventListener(
        "pointerdown",
        function (event) {
          try {
            if (isFieldTarget(event)) return;
            push([nowMs(), "c", posX(event.clientX), posY(event.clientY)]);
          } catch (e) {
            /* Recording must never affect the page. */
          }
        },
        { passive: true, capture: true }
      );

      /* Visibility: a hidden tab is a pause in the read. */
      document.addEventListener("visibilitychange", function () {
        try {
          push([nowMs(), "v", document.visibilityState === "hidden" ? 0 : 1]);
          if (document.visibilityState === "hidden") flush();
        } catch (e) {
          /* Recording must never affect the page. */
        }
      });
      window.addEventListener("pagehide", flush);

      /* The regular batch rhythm. */
      window.setInterval(flush, 4000);
    } catch (e) {
      /* Replay is an addition; its failure changes nothing. */
    }
  })();
})();

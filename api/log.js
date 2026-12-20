/*
 * Visit log: Vercel serverless function.
 *
 * Receives small beacons from assets/visit-log.js while a page on
 * atlasgatepublishing.com is read. Each beacon carries the page path
 * in a field named "p", an event type in "ev", and an event detail
 * in "d". Event types: "view" (the page load, detail empty),
 * "click" (a link was followed, detail is the link target, prefixed
 * here with its kind: "record" for a record file, "page" for another
 * page on this site, "outside" for any other site), "scroll" (the
 * reader passed a depth mark, detail is the percent), "leave"
 * (the reader left, detail is the seconds spent on the page), and
 * "build" (an anonymous use count from the request builder on the
 * Law page; detail is one of a fixed list of kinds: "foia-build",
 * "pac-build", "oma-build", "download", "denial-read"; anything else is dropped
 * silently, and no letter text or tool input is ever carried), and
 * "signup" (a click on the submit button of an email signup block;
 * detail is one of a fixed list of service names: "buttondown",
 * "mailerlite"; anything else is dropped silently, and no email
 * address or form input is ever carried).
 *
 * Beacons also carry the reader's persistent anonymous visitor ID
 * in "v" (a random string the client script keeps in the reader's
 * own browser; it holds no name). The "view" beacon carries "r" (1
 * when the ID already existed before the page load, 0 when it was
 * just created) and "t" (the landing tags on the address the reader
 * arrived with: the fbclid value and the utm_source, utm_medium,
 * and utm_campaign values, when present). The "leave" beacon
 * carries "f" (1 when the reader reached the end of the page during
 * that read, 0 otherwise).
 *
 * Every beacon also carries "fp" (a device fingerprint hash the
 * client script builds from what the browser freely reports about
 * the device; the random visitor ID is not derived from it), "tz"
 * (the browser's timezone name), "lg" (the browser's language),
 * "lgs" (the browser's full language list), "sc" (the screen size,
 * as "widthxheight"), and "cn" (the network kind the browser
 * reports, such as "4g"), each kept on the log line under the same
 * name when present. No position is ever requested or carried.
 *
 * A beacon can also carry "rc", a recipient code from a link the
 * outlet sent to one person ("?r=" or "#rc=" in the address, kept
 * by the client for the browser session). When a line carries a
 * recipient code, the line's "tag" field holds "rc=<code>"; on
 * view lines the landing tags are appended after it. Event types
 * also include "replay" (a batched session replay: scroll
 * samples, pointer positions, taps and pauses as one compact JSON
 * string; never keystrokes or form content, and never sent from
 * pages that carry a personal form) and "copy" (text copied from a story or records page;
 * detail is the first 120 characters of the copied text) and
 * "print" (the reader started to print; detail empty). A "click"
 * detail is classed "record" when its target is a record file:
 * a path under "/records/" or "/assets/records/", or any ".pdf".
 *
 * This function adds the visitor's network address (IP address,
 * taken from the x-forwarded-for header), the user agent, the
 * referring page, and a timestamp, then appends one JSON line to a
 * daily file named YYYY-MM-DD.jsonl (UTC date). Each line keeps the
 * original fields (ts, ip, page, ua, ref, ev, d) and gains:
 * "vid" (the sanitized visitor ID, empty when the beacon carried
 * none), "ret" and "tag" (the "r" and "t" values, on view lines
 * only), and "fin" (the "f" value, on leave lines only). A line
 * gains "bot": 1 when the user agent carries a common crawler
 * marker. A line gains "int": 1 when the visitor ID appears in the
 * INTERNAL_VIDS environment variable or the network address
 * appears in INTERNAL_IPS (both comma separated lists, read per
 * request; unset means nothing is internal). On view lines only,
 * the function also tries one lookup of the network address at
 * ipapi.co and, when the lookup answers in time, adds "org" (the
 * network owner) and "geo" (the city and region). Lookup results
 * are cached per address for the life of the function instance,
 * and any lookup failure simply leaves the fields off the line.
 *
 * Where the data goes: a PRIVATE GitHub repository named
 * "atlasgate-visit-log", owned by "atlasgatepublishing". The
 * repository can be changed with the LOG_GH_REPO environment
 * variable (format "owner/repo"). Each line is written as its
 * own new file, a shard, under parts/YYYY-MM-DD/ in the
 * repository, named from the line's timestamp plus a random
 * UUID, created through the GitHub Contents API. No existing
 * file is ever read, updated, or rewritten by this function:
 * the earlier design appended by reading the whole day file
 * and writing it back, and concurrent writes raced and erased
 * each other (on December 19, 2026 the day file shrank from
 * 892 events to 283). A shard create cannot collide with or
 * erase another write. The day's log is the union of the day's
 * shards plus any legacy day file at the repository root from
 * before the shard design; the local mirror assembles that
 * union into the day file the watches read.
 *
 * Every line is written to two sinks in two separate private
 * repositories: a shard under parts/YYYY-MM-DD/ in the primary
 * repository, and a shard under the same name in the backup
 * repository "atlasgatepublishing/atlasgate-visit-log-backup",
 * so one bad write, one unreadable file, or the loss of a
 * whole repository can never blind the watches that read the
 * log. The LOG_GH_REPO_BACKUP environment variable
 * ("owner/repo") overrides which repository is the backup
 * sink. Each sink is tried on its own: one sink failing never
 * blocks the other, and no sink failure changes the response.
 *
 * The GitHub token comes from the LOG_GH_TOKEN environment variable,
 * set in the Vercel project settings. It must be a fine grained
 * personal access token with Contents read and write permission on
 * the two private visit log repositories only (the primary and its
 * backup), and nothing else. Without the token the function answers
 * 503 and logs nothing.
 *
 * Only hits whose Origin or Referer host is atlasgatepublishing.com
 * or www.atlasgatepublishing.com are accepted. All other hits are
 * dropped silently. Accepted and dropped hits both end with a 204
 * response, and no error in the logging step is allowed to change
 * that response.
 *
 * This file is deliberately CommonJS, like api/ask.js. The project
 * has no package.json setting "type": "module", so Vercel treats .js
 * files as CommonJS. Plain require and module.exports load cleanly on
 * every Vercel Node version. Dependency free: Node runtime with
 * global fetch.
 */

const API_BASE = "https://api.github.com/repos/";
const DEFAULT_REPO = "atlasgatepublishing/atlasgate-visit-log";
const DEFAULT_BACKUP_REPO = "atlasgatepublishing/atlasgate-visit-log-backup";
const ALLOWED_HOSTS = new Set([
  "atlasgatepublishing.com",
  "www.atlasgatepublishing.com",
]);
const MAX_PAGE = 300;
const MAX_DETAIL = 500;
const MAX_VID = 64;
const MAX_TAG = 200;
const MAX_FP = 64;
const MAX_RC = 60;
const MAX_TZ = 64;
const MAX_LG = 16;
const MAX_LGS = 120;
const MAX_SC = 24;
const MAX_CN = 12;
const MAX_COPY = 120;
const MAX_REPLAY = 6000;
const EVENT_TYPES = new Set(["view", "click", "scroll", "leave", "build", "play", "signup", "copy", "print", "replay"]);
const BUILD_KINDS = new Set(["foia-build", "pac-build", "oma-build", "download", "denial-read"]);
const SIGNUP_KINDS = new Set(["buttondown", "mailerlite"]);
const BOT_MARKERS = /bot|spider|crawler|curl|headless|python/i;
const ORG_LOOKUP_BASE = "https://ipapi.co/";
const ORG_LOOKUP_TIMEOUT_MS = 800;
const orgCache = new Map();

function hostOf(value) {
  if (!value || typeof value !== "string") return "";
  try {
    return new URL(value).hostname.toLowerCase();
  } catch (e) {
    return "";
  }
}

function readRawBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 10000) {
        req.destroy();
      }
    });
    req.on("end", () => resolve(data));
    req.on("error", () => resolve(""));
  });
}

async function payloadFromRequest(req) {
  const out = {
    p: "", ev: "", d: "", v: "", r: "", t: "", f: "",
    fp: "", rc: "", tz: "", lg: "", lgs: "", sc: "", cn: "",
  };
  const take = (src) => {
    if (!src) return;
    if (typeof src.p === "string" && !out.p) out.p = src.p;
    if (typeof src.ev === "string" && !out.ev) out.ev = src.ev;
    if ((typeof src.d === "string" || typeof src.d === "number") && out.d === "") {
      out.d = String(src.d);
    }
    if (typeof src.v === "string" && !out.v) out.v = src.v;
    if ((typeof src.r === "string" || typeof src.r === "number") && out.r === "") {
      out.r = String(src.r);
    }
    if (typeof src.t === "string" && !out.t) out.t = src.t;
    if ((typeof src.f === "string" || typeof src.f === "number") && out.f === "") {
      out.f = String(src.f);
    }
    if (typeof src.fp === "string" && !out.fp) out.fp = src.fp;
    if (typeof src.rc === "string" && !out.rc) out.rc = src.rc;
    if (typeof src.tz === "string" && !out.tz) out.tz = src.tz;
    if (typeof src.lg === "string" && !out.lg) out.lg = src.lg;
    if (typeof src.lgs === "string" && !out.lgs) out.lgs = src.lgs;
    if (typeof src.sc === "string" && !out.sc) out.sc = src.sc;
    if (typeof src.cn === "string" && !out.cn) out.cn = src.cn;
  };
  const takeParams = (params) => {
    take({
      p: params.get("p"),
      ev: params.get("ev"),
      d: params.get("d"),
      v: params.get("v"),
      r: params.get("r"),
      t: params.get("t"),
      f: params.get("f"),
      fp: params.get("fp"),
      rc: params.get("rc"),
      tz: params.get("tz"),
      lg: params.get("lg"),
      lgs: params.get("lgs"),
      sc: params.get("sc"),
      cn: params.get("cn"),
    });
  };
  take(req.query);
  let body = req.body;
  if (body === undefined || body === null) {
    body = await readRawBody(req);
  }
  if (typeof body === "string" && body) {
    try {
      take(JSON.parse(body));
    } catch (e) {
      try {
        takeParams(new URLSearchParams(body));
      } catch (e2) {
        /* fall through */
      }
    }
  } else if (body && typeof body === "object") {
    take(body);
  }
  const url = req.url || "";
  const q = url.indexOf("?");
  if (q >= 0) {
    takeParams(new URLSearchParams(url.slice(q + 1)));
  }
  return out;
}

function clickKind(href) {
  let parsed;
  try {
    parsed = new URL(href);
  } catch (e) {
    return "page";
  }
  const path = parsed.pathname.toLowerCase();
  if (
    path.indexOf("/records/") >= 0 ||
    path.indexOf("/assets/records/") >= 0 ||
    path.endsWith(".pdf")
  ) {
    return "record";
  }
  if (!ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
    return "outside";
  }
  return "page";
}

function detailFor(ev, raw) {
  const text = String(raw || "").slice(0, MAX_DETAIL);
  if (ev === "scroll") {
    const n = parseInt(text, 10);
    return isNaN(n) ? 0 : Math.max(0, Math.min(100, n));
  }
  if (ev === "leave") {
    const n = parseInt(text, 10);
    return isNaN(n) ? 0 : Math.max(0, Math.min(86400, n));
  }
  if (ev === "click") {
    return text ? clickKind(text) + " " + text : "";
  }
  if (ev === "build") {
    return BUILD_KINDS.has(text) ? text : "";
  }
  if (ev === "signup") {
    return SIGNUP_KINDS.has(text) ? text : "";
  }
  if (ev === "play") {
    return text
      .split("/")
      .pop()
      .replace(/[^A-Za-z0-9._-]/g, "")
      .slice(0, 120);
  }
  if (ev === "replay") {
    // A replay batch is a compact JSON string built by the client
    // script: {s: session id, n: batch number, h: document height,
    // w: viewport width, e: [[ms, kind, ...], ...]} with kinds "s"
    // (scroll sample), "m" (pointer position), "c" (tap or click)
    // and "v" (visibility). It never carries keystrokes or form
    // content. Anything that is not a JSON object string is dropped
    // to empty, and the batch is capped at MAX_REPLAY characters.
    const cleaned = String(raw || "").replace(/[\u0000-\u001f\u007f]/g, " ");
    return cleaned.trim().indexOf("{") === 0 ? cleaned.slice(0, MAX_REPLAY) : "";
  }
  if (ev === "copy") {
    return String(raw || "")
      .replace(/[\u0000-\u001f\u007f]/g, " ")
      .slice(0, MAX_COPY);
  }
  return "";
}

function sanitizeVid(raw) {
  return String(raw || "")
    .replace(/[^A-Za-z0-9-]/g, "")
    .slice(0, MAX_VID);
}

function sanitizeTag(raw) {
  return String(raw || "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .slice(0, MAX_TAG);
}

function sanitizeCode(raw, max) {
  return String(raw || "")
    .replace(/[^A-Za-z0-9_-]/g, "")
    .slice(0, max);
}

function sanitizeShort(raw, max) {
  return String(raw || "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);
}

function sanitizeScreen(raw) {
  return String(raw || "")
    .replace(/[^0-9x]/g, "")
    .slice(0, MAX_SC);
}

function sanitizeConn(raw) {
  return String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, MAX_CN);
}

function coerce01(raw) {
  return raw === 1 || raw === "1" || raw === true ? 1 : 0;
}

function isBot(userAgent) {
  return BOT_MARKERS.test(String(userAgent || ""));
}

function envList(name) {
  const raw = process.env[name] || "";
  return new Set(
    raw
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part)
  );
}

async function lookupOrg(ip) {
  if (orgCache.has(ip)) return orgCache.get(ip);
  let result = null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ORG_LOOKUP_TIMEOUT_MS);
  try {
    const res = await fetch(ORG_LOOKUP_BASE + encodeURIComponent(ip) + "/json/", {
      signal: controller.signal,
      headers: { "User-Agent": "atlasgate-visit-log" },
    });
    if (res.status === 200) {
      const data = await res.json();
      const org = data.org || data.asn_org || "";
      const parts = [];
      if (data.city) parts.push(String(data.city));
      if (data.region) parts.push(String(data.region));
      result = { org: String(org), geo: parts.join(", ") };
    }
  } catch (e) {
    result = null;
  } finally {
    clearTimeout(timer);
  }
  orgCache.set(ip, result);
  return result;
}

const { randomUUID } = require("node:crypto");

function shardPathFor(isoTs) {
  const date = isoTs.slice(0, 10);
  const compact = isoTs.replace(/[-:.]/g, "");
  return "parts/" + date + "/" + compact + "-" + randomUUID() + ".jsonl";
}

function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function writeShard(token, repo, shardPath, isoTs, line) {
  const headers = {
    Authorization: "Bearer " + token,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
    "User-Agent": "atlasgate-visit-log",
  };
  const content = Buffer.from(line + "\n", "utf8").toString("base64");
  let path = shardPath;
  let lastStatus = 0;
  for (let attempt = 0; attempt < 9; attempt++) {
    if (attempt > 0) {
      // Decorrelated backoff: GitHub serializes contents writes
      // per branch and answers contenders with a 409 naming the
      // moved head, so simultaneous writers must spread their
      // retries over seconds, not milliseconds, to drain.
      const backoff = Math.min(500 * Math.pow(2, attempt), 5000);
      await sleepMs(Math.floor(backoff * (0.5 + Math.random())));
    }
    let putRes;
    try {
      putRes = await fetch(API_BASE + repo + "/contents/" + path, {
        method: "PUT",
        headers: headers,
        body: JSON.stringify({
          message: "visit log shard " + path,
          content: content,
        }),
      });
    } catch (e) {
      lastStatus = -1;
      continue;
    }
    if (putRes.status === 200 || putRes.status === 201) return;
    lastStatus = putRes.status;
    if (putRes.status === 422) {
      // "Already exists." On a retry, the earlier attempt of this
      // same write is what landed, so the line is in. On a first
      // attempt it is a name collision, so take a fresh name.
      if (attempt > 0) return;
      path = shardPathFor(isoTs);
      continue;
    }
    if (
      putRes.status === 409 ||
      putRes.status === 403 ||
      putRes.status === 429 ||
      putRes.status >= 500
    ) {
      // Concurrent creates on one branch contend over the branch
      // ref, and GitHub also applies transient write limits; both
      // clear in well under a second, so back off and try again.
      continue;
    }
    throw new Error("GitHub write failed with status " + putRes.status);
  }
  throw new Error("GitHub write did not land, last status " + lastStatus);
}

async function appendToSinks(token, isoTs, line) {
  const repo = process.env.LOG_GH_REPO || DEFAULT_REPO;
  const backupEnv = process.env.LOG_GH_REPO_BACKUP;
  const backupRepo =
    backupEnv && backupEnv.indexOf("/") > 0 ? backupEnv : DEFAULT_BACKUP_REPO;
  const shardPath = shardPathFor(isoTs);
  await Promise.allSettled([
    writeShard(token, repo, shardPath, isoTs, line),
    writeShard(token, backupRepo, shardPath, isoTs, line),
  ]);
}

async function handler(req, res) {
  const token = process.env.LOG_GH_TOKEN;
  if (!token) {
    return res.status(503).json({ error: "Visit logging is not configured." });
  }

  try {
    const originHost = hostOf(req.headers.origin);
    const refererHost = hostOf(req.headers.referer || req.headers.referrer);
    if (!ALLOWED_HOSTS.has(originHost) && !ALLOWED_HOSTS.has(refererHost)) {
      return res.status(204).end();
    }

    const payload = await payloadFromRequest(req);
    const page = payload.p.slice(0, MAX_PAGE) || "/";
    const ev = EVENT_TYPES.has(payload.ev) ? payload.ev : "view";
    // Builder counts with an unlisted kind are dropped silently.
    if (ev === "build" && !BUILD_KINDS.has(String(payload.d || "").slice(0, MAX_DETAIL))) {
      return res.status(204).end();
    }
    // Signup counts with an unlisted service are dropped silently.
    if (ev === "signup" && !SIGNUP_KINDS.has(String(payload.d || "").slice(0, MAX_DETAIL))) {
      return res.status(204).end();
    }
    const forwarded = req.headers["x-forwarded-for"] || "";
    const ip = String(forwarded).split(",")[0].trim();
    const userAgent = req.headers["user-agent"] || "";
    const now = new Date();
    const entry = {
      ts: now.toISOString(),
      ip: ip,
      page: page,
      ua: userAgent,
      ref: req.headers.referer || req.headers.referrer || "",
      ev: ev,
      d: detailFor(ev, payload.d),
      vid: sanitizeVid(payload.v),
    };
    const fp = sanitizeCode(payload.fp, MAX_FP);
    if (fp) {
      entry.fp = fp;
    }
    const tz = sanitizeShort(payload.tz, MAX_TZ);
    if (tz) {
      entry.tz = tz;
    }
    const lg = sanitizeShort(payload.lg, MAX_LG);
    if (lg) {
      entry.lg = lg;
    }
    const lgs = sanitizeShort(payload.lgs, MAX_LGS);
    if (lgs) {
      entry.lgs = lgs;
    }
    const sc = sanitizeScreen(payload.sc);
    if (sc) {
      entry.sc = sc;
    }
    const cn = sanitizeConn(payload.cn);
    if (cn) {
      entry.cn = cn;
    }
    const rc = sanitizeCode(payload.rc, MAX_RC);
    const rcTag = rc ? "rc=" + rc : "";
    if (ev === "view") {
      entry.ret = coerce01(payload.r);
      const landing = sanitizeTag(payload.t);
      entry.tag = rcTag
        ? (landing ? rcTag + "," + landing : rcTag).slice(0, MAX_TAG)
        : landing;
    } else if (rcTag) {
      entry.tag = rcTag;
    }
    if (ev === "leave") {
      entry.fin = coerce01(payload.f);
    }
    const bot = isBot(userAgent);
    if (bot) {
      entry.bot = 1;
    }
    if (
      (entry.vid && envList("INTERNAL_VIDS").has(entry.vid)) ||
      (ip && envList("INTERNAL_IPS").has(ip))
    ) {
      entry.int = 1;
    }
    if (ev === "view" && ip && !bot) {
      const looked = await lookupOrg(ip);
      if (looked) {
        if (looked.org) entry.org = looked.org;
        if (looked.geo) entry.geo = looked.geo;
      }
    }
    await appendToSinks(token, entry.ts, JSON.stringify(entry));
  } catch (e) {
    /* Logging must never break the response. */
  }

  return res.status(204).end();
}

module.exports = handler;
module.exports.default = handler;

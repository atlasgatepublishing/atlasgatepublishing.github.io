/*
 * Record link wrapper: Vercel serverless function.
 *
 * Record file links on atlasgatepublishing.com point here first,
 * as /api/go?u=<the record file's full address>. This function
 * writes one line to the visit log naming the file being opened,
 * then answers with a 302 redirect to the file itself. A wrapped
 * link therefore logs every open, including opens that happen far
 * from the site: a link copied out of the Records Library and
 * shared by email, text, or another page still passes through here
 * when it is used, while a record file opened by its bare address
 * never touches any page on this site and cannot report itself.
 *
 * The log line matches the lines api/log.js writes: ts, ip, page,
 * ua, ref, ev, d, vid, and org and geo when the network lookup
 * answers in time. The event type is "click" and the detail is
 * "record " followed by the file's full address, exactly as a
 * click on that file is logged by api/log.js. The line also
 * carries "via": "go", so wrapper opens can be told apart from
 * clicks the page script reported. The visitor ID is read from
 * the ag_vid cookie the page script sets (Path=/, SameSite=Lax,
 * so it rides along on a top level navigation to this address);
 * a reader who has never loaded a page on the site simply logs
 * with an empty vid. When the browser carries an ag_fp cookie
 * (the device fingerprint cookie), its value is logged as "fp".
 *
 * Every line is written to two sinks in two separate private
 * repositories, the same two api/log.js uses: a shard file under
 * parts/YYYY-MM-DD/ in the private atlasgate-visit-log
 * repository, and a shard under the same name in the backup
 * repository atlasgate-visit-log-backup. Each line is its own
 * new file, created once and never updated, so concurrent
 * writes cannot race or erase each other (the earlier
 * read-modify-write of one day file did exactly that on
 * December 19, 2026). One bad write, one unreadable file, or
 * the loss of a whole repository can never blind the watches.
 * The LOG_GH_REPO_BACKUP environment variable ("owner/repo")
 * overrides which repository is the backup sink. Each sink is
 * tried on its own: one sink failing never blocks the other,
 * and no logging failure ever blocks or changes the redirect.
 *
 * Only file addresses on atlasgatepublishing.com,
 * www.atlasgatepublishing.com, or atlasgatepublishing.github.io
 * are accepted. Anything else, and any address under
 * /records/mcward/ other than the released discipline case set
 * under /records/mcward/ardc-discipline-case/ (a set the outlet
 * has taken down), is answered 404 after the attempt is logged,
 * so a taken down file stays down through the wrapper as well.
 *
 * The GitHub token comes from the LOG_GH_TOKEN environment
 * variable, as in api/log.js. Without it, nothing is logged and
 * the redirect still happens, unless the address is one that must
 * stay down, which is answered 404 either way.
 *
 * This file is deliberately CommonJS, like api/log.js.
 * Dependency free: Node runtime with global fetch.
 */

const API_BASE = "https://api.github.com/repos/";
const DEFAULT_REPO = "atlasgatepublishing/atlasgate-visit-log";
const DEFAULT_BACKUP_REPO = "atlasgatepublishing/atlasgate-visit-log-backup";
const ALLOWED_HOSTS = new Set([
  "atlasgatepublishing.com",
  "www.atlasgatepublishing.com",
  "atlasgatepublishing.github.io",
]);
const DOWN_PREFIXES = ["/records/mcward/"];
const UP_PREFIXES = ["/records/mcward/ardc-discipline-case/"];
const MAX_TARGET = 2000;
const MAX_VID = 64;
const BOT_MARKERS = /bot|spider|crawler|curl|headless|python/i;
const ORG_LOOKUP_BASE = "https://ipapi.co/";
const ORG_LOOKUP_TIMEOUT_MS = 800;
const orgCache = new Map();

function sanitizeVid(raw) {
  return String(raw || "")
    .replace(/[^A-Za-z0-9-]/g, "")
    .slice(0, MAX_VID);
}

function sanitizeFp(raw) {
  return String(raw || "")
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, MAX_VID);
}

function cookieValue(req, name) {
  const header = req.headers.cookie || "";
  const parts = header.split(";");
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i].trim();
    if (part.indexOf(name + "=") === 0) {
      try {
        return decodeURIComponent(part.slice(name.length + 1));
      } catch (e) {
        return part.slice(name.length + 1);
      }
    }
  }
  return "";
}

function targetFromRequest(req) {
  try {
    const url = new URL(req.url, "https://www.atlasgatepublishing.com");
    const raw = url.searchParams.get("u") || "";
    if (!raw || raw.length > MAX_TARGET) return null;
    const target = new URL(raw);
    if (target.protocol !== "https:" && target.protocol !== "http:") return null;
    if (!ALLOWED_HOSTS.has(target.hostname.toLowerCase())) return null;
    return target;
  } catch (e) {
    return null;
  }
}

function isDown(target) {
  const path = target.pathname;
  for (let i = 0; i < UP_PREFIXES.length; i++) {
    if (path.indexOf(UP_PREFIXES[i]) >= 0) return false;
  }
  for (let i = 0; i < DOWN_PREFIXES.length; i++) {
    if (path.indexOf(DOWN_PREFIXES[i]) >= 0) return true;
  }
  return false;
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
  for (let attempt = 0; attempt < 6; attempt++) {
    if (attempt > 0) {
      // Decorrelated backoff: GitHub serializes contents writes
      // per branch and answers contenders with a 409 naming the
      // moved head, so simultaneous writers must spread their
      // retries over seconds, not milliseconds, to drain.
      const backoff = Math.min(300 * Math.pow(2, attempt), 3000);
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
  const target = targetFromRequest(req);
  if (!target) {
    return res.status(404).end("Not found");
  }
  const down = isDown(target);

  const token = process.env.LOG_GH_TOKEN;
  if (token) {
    try {
      const forwarded = req.headers["x-forwarded-for"] || "";
      const ip = String(forwarded).split(",")[0].trim();
      const userAgent = req.headers["user-agent"] || "";
      const referer = req.headers.referer || req.headers.referrer || "";
      let refPage = "/api/go";
      try {
        const refUrl = new URL(referer);
        if (ALLOWED_HOSTS.has(refUrl.hostname.toLowerCase())) {
          refPage = refUrl.pathname;
        }
      } catch (e) {
        /* No usable referer; the wrapper itself is the page. */
      }
      const now = new Date();
      const entry = {
        ts: now.toISOString(),
        ip: ip,
        page: refPage,
        ua: userAgent,
        ref: referer,
        ev: "click",
        d: "record " + target.toString(),
        vid: sanitizeVid(cookieValue(req, "ag_vid")),
        via: "go",
      };
      const fp = sanitizeFp(cookieValue(req, "ag_fp"));
      if (fp) entry.fp = fp;
      if (down) entry.down = 1;
      if (BOT_MARKERS.test(userAgent)) entry.bot = 1;
      if (ip && !entry.bot) {
        const looked = await lookupOrg(ip);
        if (looked) {
          if (looked.org) entry.org = looked.org;
          if (looked.geo) entry.geo = looked.geo;
        }
      }
      await appendToSinks(token, entry.ts, JSON.stringify(entry));
    } catch (e) {
      /* Logging must never block the answer. */
    }
  }

  if (down) {
    return res.status(404).end("Not found");
  }
  res.writeHead(302, {
    Location: target.toString(),
    "Cache-Control": "no-store",
  });
  return res.end();
}

module.exports = handler;
module.exports.default = handler;

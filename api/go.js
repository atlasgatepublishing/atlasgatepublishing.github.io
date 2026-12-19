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
 * repositories, the same two api/log.js uses: the daily file
 * YYYY-MM-DD.jsonl at the root of the private atlasgate-visit-log
 * repository, and the same daily file, under the same name, at
 * the root of the backup repository
 * atlasgate-visit-log-backup, so one bad write, one unreadable
 * file, or the loss of a whole repository can never blind the
 * watches. The LOG_GH_REPO_BACKUP environment variable
 * ("owner/repo") overrides which repository is the backup sink.
 * Each sink is tried on its own: one sink failing never blocks
 * the other, and no logging failure ever blocks or changes the
 * redirect.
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

async function appendLine(token, repo, fileName, line) {
  const url = API_BASE + repo + "/contents/" + fileName;
  const headers = {
    Authorization: "Bearer " + token,
    Accept: "application/vnd.github+json",
    "User-Agent": "atlasgate-visit-log",
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    let existing = "";
    let sha;
    const getRes = await fetch(url, { headers });
    if (getRes.status === 200) {
      const data = await getRes.json();
      sha = data.sha;
      if (data.content) {
        existing = Buffer.from(data.content, "base64").toString("utf8");
      }
    } else if (getRes.status !== 404) {
      throw new Error("GitHub read failed with status " + getRes.status);
    }
    const joined =
      existing + (existing && !existing.endsWith("\n") ? "\n" : "") + line + "\n";
    const putBody = {
      message: "visit log " + fileName,
      content: Buffer.from(joined, "utf8").toString("base64"),
    };
    if (sha) putBody.sha = sha;
    const putRes = await fetch(url, {
      method: "PUT",
      headers: Object.assign({ "Content-Type": "application/json" }, headers),
      body: JSON.stringify(putBody),
    });
    if (putRes.status === 200 || putRes.status === 201) return;
    if (putRes.status === 409 || putRes.status === 422) continue;
    throw new Error("GitHub write failed with status " + putRes.status);
  }
  throw new Error("GitHub write kept conflicting");
}

async function appendToSinks(token, fileName, line) {
  const repo = process.env.LOG_GH_REPO || DEFAULT_REPO;
  const backupEnv = process.env.LOG_GH_REPO_BACKUP;
  const backupRepo =
    backupEnv && backupEnv.indexOf("/") > 0 ? backupEnv : DEFAULT_BACKUP_REPO;
  const sinks = [
    { repo: repo, file: fileName },
    { repo: backupRepo, file: fileName },
  ];
  await Promise.allSettled(
    sinks.map((sink) => appendLine(token, sink.repo, sink.file, line))
  );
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
      const fileName = now.toISOString().slice(0, 10) + ".jsonl";
      await appendToSinks(token, fileName, JSON.stringify(entry));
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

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
 * reader passed a depth mark, detail is the percent), and "leave"
 * (the reader left, detail is the seconds spent on the page). This
 * function adds the visitor's network address (IP address, taken
 * from the x-forwarded-for header), the user agent, the referring
 * page, and a timestamp, then appends one JSON line to a daily file
 * named YYYY-MM-DD.jsonl (UTC date).
 *
 * Where the data goes: the daily files live in a PRIVATE GitHub
 * repository named "atlasgate-visit-log", owned by "atlasgatepublishing".
 * The repository can be changed with the LOG_GH_REPO environment
 * variable (format "owner/repo"). Lines are appended through the
 * GitHub Contents API: read the current file to get its sha, then
 * write back the old content plus the new line.
 *
 * The GitHub token comes from the LOG_GH_TOKEN environment variable,
 * set in the Vercel project settings. It must be a fine grained
 * personal access token with Contents read and write permission on
 * that one private repository only, and nothing else. Without the
 * token the function answers 503 and logs nothing.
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
const ALLOWED_HOSTS = new Set([
  "atlasgatepublishing.com",
  "www.atlasgatepublishing.com",
]);
const MAX_PAGE = 300;
const MAX_DETAIL = 500;
const EVENT_TYPES = new Set(["view", "click", "scroll", "leave"]);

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
  const out = { p: "", ev: "", d: "" };
  const take = (src) => {
    if (!src) return;
    if (typeof src.p === "string" && !out.p) out.p = src.p;
    if (typeof src.ev === "string" && !out.ev) out.ev = src.ev;
    if ((typeof src.d === "string" || typeof src.d === "number") && out.d === "") {
      out.d = String(src.d);
    }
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
        const params = new URLSearchParams(body);
        take({ p: params.get("p"), ev: params.get("ev"), d: params.get("d") });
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
    const params = new URLSearchParams(url.slice(q + 1));
    take({ p: params.get("p"), ev: params.get("ev"), d: params.get("d") });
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
  if (path.indexOf("/assets/records/") >= 0 || path.endsWith(".pdf")) {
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
  return "";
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
    const forwarded = req.headers["x-forwarded-for"] || "";
    const ip = String(forwarded).split(",")[0].trim();
    const now = new Date();
    const entry = {
      ts: now.toISOString(),
      ip: ip,
      page: page,
      ua: req.headers["user-agent"] || "",
      ref: req.headers.referer || req.headers.referrer || "",
      ev: ev,
      d: detailFor(ev, payload.d),
    };
    const fileName = now.toISOString().slice(0, 10) + ".jsonl";
    const repo = process.env.LOG_GH_REPO || DEFAULT_REPO;
    await appendLine(token, repo, fileName, JSON.stringify(entry));
  } catch (e) {
    /* Logging must never break the response. */
  }

  return res.status(204).end();
}

module.exports = handler;
module.exports.default = handler;

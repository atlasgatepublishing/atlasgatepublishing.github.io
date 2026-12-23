/*
 * Record link wrapper: Vercel serverless function.
 *
 * Record file links on atlasgatepublishing.com point here first,
 * as /api/go?u=<the record file's full address>. This function
 * writes one line to the visit log naming the file being opened,
 * then answers. For an ordinary file the answer is a 302 redirect
 * to the file itself. A wrapped link therefore logs every open,
 * including opens that happen far from the site: a link copied out
 * of the Records Library and shared by email, text, or another
 * page still passes through here when it is used, while a record
 * file opened by its bare address never touches any page on this
 * site and cannot report itself.
 *
 * PDF downloads are answered differently (added December 19,
 * 2026): instead of redirecting, the function fetches the file,
 * stamps the outgoing copy with a unique per download code, and
 * serves the stamped bytes itself. The code is invisible. It
 * sits in the PDF metadata (a custom Info key, AGPDownloadCode,
 * with the original Info entries carried forward; when the
 * original Info cannot be read in plain objects, an XMP metadata
 * stream on the catalog instead, leaving the original Info in
 * force) and, when the first page can be reached in plain
 * objects, in an invisible text layer marker on that page (text
 * rendering mode 3), so it survives the file being downloaded,
 * emailed, and re-uploaded. The original file in the website repository is
 * never modified; the stamp is an incremental update appended to
 * the fetched bytes in memory, and the original bytes are a strict
 * prefix of the bytes served. One registry entry per download is
 * created in the private atlasgatepublishing/atlasgate-download-
 * registry repository, at entries/<code>.json, holding the code,
 * the timestamp, the file, and the visitor facts, so a marked copy
 * that surfaces later reads back to the download it came from.
 * Registry entries are created once and never updated, the same
 * discipline as the visit log shards. If anything in the PDF path
 * fails (fetch error, oversize file, encrypted or unparseable
 * PDF, registry write failure), the reader still gets the file:
 * stamp failures fall back to the plain 302 redirect, and a
 * registry failure still serves the stamped copy. Every failure
 * is recorded as a "wmfail" line in the visit log sinks, carrying
 * the code when one was made, so no download quietly loses its
 * trace. Non-PDF targets keep the original behavior exactly.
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
 * and no logging failure ever blocks or changes the answer.
 *
 * Only file addresses on atlasgatepublishing.com,
 * www.atlasgatepublishing.com, or atlasgatepublishing.github.io
 * are accepted. Anything else, and any address under
 * /records/mcward/ other than the released sets under
 * /records/mcward/ardc-discipline-case/,
 * /records/mcward/story-one/, and
 * /records/mcward/story-two/, is answered 404 after the attempt
 * is logged,
 * so a taken down file stays down through the wrapper as well.
 *
 * The GitHub token comes from the LOG_GH_TOKEN environment
 * variable, as in api/log.js. It also covers the download
 * registry repository. Without it, nothing is logged, no PDF is
 * stamped, and the redirect still happens, unless the address is
 * one that must stay down, which is answered 404 either way.
 * The DL_REGISTRY_REPO environment variable ("owner/repo")
 * overrides which repository is the download registry.
 *
 * This file is deliberately CommonJS, like api/log.js.
 * Dependency free: Node runtime with global fetch.
 */

const API_BASE = "https://api.github.com/repos/";
const DEFAULT_REPO = "atlasgatepublishing/atlasgate-visit-log";
const DEFAULT_BACKUP_REPO = "atlasgatepublishing/atlasgate-visit-log-backup";
const DEFAULT_REGISTRY_REPO = "atlasgatepublishing/atlasgate-download-registry";
const ALLOWED_HOSTS = new Set([
  "atlasgatepublishing.com",
  "www.atlasgatepublishing.com",
  "atlasgatepublishing.github.io",
]);
const DOWN_PREFIXES = ["/records/mcward/"];
const UP_PREFIXES = ["/records/mcward/ardc-discipline-case/", "/records/mcward/story-one/", "/records/mcward/story-two/"];
const MAX_TARGET = 2000;
const MAX_VID = 64;
const BOT_MARKERS = /bot|spider|crawler|curl|headless|python/i;
const ORG_LOOKUP_BASE = "https://ipapi.co/";
const ORG_LOOKUP_TIMEOUT_MS = 800;
const orgCache = new Map();

const MAX_PDF_BYTES = 48 * 1024 * 1024;
const PDF_FETCH_TIMEOUT_MS = 15000;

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

function isPdfTarget(target) {
  return /\.pdf$/i.test(target.pathname);
}

function filenameFromTarget(target) {
  let name = target.pathname.split("/").pop() || "record.pdf";
  try {
    name = decodeURIComponent(name);
  } catch (e) {
    /* Keep the raw segment. */
  }
  name = name.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  return name || "record.pdf";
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

/* ------------------------------------------------------------------
 * Per download watermarking of PDF records.
 *
 * The stamp is a PDF incremental update appended to the fetched
 * bytes. Everything below works on a latin1 view of the file, in
 * which one character is one byte, so offsets stay exact and the
 * original bytes pass through untouched.
 * ------------------------------------------------------------------ */

function stampError(reason) {
  const e = new Error("stamp failed: " + reason);
  e.reason = reason;
  return e;
}

function pdfSkipWs(s, i) {
  while (i < s.length) {
    const c = s[i];
    if (c === " " || c === "\t" || c === "\r" || c === "\n" || c === "\f" || c === "\0") {
      i++;
      continue;
    }
    if (c === "%") {
      const k = s.indexOf("\n", i);
      i = k < 0 ? s.length : k + 1;
      continue;
    }
    break;
  }
  return i;
}

function pdfSkipString(s, i) {
  // s[i] === "("; returns the index just past the closing paren.
  let depth = 0;
  let j = i;
  while (j < s.length) {
    const c = s[j];
    if (c === "\\") {
      j += 2;
      continue;
    }
    if (c === "(") depth++;
    else if (c === ")") {
      depth--;
      if (depth === 0) return j + 1;
    }
    j++;
  }
  return -1;
}

function pdfScanDict(s, i) {
  // s starts with "<<" at i. Returns {start, end, inner} or null.
  let depth = 0;
  let j = i;
  while (j < s.length) {
    const c = s[j];
    if (c === "(") {
      j = pdfSkipString(s, j);
      if (j < 0) return null;
      continue;
    }
    if (c === "<" && s[j + 1] !== "<") {
      const k = s.indexOf(">", j);
      if (k < 0) return null;
      j = k + 1;
      continue;
    }
    if (c === "<" && s[j + 1] === "<") {
      depth++;
      j += 2;
      continue;
    }
    if (c === ">" && s[j + 1] === ">") {
      depth--;
      j += 2;
      if (depth === 0) return { start: i, end: j, inner: s.slice(i + 2, j - 2) };
      continue;
    }
    if (c === "%") {
      const k = s.indexOf("\n", j);
      j = k < 0 ? s.length : k + 1;
      continue;
    }
    j++;
  }
  return null;
}

function pdfScanArray(s, i) {
  // s[i] === "["; returns the index just past the closing bracket.
  let depth = 0;
  let j = i;
  while (j < s.length) {
    const c = s[j];
    if (c === "(") {
      j = pdfSkipString(s, j);
      if (j < 0) return -1;
      continue;
    }
    if (c === "<" && s[j + 1] === "<") {
      const d = pdfScanDict(s, j);
      if (!d) return -1;
      j = d.end;
      continue;
    }
    if (c === "<") {
      const k = s.indexOf(">", j);
      if (k < 0) return -1;
      j = k + 1;
      continue;
    }
    if (c === "[") depth++;
    else if (c === "]") {
      depth--;
      if (depth === 0) return j + 1;
    }
    j++;
  }
  return -1;
}

function pdfSkipValue(s, i) {
  // Skips whitespace, then one value. Returns the index just past
  // the value, or -1 when the value cannot be read.
  i = pdfSkipWs(s, i);
  if (i >= s.length) return -1;
  if (s.startsWith("<<", i)) {
    const d = pdfScanDict(s, i);
    return d ? d.end : -1;
  }
  const c = s[i];
  if (c === "(") return pdfSkipString(s, i);
  if (c === "<") {
    const k = s.indexOf(">", i);
    return k < 0 ? -1 : k + 1;
  }
  if (c === "[") return pdfScanArray(s, i);
  if (c === "/") {
    const nm = /^\/[^\s<>\[\](){}\/%]*/.exec(s.slice(i));
    return i + (nm ? nm[0].length : 1);
  }
  const ref = /^(\d+)\s+(\d+)\s+R(?![0-9A-Za-z])/.exec(s.slice(i, i + 48));
  if (ref) return i + ref[0].length;
  const tok = /^[^\s<>\[\](){}\/%]+/.exec(s.slice(i));
  if (!tok) return -1;
  return i + tok[0].length;
}

function pdfFindEntry(inner, key) {
  // Finds a top level "/key value" entry in a dictionary's inner
  // text. Returns {keyStart, valueStart, valueEnd} or null.
  let j = 0;
  while (j < inner.length) {
    j = pdfSkipWs(inner, j);
    if (j >= inner.length) break;
    if (inner[j] === "/") {
      const m = /^\/([^\s<>\[\](){}\/%]+)/.exec(inner.slice(j));
      if (!m) return null;
      const vStart = j + m[0].length;
      const vEnd = pdfSkipValue(inner, vStart);
      if (vEnd < 0) return null;
      if (m[1] === key) return { keyStart: j, valueStart: vStart, valueEnd: vEnd };
      j = vEnd;
    } else {
      const vEnd = pdfSkipValue(inner, j);
      if (vEnd < 0) return null;
      j = vEnd;
    }
  }
  return null;
}

function pdfEntryText(inner, key) {
  const e = pdfFindEntry(inner, key);
  if (!e) return null;
  return inner.slice(e.valueStart, e.valueEnd).trim();
}

function pdfParseRef(text) {
  if (!text) return null;
  const m = /^(\d+)\s+(\d+)\s+R(?![0-9A-Za-z])/.exec(text.trim());
  if (!m) return null;
  return { num: parseInt(m[1], 10), gen: parseInt(m[2], 10) };
}

function pdfFindObject(s, num, gen) {
  // Finds the last (newest) plain definition of an indirect
  // object. Returns {bodyStart, bodyEnd} or null.
  const re = new RegExp("(^|[\\r\\n])" + num + " " + gen + " obj(?![0-9])", "g");
  let m;
  let last = null;
  while ((m = re.exec(s)) !== null) last = m;
  if (!last) return null;
  const bodyStart = last.index + last[1].length + (num + " " + gen + " obj").length;
  const bodyEnd = s.indexOf("endobj", bodyStart);
  if (bodyEnd < 0) return null;
  return { bodyStart: bodyStart, bodyEnd: bodyEnd };
}

function pdfObjectDict(s, num, gen) {
  // The dictionary of a plain indirect object, as {inner} or null.
  const obj = pdfFindObject(s, num, gen);
  if (!obj) return null;
  const body = s.slice(obj.bodyStart, obj.bodyEnd);
  const dStart = body.indexOf("<<");
  if (dStart < 0) return null;
  const d = pdfScanDict(body, dStart);
  if (!d) return null;
  return { inner: d.inner };
}

function pdfParseLastTrailer(s) {
  // Reads the newest trailer dictionary, whether the file's last
  // cross-reference section is a classic table or a stream.
  const sxIdx = s.lastIndexOf("startxref");
  if (sxIdx < 0) return null;
  const sm = /startxref\s*(\d+)/.exec(s.slice(sxIdx, sxIdx + 48));
  if (!sm) return null;
  const sx = parseInt(sm[1], 10);
  let dictInner = null;
  if (s.slice(sx, sx + 4) === "xref") {
    const tIdx = s.indexOf("trailer", sx);
    if (tIdx < 0) return null;
    const dStart = s.indexOf("<<", tIdx);
    if (dStart < 0) return null;
    const d = pdfScanDict(s, dStart);
    if (!d) return null;
    dictInner = d.inner;
  } else {
    const om = /^(\d+)\s+(\d+)\s+obj(?![0-9])/.exec(s.slice(sx, sx + 64));
    if (!om) return null;
    const dStart = s.indexOf("<<", sx);
    if (dStart < 0 || dStart > sx + 256) return null;
    const d = pdfScanDict(s, dStart);
    if (!d) return null;
    dictInner = d.inner;
  }
  const sizeText = pdfEntryText(dictInner, "Size");
  const size = sizeText ? parseInt(sizeText, 10) : NaN;
  if (!size || size < 1) return null;
  const root = pdfParseRef(pdfEntryText(dictInner, "Root"));
  if (!root) return null;
  const prevText = pdfEntryText(dictInner, "Prev");
  return {
    startxref: sx,
    size: size,
    root: root,
    info: pdfParseRef(pdfEntryText(dictInner, "Info")),
    prev: prevText ? parseInt(prevText, 10) : null,
    idText: pdfEntryText(dictInner, "ID"),
    encrypted: pdfFindEntry(dictInner, "Encrypt") !== null,
  };
}

function pdfEscapeLiteral(text) {
  return String(text).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function pdfMaxObjectNumber(s) {
  const re = /(^|[\r\n])(\d+) \d+ obj(?![0-9])/g;
  let m;
  let max = 0;
  while ((m = re.exec(s)) !== null) {
    const n = parseInt(m[2], 10);
    if (n > max) max = n;
  }
  return max;
}

function pdfResolveFirstPage(s, trailer) {
  // Walks catalog, page tree root, and first kids down to the
  // first page, remembering inherited resources on the way.
  const catalog = pdfObjectDict(s, trailer.root.num, trailer.root.gen);
  if (!catalog) return null;
  let nodeRef = pdfParseRef(pdfEntryText(catalog.inner, "Pages"));
  if (!nodeRef) return null;
  let resourcesText = null;
  for (let hops = 0; hops < 40; hops++) {
    const dict = pdfObjectDict(s, nodeRef.num, nodeRef.gen);
    if (!dict) return null;
    const res = pdfEntryText(dict.inner, "Resources");
    if (res) resourcesText = res;
    const kids = pdfEntryText(dict.inner, "Kids");
    if (!kids) {
      return {
        pageRef: nodeRef,
        pageInner: dict.inner,
        resourcesText: resourcesText,
      };
    }
    const firstRef = pdfParseRef(kids.replace(/^\[/, ""));
    if (!firstRef) return null;
    nodeRef = firstRef;
  }
  return null;
}

function pdfResourcesInner(s, resourcesText) {
  // The inner text of a resources dictionary, given as a direct
  // dictionary or as a reference to a plain dictionary object.
  if (!resourcesText) return "";
  const t = resourcesText.trim();
  if (t.startsWith("<<")) {
    const d = pdfScanDict(t, 0);
    return d ? d.inner : null;
  }
  const ref = pdfParseRef(t);
  if (!ref) return null;
  const dict = pdfObjectDict(s, ref.num, ref.gen);
  return dict ? dict.inner : null;
}

function pdfPlanTextLayer(s, page, contentNum, fontNum) {
  // Builds the replacement first page dictionary carrying one
  // more content stream, which draws the code invisibly, and a
  // resources dictionary that names the marker font. Returns
  // {pageInner, fontName} or null when the page cannot be
  // reached or rewritten in plain objects.
  const fontRefText = fontNum + " 0 R";
  const resInner = pdfResourcesInner(s, page.resourcesText);
  if (resInner === null) return null;
  let inner = resInner.trim();
  let fontName = "AGPFn";
  const fontEntry = inner ? pdfFindEntry(inner, "Font") : null;
  if (!fontEntry) {
    inner = (inner ? inner + " " : "") + "/Font << /" + fontName + " " + fontRefText + " >>";
  } else {
    const fontValue = inner.slice(fontEntry.valueStart, fontEntry.valueEnd).trim();
    let fontInner = null;
    if (fontValue.startsWith("<<")) {
      const d = pdfScanDict(fontValue, 0);
      if (d) fontInner = d.inner;
    } else {
      const fref = pdfParseRef(fontValue);
      if (fref) {
        const dict = pdfObjectDict(s, fref.num, fref.gen);
        if (dict) fontInner = dict.inner;
      }
    }
    if (fontInner === null) return null;
    if (pdfFindEntry(fontInner, fontName)) fontName = "AGPFn2";
    const merged =
      "<< " + fontInner.trim() + " /" + fontName + " " + fontRefText + " >>";
    inner = inner.slice(0, fontEntry.valueStart) + " " + merged + inner.slice(fontEntry.valueEnd);
  }
  const resourcesDictText = "<< " + inner + " >>";

  // Contents: the marker stream goes FIRST in the contents
  // array. Streams in an array are treated as one continuous
  // stream, so a marker appended after the original content
  // inherits whatever transformation the original content left
  // behind (a scanned page typically ends inside a scaled cm
  // that would throw the marker off the page). Running first,
  // the marker draws in the page's clean initial state, and its
  // balanced q/Q pair hands that same state to the original
  // content untouched.
  const contentRefText = contentNum + " 0 R";
  let pageInner = page.pageInner;
  const contentsEntry = pdfFindEntry(pageInner, "Contents");
  if (contentsEntry) {
    const value = pageInner
      .slice(contentsEntry.valueStart, contentsEntry.valueEnd)
      .trim();
    let newValue = null;
    if (pdfParseRef(value)) {
      newValue = "[ " + contentRefText + " " + value + " ]";
    } else if (value.startsWith("[")) {
      newValue = "[ " + contentRefText + " " + value.slice(1).trim();
      if (!newValue.endsWith("]")) newValue = null;
    }
    if (!newValue) return null;
    pageInner =
      pageInner.slice(0, contentsEntry.valueStart) +
      " " +
      newValue +
      pageInner.slice(contentsEntry.valueEnd);
  } else {
    pageInner = pageInner + " /Contents [ " + contentRefText + " ]";
  }
  const resEntry = pdfFindEntry(pageInner, "Resources");
  if (resEntry) {
    pageInner =
      pageInner.slice(0, resEntry.valueStart) +
      " " +
      resourcesDictText +
      pageInner.slice(resEntry.valueEnd);
  } else {
    pageInner = pageInner + " /Resources " + resourcesDictText;
  }
  return { pageInner: pageInner, fontName: fontName };
}

function pdfPlanXmpMerge(s, catalog, code, isoTs, alloc) {
  // For a catalog that already carries an XMP metadata stream:
  // reads that stream (inflating it when needed), inserts the
  // code as one more RDF description, and writes the merged
  // packet as a new stream object. Returns the replacement
  // catalog body text, or null when the stream cannot be read
  // or merged in plain form.
  const { inflateSync } = require("node:zlib");
  const metaText = pdfEntryText(catalog.inner, "Metadata");
  const ref = pdfParseRef(metaText);
  if (!ref) return null;
  const obj = pdfFindObject(s, ref.num, ref.gen);
  if (!obj) return null;
  const body = s.slice(obj.bodyStart, obj.bodyEnd);
  const dStart = body.indexOf("<<");
  if (dStart < 0) return null;
  const d = pdfScanDict(body, dStart);
  if (!d) return null;
  const lengthText = pdfEntryText(d.inner, "Length");
  const length = lengthText ? parseInt(lengthText, 10) : NaN;
  if (!length || length < 1) return null;
  const streamKw = body.indexOf("stream", d.end);
  if (streamKw < 0) return null;
  let dataStart = streamKw + "stream".length;
  if (body[dataStart] === "\r" && body[dataStart + 1] === "\n") dataStart += 2;
  else if (body[dataStart] === "\n" || body[dataStart] === "\r") dataStart += 1;
  else return null;
  const rawStream = body.slice(dataStart, dataStart + length);
  if (rawStream.length !== length) return null;
  let packet = rawStream;
  const filterText = pdfEntryText(d.inner, "Filter") || "";
  if (filterText.indexOf("FlateDecode") >= 0) {
    try {
      packet = inflateSync(Buffer.from(rawStream, "latin1")).toString("latin1");
    } catch (e) {
      return null;
    }
  }
  const closeTag = "</rdf:RDF>";
  const at = packet.indexOf(closeTag);
  if (at < 0) return null;
  const insertion =
    "  <rdf:Description rdf:about=\"\"" +
    " xmlns:agp=\"https://atlasgatepublishing.com/ns/download/1.0/\"" +
    " agp:downloadCode=\"" +
    code +
    "\" agp:downloadStamp=\"" +
    isoTs +
    "\"/>\n ";
  let merged = packet.slice(0, at) + insertion + packet.slice(at);
  if (!merged.endsWith("\n")) merged += "\n";
  const xmpNum = alloc(
    "<< /Type /Metadata /Subtype /XML /Length " +
      merged.length +
      " >>\nstream\n" +
      merged +
      "endstream"
  );
  const entry = pdfFindEntry(catalog.inner, "Metadata");
  if (!entry) return null;
  const newInner =
    catalog.inner.slice(0, entry.valueStart) +
    " " +
    xmpNum +
    " 0 R" +
    catalog.inner.slice(entry.valueEnd);
  return "<< " + newInner + " >>";
}

function makeDownloadCode(now) {
  const compact = now.toISOString().replace(/[-:]/g, "").replace(/\..*/, "") + "Z";
  const rand = randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase();
  return "AGPDL-" + compact + "-" + rand;
}

function stampPdf(original, code, isoTs, fallbackTitle) {
  // Appends the incremental update. Returns
  // {buffer, textLayer, metadataMode}. metadataMode is "info"
  // when the code rides in a new Info dictionary that carries
  // the original Info entries forward, "xmp" when the original
  // Info could not be read in plain objects and the code rides
  // in a new catalog XMP metadata stream instead (leaving the
  // original Info in force), and "fresh" when neither could be
  // read and the new Info holds only the code keys.
  // Throws a stampError with a reason on hard failure.
  void fallbackTitle;
  const s = original.toString("latin1");
  if (!s.startsWith("%PDF-")) throw stampError("parse");
  const trailer = pdfParseLastTrailer(s);
  if (!trailer) throw stampError("parse");
  if (trailer.encrypted) throw stampError("encrypted");

  let next = Math.max(trailer.size, pdfMaxObjectNumber(s) + 1);
  const objects = []; // {num, gen, body}, written in array order
  function alloc(body) {
    const num = next++;
    objects.push({ num: num, gen: 0, body: body });
    return num;
  }

  // Metadata: where the code rides.
  let metadataMode;
  let trailerInfo = trailer.info; // default: original Info stays
  let infoEntries = "";
  if (trailer.info) {
    const dict = pdfObjectDict(s, trailer.info.num, trailer.info.gen);
    if (dict) infoEntries = dict.inner.trim();
  }
  if (infoEntries) {
    metadataMode = "info";
    const num = alloc(
      "<< " +
        infoEntries +
        " /AGPDownloadCode (" +
        code +
        ") /AGPDownloadStamp (" +
        isoTs +
        ") >>"
    );
    trailerInfo = { num: num, gen: 0 };
  } else {
    const catalog = pdfObjectDict(s, trailer.root.num, trailer.root.gen);
    let xmpDone = false;
    if (catalog && !pdfFindEntry(catalog.inner, "Metadata")) {
      const packet =
        "\u00EF\u00BB\u00BF<x:xmpmeta xmlns:x=\"adobe:ns:meta/\">\n" +
        " <rdf:RDF xmlns:rdf=\"http://www.w3.org/1999/02/22-rdf-syntax-ns#\">\n" +
        "  <rdf:Description rdf:about=\"\"" +
        " xmlns:agp=\"https://atlasgatepublishing.com/ns/download/1.0/\"" +
        " agp:downloadCode=\"" +
        code +
        "\" agp:downloadStamp=\"" +
        isoTs +
        "\"/>\n" +
        " </rdf:RDF>\n" +
        "</x:xmpmeta>\n";
      const xmpNum = alloc(
        "<< /Type /Metadata /Subtype /XML /Length " +
          packet.length +
          " >>\nstream\n" +
          packet +
          "endstream"
      );
      objects.push({
        num: trailer.root.num,
        gen: trailer.root.gen,
        body: "<< " + catalog.inner + " /Metadata " + xmpNum + " 0 R >>",
      });
      xmpDone = true;
    } else if (catalog && pdfFindEntry(catalog.inner, "Metadata")) {
      const mergedCatalog = pdfPlanXmpMerge(s, catalog, code, isoTs, alloc);
      if (mergedCatalog) {
        objects.push({
          num: trailer.root.num,
          gen: trailer.root.gen,
          body: mergedCatalog,
        });
        xmpDone = true;
      }
    }
    if (xmpDone) {
      metadataMode = "xmp";
    } else {
      metadataMode = "fresh";
      const num = alloc(
        "<< /AGPDownloadCode (" +
          code +
          ") /AGPDownloadStamp (" +
          isoTs +
          ") >>"
      );
      trailerInfo = { num: num, gen: 0 };
    }
  }

  // First page text layer, when the page is reachable in plain
  // objects. Metadata alone still stamps when it is not.
  let textLayer = false;
  const page = pdfResolveFirstPage(s, trailer);
  if (page) {
    const contentNum = next++;
    const fontNum = next++;
    const pagePlan = pdfPlanTextLayer(s, page, contentNum, fontNum);
    if (pagePlan) {
      textLayer = true;
      const ops =
        "q\nBT\n/" +
        pagePlan.fontName +
        " 10 Tf\n3 Tr\n1 0 0 1 24 24 Tm\n(" +
        code +
        ") Tj\nET\nQ\n";
      objects.push({
        num: contentNum,
        gen: 0,
        body:
          "<< /Length " + ops.length + " >>\nstream\n" + ops + "endstream",
      });
      objects.push({
        num: fontNum,
        gen: 0,
        body:
          "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
      });
      objects.push({
        num: page.pageRef.num,
        gen: page.pageRef.gen,
        body: "<< " + pagePlan.pageInner + " >>",
      });
    }
  }
  const newSize = next;

  const origLen = original.length;
  let upd = "\n";
  const xrefEntries = [];
  function addObject(num, gen, body) {
    const offset = origLen + upd.length;
    upd += num + " " + gen + " obj\n" + body + "\nendobj\n";
    xrefEntries.push({ num: num, gen: gen, offset: offset });
  }
  for (let i = 0; i < objects.length; i++) {
    addObject(objects[i].num, objects[i].gen, objects[i].body);
  }

  const xrefPos = origLen + upd.length;
  xrefEntries.sort((a, b) => a.num - b.num);
  let xref = "xref\n";
  let runStart = null;
  let run = [];
  function flushRun() {
    if (!run.length) return;
    xref += runStart + " " + run.length + "\n";
    for (let i = 0; i < run.length; i++) {
      xref +=
        String(run[i].offset).padStart(10, "0") +
        " " +
        String(run[i].gen).padStart(5, "0") +
        " n \n";
    }
    run = [];
    runStart = null;
  }
  for (let i = 0; i < xrefEntries.length; i++) {
    const e = xrefEntries[i];
    if (runStart === null || e.num !== runStart + run.length) {
      flushRun();
      runStart = e.num;
    }
    run.push(e);
  }
  flushRun();
  upd += xref;
  upd +=
    "trailer\n<< /Size " +
    newSize +
    " /Root " +
    trailer.root.num +
    " " +
    trailer.root.gen +
    " R" +
    (trailerInfo
      ? " /Info " + trailerInfo.num + " " + trailerInfo.gen + " R"
      : "") +
    " /Prev " +
    trailer.startxref +
    (trailer.idText ? " /ID " + trailer.idText : "") +
    " >>\nstartxref\n" +
    xrefPos +
    "\n%%EOF\n";

  const out = Buffer.concat([original, Buffer.from(upd, "latin1")]);

  // Self check: the stamped copy must still parse, its newest
  // trailer must be the one just written, it must chain back
  // to the original cross-reference through /Prev, and its Info
  // pointer must be the one chosen above.
  const check = pdfParseLastTrailer(out.toString("latin1"));
  const checkInfoNum = check && check.info ? check.info.num : null;
  const wantInfoNum = trailerInfo ? trailerInfo.num : null;
  if (
    !check ||
    check.startxref !== xrefPos ||
    check.prev !== trailer.startxref ||
    checkInfoNum !== wantInfoNum
  ) {
    throw stampError("parse");
  }
  return { buffer: out, textLayer: textLayer, metadataMode: metadataMode };
}

async function writeRegistryEntry(token, entry) {
  // Creates entries/<code>.json in the registry repository.
  // Create only, never an update. Returns true when the entry
  // landed, false after the retries run out. Never throws.
  const repo = process.env.DL_REGISTRY_REPO || DEFAULT_REGISTRY_REPO;
  const path = "entries/" + entry.code + ".json";
  const headers = {
    Authorization: "Bearer " + token,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
    "User-Agent": "atlasgate-download-registry",
  };
  const content = Buffer.from(JSON.stringify(entry, null, 2) + "\n", "utf8").toString(
    "base64"
  );
  let lastStatus = 0;
  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt > 0) {
      const backoff = Math.min(500 * Math.pow(2, attempt), 2500);
      await sleepMs(Math.floor(backoff * (0.5 + Math.random())));
    }
    let putRes;
    try {
      putRes = await fetch(API_BASE + repo + "/contents/" + path, {
        method: "PUT",
        headers: headers,
        body: JSON.stringify({
          message: "download registry " + entry.code,
          content: content,
        }),
      });
    } catch (e) {
      lastStatus = -1;
      continue;
    }
    if (putRes.status === 200 || putRes.status === 201) return true;
    lastStatus = putRes.status;
    if (putRes.status === 422 && attempt > 0) {
      // The earlier attempt of this same write is what landed.
      return true;
    }
    if (
      putRes.status === 409 ||
      putRes.status === 403 ||
      putRes.status === 429 ||
      putRes.status >= 500
    ) {
      continue;
    }
    break;
  }
  void lastStatus;
  return false;
}

async function noteDownloadFailure(token, facts, target, reason, code) {
  // Surfaces a watermark failure in the visit log sinks, so it
  // shows up in the same mirror the watches already read.
  try {
    const now = new Date();
    const entry = {
      ts: now.toISOString(),
      ip: facts.ip,
      page: "/api/go",
      ua: facts.userAgent,
      ref: "",
      ev: "wmfail",
      d: reason + (code ? " " + code : "") + " " + target.toString(),
      vid: facts.vid,
      via: "go",
    };
    if (facts.fp) entry.fp = facts.fp;
    await appendToSinks(token, entry.ts, JSON.stringify(entry));
  } catch (e) {
    /* The failure note must never block the answer either. */
  }
}

async function tryServeStampedPdf(req, res, target, token, facts) {
  // Fetches, stamps, registers, and serves a PDF target.
  // Returns true when the stamped copy was served. Returns
  // false when the caller should fall back to the redirect;
  // every false path has already noted its failure.
  const url = target.toString();
  let original = null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PDF_FETCH_TIMEOUT_MS);
    let up;
    try {
      up = await fetch(url, {
        signal: controller.signal,
        headers: { "User-Agent": "atlasgate-download-stamp" },
      });
    } finally {
      clearTimeout(timer);
    }
    if (!up.ok) {
      await noteDownloadFailure(token, facts, target, "fetch", null);
      return false;
    }
    const declared = parseInt(up.headers.get("content-length") || "0", 10);
    if (declared && declared > MAX_PDF_BYTES) {
      await noteDownloadFailure(token, facts, target, "toolarge", null);
      return false;
    }
    original = Buffer.from(await up.arrayBuffer());
  } catch (e) {
    await noteDownloadFailure(token, facts, target, "fetch", null);
    return false;
  }
  if (original.length > MAX_PDF_BYTES) {
    await noteDownloadFailure(token, facts, target, "toolarge", null);
    return false;
  }
  if (original.slice(0, 5).toString("latin1") !== "%PDF-") {
    await noteDownloadFailure(token, facts, target, "notpdf", null);
    return false;
  }

  const now = new Date();
  const code = makeDownloadCode(now);
  const filename = filenameFromTarget(target);
  let stamped;
  try {
    stamped = stampPdf(original, code, now.toISOString(), filename);
  } catch (e) {
    await noteDownloadFailure(token, facts, target, e.reason || "parse", code);
    return false;
  }

  const entry = {
    code: code,
    ts: now.toISOString(),
    file: url,
    path: target.pathname,
    vid: facts.vid,
    fp: facts.fp,
    ip: facts.ip,
    ua: facts.userAgent,
    originalBytes: original.length,
    stampedBytes: stamped.buffer.length,
    textLayer: stamped.textLayer,
    metadataMode: stamped.metadataMode,
  };
  const registered = await writeRegistryEntry(token, entry);
  if (!registered) {
    console.error(
      "download registry write failed for " + code + " (" + url + ")"
    );
    await noteDownloadFailure(token, facts, target, "registry", code);
  }

  res.writeHead(200, {
    "Content-Type": "application/pdf",
    "Content-Disposition": 'inline; filename="' + filename + '"',
    "Content-Length": stamped.buffer.length,
    "Cache-Control": "no-store",
  });
  res.end(stamped.buffer);
  return true;
}

async function handler(req, res) {
  const target = targetFromRequest(req);
  if (!target) {
    return res.status(404).end("Not found");
  }
  const down = isDown(target);

  const token = process.env.LOG_GH_TOKEN;
  const forwarded = req.headers["x-forwarded-for"] || "";
  const ip = String(forwarded).split(",")[0].trim();
  const userAgent = req.headers["user-agent"] || "";
  const vid = sanitizeVid(cookieValue(req, "ag_vid"));
  const fp = sanitizeFp(cookieValue(req, "ag_fp"));

  if (token) {
    try {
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
        vid: vid,
        via: "go",
      };
      if (fp) entry.fp = fp;
      if (down) entry.down = 1;
      if (!vid) entry.gated = 1;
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

  /* Visitor ID gate (added December 22, 2026): a request that has
   * never loaded a page on the site carries no ag_vid cookie and
   * so logs with an empty vid. Those requests get no file: the
   * attempt is logged above (with gated: 1 on the log line) and
   * the answer is a redirect to the homepage. Any page load sets
   * the cookie, so a reader following a shared record link lands
   * on the homepage once and every record link works after that. */
  if (!vid) {
    res.writeHead(302, {
      Location: "/",
      "Cache-Control": "no-store",
    });
    return res.end();
  }

  if (
    token &&
    isPdfTarget(target) &&
    req.method !== "HEAD" &&
    !req.headers.range
  ) {
    const facts = { ip: ip, userAgent: userAgent, vid: vid, fp: fp };
    try {
      const served = await tryServeStampedPdf(req, res, target, token, facts);
      if (served) return;
    } catch (e) {
      /* Any surprise in the PDF path falls back to the redirect. */
    }
  }

  res.writeHead(302, {
    Location: target.toString(),
    "Cache-Control": "no-store",
  });
  return res.end();
}

module.exports = handler;
module.exports.default = handler;
module.exports._stampPdf = stampPdf;
module.exports._makeDownloadCode = makeDownloadCode;

/*
 * Documents drop box: Vercel serverless function behind the
 * tips page.
 *
 * The box is documents only. Receives submissions from the form
 * on tips.html, sent by assets/tip-form.js as JSON: a "file"
 * (required) holding the document's "name" and its contents
 * base64 encoded in "data", a "message" (optional, a short note
 * saying what the document is), and a "sender" object holding
 * the sender's first name, last name, address, phone number,
 * and email address. Every sender field is optional and none is
 * ever required; they are there only so the outlet can reach
 * the sender if the sender wants that. A tip with no document
 * does not belong here; the page sends those to email.
 *
 * Validation: a file is required, capped at 3 MB once decoded,
 * and its name must end in one of the allowed types (pdf, png,
 * jpg, jpeg, gif, txt, doc, docx, zip). Files with a known
 * signature (pdf, png, jpg, gif, zip and docx, doc) must also
 * match that signature, so a renamed file of some other kind is
 * refused. The note is capped at 2000 characters. Sender fields
 * are checked for length only, never for presence: first and
 * last name 100 characters, address 300, phone number 50,
 * email address 200. Anything that fails validation is
 * answered with a clear error and nothing is stored.
 *
 * Where the data goes: each submission becomes one JSON line
 * (timestamp, the sender's note, whatever sender details were
 * provided, the file name, and the path the file was stored
 * at) appended to a
 * daily file at tips/YYYY-MM-DD.jsonl (UTC date) in a PRIVATE
 * GitHub repository named "atlasgate-tips", owned by
 * "atlasgatepublishing". That repository holds tips only. Tips
 * originally shared the visit log repository; they were moved to
 * their own repository by the outlet's decision on December 8, 2026.
 * The repository is fixed in the code below and is never taken
 * from an environment variable, so a configuration mistake cannot
 * route a tip anywhere else. An attached file is stored at
 * tips/files/YYYY-MM-DD-<random suffix>.<ext> in the same
 * repository, written through the Git Data API (blobs and trees),
 * because the Contents API refuses files over 1 MB and an
 * attachment may run to 3 MB. The daily line itself is appended
 * through the Contents API, like api/log.js: read the current file
 * to get its sha, then write back the old content plus the new
 * line.
 *
 * The GitHub token comes from the TIP_GH_TOKEN environment
 * variable, set in the Vercel project settings. It is a fine
 * grained personal access token with Contents read and write
 * permission on the tips repository only, separate from the visit
 * log token. This function never uses the visit log token and
 * never falls back to the visit log repository. Without the token
 * the function answers 503 and stores nothing.
 *
 * Only submissions whose Origin or Referer host is
 * atlasgatepublishing.com or www.atlasgatepublishing.com are
 * accepted. All other hits are dropped silently with a plain 204
 * response that does not reveal the check, exactly like
 * api/log.js. A stored submission is answered with a small JSON
 * body, { ok: true }, so the page can show its thank you state. A
 * storage failure is answered with an error, never a false
 * success, so the page can tell the sender to use email instead.
 * If a file was stored and the line append then fails, the file
 * stays in the repository unreferenced; the sender still gets the
 * honest failure answer.
 *
 * This file is deliberately CommonJS, like api/log.js and
 * api/ask.js. The project has no package.json setting
 * "type": "module", so Vercel treats .js files as CommonJS. Plain
 * require and module.exports load cleanly on every Vercel Node
 * version. Dependency free: Node runtime with global fetch.
 */

const crypto = require("crypto");

const API_BASE = "https://api.github.com/repos/";
const REPO = "atlasgatepublishing/atlasgate-tips";
const ALLOWED_HOSTS = new Set([
  "atlasgatepublishing.com",
  "www.atlasgatepublishing.com",
]);
const MAX_NOTE = 2000;
const SENDER_FIELDS = [
  ["firstName", 100, "first name"],
  ["lastName", 100, "last name"],
  ["address", 300, "address"],
  ["phone", 50, "phone number"],
  ["email", 200, "email address"],
];
const MAX_FILE_BYTES = 3 * 1024 * 1024;
const MAX_BODY_CHARS = 7000000;
const MAX_FILE_NAME = 120;
const ALLOWED_EXTS = new Set([
  "pdf",
  "png",
  "jpg",
  "jpeg",
  "gif",
  "txt",
  "doc",
  "docx",
  "zip",
]);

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
    let tooBig = false;
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > MAX_BODY_CHARS) {
        tooBig = true;
        req.destroy();
      }
    });
    req.on("end", () => resolve(tooBig ? null : data));
    req.on("error", () => resolve(null));
  });
}

async function payloadFromRequest(req) {
  let body = req.body;
  if (body === undefined || body === null) {
    body = await readRawBody(req);
    if (body === null) return null;
  }
  if (typeof body === "string") {
    if (!body) return {};
    try {
      body = JSON.parse(body);
    } catch (e) {
      return null;
    }
  }
  if (!body || typeof body !== "object") return null;
  return body;
}

function extensionOf(name) {
  const clean = String(name || "").split(/[\\/]/).pop().toLowerCase();
  const dot = clean.lastIndexOf(".");
  if (dot < 0 || dot === clean.length - 1) return "";
  return clean.slice(dot + 1);
}

function displayName(name) {
  const base = String(name || "").split(/[\\/]/).pop();
  return base.replace(/[^\w.\- ]+/g, "_").slice(0, MAX_FILE_NAME) || "attachment";
}

function magicOk(ext, buf) {
  if (!buf || buf.length < 4) return ext === "txt";
  if (ext === "pdf") return buf.slice(0, 4).toString("latin1") === "%PDF";
  if (ext === "png")
    return buf[0] === 0x89 && buf.slice(1, 4).toString("latin1") === "PNG";
  if (ext === "jpg" || ext === "jpeg")
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (ext === "gif") return buf.slice(0, 4).toString("latin1") === "GIF8";
  if (ext === "zip" || ext === "docx") return buf[0] === 0x50 && buf[1] === 0x4b;
  if (ext === "doc") return buf[0] === 0xd0 && buf[1] === 0xcf;
  return true;
}

function decodeFile(file) {
  if (!file || typeof file !== "object") return { error: "The attachment was not readable." };
  const ext = extensionOf(file.name);
  if (!ALLOWED_EXTS.has(ext)) {
    return {
      error:
        "That file type is not accepted. Please attach a PDF, PNG, JPG, GIF, TXT, DOC, DOCX, or ZIP file.",
    };
  }
  const data = typeof file.data === "string" ? file.data.replace(/\s+/g, "") : "";
  if (!data || data.length % 4 !== 0 || !/^[A-Za-z0-9+/=]+$/.test(data)) {
    return { error: "The attachment was not readable." };
  }
  if (data.length > Math.ceil(MAX_FILE_BYTES / 3) * 4 + 4) {
    return { error: "That file is over 3 MB. Please attach a smaller file." };
  }
  const buf = Buffer.from(data, "base64");
  if (buf.length === 0) return { error: "The attachment was empty." };
  if (buf.length > MAX_FILE_BYTES) {
    return { error: "That file is over 3 MB. Please attach a smaller file." };
  }
  if (!magicOk(ext, buf)) {
    return {
      error: "That file does not look like the type its name claims. Please check the file and try again.",
    };
  }
  return { ext: ext, buffer: buf };
}

function ghHeaders(token, json) {
  const headers = {
    Authorization: "Bearer " + token,
    Accept: "application/vnd.github+json",
    "User-Agent": "atlasgate-tips",
  };
  if (json) headers["Content-Type"] = "application/json";
  return headers;
}

async function appendLine(token, repo, fileName, line) {
  const url = API_BASE + repo + "/contents/" + fileName;
  const headers = ghHeaders(token, false);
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
      message: "tips " + fileName,
      content: Buffer.from(joined, "utf8").toString("base64"),
    };
    if (sha) putBody.sha = sha;
    const putRes = await fetch(url, {
      method: "PUT",
      headers: ghHeaders(token, true),
      body: JSON.stringify(putBody),
    });
    if (putRes.status === 200 || putRes.status === 201) return;
    if (putRes.status === 409 || putRes.status === 422) continue;
    throw new Error("GitHub write failed with status " + putRes.status);
  }
  throw new Error("GitHub write kept conflicting");
}

async function writeBlobFile(token, repo, path, buffer) {
  const headers = ghHeaders(token, false);
  const jsonHeaders = ghHeaders(token, true);

  const repoRes = await fetch(API_BASE + repo, { headers });
  if (!repoRes.ok) {
    throw new Error("GitHub repository read failed with status " + repoRes.status);
  }
  const repoData = await repoRes.json();
  const branch = repoData.default_branch || "main";

  const refRes = await fetch(API_BASE + repo + "/git/ref/heads/" + branch, {
    headers,
  });
  if (!refRes.ok) {
    throw new Error("GitHub ref read failed with status " + refRes.status);
  }
  const refData = await refRes.json();
  const headSha = refData.object.sha;

  const commitRes = await fetch(API_BASE + repo + "/git/commits/" + headSha, {
    headers,
  });
  if (!commitRes.ok) {
    throw new Error("GitHub commit read failed with status " + commitRes.status);
  }
  const commitData = await commitRes.json();
  const baseTree = commitData.tree.sha;

  const blobRes = await fetch(API_BASE + repo + "/git/blobs", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({
      content: buffer.toString("base64"),
      encoding: "base64",
    }),
  });
  if (!blobRes.ok) {
    throw new Error("GitHub blob write failed with status " + blobRes.status);
  }
  const blobData = await blobRes.json();

  const treeRes = await fetch(API_BASE + repo + "/git/trees", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({
      base_tree: baseTree,
      tree: [{ path: path, mode: "100644", type: "blob", sha: blobData.sha }],
    }),
  });
  if (!treeRes.ok) {
    throw new Error("GitHub tree write failed with status " + treeRes.status);
  }
  const treeData = await treeRes.json();

  const newCommitRes = await fetch(API_BASE + repo + "/git/commits", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({
      message: "tips file " + path,
      tree: treeData.sha,
      parents: [headSha],
    }),
  });
  if (!newCommitRes.ok) {
    throw new Error("GitHub commit write failed with status " + newCommitRes.status);
  }
  const newCommitData = await newCommitRes.json();

  const updateRes = await fetch(API_BASE + repo + "/git/refs/heads/" + branch, {
    method: "PATCH",
    headers: jsonHeaders,
    body: JSON.stringify({ sha: newCommitData.sha }),
  });
  if (!updateRes.ok) {
    throw new Error("GitHub ref update failed with status " + updateRes.status);
  }
}

async function handler(req, res) {
  const token = process.env.TIP_GH_TOKEN;
  if (!token) {
    return res
      .status(503)
      .json({ error: "The tips drop box is not configured yet." });
  }

  const originHost = hostOf(req.headers.origin);
  const refererHost = hostOf(req.headers.referer || req.headers.referrer);
  if (!ALLOWED_HOSTS.has(originHost) && !ALLOWED_HOSTS.has(refererHost)) {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "This service takes POST requests only." });
  }

  const payload = await payloadFromRequest(req);
  if (payload === null) {
    return res
      .status(400)
      .json({ error: "That submission could not be read. Please try again." });
  }

  const message = typeof payload.message === "string" ? payload.message.trim() : "";
  if (message.length > MAX_NOTE) {
    return res.status(400).json({
      error: "That note is too long. Please keep it under 2000 characters.",
    });
  }
  const sender = {};
  const rawSender =
    payload.sender && typeof payload.sender === "object" ? payload.sender : {};
  for (const field of SENDER_FIELDS) {
    const key = field[0];
    const cap = field[1];
    const label = field[2];
    const value = typeof rawSender[key] === "string" ? rawSender[key].trim() : "";
    if (value.length > cap) {
      return res.status(400).json({
        error:
          "That " + label + " is too long. Please keep it under " + cap + " characters.",
      });
    }
    if (value) sender[key] = value;
  }

  if (payload.file === undefined || payload.file === null) {
    return res.status(400).json({
      error:
        "Attach the document or record you are sending first. If you have a tip but no document, email it to contact@atlasgatepublishing.com instead.",
    });
  }
  const fileInfo = decodeFile(payload.file);
  if (fileInfo.error) {
    return res.status(400).json({ error: fileInfo.error });
  }

  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const repo = REPO;

  const entry = {
    ts: now.toISOString(),
    message: message,
    sender: sender,
  };

  try {
    if (fileInfo) {
      const suffix = crypto.randomBytes(5).toString("hex");
      const filePath = "tips/files/" + day + "-" + suffix + "." + fileInfo.ext;
      await writeBlobFile(token, repo, filePath, fileInfo.buffer);
      entry.fileName = displayName(payload.file.name);
      entry.filePath = filePath;
    }
    await appendLine(token, repo, "tips/" + day + ".jsonl", JSON.stringify(entry));
  } catch (e) {
    return res.status(500).json({
      error: "Your submission could not be saved. Please email it instead.",
    });
  }

  return res.status(200).json({ ok: true });
}

module.exports = handler;
module.exports.default = handler;

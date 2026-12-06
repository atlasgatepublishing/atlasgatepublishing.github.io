/*
 * Ask the Records: Vercel serverless function (standby host port).
 *
 * This is the same answering service as netlify/functions/ask.js, in
 * Vercel format, so the site can flip hosts without losing the service.
 * Takes a reader question as JSON { question }, picks the most relevant
 * excerpts from the bundled corpus of Atlas Gate Publishing's published
 * stories (corpus.json next to this file, built by build-ask-corpus.js
 * in the site root), and asks the Gemini API to answer from those
 * excerpts only. The model is instructed to cite the story behind every
 * claim and to say plainly when the published records do not cover the
 * question.
 *
 * The Gemini key comes from the GEMINI_API_KEY environment variable,
 * set in the Vercel project settings. Without it the function answers
 * 503. Dependency free: Node runtime with global fetch.
 *
 * This file is deliberately CommonJS, like the Netlify version. The
 * project has no package.json setting "type": "module", so Vercel
 * treats .js files as CommonJS and compiles any ES module syntax down
 * to CommonJS. The previous version of this file used import
 * declarations, export default, and import.meta.url to locate
 * corpus.json; import.meta has no CommonJS equivalent, so the compiled
 * function died at load time with FUNCTION_INVOCATION_FAILED before the
 * handler ever ran. Plain require and module.exports load cleanly on
 * every Vercel Node version.
 */

let corpus = null;
try {
  corpus = require("./corpus.json");
} catch (e) {
  corpus = null;
}

const MODEL = "gemini-flash-latest";
const API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/" +
  MODEL +
  ":generateContent";
const MAX_QUESTION = 500;
const TOP_N = 4;
const CHAR_CAP = 24000;
const TITLE_WEIGHT = 5;

const STOPWORDS = new Set([
  "the", "and", "for", "are", "was", "were", "what", "when", "where",
  "who", "whom", "why", "how", "did", "does", "do", "is", "it", "in",
  "on", "of", "to", "a", "an", "about", "with", "from", "that", "this",
  "there", "their", "they", "them", "any", "has", "have", "had", "been",
  "were", "will", "would", "can", "could", "tell", "me", "please",
]);

const SYSTEM = [
  "You are the Ask the Records assistant for Atlas Gate Publishing, an independent news outlet in Springfield, Illinois.",
  "Answer the reader's question using ONLY the excerpts provided with the question. The excerpts come from stories Atlas Gate Publishing has published and the public records posted with those stories.",
  "Rules:",
  "1. For every fact you state, name the story it came from, using the story title given with the excerpt.",
  "2. If the excerpts do not answer the question, say plainly that the published records do not cover it, and suggest what kind of record might answer it.",
  "3. Never invent names, dates, numbers, or facts. Never use knowledge from outside the excerpts.",
  "4. Write plain and direct, in short paragraphs.",
  "5. End with a line that begins with the word Source: followed by the title or titles of the stories you used.",
].join("\n");

function terms(question) {
  const words = question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return [...new Set(words)];
}

function countOccurrences(haystack, needle) {
  let count = 0;
  let i = haystack.indexOf(needle);
  while (i !== -1) {
    count++;
    i = haystack.indexOf(needle, i + needle.length);
  }
  return count;
}

function pickExcerpts(question) {
  const ts = terms(question);
  if (ts.length === 0 || !corpus || !Array.isArray(corpus.excerpts)) return [];
  const scored = [];
  for (const ex of corpus.excerpts) {
    const title = ex.title.toLowerCase();
    const text = ex.text.toLowerCase();
    let score = 0;
    for (const t of ts) {
      score += countOccurrences(text, t);
      score += TITLE_WEIGHT * countOccurrences(title, t);
    }
    if (score > 0) scored.push({ ex, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const picked = [];
  let total = 0;
  for (const s of scored.slice(0, TOP_N)) {
    if (total + s.ex.text.length > CHAR_CAP && picked.length > 0) break;
    picked.push(s.ex);
    total += s.ex.text.length;
  }
  return picked;
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "This service takes POST requests only." });
  }

  let question = "";
  try {
    let body = req.body;
    if (typeof body === "string") {
      body = JSON.parse(body || "{}");
    } else if (body === undefined || body === null) {
      body = JSON.parse((await readRawBody(req)) || "{}");
    }
    question = typeof body.question === "string" ? body.question.trim() : "";
  } catch (e) {
    return res.status(400).json({ error: "The request was not valid JSON." });
  }
  if (question.length === 0) {
    return res.status(400).json({ error: "Ask a question first." });
  }
  if (question.length > MAX_QUESTION) {
    return res.status(400).json({
      error: "Keep the question under " + MAX_QUESTION + " characters.",
    });
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return res.status(503).json({
      error:
        "The Ask the Records service is not switched on yet. Please check back soon.",
    });
  }

  if (!corpus) {
    return res.status(500).json({
      error: "The records index is missing. Please try again later.",
    });
  }

  const picked = pickExcerpts(question);
  if (picked.length === 0) {
    return res.status(200).json({
      answer:
        "The published records do not cover that question. Nothing Atlas Gate Publishing has published speaks to it, and this service answers only from what has been published. A public records request to the agency involved would be the way to build that record.",
      sources: [],
    });
  }

  const excerptText = picked
    .map(
      (ex, i) =>
        "Excerpt " + (i + 1) + "\nStory: " + ex.title + "\nLink: " + ex.url + "\n\n" + ex.text
    )
    .join("\n\n----\n\n");

  const prompt =
    "Excerpts from Atlas Gate Publishing's published stories:\n\n" +
    excerptText +
    "\n\n----\n\nReader question: " +
    question;

  let answer = "";
  try {
    const apiRes = await fetch(API_URL + "?key=" + encodeURIComponent(key), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
      }),
    });
    if (!apiRes.ok) {
      return res.status(502).json({
        error: "The answering service returned an error. Please try again in a moment.",
      });
    }
    const data = await apiRes.json();
    const parts =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts;
    if (Array.isArray(parts)) {
      answer = parts.map((p) => p.text || "").join("").trim();
    }
    if (!answer) {
      return res.status(502).json({
        error: "The answering service sent back an empty answer. Please try again.",
      });
    }
  } catch (e) {
    return res.status(502).json({
      error: "The answering service could not be reached. Please try again in a moment.",
    });
  }

  const seen = new Set();
  const sources = [];
  for (const ex of picked) {
    if (!seen.has(ex.url)) {
      seen.add(ex.url);
      sources.push({ title: ex.title, url: ex.url });
    }
  }

  return res.status(200).json({ answer, sources });
}

module.exports = handler;
module.exports.default = handler;

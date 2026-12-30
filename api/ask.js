/*
 * Ask the Records: Vercel serverless function (live host).
 *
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
 * treats .js files as CommonJS. Plain require and module.exports load
 * cleanly on every Vercel Node version.
 *
 * December 22, 2026 update (speed and accuracy):
 * - Excerpt text is lowercased and indexed once at load, not on every
 *   request.
 * - Retrieval ranks by how many of the question's terms an excerpt
 *   covers, then by capped term frequency, with a title bonus and
 *   light stemming (plural and possessive variants). The old version
 *   ranked on raw occurrence counts alone, so one repeated word could
 *   outrank the excerpt that actually answered the question.
 * - Picks are spread across stories (at most two excerpts per story)
 *   and the prompt is capped near 9,000 characters instead of 24,000.
 * - Generation asks for a short answer (512 output tokens at most)
 *   with model thinking switched off where the model accepts it; if
 *   the API rejects that setting the request is retried without it.
 */

let corpus = null;
try {
  corpus = require("./corpus.json");
} catch (e) {
  corpus = null;
}

/* Pre-indexed excerpts: lowercase fields computed once at cold start. */
const INDEX = [];
if (corpus && Array.isArray(corpus.excerpts)) {
  for (const ex of corpus.excerpts) {
    INDEX.push({
      title: ex.title,
      url: ex.url,
      text: ex.text,
      titleLc: String(ex.title || "").toLowerCase(),
      textLc: String(ex.text || "").toLowerCase(),
    });
  }
}

/* Answering attempts, in order. The pinned Flash model with its
   thinking switched off is the fast path: this service only ever
   restates published excerpts, so hidden reasoning time is pure
   delay. If that model or setting is refused, fall back to the
   latest Flash with minimal thinking, then to a plain call. A
   refused setting fails fast, so the fallbacks cost little. */
const ATTEMPTS = [
  { model: "gemini-2.5-flash", thinkingConfig: { thinkingBudget: 0 } },
  { model: "gemini-flash-latest", thinkingConfig: { thinkingLevel: "minimal" } },
  { model: "gemini-flash-latest", thinkingConfig: null },
];

function apiUrl(model) {
  return (
    "https://generativelanguage.googleapis.com/v1beta/models/" +
    model +
    ":generateContent"
  );
}
const MAX_QUESTION = 500;
const TOP_N = 4;
const PER_STORY = 2;
const CHAR_CAP = 9000;
const TITLE_WEIGHT = 15;
const COVERAGE_WEIGHT = 1000;
const HIT_CAP = 8;

const STOPWORDS = new Set([
  "the", "and", "for", "are", "was", "were", "what", "when", "where",
  "who", "whom", "why", "how", "did", "does", "do", "is", "it", "in",
  "on", "of", "to", "a", "an", "about", "with", "from", "that", "this",
  "there", "their", "they", "them", "any", "has", "have", "had", "been",
  "will", "would", "can", "could", "tell", "me", "please", "say",
  "said", "says", "show", "give", "much", "many", "get", "got",
]);

const SYSTEM = [
  "You are the Ask the Records assistant for Atlas Gate Publishing, an independent news outlet in Springfield, Illinois.",
  "Answer the reader's question using ONLY the excerpts provided with the question. The excerpts come from stories Atlas Gate Publishing has published and the public records posted with those stories.",
  "Rules:",
  "1. Answer the question directly in the first sentence, then give the supporting detail.",
  "2. For every fact you state, name the story it came from, using the story title given with the excerpt.",
  "3. If the excerpts do not answer the question, say plainly that the published records do not cover it, and suggest what kind of record might answer it.",
  "4. Never invent names, dates, numbers, or facts. Never use knowledge from outside the excerpts.",
  "5. Write plain and direct, in short paragraphs. Keep the whole answer under 150 words unless the question cannot be answered in fewer.",
  "6. End with a line that begins with the word Source: followed by the title or titles of the stories you used.",
].join("\n");

/* Light stemming: a term matches its plural and singular forms too. */
function variants(word) {
  const out = new Set([word]);
  if (word.endsWith("ies") && word.length > 4) out.add(word.slice(0, -3) + "y");
  if (word.endsWith("es") && word.length > 4) out.add(word.slice(0, -2));
  if (word.endsWith("s") && word.length > 3) out.add(word.slice(0, -1));
  if (!word.endsWith("s")) out.add(word + "s");
  return [...out];
}

function terms(question) {
  const words = question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return [...new Set(words)].map((w) => ({ word: w, forms: variants(w) }));
}

/* Counts matches at a word start, so "amendment" also matches
   "amendments" but "night" does not match inside "tonight". */
function countOccurrences(haystack, needle) {
  let count = 0;
  let i = haystack.indexOf(needle);
  while (i !== -1) {
    if (i === 0 || !/[a-z0-9]/.test(haystack.charAt(i - 1))) count++;
    i = haystack.indexOf(needle, i + 1);
  }
  return count;
}

function pickExcerpts(question) {
  const ts = terms(question);
  if (ts.length === 0 || INDEX.length === 0) return [];
  const scored = [];
  for (const ex of INDEX) {
    let coverage = 0;
    let freq = 0;
    let titleHits = 0;
    for (const t of ts) {
      let hits = 0;
      let tHits = 0;
      for (const f of t.forms) {
        hits += countOccurrences(ex.textLc, f);
        tHits += countOccurrences(ex.titleLc, f);
      }
      if (hits > 0 || tHits > 0) coverage++;
      freq += Math.min(hits, HIT_CAP);
      titleHits += tHits;
    }
    if (coverage === 0) continue;
    const score =
      coverage * COVERAGE_WEIGHT + freq + titleHits * TITLE_WEIGHT;
    scored.push({ ex, score, coverage });
  }
  /* A multi-term question needs at least two of its terms in an
     excerpt before the excerpt counts as covering it; otherwise a
     stray shared word sends an unrelated question to the model. */
  const minCoverage = ts.length === 1 ? 1 : 2;
  const kept = scored.filter((s) => s.coverage >= minCoverage);
  kept.sort((a, b) => b.score - a.score);

  const picked = [];
  const perStory = new Map();
  let total = 0;
  for (const s of kept) {
    if (picked.length >= TOP_N) break;
    const n = perStory.get(s.ex.url) || 0;
    if (n >= PER_STORY) continue;
    if (total + s.ex.text.length > CHAR_CAP && picked.length > 0) continue;
    perStory.set(s.ex.url, n + 1);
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

/* One answering attempt, capped at 25 seconds so a stalled call
   cannot hang the service. A 429 means the key is rate limited;
   retrying other models on the same key only makes that worse, so
   the caller stops there. */
async function callGemini(key, prompt) {
  let last = null;
  for (const attempt of ATTEMPTS) {
    const generationConfig = {
      temperature: 0.2,
      maxOutputTokens: 1024,
    };
    if (attempt.thinkingConfig) {
      generationConfig.thinkingConfig = attempt.thinkingConfig;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const apiRes = await fetch(
        apiUrl(attempt.model) + "?key=" + encodeURIComponent(key),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: SYSTEM }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig,
          }),
          signal: controller.signal,
        }
      );
      if (apiRes.ok) return { res: apiRes, status: 200, servedBy: attempt.model };
      last = { res: apiRes, status: apiRes.status };
      if (apiRes.status === 429) break;
    } catch (e) {
      last = { res: null, status: "timeout" };
    } finally {
      clearTimeout(timer);
    }
  }
  return last;
}

/* December 30, 2026: the site is moving to GitHub Pages while this
   function stays on Vercel under ask.atlasgatepublishing.com, so the
   widget now calls it across origins. CORS below admits the site's
   own two origins only; every other origin gets no header and the
   browser blocks the read. */
const ALLOWED_ORIGINS = new Set([
  "https://www.atlasgatepublishing.com",
  "https://atlasgatepublishing.com",
]);

async function handler(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "86400");
    return res.status(204).end();
  }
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

  if (INDEX.length === 0) {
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
  let servedBy = "";
  try {
    const outcome = await callGemini(key, prompt);
    if (outcome && outcome.servedBy) servedBy = outcome.servedBy;
    if (!outcome || !outcome.res || !outcome.res.ok) {
      return res.status(502).json({
        error: "The answering service returned an error. Please try again in a moment.",
        detail: outcome ? String(outcome.status) : "no response",
      });
    }
    const data = await outcome.res.json();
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

  return res.status(200).json({ answer, sources, served_by: servedBy });
}

module.exports = handler;
module.exports.default = handler;
module.exports.pickExcerpts = pickExcerpts;

#!/usr/bin/env node
/*
 * build-ask-corpus.js
 *
 * Builds corpus.json for the Ask the Records service, in two places:
 * netlify/functions/corpus.json (live host) and api/corpus.json (Vercel
 * standby port). Both copies are identical.
 * Reads the 14 story pages in this folder, pulls the readable text out of
 * each page's <article> element (headline plus body, with scripts, styles,
 * the listen bar, navigation, and footer left out), and cuts each story
 * into excerpts of roughly 2,500 characters. Each excerpt carries the
 * story title and its public URL so the answering function can cite it.
 *
 * Dependency free. Run from the website folder:  node build-ask-corpus.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const OUT_DIRS = [
  path.join(ROOT, "netlify", "functions"),
  path.join(ROOT, "api"),
];
const BASE = "https://www.atlasgatepublishing.com/";
const CHUNK = 2500;

function decodeEntities(s) {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function articleText(html) {
  const start = html.indexOf("<article");
  const end = html.lastIndexOf("</article>");
  if (start === -1 || end === -1 || end <= start) return "";
  let body = html.slice(start, end);

  // Drop scripted and styled blocks outright.
  body = body.replace(/<script[\s\S]*?<\/script>/gi, " ");
  body = body.replace(/<style[\s\S]*?<\/style>/gi, " ");

  // Drop the listen bar (player labels are not story text). The bar is a
  // flat div, so a non-greedy match to its closing tag is safe here.
  body = body.replace(/<div class="listenbar"[\s\S]*?<\/div>/gi, " ");

  // Block level tags become paragraph breaks before tags are stripped.
  body = body.replace(/<\/(p|h1|h2|h3|h4|li|blockquote|figcaption|div|section)>/gi, "\n\n");
  body = body.replace(/<br\s*\/?>/gi, "\n");
  body = body.replace(/<[^>]+>/g, " ");
  body = decodeEntities(body);

  // Tidy: collapse runs of spaces, trim each paragraph, drop empties.
  const paras = body
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 0);
  return paras;
}

function chunkParagraphs(paras, limit) {
  const chunks = [];
  let current = "";
  const push = () => {
    if (current.trim().length > 0) chunks.push(current.trim());
    current = "";
  };
  for (const para of paras) {
    if (para.length > limit) {
      // A single paragraph longer than the limit: close the open chunk,
      // then hard split this paragraph at word boundaries.
      push();
      let rest = para;
      while (rest.length > limit) {
        let cut = rest.lastIndexOf(" ", limit);
        if (cut < limit * 0.5) cut = limit;
        chunks.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
      }
      current = rest;
      continue;
    }
    if (current.length > 0 && current.length + 2 + para.length > limit) push();
    current = current.length > 0 ? current + "\n\n" + para : para;
  }
  push();
  return chunks;
}

function main() {
  const files = fs
    .readdirSync(ROOT)
    .filter((f) => /^story-.*\.html$/.test(f))
    .sort();

  const excerpts = [];
  let totalChars = 0;

  for (const file of files) {
    const html = fs.readFileSync(path.join(ROOT, file), "utf8");
    const titleMatch = html.match(/<h1 class="headline">([\s\S]*?)<\/h1>/);
    const title = titleMatch
      ? decodeEntities(titleMatch[1].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim()
      : file;
    const paras = articleText(html);
    const chunks = chunkParagraphs(paras, CHUNK);
    for (const text of chunks) {
      excerpts.push({ title, url: BASE + file, text });
      totalChars += text.length;
    }
    console.log(file + ": " + chunks.length + " excerpts");
  }

  const corpus = {
    generated: new Date().toISOString(),
    source: "Atlas Gate Publishing published story pages",
    count: excerpts.length,
    excerpts,
  };
  const jsonText = JSON.stringify(corpus, null, 1) + "\n";

  const outFiles = OUT_DIRS.map((dir) => {
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, "corpus.json");
    fs.writeFileSync(file, jsonText, "utf8");
    return file;
  });

  const bytes = fs.statSync(outFiles[0]).size;
  console.log("");
  console.log("Stories: " + files.length);
  console.log("Excerpts: " + excerpts.length);
  console.log("Corpus text characters: " + totalChars);
  console.log("corpus.json bytes: " + bytes);
  for (const file of outFiles) console.log("Wrote " + file);
}

main();

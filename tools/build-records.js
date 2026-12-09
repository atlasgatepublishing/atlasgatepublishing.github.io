#!/usr/bin/env node
/*
 * Records pipeline generator for Atlas Gate Publishing.
 *
 * Reads records-manifest.json, the single source for the site's records
 * listings, and regenerates:
 *   - the Records Library listing on records.html, between the
 *     RECORDS-GENERATED library markers;
 *   - the records section of each story page that carries one, between
 *     the RECORDS-GENERATED story markers;
 *   - assets/records-counts.json, the totals the records tracker and
 *     the agency scoreboard will read.
 *
 * List items seeded from the published pages are stored in the manifest
 * as verbatim HTML and are reprinted exactly. An item added by hand as
 * { "file": "assets/records/example.pdf" } is rendered from that
 * record's caption, date, and issuer fields in the library's house
 * style. See records-pipeline.md for how a new record is filed.
 *
 * The generator refuses to run, writes nothing, and says why when:
 *   - a manifest entry names a file that does not exist;
 *   - a list item links a file that has no manifest entry;
 *   - a manifest entry is not listed anywhere and is not marked
 *     inlineOnly;
 *   - a page that should carry a generated section is missing its
 *     markers.
 *
 * Dependency free. Run from anywhere: node tools/build-records.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const MANIFEST_PATH = path.join(ROOT, 'records-manifest.json');
const COUNTS_PATH = path.join(ROOT, 'assets', 'records-counts.json');
const BEGIN_LIB = '<!-- RECORDS-GENERATED:BEGIN library -->';
const END_LIB = '<!-- RECORDS-GENERATED:END library -->';
const BEGIN_STORY = '<!-- RECORDS-GENERATED:BEGIN story -->';
const END_STORY = '<!-- RECORDS-GENERATED:END story -->';

function fail(message) {
  console.error('build-records: ' + message);
  process.exit(1);
}

function readText(p) {
  return fs.readFileSync(p, 'utf8');
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December',
];

function longDate(date) {
  if (!date) return '';
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (m) return MONTH_NAMES[Number(m[2]) - 1] + ' ' + Number(m[3]) + ', ' + m[1];
  m = /^(\d{4})-(\d{2})$/.exec(date);
  if (m) return MONTH_NAMES[Number(m[2]) - 1] + ' ' + m[1];
  m = /^FY(\d{4})$/.exec(date);
  if (m) return 'fiscal ' + m[1];
  return date;
}

const TYPE_LABELS = {
  pdf: 'PDF',
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  md: 'email export',
  txt: 'text file',
  csv: 'CSV',
  doc: 'Word document',
  docx: 'Word document',
  xls: 'spreadsheet',
  xlsx: 'spreadsheet',
  html: 'web page',
};

function typeLabel(file) {
  const m = /\.([a-z0-9]+)$/i.exec(file);
  if (!m) return '';
  return TYPE_LABELS[m[1].toLowerCase()] || '';
}

/* Render one list item. Verbatim items print exactly as stored. A
 * { file } item is rendered from the record's own fields. */
function renderItem(item, recordsByFile) {
  if (typeof item === 'string') return item;
  if (typeof item.html === 'string') return item.html;
  if (typeof item.file === 'string') {
    const rec = recordsByFile[item.file];
    const t = typeLabel(item.file);
    /* Seeded captions are full item texts and can end with the file
     * type in parentheses and a period. Strip both so the rendered
     * item does not carry the ending twice. */
    let linkText = String(rec.caption).replace(/\.\s*$/, '');
    if (t && linkText.endsWith(' (' + t + ')')) {
      linkText = linkText.slice(0, linkText.length - t.length - 3);
    }
    let out = '<li><a href="' + item.file + '">' + escapeHtml(linkText) + '</a>';
    const d = longDate(rec.date);
    if (d) out += ', ' + escapeHtml(d);
    if (rec.issuer) out += ', ' + escapeHtml(rec.issuer);
    if (t) out += ' (' + t + ')';
    out += '.</li>';
    return out;
  }
  fail('a list item is neither verbatim html nor a file reference: ' + JSON.stringify(item));
  return '';
}

function renderElement(el, recordsByFile) {
  if (typeof el.html === 'string') return el.html;
  if (Array.isArray(el.list)) {
    const items = el.list.map((item) => renderItem(item, recordsByFile));
    return '<ul class="records-list">\n' + items.join('\n') + '\n</ul>';
  }
  fail('a manifest element is neither html nor a list: ' + JSON.stringify(el).slice(0, 120));
  return '';
}

function renderElements(elements, recordsByFile) {
  return elements
    .map((el, i) => (i === 0 ? '' : typeof el.before === 'string' ? el.before : '\n') +
      renderElement(el, recordsByFile))
    .join('');
}

function replaceRegion(pageText, beginMarker, endMarker, rendered, pageName) {
  const lines = pageText.split('\n');
  const begins = [];
  const ends = [];
  lines.forEach((line, i) => {
    if (line === beginMarker) begins.push(i);
    if (line === endMarker) ends.push(i);
  });
  if (begins.length !== 1 || ends.length !== 1 || ends[0] < begins[0]) {
    fail(pageName + ': expected exactly one generated region between the markers "' +
      beginMarker + '" and "' + endMarker + '", found ' + begins.length +
      ' begin and ' + ends.length + ' end markers');
  }
  const out = lines.slice(0, begins[0] + 1)
    .concat(rendered.split('\n'))
    .concat(lines.slice(ends[0]));
  return out.join('\n');
}

function filesInElements(elements) {
  const found = [];
  for (const el of elements || []) {
    for (const item of el.list || []) {
      const html = typeof item === 'string' ? item : item.html;
      if (typeof html === 'string') {
        const matches = html.match(/href="(assets\/records\/[^"]+)"/g) || [];
        for (const mm of matches) found.push(mm.slice('href="'.length, -1));
      } else if (typeof item.file === 'string') {
        found.push(item.file);
      }
    }
  }
  return found;
}

function main() {
  let manifest;
  try {
    manifest = JSON.parse(readText(MANIFEST_PATH));
  } catch (e) {
    fail('records-manifest.json does not parse: ' + e.message);
  }
  if (!Array.isArray(manifest.stories) || !Array.isArray(manifest.records)) {
    fail('records-manifest.json must carry stories and records arrays');
  }

  const recordsByFile = {};
  for (const rec of manifest.records) {
    if (!rec.file) fail('a manifest record has no file field');
    if (recordsByFile[rec.file]) fail('duplicate manifest entry for ' + rec.file);
    recordsByFile[rec.file] = rec;
    if (!fs.existsSync(path.join(ROOT, rec.file))) {
      fail('manifest entry names a file that does not exist: ' + rec.file);
    }
  }

  /* Every file a list item links must have a manifest entry, and every
   * manifest entry must be listed somewhere or marked inlineOnly. */
  const referenced = new Set();
  for (const story of manifest.stories) {
    for (const f of filesInElements(story.elements)) referenced.add(f);
    for (const f of filesInElements(story.storyElements)) referenced.add(f);
  }
  for (const f of referenced) {
    if (!recordsByFile[f]) {
      fail('a list item links ' + f + ', which has no manifest entry');
    }
  }
  for (const rec of manifest.records) {
    if (referenced.has(rec.file)) continue;
    if (rec.inlineOnly === true) {
      /* An inlineOnly record is referenced as an image or an inline
       * link on some page of the site (story art, a story page
       * exhibit), never in a records list. It must be referenced
       * somewhere, or it is an orphan entry. */
      const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
      const used = pages.some((p) => readText(path.join(ROOT, p)).includes(rec.file));
      if (!used) {
        fail('inlineOnly record ' + rec.file + ' is not referenced on any page of the site');
      }
      continue;
    }
    fail('manifest entry ' + rec.file + ' is not listed in any records list; ' +
      'add it to a list in the manifest or mark it inlineOnly');
  }

  /* Render everything in memory first; nothing is written until every
   * page has rendered and every marker check has passed. */
  const writes = [];

  const allElements = [];
  for (const story of manifest.stories) allElements.push(...story.elements);
  const libraryRendered = renderElements(allElements, recordsByFile);
  const recordsPage = readText(path.join(ROOT, 'records.html'));
  writes.push({
    path: path.join(ROOT, 'records.html'),
    text: replaceRegion(recordsPage, BEGIN_LIB, END_LIB, libraryRendered, 'records.html'),
  });

  for (const story of manifest.stories) {
    if (!Array.isArray(story.storyElements)) continue;
    const pagePath = path.join(ROOT, story.page);
    const pageText = readText(pagePath);
    const rendered = renderElements(story.storyElements, recordsByFile);
    writes.push({
      path: pagePath,
      text: replaceRegion(pageText, BEGIN_STORY, END_STORY, rendered, story.page),
    });
  }

  /* Counts for the tracker and the scoreboard. Totals cover the
   * records listed in the library; image only references are counted
   * apart, because they are story art, not listed records. */
  const listed = manifest.records.filter((r) => r.inlineOnly !== true);
  const byAgency = {};
  const byStory = {};
  for (const rec of listed) {
    if (rec.agency) byAgency[rec.agency] = (byAgency[rec.agency] || 0) + 1;
    if (rec.story) byStory[rec.story] = (byStory[rec.story] || 0) + 1;
  }
  const listedByStory = {};
  for (const story of manifest.stories) {
    listedByStory[story.page] = new Set(filesInElements(story.elements)).size;
  }
  const sortObj = (obj) => {
    const out = {};
    for (const k of Object.keys(obj).sort()) out[k] = obj[k];
    return out;
  };
  const counts = {
    total: listed.length,
    byAgency: sortObj(byAgency),
    byStory: sortObj(byStory),
    listedByStory: sortObj(listedByStory),
    inlineOnly: manifest.records.length - listed.length,
    manifestRecords: manifest.records.length,
  };
  writes.push({ path: COUNTS_PATH, text: JSON.stringify(counts, null, 1) + '\n' });

  for (const w of writes) {
    fs.writeFileSync(w.path, w.text);
  }
  console.log('build-records: regenerated ' + writes.length + ' files; ' +
    counts.total + ' records listed, ' + counts.manifestRecords + ' manifest entries.');
}

main();

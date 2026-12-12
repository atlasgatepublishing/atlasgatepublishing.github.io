/* Atlas Gate Publishing: filing packet assembler, December 10, 2026.
   Companion module to the Law page builders (assets/request-builder.js
   and assets/request-builder-oma.js). This file is the packet engine
   only. The builders own their forms and their letters; this module
   owns the exhibits and the ZIP.

   What it does: a reader adds their own files into ordered exhibit
   slots (the request as sent, the body's response, the correspondence
   including emails and screenshots of emails, then supporting
   documents). The module assembles one ZIP holding the filing letter
   the builder passes in, a generated exhibit index, and the exhibit
   files themselves, byte for byte as the reader supplied them, renamed
   to the exhibit pattern. The index maps every packet name back to the
   reader's original filename and carries the reader's own one line
   description of what each exhibit shows, so the packet could be
   handed to a court as it stands.

   Privacy, hard requirement: everything happens in the reader's own
   browser. This module makes no network calls, uploads nothing, sends
   nothing, and stores nothing. Files live in memory only while the
   packet is being built and are gone when the page closes.

   Between intake and the ZIP sits a review. The module reads what it
   honestly can: text bearing files directly; PDFs and images by OCR
   that also runs on the reader's own device, using the libraries
   vendored on this site under assets/vendor/ (pdf.js and Tesseract.js,
   the same vendored builds the intake reader on this page uses, so the
   two readers stand or fall together), loaded lazily only when a
   review reaches a file that needs them, never on page load. What cannot be read is taken on the
   reader's description, and the findings say which is which. The
   review checks the packet against what the filing needs, checks the
   letter against the paper, and records skips and acknowledgments on
   the exhibit index. The packet panel this module powers is an
   option, never a requirement: the letter stands complete on its own
   whether or not a packet is ever built.

   The ZIP writer is written here, in full, with no external library
   and no CDN. Entries are stored, not compressed; records, PDFs, and
   images barely compress, and stored entries keep the writer small,
   exact, and verifiable with any standard unzip tool. CRC32 is the
   standard ZIP checksum, implemented below. The archive is built from
   parts and handed back as one Blob assembled from those parts, never
   as one giant string, so a packet of at least 200 MB assembles
   without corrupting.

   API summary (full contract in the packet integration notes):
     var packet = AtlasGatePacket.create(options);
       (options.slots, when given, replaces the track's default slot
       list; the parent uses it to seed one request and response slot
       per request on a multi request FOIA filing, in the letter's
       own exhibit order.)
     packet.setFilingInfo({ title, requester, body, dates });
     packet.setLetter({ text, html });
     packet.addExhibit({ kind, heading, slug, description });
     packet.addFile(exhibitId, fileOrBlob, originalName);
     packet.removeFile(exhibitId, fileId);
     packet.removeExhibit(exhibitId);
     packet.moveExhibit(exhibitId, newIndex);
     packet.setDescription(exhibitId, text);
     packet.exhibits(); packet.warnings(); packet.buildIndexText();
     packet.build() -> Promise resolving to { blob, warnings, indexText, entries }
   In Node (tests only) buildParts() resolves to the ordered array of
   byte parts instead of a Blob. */
(function () {
  'use strict';

  var root = (typeof window !== 'undefined') ? window
    : (typeof globalThis !== 'undefined') ? globalThis : this;

  /* ---------------- small utilities ---------------- */

  var _idCounter = 0;
  function nextId(prefix) {
    _idCounter += 1;
    return prefix + '-' + _idCounter + '-' + Date.now().toString(36);
  }

  var _encoder = (typeof TextEncoder !== 'undefined') ? new TextEncoder() : null;
  function utf8(str) {
    if (_encoder) return _encoder.encode(str);
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) { out.push(c); }
      else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f)); }
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var cp = 0x10000 + ((c - 0xd800) << 10) + (str.charCodeAt(i + 1) - 0xdc00);
        i += 1;
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f),
                 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f)); }
    }
    return new Uint8Array(out);
  }

  function isBlobLike(x) {
    return x && typeof x === 'object' && typeof x.slice === 'function'
      && typeof x.size === 'number' && typeof x.arrayBuffer === 'function';
  }

  /* A data source is anything the writer can measure and read in
     chunks: a string, a Uint8Array (Buffer included), or a Blob/File. */
  function sourceSize(src) {
    if (typeof src === 'string') return utf8(src).length;
    if (src instanceof Uint8Array) return src.length;
    if (isBlobLike(src)) return src.size;
    throw new Error('AtlasGatePacket: unsupported file data type.');
  }

  function forEachChunk(src, cb) {
    if (typeof src === 'string') { cb(utf8(src)); return Promise.resolve(); }
    if (src instanceof Uint8Array) {
      var CH = 1024 * 1024, off = 0;
      while (off < src.length) {
        cb(src.subarray(off, Math.min(off + CH, src.length)));
        off += CH;
      }
      return Promise.resolve();
    }
    if (isBlobLike(src)) {
      var size = src.size, o = 0, step = 1024 * 1024;
      function next() {
        if (o >= size) return Promise.resolve();
        var end = Math.min(o + step, size);
        return src.slice(o, end).arrayBuffer().then(function (buf) {
          cb(new Uint8Array(buf));
          o = end;
          return next();
        });
      }
      return next();
    }
    return Promise.reject(new Error('AtlasGatePacket: unsupported file data type.'));
  }

  /* ---------------- CRC32 (standard ZIP checksum) ---------------- */

  var CRC_TABLE = (function () {
    var table = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32Update(crc, chunk) {
    var c = crc;
    for (var i = 0; i < chunk.length; i++) {
      c = CRC_TABLE[(c ^ chunk[i]) & 0xff] ^ (c >>> 8);
    }
    return c;
  }
  function crc32Of(src) {
    var crc = 0xffffffff;
    return forEachChunk(src, function (chunk) { crc = crc32Update(crc, chunk); })
      .then(function () { return (crc ^ 0xffffffff) >>> 0; });
  }

  /* ---------------- ZIP writer ----------------
     Stored entries only (method 0). Classic ZIP structures; a packet
     is capped by warning, not by format, well under the 4 GB classic
     limit. Filenames are written as UTF-8 with flag bit 11 set. */

  function dosDateTime(d) {
    if (!(d instanceof Date) || isNaN(d.getTime())) d = new Date();
    var year = Math.max(1980, d.getFullYear());
    var dosTime = ((d.getHours() & 0x1f) << 11) | ((d.getMinutes() & 0x3f) << 5)
      | ((Math.floor(d.getSeconds() / 2)) & 0x1f);
    var dosDate = (((year - 1980) & 0x7f) << 9) | (((d.getMonth() + 1) & 0x0f) << 5)
      | (d.getDate() & 0x1f);
    return { time: dosTime, date: dosDate };
  }

  function u16(n) { var b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, n, true); return b; }
  function u32(n) { var b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n >>> 0, true); return b; }
  function joinBytes(list) {
    var total = 0, i;
    for (i = 0; i < list.length; i++) total += list[i].length;
    var out = new Uint8Array(total), off = 0;
    for (i = 0; i < list.length; i++) { out.set(list[i], off); off += list[i].length; }
    return out;
  }

  /* entries: [{ name, source, date }] in the exact order they should
     appear in the archive. Resolves to { parts, size, records } where
     parts mixes Uint8Array headers with the original Blob objects for
     file data, so nothing large is ever copied into one buffer. In
     Node, sources are Uint8Arrays and every part is a Uint8Array. */
  function buildZipParts(entries) {
    var parts = [];
    var records = [];
    var offset = 0;
    var chain = Promise.resolve();

    entries.forEach(function (entry) {
      chain = chain.then(function () {
        return crc32Of(entry.source).then(function (crc) {
          var size = sourceSize(entry.source);
          var nameBytes = utf8(entry.name);
          var dt = dosDateTime(entry.date || new Date());
          var local = joinBytes([
            u32(0x04034b50),       /* local file header signature */
            u16(20),               /* version needed */
            u16(0x0800),           /* flag: UTF-8 filenames */
            u16(0),                /* method 0, stored */
            u16(dt.time), u16(dt.date),
            u32(crc), u32(size), u32(size),
            u16(nameBytes.length), u16(0),
            nameBytes
          ]);
          records.push({
            name: entry.name, nameBytes: nameBytes, crc: crc,
            size: size, offset: offset, time: dt.time, date: dt.date
          });
          parts.push(local);
          offset += local.length;
          if (typeof entry.source === 'string') {
            parts.push(utf8(entry.source));
          } else {
            parts.push(entry.source);
          }
          offset += size;
        });
      });
    });

    return chain.then(function () {
      var cdStart = offset;
      records.forEach(function (r) {
        var central = joinBytes([
          u32(0x02014b50),         /* central directory signature */
          u16(20),                 /* version made by */
          u16(20),                 /* version needed */
          u16(0x0800), u16(0),
          u16(r.time), u16(r.date),
          u32(r.crc), u32(r.size), u32(r.size),
          u16(r.nameBytes.length),
          u16(0), u16(0),          /* extra, comment lengths */
          u16(0), u16(0),          /* disk number, internal attrs */
          u32(0),                  /* external attrs */
          u32(r.offset),
          r.nameBytes
        ]);
        parts.push(central);
        offset += central.length;
      });
      var cdSize = offset - cdStart;
      parts.push(joinBytes([
        u32(0x06054b50),           /* end of central directory */
        u16(0), u16(0),
        u16(records.length), u16(records.length),
        u32(cdSize), u32(cdStart),
        u16(0)
      ]));
      return { parts: parts, size: offset + 22, records: records };
    });
  }

  /* ---------------- exhibit letters and packet names ---------------- */

  function exhibitLetter(index) {
    var s = '', n = index;
    do { s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0);
    return s;
  }

  function sanitizeSlug(text, fallback) {
    var s = String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '');
    return s || fallback || 'exhibit';
  }

  function trueExtension(name) {
    var m = /\.([A-Za-z0-9]{1,10})$/.exec(String(name || '').trim());
    return m ? '.' + m[1].toLowerCase() : '';
  }

  var FILE_WARN_BYTES = 50 * 1024 * 1024;    /* one file over 50 MB */
  var PACKET_WARN_BYTES = 200 * 1024 * 1024; /* whole packet over 200 MB */

  var DEFAULT_SLOTS = {
    foia: [
      { kind: 'request', heading: 'The request as sent', slug: 'request-as-sent',
        description: 'The request as sent, with its proof of sending.' },
      { kind: 'response', heading: "The body's response", slug: 'body-response',
        description: "The body's response, designation, or denial letter." },
      { kind: 'correspondence', heading: 'Correspondence', slug: 'correspondence',
        description: 'Emails and other correspondence, including screenshots of emails.' },
      { kind: 'supporting', heading: 'Supporting documents', slug: 'supporting-documents',
        description: 'Supporting documents and screenshots.' }
    ],
    oma: [
      { kind: 'notice', heading: 'The meeting notice and agenda', slug: 'notice-and-agenda',
        description: 'The meeting notice and agenda, or the record of their absence.' },
      { kind: 'minutes', heading: 'The minutes', slug: 'minutes',
        description: 'The minutes of the meeting, or the record of their absence.' },
      { kind: 'recording', heading: 'The recording or notes', slug: 'recording-or-notes',
        description: 'The meeting recording, or the notes taken of the meeting.' },
      { kind: 'correspondence', heading: 'Correspondence', slug: 'correspondence',
        description: 'Correspondence, including any prior letter to the body and screenshots of emails.' },
      { kind: 'supporting', heading: 'Supporting documents', slug: 'supporting-documents',
        description: 'Supporting documents and screenshots.' }
    ]
  };

  /* Plain words for the guided walk, per slot kind: what belongs in
     the slot and where a person usually finds it. */
  var GUIDE_PROMPTS = {
    foia: {
      request: 'Your request as you sent it. If you emailed it, the email you sent counts, headers and all: save it from your Sent folder. If you mailed it on paper, a copy or a clear photo of what went in the envelope. Your proof of sending goes here too: the sent mail receipt, the certified mail receipt, or the delivery confirmation.',
      response: "The body's answer: the denial letter, the designation letter, or the extension letter, whichever came. It arrived by mail or by email from the body's FOIA officer. If the body never answered, skip this step and say so; a silence case is proved by dates, not by a letter that does not exist.",
      correspondence: 'Every email and letter between you and the body after the request: your follow ups and their replies. Screenshots of emails count and live in your photos; emails themselves can be saved out of your mailbox with their headers.',
      supporting: 'Anything else that backs up the filing: receipts, screenshots, your own dated notes, and any records the body already gave you.'
    },
    oma: {
      notice: "The meeting notice and the agenda. They were posted at the body's building and usually on its website; a screenshot or a saved copy counts. If none was ever posted, skip this step and say so, because that absence is part of the complaint.",
      minutes: 'The minutes of the meeting. The body keeps them and owes them on request. If they were never kept or never provided, skip this step and say so.',
      recording: 'The meeting recording if one exists, or your own notes of the meeting with the date on them.',
      correspondence: 'Any letter or email between you and the body about the meeting, including any letter you sent the body before filing. Screenshots of emails count.',
      supporting: 'Anything else that backs up the filing: photographs of the posted notice, screenshots of the website, your own dated notes.'
    }
  };

  /* ---------------- session ---------------- */

  function create(options) {
    options = options || {};
    var track = (options.track === 'oma') ? 'oma' : 'foia';
    var session = {
      track: track,
      filingInfo: options.filingInfo || {},
      letter: options.letter || {},
      exhibits: [],
      acknowledgments: {},
      skips: {},
      letterVersion: 'as-generated',
      letterDate: null,
      ocrProvider: options.ocrProvider || null,
      vendorBase: options.vendorBase || null,
      version: 0,
      _reviewCache: null
    };

    function bump() { session.version += 1; session._reviewCache = null; }

    function findExhibit(id) {
      for (var i = 0; i < session.exhibits.length; i++) {
        if (session.exhibits[i].id === id) return session.exhibits[i];
      }
      return null;
    }

    /* Exhibits that will actually ship, in order: a slot with no
       files is not an exhibit in the packet. */
    function shippedExhibits() {
      return session.exhibits.filter(function (e) { return e.files.length > 0; });
    }
    /* Lettering is anchored to the filing letter's own exhibit
       scheme, never renumbered around empty slots: the request slots
       and response slots take their letters by their order among the
       request and response slots (a single request is Exhibit A, its
       response Exhibit B; further pairs run C and D, and so on),
       whether or not a given slot was filled. Correspondence,
       supporting, and reader added exhibits take the following
       letters in filing order, counting only exhibits that ship, so
       a packet holding only the response and one supporting document
       letters them B and C, matching the letter that cites them. */
    function letterIndexOf(exhibit) {
      var slots = session.exhibits, i, e, anchored = 0;
      for (i = 0; i < slots.length; i++) {
        if (slots[i].kind === 'request' || slots[i].kind === 'response') anchored++;
      }
      if (exhibit.kind === 'request' || exhibit.kind === 'response') {
        var idx = 0;
        for (i = 0; i < slots.length; i++) {
          e = slots[i];
          if (e.kind !== 'request' && e.kind !== 'response') continue;
          if (e.id === exhibit.id) return idx;
          idx++;
        }
        return null;
      }
      var n = anchored;
      for (i = 0; i < slots.length; i++) {
        e = slots[i];
        if (e.kind === 'request' || e.kind === 'response') continue;
        if (!e.files.length) continue;
        if (e.id === exhibit.id) return n;
        n++;
      }
      return null;
    }
    function letterOf(exhibit) {
      var idx = letterIndexOf(exhibit);
      return idx === null ? null : exhibitLetter(idx);
    }
    /* The letter the guided walk shows for a slot: the anchored
       letter for a request or response slot even while it stands
       empty, and a letter for any other slot only once it ships. */
    function stepLetterOf(exhibit) {
      if (exhibit.kind === 'request' || exhibit.kind === 'response') return letterOf(exhibit);
      return exhibit.files.length ? letterOf(exhibit) : null;
    }
    function packetNameFor(exhibit, fileRec) {
      var letter = letterOf(exhibit);
      var base = 'Exhibit-' + letter + '-' + exhibit.slug;
      if (exhibit.files.length > 1) {
        base += '-' + (exhibit.files.indexOf(fileRec) + 1);
      }
      return base + trueExtension(fileRec.name);
    }

    var api = {
      track: track,

      setFilingInfo: function (info) { session.filingInfo = info || {}; bump(); return api; },
      setLetter: function (letter) {
        session.letter = letter || {};
        if (letter && letter.version) session.letterVersion = letter.version;
        session.letterDate = (letter && letter.date) || new Date().toISOString().slice(0, 10);
        bump();
        return api;
      },
      /* The parent calls this when the reader takes the corrections
         the letter check offered and the builder regenerates. */
      markLetterCorrected: function () {
        session.letterVersion = 'corrected';
        session.letterDate = new Date().toISOString().slice(0, 10);
        bump();
        return api;
      },
      letterVersion: function () {
        return { version: session.letterVersion, date: session.letterDate };
      },
      setOcrProvider: function (fn) { session.ocrProvider = fn || null; bump(); return api; },
      setReviewContext: function (ctx) { session.reviewContext = ctx || {}; bump(); return api; },

      addExhibit: function (spec) {
        spec = spec || {};
        var ex = {
          id: nextId('exhibit'),
          kind: spec.kind || 'supporting',
          heading: spec.heading || 'Supporting documents',
          slug: sanitizeSlug(spec.slug || spec.heading, 'exhibit'),
          description: spec.description || '',
          files: []
        };
        session.exhibits.push(ex);
        bump();
        return ex.id;
      },

      addFile: function (exhibitId, data, originalName) {
        var ex = findExhibit(exhibitId);
        if (!ex) throw new Error('AtlasGatePacket: no such exhibit.');
        var name = originalName || (data && data.name) || 'unnamed-file';
        var rec = { id: nextId('file'), name: String(name), source: data, size: sourceSize(data) };
        ex.files.push(rec);
        bump();
        return rec.id;
      },

      removeFile: function (exhibitId, fileId) {
        var ex = findExhibit(exhibitId);
        if (!ex) return false;
        var before = ex.files.length;
        ex.files = ex.files.filter(function (f) { return f.id !== fileId; });
        if (ex.files.length !== before) { bump(); return true; }
        return false;
      },

      removeExhibit: function (exhibitId) {
        var before = session.exhibits.length;
        session.exhibits = session.exhibits.filter(function (e) { return e.id !== exhibitId; });
        if (session.exhibits.length !== before) { bump(); return true; }
        return false;
      },

      moveExhibit: function (exhibitId, newIndex) {
        var from = -1, i;
        for (i = 0; i < session.exhibits.length; i++) {
          if (session.exhibits[i].id === exhibitId) from = i;
        }
        if (from < 0) return false;
        var item = session.exhibits.splice(from, 1)[0];
        var to = Math.max(0, Math.min(newIndex, session.exhibits.length));
        session.exhibits.splice(to, 0, item);
        bump();
        return true;
      },

      setDescription: function (exhibitId, text) {
        var ex = findExhibit(exhibitId);
        if (!ex) return false;
        ex.description = String(text || '');
        bump();
        return true;
      },

      /* The guided walk: the reader may leave a slot out entirely,
         with a stated reason. The skip satisfies the matching
         requirement as a statement and is recorded on the index. A
         slot that holds files is never treated as skipped. */
      skipExhibit: function (exhibitId, reason) {
        var ex = findExhibit(exhibitId);
        if (!ex) return false;
        session.skips[exhibitId] = String(reason || 'no reason given');
        bump();
        return true;
      },
      unskipExhibit: function (exhibitId) {
        if (session.skips[exhibitId]) { delete session.skips[exhibitId]; bump(); return true; }
        return false;
      },

      /* The walk itself, one step per slot in filing order, each with
         the plain words the panel shows: what belongs there and where
         a person usually finds it. */
      guideSteps: function () {
        var prompts = GUIDE_PROMPTS[track] || {};
        return session.exhibits.map(function (ex, i) {
          return {
            step: i + 1,
            exhibitId: ex.id,
            kind: ex.kind,
            heading: ex.heading,
            letter: stepLetterOf(ex),
            prompt: prompts[ex.kind] || prompts.supporting || '',
            fileCount: ex.files.length,
            skipped: !!session.skips[ex.id] && ex.files.length === 0,
            skipReason: session.skips[ex.id] || null
          };
        });
      },

      /* A snapshot for the parent to render its panel from. Letters
         and packet names are the ones the build will use. */
      exhibits: function () {
        return session.exhibits.map(function (ex) {
          return {
            id: ex.id, kind: ex.kind, heading: ex.heading, slug: ex.slug,
            description: ex.description,
            letter: letterOf(ex),
            skipped: !!session.skips[ex.id] && ex.files.length === 0,
            skipReason: session.skips[ex.id] || null,
            files: ex.files.map(function (f) {
              return {
                id: f.id, name: f.name, size: f.size,
                packetName: ex.files.length ? packetNameFor(ex, f) : null
              };
            })
          };
        });
      },

      totalSize: function () {
        var total = 0;
        session.exhibits.forEach(function (ex) {
          ex.files.forEach(function (f) { total += f.size; });
        });
        return total;
      },

      /* Size warnings, computed on demand and never blocking. */
      warnings: function () {
        var out = [];
        session.exhibits.forEach(function (ex) {
          ex.files.forEach(function (f) {
            if (f.size > FILE_WARN_BYTES) {
              out.push('The file "' + f.name + '" is ' + Math.round(f.size / (1024 * 1024))
                + ' MB, over the 50 MB mark. It will still go in the packet, but a file '
                + 'that large can be slow to download and some email systems will refuse it.');
            }
          });
        });
        var total = api.totalSize();
        if (total > PACKET_WARN_BYTES) {
          out.push('The packet is ' + Math.round(total / (1024 * 1024)) + ' MB, over the 200 MB '
            + 'mark. It will still build, but consider filing the largest exhibits separately.');
        }
        return out;
      },

      acknowledge: function (requirementId) {
        session.acknowledgments[requirementId] = true;
        return api;
      },
      acknowledgeAll: function () {
        if (session._reviewCache && session._reviewCache.findings) {
          session._reviewCache.findings.requirements.forEach(function (r) {
            if (r.status === 'missing' || r.status === 'mismatched') {
              session.acknowledgments[r.id] = true;
            }
          });
        }
        return api;
      },
      acknowledgments: function () {
        var out = {};
        Object.keys(session.acknowledgments).forEach(function (k) { out[k] = true; });
        return out;
      }
    };

    /* Slot seeding. The default slots for the track, unless the
       parent passes an explicit list in options.slots. The explicit
       list exists for one case: a FOIA filing that covers more than
       one request. The FOIA letter letters its exhibits in reference
       order (Exhibit A the first request, B its response, C the
       second request, D its response), so the parent seeds one
       request slot and, unless the answer was silence, one response
       slot per request, in that same order, ahead of the
       correspondence and supporting slots, and the packet's letters
       then agree with the letter's, exhibit for exhibit. Slot kinds
       stay 'request' and 'response', so the review, which gathers
       files by kind, treats the set exactly as it treats the
       defaults. */
    var seedSlots = (options && Array.isArray(options.slots) && options.slots.length)
      ? options.slots
      : (DEFAULT_SLOTS[track] || DEFAULT_SLOTS.foia);
    seedSlots.forEach(function (slot) {
      api.addExhibit(slot);
    });
    session.version = 0;
    session._reviewCache = null;

    api._session = session;
    api._findExhibit = findExhibit;
    api._shippedExhibits = shippedExhibits;
    api._letterOf = letterOf;
    api._packetNameFor = packetNameFor;
    return api;
  }

  /* ---------------- reading what can honestly be read ----------------
     Text bearing files (emails, plain text, and any file whose bytes
     are readable text) are read and their working facts extracted.
     PDFs and images are not read: this module carries no PDF or image
     reader, and it does not pretend otherwise. For those, the record
     of what a file is rests on its type, its size, its filename, and
     the reader's own exhibit description and slot choice. */

  var TEXT_EXTENSIONS = { eml: 1, txt: 1, md: 1, csv: 1, html: 1, htm: 1, log: 1, text: 1 };
  /* Formats this module cannot read, by declaration. A file in one of
     these formats is never sniffed into being called text: a minimal
     PDF can be all printable bytes and still be a PDF the module has
     no reader for. */
  var BINARY_EXTENSIONS = { pdf: 1, png: 1, jpg: 1, jpeg: 1, gif: 1, bmp: 1, tif: 1, tiff: 1,
    webp: 1, heic: 1, doc: 1, docx: 1, xls: 1, xlsx: 1, ppt: 1, pptx: 1, zip: 1, msg: 1,
    mp3: 1, mp4: 1, mov: 1, wav: 1 };
  var READ_CAP = 512 * 1024; /* extraction reads at most the first 512 KB */

  function extensionOf(name) {
    var m = /\.([A-Za-z0-9]{1,10})$/.exec(String(name || '').trim());
    return m ? m[1].toLowerCase() : '';
  }

  function readBytes(src, cap) {
    var chunks = [], total = 0, capped = false;
    return forEachChunk(src, function (chunk) {
      if (total >= cap) { capped = true; return; }
      var take = Math.min(chunk.length, cap - total);
      chunks.push(chunk.subarray(0, take));
      total += take;
      if (take < chunk.length) capped = true;
    }).then(function () { return { bytes: joinBytes(chunks), capped: capped }; });
  }

  function looksLikeText(bytes) {
    if (!bytes.length) return false;
    var printable = 0, checked = Math.min(bytes.length, 8192);
    for (var i = 0; i < checked; i++) {
      var b = bytes[i];
      if (b === 0) return false;
      if ((b >= 32 && b < 127) || b === 9 || b === 10 || b === 13 || b >= 128) printable++;
    }
    return printable / checked > 0.85;
  }

  var MONTHS = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7,
    august: 8, september: 9, october: 10, november: 11, december: 12,
    jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
  var MONTH_PATTERN = '(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan\\.?|Feb\\.?|Mar\\.?|Apr\\.?|Jun\\.?|Jul\\.?|Aug\\.?|Sep\\.?|Sept\\.?|Oct\\.?|Nov\\.?|Dec\\.?)';

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function toIso(y, m, d) {
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    return y + '-' + pad2(m) + '-' + pad2(d);
  }

  function fixLooseNum(s) {
    var t = String(s).replace(/[lI]/g, '1').replace(/O/g, '0');
    return /^\d+$/.test(t) ? parseInt(t, 10) : NaN;
  }

  function extractDates(text, loose) {
    var found = [], seen = {};
    function add(raw, iso) {
      if (iso && !seen[iso + '|' + raw]) { seen[iso + '|' + raw] = 1; found.push({ raw: raw, iso: iso }); }
    }
    var re1 = new RegExp('\\b(' + MONTH_PATTERN + ')\\s+(\\d{1,2}),?\\s+(\\d{4})\\b', 'gi');
    var re2 = new RegExp('\\b(\\d{1,2})\\s+(' + MONTH_PATTERN + ')\\s+(\\d{4})\\b', 'gi');
    var re3 = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g;
    var re4 = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
    var m;
    while ((m = re1.exec(text))) add(m[0], toIso(+m[3], MONTHS[m[1].toLowerCase().replace(/\./g, '')], +m[2]));
    while ((m = re2.exec(text))) add(m[0], toIso(+m[3], MONTHS[m[2].toLowerCase().replace(/\./g, '')], +m[1]));
    while ((m = re3.exec(text))) add(m[0], toIso(+m[3], +m[1], +m[2]));
    while ((m = re4.exec(text))) add(m[0], toIso(+m[1], +m[2], +m[3]));
    if (loose) {
      /* OCR text: digits come back as look alike letters often enough
         that a second, looser pass is worth running. l and I stand
         for 1, O stands for 0, inside date shaped strings only. */
      var lre1 = new RegExp('\\b(' + MONTH_PATTERN + ')\\s+([0-9lIO]{1,2}),?\\s+([0-9lIO]{4})\\b', 'gi');
      var lre2 = new RegExp('\\b([0-9lIO]{1,2})\\s+(' + MONTH_PATTERN + ')\\s+([0-9lIO]{4})\\b', 'gi');
      var lre3 = /\b([0-9lIO]{1,2})\/([0-9lIO]{1,2})\/([0-9lIO]{4})\b/g;
      while ((m = lre1.exec(text))) add(m[0], toIso(fixLooseNum(m[3]), MONTHS[m[1].toLowerCase().replace(/\./g, '')], fixLooseNum(m[2])));
      while ((m = lre2.exec(text))) add(m[0], toIso(fixLooseNum(m[3]), MONTHS[m[2].toLowerCase().replace(/\./g, '')], fixLooseNum(m[1])));
      while ((m = lre3.exec(text))) add(m[0], toIso(fixLooseNum(m[3]), fixLooseNum(m[1]), fixLooseNum(m[2])));
    }
    return found;
  }

  function headerValue(text, name) {
    var re = new RegExp('^' + name + ':[ \\t]*(.+)$', 'im');
    var m = re.exec(text);
    return m ? m[1].trim() : null;
  }

  /* The exemption citations in a text, at the same standard the
     intake reader on this page applies, duplicated here because the
     two modules share no code: a citation often runs on in
     fragments that share its section number ("Sections 7(1) (d) (1)
     and (d) (vii)" cites two exemptions, and the spaced groups and
     the numeral 1 in the first of them are read the way the statute
     prints them, as (d)(i)), and "7(1)(d)(i) and (vii)" cites two as
     well. The continuation fragments after a full citation are read
     with it, so no cited exemption is dropped and none collapses to
     its bare letter. */
  var ROMAN_FRAG = { '1': 'i', '2': 'ii', '3': 'iii', '4': 'iv', '5': 'v',
    '6': 'vi', '7': 'vii', '8': 'viii', '9': 'ix', '10': 'x' };
  function normSubFrag(s) {
    s = String(s).toLowerCase();
    return ROMAN_FRAG[s] || s;
  }

  function extractExemptions(text, loose) {
    var found = [], seen = {};
    var entries = [];
    var curPos = -1, curSpaced = false;
    function add(letter, sub) {
      var norm = '(' + letter + ')' + (sub ? '(' + sub + ')' : '');
      if (!seen[norm]) {
        seen[norm] = 1; found.push(norm);
        entries.push({ letter: letter, sub: sub, pos: curPos, spaced: curSpaced });
      }
    }
    var t = String(text || '');
    var exRe = /(?:section\s*)?7\s*\(\s*1\s*\)\s*\(\s*([a-z])\s*\)\s*(?:\(\s*([a-z0-9]+)\s*\))?/gi;
    var em;
    while ((em = exRe.exec(t)) !== null) {
      var letter = em[1].toLowerCase();
      var sub = em[2] ? normSubFrag(em[2]) : null;
      curPos = em.index;
      /* A citation printed with a space between the (1) and the
         fragment that follows it ("7(1) (i)") is marked: a spaced
         roman fragment after an earlier letter-only citation is
         the second half of one citation split across the quoted
         statute's words (the Springfield form denial's 7(1)(d)(i)),
         not a citation of its own. Kept in step with the intake
         reader in request-builder.js, so the packet's reading of
         the response and the intake's reading of the same letter
         can never disagree about the citation. */
      curSpaced = /7\s*\(\s*1\s*\)\s+\(/.test(em[0]);
      add(letter, sub);
      curPos = -1; curSpaced = false;
      var rest = t.slice(exRe.lastIndex, exRe.lastIndex + 60);
      var cm;
      var contRe = /^\s*(,|and|or)\s*(?:\(\s*([a-z])\s*\)\s*)?(?:\(\s*([a-z0-9]+)\s*\))?/;
      while ((cm = contRe.exec(rest)) !== null) {
        if (!cm[2] && !cm[3]) break;
        if (cm[2]) {
          add(cm[2].toLowerCase(), cm[3] ? normSubFrag(cm[3]) : null);
        } else {
          /* A bare second level fragment ("and (vii)") shares the
             letter of the citation it follows. Roman fragments only:
             a bare number after a citation is as likely the next
             section ("and (2)") as a fragment. */
          if (cm[1] === ',' || !/^(i{1,3}|iv|v|vi{0,3}|ix|x)$/i.test(cm[3])) break;
          add(letter, normSubFrag(cm[3]));
        }
        if (!cm[0].length) break;
        rest = rest.slice(cm[0].length);
      }
    }
    /* The split citation repair, mirroring the intake reader: a
       spaced roman fragment entry that follows an earlier
       letter-only entry folds back into it as its subparagraph. */
    var ROMAN_ONLY = /^(i|ii|iii|iv|v|vi|vii|viii|ix|x)$/;
    for (var mi = 0; mi < entries.length; mi++) {
      var frag = entries[mi];
      if (!frag.spaced || frag.sub || frag.pos < 0 || !ROMAN_ONLY.test(frag.letter)) continue;
      var host = null;
      for (var mj = 0; mj < entries.length; mj++) {
        var cand = entries[mj];
        if (cand.pos >= 0 && cand.pos < frag.pos && cand.letter && !cand.sub &&
            !ROMAN_ONLY.test(cand.letter)) { host = cand; break; }
      }
      if (!host) continue;
      host.sub = frag.letter;
      entries.splice(mi, 1);
      var rebuiltSeen = {};
      found = [];
      entries.forEach(function (e) {
        var norm = '(' + e.letter + ')' + (e.sub ? '(' + e.sub + ')' : '');
        if (rebuiltSeen[norm]) return;
        rebuiltSeen[norm] = 1;
        found.push(norm);
      });
      break;
    }
    if (loose) {
      /* OCR reads the 1 in 7(1) as a small l or a capital I often
         enough that the loose pass earns its place. */
      var lm;
      var lre = /7\s*\(\s*[lI1]\s*\)\s*\(\s*([a-z])\s*\)\s*(?:\(\s*(i{1,3}|iv|v|vi{0,3}|ix|x)\s*\))?/gi;
      while ((lm = lre.exec(t)) !== null) {
        add(lm[1].toLowerCase(), lm[2] ? lm[2].toLowerCase() : null);
      }
    }
    return found;
  }

  /* Splits text into sentences for the letter check. A sentence
     ends at a period, question mark, or exclamation point followed
     by whitespace or the end of the line, and every line break ends
     a sentence too. A point with no whitespace after it (the one in
     Section 9.5, or in 7(1)) never ends a sentence. */
  function splitSentences(text) {
    var out = [];
    String(text || '').split(/\r?\n/).forEach(function (line) {
      var start = 0;
      for (var i = 0; i < line.length; i++) {
        var ch = line.charAt(i);
        if ((ch === '.' || ch === '?' || ch === '!')
          && (i + 1 >= line.length || /\s/.test(line.charAt(i + 1)))) {
          var s = line.slice(start, i + 1).trim();
          if (s) out.push(s);
          start = i + 1;
        }
      }
      var tail = line.slice(start).trim();
      if (tail) out.push(tail);
    });
    return out;
  }

  function extractFees(text) {
    var found = [], seen = {};
    var re = /\$\s?([0-9][0-9,]*\.?[0-9]*)/g, m;
    while ((m = re.exec(String(text || '')))) {
      var norm = m[1].replace(/,/g, '').replace(/\.$/, '');
      if (!seen[norm]) { seen[norm] = 1; found.push(norm); }
    }
    return found;
  }

  /* Repairs the month names OCR most often mangles, where the letter
     m comes back as the pair rn. Applied to OCR text only, before
     extraction; the words repaired are month names and nothing else. */
  function normalizeOcrText(text) {
    return String(text || '')
      .replace(/Decernber/gi, 'December')
      .replace(/Novernber/gi, 'November')
      .replace(/Septernber/gi, 'September')
      .replace(/Febuary/gi, 'February');
  }

  /* One facts object shape for every route words arrive by: the
     file's own text bytes, a PDF text layer, or OCR. via records the
     route so the findings can say honestly how each file was read. */
  function factsFromText(text, via) {
    var ocr = via === 'ocr';
    var clean = ocr ? normalizeOcrText(text) : String(text || '');
    return {
      read: true,
      via: via || 'text',
      text: clean,
      dates: extractDates(clean, ocr),
      from: headerValue(clean, 'From'),
      to: headerValue(clean, 'To'),
      subject: headerValue(clean, 'Subject'),
      dateHeader: headerValue(clean, 'Date'),
      exemptions: extractExemptions(clean, ocr),
      deadlines: extractDeadlines(clean),
      fees: extractFees(clean),
      confidence: null,
      pagesRead: null,
      pagesTotal: null,
      capHit: false
    };
  }

  function extractDeadlines(text) {
    var out = [];
    var lines = text.split(/\r?\n/);
    for (var i = 0; i < lines.length && out.length < 5; i++) {
      var line = lines[i].trim();
      if (line.length > 12 && line.length < 300
        && /(business days|calendar days|no later than|respond (by|within)|deadline|extension (to|until)|due (on|by))/.test(line)) {
        out.push(line);
      }
    }
    return out;
  }

  /* Reads one file. Resolves to null when the file is not text
     bearing, or to a facts object when it is. */
  function readFileFacts(fileRec) {
    var ext = extensionOf(fileRec.name);
    if (BINARY_EXTENSIONS[ext] === 1) return Promise.resolve(null);
    var blobType = isBlobLike(fileRec.source) && typeof fileRec.source.type === 'string'
      ? fileRec.source.type : '';
    if (/^(image\/|application\/pdf|application\/octet-stream)/.test(blobType)) {
      return Promise.resolve(null);
    }
    var typeText = blobType.indexOf('text/') === 0;
    return readBytes(fileRec.source, READ_CAP).then(function (r) {
      var isText = TEXT_EXTENSIONS[ext] === 1 || typeText || looksLikeText(r.bytes);
      if (!isText) return null;
      var text = '';
      try { text = new TextDecoder('utf-8', { fatal: false }).decode(r.bytes); }
      catch (e) {
        text = '';
        for (var i = 0; i < r.bytes.length; i++) text += String.fromCharCode(r.bytes[i]);
      }
      return factsFromText(text, 'text');
    });
  }

  /* ---------------- OCR, on the reader's own device ----------------
     PDFs and images are read by libraries vendored on this site:
     pdf.js renders PDF pages, Tesseract.js reads the words. Both load
     lazily, only when a review reaches a file that needs them, and
     everything they produce stays in the page. A PDF with a real text
     layer is read from that layer and never rendered. A PDF page with
     no usable text layer is rendered and read by OCR, up to
     OCR_PAGE_CAP pages per file; the cap is stated in the findings
     when it is hit, and the rest of the file is checked by type and
     size only. An injected provider (tests, or a parent that wants to
     supply its own engine) replaces the built in one wholesale. */

  var OCR_PAGE_CAP = 25;
  var IMAGE_EXTENSIONS = { png: 1, jpg: 1, jpeg: 1, gif: 1, bmp: 1, tif: 1, tiff: 1, webp: 1 };
  var ocrConfig = { vendorBase: null, provider: null };

  function isOcrCandidate(fileRec) {
    var ext = extensionOf(fileRec.name);
    if (ext === 'pdf' || IMAGE_EXTENSIONS[ext] === 1) return true;
    if (isBlobLike(fileRec.source) && typeof fileRec.source.type === 'string') {
      return fileRec.source.type === 'application/pdf' || fileRec.source.type.indexOf('image/') === 0;
    }
    return false;
  }

  /* The packet reader uses the same vendored libraries as the intake
     reader on this page: the flat assets/vendor/ set (pdf.min.js and
     pdf.worker.min.js for PDF, tesseract.min.js with worker.min.js
     and the core wasm files for OCR), loaded by plain script tags.
     An earlier packet engine of its own (a newer pdf.js module
     build, since removed) failed in the browser on APIs that build
     needs, and every read fell back to the reader's description; the
     shared stack is the one the intake proves on this page every day.
     A base that still names the old engine's folder is mapped onto
     the shared folder so an older wiring value cannot break the
     read. */
  function normalizeVendorBase(base) {
    if (!base) return base;
    return String(base).replace(/ocr\/$/, '');
  }
  function resolveVendorBase(session) {
    if (session && session.vendorBase) return normalizeVendorBase(session.vendorBase);
    if (ocrConfig.vendorBase) return normalizeVendorBase(ocrConfig.vendorBase);
    if (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) {
      return document.currentScript.src.replace(/[^/]*$/, '') + 'vendor/';
    }
    return 'assets/vendor/';
  }

  function sourceToArrayBuffer(src) {
    var chunks = [];
    return forEachChunk(src, function (c) { chunks.push(c); }).then(function () {
      var bytes = joinBytes(chunks);
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    });
  }
  function sourceToBlob(src, name) {
    if (isBlobLike(src)) return src;
    var ext = extensionOf(name);
    var type = ext === 'pdf' ? 'application/pdf'
      : IMAGE_EXTENSIONS[ext] === 1 ? 'image/' + (ext === 'jpg' ? 'jpeg' : ext)
      : 'application/octet-stream';
    return new Blob([src], { type: type });
  }

  var _tesseractPromise = null;
  var _pdfjsPromise = null;
  function loadScriptTag(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('AtlasGatePacket: could not load ' + src)); };
      document.head.appendChild(s);
    });
  }
  function getTesseract(base) {
    if (root.Tesseract) return Promise.resolve(root.Tesseract);
    if (!_tesseractPromise) {
      _tesseractPromise = loadScriptTag(base + 'tesseract.min.js')
        .then(function () { return root.Tesseract; });
    }
    return _tesseractPromise;
  }
  function getPdfjs(base) {
    if (root.pdfjsLib) return Promise.resolve(root.pdfjsLib);
    if (!_pdfjsPromise) {
      _pdfjsPromise = loadScriptTag(base + 'pdf.min.js').then(function () {
        if (!root.pdfjsLib) throw new Error('the PDF reader did not load');
        root.pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
        return root.pdfjsLib;
      });
    }
    return _pdfjsPromise;
  }

  /* One OCR run: a single Tesseract worker shared across every file
     in the review, terminated when the review ends so a phone is not
     left holding it. cacheMethod 'none' means the engine writes
     nothing to the device's storage either. */
  function builtinOcrRun(base) {
    var workerPromise = null;
    function getWorker() {
      if (!workerPromise) {
        workerPromise = getTesseract(base).then(function (T) {
          return T.createWorker('eng', 1, {
            workerPath: base + 'worker.min.js',
            corePath: base,
            langPath: base,
            cacheMethod: 'none',
            logger: function () {}
          });
        });
      }
      return workerPromise;
    }
    function recognize(image) {
      return getWorker().then(function (worker) {
        return worker.recognize(image).then(function (ret) {
          return { text: ret.data.text || '', confidence: ret.data.confidence };
        });
      });
    }
    /* A page's text layer counts as usable only when it holds real
       words, the same standard the intake reader applies: at least
       50 non-space characters, of which at least 35 percent read as
       word-like tokens. A scanned page's empty or garbage layer falls
       through to the render and OCR branch instead of counting as
       read. */
    function pageTextUsable(t) {
      var squashed = String(t || '').replace(/\s+/g, '');
      if (squashed.length < 50) return false;
      var tokens = String(t).split(/\s+/).filter(function (w) { return w; });
      if (!tokens.length) return false;
      var wordy = tokens.filter(function (w) { return /[A-Za-z]{2,}/.test(w); }).length;
      return wordy / tokens.length >= 0.35;
    }
    function readPdf(src) {
      return Promise.all([getPdfjs(base), sourceToArrayBuffer(src)]).then(function (pair) {
        var pdfjs = pair[0];
        return pdfjs.getDocument({ data: pair[1] }).promise.then(function (pdf) {
          var total = pdf.numPages;
          var cap = Math.min(total, OCR_PAGE_CAP);
          var texts = [], confs = [], usedOcr = false, pageErrors = [];
          var chain = Promise.resolve();
          function pageStep(n) {
            chain = chain.then(function () {
              return pdf.getPage(n).then(function (page) {
                return page.getTextContent().then(function (tc) {
                  var t = tc.items.map(function (i) { return i.str; }).join(' ');
                  if (pageTextUsable(t)) { texts.push(t); return null; }
                  usedOcr = true;
                  var viewport = page.getViewport({ scale: 2 });
                  var canvas = document.createElement('canvas');
                  canvas.width = viewport.width;
                  canvas.height = viewport.height;
                  return page.render({ canvasContext: canvas.getContext('2d'), viewport: viewport }).promise
                    .then(function () {
                      return new Promise(function (res) { canvas.toBlob(res, 'image/png'); });
                    })
                    .then(function (blob) {
                      if (!blob) return null;
                      return recognize(blob).then(function (r) {
                        texts.push(r.text);
                        if (typeof r.confidence === 'number') confs.push(r.confidence);
                      });
                    })
                    .catch(function (err) { pageErrors.push(err); });
                });
              }).catch(function (err) {
                /* A page that fails anywhere, including a render
                   call that throws before it can return a promise,
                   is recorded and the read moves on to the next
                   page; one bad page never aborts the file. */
                pageErrors.push(err);
              });
            });
          }
          for (var n = 1; n <= cap; n++) pageStep(n);
          return chain.then(function () {
            /* One page's render or OCR failure does not discard the
               words the other pages yielded. When nothing at all was
               read, the first page error is thrown, so the review can
               state the actual failure instead of resting silently on
               the reader's description. */
            if (!texts.join('').trim() && pageErrors.length) throw pageErrors[0];
            return {
              text: texts.join('\n'),
              via: usedOcr ? 'ocr' : 'text-layer',
              confidence: confs.length
                ? Math.round(confs.reduce(function (a, b) { return a + b; }, 0) / confs.length) : null,
              pagesRead: cap, pagesTotal: total, capHit: total > OCR_PAGE_CAP
            };
          });
        });
      });
    }
    return {
      read: function (fileRec) {
        var ext = extensionOf(fileRec.name);
        var isPdf = ext === 'pdf'
          || (isBlobLike(fileRec.source) && fileRec.source.type === 'application/pdf');
        if (isPdf) return readPdf(fileRec.source);
        return recognize(sourceToBlob(fileRec.source, fileRec.name)).then(function (r) {
          return { text: r.text, via: 'ocr', confidence: r.confidence,
            pagesRead: null, pagesTotal: null, capHit: false };
        });
      },
      dispose: function () {
        if (workerPromise) {
          workerPromise.then(function (w) { if (w && w.terminate) w.terminate(); })
            .catch(function () {});
          workerPromise = null;
        }
      }
    };
  }

  /* Runs OCR for one file through the injected provider when there is
     one, else the built in browser engine. Resolves to a facts object
     or to null when nothing could be read. A read that FAILS (the
     engine threw) is recorded in the errors map under the file's id,
     so the findings can state the actual error instead of silently
     falling back to the reader's description; a read that succeeds
     but finds no words is not a failure and records nothing. */
  function ocrReadFile(api, fileRec, builtinRun, errors) {
    var session = api._session;
    var provider = session.ocrProvider || ocrConfig.provider;
    var raw;
    if (provider) {
      raw = Promise.resolve().then(function () { return provider(fileRec.source, fileRec); });
    } else if (builtinRun) {
      raw = builtinRun.read(fileRec);
    } else {
      return Promise.resolve(null);
    }
    return raw.then(function (result) {
      if (!result || typeof result.text !== 'string' || !result.text.trim()) return null;
      var facts = factsFromText(result.text, result.via === 'text-layer' ? 'text-layer' : 'ocr');
      if (typeof result.confidence === 'number') facts.confidence = result.confidence;
      if (typeof result.pagesRead === 'number') facts.pagesRead = result.pagesRead;
      if (typeof result.pagesTotal === 'number') facts.pagesTotal = result.pagesTotal;
      facts.capHit = !!result.capHit;
      return facts;
    }).catch(function (err) {
      if (errors) errors[fileRec.id] = String((err && err.message) || err);
      return null;
    });
  }

  /* The opening words of a read, cleaned to one line, so a finding
     that rests on the read can show what was actually read and the
     reader can check it against the original. About 300 characters;
     a longer read is cut and the cut is marked. */
  function excerptOfText(text) {
    var clean = String(text || '').replace(/\s+/g, ' ').trim();
    return clean.length > 300 ? clean.slice(0, 300) + '...' : clean;
  }

  /* The plain words that ride along when a check rests on OCR: that
     OCR read it, that the scan was poor when it was, and that the
     page cap was hit when it was. */
  function ocrNoteFor(factsList) {
    var note = '', poor = false, capped = false, ocr = false;
    factsList.forEach(function (ff) {
      if (!ff) return;
      if (ff.via === 'ocr') {
        ocr = true;
        if (typeof ff.confidence === 'number' && ff.confidence < 60) poor = true;
      }
      if (ff.capHit) capped = true;
    });
    if (ocr) note += ' The words were read by OCR on this device.';
    if (poor) note += ' The scan quality was poor, so check the facts drawn from it against the original before filing.';
    if (capped) note += ' Only the first ' + OCR_PAGE_CAP + ' pages of one file were read; the rest was checked by type and size only.';
    return note;
  }

  /* ---------------- the review ----------------
     Between intake and the ZIP, the module reads what it honestly
     can and checks the packet against what the filing needs, then
     checks the letter against the paper. Text bearing files are read
     directly; PDFs and images are read by OCR on the reader's own
     device when they have no usable text of their own, and the
     findings distinguish the two routes and say when OCR was poor or
     a page cap was hit. What cannot be read at all is taken on the
     reader's description and slot choice, and the findings say so. A
     silence case is never flagged for a missing response; its
     requirement is the date proof instead. Slots the reader skipped
     in the guided walk, with their reasons, satisfy their
     requirements as statements. The packet builds when every
     requirement is present and the letter agrees with the paper, or
     when the reader expressly acknowledges what is missing,
     mismatched, or disagreed, and proceeds anyway. */

  function normalizeDate(value) {
    if (!value) return null;
    var s = String(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    var dates = extractDates(s);
    return dates.length ? dates[0].iso : null;
  }
  /* The baseline the review checks the packet's paper against:
     the exemptions the intake and the builder recorded. Entries
     arrive as fragments ('(d)(i)'); an entry that carries a full
     citation ('Section 7(1)(d)(i) and Section 7(1)(d)(vii)') is
     first read with the module's own extractor, so the baseline is
     the same fragments however the recorded exemptions were
     worded. */
  function normalizeExemptions(list) {
    var out = [], seen = {};
    function push(norm) { if (!seen[norm]) { seen[norm] = 1; out.push(norm); } }
    (list || []).forEach(function (e) {
      var s = String(e);
      var frags = /7\s*\(/.test(s) ? extractExemptions(s) : null;
      var items = (frags && frags.length) ? frags : [s];
      items.forEach(function (item) {
        var norm = String(item).toLowerCase().replace(/\s+/g, '');
        if (norm.charAt(0) !== '(') norm = '(' + norm + ')';
        push(norm);
      });
    });
    return out;
  }
  function sameSet(a, b) {
    if (a.length !== b.length) return false;
    var seen = {};
    a.forEach(function (x) { seen[x] = 1; });
    return b.every(function (x) { return seen[x]; });
  }
  function containsCI(haystack, needle) {
    return !!needle && String(haystack || '').toLowerCase().indexOf(String(needle).toLowerCase()) >= 0;
  }
  /* A body's name as it was read off the letterhead often carries
     the state with it ("City of Springfield, Illinois") where the
     letter the reader filed uses the short form ("City of
     Springfield"). Either form counts as the name appearing; the
     bare mismatch fired on that difference alone. */
  function nameAppears(haystack, name) {
    if (containsCI(haystack, name)) return true;
    var short = String(name || '').replace(/,\s*(Illinois|IL)\s*$/i, '');
    return short !== String(name || '') && containsCI(haystack, short);
  }

  /* Acknowledgments can arrive after a review has run, so the flags
     and the blocker list are refreshed from the session on every
     call, cached or fresh. */
  function refreshAcknowledgments(session, findings) {
    var blockers = [];
    findings.requirements.forEach(function (r) {
      r.acknowledged = !!session.acknowledgments[r.id];
      if (r.required && (r.status === 'missing' || r.status === 'mismatched') && !r.acknowledged) {
        blockers.push(r.id);
      }
    });
    findings.blockers = blockers;
    findings.canBuild = blockers.length === 0;
    return findings;
  }

  function runReview(api) {
    var session = api._session;
    if (session._reviewCache && session._reviewCache.version === session.version) {
      return Promise.resolve(refreshAcknowledgments(session, session._reviewCache.findings));
    }
    var ctx = session.reviewContext || {};
    var facts = ctx.facts || {};
    var track = ctx.track || session.track;
    var letterText = (session.letter && session.letter.text) || '';
    var shipped = api._shippedExhibits();

    /* Read every shipped file once. Text first; a PDF or image that
       yields no text goes to OCR, through the injected provider when
       there is one, else the built in browser engine, which is only
       created when a file actually needs it. A read that fails is
       recorded with its error, so the findings state the error
       instead of quietly resting on the reader's description. */
    var fileFacts = {};
    var fileErrors = {};
    var builtinRun = null;
    function getBuiltinRun() {
      if (!builtinRun && typeof document !== 'undefined'
        && !(session.ocrProvider || ocrConfig.provider)) {
        builtinRun = builtinOcrRun(resolveVendorBase(session));
      }
      return builtinRun;
    }
    var chain = Promise.resolve();
    shipped.forEach(function (ex) {
      ex.files.forEach(function (f) {
        chain = chain.then(function () {
          return readFileFacts(f).catch(function (err) {
            fileErrors[f.id] = String((err && err.message) || err);
            return null;
          }).then(function (ff) {
            if (ff) { fileFacts[f.id] = ff; return null; }
            if (isOcrCandidate(f)) {
              return ocrReadFile(api, f, getBuiltinRun(), fileErrors).then(function (of) {
                fileFacts[f.id] = of;
              });
            }
            fileFacts[f.id] = null;
            return null;
          });
        });
      });
    });

    return chain.then(function () {
      if (builtinRun) builtinRun.dispose();
      function filesOfKind(kind) {
        var out = [];
        shipped.forEach(function (ex) {
          if (ex.kind === kind) ex.files.forEach(function (f) { out.push({ ex: ex, file: f }); });
        });
        return out;
      }
      function anyRead(list) { return list.some(function (it) { return fileFacts[it.file.id]; }); }
      function readDates(list) {
        var out = [];
        list.forEach(function (it) {
          var ff = fileFacts[it.file.id];
          if (ff) ff.dates.forEach(function (d) { out.push(d.iso); });
        });
        return out.sort();
      }
      function readText(list) {
        var out = '';
        list.forEach(function (it) {
          var ff = fileFacts[it.file.id];
          if (ff) out += '\n' + ff.text;
        });
        return out;
      }
      function readExemptions(list) {
        var out = [], seen = {};
        list.forEach(function (it) {
          var ff = fileFacts[it.file.id];
          if (ff) ff.exemptions.forEach(function (e) {
            if (!seen[e]) { seen[e] = 1; out.push(e); }
          });
        });
        return out;
      }
      function readDeadlinesPresent(list) {
        return list.some(function (it) {
          var ff = fileFacts[it.file.id];
          return ff && ff.deadlines && ff.deadlines.length > 0;
        });
      }

      function factsOf(list) {
        return list.map(function (it) { return fileFacts[it.file.id]; });
      }

      var exhibitsRead = [], exhibitsOcr = [], exhibitsDescribed = [];
      shipped.forEach(function (ex) {
        var letter = api._letterOf(ex);
        var vias = ex.files.map(function (f) {
          var ff = fileFacts[f.id];
          return ff ? ff.via : null;
        });
        if (vias.some(function (v) { return v === 'text' || v === 'text-layer'; })) {
          exhibitsRead.push(letter);
        } else if (vias.some(function (v) { return v === 'ocr'; })) {
          exhibitsOcr.push(letter);
        } else {
          exhibitsDescribed.push(letter);
        }
      });

      /* What OCR read, shown. A finding that says only "read by the
         reading tools on this device" gives the reader nothing to
         check the read against, so every file OCR read contributes
         the opening words of what it read, with the dates and
         exemptions drawn from it, to the findings, to the slot
         findings below, and to the index's review record. */
      var ocrExcerpts = [];
      shipped.forEach(function (ex) {
        var letter = api._letterOf(ex);
        ex.files.forEach(function (f) {
          var ff = fileFacts[f.id];
          if (ff && ff.via === 'ocr') {
            ocrExcerpts.push({
              letter: letter, kind: ex.kind, name: f.name,
              excerpt: excerptOfText(ff.text),
              dates: ff.dates.map(function (d) { return d.raw; }),
              exemptions: ff.exemptions.slice()
            });
          }
        });
      });
      function excerptNoteFor(list) {
        var note = '';
        list.forEach(function (it) {
          var ff = fileFacts[it.file.id];
          if (ff && ff.via === 'ocr') {
            note += ' The words read from ' + it.file.name + ' begin: "'
              + excerptOfText(ff.text) + '"';
          }
        });
        return note;
      }

      var requirements = [];
      function req(id, label, status, detail, required) {
        requirements.push({ id: id, label: label, status: status, detail: detail,
          required: required !== false, acknowledged: !!session.acknowledgments[id] });
      }
      function presenceReq(id, label, kind, extraDetail) {
        var list = filesOfKind(kind);
        if (!list.length) {
          req(id, label, 'missing',
            'Nothing has been put in the ' + label.replace(/^the\s+/i, '') + ' slot yet.');
        } else if (anyRead(list)) {
          req(id, label, 'read', 'Present, and the words were read by the tool.'
            + ocrNoteFor(factsOf(list)) + excerptNoteFor(list) + (extraDetail || ''));
        } else {
          /* A file that failed to read says why, with the reader's
             own error, instead of the plain could not read line. */
          var firstError = null;
          list.forEach(function (it) {
            if (!firstError && fileErrors[it.file.id]) firstError = fileErrors[it.file.id];
          });
          req(id, label, 'described',
            (firstError
              ? 'Present. The tool tried to read this file and could not: ' + firstError
                + ' It is taken on your description and the slot you chose.'
              : 'Present. The tool could not read this file, so it is taken on your description and the slot you chose.')
            + (extraDetail || ''));
        }
      }

      var bodyName = facts.bodyName || session.filingInfo.body || '';
      var requesterName = facts.requesterName || session.filingInfo.requester || '';

      if (track === 'oma') {
        var noticeList = filesOfKind('notice');
        if (noticeList.length) {
          presenceReq('notice-agenda', 'the meeting notice and agenda', 'notice');
        } else if (facts.noticeStatedAbsent) {
          req('notice-agenda', 'the meeting notice and agenda', 'described',
            'Stated absent by the requester. The filing says no notice or agenda was provided, and that statement stands in place of the document.');
        } else {
          req('notice-agenda', 'the meeting notice and agenda', 'missing',
            'No notice or agenda has been added, and no absence has been stated.');
        }
        var minutesList = filesOfKind('minutes');
        if (minutesList.length) {
          presenceReq('minutes', 'the minutes', 'minutes');
        } else if (facts.minutesStatedAbsent) {
          req('minutes', 'the minutes', 'described',
            'Stated absent by the requester. The filing says no minutes were kept or provided, and that statement stands in place of the document.');
        } else {
          req('minutes', 'the minutes', 'missing',
            'No minutes have been added, and no absence has been stated.');
        }
        if (facts.claimsRecording) {
          presenceReq('recording', 'the recording or notes', 'recording');
        }
        if (facts.sentPriorLetter) {
          var corr = filesOfKind('correspondence');
          if (corr.length) {
            req('prior-letter', 'the prior letter to the body',
              anyRead(corr) ? 'read' : 'described',
              'Found in the correspondence. If the prior letter is a separate file, it belongs there or in its own exhibit.');
          } else {
            req('prior-letter', 'the prior letter to the body', 'missing',
              'You said a letter was sent to the body before this filing, but nothing has been put in the correspondence yet.');
          }
        }
        var meetingIso = normalizeDate(facts.meetingDate);
        if (!meetingIso) {
          req('meeting-date', 'the meeting date', 'missing',
            'No meeting date was passed to the review, and the filing cannot be checked without it.');
        } else {
          var meetingDates = readDates(noticeList).concat(readDates(minutesList));
          if (meetingDates.length && meetingDates.indexOf(meetingIso) < 0) {
            req('meeting-date', 'the meeting date', 'mismatched',
              'The filing gives the meeting date as ' + meetingIso + ', but the dates read in the notice, agenda, or minutes are '
              + meetingDates.join(', ') + '. Check which date is right before filing.');
          } else if (meetingDates.length) {
            req('meeting-date', 'the meeting date', 'read',
              'The meeting date in the filing, ' + meetingIso + ', matches a date read in the meeting papers.');
          } else {
            req('meeting-date', 'the meeting date', 'described',
              'The meeting date in the filing is ' + meetingIso + '. The meeting papers could not be read, so the date rests on your account.');
          }
        }
      } else {
        var requestList = filesOfKind('request');
        presenceReq('request', 'the request as sent', 'request');

        var proofFound = null;
        if (facts.proofOfSending) {
          proofFound = { status: 'described', detail: 'Proof of sending is recorded in the intake facts.' };
        } else if (requestList.length > 1) {
          proofFound = { status: 'described', detail: 'More than one file sits with the request; the second is taken as the proof of sending. Name it in the exhibit description if it is something else.' };
        } else if (requestList.length === 1) {
          var rf = requestList[0].file, rff = fileFacts[rf.id];
          if (/(proof|receipt|confirmation|certified|tracking|delivery)/i.test(rf.name)
            || (rff && /(proof of (sending|mailing)|certified mail|delivery confirmation|tracking)/i.test(rff.text))) {
            proofFound = { status: 'read', detail: 'A proof of sending was found with the request.' };
          } else if (extensionOf(rf.name) === 'eml' && rff && rff.dateHeader) {
            proofFound = { status: 'read', detail: 'The request is an email file carrying its own Date header, ' + rff.dateHeader + ', which stands as its sending record.' };
          }
        }
        if (proofFound) req('proof-of-sending', 'proof of sending', proofFound.status, proofFound.detail);
        else req('proof-of-sending', 'proof of sending', 'missing',
          'No proof of sending was found with the request. A sent mail receipt, a certified mail receipt, a delivery confirmation, or the email file itself belongs with Exhibit A, the request as sent.');

        var outcome = String(facts.outcome || '').toLowerCase();
        var responseList = filesOfKind('response');
        var requestIso = normalizeDate(facts.requestDate) || (readDates(requestList)[0] || null);
        if (outcome === 'silence') {
          if (requestIso) {
            req('date-proof', 'the dates that prove the clock ran',
              readDates(requestList).length ? 'read' : 'described',
              'This is a silence case, so no response is required in the packet. The request date, ' + requestIso
              + ', is on record, and the filing counts the clock from it.');
          } else {
            req('date-proof', 'the dates that prove the clock ran', 'missing',
              'This is a silence case, and no request date could be read or found in the intake facts. Without a request date, the packet cannot show the clock ran.');
          }
        } else {
          presenceReq('response', "the body's response", 'response');
        }

        presenceReq('correspondence', 'the correspondence', 'correspondence');

        if (!requesterName) {
          req('contact-block', "the requester's contact block", 'missing',
            'No requester name was passed to the review, so the contact block in the filing letter could not be checked.');
        } else if (!letterText) {
          req('contact-block', "the requester's contact block", 'described',
            'No filing letter has been passed in yet, so the contact block could not be checked against it.');
        } else if (containsCI(letterText, requesterName)) {
          var inRequest = requestList.length && containsCI(readText(requestList), requesterName);
          req('contact-block', "the requester's contact block", 'read',
            'The filing letter carries ' + requesterName + ' in its contact block'
            + (inRequest ? ', and the same name appears in the request as sent.' : '.'));
        } else {
          req('contact-block', "the requester's contact block", 'mismatched',
            'The filing letter does not carry the name ' + requesterName + ' in its contact block. Check the letter before filing.');
        }

        var responseIso = null;
        if (responseList.length) {
          responseIso = normalizeDate(facts.responseDate) || (readDates(responseList)[0] || null);
        }
        if (requestIso && responseIso) {
          if (responseIso < requestIso) {
            req('chronology', 'the order of the dates', 'mismatched',
              'The response is dated ' + responseIso + ', which is before the request date, ' + requestIso
              + '. One of the dates is wrong, or the wrong response letter is in the packet.');
          } else {
            req('chronology', 'the order of the dates', 'read',
              'The request is dated ' + requestIso + ' and the response ' + responseIso + '. The order is right.');
          }
        }

        /* One read state per exhibit: this finding reads the
           response through the same read result the response
           presence finding above reported, so the two can never
           disagree about whether the response was read. */
        if (bodyName) {
          if (letterText && !nameAppears(letterText, bodyName)) {
            req('body-name', "the body's name", 'mismatched',
              'The filing letter does not name ' + bodyName + '. Check the letter before filing.');
          } else if (responseList.length && anyRead(responseList)) {
            if (nameAppears(readText(responseList), bodyName)) {
              req('body-name', "the body's name", 'read',
                'The filing letter names ' + bodyName + ', and the review checked that name against the response it read: the name appears in the response too.');
            } else {
              /* Not a checked finding. A body's name very often
                 sits only in the response's letterhead, and the
                 text a PDF or a scan yields is the body text: the
                 letterhead rides in a graphic the read cannot
                 see. Reporting the name as checked-and-absent
                 fired on exactly that letterhead case, so an
                 absent name in a read response is recorded as
                 resting on the letter, the same state as an
                 unread response, and not as a verification. */
              req('body-name', "the body's name", 'described',
                'The filing letter names ' + bodyName + '. That name does not appear in the response text the tool could read, which is common when a response sits on letterhead, so the name rests on the letter and your account.');
            }
          } else if (responseList.length) {
            req('body-name', "the body's name", 'described',
              'The filing letter names ' + bodyName + '. The response could not be read, so the name rests on the letter and your account.');
          } else {
            req('body-name', "the body's name", 'described',
              'The filing letter names ' + bodyName + '. No response is in the packet to check the name against, so it rests on the letter and your account.');
          }
        }

        var factsEx = normalizeExemptions(facts.exemptions);
        var respEx = responseList.length ? readExemptions(responseList) : [];
        if (respEx.length && factsEx.length) {
          if (sameSet(respEx, factsEx)) {
            req('exemptions', 'the exemptions cited', 'read',
              'The response cites ' + respEx.join(', ') + ', matching what the intake found.');
          } else {
            req('exemptions', 'the exemptions cited', 'mismatched',
              'The response in the packet cites ' + respEx.join(', ') + ', but the intake recorded '
              + factsEx.join(', ') + '. One of the two is wrong; check the response letter before filing.');
          }
        } else if (respEx.length) {
          req('exemptions', 'the exemptions cited', 'read',
            'The response cites ' + respEx.join(', ') + '. The intake recorded no exemptions, so there is nothing to match against.');
        }
      }

      /* Skips from the guided walk. An empty slot the reader left out
         on purpose, with a stated reason, satisfies its requirement
         as a statement, and the skip is recorded here and on the
         index. A slot holding files is never treated as skipped. */
      var SKIP_MAP = {
        foia: { request: ['request', 'proof-of-sending'], response: ['response'],
          correspondence: ['correspondence'], supporting: [] },
        oma: { notice: ['notice-agenda'], minutes: ['minutes'],
          recording: ['recording'], correspondence: ['prior-letter'], supporting: [] }
      };
      var appliedSkips = [];
      session.exhibits.forEach(function (ex) {
        var reason = session.skips[ex.id];
        if (!reason || ex.files.length) return;
        appliedSkips.push({ exhibitId: ex.id, kind: ex.kind, heading: ex.heading, reason: reason });
        var ids = (SKIP_MAP[track] || {})[ex.kind] || [];
        requirements.forEach(function (r) {
          if (ids.indexOf(r.id) >= 0 && r.status === 'missing') {
            r.status = 'described';
            r.detail = 'Left out in the walk at the requester\'s direction. Reason given: ' + reason;
          }
        });
      });

      /* The letter against the paper. Every disagreement is listed
         in plain words with the paper's version shown. The reader
         either sends the corrected facts back to the builder and
         regenerates, or keeps the letter as written and the
         disagreement is recorded on the index. */
      var discrepancies = [];
      function letterDateOnLines(re, excludeRe) {
        var ls = String(letterText || '').split(/\r?\n/);
        for (var i = 0; i < ls.length; i++) {
          if (re.test(ls[i]) && !(excludeRe && excludeRe.test(ls[i]))) {
            var ds = extractDates(ls[i]);
            if (ds.length) return ds[0];
          }
        }
        return null;
      }
      function addDiscrepancy(field, label, letterSays, paperSays, message) {
        discrepancies.push({ id: 'disc-' + (discrepancies.length + 1), field: field,
          label: label, letterSays: letterSays, paperSays: paperSays, message: message });
      }
      var anyPaperRead = shipped.some(function (ex) {
        return ex.files.some(function (f) { return fileFacts[f.id]; });
      });
      /* A date the letter itself labels beats a bare line scan. A
         builder letter's Re: line states both dates, labeled ("request
         dated November 2, 2026; denial dated November 20, 2026"), and
         its chronology states the denial date in its own sentence
         ("On November 20, 2026 the body denied the request"). Taking
         the first date on the first line that mentions a denial reads
         the request date as the response date and manufactures a
         disagreement that is not there. The labeled forms are tried
         first; the line scan remains as the fallback for letters that
         label nothing. */
      function letterLabeledDate(patterns) {
        var text = String(letterText || '');
        for (var i = 0; i < patterns.length; i++) {
          var m = text.match(patterns[i]);
          if (m) { var ds = extractDates(m[0]); if (ds.length) return ds[0]; }
        }
        return null;
      }
      if (letterText && track !== 'oma') {
        var ldResp = letterLabeledDate([
          /On\s+[A-Z][a-z]+ \d{1,2}, \d{4},?\s+the body\s+(?:denied|responded|answered)/i,
          /(?:denial|response|answer|decision)(?:\s+letter)?\s+(?:is\s+)?dated\s+[A-Z][a-z]+ \d{1,2}, \d{4}/i,
          /(?:denial|response|answer)\s+of\s+[A-Z][a-z]+ \d{1,2}, \d{4}/i
        ]) || letterDateOnLines(/deni|response|answer/i, null);
        if (ldResp && typeof responseIso !== 'undefined' && responseIso && ldResp.iso !== responseIso) {
          addDiscrepancy('response-date', 'the response date', ldResp.raw, responseIso,
            'The letter gives the response date as ' + ldResp.raw
            + ', but the response in the packet is dated ' + responseIso + '.');
        }
        var ldReq = letterDateOnLines(/request/i, /response|deni|answer/i);
        if (ldReq && typeof requestIso !== 'undefined' && requestIso && ldReq.iso !== requestIso) {
          addDiscrepancy('request-date', 'the request date', ldReq.raw, requestIso,
            'The letter gives the request date as ' + ldReq.raw
            + ', but the request in the packet is dated ' + requestIso + '.');
        }
        /* The letter's operative exemptions are the ones its citing
           sentences name ("denied the request, citing Section
           7(1)(c)"): the sentences that attribute a citing to the
           body, in the chronology and the denial description. The
           scope is the sentence, not the line, because a paragraph
           is one line here and a citing sentence can share its
           paragraph with a discussion of what an opinion held.
           Sentences that discuss an opinion's holding never count,
           wherever they sit: they carry an opinion's citation, the
           words Binding Opinion, a held that, or an opinion number,
           and the exemptions inside them are the opinion's subject,
           not exemptions the letter attributes to the body. When no
           sentence states the citing, the check falls back to every
           sentence that is not an opinion discussion, so a letter
           that states its citing in other words is still checked. */
        var letterEx = (function () {
          function isOpinionSentence(s) {
            return /binding opinion/i.test(s) || /held that/i.test(s)
              || /\b\d{2}-\d{3}\b/.test(s) || /\bPAC\s+\d/i.test(s);
          }
          function attributesCiting(s) {
            return /cit(?:e|es|ed|ing)\b/i.test(s) || /invok\w*/i.test(s)
              || /relied on/i.test(s);
          }
          function collect(sentences) {
            var out = [];
            sentences.forEach(function (s) {
              extractExemptions(s).forEach(function (f) {
                if (out.indexOf(f) < 0) out.push(f);
              });
            });
            return out;
          }
          var sentences = splitSentences(letterText);
          var scoped = collect(sentences.filter(function (s) {
            return attributesCiting(s) && !isOpinionSentence(s);
          }));
          if (scoped.length) return scoped;
          return collect(sentences.filter(function (s) {
            return !isOpinionSentence(s);
          }));
        })();
        var paperEx = (typeof respEx !== 'undefined' && respEx) ? respEx : [];
        if (letterEx.length && paperEx.length && !sameSet(letterEx, paperEx)) {
          addDiscrepancy('exemptions', 'the exemptions cited', letterEx.join(', '), paperEx.join(', '),
            'The letter says the body cited ' + letterEx.join(', ')
            + ', but the response in the packet cites ' + paperEx.join(', ') + '.');
        }
        var letterFees = extractFees(letterText);
        var paperFees = extractFees(readText(responseList || []).concat(readText(filesOfKind('correspondence'))));
        if (letterFees.length && paperFees.length
          && !letterFees.some(function (x) { return paperFees.indexOf(x) >= 0; })) {
          addDiscrepancy('fee', 'the fee figure', '$' + letterFees.join(', $'), '$' + paperFees.join(', $'),
            'The letter states a fee of $' + letterFees.join(', $')
            + ', but the paper in the packet shows $' + paperFees.join(', $') + '.');
        } else if (letterFees.length && !paperFees.length && anyPaperRead) {
          addDiscrepancy('fee', 'the fee figure', '$' + letterFees.join(', $'), 'no fee figure found',
            'The letter states a fee of $' + letterFees.join(', $')
            + ', but no fee figure appears in the paper the tool could read.');
        }
        var ldDue = letterDateOnLines(/due|deadline|respond by/i, null);
        var paperDates = readDates(responseList || []);
        if (ldDue && paperDates.length && paperDates.indexOf(ldDue.iso) < 0
          && readDeadlinesPresent(responseList || [])) {
          addDiscrepancy('deadline', 'the deadline', ldDue.raw, paperDates.join(', '),
            'The letter gives a deadline of ' + ldDue.raw
            + ', but no date in the response matches it. The response is dated ' + paperDates.join(', ') + '.');
        }
      }
      if (letterText && track === 'oma') {
        var ldMeet = letterDateOnLines(/meeting/i, null);
        var mIso = (typeof meetingIso !== 'undefined') ? meetingIso : normalizeDate(facts.meetingDate);
        if (ldMeet && mIso && ldMeet.iso !== mIso) {
          addDiscrepancy('meeting-date', 'the meeting date', ldMeet.raw, mIso,
            'The letter gives the meeting date as ' + ldMeet.raw
            + ', but the meeting papers point to ' + mIso + '.');
        }
      }
      if (letterText) {
        if (discrepancies.length) {
          req('letter-check', 'the letter against the paper', 'mismatched',
            discrepancies.length + (discrepancies.length === 1 ? ' disagreement' : ' disagreements')
            + ' between the letter and the paper. First: ' + discrepancies[0].message
            + ' Send the corrected facts back to the builder and regenerate, or keep the letter '
            + 'as written and the disagreement will be recorded on the exhibit index.');
        } else if (anyPaperRead) {
          req('letter-check', 'the letter against the paper', 'read',
            'The letter agrees with the paper on every fact the tool could check: the dates, '
            + 'the citations, and the figures match what was read.');
        } else {
          var firstReadError = null;
          Object.keys(fileErrors).forEach(function (fid) {
            if (!firstReadError) firstReadError = fileErrors[fid];
          });
          req('letter-check', 'the letter against the paper', 'described',
            'Nothing in the packet could be read, so the letter could not be checked against the paper.'
            + (firstReadError ? ' The reader reported this error: ' + firstReadError : ''));
        }
      }

      var findings = {
        track: track,
        requirements: requirements,
        exhibitsRead: exhibitsRead,
        exhibitsOcr: exhibitsOcr,
        exhibitsDescribed: exhibitsDescribed,
        ocrExcerpts: ocrExcerpts,
        discrepancies: discrepancies,
        skips: appliedSkips,
        blockers: [],
        canBuild: true,
        ranAt: new Date().toISOString()
      };
      session._reviewCache = { version: session.version, findings: findings };
      return refreshAcknowledgments(session, findings);
    });
  }

  /* ---------------- the exhibit index ---------------- */

  function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  function buildIndexText(api, findings) {
    var session = api._session;
    var info = session.filingInfo || {};
    var lines = [];
    lines.push('EXHIBIT INDEX');
    lines.push('');
    lines.push('Filing: ' + (info.title || (session.track === 'oma'
      ? 'Request for Review under the Illinois Open Meetings Act'
      : 'Request for Review under the Illinois Freedom of Information Act')));
    if (info.requester) lines.push('Requester: ' + info.requester);
    if (info.body) lines.push('Public body: ' + info.body);
    (info.dates || []).forEach(function (d) {
      if (d && d.label && d.value) lines.push(d.label + ': ' + d.value);
    });
    lines.push('Filing letter version: '
      + (session.letterVersion === 'corrected'
        ? 'as corrected after the evidence check' : 'as generated')
      + (session.letterDate ? ' on ' + session.letterDate : '') + '.');
    lines.push('');
    lines.push('The filing letter is the first document in this packet, filed as '
      + '00-FILING-LETTER.txt' + (session.letter && session.letter.html ? ' and 00-FILING-LETTER.html' : '')
      + '. The exhibits follow in order. Each exhibit is identified by what it is and '
      + 'what it shows, and the requester\'s original filename is kept beside the packet '
      + 'filename, so this packet can be handed to a court as it stands.');
    lines.push('');

    api.exhibits().forEach(function (ex) {
      if (!ex.files.length) return;
      lines.push('Exhibit ' + ex.letter + ': ' + ex.heading);
      lines.push('What this shows: ' + (ex.description || ex.heading + '.'));
      ex.files.forEach(function (f) {
        lines.push('Original file: ' + f.name);
        lines.push('Packet file: ' + f.packetName);
      });
      lines.push('');
    });

    if (findings) {
      var notes = [];
      findings.requirements.forEach(function (r) {
        if (!r.acknowledged) return;
        if (r.status === 'missing') {
          notes.push('Filed without ' + r.label + ', at the requester\'s direction.');
        } else if (r.status === 'mismatched') {
          notes.push('Filed with ' + r.label + ' flagged as mismatched, at the requester\'s direction. '
            + 'The review found: ' + r.detail);
        }
      });
      (findings.skips || []).forEach(function (s) {
        notes.push('Left out of the packet: ' + s.heading
          + '. Reason given by the requester: ' + s.reason);
      });
      var letterCheck = null;
      findings.requirements.forEach(function (r) { if (r.id === 'letter-check') letterCheck = r; });
      if (letterCheck && letterCheck.acknowledged && letterCheck.status === 'mismatched') {
        (findings.discrepancies || []).forEach(function (d) {
          notes.push('Kept as written, against the paper: ' + d.message);
        });
      }
      if (notes.length) {
        lines.push('Filing notes');
        notes.forEach(function (n) { lines.push(n); });
        lines.push('');
      }
      lines.push('Review record');
      if (findings.exhibitsRead.length) {
        lines.push('Read by the tool from the file\'s own text, with facts drawn from it: Exhibit '
          + findings.exhibitsRead.join(', Exhibit ') + '.');
      }
      if (findings.exhibitsOcr && findings.exhibitsOcr.length) {
        lines.push('Read by the tool using OCR on the requester\'s own device: Exhibit '
          + findings.exhibitsOcr.join(', Exhibit ') + '.');
      }
      (findings.ocrExcerpts || []).forEach(function (x) {
        lines.push('The words read from Exhibit ' + x.letter + ' (' + x.name + ') begin: "'
          + x.excerpt + '"');
        if (x.dates && x.dates.length) {
          lines.push('Dates read in Exhibit ' + x.letter + ': ' + x.dates.join(', ') + '.');
        }
        if (x.exemptions && x.exemptions.length) {
          lines.push('Exemptions read in Exhibit ' + x.letter + ': '
            + x.exemptions.map(function (e) { return 'Section 7(1)' + e; }).join(', ') + '.');
        }
      });
      if (findings.exhibitsDescribed.length) {
        lines.push('Taken on the requester\'s description, because the tool could not read that file: Exhibit '
          + findings.exhibitsDescribed.join(', Exhibit ') + '.');
      }
      lines.push('');
    }
    return lines.join('\n');
  }

  /* ---------------- build ---------------- */

  function buildPacketParts(api) {
    var session = api._session;
    return runReview(api).then(function (findings) {
      if (!findings.canBuild) {
        var err = new Error('AtlasGatePacket: the review found requirements that are missing '
          + 'or mismatched and have not been acknowledged: ' + findings.blockers.join(', ') + '.');
        err.code = 'PACKET_REVIEW_BLOCKED';
        err.findings = findings;
        throw err;
      }
      var indexText = buildIndexText(api, findings);
      var entries = [];
      var letter = session.letter || {};
      if (letter.text) entries.push({ name: '00-FILING-LETTER.txt', source: String(letter.text) });
      if (letter.html) entries.push({ name: '00-FILING-LETTER.html', source: String(letter.html) });
      entries.push({ name: '01-EXHIBIT-INDEX.txt', source: indexText });
      api._shippedExhibits().forEach(function (ex) {
        ex.files.forEach(function (f) {
          entries.push({ name: api._packetNameFor(ex, f), source: f.source });
        });
      });
      return buildZipParts(entries).then(function (zip) {
        return {
          parts: zip.parts,
          size: zip.size,
          entries: zip.records.map(function (r) { return r.name; }),
          warnings: api.warnings(),
          findings: findings,
          indexText: indexText
        };
      });
    });
  }

  function createPacket(options) {
    var api = create(options);
    api.review = function () { return runReview(api); };
    api.buildIndexText = function () {
      return runReview(api).then(function (findings) { return buildIndexText(api, findings); });
    };
    api.buildParts = function () { return buildPacketParts(api); };
    api.build = function () {
      return buildPacketParts(api).then(function (result) {
        if (typeof Blob === 'undefined') {
          throw new Error('AtlasGatePacket: Blob is not available here; use buildParts().');
        }
        result.blob = new Blob(result.parts, { type: 'application/zip' });
        return result;
      });
    };
    return api;
  }

  /* A small download helper for the parent to wire to its button.
     Uses an object URL in the reader's own browser; no network. */
  function triggerDownload(blob, filename) {
    if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      return false;
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'filing-packet.zip';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
    return true;
  }

  var AtlasGatePacket = {
    create: createPacket,
    triggerDownload: triggerDownload,
    exhibitLetter: exhibitLetter,
    /* Global OCR wiring. A session's own options win over these.
       setOcrProvider replaces the built in browser engine everywhere;
       configure sets the vendored library base, which the parent
       should pass explicitly as the path to assets/vendor/. */
    setOcrProvider: function (fn) { ocrConfig.provider = fn || null; },
    configure: function (opts) {
      if (!opts) return;
      if (opts.vendorBase) ocrConfig.vendorBase = opts.vendorBase;
      if ('provider' in opts) ocrConfig.provider = opts.provider;
    },
    ocrPageCap: OCR_PAGE_CAP,
    limits: { fileWarnBytes: FILE_WARN_BYTES, packetWarnBytes: PACKET_WARN_BYTES },
    defaultSlots: DEFAULT_SLOTS,
    guidePrompts: GUIDE_PROMPTS,
    /* Exposed for the headless tests only: the ZIP core, the reading
       layer, and the OCR tolerant extraction, exercised in Node. */
    core: {
      crc32Of: crc32Of,
      buildZipParts: buildZipParts,
      readFileFacts: readFileFacts,
      factsFromText: factsFromText,
      normalizeOcrText: normalizeOcrText,
      extractDates: extractDates,
      extractExemptions: extractExemptions,
      extractFees: extractFees,
      isOcrCandidate: isOcrCandidate
    }
  };

  root.AtlasGatePacket = AtlasGatePacket;
  if (typeof module !== 'undefined' && module.exports) module.exports = AtlasGatePacket;
})();

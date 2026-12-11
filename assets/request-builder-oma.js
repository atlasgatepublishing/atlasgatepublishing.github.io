/* Atlas Gate Publishing request builder, Open Meetings Act track.
   Builds a Public Access Counselor Request for Review of an Open
   Meetings Act violation, under Section 3.5 of the Act, 5 ILCS 120/3.5,
   entirely in the reader's browser. It is the second track of the Law
   page builder; the Freedom of Information Act track lives in
   assets/request-builder.js and is a separate tool with a separate
   library. Nothing the reader types is stored, and no letter or input
   ever leaves the reader's device. The one thing the builder sends is
   an anonymous use count to this site's own visit log: the kind of
   event (a letter built, a letter downloaded) and the random visitor
   number the visit logger already keeps. It never carries any text,
   name, date, or answer from the tool. */
var AtlasGateOmaBuilder = (function () {
  'use strict';

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  var MONTH_INDEX = {};
  MONTHS.forEach(function (m, i) { MONTH_INDEX[m.toLowerCase()] = i; });

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* The OMA decisions library ships in this repository as its own data
     file, assets/oma-decisions.js, loaded before this script. The track
     reads it at run time and slots the decisions that match the reader's
     answers into the letter as citations with their holdings. If the
     library is absent, the track still works on the statute alone.
     The defense library (agency side decisions, the ones that found no
     violation) is read the same way when it is loaded. Its entries are
     never cited in a letter. They are used only to warn the reader, on
     screen, when the reader's own facts match a decision that went the
     body's way. */
  var DECISIONS = [];
  try {
    if (typeof AtlasGateOmaDecisions !== 'undefined' && AtlasGateOmaDecisions) {
      DECISIONS = AtlasGateOmaDecisions;
    }
  } catch (e) { DECISIONS = []; }

  var DEFENSE = [];
  try {
    if (typeof AtlasGateDefenseDecisions !== 'undefined' && AtlasGateDefenseDecisions) {
      DEFENSE = AtlasGateDefenseDecisions;
    } else if (typeof AtlasGateDefenseEntries !== 'undefined' && AtlasGateDefenseEntries) {
      DEFENSE = AtlasGateDefenseEntries;
    }
  } catch (e) { DEFENSE = []; }

  function parseDate(s) {
    if (!s) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s).slice(0, 10));
    if (!m) return null;
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  }

  function toISO(d) {
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }

  function formatDateLong(s) {
    var d = parseDate(s);
    if (!d) return String(s || '');
    return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear();
  }

  function todayISO() {
    var n = new Date();
    return n.getFullYear() + '-' + pad2(n.getMonth() + 1) + '-' + pad2(n.getDate());
  }

  function addDays(iso, n) {
    var d = parseDate(iso);
    if (!d) return null;
    d.setUTCDate(d.getUTCDate() + n);
    return toISO(d);
  }

  function daysBetween(aISO, bISO) {
    var a = parseDate(aISO), b = parseDate(bISO);
    if (!a || !b) return null;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function sentence(s) {
    s = clean(s);
    if (!s) return '';
    if (!/[.!?]$/.test(s)) s += '.';
    return s;
  }

  /* Sentence splitting and dedupe, the same discipline as the FOIA
     track: a period ends a sentence only when a new sentence follows,
     and never between two digits, so citations like Section 3.5 are
     not split apart. */
  function splitSentences(text) {
    var out = [];
    var cur = '';
    var s = String(text || '');
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      cur += ch;
      if (ch === '.' || ch === '!' || ch === '?') {
        var prev = i > 0 ? s.charAt(i - 1) : '';
        var j = i + 1;
        while (j < s.length && /\s/.test(s.charAt(j))) j += 1;
        var next = j < s.length ? s.charAt(j) : '';
        var decimal = ch === '.' && /\d/.test(prev) && /\d/.test(next);
        if (!decimal && j > i + 1 && /[A-Z0-9]/.test(next)) {
          out.push(cur);
          cur = '';
          i = j - 1;
        }
      }
    }
    if (clean(cur)) out.push(cur);
    return out;
  }

  function normSentence(s) {
    return clean(s).toLowerCase().replace(/[.!?]+$/, '');
  }

  function dedupeSentences(text) {
    var seen = {};
    var kept = [];
    splitSentences(text).forEach(function (part) {
      var key = normSentence(part);
      if (!key || seen[key]) return;
      seen[key] = 1;
      kept.push(clean(part));
    });
    return kept.join(' ');
  }

  function dedupeLetter(letter) {
    return String(letter || '').split('\n').map(function (line) {
      return dedupeSentences(line);
    }).join('\n');
  }

  /* The nine meeting wrongs the OMA library is keyed to. The label is
     what the reader sees; the short form is what the Re line carries. */
  var WRONGS = {
    'closed-session-discussion': {
      label: 'The body discussed something in closed session that the exception it cited does not cover',
      short: 'closed session discussion outside the exception cited'
    },
    'closed-session-final-action': {
      label: 'The body took final action in closed session',
      short: 'final action taken in closed session'
    },
    'agenda-final-action': {
      label: 'The body took final action on a matter that was not on the agenda, or not identified on it',
      short: 'final action on a matter not on the agenda'
    },
    'public-comment': {
      label: 'Public comment was refused, cut off, or kept behind rules the body never established and recorded',
      short: 'public comment refused or restricted'
    },
    'public-recital': {
      label: 'Before taking final action, the body did not publicly recite the nature of the matter',
      short: 'no public recital before final action'
    },
    'private-meeting': {
      label: 'The members gathered and deliberated with no notice to the public at all',
      short: 'a meeting held with no notice to the public'
    },
    'notice-minutes-recording': {
      label: 'Notice, minutes, or recording failures: notice not given or posted, minutes missing, late, or short of what the Act requires, a closed session not recorded, or recording an open meeting refused',
      short: 'notice, minutes, or recording failures'
    },
    'access-convenience': {
      label: 'The meeting was not convenient and open to the public: a place or time the public could not reasonably attend, or the public kept out',
      short: 'a meeting not convenient and open to the public'
    },
    'subsidiary-body': {
      label: 'A committee or other subsidiary body met and acted as if the Act did not apply to it',
      short: 'a subsidiary body treated as outside the Act'
    }
  };
  var WRONG_ORDER = ['closed-session-discussion', 'closed-session-final-action',
    'agenda-final-action', 'public-comment', 'public-recital', 'private-meeting',
    'notice-minutes-recording', 'access-convenience', 'subsidiary-body'];
  var CLOSED_WHATS = ['closed-session-discussion', 'closed-session-final-action'];

  function wrongList(data) {
    var seen = {};
    (data.wrongs || []).forEach(function (w) { if (WRONGS[w]) seen[w] = 1; });
    return WRONG_ORDER.filter(function (w) { return !!seen[w]; });
  }

  /* Normalize whatever the reader typed for the exception the body
     cited (for example "Section 2(c)(11)", "2(c)(11)", "(c)(11)") to
     the fragment the library keys carry. Returns null when no fragment
     can be read out of the text. */
  function exceptionFragment(text) {
    var t = String(text || '');
    var m = /\(\s*c\s*\)\s*\(\s*(\d{1,2})\s*\)/i.exec(t);
    if (m) return '(c)(' + (+m[1]) + ')';
    return null;
  }

  function entryFragment(d) {
    var ex = d && d.keys && d.keys.exception;
    if (!ex) return null;
    var m = /\(\s*c\s*\)\s*\(\s*(\d{1,2})\s*\)/.exec(String(ex));
    return m ? '(c)(' + (+m[1]) + ')' : null;
  }

  /* Every Section 2(c) fragment an entry is keyed to. Most entries
     carry one; an entry keyed to several carries them in one string,
     and the reader's exception matches if it is anywhere in the set. */
  function entryFragments(d) {
    var ex = d && d.keys && d.keys.exception;
    if (!ex) return [];
    var out = [], m;
    var re = /\(\s*c\s*\)\s*\(\s*(\d{1,2})\s*\)/g;
    while ((m = re.exec(String(ex))) !== null) out.push('(c)(' + (+m[1]) + ')');
    return out;
  }

  /* When the reader states the exception the body cited, an entry
     keyed only to a different exception does not support the closed
     session discussion issue: its holding construes the scope of an
     exception the body never relied on. The block reaches that issue
     only. The same entry can still support any other wrong it matches
     (a consensus in closed session is final action whatever exception
     was cited, and the duties to record and to keep minutes do not
     turn on the exception either), and entries keyed to no exception,
     the failures to cite one, to record, and to keep minutes, always
     stay. */
  function exceptionBlocks(d, frag) {
    if (!frag) return false;
    var frags = entryFragments(d);
    if (!frags.length) return false;
    return frags.indexOf(frag) < 0;
  }

  /* Topics the reader's answers raise beyond the wrongs themselves:
     what they hold as proof, and a meeting held remotely. On this
     library every entry carries a wrong, so a topic match cites only
     an entry that carries no wrong of its own and is keyed by topic
     alone, the same conditional place topics hold in the FOIA track.
     A topic never widens a match beyond that. */
  function raisedTopics(data) {
    var topics = {};
    (data.proof || []).forEach(function (p) {
      if (p === 'agenda') topics.agenda = 1;
      if (p === 'minutes') topics.minutes = 1;
      if (p === 'recording') topics.recording = 1;
      if (p === 'notice') topics.notice = 1;
    });
    if (data.remote) topics['remote-meeting'] = 1;
    return topics;
  }

  function entryMatches(d, data, wrongs, topics, frag) {
    var k = d.keys || {};
    if (k.track && k.track !== 'oma') return false;
    var kw = k.what || [];
    var whatHit = kw.some(function (w) { return wrongs.indexOf(w) >= 0; });
    if (whatHit) return true;
    var frags = entryFragments(d);
    if (frag && frags.indexOf(frag) >= 0 &&
      wrongs.some(function (w) { return CLOSED_WHATS.indexOf(w) >= 0; })) return true;
    if (kw.length === 0 &&
      (k.topics || []).some(function (t) { return !!topics[t]; })) return true;
    return false;
  }

  /* Match the reader's facts against both libraries. Requester side
     decisions come back as citations, grouped by the wrong each one
     supports. Agency side decisions are never citations: when the
     reader's facts match one, it comes back as a warning instead. */
  function citationsForOma(data, libs) {
    libs = libs || {};
    var requester = libs.decisions || DECISIONS;
    var defense = libs.defense || DEFENSE;
    var wrongs = wrongList(data);
    var topics = raisedTopics(data);
    var frag = exceptionFragment(data.exceptionCited);
    var citations = [], seen = {}, byWrong = {};
    wrongs.forEach(function (w) { byWrong[w] = []; });
    requester.forEach(function (d) {
      if (!d || d.side === 'agency') return;
      if (seen[d.id]) return;
      if (!entryMatches(d, data, wrongs, topics, frag)) return;
      var blocked = exceptionBlocks(d, frag);
      var placed = false;
      (d.keys.what || []).forEach(function (w) {
        if (wrongs.indexOf(w) < 0) return;
        if (blocked && w === 'closed-session-discussion') return;
        if (byWrong[w].indexOf(d.id) < 0) byWrong[w].push(d.id);
        placed = true;
      });
      /* A decision matched on the exception alone, with none of its
         wrongs among the reader's, rides with the closed session
         discussion issue, which is the issue the exception belongs to.
         It is never the blocked kind: the exception is what matched. */
      if (!placed && !blocked && wrongs.indexOf('closed-session-discussion') >= 0 &&
        entryFragments(d).indexOf(frag) >= 0) {
        byWrong['closed-session-discussion'].push(d.id);
        placed = true;
      }
      if (placed) {
        seen[d.id] = 1;
        citations.push(d.id);
      }
    });
    var warnings = [];
    var allDefense = defense.slice();
    requester.forEach(function (d) { if (d && d.side === 'agency') allDefense.push(d); });
    allDefense.forEach(function (d) {
      if (!d) return;
      if (entryMatches(d, data, wrongs, topics, frag)) {
        warnings.push({
          id: d.id, cite: d.cite,
          text: 'Before you file, know this: on facts like yours, the Counselor has ' +
            'sided with the public body before. In ' + d.cite + ', the Counselor held ' +
            'that ' + clean(d.holding).replace(/\.$/, '') + '. The letter below does ' +
            'not cite that opinion, because it does not support your side. Filing is ' +
            'still yours to make, and the Counselor decides each case on its own ' +
            'record, but go in knowing this decision is in the file.'
        });
      }
    });
    return { citations: citations, byWrong: byWrong, warnings: warnings };
  }

  function decisionById(id, libs) {
    var list = (libs && libs.decisions) || DECISIONS;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function decisionSentence(id, libs) {
    var d = decisionById(id, libs);
    return d ? d.letterText : '';
  }

  /* Read what the reader pastes (a meeting notice, an agenda, minutes,
     or the body's answer to a complaint) and pull out the meeting date,
     a guess at the body's name, any Section 2(c) exception cited, and
     the wrongs the words suggest. Everything found is a suggestion the
     reader checks in the form; the form, not the paste, is what the
     letter is built from. Runs on the reader's device only. */
  function analyzeMeetingText(text) {
    var t = String(text || '');
    var out = { dateISO: null, dateText: null, body: null, exception: null,
      wrongs: [], found: { agenda: /agenda/i.test(t), minutes: /minutes/i.test(t),
      notice: /notice/i.test(t), closedSession: /closed session|executive session/i.test(t) } };

    var dates = [];
    var re1 = /([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/g, m;
    while ((m = re1.exec(t)) !== null) {
      var mon = MONTH_INDEX[m[1].toLowerCase()];
      if (mon !== undefined) {
        dates.push({ idx: m.index, iso: m[3] + '-' + pad2(mon + 1) + '-' + pad2(+m[2]), text: m[0] });
      }
    }
    if (!dates.length) {
      var re2 = /(\d{1,2})\/(\d{1,2})\/(\d{4})/g;
      while ((m = re2.exec(t)) !== null) {
        dates.push({ idx: m.index, iso: m[3] + '-' + pad2(+m[1]) + '-' + pad2(+m[2]), text: m[0] });
      }
    }
    if (dates.length) {
      var pick = dates[0];
      var meetIdx = t.toLowerCase().indexOf('meeting');
      if (meetIdx >= 0) {
        var best = null, bestDist = Infinity;
        dates.forEach(function (d) {
          var dist = Math.abs(d.idx - meetIdx);
          if (dist < bestDist) { bestDist = dist; best = d; }
        });
        if (best) pick = best;
      }
      out.dateISO = pick.iso;
      out.dateText = pick.text;
    }

    var em = /2\s*\(\s*c\s*\)\s*\(\s*(\d{1,2})\s*\)/.exec(t);
    if (em) out.exception = '(c)(' + (+em[1]) + ')';

    var bodyPatterns = [
      /Board of Trustees of the [A-Z][A-Za-z .'\u2019-]+/,
      /Village of [A-Z][A-Za-z .'\u2019-]+/,
      /City of [A-Z][A-Za-z .'\u2019-]+/,
      /[A-Z][A-Za-z .'\u2019-]+ County Board/,
      /[A-Z][A-Za-z .'\u2019-]+ School District(?: No\.? \d+)?/,
      /[A-Z][A-Za-z .'\u2019-]+ Park District/,
      /[A-Z][A-Za-z .'\u2019-]+ Fire Protection District/,
      /[A-Z][A-Za-z .'\u2019-]+ Public Library District/,
      /[A-Z][A-Za-z .'\u2019-]+ Township Board/,
      /[A-Z][A-Za-z .'\u2019-]+ Township/
    ];
    for (var i = 0; i < bodyPatterns.length; i++) {
      var bm = bodyPatterns[i].exec(t);
      if (bm) {
        var name = clean(bm[0]).replace(/[\s,;:]+$/, '');
        name = name.replace(/\s+(held|met|meeting|meets|on|at|will|special|regular|the)$/i, '');
        if (name.length >= 4) { out.body = name; break; }
      }
    }

    function near(reA, reB, window) {
      var a = reA.exec(t);
      if (!a) return false;
      var start = Math.max(0, a.index - window);
      var end = Math.min(t.length, a.index + a[0].length + window);
      return reB.test(t.slice(start, end));
    }
    var wrongs = {};
    if (out.found.closedSession) {
      wrongs['closed-session-discussion'] = 1;
      if (near(/closed session|executive session/i,
        /final action|voted|vote|approved|adopted|decided|consensus|appointed|hired|fired/i, 120)) {
        wrongs['closed-session-final-action'] = 1;
      }
    }
    if (/not (included|listed|identified) on the agenda|no agenda item|not on the agenda|absent from the agenda/i.test(t)) {
      wrongs['agenda-final-action'] = 1;
    }
    if (/public comment/i.test(t) &&
      /refus|denied|not (be )?allowed|no opportunity|would not (let|allow)|cut off|prevented/i.test(t)) {
      wrongs['public-comment'] = 1;
    }
    if (/recit/i.test(t) && /no |not |without|fail|never/i.test(t)) {
      wrongs['public-recital'] = 1;
    }
    if (/(without|no) (public )?notice|never (posted|published|gave) (any )?notice/i.test(t)) {
      if (/met|gather|convened|held/i.test(t)) wrongs['private-meeting'] = 1;
      else wrongs['notice-minutes-recording'] = 1;
    }
    if (/minutes/i.test(t) && /not approved|never approved|no minutes|not (made )?available|refused/i.test(t)) {
      wrongs['notice-minutes-recording'] = 1;
    }
    if (/not allowed to record|refused[^.]{0,40}record|recording[^.]{0,20}(prohibit|barred|refused)|stopped[^.]{0,20}record/i.test(t)) {
      wrongs['notice-minutes-recording'] = 1;
    }
    out.wrongs = WRONG_ORDER.filter(function (w) { return !!wrongs[w]; });
    return out;
  }

  /* The 60 day clock of Section 3.5, counted from the meeting. Returns
     the deadline, the days left, and a warning when the window has
     closed or is close to closing. */
  function clockFor(meetingISO, today) {
    var deadline = meetingISO ? addDays(meetingISO, 60) : null;
    var since = (meetingISO && today) ? daysBetween(meetingISO, today) : null;
    var left = (deadline && today) ? daysBetween(today, deadline) : null;
    var level = null, text = '';
    if (since !== null && since > 60) {
      level = 'late';
      text = 'Warning: the 60 day window may have closed. A Request for Review of an ' +
        'Open Meetings Act violation must be filed within 60 calendar days after the ' +
        'alleged violation, under Section 3.5 of the Act, 5 ILCS 120/3.5. Counting ' +
        'from the meeting of ' + formatDateLong(meetingISO) + ', the last day was ' +
        formatDateLong(deadline) + '. The Public Access Counselor can refuse a filing ' +
        'that arrives late, and nothing pauses the clock, not negotiation with the ' +
        'body and not further letters to it. The letter below is still built, in case ' +
        'the date of the violation differs from the date entered here. One exception ' +
        'is written into Section 3.5(a) itself: if the facts were not discovered ' +
        'within the 60 days, a person using reasonable diligence may file within ' +
        '60 days after discovering them, up to two years after the violation. If ' +
        'that is your case, the filing should say when the facts were discovered. ' +
        'Otherwise, do not count on a late filing being accepted.';
    } else if (left !== null && left <= 10) {
      level = 'near';
      text = 'Warning: the 60 day window is closing. Counting from the meeting of ' +
        formatDateLong(meetingISO) + ', the last day to file a Request for Review ' +
        'under Section 3.5 of the Act, 5 ILCS 120/3.5, is ' + formatDateLong(deadline) +
        ', ' + left + (left === 1 ? ' day' : ' days') + ' from today. File before ' +
        'that date; nothing pauses the clock.';
    }
    return { deadline: deadline, daysSince: since, daysLeft: left, level: level, text: text };
  }

  /* Exhibits, in a fixed order: what gives notice of the meeting first,
     then the agenda, the minutes, any recording, the reader's own
     notes, and any letter the reader already sent the body. */
  var PROOF_LABELS = {
    notice: 'the notice of the meeting',
    agenda: 'the agenda for the meeting',
    minutes: 'the minutes of the meeting',
    recording: 'a recording of the meeting',
    notes: 'my contemporaneous notes of the meeting'
  };
  var PROOF_ORDER = ['notice', 'agenda', 'minutes', 'recording', 'notes'];

  /* What each exhibit proves, in one clause, stated where the letter
     references the exhibit. The clauses say only what the document
     itself is, on the reader's own answers about what they hold. */
  var PROOF_CLAUSES = {
    notice: 'which shows the notice the public was given of the meeting',
    agenda: 'which shows the matters the body said it would take up',
    minutes: 'which show the record the body kept of the meeting',
    recording: 'which shows what was said and done at the meeting',
    notes: 'which show what I observed as the meeting happened',
    prior: 'which shows that I raised this violation with the body before filing'
  };

  /* Exhibit letters, on the packet convention the packet builder
     uses: the filing letter itself is unnumbered, and the documents
     behind it are lettered A, B, C in the order the letter references
     them. The lettering runs past Z the same way the packet
     builder's does. */
  function exhibitLetter(n) {
    var s = '';
    n = n - 1;
    do { s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0);
    return s;
  }

  function exhibitList(data) {
    var out = [];
    PROOF_ORDER.forEach(function (p) {
      if ((data.proof || []).indexOf(p) >= 0) {
        out.push({ kind: p, label: PROOF_LABELS[p] });
      }
    });
    if (data.prior === 'wrote') {
      out.push({ kind: 'prior', label: 'my letter to the body' +
        (data.priorDate ? ' dated ' + formatDateLong(data.priorDate) : '') });
    }
    out.forEach(function (ex, i) { ex.n = i + 1; ex.letter = exhibitLetter(i + 1); });
    return out;
  }

  /* One issue per wrong the reader alleges. The lead states the
     reader's facts, in the reader's own words where the form took them;
     the law is carried by the decisions the matcher slotted in after
     it. A wrong with no matched decision still goes in, on the facts
     alone: an unknown match must never silence an allegation, and the
     letter asserts no holding it cannot point to. */
  function issueLead(wrong, data) {
    var body = clean(data.body) || 'the body';
    var frag = exceptionFragment(data.exceptionCited);
    var subject = clean(data.subject);
    switch (wrong) {
      case 'closed-session-discussion':
        return 'At the meeting, ' + body + ' went into closed session' +
          (frag ? ' under Section 2' + frag : '') +
          (subject ? ' and discussed ' + subject : '') +
          '. A closed session may reach only the matters the exception cited ' +
          'covers. I ask the Counselor to review whether the discussion stayed ' +
          'inside it.';
      case 'closed-session-final-action':
        return 'At the meeting, ' + body + ' took final action in closed session' +
          (subject ? ', on ' + subject : '') +
          '. Final action belongs in open session, and I ask the Counselor to ' +
          'review the action taken behind closed doors.';
      case 'agenda-final-action':
        return 'At the meeting, ' + body + ' took final action' +
          (subject ? ' on ' + subject : '') +
          ', a matter that was not on the agenda for the meeting' +
          (clean(data.agendaSaid) ? ' (the agenda said: ' + clean(data.agendaSaid) + ')' : '') +
          '. I ask the Counselor to review that action.';
      case 'public-comment':
        return 'At the meeting, ' + body + ' refused or restricted public comment' +
          (subject ? ': ' + subject : '') +
          '. I ask the Counselor to review the refusal under the rules the Act ' +
          'requires for public comment.';
      case 'public-recital':
        return 'At the meeting, before taking final action' +
          (subject ? ' on ' + subject : '') + ', ' + body + ' did not publicly ' +
          'recite the nature of the matter under consideration, or the other ' +
          'information the public needed to know the business being conducted. ' +
          'I ask the Counselor to review that failure.';
      case 'private-meeting':
        return 'On or about ' + formatDateLong(data.meetingDate) + ', the members ' +
          'of ' + body + ' gathered and deliberated' +
          (subject ? ' on ' + subject : '') +
          ' with no notice to the public at all. A gathering the Act counts as ' +
          'a meeting carries the Act notice duties, and I ask the Counselor to ' +
          'review it.';
      case 'notice-minutes-recording':
        return 'Around the meeting of ' + formatDateLong(data.meetingDate) + ', ' +
          body + ' failed in the duties the Act sets for notice, minutes, and ' +
          'recordings' + (subject ? ': ' + subject : '') +
          '. I ask the Counselor to review each failure.';
      case 'access-convenience':
        return 'The meeting of ' + formatDateLong(data.meetingDate) + ' was not ' +
          'held at a place and time convenient and open to the public' +
          (subject ? ': ' + subject : '') +
          '. I ask the Counselor to review whether the public could actually ' +
          'attend.';
      case 'subsidiary-body':
        return 'A committee or other subsidiary body of ' + body + ' met' +
          (subject ? ' and took up ' + subject : '') +
          ' as if the Open Meetings Act did not apply to it. I ask the ' +
          'Counselor to review whether that body is a public body under the Act ' +
          'and whether its meeting complied.';
    }
    return '';
  }

  function reliefItems(data, wrongs) {
    var items = ['Find that ' + (clean(data.body) || 'the body') + ' violated the ' +
      'Open Meetings Act, for the reasons set out in the issues above.'];
    var seen = {};
    function push(key, text) {
      if (seen[key]) return;
      seen[key] = 1;
      items.push(text);
    }
    wrongs.forEach(function (w) {
      switch (w) {
        case 'closed-session-discussion':
          push('release', 'Direct the body to make available to the public the ' +
            'verbatim recording and the minutes of the closed session of ' +
            formatDateLong(data.meetingDate) + ', to the extent the discussion or ' +
            'action fell outside the exception the body cited.');
          break;
        case 'closed-session-final-action':
          push('release', 'Direct the body to make available to the public the ' +
            'verbatim recording and the minutes of the closed session of ' +
            formatDateLong(data.meetingDate) + ', to the extent the discussion or ' +
            'action fell outside the exception the body cited.');
          push('retake', 'Direct the body to take no reliance on the action taken ' +
            'in closed session unless and until the action is taken again at an ' +
            'open meeting, after proper notice, on an agenda that identifies the ' +
            'matter, and with the public recital the Act requires.');
          break;
        case 'agenda-final-action':
          push('retake', 'Direct the body to take no reliance on the action taken ' +
            'at that meeting unless and until the action is taken again at an ' +
            'open meeting, after proper notice, on an agenda that identifies the ' +
            'matter, and with the public recital the Act requires.');
          break;
        case 'public-recital':
          push('retake', 'Direct the body to take no reliance on the action taken ' +
            'at that meeting unless and until the action is taken again at an ' +
            'open meeting, after proper notice, on an agenda that identifies the ' +
            'matter, and with the public recital the Act requires.');
          push('recital', 'Direct the body, before taking final action at any ' +
            'meeting, to publicly recite the nature of the matter under ' +
            'consideration and the other information the Act requires.');
          break;
        case 'notice-minutes-recording':
          push('minutes', 'Direct the body to prepare, approve, and make ' +
            'available minutes that record what the Act requires, and to amend ' +
            'the minutes of the meeting of ' + formatDateLong(data.meetingDate) +
            ' where they fall short of it.');
          break;
        case 'public-comment':
          push('comment', 'Direct the body to permit public comment at its ' +
            'meetings under rules that are established and recorded, as the Act ' +
            'requires.');
          break;
        case 'private-meeting':
          push('notice', 'Direct the body to give the notice the Act requires ' +
            'before any gathering at which its members deliberate, and to ' +
            'conduct the business taken up at that gathering again in the open.');
          break;
        case 'access-convenience':
          push('access', 'Direct the body to hold its meetings at places and ' +
            'times that are convenient and open to the public.');
          break;
        case 'subsidiary-body':
          push('subsidiary', 'Find that the committee or subsidiary body is a ' +
            'public body under the Act, and direct it to comply with the Act.');
          break;
      }
    });
    items.push('Direct the body to conduct its future meetings in full ' +
      'compliance with the Open Meetings Act.');
    items.push('Issue a binding opinion under Section 3.5 of the Act, ' +
      '5 ILCS 120/3.5.');
    return items;
  }

  function omaLetter(data, match, libs) {
    var wrongs = wrongList(data);
    var exhibits = exhibitList(data);
    var L = [];
    L.push(formatDateLong(data.today));
    L.push('');
    L.push('Public Access Counselor');
    L.push('Office of the Illinois Attorney General');
    L.push('500 S. 2nd Street');
    L.push('Springfield, Illinois 62701');
    L.push('');
    L.push('Re: Request for Review, ' + data.name + ' v. ' + data.body +
      '; meeting of ' + formatDateLong(data.meetingDate) + '; ' +
      wrongs.map(function (w) { return WRONGS[w].short; }).join('; '));
    L.push('');
    L.push('Dear Public Access Counselor:');
    L.push('');
    L.push('I request review of violations of the Illinois Open Meetings Act, ' +
      '5 ILCS 120, at a meeting of ' + data.body +
      (clean(data.committee) ? ', acting through its ' + clean(data.committee) : '') +
      ', held on ' + formatDateLong(data.meetingDate) + ', under Section 3.5 of ' +
      'the Act, 5 ILCS 120/3.5. I ask the Counselor to issue a binding opinion ' +
      'under Section 3.5.');
    L.push('');
    L.push('The meeting');
    L.push('');
    var meeting = [];
    meeting.push((clean(data.committee) ? 'The ' + clean(data.committee) + ' of ' : '') +
      data.body + ' met on ' + formatDateLong(data.meetingDate) +
      (data.meetingKind === 'special' ? ', at a special meeting' : '') +
      (data.meetingKind === 'committee' ? ', at a committee meeting' : '') +
      (data.remote ? '. The meeting was held remotely' : '') + '.');
    if (data.attended === 'yes') meeting.push('I attended the meeting.');
    if (data.attended === 'no') meeting.push('I did not attend the meeting.');
    if (clean(data.subject)) meeting.push(sentence('The matter at issue: ' + clean(data.subject)));
    if (clean(data.agendaSaid)) {
      meeting.push(sentence('The agenda for the meeting said: ' + clean(data.agendaSaid)));
    }
    if (data.prior === 'wrote') {
      meeting.push(sentence('On ' + (data.priorDate ? formatDateLong(data.priorDate) : 'a date after the meeting') +
        ' I wrote to the body' +
        (clean(data.priorText) ? ' and asked it to ' + clean(data.priorText) : ' and raised this violation with it')));
    }
    if (exhibits.length) {
      meeting.push('What I hold is enclosed: ' + exhibits.map(function (ex) {
        return 'Exhibit ' + ex.letter + ', ' + ex.label + ', ' + PROOF_CLAUSES[ex.kind];
      }).join('; ') + '.');
    } else {
      meeting.push('I hold no copy of the notice, agenda, minutes, or a ' +
        'recording of the meeting. The body keeps them, and I ask the ' +
        'Counselor to obtain them from the body in the course of the review.');
    }
    L.push(meeting.join(' '));
    L.push('');
    wrongs.forEach(function (w, i) {
      L.push('Issue ' + (i + 1));
      L.push('');
      var parts = [issueLead(w, data)];
      (match.byWrong[w] || []).forEach(function (id) {
        var s = decisionSentence(id, libs);
        if (s) parts.push(s);
      });
      L.push(parts.join(' '));
      L.push('');
    });
    L.push('Relief requested');
    L.push('');
    L.push('I ask the Counselor to:');
    reliefItems(data, wrongs).forEach(function (item, i) {
      L.push((i + 1) + '. ' + item);
    });
    L.push('I also preserve my right to file suit under Section 3 of the ' +
      'Act and to seek administrative review under Section 7.5 of the Act.');
    L.push('');
    L.push('Respectfully submitted,');
    L.push('');
    L.push(data.name);
    L.push(data.contact);
    if (exhibits.length) {
      L.push('');
      L.push('Enclosures: ' + exhibits.map(function (ex) {
        return 'Exhibit ' + ex.letter + ', ' + ex.label;
      }).join('. ') + '.');
    }
    return dedupeLetter(L.join('\n'));
  }

  function buildOma(data, libs) {
    data = data || {};
    data.today = data.today || todayISO();
    var match = citationsForOma(data, libs);
    var clock = clockFor(data.meetingDate, data.today);
    return {
      letter: omaLetter(data, match, libs),
      warning: clock.level ? clock.text : null,
      warningLevel: clock.level,
      deadline: clock.deadline,
      daysSince: clock.daysSince,
      daysLeft: clock.daysLeft,
      citations: match.citations,
      byWrong: match.byWrong,
      defenseWarnings: match.warnings,
      exhibits: exhibitList(data)
    };
  }

  var api = {
    buildOma: buildOma,
    citationsForOma: citationsForOma,
    analyzeMeetingText: analyzeMeetingText,
    clockFor: clockFor,
    exceptionFragment: exceptionFragment,
    exhibitList: exhibitList,
    formatDateLong: formatDateLong,
    addDays: addDays,
    daysBetween: daysBetween,
    todayISO: todayISO,
    WRONGS: WRONGS,
    WRONG_ORDER: WRONG_ORDER
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.AtlasGateOmaBuilder = api;
  }
  return api;
})();

/* Browser wiring for the Open Meetings Act section of the Law page.
   Reads field values, calls the pure builder above, writes the finished
   letter into a read only text area. It sends nothing anywhere. The
   wiring no-ops on any page that does not carry the rb3 form. */
(function () {
  if (typeof document === 'undefined' || !document.getElementById) return;
  var OB = (typeof AtlasGateOmaBuilder !== 'undefined') ? AtlasGateOmaBuilder : null;
  if (!OB) return;

  function $(id) { return document.getElementById(id); }

  /* Anonymous use counting, through the site's own visit log, on the
     same terms as the FOIA track: the beacon carries only the event
     kind and the random visitor number the visit logger already keeps
     in this browser. It never carries any text, name, date, or answer
     from the tool. The server side list of build kinds must include
     oma-build for the count to be kept; until it does, the beacon is
     dropped silently and nothing else changes. */
  function rbVid() {
    try {
      var v = window.localStorage.getItem('ag_vid');
      if (v) return v;
    } catch (e) {}
    try {
      var parts = document.cookie ? document.cookie.split(';') : [];
      for (var i = 0; i < parts.length; i++) {
        var kv = parts[i].split('=');
        if (kv[0] && kv[0].trim() === 'ag_vid' && kv[1]) return kv.slice(1).join('=').trim();
      }
    } catch (e) {}
    return '';
  }
  function rbBeacon(kind) {
    try {
      if (typeof navigator === 'undefined' || !navigator.sendBeacon) return;
      navigator.sendBeacon('/api/log', JSON.stringify({
        p: '/your-right-to-know.html', ev: 'build', d: kind, v: rbVid()
      }));
    } catch (e) {}
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function onReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else { fn(); }
  }

  onReady(function () {
    if (!$('rb3-build')) return;

    var currentLetter = '';
    var sigState = { drawn: false, typedEl: null };

    function checkedValues(cls) {
      var out = [];
      var boxes = document.querySelectorAll('.' + cls);
      for (var i = 0; i < boxes.length; i++) {
        if (boxes[i].checked) out.push(boxes[i].value);
      }
      return out;
    }
    function setChecked(cls, value, on) {
      var boxes = document.querySelectorAll('.' + cls);
      for (var i = 0; i < boxes.length; i++) {
        if (boxes[i].value === value) boxes[i].checked = !!on;
      }
    }

    function collect() {
      var priorSel = $('rb3-prior') ? $('rb3-prior').value : 'none';
      return {
        name: $('rb3-name').value,
        contact: $('rb3-contact').value,
        body: $('rb3-body').value,
        committee: $('rb3-committee') ? $('rb3-committee').value : '',
        meetingDate: $('rb3-date').value,
        meetingKind: $('rb3-kind') ? $('rb3-kind').value : 'regular',
        remote: $('rb3-remote') ? !!$('rb3-remote').checked : false,
        wrongs: checkedValues('rb3-wrong'),
        exceptionCited: $('rb3-exception') ? $('rb3-exception').value : '',
        subject: $('rb3-subject') ? $('rb3-subject').value : '',
        agendaSaid: $('rb3-agenda') ? $('rb3-agenda').value : '',
        proof: checkedValues('rb3-proof'),
        attended: $('rb3-attended') ? $('rb3-attended').value : 'unknown',
        prior: priorSel,
        priorDate: $('rb3-priordate') ? $('rb3-priordate').value : '',
        priorText: $('rb3-priortext') ? $('rb3-priortext').value : ''
      };
    }

    function showClock() {
      var wrap = $('rb3-warn'), txt = $('rb3-warn-text');
      if (!wrap || !txt) return;
      var d = $('rb3-date').value;
      if (!d) { wrap.style.display = 'none'; return; }
      var clock = OB.clockFor(d, OB.todayISO());
      if (clock.level) {
        txt.textContent = clock.text;
        wrap.style.display = '';
      } else {
        wrap.style.display = 'none';
      }
    }
    if ($('rb3-date')) $('rb3-date').addEventListener('change', showClock);

    function showPrior() {
      var wrap = $('rb3-prior-wrap');
      if (!wrap) return;
      wrap.style.display = ($('rb3-prior').value === 'wrote') ? '' : 'none';
    }
    if ($('rb3-prior')) $('rb3-prior').addEventListener('change', showPrior);
    showPrior();

    /* Intake: read the pasted text on this device and prefill the form. */
    if ($('rb3-read')) {
      $('rb3-read').addEventListener('click', function () {
        var text = $('rb3-paste').value;
        var note = $('rb3-read-note');
        var findings = $('rb3-findings');
        if (!text || !text.replace(/\s+/g, '')) {
          if (note) note.textContent = 'Paste the notice, agenda, minutes, or the body answer first, then read it.';
          return;
        }
        var a = OB.analyzeMeetingText(text);
        if (findings) findings.innerHTML = '';
        var lines = [];
        if (a.dateISO) {
          $('rb3-date').value = a.dateISO;
          showClock();
          lines.push('it found a date, ' + a.dateText + ', and put it in the meeting date box as the meeting date. Check it: the 60 day clock runs from the meeting.');
        } else {
          lines.push('it did not find a date it could read. Put the meeting date in the date box yourself; the 60 day clock runs from the meeting.');
        }
        if (a.body) {
          $('rb3-body').value = a.body;
          lines.push('it read the body as ' + a.body + '. If that is not the body that met, fix the name in the form.');
        }
        if (a.exception) {
          if ($('rb3-exception')) $('rb3-exception').value = 'Section 2' + a.exception;
          lines.push('it found the closed session exception the body cited, Section 2' + a.exception + ', and put it in the exception box.');
        }
        if (a.wrongs.length) {
          a.wrongs.forEach(function (w) { setChecked('rb3-wrong', w, true); });
          lines.push('the words suggest these wrongs, now checked in the form: ' +
            a.wrongs.map(function (w) { return OB.WRONGS[w].short; }).join('; ') +
            '. Uncheck any that did not happen, and check any it missed.');
        } else {
          lines.push('the words did not point to any one wrong on the list. Check the wrongs yourself in the form below.');
        }
        if (a.found.agenda || a.found.minutes) {
          lines.push('it found the words ' +
            [a.found.agenda ? 'agenda' : null, a.found.minutes ? 'minutes' : null]
              .filter(function (x) { return !!x; }).join(' and ') +
            ' in what you pasted. If you hold copies, check them in the proof list so they go in the letter as exhibits.');
        }
        if (findings) {
          var head = el('p', 'rbnote', 'What the tool read, all of it on your own device:');
          findings.appendChild(head);
          var ul = el('ul', 'rbnext');
          lines.forEach(function (line) { ul.appendChild(el('li', null, line)); });
          findings.appendChild(ul);
        }
        if (note) note.textContent = 'Checked against what you pasted. Fix anything wrong in the form before you build; the letter is built from the form, not from the paste.';
      });
    }

    function sigTextFor(letter, closing) {
      if (!letter) return letter;
      var insert = null;
      if (sigState.typedEl && sigState.typedEl.value.replace(/\s+/g, '')) {
        insert = sigState.typedEl.value;
      } else if (sigState.drawn) {
        insert = '(Signed on screen. My drawn signature appears on the printed copy.)';
      }
      if (!insert) return letter;
      var cut = letter.indexOf(closing);
      if (cut < 0) return letter;
      cut += closing.length;
      return letter.slice(0, cut) + '\n' + insert + letter.slice(cut);
    }

    function renderMirror() {
      var mirror = $('rb3-mirror');
      if (!mirror) return;
      mirror.textContent = '';
      var letter = currentLetter;
      if (!letter) { mirror.textContent = ''; return; }
      var closing = 'Respectfully submitted,';
      var cut = letter.indexOf(closing);
      if (cut < 0 || (!sigState.drawn && !(sigState.typedEl && sigState.typedEl.value.replace(/\s+/g, '')))) {
        mirror.textContent = sigTextFor(letter, closing);
        return;
      }
      cut += closing.length;
      mirror.appendChild(document.createTextNode(letter.slice(0, cut) + '\n'));
      if (sigState.drawn) {
        var pad = $('rb3-sig-pad');
        if (pad && pad.toDataURL) {
          var img = document.createElement('img');
          img.className = 'rbsigimg';
          img.src = pad.toDataURL('image/png');
          mirror.appendChild(img);
          mirror.appendChild(document.createTextNode('\n'));
        }
      } else if (sigState.typedEl && sigState.typedEl.value.replace(/\s+/g, '')) {
        var span = el('span', 'rbsigtyped', sigState.typedEl.value);
        mirror.appendChild(span);
        mirror.appendChild(document.createTextNode('\n'));
      }
      mirror.appendChild(document.createTextNode(letter.slice(cut)));
    }

    $('rb3-build').addEventListener('click', function () {
      var data = collect();
      var res = OB.buildOma(data);
      currentLetter = res.letter;
      var out = $('rb3-output');
      if (out) out.value = currentLetter;
      renderMirror();
      var wrap = $('rb3-warn'), txt = $('rb3-warn-text');
      if (wrap && txt) {
        if (res.warning) {
          txt.textContent = res.warning;
          wrap.style.display = '';
        } else { wrap.style.display = 'none'; }
      }
      var def = $('rb3-defwarn');
      if (def) {
        def.innerHTML = '';
        res.defenseWarnings.forEach(function (w) {
          var box = el('div', 'rbwarn');
          box.appendChild(el('p', null, w.text));
          def.appendChild(box);
        });
        def.style.display = res.defenseWarnings.length ? '' : 'none';
      }
      var note = $('rb3-note');
      if (note) {
        note.textContent = 'Your Request for Review is ready. Print it or copy it, sign ' +
          'it, and attach the copies in the checklist below. Keep a copy of the ' +
          'complete filing exactly as you send it, exhibits included, and keep proof ' +
          'of the filing date: the sent email in your mailbox if you file by email, ' +
          'or the mailing receipt if you file by mail. ' +
          (res.citations.length
            ? 'The letter cites ' + res.citations.length + ' binding opinion' +
              (res.citations.length === 1 ? '' : 's') + ' under the Open Meetings Act.'
            : 'No binding opinion in the library matched your answers, so the letter ' +
              'goes on your facts and the Act alone.');
      }
      var next = $('rb3-next');
      if (next) next.style.display = '';
      var clockLine = $('rb3-next-clock');
      if (clockLine && res.deadline) {
        clockLine.textContent = 'Your 60 days run from the meeting: the last day to ' +
          'file is ' + OB.formatDateLong(res.deadline) + '.';
      }
      var check = $('rb3-checkwrap');
      if (check) check.style.display = '';
      rbBeacon('oma-build');
    });

    if ($('rb3-copy')) {
      $('rb3-copy').addEventListener('click', function () {
        var out = $('rb3-output');
        if (!out || !out.value) return;
        out.focus();
        out.select();
        try { document.execCommand('copy'); } catch (e) {}
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(out.value);
        }
      });
    }
    if ($('rb3-download')) {
      $('rb3-download').addEventListener('click', function () {
        if (!currentLetter) return;
        var text = sigTextFor(currentLetter, 'Respectfully submitted,');
        var blob = new Blob([text], { type: 'text/plain' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'oma-request-for-review.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        rbBeacon('download');
      });
    }
    if ($('rb3-print')) {
      $('rb3-print').addEventListener('click', function () {
        renderMirror();
        window.print();
      });
    }
    if ($('rb3-check-print')) {
      $('rb3-check-print').addEventListener('click', function () { window.print(); });
    }

    /* Signature pad, the same pattern as the FOIA track: draw on the
       canvas or type the name; the signature stays on this device. */
    var pad = $('rb3-sig-pad');
    sigState.typedEl = $('rb3-sig-type');
    if (sigState.typedEl) {
      sigState.typedEl.addEventListener('input', renderMirror);
    }
    if (pad && pad.getContext) {
      var ctx = pad.getContext('2d');
      var drawing = false, last = null;
      function pos(ev) {
        var r = pad.getBoundingClientRect();
        var src = (ev.touches && ev.touches[0]) ? ev.touches[0] : ev;
        return { x: src.clientX - r.left, y: src.clientY - r.top };
      }
      function start(ev) {
        drawing = true;
        last = pos(ev);
        ev.preventDefault();
      }
      function move(ev) {
        if (!drawing) return;
        var p = pos(ev);
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        last = p;
        sigState.drawn = true;
        renderMirror();
        ev.preventDefault();
      }
      function stop() { drawing = false; }
      pad.addEventListener('mousedown', start);
      pad.addEventListener('mousemove', move);
      pad.addEventListener('mouseup', stop);
      pad.addEventListener('mouseleave', stop);
      pad.addEventListener('touchstart', start, { passive: false });
      pad.addEventListener('touchmove', move, { passive: false });
      pad.addEventListener('touchend', stop);
      if ($('rb3-sig-clear')) {
        $('rb3-sig-clear').addEventListener('click', function () {
          ctx.clearRect(0, 0, pad.width, pad.height);
          sigState.drawn = false;
          if (sigState.typedEl) sigState.typedEl.value = '';
          renderMirror();
        });
      }
    }
  });
})();

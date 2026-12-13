/* Atlas Gate Publishing request builder.
   Builds a citizen FOIA request letter (stage one) and a Public Access
   Counselor Request for Review (stage two) entirely in the reader's browser.
   Nothing the reader types is stored, and no letter or input ever leaves
   the reader's device. The one thing the builder sends is an anonymous
   use count to this site's own visit log: the kind of event (a letter
   built, a letter downloaded, a denial read) and the random visitor
   number the visit logger already keeps. It never carries any text,
   name, date, or answer from the tool. */
var AtlasGateRequestBuilder = (function () {
  'use strict';

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* The PAC decisions library ships in this repository as its own data
     file, assets/pac-decisions.js, loaded before this script. The builder
     reads it at run time and slots the decisions that match the reader's
     answers into the letter as citations with their holdings. If the
     library is absent, the builder still works on the statute alone. */
  var DECISIONS = [];
  try {
    if (typeof AtlasGatePacDecisions !== 'undefined' && AtlasGatePacDecisions) {
      DECISIONS = AtlasGatePacDecisions;
    }
  } catch (e) { DECISIONS = []; }

  function decisionById(id) {
    for (var i = 0; i < DECISIONS.length; i++) {
      if (DECISIONS[i].id === id) return DECISIONS[i];
    }
    return null;
  }

  function decisionSentence(id) {
    var d = decisionById(id);
    if (!d || d.side === 'agency') return '';
    return d.letterText || '';
  }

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
    d.setUTCDate(d.getUTCDate() + n);
    return toISO(d);
  }

  /* Illinois state holidays: the days state government offices are
     closed, on the schedule the Department of Central Management
     Services publishes for each year. A business day, for the clocks
     this builder counts, is a day that is not a Saturday, a Sunday,
     or one of these holidays. The table is built by rule rather than
     listed year by year, so it covers any date a reader enters: a
     fixed date holiday that falls on a Saturday is observed on the
     Friday before, and one that falls on a Sunday on the Monday
     after, the way the state observes them. Casimir Pulaski Day and
     Good Friday are commemorative days on which state offices stay
     open, so they are not counted as holidays here. General Election
     Day is a state holiday in even numbered years only, when a
     general election is held. */
  var IL_HOLIDAY_CACHE = {};

  function nthWeekday(year, month, weekday, n) {
    var first = new Date(Date.UTC(year, month - 1, 1));
    var shift = (weekday - first.getUTCDay() + 7) % 7;
    return new Date(Date.UTC(year, month - 1, 1 + shift + (n - 1) * 7));
  }

  function lastWeekday(year, month, weekday) {
    var next = new Date(Date.UTC(year, month, 1));
    var lastDay = next.getUTCDate();
    var shift = (next.getUTCDay() - weekday + 7) % 7;
    return new Date(Date.UTC(year, month - 1, lastDay - shift));
  }

  function observedFixed(year, month, day) {
    var d = new Date(Date.UTC(year, month - 1, day));
    var dow = d.getUTCDay();
    if (dow === 6) d.setUTCDate(d.getUTCDate() - 1);
    else if (dow === 0) d.setUTCDate(d.getUTCDate() + 1);
    return d;
  }

  function ilHolidays(year) {
    if (IL_HOLIDAY_CACHE[year]) return IL_HOLIDAY_CACHE[year];
    var set = {};
    function add(d) { set[toISO(d)] = 1; }
    function addFixed(y, m, dd) {
      var d = observedFixed(y, m, dd);
      if (d.getUTCFullYear() === year) add(d);
    }
    addFixed(year, 1, 1);
    /* Next year's New Year, when it falls on a Saturday, is observed
       on this year's last Friday, so it belongs to this year's set. */
    addFixed(year + 1, 1, 1);
    add(nthWeekday(year, 1, 1, 3));
    addFixed(year, 2, 12);
    add(nthWeekday(year, 2, 1, 3));
    add(lastWeekday(year, 5, 1));
    addFixed(year, 6, 19);
    addFixed(year, 7, 4);
    add(nthWeekday(year, 9, 1, 1));
    add(nthWeekday(year, 10, 1, 2));
    addFixed(year, 11, 11);
    var thanksgiving = nthWeekday(year, 11, 4, 4);
    add(thanksgiving);
    var dayAfter = new Date(thanksgiving.getTime());
    dayAfter.setUTCDate(dayAfter.getUTCDate() + 1);
    add(dayAfter);
    addFixed(year, 12, 25);
    if (year % 2 === 0) {
      var firstMonday = nthWeekday(year, 11, 1, 1);
      var election = new Date(firstMonday.getTime());
      election.setUTCDate(election.getUTCDate() + 1);
      add(election);
    }
    IL_HOLIDAY_CACHE[year] = set;
    return set;
  }

  function isBusinessDay(iso) {
    var d = parseDate(iso);
    if (!d) return false;
    var dow = d.getUTCDay();
    if (dow === 0 || dow === 6) return false;
    return !ilHolidays(d.getUTCFullYear())[iso];
  }

  function addBusinessDays(iso, n) {
    var d = parseDate(iso);
    var left = n;
    while (left > 0) {
      d.setUTCDate(d.getUTCDate() + 1);
      if (isBusinessDay(toISO(d))) left -= 1;
    }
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

  /* A free text answer, prepared to sit inside a letter sentence the
     template completes: a leading yes or no is stripped when it is a
     standalone answer word followed by more of the answer (a leading
     "No. 5" is an item number, never an answer, and is left alone),
     and trailing periods come off, so the sentence the answer lands
     in carries exactly one ending period, never two. */
  function phrase(s) {
    var t = clean(s);
    var m = /^(yes|no)[.!?,;:]\s+/i.exec(t);
    if (m) {
      var rest = t.slice(m[0].length);
      if (rest && !/^\d/.test(rest)) t = rest;
    }
    return t.replace(/[.\s]+$/, '');
  }

  /* The reader's answer to "what will you do with the records",
     prepared to stand inside the status paragraph as a proper
     clause. The field collects verb phrases and fragments ("Publish
     news reporting on ..."), and printing one raw made it a
     subjectless fragment sentence standing alone in the letter.
     A text that already opens with I or We is a sentence of the
     reader's own and stands as written; a leading "To" comes off;
     a phrase opening on an -ing word or an -ing second word reads
     as a noun phrase and takes "for"; anything else is read as the
     verb phrase it almost always is and takes "to". */
  function purposeClause(p) {
    var t = phrase(p);
    if (!t) return '';
    if (/^(I|We)\b/.test(t)) return sentence(t);
    var body = t.replace(/^To\s+/i, '');
    var words = body.split(/\s+/);
    var lc = body.charAt(0).toLowerCase() + body.slice(1);
    if (/ing$/i.test(words[0] || '') || /ing$/i.test(words[1] || '')) {
      return 'I will use the records for ' + lc + '.';
    }
    return 'I will use the records to ' + lc + '.';
  }

  /* Sentence splitting for the dedupe pass. A period ends a sentence only
     when it is followed by a new sentence (whitespace, then a capital or a
     digit), and never when it sits between two digits, so citations like
     Section 9.5 and email addresses are not split apart. */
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

  /* Drop any sentence that already appeared earlier in the same paragraph,
     so an assembled letter never says the identical thing twice. */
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

  /* True when the reader's public interest text already says, in their own
     words, that they will share what they learn with the same audience the
     share field names. The built dissemination sentence is then skipped. */
  function interestAlreadyShares(interest, audience) {
    var text = clean(interest).toLowerCase();
    var aud = clean(audience).toLowerCase().replace(/[.!?]+$/, '');
    if (!text || !aud) return false;
    if (!/(share|sharing|disseminat|publish|post|give|send)/.test(text)) return false;
    if (text.indexOf(aud) >= 0) return true;
    var first = aud.split(/\s+and\s+|&|,/)[0].trim();
    return first.length >= 3 && text.indexOf(first) >= 0;
  }

  function interestHasSharing(interest) {
    return /(share|sharing|disseminat|publish|post)/i.test(clean(interest));
  }

  /* Category suggestion by record family, from keywords in the description.
     The reader can always override it. */
  var CATEGORY_RULES = [
    [/e-?mail|correspondence|letter|text message|message/i, 'Correspondence'],
    [/contract|agreement|lease|amendment/i, 'Contracts and agreements'],
    [/invoice|payment|receipt|purchase order|voucher/i, 'Invoices and payments'],
    [/minutes|agenda/i, 'Meeting minutes and agendas'],
    [/budget|financial statement|audit|ledger|appropriation|levy/i, 'Budget and financial records'],
    [/polic|procedure|manual|handbook|rule/i, 'Policies and procedures'],
    [/payroll|salary|salaries|wage|compensation/i, 'Payroll records'],
    [/personnel|discipline|employee file|evaluation/i, 'Personnel records'],
    [/permit|licen[cs]e|application/i, 'Permits and licenses'],
    [/video|footage|recording|audio/i, 'Video and audio recordings'],
    [/inspection/i, 'Inspections'],
    [/log|register|registry/i, 'Logs and registers'],
    [/report|incident|complaint|arrest|dispatch/i, 'Reports']
  ];

  function suggestCategory(desc) {
    var d = String(desc || '');
    for (var i = 0; i < CATEGORY_RULES.length; i++) {
      if (CATEGORY_RULES[i][0].test(d)) return CATEGORY_RULES[i][1];
    }
    return 'Other records';
  }

  /* Group items into genuine categories, preserving first seen order. */
  function groupItems(items) {
    var cats = [], byKey = {};
    (items || []).forEach(function (it) {
      var name = clean(it.cat) || suggestCategory(it.desc);
      var key = name.toLowerCase();
      if (!byKey[key]) {
        byKey[key] = { name: name, items: [] };
        cats.push(byKey[key]);
      }
      byKey[key].items.push(it);
    });
    return cats;
  }

  /* Split categories into batches of at most five categories. */
  function planBatches(cats) {
    var batches = [];
    for (var i = 0; i < cats.length; i += 5) batches.push(cats.slice(i, i + 5));
    return batches;
  }

  var TWO_H_WARNING_INTRO = 'Before any letter is built, read this. Section 2(h) of the Act, ' +
    '5 ILCS 140/2(h), counts categories of records across requests. A request is a voluminous ' +
    'request when it includes more than 5 individual requests for more than 5 different ' +
    'categories of records, in one submission or combined with other requests to the same body ' +
    'in a period of 20 business days, or when it requires the compilation of more than 500 ' +
    'letter or legal sized pages of records, unless a single requested record exceeds 500 ' +
    'pages. Splitting the same categories across several letters inside the same ' +
    '20 business days does not avoid the count. The Act combines them. So this tool will not simply ' +
    'print a stack of letters and pretend that solves anything. One more thing: if you are news ' +
    'media, or a non-profit, scientific or academic organization, and your principal purpose ' +
    'is one of the purposes Section 2(h) lists, the definition does not include your request ' +
    'at all. This builder still stops at five categories because the body may dispute your ' +
    'status or your purpose. Narrowing or waiting is the cautious course, not a statement ' +
    'that the label applies to you.';

  function twoHWarning(totalCategories, totalBatches) {
    return TWO_H_WARNING_INTRO + ' Your items form ' + totalCategories +
      ' categories of records for one public body, which at five categories per letter would take ' +
      totalBatches + ' letters. You have two real choices. Choice one: narrow the ask to five ' +
      'categories now, and drop or defer the rest. Choice two: build the letter for the first five ' +
      'categories now, and hold the remaining ' + (totalCategories - 5) +
      ' categories until the 20 business days have passed, then send them as a new request. ' +
      'Pick one below.';
  }

  function heldNote(heldNames) {
    return 'Held for later: ' + heldNames.join('; ') +
      '. Send these as a new request after 20 business days have passed from the day you send the ' +
      'first letter. The count in Section 2(h) combines requests inside that window, so sending ' +
      'them sooner puts them in the same count.';
  }

  /* The requester status paragraph, for news media and for non-profit,
     scientific, or academic requesters, in the words of the statute. It
     does three jobs the sources name: identity under Section 2(f),
     capacity, and the principal purpose under Section 2(c-10), tied to
     this request by the reader's own purpose sentence when they gave
     one. It then states what follows from that status: the request is
     not for a commercial purpose, it is outside the Section 2(h)
     definition of a voluminous request, and requests made for that
     purpose are not counted toward the Section 2(g) recurrent requester
     thresholds. Every sentence is either the statute's own test or a
     fact the reader supplied (their outlet and their purpose). For an
     individual or any other requester it returns nothing: the letter
     claims no status the reader did not claim. */
  function statusParagraph(data) {
    var purpose = clean(data.purpose);
    var outlet = clean(data.outlet);
    if (data.rtype === 'newsmedia') {
      var t = 'I make this request as news media within Section 2(f) of the Act, ' +
        '5 ILCS 140/2(f): a newspaper or other periodical issued at regular ' +
        'intervals, a news service, a radio station, a television station, a ' +
        'television network, or a community antenna television service, in ' +
        'print or electronic format as the definition provides, or a person or ' +
        'corporation engaged in making news reels or other motion picture news ' +
        'for public showing.';
      if (outlet) t += ' I publish as ' + outlet + '.';
      t += ' The principal purpose of this request is to access and disseminate ' +
        'information concerning news and current or passing events, and for ' +
        'articles of opinion or features of interest to the public.';
      if (purpose) t += ' ' + purposeClause(purpose);
      t += ' This request is not made for a commercial purpose under Section ' +
        '2(c-10) of the Act, 5 ILCS 140/2(c-10): the records will not be used ' +
        'for sale, resale, or solicitation or advertisement for sales or ' +
        'services. Because this request is made by news media for that ' +
        'purpose, it is not a voluminous request within Section 2(h) of the ' +
        'Act, 5 ILCS 140/2(h), and requests made for that purpose are not ' +
        'counted toward the recurrent requester thresholds in Section 2(g) ' +
        'of the Act, 5 ILCS 140/2(g).';
      return t;
    }
    if (data.rtype === 'nonprofit') {
      var u = 'I make this request for a non-profit, scientific, or academic ' +
        'organization.';
      if (outlet) u += ' The organization is ' + outlet + '.';
      u += ' The principal purpose of this request is [state the one purpose ' +
        'that is true of this request: to access and disseminate information ' +
        'concerning news and current or passing events, or for articles of ' +
        'opinion or features of interest to the public, or for the purpose of ' +
        'academic, scientific, or public research or education].';
      if (purpose) u += ' ' + purposeClause(purpose);
      u += ' This request is not made for a commercial purpose under Section ' +
        '2(c-10) of the Act, 5 ILCS 140/2(c-10): the records will not be used ' +
        'for sale, resale, or solicitation or advertisement for sales or ' +
        'services. Because this request is made by a non-profit, scientific, ' +
        'or academic organization for that purpose, it is not a voluminous ' +
        'request within Section 2(h) of the Act, 5 ILCS 140/2(h), and ' +
        'requests made for that purpose are not counted toward the recurrent ' +
        'requester thresholds in Section 2(g) of the Act, 5 ILCS 140/2(g).';
      return u;
    }
    return '';
  }

  /* The fee paragraph. When the reader asks for the waiver, it is built
     on the five elements the one waiver request described in a binding
     opinion carried (Opinion 23-008): the provision cited, the purpose
     stated in the public interest, no personal or commercial benefit,
     the requester status (carried by the status paragraph when there is
     one), and the concrete public benefit in the reader's own words.
     The public interest test is stated in Section 6(c)'s own words. The
     reader's dissemination sentence and the denial of waiver sentence
     (written reasons, an itemized estimate before any charge, and the
     fee cap) follow. When the reader does not ask for the waiver, the
     paragraph carries the estimate, itemization, and cap asks alone,
     with the Section 6(b) rate facts stated as law. */
  function feeParagraph(data) {
    var cap = clean(data.cap) || '25';
    if (data.waiver === 'no') {
      return 'If any fee is claimed for these records, please itemize it by ' +
        'category under Section 6 of the Act and give me the itemized ' +
        'estimate before incurring it. Do not incur charges above $' + cap +
        ' without contacting me first at ' + data.contact + '. The first ' +
        '50 pages of black and white, letter or legal sized copies are ' +
        'furnished without charge, and the charge for further pages of that ' +
        'kind may not exceed 15 cents per page, under Section 6(b) of the ' +
        'Act, 5 ILCS 140/6(b).';
    }
    var parts = [];
    parts.push('I request a waiver or reduction of fees under Section 6(c) ' +
      'of the Act, 5 ILCS 140/6(c). The specific purpose of this request is ' +
      'stated in this letter. Disclosure is in the public interest because ' +
      'the principal purpose of this request is to access and disseminate ' +
      'information regarding the health, safety and welfare or the legal ' +
      'rights of the general public, and it is not for the principal ' +
      'purpose of personal or commercial benefit.');
    if (clean(data.interest)) parts.push(sentence(data.interest));
    parts.push('The records requested are records of ' + data.body + '.');
    if (clean(data.audience)) {
      if (!interestAlreadyShares(data.interest, data.audience)) {
        parts.push('I intend to share what I learn with ' + phrase(data.audience) + '.');
      }
    } else if (!interestHasSharing(data.interest)) {
      parts.push('I intend to share what I learn with the public.');
    }
    if (data.rtype !== 'newsmedia' && data.rtype !== 'nonprofit') {
      parts.push('This request is not made for a commercial purpose, and I ' +
        'will receive no personal or commercial benefit from the records.');
    }
    parts.push('If the waiver is denied in whole or in part, please state ' +
      'the reasons in writing, itemize any fee claimed by category under ' +
      'Section 6, give me the itemized estimate before incurring any ' +
      'charge, and do not incur charges above $' + cap + ' without ' +
      'contacting me first at ' + data.contact + '.');
    return parts.join(' ');
  }

  function stageOneLetter(data, batchCats, batchNo, batchTotal) {
    var lines = [];
    lines.push(formatDateLong(data.today));
    lines.push('');
    lines.push(data.name);
    lines.push(data.contact);
    lines.push('');
    if (data.officer) {
      lines.push(data.officer + ', FOIA Officer');
    } else {
      lines.push('FOIA Officer');
    }
    lines.push(data.body);
    /* The officer's email address, when the reader supplies it,
       prints in the address block only, so the reader's own copy of
       the letter is complete when they send it themselves. This page
       sends nothing, for anyone, ever; the field exists so the
       printed letter carries the address the reader already has. */
    if (clean(data.officerEmail)) lines.push('Email: ' + clean(data.officerEmail));
    lines.push('');
    lines.push('Re: Freedom of Information Act Request');
    /* The delivery line states, on the face of the letter, how and when
       the request itself goes out, from the method the reader picked and
       the letter's own date. It asserts nothing else. When the reader
       has not picked a method, no line is added, and the page note tells
       them to write the method and date on the copy they keep. */
    var sendLines = {
      email: 'This request is sent by email on ',
      mail: 'This request is sent by mail on ',
      hand: 'This request is hand delivered on ',
      fax: 'This request is sent by fax on ',
      portal: 'This request is submitted through the body\'s online portal on '
    };
    if (sendLines[data.sendMethod]) {
      lines.push('');
      lines.push(sendLines[data.sendMethod] + formatDateLong(data.today) + '.');
    }
    lines.push('');
    lines.push('Dear FOIA Officer:');
    lines.push('');
    lines.push('Under the Illinois Freedom of Information Act, 5 ILCS 140, I request copies of ' +
      'the following records. As used in this request, "records" includes paper records and ' +
      'electronic records, including emails, text messages, database exports, and logs, wherever ' +
      'they are kept, including messages about public business on personal accounts or devices, ' +
      'to the extent the body has possession or control of them. If a record is kept under a ' +
      'different title, please treat each item as a request for the record containing that ' +
      'information, whatever its title.');
    if (batchTotal > 1) {
      lines.push('');
      lines.push('This letter is number ' + batchNo + ' of ' + batchTotal +
        ' letters in this request, and it covers the categories listed in it.');
    }
    /* Items print in the order the reader entered them, always.
       Categories count the items for the Section 2(h) batching and
       for the warning, but a category never moves an item: grouping
       the letter by category used to carry an item ahead of the one
       the reader wrote before it. A category heading prints only
       for a category the reader set themselves (typed, or picked
       from the list), and only when it changes; an item whose
       category the tool merely suggested prints plainly under the
       reader's own words, so a wrong or forced suggestion never
       becomes a misleading heading over the item. */
    var n = 0;
    var batchSet = {};
    batchCats.forEach(function (cat) { batchSet[clean(cat.name).toLowerCase()] = true; });
    var lastHeading = null;
    (data.items || []).forEach(function (it) {
      var catName = clean(it.cat) || suggestCategory(it.desc);
      if (!batchSet[catName.toLowerCase()]) return;
      var readerSet = !!clean(it.cat) && !it.catAuto;
      if (readerSet && catName !== lastHeading) {
        lines.push('');
        lines.push(catName + ':');
        lastHeading = catName;
      } else if (!readerSet) {
        lastHeading = null;
      }
      n += 1;
      var item = n + '. ' + sentence(it.desc);
      if (it.start && it.end) {
        item += ' Covering ' + formatDateLong(it.start) + ' through ' +
          formatDateLong(it.end) + ', inclusive.';
      } else if (it.start) {
        item += ' Covering the period beginning ' + formatDateLong(it.start) + '.';
      }
      if (clean(it.cust)) item += ' These records are held by ' + phrase(it.cust) + '.';
      lines.push(item);
    });
    var status = statusParagraph(data);
    if (status) {
      lines.push('');
      lines.push(status);
    }
    lines.push('');
    lines.push(feeParagraph(data));
    lines.push('');
    var isEmail = /@/.test(data.contact);
    lines.push('Please produce the records electronically and deliver them to ' +
      (isEmail ? data.contact : 'the address above') +
      '. For records kept electronically, please furnish them in their native ' +
      'electronic format, and in searchable form where the record is a ' +
      'document: the spreadsheet or database export itself, not a printout ' +
      'or a picture of it. Section 6(a) of the Act, 5 ILCS 140/6(a), ' +
      'provides that a record maintained in electronic format shall be ' +
      'furnished in the electronic format specified by the requester if ' +
      'feasible. If that is not feasible, please furnish the records in the ' +
      'format in which they are maintained, or in paper format at my ' +
      'option, and state which applies and why.');
    lines.push('');
    lines.push('If any record or part of a record is withheld, please identify the portion ' +
      'withheld, cite the specific exemption relied on, state the detailed factual basis for ' +
      'applying it, cite supporting legal authority, and give the names and titles or positions ' +
      'of the persons responsible for the decision, as Sections 9(a) and 9(b) of the Act, ' +
      '5 ILCS 140/9(a) and 140/9(b), require. Your denial notice must also tell me of my right ' +
      'to review by the Public Access Counselor, with the Counselor address and phone number, ' +
      'and of my right to judicial review under Section 11. Please produce the remainder of ' +
      'each record, deleting only the exempt material, as Section 7(1) provides. If no records ' +
      'are found for any item, please describe the search conducted for that item, including ' +
      'the custodians and systems searched and the search terms used.');
    lines.push('');
    lines.push('The Act requires a response within five business days after receipt of this ' +
      'request. 5 ILCS 140/3(d). Section 3(e) allows an extension of not more than five ' +
      'business days for the reasons it lists, and Section 3(f) requires written notice ' +
      'within the first five business days stating the reason for the extension and the date ' +
      'by which a response will be given. A body that does not respond within the time the ' +
      'Act allows, but later provides copies, may not impose a fee for those copies, and may ' +
      'not treat the request as unduly burdensome. 5 ILCS 140/3(d), 140/3(f). If the body ' +
      'does not respond, extend, or deny within that time, the request is treated as denied, ' +
      'and I may ask the Public Access Counselor to review it.');
    lines.push('');
    lines.push('Questions about this request may be directed to me at ' + data.contact +
      '. Please confirm any agreement about the scope, the fees, or the deadline for this ' +
      'request in writing.');
    lines.push('');
    lines.push('Thank you for your attention to this request.');
    lines.push('');
    lines.push('Sincerely,');
    lines.push(data.name);
    lines.push(data.contact);
    return dedupeLetter(lines.join('\n'));
  }

  /* Stage one entry point.
     options.release: 'all' builds every batch letter (used by the test harness
     to prove the batching math). The page itself only ever releases 'all' when
     there are five or fewer categories; above five it releases 'first' after
     the reader picks the hold choice, or a narrowed item set after the narrow
     choice. */
  function buildStageOne(data, options) {
    options = options || {};
    var cats = groupItems(data.items);
    var batches = planBatches(cats);
    var letters = [];
    var held = [];
    if (options.release === 'first' && batches.length > 1) {
      letters.push(stageOneLetter(data, batches[0], 1, 1));
      batches.slice(1).forEach(function (b) {
        b.forEach(function (c) { held.push(c.name); });
      });
    } else {
      batches.forEach(function (b, i) {
        letters.push(stageOneLetter(data, b, i + 1, batches.length));
      });
    }
    return {
      letters: letters,
      categories: cats.map(function (c) { return c.name; }),
      totalCategories: cats.length,
      totalBatches: batches.length,
      heldCategories: held,
      warning: cats.length > 5 ? twoHWarning(cats.length, batches.length) : null,
      heldNote: held.length ? heldNote(held) : null
    };
  }

  /* The note the page shows the reader after the request letter is
     built. It is not part of the letter. It carries the record keeping
     a court or the Counselor would ask for: the request exactly as
     sent, the proof of sending, and every response kept with its
     envelope or its email headers, because a copy of the request is
     what a Request for Review, and a suit, are built on. It then states
     what the body owes and by when, counting five business days from
     the letter's own date on the stated assumption that the body
     receives it that day: the Section 3(d) clock, the Section 3(e) and
     3(f) extension shape, the deemed denial, and the 60 calendar day
     window for asking the Counselor to review. */
  function closingNote(data) {
    var due = addBusinessDays(data.today, 5);
    return 'Keep the record a court would ask for. Save this letter exactly ' +
      'as you send it, and keep the proof of sending with it: the sent ' +
      'email in your own mailbox, the mailing receipt, the portal ' +
      'confirmation, or a date stamped copy if you hand deliver. Keep ' +
      'every response the body sends, with the date it arrived written on ' +
      'it, and keep the envelope if it comes by mail or the full email ' +
      'with its headers if it comes by email. The body owes a response ' +
      'within five business days after it receives the request, not ' +
      'counting the day of receipt; if it receives this letter today, ' +
      formatDateLong(data.today) + ', the response is due ' +
      formatDateLong(due) + '. That count skips Saturdays, Sundays, ' +
      'and Illinois state holidays. If the body needs more time, it must tell you in ' +
      'writing inside that period, with the reason and the new date, and ' +
      'it may take no more than five further business days. If it does ' +
      'not respond, extend in writing, or deny inside that time, the ' +
      'request is treated as denied, and you have 60 calendar days from ' +
      'the denial to ask the Public Access Counselor to review it. Stage ' +
      'two below builds that letter, and it travels with a copy of this ' +
      'request and the body\'s response, which is why the pair is worth ' +
      'keeping whole.';
  }

  function warn60(operativeISO, deadlineISO) {
    return warn60Text('', operativeISO, deadlineISO, false);
  }

  function warn60Text(subject, operativeISO, deadlineISO, assumed) {
    var t = (subject ? subject + ': the' : 'Warning: the') +
      ' 60 day window may have closed. A Request for Review must be filed ' +
      'within 60 calendar days after the denial, or after the day the response time ran out. ' +
      'Counting from ' + formatDateLong(operativeISO) + ', the last day was ' +
      formatDateLong(deadlineISO) + '. ';
    if (assumed) {
      t += 'That door states no filing period of its own, so the 60 days counted ' +
        'here is the Section 9.5(a) period, used as the safe course. ';
    }
    t += 'The Public Access Counselor can refuse a filing that ' +
      'arrives late, and nothing pauses the clock, not negotiation with the agency and not ' +
      'further letters to it. The letter below is still built, in case the dates in the ' +
      'agency file differ from the dates entered here, but do not count on it being accepted. ' +
      'If the records are still being withheld, one reliable way to open a fresh clock is to ' +
      'send a new request and, if it is denied or ignored, file for review within 60 days of ' +
      'that denial.';
    return t;
  }

  function warn60For(r, idx, multi, clock) {
    var subject = multi ? ('Request ' + (idx + 1) + ' (the request for ' +
      phrase(r.records) + ')') : '';
    return warn60Text(subject, clock.operative, clock.deadline, clock.assumed);
  }

  /* The date one request's filing clock runs from. For a written
     answer it is the date of the body's letter. For silence it is
     the day the response time ran out: five business days after the
     body received the request, because Section 3(d) runs from
     receipt, using the receipt date where the reader knows it and
     the date the request was sent where they do not (the letter
     says which it used), or the date an extension promised a
     response by, once that date has passed with no answer. For an
     extension that promised a date and got no answer, the operative
     date is the promised date itself: the denial is the failure to
     respond by it, under Section 3(f), not the notice that came
     before it. */
  function operativeFor(r) {
    if (r.what === 'silence') {
      if (r.extUsed && r.extDate) return r.extDate;
      return addBusinessDays(r.receiptDate || r.reqDate, 5);
    }
    if (r.what === 'extended' && r.extPromised) return r.extPromised;
    return r.eventDate;
  }

  /* One request's own filing clock: its operative date, the last day
     of its own 60 day period, and how many days of that period have
     run by today. Section 9.5(a) allows a Request for Review not
     later than 60 days after the date of the final denial. Sections
     9.5(b) and 9.5(b-5), the commercial and voluminous doors, state
     no filing period of their own. For those two the builder still
     counts 60 days from the determination, as the safe course, and
     marks the clock assumed, so the letter and the warning disclose
     it instead of stating it as the section's own rule. */
  function clockFor(r, today) {
    var op = operativeFor(r);
    if (!op) return null;
    var assumed = r.what === 'commercial' || r.what === 'voluminous';
    return {
      operative: op,
      deadline: addDays(op, 60),
      days: daysBetween(op, today),
      assumed: assumed,
      door: r.what === 'commercial' ? 'Section 9.5(b)' :
        (r.what === 'voluminous' ? 'Section 9.5(b-5)' : 'Section 9.5(a)')
    };
  }

  function operativeDate(data) {
    var ops = reqList(data).map(operativeFor).filter(function (x) { return !!x; }).sort();
    return ops.length ? ops[ops.length - 1] : data.eventDate;
  }

  function reqList(data) {
    if (data.requests && data.requests.length) return data.requests;
    return [data];
  }

  function whatLineFor(r) {
    if (r.what === 'silence' && r.extFromExtended) {
      return 'extension notice dated ' + formatDateLong(r.eventDate) +
        ', and no response by the date it promised';
    }
    return {
      denied: 'denial dated ' + formatDateLong(r.eventDate),
      fee: 'fee notice dated ' + formatDateLong(r.eventDate),
      commercial: 'commercial purpose determination dated ' + formatDateLong(r.eventDate),
      voluminous: 'voluminous request determination dated ' + formatDateLong(r.eventDate),
      burdensome: 'unduly burdensome denial dated ' + formatDateLong(r.eventDate),
      recurrent: 'recurrent requester designation dated ' + formatDateLong(r.eventDate),
      extended: 'extension notice dated ' + formatDateLong(r.eventDate),
      silence: 'failure to respond',
      partial: 'partial production dated ' + formatDateLong(r.eventDate)
    }[r.what];
  }

  function doorFor(r) {
    return {
      denied: 'I request review of a denial of a request for records, under Section 9.5(a) of ' +
        'the Illinois Freedom of Information Act, 5 ILCS 140/9.5(a).',
      fee: 'I request review of a fee charged on a request for records, under Section 9.5(a) of ' +
        'the Illinois Freedom of Information Act, 5 ILCS 140/9.5(a).',
      commercial: 'I request review of the body\'s determination that my request was for a ' +
        'commercial purpose, under Section 9.5(b) of the Illinois Freedom of Information Act, ' +
        '5 ILCS 140/9.5(b).',
      voluminous: 'I request review of the body\'s determination that my request is a voluminous ' +
        'request, under Section 9.5(b-5) of the Illinois Freedom of Information Act, ' +
        '5 ILCS 140/9.5(b-5).',
      burdensome: 'I request review of a denial of my request as unduly burdensome, under ' +
        'Section 9.5(a) of the Illinois Freedom of Information Act, 5 ILCS 140/9.5(a).',
      recurrent: 'I request review of the body\'s designation of me as a recurrent requester, ' +
        'under Section 9.5(a) of the Illinois Freedom of Information Act, 5 ILCS 140/9.5(a).',
      extended: 'The body extended its time to respond and then did not respond by the ' +
        'date its notice promised. That failure is a denial under Section 3(f), and I ' +
        'request review of it under Section 9.5(a) of the Illinois Freedom of ' +
        'Information Act, 5 ILCS 140/9.5(a).',
      silence: 'The body never responded to my request. That failure is a denial, and I ' +
        'request review of it under Section 9.5(a) of the Illinois Freedom of ' +
        'Information Act, 5 ILCS 140/9.5(a).',
      partial: 'I request review of a partial denial of a request for records, under ' +
        'Section 9.5(a) of the Illinois Freedom of Information Act, 5 ILCS 140/9.5(a).'
    }[r.what];
  }

  function requesterText(data, requests) {
    var t;
    if (data.requesterType === 'newsmedia') {
      t = 'I am a member of the news media as defined in Section 2(f) of the Act, ' +
        '5 ILCS 140/2(f). I publish news at regular intervals, and I sought these records ' +
        'to access and disseminate information concerning news and current or passing events';
      t += phrase(data.purpose) ? (': ' + phrase(data.purpose)) : '';
      t += '.';
    } else if (data.requesterType === 'nonprofit') {
      t = 'I write for a non-profit, scientific, or academic organization, and I sought ' +
        'these records for the purpose of academic, scientific, or public research or ' +
        'education';
      t += phrase(data.purpose) ? (': ' + phrase(data.purpose)) : '';
      t += '.';
    } else if (data.requesterType === 'other') {
      t = 'I am a member of the public.';
    } else {
      t = 'I am a member of the public.';
    }
    requests.forEach(function (r) {
      if (r.what === 'commercial' && clean(r.useFor)) {
        t += ' As to the request the body called commercial: I sought the records to ' +
          phrase(r.useFor) + '. I do not seek them for sale, resale, or solicitation or ' +
          'advertisement for sales or services, and I will receive no commercial benefit ' +
          'from them.';
      }
      if (r.what === 'recurrent' && clean(r.useFor)) {
        t += ' I sought the records to ' + phrase(r.useFor) + '.';
      }
    });
    return t;
  }

  /* Exhibit letters, on the packet convention the packet builder
     uses: the filing letter itself is unnumbered, and the documents
     behind it are lettered A, B, C in the order the letter references
     them. A single request files as Exhibit A, the request as sent,
     and Exhibit B, the body's response. The lettering runs past Z
     the same way the packet builder's does. */
  function exhibitLetter(n) {
    var s = '';
    n = n - 1;
    do { s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0);
    return s;
  }

  function responseStep(r, data, exNo) {
    var d = formatDateLong(r.eventDate);
    var off = clean(data.officer);
    var sign = '';
    if (off && (r.what === 'denied' || r.what === 'partial')) {
      sign = ' The letter was signed by ' + off + '.';
    }
    var ex = 'Exhibit ' + exNo;
    /* A designation notice that also sets a fee carries the fee in
       the chronology. The designation letters state the fee as a
       computation and a total ("$20 x 28 = $560"); a chronology
       that named the designation and dropped the fee understated
       what the body did, and the fee is half of what the review
       is about. */
    var feeNote = clean(r.feeAmt) ? ' The notice also set a fee of $' +
      clean(r.feeAmt) + '.' : '';
    switch (r.what) {
      case 'denied':
        return 'On ' + d + ' the body denied the request' +
          (clean(r.exemption) ? ', citing ' + phrase(r.exemption) : '') +
          '. A copy of the denial is ' + ex +
          (clean(r.exemption) ? ', which shows the denial and the exemption the body ' +
            'cited for it' : ', which shows the denial under review') + '.' + sign;
      case 'fee':
        return 'On ' + d + ' the body sent a fee notice in the amount of $' +
          clean(r.feeAmt) + '. A copy of the fee notice is ' + ex +
          ', which shows the fee the body charged.';
      case 'commercial':
        return 'On ' + d + ' the body notified me that my request was designated a request ' +
          'for a commercial purpose. A copy of the notice is ' + ex +
          ', which shows the commercial purpose designation under review.' + feeNote;
      case 'voluminous':
        return 'On ' + d + ' the body notified me that my request was designated a ' +
          'voluminous request. A copy of the notice is ' + ex +
          ', which shows the voluminous request determination under review.' + feeNote;
      case 'burdensome':
        return 'On ' + d + ' the body denied my request as unduly burdensome under ' +
          'Section 3(g). A copy of the denial is ' + ex +
          ', which shows the denial under review.';
      case 'recurrent':
        return 'On ' + d + ' the body notified me that it was treating me as a recurrent ' +
          'requester under Section 3.2, and that it would answer on the recurrent ' +
          'requester clock instead of the ordinary clock. A copy of the notice is ' +
          ex + ', which shows the recurrent requester designation under review.' +
          feeNote + sign;
      case 'extended':
        return 'On ' + d + ' the body sent an extension notice' +
          (r.extPromised ? ' promising a response by ' + formatDateLong(r.extPromised) : '') +
          '. A copy of the notice is ' + ex +
          (r.extPromised ? ', which shows the extension and the response date the body ' +
            'promised' : ', which shows the extension notice under review') + '.' + sign;
      case 'partial':
        return 'On ' + d + ' the body produced some of the records' +
          (clean(r.redactedWhat) ? ', with ' + phrase(r.redactedWhat) + ' redacted' : '') +
          (clean(r.redExempt) ? ', citing ' + phrase(r.redExempt) + ' for the redactions' : '') +
          '. A copy of the production and the body\'s letter is ' + ex +
          ', which shows what the body produced and the redactions it made.' + sign;
      case 'silence':
        if (r.extUsed && r.extDate) {
          var extStep = 'The body sent an extension notice promising a response by ' +
            formatDateLong(r.extDate) + '. That date has passed. The body has produced no ' +
            'records, sent no further notice, and issued no denial.';
          if (r.extFromExtended && exNo) {
            extStep += ' A copy of the extension notice is ' + ex +
              ', which shows the extension and the response date the body promised.';
          }
          return extStep;
        }
        if (r.receiptDate) {
          return 'Counting 5 business days from ' + formatDateLong(r.receiptDate) +
            ', the date the body received my request, the response time under ' +
            'Section 3(d) expired on ' +
            formatDateLong(addBusinessDays(r.receiptDate, 5)) +
            '. The body produced no records, sent no extension notice under ' +
            'Section 3(e), and issued no denial.';
        }
        return 'Counting 5 business days from the date the body received my request, ' +
          'the response time under Section 3(d) expired no earlier than ' +
          formatDateLong(addBusinessDays(r.reqDate, 5)) +
          ', the date reached by counting from the day I sent it. I use ' +
          formatDateLong(addBusinessDays(r.reqDate, 5)) +
          ' as the operative date for the 60 day period in Section 9.5(a). If the ' +
          'body received the request later than the date I sent it, the period runs ' +
          'from the later receipt based date. The body produced no records, sent no ' +
          'extension notice under Section 3(e), and issued no denial.';
    }
    return '';
  }

  function standardIssue() {
    return 'The standard the Counselor applies is Section 1.2 of the Act, 5 ILCS 140/1.2. ' +
      'All records of a public body are presumed open to inspection and copying, and the ' +
      'body bears the burden of proving, by clear and convincing evidence, that a record ' +
      'it withholds or redacts is exempt. I ask the Counselor to hold the body to that ' +
      'burden on every record it withholds, and to require the body to support each other ' +
      'determination it made in this matter with the facts and the authority the Act ' +
      'requires for it.';
  }

  function segIssue(r) {
    var t = 'Segregability. Section 7(1) requires the body to produce the ' +
      'nonexempt portions of a record and to delete only the exempt material; a record ' +
      'is not withheld whole because part of it is exempt. ';
    var s = decisionSentence('2022-PAC-69962');
    if (s) t += s + ' ';
    t += 'I ask the Counselor to direct the body to produce every portion of ' +
      phrase(r.records) + ' that it cannot prove exempt.';
    return t;
  }

  function adminIssue(r) {
    /* The requester's description of the administrative records is
       used once, framed as their description, and the closing asks
       for the records described above instead of splicing the same
       free text into a second sentence. */
    var t = 'Part of what I asked for is not investigative material at all. ' +
      'The requester describes those records as follows: ' + phrase(r.adminRecords) + '. ' +
      'Those are records of the body\'s own administration: ' +
      'the schedules, logs, and indexes by which the body keeps its own house. ';
    if (/\(d\)/.test(clean(r.exemption))) {
      var s5 = decisionSentence('21-005');
      if (s5) t += s5 + ' ';
    }
    /* Public Access Opinion 19-005 is cited only where its holding
       does work: it holds, under Section 7(1)(f), that purely factual
       information is not exempt unless inextricably intertwined with
       deliberative material. It is not a retention schedule opinion
       and it decides nothing under Section 7(1)(d), so it is not
       cited for a (d) denial. */
    if (/\(f\)/.test(clean(r.exemption))) {
      var s9 = decisionSentence('19-005');
      if (s9) t += s9 + ' ';
    }
    t += 'I ask the Counselor to direct the body to produce the records described ' +
      'above, or to prove, record by record, how the exemption it cited reaches them.';
    return t;
  }

  function redactionIssue(r) {
    var t = 'The redactions need their own justification. Section 9(a) requires the ' +
      'body to identify the exemption relied on for each portion withheld and to state ' +
      'a detailed factual basis for the claim. ';
    if (!clean(r.redExempt)) {
      t += 'The body cited no exemption for these redactions at all. ';
    } else {
      t += 'The body cited ' + phrase(r.redExempt) + ' for them. ';
      if (/7\s*\(\s*1\s*\)\s*\(\s*b\s*\)|private information/i.test(clean(r.redExempt))) {
        t += 'Section 2(c-5) defines private information as unique identifiers, ' +
          'including a Social Security number, a driver\'s license number, an employee ' +
          'identification number, biometric identifiers, personal financial information, ' +
          'passwords or other access codes, medical records, home or personal telephone ' +
          'numbers, and personal email addresses. Private information also includes home ' +
          'address and personal license plates. ';
        if (/name/i.test(clean(r.redactedWhat))) {
          t += 'What was redacted here is names, and a name is none of those things. ';
          var s2 = decisionSentence('18-002');
          if (s2) t += s2 + ' ';
          var s7 = decisionSentence('21-007');
          if (s7) t += s7 + ' ';
        } else {
          t += 'The material redacted here, ' + phrase(r.redactedWhat) + ', is not within ' +
            'that definition as described. ';
        }
      }
    }
    t += 'I ask the Counselor to test each redaction against the exemption cited for it ' +
      'and to direct production of every redaction the exemption does not reach.';
    return t;
  }

  function recurrentIssues(r, data) {
    var out = [];
    var t = 'Section 2(g) defines a recurrent requester by count: a person who, in the ' +
      '12 months immediately before a request, submitted to the same public body at ' +
      'least 50 requests for records, or at least 15 requests within a 30 day period, ' +
      'or at least 7 requests within a 7 day period. The designation is a conclusion ' +
      'about a count, and the count has to be true. ';
    var s = decisionSentence('12-001');
    if (s) t += s + ' ';
    if (data.requesterType === 'newsmedia' || data.requesterType === 'nonprofit') {
      t += 'There is a further defect in my case. Section 2(g) provides that requests ' +
        'by news media and non-profit, scientific, or academic organizations are not ' +
        'counted toward those thresholds when the principal purpose of the requests is ' +
        '(1) to access and disseminate information concerning news and current or ' +
        'passing events, (2) for articles of opinion or features of interest to the ' +
        'public, or (3) for the purpose of academic, scientific, or public research or ' +
        'education. My requests were made for those purposes, as the requester ' +
        'statement above shows, so they are not counted toward the thresholds at all. ';
    }
    t += 'I ask the Counselor to set the designation aside and to direct the body to ' +
      'respond to my request under the ordinary clock in Section 3(d).';
    out.push(t);
    if (r.defCount === 'no') {
      out.push('The designation notice did not say which threshold in Section 2(g) I am ' +
        'said to meet, and it gave no count of my requests, no date range, and no list. ' +
        'Section 3.2(b) requires a body that treats a request as a recurrent requester ' +
        'request to notify the requester that it is doing so and of the reasons. A ' +
        'notice that names no threshold and gives no count states no reasons.');
    }
    return out;
  }

  function extendedIssue(r) {
    var base = r.receiptDate || r.reqDate;
    var due = addBusinessDays(base, 5);
    var maxExt = addBusinessDays(base, 10);
    var t = 'Section 3(d) gave the body five business days after it received my ' +
      'request, which ran out on ' +
      formatDateLong(due) + '. Section 3(e) allows one extension of not more than five ' +
      'additional business days, and only on written notice given inside the first ' +
      'period, stating a reason the section lists and the date the response will be ' +
      'given. Section 3(e) allows more time than that only by the requester\'s written ' +
      'agreement, and I gave none. ';
    if (r.extPromised) {
      t += 'The body\'s notice promised a response by ' + formatDateLong(r.extPromised);
      if (r.extPromised > maxExt) {
        t += ', which is past ' + formatDateLong(maxExt) +
          ', the last day Section 3(e) allows on this request';
      }
      t += '. ';
    }
    if (r.extReason === 'none') {
      t += 'The notice stated no reason at all, although Section 3(e) requires the ' +
        'notice to state one. ';
    } else if (r.extReason === 'second') {
      t += 'This was a second or later extension, and Section 3(e) allows one. ';
    }
    var s = decisionSentence('16-004');
    if (s) t += s + ' ';
    t += 'I ask the Counselor to find the extension improper and to direct the body to ' +
      'respond to the request now.';
    return t;
  }

  function reliefItems(data, requests) {
    var items = ['Find that the body violated the Act, for the reasons set out in the ' +
      'issues above.'];
    requests.forEach(function (r) {
      var rec = phrase(r.records);
      switch (r.what) {
        case 'denied':
          items.push('Direct the body to produce ' + rec + ', subject only to the ' +
            'portions it proves exempt, with those portions redacted as Section 7(2) ' +
            'requires.');
          break;
        case 'partial':
          items.push('Direct the body to produce ' + rec + ' with only the redactions ' +
            'it can support under Section 9(a), and to issue a written denial, stating ' +
            'the exemption and the factual basis, for anything it still withholds.');
          break;
        case 'fee':
          items.push('Limit the fee for ' + rec + ' to the charges Section 6 allows.');
          break;
        case 'commercial':
          items.push('Set aside the commercial purpose determination on ' + rec +
            ', and direct the body to respond under the ordinary clock and fee rules.');
          break;
        case 'voluminous':
          items.push('Set aside the voluminous determination on ' + rec +
            ', or direct the body to support it under Sections 2(h) and 3.6.');
          break;
        case 'burdensome':
          items.push('Set aside the unduly burdensome denial of ' + rec +
            ', and direct the body to confer with me about narrowing before it denies ' +
            'on that ground again.');
          break;
        case 'recurrent':
          items.push('Set aside the recurrent requester designation, and direct the ' +
            'body to respond to ' + rec + ' under the ordinary five business day clock ' +
            'in Section 3(d).');
          break;
        case 'extended':
          items.push('Find that the extension on ' + rec + ' did not comply with ' +
            'Sections 3(e) and 3(f), and direct the body to respond to the request now.');
          break;
        case 'silence':
          items.push('Direct the body to produce ' + rec + ' without further delay, ' +
            'without copying fees, and without treating the request as unduly burdensome.');
          break;
      }
    });
    items.push('Issue a binding opinion under Section 9.5(f).');
    return items;
  }

  function stageTwoLetter(data, citations) {
    var requests = reqList(data);
    var multi = requests.length > 1;
    var L = [];
    L.push(formatDateLong(data.today));
    L.push('');
    L.push('Public Access Counselor');
    L.push('Office of the Illinois Attorney General');
    L.push('500 S. 2nd Street');
    L.push('Springfield, Illinois 62701');
    L.push('');
    if (multi) {
      var allDates = requests.map(function (r) { return formatDateLong(r.reqDate); });
      var uniqDates = allDates.filter(function (d, i) { return allDates.indexOf(d) === i; });
      var reqDates = uniqDates.join(' and ');
      var respLines = requests.map(whatLineFor).join('; ');
      L.push('Re: Request for Review, ' + data.name + ' v. ' + data.body +
        '; requests dated ' + reqDates + '; ' + respLines);
    } else {
      L.push('Re: Request for Review, ' + data.name + ' v. ' + data.body +
        '; request dated ' + formatDateLong(requests[0].reqDate) + '; ' +
        whatLineFor(requests[0]));
    }
    L.push('');
    L.push('Dear Public Access Counselor:');
    L.push('');
    var door;
    if (multi) {
      var sameWhat = requests.every(function (r) { return r.what === requests[0].what; });
      if (sameWhat) {
        door = doorFor(requests[0]);
      } else {
        door = 'I request review of the body\'s responses to my requests for records, ' +
          'under Section 9.5(a) of the Illinois Freedom of Information Act, ' +
          '5 ILCS 140/9.5(a).';
        if (requests.some(function (r) { return r.what === 'commercial'; })) {
          door += ' The commercial purpose determination is also presented for review ' +
            'under Section 9.5(b).';
        }
        if (requests.some(function (r) { return r.what === 'voluminous'; })) {
          door += ' The voluminous determination is also presented for review under ' +
            'Section 9.5(b-5).';
        }
      }
    } else if (requests[0].what === 'silence' && requests[0].extFromExtended) {
      door = doorFor({ what: 'extended' });
    } else {
      door = doorFor(requests[0]);
    }
    L.push(door + ' I ask the Counselor to issue a binding opinion under Section 9.5(f).');
    L.push('');
    L.push('The requester');
    L.push('');
    L.push(requesterText(data, requests));
    L.push('');
    L.push(multi ? 'The requests and the body\'s responses' : 'The request and the body\'s response');
    L.push('');
    var exCounter = 0;
    var enclosures = [];
    requests.forEach(function (r, i) {
      var lead = multi ? ('Request ' + (i + 1) + '. ') : '';
      exCounter += 1;
      var reqEx = exCounter;
      enclosures.push('Exhibit ' + exhibitLetter(reqEx) + ', copy of my request dated ' +
        formatDateLong(r.reqDate) + (multi ? ' (Request ' + (i + 1) + ')' : ''));
      L.push((multi ? (2 * i + 1) : 1) + '. ' + lead + 'On ' + formatDateLong(r.reqDate) +
        ' I sent ' + data.body + ' a request under the Act for ' + phrase(r.records) +
        '. A copy of my request is Exhibit ' + exhibitLetter(reqEx) +
        ', which shows the records I asked for and the date I asked for them.');
      if (r.what === 'silence' && !r.extFromExtended) {
        L.push((multi ? (2 * i + 2) : 2) + '. ' + responseStep(r, data, 0));
      } else {
        exCounter += 1;
        enclosures.push('Exhibit ' + exhibitLetter(exCounter) +
          (r.what === 'silence'
            ? ', copy of the body\'s extension notice dated ' + formatDateLong(r.eventDate)
            : ', copy of the body\'s response dated ' + formatDateLong(r.eventDate)) +
          (multi ? ' (Request ' + (i + 1) + ')' : ''));
        L.push((multi ? (2 * i + 2) : 2) + '. ' +
          responseStep(r, data, exhibitLetter(exCounter)));
      }
    });
    L.push('');
    /* Each request's timeliness is stated on its own clock, never on
       the latest date in the filing: merging them could call an early
       request timely when its own 60 days had run. An in time request
       is stated in time on its own operative date. A late one is
       stated on its dates, with no claim of timeliness the dates do
       not support. For the commercial and voluminous doors, which
       state no filing period of their own, the letter discloses that
       the 60 days it files inside is the Section 9.5(a) period, used
       as the safe course. */
    requests.forEach(function (r, i) {
      var c = clockFor(r, data.today);
      if (!c || c.days === null || c.days < 0) return;
      var lead = multi ? ('As to Request ' + (i + 1) + ' (the request for ' +
        phrase(r.records) + '), this') : 'This';
      if (c.days <= 60 && !c.assumed) {
        L.push(lead + ' Request for Review is filed within 60 calendar days after ' +
          formatDateLong(c.operative) + ', inside the filing period Section 9.5 ' +
          'allows for seeking review. The last day of that period is ' +
          formatDateLong(c.deadline) + '.');
        L.push('');
      } else if (c.days <= 60) {
        L.push(lead + ' Request for Review is filed within 60 days after ' +
          formatDateLong(c.operative) + ', the date of the determination under ' +
          'review. ' + c.door + ' states no filing period of its own for this ' +
          'review, so I file inside the 60 days Section 9.5(a) allows after a ' +
          'denial, as the safe course, and I do not present that period as one ' +
          c.door + ' itself sets. Counted that way, the last day is ' +
          formatDateLong(c.deadline) + '.');
        L.push('');
      } else {
        var lateText = lead + ' Request for Review is filed on the dates stated ' +
          'above. Its operative date is ' + formatDateLong(c.operative) +
          ', and the last day of its own 60 day period was ' +
          formatDateLong(c.deadline) + '.';
        if (c.assumed) {
          lateText += ' ' + c.door + ' states no filing period of its own; the ' +
            '60 days counted here is the Section 9.5(a) period, used as the ' +
            'safe course.';
        }
        L.push(lateText);
        L.push('');
      }
    });
    var issues = [standardIssue()];
    requests.forEach(function (r, i) {
      buildIssuesFor(r, data).forEach(function (text) {
        if (multi) {
          text = 'As to Request ' + (i + 1) + ' (the request for ' + phrase(r.records) +
            '): ' + text;
        }
        issues.push(text);
      });
    });
    issues.forEach(function (text, i) {
      L.push('Issue ' + (i + 1));
      L.push('');
      L.push(text);
      L.push('');
    });
    var withheldFight = requests.some(function (r) {
      return r.what === 'denied' || r.what === 'partial' ||
        r.what === 'silence' || r.what === 'burdensome';
    });
    if (withheldFight) {
      var furnish = 'One further request. Under Section 9.5(c), the Counselor ' +
        'specifies the records or other documents the public body shall furnish ' +
        'to facilitate this review, and the body shall provide copies of the ' +
        'records requested and shall otherwise fully cooperate with the ' +
        'Counselor. I ask the Counselor to specify that the body furnish copies ' +
        'of the records at issue in this review, so the Counselor can test the ' +
        'body\'s claims against the records themselves. ';
      var s12007 = decisionSentence('12-007');
      if (s12007) furnish += s12007;
      L.push(furnish);
      L.push('');
    }
    L.push('Relief requested');
    L.push('');
    L.push('I ask the Counselor to:');
    reliefItems(data, requests).forEach(function (item, i) {
      L.push((i + 1) + '. ' + item);
    });
    L.push('I also preserve my right to sue under Section 11 of the Act, and, if a ' +
      'binding opinion issues against me, to seek administrative review of it under ' +
      'Section 11.5.');
    L.push('');
    L.push('Please direct all correspondence in this review to ' + data.contact +
      '. I will furnish any further information or records the Counselor requires, ' +
      'under Section 9.5(e), on request.');
    L.push('');
    L.push('Respectfully submitted,');
    L.push('');
    L.push(data.name);
    L.push(data.contact);
    L.push('');
    L.push('Enclosures: ' + enclosures.join('. ') + '.');
    return dedupeLetter(L.join('\n'));
  }

  /* Does a library decision match this request, on the keys the library
     itself assigns: the outcome, the exemption fragment, and the topics.
     For a partial production, the exemption the body cited for the
     redactions is matched as well, because that is the exemption the
     fight is about. */
  /* A records gate, where an entry carries one: the entry's holding
     is about a specific kind of record (a 911 recording, an arrest
     report), and the entry is offered only when the records in the
     request, or the administrative records described, name that kind.
     An exemption match alone never carries a gated entry into a
     letter about different records. */
  function recordsGateOk(d, r) {
    var gate = d.keys && d.keys.records;
    if (!gate) return true;
    var hay = (clean(r.records) + ' ' + clean(r.adminRecords)).toLowerCase();
    return gate.toLowerCase().split('|').some(function (alt) {
      alt = alt.trim();
      return alt && hay.indexOf(alt) >= 0;
    });
  }

  function decisionMatches(d, r) {
    var k = d.keys || {};
    if (!recordsGateOk(d, r)) return false;
    if (k.what && k.what.indexOf(r.what) >= 0) return true;
    var exText = clean(r.exemption).toLowerCase();
    if (r.what === 'partial') {
      exText = (exText + ' ' + clean(r.redExempt).toLowerCase()).trim();
    }
    if (k.exemption && exText.indexOf(k.exemption) >= 0) return true;
    if (k.topics) {
      /* The admin and factual topics carry a decision about
         administrative or purely factual records into a denial that
         withholds some. They do not carry it across exemptions:
         where the entry states the exemption its holding rests on,
         that exemption must be in the fight, so a Section 7(1)(f)
         factual information holding is not offered against a
         Section 7(1)(d) denial. */
      var topicGroundOk = !k.exemption || exText.indexOf(k.exemption) >= 0;
      if (k.topics.indexOf('admin') >= 0 && topicGroundOk && r.what === 'denied' &&
        clean(r.adminRecords)) return true;
      if (k.topics.indexOf('factual') >= 0 && topicGroundOk && r.what === 'denied' &&
        clean(r.adminRecords)) return true;
      if (k.topics.indexOf('segregability') >= 0 &&
        (r.what === 'denied' || r.what === 'partial')) return true;
      if (k.topics.indexOf('names') >= 0 && r.what === 'partial' &&
        /name/i.test(clean(r.redactedWhat))) return true;
    }
    return false;
  }

  /* The letterText sentences of the library decisions that match this
     request, in library order, skipping agency side entries (which a
     requester's letter never cites) and any decision already quoted
     elsewhere in the letter. Capped, so a letter argues from the
     strongest decided cases instead of reciting the whole shelf. */
  function matchedSentences(r, excludeIds, cap) {
    var out = [];
    DECISIONS.forEach(function (d) {
      if (out.length >= cap) return;
      if (d.side === 'agency') return;
      if (excludeIds && excludeIds[d.id]) return;
      if (!d.letterText) return;
      if (decisionMatches(d, r)) out.push(d.letterText);
    });
    return out;
  }

  /* An issue built from the decided cases on the exemption the body
     cited. Every sentence in it is the letterText of a decision in the
     library that the library's own keys match to this exemption, so the
     letter never stretches an opinion past the ground its entry claims. */
  function decidedCasesIssue(r, exemptionText, isPartial) {
    var already = { '24-011': 1, '22-002': 1, '19-005': 1, '21-005': 1,
      '18-002': 1, '21-007': 1, '2022-PAC-69962': 1, '17-014': 1 };
    var exLow = clean(exemptionText).toLowerCase();
    var sents = [];
    DECISIONS.forEach(function (d) {
      if (sents.length >= 3) return;
      if (d.side === 'agency' || !d.letterText) return;
      if (already[d.id]) return;
      if (!recordsGateOk(d, r)) return;
      var k = d.keys || {};
      if (k.exemption && exLow.indexOf(k.exemption) >= 0) sents.push(d.letterText);
    });
    if (!sents.length) return null;
    var t = 'The Counselor has decided the reach of ' + phrase(exemptionText) +
      ' in earlier cases, including these. ' + sents.join(' ') + ' ';
    t += isPartial ?
      'I ask the Counselor to test each redaction against those decisions.' :
      'I ask the Counselor to test the body\'s claim against those decisions, ' +
      'and to direct production of every portion the exemption does not reach.';
    return t;
  }

  /* Defect issues. The reader is asked, in plain words, what the body's
     letter did and did not do. Every defect they report becomes its own
     issue. Where the reader answers that they do not know, the letter
     asserts nothing and adds no issue: an unknown answer must never
     become a claim in a filing, because the body's letter may in fact
     have done the thing the reader could not recall. Where the form was
     never shown the question (the field is absent), no defect issue is
     added either. */
  function buildIssuesFor(r, data) {
    var issues = [];
    if (r.what === 'recurrent') {
      return recurrentIssues(r, data);
    }
    if (r.what === 'extended') {
      issues.push(extendedIssue(r));
      return issues;
    }
    if (r.what === 'partial') {
      issues.push(issueText(r, data));
      if (clean(r.redExempt)) {
        var dcP = decidedCasesIssue(r, r.redExempt, true);
        if (dcP) issues.push(dcP);
      }
      if (clean(r.redactedWhat) || clean(r.redExempt)) issues.push(redactionIssue(r));
      issues.push(segIssue(r));
      return issues;
    }
    if (r.what === 'silence' && r.extFromExtended) {
      /* The reader came in through the extension outcome, and the
         promised date has passed with no answer. The denial under
         review is the failure to respond by that date, under
         Section 3(f), and the extension's own defects ride with it. */
      var extLead = 'The body extended its time to respond and then did not respond by ' +
        formatDateLong(r.extDate || r.extPromised) + ', the date its notice promised. ' +
        'Section 3(f) makes a failure to respond within the time permitted for ' +
        'extension a denial of the request, and it is that denial I ask the Counselor ' +
        'to review. ';
      issues.push(extLead + extendedIssue(r));
      return issues;
    }
    issues.push(issueText(r, data));
    if (r.what === 'denied') {
      if (clean(r.exemption) && r.deniedSub !== 'purpose') {
        var dcD = decidedCasesIssue(r, r.exemption, false);
        if (dcD) issues.push(dcD);
      }
      if (/\(d\)/.test(clean(r.exemption))) {
        var dt = 'The exemption the body cited has a proof structure the Counselor has ' +
          'enforced, record by record. ';
        var s11 = decisionSentence('24-011');
        if (s11) dt += s11 + ' ';
        var s22 = decisionSentence('22-002');
        if (s22 && /\(d\)\s*\(vii\)/.test(clean(r.exemption))) dt += s22 + ' ';
        dt += 'I ask the Counselor to require that showing here, as to each record withheld.';
        issues.push(dt);
      }
      if (clean(r.adminRecords)) issues.push(adminIssue(r));
      issues.push(segIssue(r));
      if (r.defExplain === 'cite') {
        issues.push('The denial cited ' + (phrase(r.exemption) || 'an exemption') +
          ' and nothing more. It stated no facts showing why the exemption fits these ' +
          'records. Section 9(a) requires a detailed factual basis, not a citation alone. ' +
          'I ask the Counselor to find the denial defective on that ground as well.');
      }
      if (r.defNames === 'no') {
        issues.push('The denial did not name the people who made the decision or give ' +
          'their titles. Section 9(a) requires a denial to give the names and titles of ' +
          'the persons responsible for the denial. I ask the Counselor to find the denial ' +
          'defective for that omission.');
      }
      if (r.defReview === 'no') {
        issues.push('The denial did not tell me that I could ask the Public Access ' +
          'Counselor to review it, and it did not give the Counselor\'s address. ' +
          'Section 9(a) requires a denial to give that notice. I ask the Counselor to ' +
          'find the denial defective for leaving it out.');
      }
    }
    if (r.what === 'fee' && (r.feeSub === 'other' || !r.feeSub)) {
      var feeSents = matchedSentences(r,
        { '23-008': 1, '25-013': 1, '25-014': 1, '13-018': 1 }, 2);
      if (feeSents.length) {
        issues.push('The Counselor has decided other fee questions in ' +
          'binding opinions as well. ' + feeSents.join(' '));
      }
    }
    if (r.what === 'burdensome') {
      var burSents = matchedSentences(r, { '21-001': 1, '23-007': 1 }, 3);
      if (burSents.length) {
        issues.push('The Counselor has decided other unduly burdensome ' +
          'cases as well. ' + burSents.join(' '));
      }
    }
    if (r.what === 'voluminous') {
      if (r.defReasons36 === 'no') {
        issues.push('The body\'s notice did not state the reasons for its determination. ' +
          'Section 3.6(a) requires the notice to state them. I ask the Counselor to find ' +
          'the notice defective on that ground.');
      }
      if (r.defReview36 === 'no') {
        issues.push('The body\'s notice did not tell me that I could seek this review. ' +
          'Section 3.6(a) requires the notice to state the right to seek review under ' +
          'Section 9.5(b-5). I ask the Counselor to find the notice defective for ' +
          'leaving that out.');
      }
      if (r.defAmend === 'no') {
        issues.push('The body\'s notice also did not tell me that I could amend my ' +
          'request within 10 business days so that the body would no longer treat ' +
          'it as voluminous. Section 3.6(a) requires the notice to state that right ' +
          'to amend. I ask the Counselor to find the notice defective for leaving ' +
          'that out as well.');
      }
    }
    return issues;
  }

  function issueText(r, data) {
    if (r.what === 'denied') {
      if (r.deniedSub === 'purpose') {
        return 'The denial rested on my purpose, or gave no exemption at all. In Binding ' +
          'Opinion 17-014 (2017), the Counselor held that a public body may require a ' +
          'requester to specify a purpose only to determine commercial purpose or whether to ' +
          'grant a fee waiver, under Section 3(c), and that the Act contains no provision ' +
          'allowing a body to deny a request because of its view of the requester\'s purpose. ' +
          'A denial on that basis, citing no exemption under Section 7, violates Section 3(a). ' +
          'I ask the Counselor to apply Opinion 17-014.';
      }
      var t = 'The body withheld ' + phrase(r.records) +
        (clean(r.exemption) ? ', citing ' + phrase(r.exemption) : '') +
        '. Section 9(a) requires a denial to give the specific reasons for the denial, ' +
        'including a detailed factual basis and a citation to the exemption relied on, ' +
        'and Section 7(2) requires the body to produce the nonexempt portions of a ' +
        'record with only the exempt material deleted. I ask the Counselor to review ' +
        'whether the body has carried its burden as to each withheld record, and to ' +
        'direct production of every portion the body cannot prove exempt.';
      return t;
    }
    if (r.what === 'partial') {
      return 'In Binding Opinion 13-013 (2013), the Counselor held that a body must furnish the ' +
        'nonexempt records and issue a written denial for the records it does not provide. The ' +
        'body here produced part of what I asked for' +
        (clean(r.redactedWhat) ? ', with ' + phrase(r.redactedWhat) + ' redacted' :
          ' and withheld the rest') +
        ', and the denial it issued does not justify each portion withheld. I ask the Counselor ' +
        'to apply Opinion 13-013 and to direct the body to produce the remaining records or ' +
        'issue a lawful written denial for each one.';
    }
    if (r.what === 'fee') {
      if (r.feeSub === 'hourly') {
        return 'In Binding Opinion 23-008 (2023), the Counselor held that the fees in ' +
          'Section 6(f), up to $10 per hour for search, retrieval, and review with the first ' +
          'eight hours free, apply only to requests for a commercial purpose, and that ' +
          'Section 6(b) otherwise bars charging a requester for the costs of searching for and ' +
          'reviewing records. My request is not for a commercial purpose. The fee notice of $' +
          clean(r.feeAmt) + ' includes hourly charges for search or review time. Those ' +
          'charges are not authorized for a request like mine. I ask the Counselor to apply ' +
          'Opinion 23-008 and to limit any fee to lawful copying charges under Section 6.';
      }
      if (r.feeSub === 'flat') {
        return 'In Binding Opinion 25-013 (2025), the Counselor held that a flat charge to ' +
          'deliver a record by email was an improper fee, because under Section 6(a) the fee ' +
          'for records furnished in an electronic format may not exceed the cost of the storage ' +
          'medium, unless another statute expressly applies paper copy fees to electronic ' +
          'copies. The body charged $' + clean(r.feeAmt) +
          ' as a flat fee for records I asked to receive electronically. I ask the Counselor ' +
          'to apply Opinion 25-013.';
      }
      if (r.feeSub === 'redaction') {
        return 'In Binding Opinion 25-014 (2025), the Counselor held that a charge calculated ' +
          'from the time spent redacting records was improper, and that under Section 6(a) the ' +
          'ceiling for records furnished in an electronic format is the actual cost of ' +
          'purchasing a recording medium. The body charged $' + clean(r.feeAmt) +
          ' calculated from redaction time. I ask the Counselor to apply Opinion 25-014.';
      }
      if (r.feeSub === 'contractor') {
        return 'In Binding Opinion 13-018 (2013), the Counselor held that a public body may not ' +
          'charge a requester for a third party contractor to locate and retrieve records in a ' +
          'request that is not for a commercial purpose. The fee notice of $' +
          clean(r.feeAmt) + ' passes a contractor\'s charge through to me. I ask the ' +
          'Counselor to apply Opinion 13-018.';
      }
      return 'Section 6(b) sets the lawful copying charges: the first 50 black and white letter ' +
        'or legal sized copies are free, and further copies may not exceed 15 cents per page. ' +
        'Section 6(b) also bars charges for search, review, and personnel costs outside the ' +
        'commercial purpose fee provision of Section 6(f). In Binding Opinion 23-008 (2023), ' +
        'the Counselor confirmed that Section 6(f) hourly fees apply only to requests for a ' +
        'commercial purpose. The fee notice charges $' + clean(r.feeAmt) +
        '. I ask the Counselor to measure it against Section 6 and to limit any fee to what ' +
        'the Act allows.';
    }
    if (r.what === 'commercial') {
      return 'Binding Opinion 23-008 (2023) is the only binding opinion deciding a commercial ' +
        'purpose determination. The Counselor held there that commercial purpose, under ' +
        'Section 2(c-10), means the use of public records for sale, resale, or solicitation or ' +
        'advertisement for sales or services, and that the question on review under ' +
        'Section 9.5(b) is whether the facts support that use. The body in that case pointed ' +
        'to no facts showing any commercial use, and the Counselor set the designation aside. ' +
        'My use is stated above and it is not a use for sale, resale, or solicitation. I am not ' +
        'arguing the label with the body. I ask the Counselor to apply Opinion 23-008, to set ' +
        'this designation aside, and to direct the body to respond to my request under the ' +
        'ordinary clock and the ordinary fee rules.';
    }
    if (r.what === 'voluminous') {
      var v = 'No binding opinion construes Section 3.6, and I cite none. This issue runs on ' +
        'the statute. Section 2(h) defines a voluminous request by categories: a request that ' +
        'includes more than five categories of records, in one submission or combined with ' +
        'earlier requests inside 20 business days, or that requires more than 500 pages of ' +
        'records. Section 3.6 required the body to notify me in writing of the determination, ' +
        'of my right to narrow the request, and of my right to seek this review under ' +
        'Section 9.5(b-5), and it gave me the right to amend the request instead. ';
      if (clean(r.cats)) {
        v += 'My request covered ' + clean(r.cats) + ' categories of records. ';
      }
      if (data.requesterType === 'newsmedia' || data.requesterType === 'nonprofit') {
        v += 'There is a threshold defect in the determination. Section 2(h) also ' +
          'provides that a voluminous request does not include a request made by ' +
          'news media and non-profit, scientific, or academic organizations if the ' +
          'principal purpose of the request is (1) to access and disseminate ' +
          'information concerning news and current or passing events, (2) for ' +
          'articles of opinion or features of interest to the public, or (3) for ' +
          'the purpose of academic, scientific, or public research or education. ' +
          'My status and my purpose are stated in the requester statement above. ' +
          'A request within that exclusion is not a voluminous request within the ' +
          'definition at all, so Section 3.6 never starts, and the body was required ' +
          'to answer my request under the ordinary provisions of the Act. I ask the ' +
          'Counselor to set the determination aside on that ground first. ';
      }
      v += 'I also note how the Counselor has handled the neighboring unduly burdensome ' +
        'cases. In Binding Opinion 21-001 (2021), a body that denied a request as unduly ' +
        'burdensome without first conferring with the requester about narrowing acted ' +
        'improperly. Opinion 21-001 is not a voluminous case and I do not present it as one. ' +
        'I cite it only for the principle that a label is a conclusion the body must support ' +
        'with facts, not a substitute for working through the request. I am not arguing the ' +
        'label with the body. I ask the Counselor to review the determination under ' +
        'Section 9.5(b-5) on the text of Sections 2(h) and 3.6.';
      return v;
    }
    if (r.what === 'burdensome') {
      var b = 'In Binding Opinion 21-001 (2021), the Counselor held that a body may not deny a ' +
        'request as unduly burdensome under Section 3(g) without first conferring with the ' +
        'requester in an effort to narrow the request. In Binding Opinion 23-007 (2023), ' +
        'the Counselor held that an unduly burdensome denial of a categorical request was ' +
        'improper. ';
      if (r.confer === 'no') {
        b += 'The body never offered to confer with me about narrowing this request. ';
      }
      b += 'I ask the Counselor to apply Opinions 21-001 and 23-007.';
      return b;
    }
    /* silence */
    var s = 'Section 3(d) requires a public body to respond to a request within five business ' +
      'days after receiving it. In Binding Opinion 12-002 (2012), the Counselor stated that ' +
      'rule. In Binding Opinion 16-004 (2016), the Counselor held that a response means one of ' +
      'three things: provide the records, properly extend the time for response under ' +
      'Section 3(e), or deny the request in whole or in part, and that doing none of the three ' +
      'violates Sections 3(a) and 3(d). The body did none of the three. Its silence is a ' +
      'denial, and I ask the Counselor to review it. Because the body missed its deadline, it ' +
      'also may not now treat my request as unduly burdensome and may not impose copying fees ' +
      'on it. Binding Opinion 14-007 (2014); Binding Opinion 15-011 (2015); Binding Opinion ' +
      '17-014 (2017), note 15, applying Section 3(d).';
    return s;
  }


  /* Agency letter scanner. Reads the text of whatever the body sent the
     reader (a denial letter, a designation letter, an extension letter,
     a fee notice, or the body's email), pasted or loaded from a file on
     the reader's own device, and reports what it finds. It matches
     patterns only; it cannot judge meaning. The facts reading is a
     looks like judgment from the text's length and cue words, and the
     page presents it in those words. Nothing here asserts a defect or
     an outcome: the reader confirms or corrects every finding before
     any of it is used in a letter. */
  var MONTH_INDEX = { january: 0, february: 1, march: 2, april: 3, may: 4,
    june: 5, july: 6, august: 7, september: 8, october: 9, november: 10,
    december: 11 };

  function scanDates(t) {
    var found = [];
    var seen = {};
    function push(iso, text) {
      if (iso && !seen[iso]) { seen[iso] = 1; found.push({ iso: iso, text: text }); }
    }
    var re = /([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/g;
    var m;
    while ((m = re.exec(t)) !== null) {
      var mon = MONTH_INDEX[m[1].toLowerCase()];
      if (mon !== undefined) push(m[3] + '-' + pad2(mon + 1) + '-' + pad2(+m[2]), m[0]);
    }
    var re2 = /(\d{1,2})\/(\d{1,2})\/(\d{4})/g;
    while ((m = re2.exec(t)) !== null) {
      push(m[3] + '-' + pad2(+m[1]) + '-' + pad2(+m[2]), m[0]);
    }
    return found;
  }

  /* Every date in the text, in the order the dates appear, each with
     the place it sits. The letter date and the promised date are
     positional questions, so the finder works from this scan. */
  function scanDatesAt(t) {
    var found = [];
    var re = /([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/g;
    var m;
    while ((m = re.exec(t)) !== null) {
      var mon = MONTH_INDEX[m[1].toLowerCase()];
      if (mon !== undefined) {
        found.push({ iso: m[3] + '-' + pad2(mon + 1) + '-' + pad2(+m[2]),
          text: m[0], at: m.index });
      }
    }
    var re2 = /(\d{1,2})\/(\d{1,2})\/(\d{4})/g;
    while ((m = re2.exec(t)) !== null) {
      found.push({ iso: m[3] + '-' + pad2(+m[1]) + '-' + pad2(+m[2]),
        text: m[0], at: m.index });
    }
    found.sort(function (a, b) { return a.at - b.at; });
    return found;
  }

  /* The first date in the text that the words just before it tie to
     the pattern. Pattern matching only. */
  function dateNear(t, pattern) {
    var dates = scanDatesAt(t);
    for (var i = 0; i < dates.length; i++) {
      var before = t.slice(Math.max(0, dates[i].at - 90), dates[i].at);
      if (pattern.test(before)) return dates[i];
    }
    return null;
  }

  /* The span of the letter that is somebody else's words quoted back:
     above all the requester's own request, which bodies quote at
     length ("Your request mentioned: ..."). What the requester wrote
     is not something the body did, so the label, fee, promised date,
     and facts findings are read from the body's own words only, with
     the quoted span cut out. Returns { start, end, text } for the
     longest quoted span found, or null. */
  function quotedSpan(t) {
    var spans = [];
    var m;
    var curly = /“([^”]{60,})”/g;
    while ((m = curly.exec(t)) !== null) {
      spans.push({ start: m.index, end: m.index + m[0].length, text: m[1] });
    }
    var lead = /(your request|your letter|your email|you wrote|you stated|you said|states|stated|says|said|wrote|reads|read|mentioned|is as follows)\b[^"“]{0,60}["“]/gi;
    while ((m = lead.exec(t)) !== null) {
      var open = m.index + m[0].length - 1;
      var closer = t.charAt(open) === '“' ? '”' : '"';
      var close = t.indexOf(closer, open + 1);
      if (close > open && close - open > 60) {
        spans.push({ start: open, end: close + 1, text: t.slice(open + 1, close) });
      }
    }
    if (!spans.length) return null;
    spans.sort(function (a, b) { return b.text.length - a.text.length; });
    return spans[0];
  }

  function withoutSpan(t, span) {
    if (!span) return t;
    return t.slice(0, span.start) + ' ' + t.slice(span.end);
  }

  /* A date is citation tainted when the words just before it tie it
     to an opinion the letter quotes ("2023 PAC 77333 issued on July
     31, 2023"), not to the letter itself. A letter's own date is
     never read out of a citation. */
  function dateIsCitation(t, d) {
    var before = t.slice(Math.max(0, d.at - 90), d.at);
    if (/(issued\s+on|dated)\s*$/i.test(before)) return true;
    var tail = before.slice(-64);
    return /\bPAC\s*\d{3,}/.test(tail) && /issued/i.test(tail);
  }

  /* The letter's own date: the date at the head of the letter first.
     Failing that, the first date that is neither inside the quoted
     request nor inside a citation. */
  function pickLetterDate(t, span) {
    var dates = scanDatesAt(t);
    if (!dates.length) return null;
    function inQuote(d) { return !!span && d.at >= span.start && d.at < span.end; }
    var i;
    for (i = 0; i < dates.length; i++) {
      if (dates[i].at < 220 && !inQuote(dates[i])) return dates[i];
    }
    for (i = 0; i < dates.length; i++) {
      if (!inQuote(dates[i]) && !dateIsCitation(t, dates[i])) return dates[i];
    }
    for (i = 0; i < dates.length; i++) {
      if (!inQuote(dates[i])) return dates[i];
    }
    return dates[0];
  }

  /* The statute prints the second level of a Section 7(1) citation
     as a roman numeral: (d)(i), (d)(vii). A body that prints a
     numeral instead, (d)(1), means the same exemption. The finder
     normalizes to the statute's form and keeps the printed form
     beside it, so the finding can say what the letter wrote. */
  var ROMAN_FRAG = { '1': 'i', '2': 'ii', '3': 'iii', '4': 'iv', '5': 'v',
    '6': 'vi', '7': 'vii', '8': 'viii', '9': 'ix', '10': 'x' };
  function normSubFrag(s) {
    s = String(s).toLowerCase();
    return ROMAN_FRAG[s] || s;
  }

  /* Every Section 7(1) exemption the text cites, with its full
     fragment. A citation often runs on in fragments that share its
     section number: "Sections 7(1)(d)(1) and (d)(vii)" cites two
     exemptions, and "7(1)(d)(i) and (vii)" cites two as well. The
     continuation fragments after a full citation are read with it,
     so no cited exemption is dropped. */
  function findExemptions(t) {
    var list = [], printed = [], seen = {};
    var entries = [];
    var curPos = -1, curSpaced = false;
    function add(letter, sub, printedLetter, printedSub) {
      var full = 'Section 7(1)(' + letter + ')' + (sub ? '(' + sub + ')' : '');
      var asPrinted = 'Section 7(1)(' + printedLetter + ')' +
        (printedSub ? '(' + printedSub + ')' : '');
      if (!seen[full]) {
        seen[full] = 1; list.push(full); printed.push(asPrinted);
        entries.push({ letter: letter, sub: sub, pL: printedLetter, pS: printedSub,
          pos: curPos, spaced: curSpaced });
      }
    }
    var exRe = /(?:section\s*)?7\s*\(\s*1\s*\)\s*\(\s*([a-z])\s*\)\s*(?:\(\s*([a-z0-9]+)\s*\))?/gi;
    var em;
    while ((em = exRe.exec(t)) !== null) {
      var letter = em[1].toLowerCase();
      var sub = em[2] ? normSubFrag(em[2]) : null;
      curPos = em.index;
      /* A citation printed with a space between the (1) and the
         fragment that follows it ("7(1) (i)") is marked, because a
         spaced roman fragment after an earlier letter-only citation
         is the second half of one citation split across the words
         of the statute the letter quotes, not a citation of its
         own. Agencies print a citation that stands alone whole,
         with no space. */
      curSpaced = /7\s*\(\s*1\s*\)\s+\(/.test(em[0]);
      add(letter, sub, letter, em[2] ? em[2].toLowerCase() : null);
      curPos = -1; curSpaced = false;
      var rest = t.slice(exRe.lastIndex, exRe.lastIndex + 60);
      var cm;
      var contRe = /^\s*(,|and|or)\s*(?:\(\s*([a-z])\s*\)\s*)?(?:\(\s*([a-z0-9]+)\s*\))?/;
      while ((cm = contRe.exec(rest)) !== null) {
        if (!cm[2] && !cm[3]) break;
        if (cm[2]) {
          add(cm[2].toLowerCase(), cm[3] ? normSubFrag(cm[3]) : null,
            cm[2].toLowerCase(), cm[3] ? cm[3].toLowerCase() : null);
        } else {
          /* A bare second level fragment ("and (vii)") shares the
             letter of the citation it follows. Roman fragments only:
             a bare number after a citation is as likely the next
             section ("and (2)") as a fragment. */
          if (cm[1] === ',' || !/^(i{1,3}|iv|v|vi{0,3}|ix|x)$/i.test(cm[3])) break;
          add(letter, normSubFrag(cm[3]), letter, cm[3].toLowerCase());
        }
        if (!cm[0].length) break;
        rest = rest.slice(cm[0].length);
      }
    }
    /* The split citation repair. A form denial letter quotes the
       statute as it denies: "5 ILCS 140/7(1)(d) Records in the
       possession of any public body created in the interest of
       law enforcement ... the disclosure of which would:
       5 ILCS 140/7(1) (i) interfere with pending or actually and
       reasonably contemplated law enforcement proceedings". Read
       flat, that is two citations, 7(1)(d) and 7(1)(i), and the
       second one is wrong: the (i) is the second half of
       7(1)(d)(i), split from its letter by the quoted words and
       printed with a space. When a spaced roman fragment entry
       follows an earlier letter-only entry, the two are one
       citation: the fragment folds back into the letter entry as
       its subparagraph, and the fragment entry comes out. A
       fragment printed whole, with no space, is left exactly as
       found, so a genuine 7(1)(d)(1) or a standalone citation is
       never disturbed. */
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
      host.pS = frag.pL;
      entries.splice(mi, 1);
      var rebuiltSeen = {};
      list = []; printed = [];
      entries.forEach(function (e) {
        var full = 'Section 7(1)(' + e.letter + ')' + (e.sub ? '(' + e.sub + ')' : '');
        if (rebuiltSeen[full]) return;
        rebuiltSeen[full] = 1;
        list.push(full);
        printed.push('Section 7(1)(' + e.pL + ')' + (e.pS ? '(' + e.pS + ')' : ''));
      });
      break;
    }
    return { list: list, printed: printed };
  }

  /* Designations the body applied to the request or the requester,
     read sentence by sentence from the body's own words. A label
     inside a negated clause ("this is not a request for a commercial
     purpose") is not the body applying that label, and does not
     count. A designation the body formally makes (it designates,
     deems, determines, or treats the request as one, or it acts
     under the designation section itself) outranks a label the body
     only mentions or disputes, so the formal ones lead the list. */
  var LABEL_PATTERNS = [
    { key: 'commercial', re: /commercial (purpose|benefit)/i },
    { key: 'voluminous', re: /voluminous/i },
    { key: 'recurrent', re: /recurrent requester/i },
    { key: 'burdensome', re: /unduly burdensome/i }
  ];
  function findDesignations(body) {
    var applied = [], formal = [], seenA = {}, seenF = {};
    splitSentences(body).forEach(function (s) {
      LABEL_PATTERNS.forEach(function (lp) {
        var m = lp.re.exec(s);
        if (!m) return;
        var before = s.slice(0, m.index);
        if (/\b(not|never|no|n't|does not|do not|did not|is not|are not|was not|were not|cannot)\b/i.test(before)) return;
        if (!seenA[lp.key]) { seenA[lp.key] = 1; applied.push(lp.key); }
        var isFormal = /(designat|deem|determin|treat|classif|considered)\w*/i.test(s) ||
          (lp.key === 'voluminous' && /3\.6|2\s*\(\s*h\s*\)/.test(s)) ||
          (lp.key === 'recurrent' && /3\.2|2\s*\(\s*g\s*\)/.test(s));
        if (isFormal && !seenF[lp.key]) { seenF[lp.key] = 1; formal.push(lp.key); }
      });
    });
    var order = ['commercial', 'voluminous', 'recurrent', 'burdensome'];
    var rest = order.filter(function (k) { return seenA[k] && !seenF[k]; });
    return { designations: formal.concat(rest), formal: formal, applied: applied };
  }

  /* The public body's name, from the letter itself: the body's own
     sentence about itself first ("The Sangamon County Sheriff's
     Office received ..."), then a "by the City of ..." phrase, then
     a letterhead line at the head of the letter. */
  function extractBodyName(body) {
    var m = body.match(/\bThe ([A-Z][A-Za-z.'&-]*(?: [A-Z][A-Za-z.'&-]*)* (?:Office|Department|County|District|Board|Commission|Authority|Agency|Bureau)) (?:received|has reviewed|has determined|denied|responded)/);
    if (m) return m[1].replace(/\s+/g, ' ').trim();
    m = body.match(/\bby the (City|Village|Township|County) of ([A-Z][a-z]+)/);
    if (m) return m[1] + ' of ' + m[2];
    m = body.match(/^([A-Z][A-Za-z.'& -]*(?:County|City|Village|Township|Department|Board|District|Commission|Authority))$/m);
    if (m && m.index < 400) return m[1].replace(/\s+/g, ' ').trim();
    return null;
  }

  /* Dates the body's words tie to a request. Two constructions count:
     a date that follows a "dated" anchor ("your requests each dated
     November 25, 2026"), including a later date in a list of dates
     that one anchor opened, where nothing but other dates, commas,
     and "and" sits between the anchor and the date; and a date the
     words right after it name as a request's ("your November 29, 2026
     emailed letter FOIA request"). Citation dates (a determination
     the letter quotes) never count. */
  function requestDateCandidates(body) {
    var out = [], seen = {};
    var DATE_SHAPE = /([A-Za-z]+\s+\d{1,2},\s*\d{4}|\d{1,2}\/\d{1,2}\/\d{4})/g;
    scanDatesAt(body).forEach(function (d) {
      var tied = false;
      var after = body.slice(d.at + d.text.length, d.at + d.text.length + 45);
      if (/^\s*(emailed\s+)?(letter\s+)?(FOIA\s+)?(requests?|emails?|letters?)\b/i.test(after)) {
        tied = true;
      }
      if (!tied) {
        var upto = body.slice(0, d.at);
        var anchor = upto.toLowerCase().lastIndexOf('dated');
        if (anchor >= 0 && d.at - anchor <= 420) {
          var anchorCtx = body.slice(Math.max(0, anchor - 100), anchor);
          if (/(request|letter|email)/i.test(anchorCtx)) {
            var gap = body.slice(anchor + 5, d.at);
            var rest = gap.replace(DATE_SHAPE, ' ').replace(/\band\b/gi, ' ')
              .replace(/[\s,;:()]/g, '');
            if (rest === '') tied = true;
          }
        }
      }
      if (!tied) return;
      /* The citation guard here is the PAC determination guard only:
         a date riding with a PAC number and an "issued" in the words
         just before it belongs to a determination the letter quotes.
         dateIsCitation's other branch, a date right after the word
         "dated", does not apply to this finder: a date the body ties
         to a request with that very word is the body's own dating of
         the request, the opposite of a citation. */
      var tail = body.slice(Math.max(0, d.at - 90), d.at).slice(-64);
      if (/\bPAC\s*\d{3,}/.test(tail) && /issued/i.test(tail)) return;
      if (!seen[d.iso]) { seen[d.iso] = 1; out.push(d); }
    });
    return out;
  }

  /* The Counselor's address, read tolerantly: the office sits at 500
     South 2nd Street, Springfield, and a scan or an OCR pass mangles
     the street suffix freely (the live Taylorville letter's own OCR
     text renders it as 500 S. 2" Street). The 500 S. 2 prefix, with
     Springfield and a 6270x ZIP in the words that follow, establishes
     the address whatever characters the suffix carries. The clean
     printed forms and the Counselor's email address also establish
     it, as before. */
  function hasCounselorAddress(body) {
    if (/public\.access@ilag\.gov/i.test(body)) return true;
    if (/500\s*S(?:\.|outh)?\s*(?:2nd|Second)\s*(?:Street|St\.)/i.test(body)) return true;
    if (/62701/.test(body)) return true;
    var m = /500\s*S(?:\.|outh)?\s*2/.exec(body);
    if (m) {
      var after = body.slice(m.index, m.index + 260);
      if (/springfield/i.test(after) && /6270\d/.test(after)) return true;
    }
    return false;
  }

  function analyzeAgencyText(text) {
    var t = String(text || '');
    var out = { exemptions: [], exemption: null, exemptionsPrinted: [],
      exemptionRenumbered: false, designations: [], formalDesignations: [],
      outcome: null, letterDateISO: null, letterDateText: null,
      requestDateISO: null, requestDateText: null, requestDateRange: null,
      promisedDateISO: null, promisedDateText: null,
      feeAmounts: [], feeAmt: null, bodyName: null,
      reviewNotice: false, counselorAddress: false,
      amendNotice: false, reasons36: false,
      facts: 'unknown', words: 0 };

    /* The body's own words, with any quoted request cut out. Every
       finding below is read from these words, never from the quoted
       request: a fee cap the requester set for himself is not a
       charge the body made, a date inside his request is not a date
       the body promised, and his own statement that his request is
       not for a commercial purpose is not the body calling it one. */
    var span = quotedSpan(t);
    var body = withoutSpan(t, span);

    var ex = findExemptions(body);
    out.exemptions = ex.list;
    out.exemptionsPrinted = ex.printed;
    out.exemptionRenumbered = ex.list.some(function (f, i) {
      return f !== ex.printed[i];
    });
    if (out.exemptions.length) out.exemption = out.exemptions.join(' and ');

    var des = findDesignations(body);
    out.designations = des.designations;
    out.formalDesignations = des.formal;

    /* Dates. The letter's own date is picked positionally, never out
       of the quoted request and never out of a citation. */
    var letterDate = pickLetterDate(t, span);
    if (letterDate) {
      out.letterDateISO = letterDate.iso;
      out.letterDateText = letterDate.text;
    }
    /* The request's date: the quoted request carries its own date at
       its head when the body quoted it whole. Otherwise the date the
       body's words tie to the request. A letter that answers many
       requests at once names many request dates, and no one of them
       is the request date: when the body's words yield two or more
       distinct candidates, the finding is the range they span, and
       no single date is offered for the form. */
    var reqCands = requestDateCandidates(body);
    if (reqCands.length >= 2) {
      var sortedCands = reqCands.slice().sort(function (a, b) {
        return a.iso < b.iso ? -1 : (a.iso > b.iso ? 1 : 0);
      });
      out.requestDateRange = {
        firstISO: sortedCands[0].iso, firstText: sortedCands[0].text,
        lastISO: sortedCands[sortedCands.length - 1].iso,
        lastText: sortedCands[sortedCands.length - 1].text,
        count: sortedCands.length
      };
    }
    var requestDate = null;
    if (!out.requestDateRange) {
      if (span && /request|freedom of information/i.test(span.text)) {
        var inQ = scanDatesAt(span.text);
        if (inQ.length) requestDate = inQ[0];
      }
      if (!requestDate && reqCands.length === 1) requestDate = reqCands[0];
      if (!requestDate) {
        var rd = dateNear(body, /your request|your letter|the request|request dated|letter dated/i);
        if (rd && (!letterDate || rd.iso !== letterDate.iso)) requestDate = rd;
      }
    }
    if (requestDate) {
      out.requestDateISO = requestDate.iso;
      out.requestDateText = requestDate.text;
    }
    /* A promised answer date is a date the body's words promise an
       answer by, and it falls after the letter's own date. A date
       that merely sits near the word "by" is not a promise. */
    var promiseRe = /on or before|no later than|will respond|will answer|respond by|answer by|response (will be|is due)|due (on|by)|extended to/i;
    var pdates = scanDatesAt(body);
    for (var pi = 0; pi < pdates.length; pi++) {
      var cand = pdates[pi];
      if (letterDate && cand.iso <= letterDate.iso) continue;
      var beforeP = body.slice(Math.max(0, cand.at - 90), cand.at);
      if (promiseRe.test(beforeP)) {
        out.promisedDateISO = cand.iso;
        out.promisedDateText = cand.text;
        break;
      }
    }

    /* Fee amounts in the body's own words. Prefer an amount in a
       passage about fees or charges; otherwise the largest amount
       the body named. */
    var amtRe = /\$\s?([0-9][0-9,]*(?:\.[0-9]{2})?)/g;
    var am;
    var feeish = [];
    while ((am = amtRe.exec(body)) !== null) {
      var val = am[1].replace(/,/g, '');
      out.feeAmounts.push(val);
      var ctx = body.slice(Math.max(0, am.index - 90), am.index + am[0].length + 30);
      if (/fee|charge|cost|amount|total|due|estimate|owe/i.test(ctx)) feeish.push(val);
    }
    if (out.feeAmounts.length) {
      var pool = feeish.length ? feeish : out.feeAmounts;
      out.feeAmt = pool.reduce(function (a, b) {
        return parseFloat(b) > parseFloat(a) ? b : a;
      }, pool[0]);
      /* Two readings outrank the largest-amount rule. An amount
         the letter itself calls the total ("it is estimated to
         result in a total fee of $560.00") is the fee, whatever
         else the letter lists. And a fee stated as a computation
         ("$20.00 x 28 reports = $560.00") is the product, not the
         unit price: taking the largest feeish amount alone reads
         the $20 unit as a candidate and can drop the $560 total
         the letter actually demands. */
      function amountEntry(target) {
        for (var ai = 0; ai < out.feeAmounts.length; ai++) {
          if (Math.abs(parseFloat(out.feeAmounts[ai]) - target) < 0.005) {
            return out.feeAmounts[ai];
          }
        }
        return null;
      }
      var totalM = body.match(/total[^$]{0,80}?\$\s?([0-9][0-9,]*(?:\.[0-9]{2})?)/i);
      var unitM = body.match(/\$\s?([0-9][0-9,]*(?:\.[0-9]{2})?)\s*(?:x|×)\s*(\d+)/);
      if (totalM) {
        var totalEntry = amountEntry(parseFloat(totalM[1].replace(/,/g, '')));
        if (totalEntry) out.feeAmt = totalEntry;
      } else if (unitM) {
        var computed = parseFloat(unitM[1].replace(/,/g, '')) * parseInt(unitM[2], 10);
        var computedEntry = amountEntry(computed);
        if (computedEntry) out.feeAmt = computedEntry;
      }
    }

    out.reviewNotice = /public access counselor/i.test(body);
    out.counselorAddress = hasCounselorAddress(body);
    out.amendNotice = /you (may|can|could) amend|right to amend|amend your request within|opportunity to amend|invited? to amend/i.test(body);
    out.reasons36 = /categor/i.test(body) || /\b\d+\s*pages\b/i.test(body) ||
      /more than 500 pages/i.test(body) || /because/i.test(body);
    out.bodyName = extractBodyName(body);

    /* The outcome the letter most likely is. A designation the body
       formally made leads; any other applied label follows; then an
       extension with a promised date, a partial production, a denial,
       a bare fee notice. Null when the text carries none of the cues,
       and the manual flow then runs as before. */
    if (out.designations.length) {
      out.outcome = out.designations[0];
    } else if (/section\s*3\s*\(\s*e\s*\)|extend(s|ed|ing)?\s+(the\s+)?(time|deadline|period)|extension of (time|the deadline)|additional (five|5) business days/i.test(body) &&
      out.promisedDateISO) {
      out.outcome = 'extended';
    } else if (/partial(ly)?\s+(deni|denial|production|disclos)/i.test(body) ||
      (out.exemption && /(enclosed|attached hereto|provided with this letter|records are attached)/i.test(body))) {
      out.outcome = 'partial';
    } else if (out.exemption ||
      /deni(ed|es|al)\b|withh(old|eld|olding)|not subject to disclosure|exempt from disclosure/i.test(body)) {
      out.outcome = 'denied';
    } else if (out.feeAmt && /fee|charge|cost of/i.test(body)) {
      out.outcome = 'fee';
    }

    var words = body.split(/\s+/).filter(function (w) { return w; }).length;
    out.words = words;
    var cues = (body.match(/contain|because|would reveal|specifically|prohibited|disclosure|consist|relates to|pertains/gi) || []).length;
    if (out.exemptions.length) {
      if (words < 90 && cues === 0) out.facts = 'cite';
      else if (cues >= 2) out.facts = 'facts';
    }
    return out;
  }

  /* The original denial only reading, kept for compatibility: it is the
     agency letter reading, narrowed to the fields it always returned. */
  function analyzeDenial(text) {
    var a = analyzeAgencyText(text);
    return { exemption: a.exemptions.length ? a.exemptions[0] : null,
      reviewNotice: a.reviewNotice, counselorAddress: a.counselorAddress,
      dateISO: a.letterDateISO, dateText: a.letterDateText,
      facts: a.facts, words: a.words };
  }

  function citationsFor(data) {
    var ids = [], seen = {};
    function add(id) {
      if (!id || seen[id]) return;
      var d = decisionById(id);
      if (d && d.side === 'agency') return;
      seen[id] = 1; ids.push(id);
    }
    reqList(data).forEach(function (r) {
      DECISIONS.forEach(function (d) {
        if (d.side === 'agency') return;
        if (decisionMatches(d, r)) add(d.id);
      });
      if (r.what === 'denied' && r.deniedSub === 'purpose') add('17-014');
      if (r.what === 'fee') {
        if (r.feeSub === 'hourly') add('23-008');
        else if (r.feeSub === 'flat') add('25-013');
        else if (r.feeSub === 'redaction') add('25-014');
        else if (r.feeSub === 'contractor') add('13-018');
        else add('23-008');
      }
      if (r.what === 'commercial') add('23-008');
      if (r.what === 'burdensome') { add('21-001'); add('23-007'); }
      if (r.what === 'voluminous') add('21-001');
      if (r.what === 'silence') {
        ['12-002', '16-004', '14-007', '15-011', '17-014'].forEach(add);
      }
    });
    return ids;
  }

  /* Agency side warnings. Entries in the library marked side: 'agency'
     record what the Counselor has held for a public body on facts like
     the reader's. They are never cited in a letter. When a reader's
     facts match one, its warningText is returned here so the page can
     show it on screen before the reader files. */
  function agencyWarningsFor(data) {
    var out = [], seen = {};
    reqList(data).forEach(function (r) {
      DECISIONS.forEach(function (d) {
        if (d.side !== 'agency' || !d.warningText) return;
        if (seen[d.id]) return;
        if (decisionMatches(d, r)) { seen[d.id] = 1; out.push(d.warningText); }
      });
    });
    return out;
  }

  /* The statute prints the second level of a Section 7(1) citation
     as a roman numeral: 7(1)(d)(i), 7(1)(d)(vii). A body sometimes
     prints a numeral instead, 7(1)(d)(1), and a reader may copy that
     form into the form. Any exemption text the letter carries is
     normalized here, at the one door every request passes through,
     so the letter cites the exemption in the statute's form
     everywhere it names it: the chronology and the issues alike. */
  function normalizeExemptionText(s) {
    return String(s || '').replace(
      /(7\s*\(\s*1\s*\)\s*\(\s*[a-z]\s*\)\s*\(\s*)(\d{1,2})(\s*\))/gi,
      function (m, pre, num, post) {
        return ROMAN_FRAG[num] ? pre + ROMAN_FRAG[num] + post : m;
      });
  }

  function normalizeDataExemptions(data) {
    if (!data) return data;
    var copy = {};
    for (var k in data) copy[k] = data[k];
    if (!data.requests) {
      copy.exemption = normalizeExemptionText(data.exemption);
      copy.redExempt = normalizeExemptionText(data.redExempt);
      return copy;
    }
    copy.requests = data.requests.map(function (r) {
      var c = {};
      for (var j in r) c[j] = r[j];
      c.exemption = normalizeExemptionText(r.exemption);
      c.redExempt = normalizeExemptionText(r.redExempt);
      return c;
    });
    return copy;
  }

  function buildStageTwo(data) {
    data = normalizeDataExemptions(data);
    data.today = data.today || todayISO();
    var requests = reqList(data);
    var multi = requests.length > 1;
    /* Every request is tested against its own clock. Testing only
       the latest operative date in the filing would leave an early,
       time barred request unwarned. */
    var clocks = requests.map(function (r) { return clockFor(r, data.today); });
    var warnings = [];
    clocks.forEach(function (c, i) {
      if (c && c.days !== null && c.days > 60) {
        warnings.push(warn60For(requests[i], i, multi, c));
      }
    });
    /* The page's next steps line speaks of a single deadline: show
       the most urgent one, the request whose 60 days are furthest
       run. */
    var shown = null;
    clocks.forEach(function (c) {
      if (c && (shown === null || (c.days !== null &&
        (shown.days === null || c.days > shown.days)))) shown = c;
    });
    var citations = citationsFor(data);
    return {
      letter: stageTwoLetter(data, citations),
      warning: warnings.length ? warnings.join(' ') : null,
      warnings: warnings,
      clocks: clocks,
      agencyWarnings: agencyWarningsFor(data),
      operativeDate: shown ? shown.operative : (data.eventDate || null),
      deadline: shown ? shown.deadline : null,
      daysSince: shown ? shown.days : null,
      citations: citations
    };
  }

  var api = {
    buildStageOne: buildStageOne,
    closingNote: closingNote,
    buildStageTwo: buildStageTwo,
    analyzeDenial: analyzeDenial,
    analyzeAgencyText: analyzeAgencyText,
    agencyWarningsFor: agencyWarningsFor,
    groupItems: groupItems,
    planBatches: planBatches,
    suggestCategory: suggestCategory,
    twoHWarning: twoHWarning,
    heldNote: heldNote,
    warn60: warn60,
    clockFor: clockFor,
    operativeDate: operativeDate,
    addBusinessDays: addBusinessDays,
    addDays: addDays,
    daysBetween: daysBetween,
    formatDateLong: formatDateLong,
    todayISO: todayISO
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.AtlasGateRequestBuilder = api;
  }
  return api;
})();

/* Browser wiring for the request builder section of your-right-to-know.html.
   Reads field values, calls the pure builders above, writes the finished
   letter into a read only text area. It sends nothing anywhere. */
(function () {
  if (typeof document === 'undefined' || !document.getElementById) return;
  var RB = (typeof AtlasGateRequestBuilder !== 'undefined') ? AtlasGateRequestBuilder : null;
  if (!RB) return;

  function $(id) { return document.getElementById(id); }

  /* Anonymous use counting, through the site's own visit log. The beacon
     carries only the event kind and the random visitor number the visit
     logger already keeps in this browser. It never carries any text,
     name, date, or answer from the tool. */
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
    if (!$('rb1-build') || !$('rb2-build')) return;

    /* ---------- Stage one ---------- */
    var rows = [];
    var itemsWrap = $('rb1-items');

    function addRow() {
      var wrap = el('div', 'rbitem');
      var head = el('p', 'rbitemhead', 'Record item ' + (rows.length + 1));
      wrap.appendChild(head);
      wrap.appendChild(el('label', null, 'What records? Name one kind of record per item. Ask for records, not answers.'));
      var desc = el('textarea', 'rb-desc');
      desc.setAttribute('rows', '2');
      desc.setAttribute('placeholder', 'Example: all emails between the village administrator and the engineering firm about the water tower contract');
      wrap.appendChild(desc);
      var dates = el('div', 'rbdates');
      var l1 = el('label', null, 'First date ');
      var start = el('input', 'rb-start');
      start.setAttribute('type', 'date');
      l1.appendChild(start);
      var l2 = el('label', null, 'Last date ');
      var end = el('input', 'rb-end');
      end.setAttribute('type', 'date');
      l2.appendChild(end);
      dates.appendChild(l1);
      dates.appendChild(l2);
      wrap.appendChild(dates);
      wrap.appendChild(el('label', null, 'Office or person who keeps it, if you know (optional)'));
      var cust = el('input', 'rb-cust');
      cust.setAttribute('type', 'text');
      wrap.appendChild(cust);
      wrap.appendChild(el('label', null, 'Category. The builder groups items by category. It suggests one from your words. Change it if it is wrong, and keep categories honest.'));
      var cat = el('input', 'rb-cat');
      cat.setAttribute('type', 'text');
      cat.setAttribute('list', 'rb-catlist');
      wrap.appendChild(cat);
      var rm = el('button', 'rbsmall', 'Remove this item');
      rm.setAttribute('type', 'button');
      wrap.appendChild(rm);
      var row = { wrap: wrap, desc: desc, start: start, end: end, cust: cust, cat: cat,
        autoCat: false };
      rm.addEventListener('click', function () {
        var i = rows.indexOf(row);
        if (i >= 0) rows.splice(i, 1);
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        renumber();
        refreshGroups();
      });
      desc.addEventListener('blur', function () {
        if (!cat.value) { cat.value = RB.suggestCategory(desc.value); row.autoCat = true; }
        refreshGroups();
      });
      /* A category the reader types or picks is theirs; one the
         blur handler filled in is the tool's suggestion. The letter
         builder prints a heading only for the reader's own, so the
         flag rides with the row. */
      cat.addEventListener('input', function () { row.autoCat = false; });
      [desc, start, end, cust, cat].forEach(function (f) {
        f.addEventListener('input', refreshGroups);
      });
      rows.push(row);
      itemsWrap.appendChild(wrap);
      renumber();
      return row;
    }

    function renumber() {
      rows.forEach(function (r, i) {
        r.wrap.firstChild.textContent = 'Record item ' + (i + 1);
      });
    }

    function collectItems() {
      var out = [];
      rows.forEach(function (r) {
        var it = {
          desc: r.desc.value || '', start: r.start.value || '',
          end: r.end.value || '', cust: r.cust.value || '', cat: r.cat.value || '',
          catAuto: r.autoCat ? true : false
        };
        if (it.desc.replace(/\s/g, '') || it.cat.replace(/\s/g, '')) out.push(it);
      });
      return out;
    }

    function refreshGroups() {
      var items = collectItems();
      var box = $('rb1-groups');
      if (!items.length) {
        box.textContent = 'Your categories will be listed here as you add items.';
        return;
      }
      var cats = RB.groupItems(items);
      var batches = RB.planBatches(cats);
      var lines = ['How your items group, by category:'];
      cats.forEach(function (c) {
        lines.push(c.name + ': ' + c.items.length + (c.items.length === 1 ? ' item' : ' items'));
      });
      lines.push('Total: ' + items.length + (items.length === 1 ? ' item' : ' items') + ' in ' +
        cats.length + (cats.length === 1 ? ' category' : ' categories') + '. At five categories ' +
        'per letter, that is ' + batches.length + (batches.length === 1 ? ' letter' : ' letters') + '.');
      if (cats.length > 5) {
        lines.push('More than five categories to one body triggers a counting rule in ' +
          'Section 2(h). Press Build the letter and read the warning before anything is written.');
      }
      box.textContent = lines.join('\n');
    }

    function stageOneData(items) {
      return {
        today: RB.todayISO(),
        name: $('rb1-name').value || '',
        contact: $('rb1-contact').value || '',
        body: $('rb1-body').value || '',
        officer: $('rb1-officer').value || '',
        officerEmail: (($('rb1-officer-email') || {}).value) || '',
        rtype: $('rb1-reqtype').value || 'individual',
        outlet: $('rb1-outlet').value || '',
        purpose: $('rb1-purpose').value || '',
        waiver: $('rb1-waiver').value || 'yes',
        sendMethod: $('rb1-send').value || '',
        interest: $('rb1-interest').value || '',
        audience: $('rb1-audience').value || '',
        cap: $('rb1-cap').value || '',
        items: items
      };
    }

    /* The outlet and purpose boxes matter only for the two statuses
       whose letters carry a status paragraph. */
    function syncType1() {
      var t = $('rb1-reqtype').value;
      $('rb1-type-wrap').style.display =
        (t === 'newsmedia' || t === 'nonprofit') ? 'block' : 'none';
    }
    $('rb1-reqtype').addEventListener('change', syncType1);
    syncType1();

    function showStageOne(text, note) {
      $('rb1-output').value = text;
      $('rb1-mirror').textContent = text;
      $('rb1-note').textContent = note || '';
      renderMirror1();
    }

    /* When the reader leaves a box empty that the letter leans on, the
       letter still builds, but the note says plainly what is missing
       and how to fix it: the public interest sentence behind the fee
       waiver, the purpose sentence behind a status paragraph, and the
       sending method the letter states on its face. */
    function gapNote() {
      var out = '';
      if (!($('rb1-interest').value || '').replace(/\s/g, '')) {
        out += ' One thing is missing: you left the public interest box empty, so the letter ' +
          'asks for the fee waiver without a sentence in your own words saying why these ' +
          'records matter. It is stronger with one. Add a sentence or two and build again ' +
          'if you can.';
      }
      var t = $('rb1-reqtype').value;
      if ((t === 'newsmedia' || t === 'nonprofit') &&
          !($('rb1-purpose').value || '').replace(/\s/g, '')) {
        out += ' Your status paragraph would be stronger with one sentence in the box about ' +
          'what you will do with the records, tied to this request. Add it and build again ' +
          'if you can.';
      }
      if (!($('rb1-send').value || '')) {
        out += ' You did not say how you will send the letter, so the letter does not state ' +
          'it. Pick the method above so the letter carries it on its face, or write the ' +
          'method and the date on the copy you keep.';
      }
      return out;
    }

    var pendingItems = null;
    var currentLetters1 = [];
    var currentLetter2 = '';

    $('rb1-add').addEventListener('click', function () { addRow(); refreshGroups(); });
    addRow();
    refreshGroups();

    $('rb1-build').addEventListener('click', function () {
      var items = collectItems();
      var data = stageOneData(items);
      if (!data.name.replace(/\s/g, '') || !data.contact.replace(/\s/g, '') ||
          !data.body.replace(/\s/g, '') || !items.length) {
        currentLetters1 = [];
        showStageOne('', 'The letter needs your name, a reply email or address, the public body, ' +
          'and at least one record item. The first empty one is highlighted above.');
        if (!data.name.replace(/\s/g, '')) $('rb1-name').focus();
        else if (!data.contact.replace(/\s/g, '')) $('rb1-contact').focus();
        else if (!data.body.replace(/\s/g, '')) $('rb1-body').focus();
        else if (rows.length) rows[0].desc.focus();
        return;
      }
      var plan = RB.buildStageOne(data, { release: 'all' });
      if (plan.totalCategories <= 5) {
        $('rb1-warn').style.display = 'none';
        currentLetters1 = plan.letters;
        showStageOne(plan.letters.join('\n'), 'Your letter is ready. Copy it or print it, and ' +
          'send it to the body\'s FOIA officer yourself. Keep a copy of what you send and the ' +
          'date you sent it.' + gapNote() + ' ' + RB.closingNote(data));
        rbBeacon('foia-build');
        $('rb1-next').style.display = 'block';
        return;
      }
      pendingItems = items;
      $('rb1-warn-text').textContent = plan.warning;
      $('rb1-keep').textContent = '';
      $('rb1-choice-narrow').checked = false;
      $('rb1-choice-hold').checked = false;
      $('rb1-warn').style.display = 'block';
      currentLetters1 = [];
      showStageOne('', 'Your items form more than five categories. Read the warning above and ' +
        'pick one of the two choices. Nothing has been built yet.');
    });

    function renderKeepList() {
      var box = $('rb1-keep');
      box.textContent = '';
      box._boxes = [];
      if (!$('rb1-choice-narrow').checked || !pendingItems) return;
      var cats = RB.groupItems(pendingItems);
      box.appendChild(el('p', null, 'Tick the categories to keep in this letter, no more than five:'));
      cats.forEach(function (c, i) {
        var lab = el('label', 'rbkeep');
        var cb = el('input', null);
        cb.setAttribute('type', 'checkbox');
        cb.value = c.name;
        if (i < 5) cb.checked = true;
        lab.appendChild(cb);
        lab.appendChild(document.createTextNode(' ' + c.name));
        box.appendChild(lab);
        box._boxes = box._boxes || [];
        box._boxes.push(cb);
      });
    }

    $('rb1-choice-narrow').addEventListener('change', renderKeepList);
    $('rb1-choice-hold').addEventListener('change', function () {
      if ($('rb1-choice-hold').checked) $('rb1-keep').textContent = '';
    });

    $('rb1-build2').addEventListener('click', function () {
      if (!pendingItems) return;
      var data = stageOneData(pendingItems);
      var narrow = $('rb1-choice-narrow').checked;
      var hold = $('rb1-choice-hold').checked;
      if (narrow === hold) {
        currentLetters1 = [];
        showStageOne('', 'Pick one of the two choices in the warning box, then press Build with my choice.');
        return;
      }
      if (hold) {
        var res = RB.buildStageOne(data, { release: 'first' });
        currentLetters1 = res.letters;
        showStageOne(res.letters[0], res.heldNote + ' The letter above covers the first five ' +
          'categories only.' + gapNote() + ' ' + RB.closingNote(data));
        rbBeacon('foia-build');
        $('rb1-next').style.display = 'block';
        return;
      }
      var boxes = ($('rb1-keep')._boxes || []);
      var kept = [];
      boxes.forEach(function (cb) { if (cb.checked) kept.push(cb.value.toLowerCase()); });
      if (!kept.length || kept.length > 5) {
        currentLetters1 = [];
        showStageOne('', 'For the narrowed letter, tick between one and five categories.');
        return;
      }
      var keptItems = pendingItems.filter(function (it) {
        var name = (it.cat || RB.suggestCategory(it.desc)).toLowerCase();
        return kept.indexOf(name) >= 0;
      });
      var dropped = RB.groupItems(pendingItems)
        .map(function (c) { return c.name; })
        .filter(function (nm) { return kept.indexOf(nm.toLowerCase()) < 0; });
      var res2 = RB.buildStageOne(stageOneData(keptItems), { release: 'all' });
      currentLetters1 = res2.letters;
      showStageOne(res2.letters.join('\n'), 'Not in this letter: ' + dropped.join('; ') +
        '. You can request those later. Remember that the count in Section 2(h) combines ' +
        'requests to the same body inside 20 business days.' + gapNote() + ' ' +
        RB.closingNote(data));
      rbBeacon('foia-build');
      $('rb1-next').style.display = 'block';
    });

    /* ---------- shared output buttons ---------- */
    function wireCopyPrint(btnCopy, btnPrint, ta, wrapId) {
      $(btnCopy).addEventListener('click', function () {
        var box = $(ta);
        box.select();
        if (typeof navigator !== 'undefined' && navigator.clipboard &&
            navigator.clipboard.writeText) {
          navigator.clipboard.writeText(box.value);
        } else if (document.execCommand) {
          document.execCommand('copy');
        }
      });
      $(btnPrint).addEventListener('click', function () {
        var wrap = $(wrapId);
        wrap.className += ' rb-print-area';
        if (typeof window !== 'undefined' && window.print) window.print();
        setTimeout(function () {
          wrap.className = wrap.className.replace(' rb-print-area', '');
        }, 500);
      });
    }
    wireCopyPrint('rb1-copy', 'rb1-print', 'rb1-output', 'rb1-outwrap');
    wireCopyPrint('rb2-copy', 'rb2-print', 'rb2-output', 'rb2-outwrap');

    /* Downloads: the finished letter is saved as a plain text file made in
       the reader's own browser. It is never emailed and never passes
       through any server. One file per letter. */
    function downloadFile(name, text, noteId) {
      if (typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
        $(noteId).textContent = 'Downloading is not available in this browser. Copy the ' +
          'letter or print it instead.';
        return;
      }
      var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
    $('rb1-download').addEventListener('click', function () {
      if (!currentLetters1.length) {
        $('rb1-note').textContent = 'Build the letter first, then download it.';
        return;
      }
      rbBeacon('download');
      currentLetters1.forEach(function (text, i) {
        downloadFile('foia-request-' + (i + 1) + '.txt',
          sigTextFor(text, sigState1, 'Sincerely,'), 'rb1-note');
      });
    });
    $('rb2-download').addEventListener('click', function () {
      if (!currentLetter2) {
        $('rb2-note').textContent = 'Build the letter first, then download it.';
        return;
      }
      rbBeacon('download');
      downloadFile('pac-request-for-review.txt',
        sigTextFor(currentLetter2, sigState2, 'Respectfully submitted,'), 'rb2-note');
    });

    /* ---------- Stage two ---------- */
    var whatSel = $('rb2-what');
    var labelKind = $('rb2-label-kind');

    function syncStageTwoBlocks() {
      var w = whatSel.value;
      $('rb2-denied-block').style.display = w === 'denied' ? 'block' : 'none';
      $('rb2-fee-block').style.display = w === 'fee' ? 'block' : 'none';
      $('rb2-label-block').style.display = w === 'label' ? 'block' : 'none';
      $('rb2-silence-block').style.display = w === 'silence' ? 'block' : 'none';
      $('rb2-partial-block').style.display = w === 'partial' ? 'block' : 'none';
      $('rb2-extended-block').style.display = w === 'extended' ? 'block' : 'none';
      $('rb2-eventdate-wrap').style.display = w === 'silence' ? 'none' : 'block';
      var lbl = {
        denied: 'Date of the denial', fee: 'Date of the fee notice',
        label: 'Date of the notice', partial: 'Date you received the partial production',
        extended: 'Date of the extension notice'
      }[w];
      if (lbl) $('rb2-eventdate-label').textContent = lbl;
      if (w === 'label') syncLabelBlocks();
    }
    function syncLabelBlocks() {
      var k = labelKind.value;
      $('rb2-use-wrap').style.display =
        (k === 'commercial' || k === 'recurrent') ? 'block' : 'none';
      $('rb2-cats-wrap').style.display = k === 'voluminous' ? 'block' : 'none';
      $('rb2-def36-wrap').style.display = k === 'voluminous' ? 'block' : 'none';
      $('rb2-confer-wrap').style.display = k === 'burdensome' ? 'block' : 'none';
      $('rb2-recurrent-wrap').style.display = k === 'recurrent' ? 'block' : 'none';
    }
    function syncReqType() {
      var t = $('rb2-reqtype').value;
      $('rb2-purpose-wrap').style.display =
        (t === 'newsmedia' || t === 'nonprofit') ? 'block' : 'none';
    }
    $('rb2-reqtype').addEventListener('change', syncReqType);
    syncReqType();

    /* Additional requests. Each extra request carries its own outcome,
       and the builder takes each one up on its own facts. The detailed
       defect questions live on the main form; an extra request carries
       the fields its outcome needs. */
    var extraCount = 0;
    function extraBlockHTML(n) {
      return '<h4>Request ' + (n + 1) + '</h4>' +
        '<label>The date you sent this request <input type="date" class="xr-reqdate"></label>' +
        '<label>The date the body received this request, if you know it (optional) ' +
        '<input type="date" class="xr-receiptdate"></label>' +
        '<label>What records did you ask for? A short description ' +
        '<input type="text" class="xr-records"></label>' +
        '<label>What happened? <select class="xr-what">' +
        '<option value="denied">The body denied my request</option>' +
        '<option value="partial">The body sent some records and withheld or redacted the rest</option>' +
        '<option value="extended">The body extended its deadline past what the Act allows</option>' +
        '<option value="recurrent">The body designated me a recurrent requester</option>' +
        '<option value="commercial">The body called my request commercial</option>' +
        '<option value="voluminous">The body called my request voluminous</option>' +
        '<option value="burdensome">The body called my request unduly burdensome</option>' +
        '<option value="fee">The body charged a fee I believe the Act does not allow</option>' +
        '<option value="silence">The body never answered at all</option>' +
        '</select></label>' +
        '<label>Date of the body answer <input type="date" class="xr-eventdate"></label>' +
        '<div class="xr-denied"><label>The exemption the body cited, if it named one (optional) ' +
        '<input type="text" class="xr-exempt"></label>' +
        '<label>Administrative records among what you asked for, such as a schedule, log, or index (optional) ' +
        '<input type="text" class="xr-admin"></label></div>' +
        '<div class="xr-partial" style="display:none"><label>What was blacked out or withheld? (optional) ' +
        '<input type="text" class="xr-redacted"></label>' +
        '<label>The exemption cited for the redactions, if one was named (optional) ' +
        '<input type="text" class="xr-redexempt"></label></div>' +
        '<div class="xr-extended" style="display:none"><label>The date the extension promised a response by ' +
        '<input type="date" class="xr-extpromised"></label></div>' +
        '<div class="xr-fee" style="display:none"><label>The amount the body wants to charge, in dollars ' +
        '<input type="text" class="xr-feeamt"></label></div>' +
        '<button type="button" class="xr-remove">Remove this request</button>';
    }
    function syncExtraBlock(block) {
      var w = block.querySelector('.xr-what').value;
      block.querySelector('.xr-denied').style.display = w === 'denied' ? 'block' : 'none';
      block.querySelector('.xr-partial').style.display = w === 'partial' ? 'block' : 'none';
      block.querySelector('.xr-extended').style.display = w === 'extended' ? 'block' : 'none';
      block.querySelector('.xr-fee').style.display = w === 'fee' ? 'block' : 'none';
    }
    function addExtraRequest() {
      if (extraCount >= 3) return;
      extraCount += 1;
      var block = el('div', 'rb2-extra');
      block.innerHTML = extraBlockHTML(extraCount);
      block.querySelector('.xr-what').addEventListener('change', function () {
        syncExtraBlock(block);
      });
      block.querySelector('.xr-remove').addEventListener('click', function () {
        block.parentNode.removeChild(block);
        extraCount -= 1;
        $('rb2-addreq').style.display = extraCount >= 3 ? 'none' : '';
      });
      $('rb2-extra-list').appendChild(block);
      syncExtraBlock(block);
      if (extraCount >= 3) $('rb2-addreq').style.display = 'none';
    }
    $('rb2-addreq').addEventListener('click', addExtraRequest);
    function collectExtras() {
      var out = [];
      var blocks = $('rb2-extra-list').querySelectorAll('.rb2-extra');
      for (var i = 0; i < blocks.length; i++) {
        var b = blocks[i];
        function v(cls) { var n = b.querySelector(cls); return n ? n.value || '' : ''; }
        out.push({
          reqDate: v('.xr-reqdate'),
          receiptDate: v('.xr-receiptdate'),
          records: v('.xr-records'),
          what: v('.xr-what'),
          eventDate: v('.xr-eventdate'),
          deniedSub: 'exemption',
          exemption: v('.xr-exempt'),
          defExplain: 'unknown', defNames: 'unknown', defReview: 'unknown',
          defReasons36: 'unknown', defReview36: 'unknown', defAmend: 'unknown',
          defCount: 'unknown',
          adminRecords: v('.xr-admin'),
          redactedWhat: v('.xr-redacted'),
          redExempt: v('.xr-redexempt'),
          extPromised: v('.xr-extpromised'),
          extReason: 'listed',
          feeAmt: v('.xr-feeamt'),
          feeSub: 'other',
          useFor: '', cats: '', confer: 'no',
          extUsed: false, extDate: '', extFromExtended: false
        });
      }
      return out;
    }
    whatSel.addEventListener('change', syncStageTwoBlocks);
    labelKind.addEventListener('change', syncLabelBlocks);
    syncStageTwoBlocks();

    $('rb2-build').addEventListener('click', function () {
      carryOver();
      var ov = intakeData();
      if (ov.outcome) {
        whatSel.value = ov.outcome.sel;
        if (ov.outcome.kind) labelKind.value = ov.outcome.kind;
        syncStageTwoBlocks();
      }
      var w = whatSel.value;
      var internal = w === 'label' ? labelKind.value : w;
      var mainReq = {
        reqDate: $('rb2-reqdate').value || '',
        receiptDate: $('rb2-receiptdate').value || '',
        records: $('rb2-records').value || '',
        what: internal,
        eventDate: $('rb2-eventdate').value || '',
        deniedSub: $('rb2-denied-sub').value,
        exemption: $('rb2-exempt').value || '',
        defExplain: $('rb2-def-explain').value,
        defNames: $('rb2-def-names').value,
        defReview: $('rb2-def-review').value,
        defReasons36: $('rb2-def-reasons').value,
        defReview36: $('rb2-def-review36').value,
        defAmend: $('rb2-def-amend') ? $('rb2-def-amend').value : 'unknown',
        defCount: $('rb2-def-count').value,
        adminRecords: $('rb2-admin').value || '',
        redactedWhat: $('rb2-redacted').value || '',
        redExempt: $('rb2-redexempt').value || '',
        extPromised: $('rb2-extpromised').value || '',
        extReason: $('rb2-extreason').value,
        feeAmt: $('rb2-fee-amt').value || '',
        feeSub: $('rb2-fee-sub').value,
        useFor: $('rb2-use').value || '',
        cats: $('rb2-cats').value || '',
        confer: $('rb2-confer').value,
        extUsed: $('rb2-ext').checked,
        extDate: $('rb2-extdate').value || ''
      };
      if (internal === 'denied') {
        if (ov.exemption !== null) mainReq.exemption = ov.exemption;
        if (ov.defExplain) mainReq.defExplain = ov.defExplain;
        if (ov.defNames) mainReq.defNames = ov.defNames;
        if (ov.defReview) mainReq.defReview = ov.defReview;
      }
      if (internal === 'voluminous') {
        if (ov.defReasons36) mainReq.defReasons36 = ov.defReasons36;
        if (ov.defReview36) mainReq.defReview36 = ov.defReview36;
        if (ov.defAmend) mainReq.defAmend = ov.defAmend;
      }
      var requests = [mainReq].concat(collectExtras());
      var data = {
        today: RB.todayISO(),
        name: $('rb2-name').value || '',
        contact: $('rb2-contact').value || '',
        body: $('rb2-body').value || '',
        officer: $('rb2-officer').value || '',
        requesterType: $('rb2-reqtype').value,
        purpose: $('rb2-purpose').value || '',
        requests: requests
      };
      if (ov.body && !data.body) data.body = ov.body;
      /* The extension outcome gets a date check before anything is
         built. An extension notice is not a denial: under Section
         3(f), the denial is the failure to respond within the time
         permitted for extension. So where the promised date has not
         passed yet, no letter is built and the reader is told to
         wait for the date; where it has passed with no answer, the
         request is rebuilt on the silence track, with the extension
         notice as the body's response and the missed promised date
         as the denial under review. */
      if (internal === 'extended') {
        if (!mainReq.extPromised || mainReq.extPromised >= RB.todayISO()) {
          currentLetter2 = '';
          $('rb2-output').value = '';
          $('rb2-mirror').textContent = '';
          $('rb2-warn').style.display = 'none';
          $('rb2-next').style.display = 'none';
          $('rb2-checkwrap').style.display = 'none';
          if (!mainReq.extPromised) {
            $('rb2-note').textContent = 'Enter the date the extension notice promised ' +
              'a response by. The builder has to check that date before it can write ' +
              'this letter: an extension notice is not a denial until the promised ' +
              'date passes with no answer.';
            $('rb2-extpromised').focus();
          } else {
            $('rb2-note').textContent = 'The extension promised a response by ' +
              RB.formatDateLong(mainReq.extPromised) + ', and that date has not ' +
              'passed yet, so there is no denial to review yet. The denial comes ' +
              'when the promised date passes with no response, under Section 3(f). ' +
              'If that date passes and the body still has not answered, come back, ' +
              'choose "The body never answered at all", tick the extension box, and ' +
              'the builder will write the review of that failure.';
          }
          return;
        }
        if (mainReq.eventDate) {
          mainReq.what = 'silence';
          mainReq.extUsed = true;
          mainReq.extDate = mainReq.extPromised;
          mainReq.extFromExtended = true;
          internal = 'silence';
        }
      }
      var missing = !data.name.replace(/\s/g, '') || !data.contact.replace(/\s/g, '') ||
        !data.body.replace(/\s/g, '') || !mainReq.reqDate ||
        !mainReq.records.replace(/\s/g, '') ||
        (internal !== 'silence' && !mainReq.eventDate);
      var extraMissing = false;
      requests.slice(1).forEach(function (r) {
        if (!r.reqDate || !r.records.replace(/\s/g, '') ||
          (r.what !== 'silence' && !r.eventDate)) extraMissing = true;
      });
      if (missing || extraMissing) {
        currentLetter2 = '';
        $('rb2-output').value = '';
        $('rb2-mirror').textContent = '';
        $('rb2-note').textContent = 'The letter needs your name, a reply contact, the public ' +
          'body, the date you sent your request, a short description of the records, and the ' +
          'date of what happened, for every request you add. The first empty one is ' +
          'highlighted above.';
        $('rb2-warn').style.display = 'none';
        if (!data.name.replace(/\s/g, '')) $('rb2-name').focus();
        else if (!data.contact.replace(/\s/g, '')) $('rb2-contact').focus();
        else if (!data.body.replace(/\s/g, '')) $('rb2-body').focus();
        else if (!mainReq.reqDate) $('rb2-reqdate').focus();
        else if (!mainReq.records.replace(/\s/g, '')) $('rb2-records').focus();
        else $('rb2-eventdate').focus();
        return;
      }
      var res = RB.buildStageTwo(data);
      currentLetter2 = res.letter;
      if (res.warning) {
        $('rb2-warn-text').textContent = res.warning;
        $('rb2-warn').style.display = 'block';
      } else {
        $('rb2-warn').style.display = 'none';
      }
      var awBox = $('rb2-agency-warn');
      if (awBox) {
        if (res.agencyWarnings && res.agencyWarnings.length) {
          $('rb2-agency-text').textContent = res.agencyWarnings.join(' ');
          awBox.style.display = 'block';
        } else {
          awBox.style.display = 'none';
        }
      }
      $('rb2-output').value = res.letter;
      $('rb2-mirror').textContent = res.letter;
      renderMirror2();
      var noteText = 'Your Request for Review is ready. Print it or copy it, sign ' +
        'it (a typed name counts when you file by email), and send it with copies of your ' +
        'request and of everything the body sent back, as listed at the end of the letter. ' +
        'Keep a copy of the complete filing exactly as you send it, exhibits included, ' +
        'and keep proof of the filing date: the sent email in your mailbox if you file ' +
        'by email, or the mailing receipt if you file by mail. If the case ever reaches ' +
        'a court, that copy and that proof are the record the court works from.';
      var anyUnknown = requests.some(function (r) {
        return (r.what === 'denied' &&
          (r.defExplain === 'unknown' || r.defNames === 'unknown' ||
            r.defReview === 'unknown')) ||
          (r.what === 'voluminous' &&
            (r.defReasons36 === 'unknown' || r.defReview36 === 'unknown' ||
              r.defAmend === 'unknown')) ||
          (r.what === 'recurrent' && r.defCount === 'unknown');
      });
      if (anyUnknown) {
        noteText += ' Questions you answered "I do not know" were left out of the letter ' +
          'on purpose: the letter claims only what you confirmed. If you can check the ' +
          'body\'s letter and answer them, build the letter again and it will take those ' +
          'points up.';
      }
      $('rb2-note').textContent = noteText;
      rbBeacon('pac-build');
      var clockLi = $('rb2-next-clock');
      if (res.warning) {
        clockLi.textContent = 'Your 60 days may already be gone. Send it today, and keep ' +
          'your proof of sending.';
      } else if (res.daysSince !== null && res.daysSince > 45) {
        clockLi.textContent = 'You have used ' + res.daysSince + ' of your 60 days. ' +
          'Your deadline is ' + RB.formatDateLong(res.deadline) + '. Do not ' +
          'sit on this.';
      } else {
        clockLi.textContent = 'You are inside your 60 days. Your deadline is ' +
          RB.formatDateLong(res.deadline) + '. Keep a copy of everything ' +
          'you send.';
      }
      $('rb2-next').style.display = 'block';
      $('rb2-checkwrap').style.display = 'block';
    });

    /* ---------- Carry over between the stages ---------- */
    function carryOver() {
      var pairs = [['rb1-name', 'rb2-name'], ['rb1-contact', 'rb2-contact'],
        ['rb1-body', 'rb2-body'], ['rb1-reqtype', 'rb2-reqtype'],
        ['rb1-purpose', 'rb2-purpose']];
      pairs.forEach(function (pr) {
        if (!$(pr[1]).value && $(pr[0]).value) $(pr[1]).value = $(pr[0]).value;
      });
    }

    /* ---------- Denial intake: paste, text file, PDF, or photo ---------- */
    var lastFindings = null;
    var findingSels = {};

    function findingRow(label, options) {
      var wrap = el('div', 'rbfind');
      wrap.appendChild(el('p', null, label));
      var sel = el('select', 'rb-find-sel');
      var blank = el('option', null, 'Check one');
      blank.value = '';
      sel.appendChild(blank);
      options.forEach(function (o) {
        var opt = el('option', null, o[1]);
        opt.value = o[0];
        sel.appendChild(opt);
      });
      wrap.appendChild(sel);
      $('rb2-findings').appendChild(wrap);
      return sel;
    }

    var OUTCOME_WORDS = {
      denied: 'the body denied your request',
      partial: 'the body sent some records and withheld or redacted the rest',
      fee: 'the body charged you a fee',
      commercial: 'the body called your request a commercial purpose request',
      voluminous: 'the body called your request voluminous',
      recurrent: 'the body called you a recurrent requester',
      burdensome: 'the body called your request unduly burdensome',
      extended: 'the body extended its deadline'
    };

    function renderFindings(f) {
      lastFindings = f;
      findingSels = {};
      var box = $('rb2-findings');
      box.textContent = '';
      box.appendChild(el('p', null, 'Here is what the tool found. Check each one. ' +
        'Nothing it found is used until you say it is right.'));
      if (f.outcome) {
        findingSels.outcome = findingRow('What happened: it looks like ' +
          OUTCOME_WORDS[f.outcome] + '.', [['use', 'That is right'],
          ['mine', 'That is wrong, I will pick it myself below']]);
        if (f.designations && f.designations.length > 1) {
          box.appendChild(el('p', null, 'It found more than one label in the ' +
            'letter: ' + f.designations.join(', ') + '. The form takes one as ' +
            'the main answer. If the other label matters, add another request ' +
            'below to cover it.'));
        }
      } else {
        box.appendChild(el('p', null, 'What happened: it could not tell what ' +
          'kind of letter this is. Pick what happened in the form below.'));
      }
      if (f.exemption) {
        findingSels.exemption = findingRow('Exemption: it found ' +
          (f.exemptions.length > 1 ? 'these: ' : 'this one: ') +
          f.exemption + '.', [['use', 'That is right, use it'],
          ['none', 'No, no exemption was cited'],
          ['other', 'It cited a different one (I will use the box below)']]);
        if (f.exemptionRenumbered) {
          var pairs = [];
          (f.exemptionsPrinted || []).forEach(function (p, i) {
            if (p !== f.exemptions[i]) pairs.push(p + ', read as ' + f.exemptions[i]);
          });
          box.appendChild(el('p', null, 'The letter as printed wrote one ' +
            'of these with a numeral: ' + pairs.join('; ') + '. The statute ' +
            'prints that part of the citation as a roman numeral, so the ' +
            'tool uses the statute\'s form for the same exemption.'));
        }
      } else {
        findingSels.exemption = findingRow('Exemption: it did not find one cited.',
          [['none', 'That is right, none was cited'],
          ['other', 'It did cite one (I will use the box below)']]);
      }
      if (f.bodyName) {
        findingSels.body = findingRow('Public body: it found the letter ' +
          'came from ' + f.bodyName + '.',
          [['use', 'That is right, use it'],
          ['no', 'That is wrong, I will fill it in myself below']]);
      }
      findingSels.notice = findingRow('Review notice: ' + (f.reviewNotice ?
        'it found the words Public Access Counselor in the letter.' :
        'it did not find any word about asking the Public Access Counselor to review it.'),
        [['right', 'That is right'], ['flip', 'That is wrong, it is the other way']]);
      findingSels.address = findingRow('The Counselor\'s address: ' + (f.counselorAddress ?
        'it found the Counselor\'s address in the letter.' :
        'it did not find the Counselor\'s address in the letter.'),
        [['right', 'That is right'], ['flip', 'That is wrong, it is the other way']]);
      if (f.letterDateISO) {
        findingSels.date = findingRow('Date: it found ' + f.letterDateText +
          '. That looks like the date of the letter.',
          [['use', 'Use this date'], ['no', 'That is not the letter date']]);
      } else {
        box.appendChild(el('p', null, 'Date: it did not find a date in the letter. ' +
          'Put the date of the letter in the date box below.'));
      }
      if (f.requestDateISO) {
        findingSels.reqdate = findingRow('Request date: it found the date ' +
          'of your request in the letter, ' + f.requestDateText + '.',
          [['use', 'Use this date'],
          ['no', 'That is not the date of my request']]);
      }
      if (f.requestDateRange) {
        box.appendChild(el('p', null, 'Request dates: this letter answers more ' +
          'than one request, dated ' + f.requestDateRange.firstText + ' through ' +
          f.requestDateRange.lastText + ' (' + f.requestDateRange.count +
          ' different dates in all). No one of them is the request date, so the ' +
          'tool has not put a date in the form. Put the date of the request this ' +
          'filing is about in the request date box below yourself, and add any ' +
          'further requests under it.'));
      }
      if (f.promisedDateISO) {
        findingSels.promised = findingRow('Promised date: it found a date ' +
          'the letter promises an answer by, ' + f.promisedDateText + '.',
          [['use', 'Use this date'],
          ['no', 'That is not a date the letter promised']]);
      }
      if (f.feeAmt) {
        findingSels.fee = findingRow('Fee: it found a charge of $' + f.feeAmt +
          ' in the letter.',
          [['use', 'That is right, use it'],
          ['no', 'That is not a charge the body made']]);
      }
      var factsLine = f.facts === 'cite' ?
        'Facts: it looks like the letter only cites the section, with no facts behind it.' :
        (f.facts === 'facts' ?
          'Facts: it looks like the letter states facts behind the exemption.' :
          'Facts: the tool cannot tell whether the letter states facts behind the exemption.');
      findingSels.facts = findingRow(factsLine,
        [['right', 'That is right'], ['cite', 'It only cites the section'],
        ['facts', 'It states facts']]);
      if (f.outcome === 'voluminous' ||
        (f.designations && f.designations.indexOf('voluminous') >= 0)) {
        findingSels.reasons36 = findingRow('Reasons for the label: ' +
          (f.reasons36 ?
            'it found the letter talking about categories or page counts.' :
            'it did not find the letter stating any reasons for the label.'),
          [['right', 'That is right'], ['flip', 'That is wrong, it is the other way']]);
        findingSels.amend = findingRow('Amendment notice: ' +
          (f.amendNotice ?
            'it found words in the letter about amending the request.' :
            'it did not find the letter telling you that you could amend the request.'),
          [['right', 'That is right'], ['flip', 'That is wrong, it is the other way']]);
      }
      Object.keys(findingSels).forEach(function (k) {
        findingSels[k].addEventListener('change', refreshSettled);
      });
      refreshSettled();
    }

    function confirmedValue(key, foundVal) {
      var sel = findingSels[key];
      if (!sel || !sel.value) return null;
      if (sel.value === 'right') return foundVal;
      if (sel.value === 'flip') return !foundVal;
      return null;
    }

    function intakeData() {
      var ov = { exemption: null, defExplain: null, defNames: null, defReview: null,
        defReasons36: null, defReview36: null, defAmend: null, outcome: null,
        body: null };
      if (!lastFindings) return ov;
      var bd = findingSels.body;
      if (bd && bd.value === 'use' && lastFindings.bodyName) {
        ov.body = lastFindings.bodyName;
      }
      var oc = findingSels.outcome;
      if (oc && oc.value === 'use' && lastFindings.outcome) {
        var o = lastFindings.outcome;
        if (o === 'commercial' || o === 'voluminous' || o === 'recurrent' ||
          o === 'burdensome') {
          ov.outcome = { sel: 'label', kind: o };
        } else {
          ov.outcome = { sel: o, kind: null };
        }
      }
      var ex = findingSels.exemption;
      if (ex && ex.value === 'use') ov.exemption = lastFindings.exemption;
      if (ex && ex.value === 'none') ov.exemption = '';
      var factsSel = findingSels.facts;
      if (factsSel && factsSel.value) {
        if (factsSel.value === 'right') {
          ov.defExplain = lastFindings.facts === 'unknown' ? 'unknown' : lastFindings.facts;
        } else {
          ov.defExplain = factsSel.value;
        }
      }
      var notice = confirmedValue('notice', lastFindings.reviewNotice);
      var addr = confirmedValue('address', lastFindings.counselorAddress);
      if (notice === false || addr === false) {
        ov.defReview = 'no';
        ov.defReview36 = 'no';
      } else if (notice === true && addr === true) {
        ov.defReview = 'yes';
        ov.defReview36 = 'yes';
      }
      var rs = confirmedValue('reasons36', lastFindings.reasons36);
      if (rs === true) ov.defReasons36 = 'yes';
      else if (rs === false) ov.defReasons36 = 'no';
      var am = confirmedValue('amend', lastFindings.amendNotice);
      if (am === true) ov.defAmend = 'yes';
      else if (am === false) ov.defAmend = 'no';
      return ov;
    }

    function refreshSettled() {
      if (!lastFindings) return;
      var ex = findingSels.exemption;
      if (ex && ex.value) $('rb2-q-exempt').style.display = 'none';
      var factsSel = findingSels.facts;
      if (factsSel && factsSel.value) $('rb2-q-explain').style.display = 'none';
      var notice = confirmedValue('notice', lastFindings.reviewNotice);
      var addr = confirmedValue('address', lastFindings.counselorAddress);
      if (notice !== null && addr !== null) $('rb2-q-review').style.display = 'none';
      var dateSel = findingSels.date;
      if (dateSel && dateSel.value === 'use') {
        $('rb2-eventdate').value = lastFindings.letterDateISO;
        $('rb2-eventdate-wrap').style.display = 'none';
      }
      /* A found value reaches the form only when its own finding is
         confirmed. Until then it is a suggestion on screen and the
         form keeps whatever the reader put there. */
      var rqSel = findingSels.reqdate;
      if (rqSel && rqSel.value === 'use') {
        $('rb2-reqdate').value = lastFindings.requestDateISO;
      }
      var prSel = findingSels.promised;
      if (prSel && prSel.value === 'use') {
        $('rb2-extpromised').value = lastFindings.promisedDateISO;
      }
      var feeSel2 = findingSels.fee;
      if (feeSel2 && feeSel2.value === 'use') {
        $('rb2-fee-amt').value = lastFindings.feeAmt;
      }
      var bodySel = findingSels.body;
      if (bodySel && bodySel.value === 'use') {
        $('rb2-body').value = lastFindings.bodyName;
      }
      /* The confirmed exemption goes into the form's exemption box,
         the same way the confirmed dates, fee, and body name do.
         The packet panel reads the builder's recorded exemptions
         out of that box; leaving the box empty while the letter
         build applied the finding from the side made the packet
         review report that the intake had recorded no exemptions. */
      var exField = $('rb2-exempt');
      if (exField && ex && lastFindings.exemption) {
        if (ex.value === 'use') exField.value = lastFindings.exemption;
        else if (ex.value === 'none') exField.value = '';
      }
      /* The outcome finding drives the What happened and Which label
         selects, and only once the reader confirms it, the same rule
         every other found value follows. A "that is mine to say"
         answer leaves both selects where the reader put them. */
      var ocApply = findingSels.outcome;
      if (ocApply && ocApply.value === 'use' && lastFindings.outcome) {
        if (lastFindings.outcome === 'commercial' ||
          lastFindings.outcome === 'voluminous' ||
          lastFindings.outcome === 'recurrent' ||
          lastFindings.outcome === 'burdensome') {
          whatSel.value = 'label';
          labelKind.value = lastFindings.outcome;
        } else {
          whatSel.value = lastFindings.outcome;
        }
        syncStageTwoBlocks();
      }
      var rs = confirmedValue('reasons36', lastFindings.reasons36);
      var am = confirmedValue('amend', lastFindings.amendNotice);
      if (rs !== null && am !== null && notice !== null && addr !== null) {
        var w36 = $('rb2-def36-wrap');
        if (w36) w36.style.display = 'none';
      }
      var ocSel = findingSels.outcome;
      var settled = ex && ex.value && factsSel && factsSel.value &&
        notice !== null && addr !== null && (!dateSel || dateSel.value === 'use') &&
        (!ocSel || ocSel.value);
      $('rb2-settled-note').textContent = settled ?
        'The letter gave the tool everything it settles. Fill in anything above that ' +
        'is still empty, then press Build the Request for Review.' : '';
    }

    $('rb2-read').addEventListener('click', function () {
      var text = $('rb2-paste').value || '';
      if (!text.replace(/\s/g, '')) {
        $('rb2-read-note').textContent = 'Paste the letter the body sent you in ' +
          'the box first, or pick the file.';
        $('rb2-paste').focus();
        return;
      }
      carryOver();
      var f = RB.analyzeAgencyText(text);
      /* The What happened and Which label selects are NOT set from
         the finding here: like every text field, they wait until the
         reader confirms the outcome finding below, and
         refreshSettled applies the confirmed outcome then. */
      renderFindings(f);
      rbBeacon('denial-read');
      $('rb2-read-note').textContent = 'Check each finding below. Change anything ' +
        'that is wrong.';
    });

    var pdfJsLoading = null;
    function loadScript(src) {
      return new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = reject;
        document.body.appendChild(s);
      });
    }
    function loadPdfJs() {
      if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
      if (!pdfJsLoading) {
        pdfJsLoading = loadScript('assets/vendor/pdf.min.js').then(function () {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/vendor/pdf.worker.min.js';
          return window.pdfjsLib;
        });
      }
      return pdfJsLoading;
    }
    var tessLoading = null;
    function loadTesseract() {
      if (window.Tesseract) return Promise.resolve(window.Tesseract);
      if (!tessLoading) tessLoading = loadScript('assets/vendor/tesseract.min.js');
      return tessLoading.then(function () { return window.Tesseract; });
    }
    function runOcr(source) {
      return loadTesseract().then(function (T) {
        return T.createWorker('eng', 1, {
          workerPath: 'assets/vendor/worker.min.js',
          corePath: 'assets/vendor/',
          langPath: 'assets/vendor/',
          cacheMethod: 'none',
          logger: function () {}
        }).then(function (worker) {
          return worker.recognize(source).then(function (res) {
            return worker.terminate().then(function () { return res.data.text; });
          });
        });
      });
    }
    function extractImage(file) {
      return runOcr(file);
    }

    /* A PDF page's own text layer counts as read only when it
       carries real words. A scanned page carries no layer at all, or
       a partial layer of garble; either way the page is read with
       the reading tools instead, the same standard the packet
       reader uses, so a letter whose first page is a scan is read
       whole: letterhead, date, and all. */
    function pageTextUsable(text) {
      var s = String(text || '');
      if (s.replace(/\s+/g, '').length < 50) return false;
      var tokens = s.split(/\s+/).filter(function (w) { return w.length > 1; });
      if (!tokens.length) return false;
      var wordy = tokens.filter(function (w) { return /[A-Za-z]{2,}/.test(w); }).length;
      return (wordy / tokens.length) >= 0.35;
    }
    function ocrPdfPage(page) {
      var viewport = page.getViewport({ scale: 2 });
      var canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      var ctx = canvas.getContext ? canvas.getContext('2d') : null;
      if (!ctx) return Promise.reject(new Error('canvas unavailable'));
      return page.render({ canvasContext: ctx, viewport: viewport }).promise
        .then(function () { return runOcr(canvas); });
    }
    function readPdfDocument(doc, ocrPage) {
      var chain = Promise.resolve('');
      var addPage = function (p) {
        return function (acc) {
          return doc.getPage(p).then(function (page) {
            return page.getTextContent().then(function (tc) {
              var text = tc.items.map(function (i) { return i.str; }).join('\n');
              if (pageTextUsable(text) || !ocrPage) return acc + text + '\n';
              return ocrPage(page).then(function (ocrText) {
                return acc + (ocrText && ocrText.replace(/\s/g, '') ? ocrText : text) + '\n';
              }, function () { return acc + text + '\n'; });
            });
          });
        };
      };
      for (var p = 1; p <= doc.numPages; p++) chain = chain.then(addPage(p));
      return chain;
    }
    function extractPdf(file) {
      return loadPdfJs().then(function (lib) {
        return file.arrayBuffer().then(function (buf) {
          return lib.getDocument({ data: new Uint8Array(buf) }).promise;
        }).then(function (doc) {
          return readPdfDocument(doc, ocrPdfPage);
        });
      });
    }
    if (typeof window !== 'undefined') {
      window.AtlasGateIntakeReader = {
        pageTextUsable: pageTextUsable,
        readPdfDocument: readPdfDocument
      };
    }

    $('rb2-docfile').addEventListener('change', function () {
      var file = this.files && this.files[0];
      if (!file) return;
      var note = $('rb2-read-note');
      var name = (file.name || '').toLowerCase();
      var done = function (text) {
        if (!text || !text.replace(/\s/g, '')) {
          note.textContent = 'The tool could not read any words from that file. ' +
            'Try pasting the letter instead.';
          return;
        }
        $('rb2-paste').value = text;
        note.textContent = 'The words it read are in the box. Read them over and fix ' +
          'anything that is wrong, then press Read my letter.';
      };
      var fail = function () {
        note.textContent = 'The tool could not read that file. Try pasting the ' +
          'letter instead.';
      };
      if (/\.txt$/.test(name) || file.type === 'text/plain') {
        var reader = new FileReader();
        reader.onload = function () { done(String(reader.result || '')); };
        reader.onerror = fail;
        reader.readAsText(file);
      } else if (/\.pdf$/.test(name) || file.type === 'application/pdf') {
        note.textContent = 'Reading your PDF on this device...';
        extractPdf(file).then(done, fail);
      } else {
        note.textContent = 'Reading your photo on this device. This can take a ' +
          'little while...';
        extractImage(file).then(done, fail);
      }
    });

    /* ---------- Sign on screen (optional, both stages) ---------- */
    var sigState1 = { drawn: false };
    var sigState2 = { drawn: false };

    function sigTextFor(letter, state, closing) {
      var typed = state.typedEl && state.typedEl.value ?
        state.typedEl.value.replace(/\s+/g, ' ').trim() : '';
      var insert = '';
      if (typed) insert = typed;
      else if (state.drawn) {
        insert = '(Signed on screen. My drawn signature appears on the printed copy.)';
      }
      if (!insert) return letter;
      var at = letter.indexOf(closing + '\n');
      if (at < 0) return letter;
      var cut = at + closing.length + 1;
      return letter.slice(0, cut) + insert + '\n' + letter.slice(cut);
    }

    function renderMirror(mirror, letter, state, closing) {
      if (!mirror) return;
      mirror.textContent = '';
      if (!letter) return;
      var at = letter.indexOf(closing + '\n');
      if (at < 0 || (!state.drawn && !(state.typedEl && state.typedEl.value))) {
        mirror.textContent = letter;
        return;
      }
      var cut = at + closing.length + 1;
      mirror.appendChild(document.createTextNode(letter.slice(0, cut)));
      if (state.drawn && state.pad && state.pad.toDataURL) {
        var img = document.createElement('img');
        img.className = 'rbsigimg';
        img.src = state.pad.toDataURL('image/png');
        img.alt = 'Signature';
        mirror.appendChild(img);
        mirror.appendChild(document.createTextNode('\n'));
      } else if (state.typedEl && state.typedEl.value) {
        var span = document.createElement('span');
        span.className = 'rbsigtyped';
        span.textContent = state.typedEl.value;
        mirror.appendChild(span);
        mirror.appendChild(document.createTextNode('\n'));
      }
      mirror.appendChild(document.createTextNode(letter.slice(cut)));
    }
    function renderMirror1() {
      renderMirror($('rb1-mirror'), currentLetters1.join('\n'), sigState1, 'Sincerely,');
    }
    function renderMirror2() {
      renderMirror($('rb2-mirror'), currentLetter2, sigState2, 'Respectfully submitted,');
    }

    function wireSig(prefix, state, renderFn) {
      var pad = $(prefix + '-sig-pad');
      state.pad = pad;
      state.typedEl = $(prefix + '-sig-type');
      if (!pad) return;
      var drawing = false;
      var ctx = pad.getContext ? pad.getContext('2d') : null;
      function pos(evt) {
        var r = pad.getBoundingClientRect ? pad.getBoundingClientRect() : { left: 0, top: 0 };
        var x = (evt.clientX || 0) - r.left;
        var y = (evt.clientY || 0) - r.top;
        return [x, y];
      }
      pad.addEventListener('pointerdown', function (evt) {
        drawing = true;
        var p = pos(evt);
        if (ctx) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); }
      });
      pad.addEventListener('pointermove', function (evt) {
        if (!drawing) return;
        state.drawn = true;
        var p = pos(evt);
        if (ctx) { ctx.lineTo(p[0], p[1]); ctx.stroke(); }
        renderFn();
      });
      pad.addEventListener('pointerup', function () { drawing = false; });
      state.typedEl.addEventListener('input', renderFn);
      $(prefix + '-sig-clear').addEventListener('click', function () {
        state.drawn = false;
        if (ctx && pad.width) ctx.clearRect(0, 0, pad.width, pad.height);
        state.typedEl.value = '';
        renderFn();
      });
    }
    wireSig('rb1', sigState1, renderMirror1);
    wireSig('rb2', sigState2, renderMirror2);

    /* ---------- Filing checklist print ---------- */
    $('rb2-check-print').addEventListener('click', function () {
      var wrap = $('rb2-checkwrap');
      wrap.className += ' rb-print-area';
      if (typeof window !== 'undefined' && window.print) window.print();
      setTimeout(function () {
        wrap.className = wrap.className.replace(' rb-print-area', '');
      }, 500);
    });
  });
})();

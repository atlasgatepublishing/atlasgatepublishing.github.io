/* Atlas Gate Publishing request builder.
   Builds a citizen FOIA request letter (stage one) and a Public Access
   Counselor Request for Review (stage two) entirely in the reader's browser.
   Nothing the reader types is sent anywhere or stored. This script makes no
   network calls, sets no beacons, posts no forms, and writes nothing to any
   browser storage. */
var AtlasGateRequestBuilder = (function () {
  'use strict';

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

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

  function addBusinessDays(iso, n) {
    var d = parseDate(iso);
    var left = n;
    while (left > 0) {
      d.setUTCDate(d.getUTCDate() + 1);
      var dow = d.getUTCDay();
      if (dow !== 0 && dow !== 6) left -= 1;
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
    'request when it includes more than five categories of records in one submission, or combined ' +
    'with other requests to the same body inside 20 business days, or when it requires more than ' +
    '500 pages of records. Splitting the same categories across several letters inside the same ' +
    '20 business days does not avoid the count. The Act combines them. So this tool will not simply ' +
    'print a stack of letters and pretend that solves anything.';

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
    lines.push('');
    lines.push('Re: Freedom of Information Act Request');
    lines.push('');
    lines.push('Dear FOIA Officer:');
    lines.push('');
    lines.push('Under the Illinois Freedom of Information Act, 5 ILCS 140, I request copies of ' +
      'the following records. As used in this request, "records" includes paper records and ' +
      'electronic records, including emails, text messages, database exports, and logs, wherever ' +
      'they are kept. If a record is kept under a different title, please treat each item as a ' +
      'request for the record containing that information, whatever its title.');
    if (batchTotal > 1) {
      lines.push('');
      lines.push('This letter is number ' + batchNo + ' of ' + batchTotal +
        ' letters in this request, and it covers the categories listed in it.');
    }
    var n = 0;
    batchCats.forEach(function (cat) {
      lines.push('');
      lines.push(cat.name + ':');
      cat.items.forEach(function (it) {
        n += 1;
        var item = n + '. ' + sentence(it.desc);
        if (it.start && it.end) {
          item += ' Covering ' + formatDateLong(it.start) + ' through ' +
            formatDateLong(it.end) + ', inclusive.';
        } else if (it.start) {
          item += ' Covering the period beginning ' + formatDateLong(it.start) + '.';
        }
        if (clean(it.cust)) item += ' These records are held by ' + clean(it.cust) + '.';
        lines.push(item);
      });
    });
    lines.push('');
    var waiver = 'I request a waiver of fees under Sections 6(a) and 6(c) of the Act, ' +
      '5 ILCS 140/6(a), 140/6(c), because disclosure of these records is in the public interest.';
    if (clean(data.interest)) waiver += ' ' + sentence(data.interest);
    if (clean(data.audience)) {
      waiver += ' I intend to share what I learn with ' + clean(data.audience) + '.';
    }
    waiver += ' This request is not made for a commercial purpose, and I will receive no ' +
      'personal or commercial benefit from the records. If the waiver is denied in whole or in ' +
      'part, please state the reasons in writing, itemize any fee claimed by category under ' +
      'Section 6, and do not incur charges above $' + (clean(data.cap) || '25') +
      ' without contacting me first at ' + data.contact + '.';
    lines.push(waiver);
    lines.push('');
    var isEmail = /@/.test(data.contact);
    lines.push('Please produce the records in electronic form, in the format in which they are ' +
      'kept where they exist electronically, and send them to ' +
      (isEmail ? data.contact : 'the address above') +
      '. If production in that format is not feasible, please produce the records in the format ' +
      'in which they are maintained and tell me which format applies. Section 6(a) of the Act ' +
      'provides for production in the format specified by the requester if feasible.');
    lines.push('');
    lines.push('If any record or part of a record is withheld, please identify the portion ' +
      'withheld, cite the specific exemption relied on, state the detailed factual basis for ' +
      'applying it, and give the names and titles of the persons responsible for the decision, ' +
      'as Section 9(a) of the Act, 5 ILCS 140/9(a), requires. Please produce the remainder of ' +
      'each record with redactions only where an exemption applies, as Sections 7(1) and 7(2) ' +
      'provide. If no records are found for any item, please describe the search conducted for ' +
      'that item, including the custodians and systems searched and the search terms used.');
    lines.push('');
    lines.push('The Act requires a response within five business days after receipt of this ' +
      'request. 5 ILCS 140/3(d). If more time is needed, Section 3(e) requires written notice ' +
      'within that period stating the reason for the extension and the date by which a response ' +
      'will be given.');
    lines.push('');
    lines.push('Thank you for your attention to this request.');
    lines.push('');
    lines.push('Sincerely,');
    lines.push(data.name);
    lines.push(data.contact);
    return lines.join('\n');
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

  function warn60(operativeISO, deadlineISO) {
    return 'Warning: the 60 day window may have closed. A Request for Review must be filed ' +
      'within 60 calendar days after the denial, or after the day the response time ran out. ' +
      'Counting from ' + formatDateLong(operativeISO) + ', the last day was ' +
      formatDateLong(deadlineISO) + '. The Public Access Counselor can refuse a filing that ' +
      'arrives late, and nothing pauses the clock, not negotiation with the agency and not ' +
      'further letters to it. The letter below is still built, in case the dates in the ' +
      'agency file differ from the dates entered here, but do not count on it being accepted. ' +
      'If the records are still being withheld, one reliable way to open a fresh clock is to ' +
      'send a new request and, if it is denied or ignored, file for review within 60 days of ' +
      'that denial.';
  }

  function operativeDate(data) {
    if (data.what === 'silence') {
      if (data.extUsed && data.extDate) return data.extDate;
      return addBusinessDays(data.reqDate, 5);
    }
    return data.eventDate;
  }

  function stageTwoLetter(data, citations) {
    var L = [];
    L.push(formatDateLong(data.today));
    L.push('');
    L.push('Public Access Counselor');
    L.push('Office of the Illinois Attorney General');
    L.push('500 S. 2nd Street');
    L.push('Springfield, Illinois 62701');
    L.push('');
    var whatLine = {
      denied: 'denial dated ' + formatDateLong(data.eventDate),
      fee: 'fee notice dated ' + formatDateLong(data.eventDate),
      commercial: 'commercial purpose determination dated ' + formatDateLong(data.eventDate),
      voluminous: 'voluminous request determination dated ' + formatDateLong(data.eventDate),
      burdensome: 'unduly burdensome denial dated ' + formatDateLong(data.eventDate),
      silence: 'failure to respond',
      partial: 'partial production dated ' + formatDateLong(data.eventDate)
    }[data.what];
    L.push('Re: Request for Review, ' + data.name + ' v. ' + data.body +
      '; request dated ' + formatDateLong(data.reqDate) + '; ' + whatLine);
    L.push('');
    L.push('Dear Public Access Counselor:');
    L.push('');
    var door = {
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
      silence: 'I request review of the body\'s failure to respond to my request, which is a ' +
        'denial I ask you to review under Section 9.5(a) of the Illinois Freedom of ' +
        'Information Act, 5 ILCS 140/9.5(a).',
      partial: 'I request review of a partial denial of a request for records, under ' +
        'Section 9.5(a) of the Illinois Freedom of Information Act, 5 ILCS 140/9.5(a).'
    }[data.what];
    L.push(door + ' I ask the Counselor to issue a binding opinion under Section 9.5(f).');
    L.push('');
    L.push('The requester');
    L.push('');
    var req = 'I am a member of the public. I asked ' + data.body + ' for ' +
      clean(data.records) + '.';
    if (data.what === 'commercial') {
      req += ' I sought the records to ' + clean(data.useFor) +
        '. I do not seek them for sale, resale, or solicitation or advertisement for sales or ' +
        'services, and I will receive no commercial benefit from them.';
    }
    L.push(req);
    L.push('');
    L.push('The request and the body\'s response');
    L.push('');
    L.push('1. On ' + formatDateLong(data.reqDate) + ' I sent ' + data.body +
      ' a request under the Act for ' + clean(data.records) +
      '. A copy of my request is Exhibit 1.');
    var step2 = '';
    if (data.what === 'denied') {
      step2 = 'On ' + formatDateLong(data.eventDate) + ' the body denied the request' +
        (clean(data.exemption) ? ', citing ' + clean(data.exemption) : '') +
        '. A copy of the denial is Exhibit 2.';
    } else if (data.what === 'fee') {
      step2 = 'On ' + formatDateLong(data.eventDate) + ' the body sent a fee notice in the ' +
        'amount of $' + clean(data.feeAmt) + '. A copy of the fee notice is Exhibit 2.';
    } else if (data.what === 'commercial') {
      step2 = 'On ' + formatDateLong(data.eventDate) + ' the body notified me that my request ' +
        'was designated a request for a commercial purpose. A copy of the notice is Exhibit 2.';
    } else if (data.what === 'voluminous') {
      step2 = 'On ' + formatDateLong(data.eventDate) + ' the body notified me that my request ' +
        'was designated a voluminous request. A copy of the notice is Exhibit 2.';
    } else if (data.what === 'burdensome') {
      step2 = 'On ' + formatDateLong(data.eventDate) + ' the body denied my request as unduly ' +
        'burdensome under Section 3(g). A copy of the denial is Exhibit 2.';
    } else if (data.what === 'partial') {
      step2 = 'On ' + formatDateLong(data.eventDate) + ' the body produced some of the records. ' +
        'It withheld the rest and issued no written denial for the records withheld.';
    } else if (data.what === 'silence') {
      if (data.extUsed && data.extDate) {
        step2 = 'The body sent an extension notice promising a response by ' +
          formatDateLong(data.extDate) + '. That date has passed. The body has produced no ' +
          'records, sent no further notice, and issued no denial.';
      } else {
        step2 = 'The response time under Section 3(d) expired on ' +
          formatDateLong(addBusinessDays(data.reqDate, 5)) +
          '. The body produced no records, sent no extension notice under Section 3(e), and ' +
          'issued no denial.';
      }
    }
    L.push('2. ' + step2);
    L.push('');
    L.push('Issue 1');
    L.push('');
    L.push(issueText(data));
    L.push('');
    L.push('Relief requested');
    L.push('');
    L.push('I ask the Counselor to find that the body violated the Act, to direct the body to ' +
      'produce the records subject only to lawful exemptions and lawful copying fees, and to ' +
      'issue a binding opinion under Section 9.5(f).');
    L.push('');
    L.push('Respectfully submitted,');
    L.push('');
    L.push(data.name);
    L.push(data.contact);
    L.push('');
    if (data.what === 'silence') {
      L.push('Enclosures: Exhibit 1, copy of my request dated ' +
        formatDateLong(data.reqDate) +
        '. No second exhibit exists. The body sent no response of any kind, and this letter ' +
        'states that fact in place of a response that never came.');
    } else {
      L.push('Enclosures: Exhibit 1, copy of my request dated ' +
        formatDateLong(data.reqDate) + '. Exhibit 2, copy of the body\'s response dated ' +
        formatDateLong(data.eventDate) + '.');
    }
    return L.join('\n');
  }

  function issueText(data) {
    if (data.what === 'denied') {
      if (data.deniedSub === 'purpose') {
        return 'The denial rested on my purpose, or gave no exemption at all. In Binding ' +
          'Opinion 17-014 (2017), the Counselor held that a public body may require a ' +
          'requester to specify a purpose only to determine commercial purpose or whether to ' +
          'grant a fee waiver, under Section 3(c), and that the Act contains no provision ' +
          'allowing a body to deny a request because of its view of the requester\'s purpose. ' +
          'A denial on that basis, citing no exemption under Section 7, violates Section 3(a). ' +
          'I ask the Counselor to apply Opinion 17-014.';
      }
      var t = 'Section 1.2 of the Act, 5 ILCS 140/1.2, presumes that public records are open ' +
        'to inspection and copying, and places the burden on the public body to prove by clear ' +
        'and convincing evidence that a record is exempt. Section 9(a) requires a denial to ' +
        'give the specific reasons for the denial, including a detailed factual basis and a ' +
        'citation to the exemption relied on, and Section 7(2) requires the body to produce ' +
        'the nonexempt portions of a record with only the exempt material deleted.';
      if (clean(data.exemption)) {
        t += ' The denial cited ' + clean(data.exemption) +
          ', but a citation alone is not the detailed factual basis Section 9(a) requires.';
      }
      t += ' I ask the Counselor to review whether the body has carried its burden as to each ' +
        'withheld record, and to direct production of every portion the body cannot prove exempt.';
      return t;
    }
    if (data.what === 'partial') {
      return 'In Binding Opinion 13-013 (2013), the Counselor held that a body must furnish the ' +
        'nonexempt records and issue a written denial for the records it does not provide. The ' +
        'body here produced part of what I asked for and withheld the rest in silence, with no ' +
        'written denial and no exemption cited for the records withheld. I ask the Counselor ' +
        'to apply Opinion 13-013 and to direct the body to produce the remaining records or ' +
        'issue a lawful written denial for each one.';
    }
    if (data.what === 'fee') {
      if (data.feeSub === 'hourly') {
        return 'In Binding Opinion 23-008 (2023), the Counselor held that the fees in ' +
          'Section 6(f), up to $10 per hour for search, retrieval, and review with the first ' +
          'eight hours free, apply only to requests for a commercial purpose, and that ' +
          'Section 6(b) otherwise bars charging a requester for the costs of searching for and ' +
          'reviewing records. My request is not for a commercial purpose. The fee notice of $' +
          clean(data.feeAmt) + ' includes hourly charges for search or review time. Those ' +
          'charges are not authorized for a request like mine. I ask the Counselor to apply ' +
          'Opinion 23-008 and to limit any fee to lawful copying charges under Section 6.';
      }
      if (data.feeSub === 'flat') {
        return 'In Binding Opinion 25-013 (2025), the Counselor held that a flat charge to ' +
          'deliver a record by email was an improper fee, because under Section 6(a) the fee ' +
          'for records furnished in an electronic format may not exceed the cost of the storage ' +
          'medium, unless another statute expressly applies paper copy fees to electronic ' +
          'copies. The body charged $' + clean(data.feeAmt) +
          ' as a flat fee for records I asked to receive electronically. I ask the Counselor ' +
          'to apply Opinion 25-013.';
      }
      if (data.feeSub === 'redaction') {
        return 'In Binding Opinion 25-014 (2025), the Counselor held that a charge calculated ' +
          'from the time spent redacting records was improper, and that under Section 6(a) the ' +
          'ceiling for records furnished in an electronic format is the actual cost of ' +
          'purchasing a recording medium. The body charged $' + clean(data.feeAmt) +
          ' calculated from redaction time. I ask the Counselor to apply Opinion 25-014.';
      }
      if (data.feeSub === 'contractor') {
        return 'In Binding Opinion 13-018 (2013), the Counselor held that a public body may not ' +
          'charge a requester for a third party contractor to locate and retrieve records in a ' +
          'request that is not for a commercial purpose. The fee notice of $' +
          clean(data.feeAmt) + ' passes a contractor\'s charge through to me. I ask the ' +
          'Counselor to apply Opinion 13-018.';
      }
      return 'Section 6(b) sets the lawful copying charges: the first 50 black and white letter ' +
        'or legal sized copies are free, and further copies may not exceed 15 cents per page. ' +
        'Section 6(b) also bars charges for search, review, and personnel costs outside the ' +
        'commercial purpose fee provision of Section 6(f). In Binding Opinion 23-008 (2023), ' +
        'the Counselor confirmed that Section 6(f) hourly fees apply only to requests for a ' +
        'commercial purpose. The fee notice charges $' + clean(data.feeAmt) +
        '. I ask the Counselor to measure it against Section 6 and to limit any fee to what ' +
        'the Act allows.';
    }
    if (data.what === 'commercial') {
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
    if (data.what === 'voluminous') {
      var v = 'No binding opinion construes Section 3.6, and I cite none. This issue runs on ' +
        'the statute. Section 2(h) defines a voluminous request by categories: a request that ' +
        'includes more than five categories of records, in one submission or combined with ' +
        'earlier requests inside 20 business days, or that requires more than 500 pages of ' +
        'records. Section 3.6 required the body to notify me in writing of the determination, ' +
        'of my right to narrow the request, and of my right to seek this review under ' +
        'Section 9.5(b-5), and it gave me the right to amend the request instead. ';
      if (clean(data.cats)) {
        v += 'My request covered ' + clean(data.cats) + ' categories of records. ';
      }
      v += 'I also note the Counselor\'s decided method in the neighboring unduly burdensome ' +
        'cases. In Binding Opinion 21-001 (2021), a body that denied a request as unduly ' +
        'burdensome without first conferring with the requester about narrowing acted ' +
        'improperly. Opinion 21-001 is not a voluminous case and I do not present it as one. ' +
        'I cite it only for the principle that a label is a conclusion the body must support ' +
        'with facts, not a substitute for working through the request. I am not arguing the ' +
        'label with the body. I ask the Counselor to review the determination under ' +
        'Section 9.5(b-5) on the text of Sections 2(h) and 3.6.';
      return v;
    }
    if (data.what === 'burdensome') {
      var b = 'In Binding Opinion 21-001 (2021), the Counselor held that a body may not deny a ' +
        'request as unduly burdensome under Section 3(g) without first conferring with the ' +
        'requester in an effort to narrow the request. In Binding Opinion 23-007 (2023), an ' +
        'unduly burdensome denial of a categorical request was held improper. ';
      if (data.confer === 'no') {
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

  function citationsFor(data) {
    switch (data.what) {
      case 'denied':
        return data.deniedSub === 'purpose' ? ['17-014'] : [];
      case 'partial': return ['13-013'];
      case 'fee':
        if (data.feeSub === 'hourly') return ['23-008'];
        if (data.feeSub === 'flat') return ['25-013'];
        if (data.feeSub === 'redaction') return ['25-014'];
        if (data.feeSub === 'contractor') return ['13-018'];
        return ['23-008'];
      case 'commercial': return ['23-008'];
      case 'voluminous': return [];
      case 'burdensome': return ['21-001', '23-007'];
      case 'silence': return ['12-002', '16-004', '14-007', '15-011', '17-014'];
      default: return [];
    }
  }

  function buildStageTwo(data) {
    data.today = data.today || todayISO();
    var op = operativeDate(data);
    var deadline = addDays(op, 60);
    var late = daysBetween(op, data.today);
    var warning = (late !== null && late > 60) ? warn60(op, deadline) : null;
    var citations = citationsFor(data);
    return {
      letter: stageTwoLetter(data, citations),
      warning: warning,
      operativeDate: op,
      deadline: deadline,
      daysSince: late,
      citations: citations
    };
  }

  var api = {
    buildStageOne: buildStageOne,
    buildStageTwo: buildStageTwo,
    groupItems: groupItems,
    planBatches: planBatches,
    suggestCategory: suggestCategory,
    twoHWarning: twoHWarning,
    heldNote: heldNote,
    warn60: warn60,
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

/* Browser wiring for the request builder section of the-law.html.
   Reads field values, calls the pure builders above, writes the finished
   letter into a read only text area. It sends nothing anywhere. */
(function () {
  if (typeof document === 'undefined' || !document.getElementById) return;
  var RB = (typeof AtlasGateRequestBuilder !== 'undefined') ? AtlasGateRequestBuilder : null;
  if (!RB) return;

  function $(id) { return document.getElementById(id); }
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
      var row = { wrap: wrap, desc: desc, start: start, end: end, cust: cust, cat: cat };
      rm.addEventListener('click', function () {
        var i = rows.indexOf(row);
        if (i >= 0) rows.splice(i, 1);
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        renumber();
        refreshGroups();
      });
      desc.addEventListener('blur', function () {
        if (!cat.value) cat.value = RB.suggestCategory(desc.value);
        refreshGroups();
      });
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
          end: r.end.value || '', cust: r.cust.value || '', cat: r.cat.value || ''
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
        interest: $('rb1-interest').value || '',
        audience: $('rb1-audience').value || '',
        cap: $('rb1-cap').value || '',
        items: items
      };
    }

    function showStageOne(text, note) {
      $('rb1-output').value = text;
      $('rb1-mirror').textContent = text;
      $('rb1-note').textContent = note || '';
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
          'and at least one record item.');
        return;
      }
      var plan = RB.buildStageOne(data, { release: 'all' });
      if (plan.totalCategories <= 5) {
        $('rb1-warn').style.display = 'none';
        currentLetters1 = plan.letters;
        showStageOne(plan.letters.join('\n'), 'Your letter is ready. Copy it or print it, and ' +
          'send it to the body\'s FOIA officer yourself. Keep a copy of what you send and the ' +
          'date you sent it.');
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
          'categories only.');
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
        'requests to the same body inside 20 business days.');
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
      currentLetters1.forEach(function (text, i) {
        downloadFile('foia-request-' + (i + 1) + '.txt', text, 'rb1-note');
      });
    });
    $('rb2-download').addEventListener('click', function () {
      if (!currentLetter2) {
        $('rb2-note').textContent = 'Build the letter first, then download it.';
        return;
      }
      downloadFile('pac-request-for-review.txt', currentLetter2, 'rb2-note');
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
      $('rb2-eventdate-wrap').style.display = w === 'silence' ? 'none' : 'block';
      var lbl = {
        denied: 'Date of the denial', fee: 'Date of the fee notice',
        label: 'Date of the notice', partial: 'Date you received the partial production'
      }[w];
      if (lbl) $('rb2-eventdate-label').textContent = lbl;
      if (w === 'label') syncLabelBlocks();
    }
    function syncLabelBlocks() {
      var k = labelKind.value;
      $('rb2-use-wrap').style.display = k === 'commercial' ? 'block' : 'none';
      $('rb2-cats-wrap').style.display = k === 'voluminous' ? 'block' : 'none';
      $('rb2-confer-wrap').style.display = k === 'burdensome' ? 'block' : 'none';
    }
    whatSel.addEventListener('change', syncStageTwoBlocks);
    labelKind.addEventListener('change', syncLabelBlocks);
    syncStageTwoBlocks();

    $('rb2-build').addEventListener('click', function () {
      var w = whatSel.value;
      var internal = w === 'label' ? labelKind.value : w;
      var data = {
        today: RB.todayISO(),
        name: $('rb2-name').value || '',
        contact: $('rb2-contact').value || '',
        body: $('rb2-body').value || '',
        reqDate: $('rb2-reqdate').value || '',
        records: $('rb2-records').value || '',
        what: internal,
        eventDate: $('rb2-eventdate').value || '',
        deniedSub: $('rb2-denied-sub').value,
        exemption: $('rb2-exempt').value || '',
        feeAmt: $('rb2-fee-amt').value || '',
        feeSub: $('rb2-fee-sub').value,
        useFor: $('rb2-use').value || '',
        cats: $('rb2-cats').value || '',
        confer: $('rb2-confer').value,
        extUsed: $('rb2-ext').checked,
        extDate: $('rb2-extdate').value || ''
      };
      var missing = !data.name.replace(/\s/g, '') || !data.contact.replace(/\s/g, '') ||
        !data.body.replace(/\s/g, '') || !data.reqDate || !data.records.replace(/\s/g, '') ||
        (internal !== 'silence' && !data.eventDate);
      if (missing) {
        currentLetter2 = '';
        $('rb2-output').value = '';
        $('rb2-mirror').textContent = '';
        $('rb2-note').textContent = 'The letter needs your name, a reply contact, the public ' +
          'body, the date you sent your request, a short description of the records, and the ' +
          'date of what happened.';
        $('rb2-warn').style.display = 'none';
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
      $('rb2-output').value = res.letter;
      $('rb2-mirror').textContent = res.letter;
      $('rb2-note').textContent = 'Your Request for Review is ready. Print it or copy it, sign ' +
        'it (a typed name counts when you file by email), and send it with copies of your ' +
        'request and of everything the body sent back, as listed at the end of the letter.';
    });
  });
})();

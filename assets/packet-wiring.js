/* Atlas Gate Publishing: filing packet panel wiring for the Law page
   (your-right-to-know.html). Companion to assets/packet-builder.js,
   which is the packet engine; this file is only the panel: it watches
   the two Request for Review builders (stage two of the FOIA track,
   and the Open Meetings Act track), and when a letter exists it offers
   the optional packet panel under that letter, renders the guided
   walk, runs the review, offers the correct and regenerate loop for
   the letter check, and builds the ZIP.

   The owner rule, wired in here: the packet is an option, never a
   requirement. The panel appears only under a finished letter, it is
   fully skippable, and nothing in either letter flow reads, waits on,
   or is gated by anything in this file. The letter stands complete on
   its own whether or not a packet is ever built.

   Privacy: this file sends nothing anywhere. It reads form fields on
   the page and files the reader picks, and hands both to the packet
   engine, which works entirely in the reader's browser.

   Exhibit alignment: on a FOIA filing that covers more than one
   request, the letter letters its exhibits in reference order
   (Exhibit A the first request, B its response, C the second
   request, D its response). foiaSlotsFor below seeds the packet with
   one request slot and, unless the answer was silence, one response
   slot per request, in that same order, ahead of the correspondence
   and supporting slots, so the packet's letters agree with the
   letter's, exhibit for exhibit. */
(function () {
  'use strict';

  var root = (typeof window !== 'undefined') ? window
    : (typeof globalThis !== 'undefined') ? globalThis : this;

  /* ---------------- pure helpers (the headless test surface) -------- */

  /* The exemption fragments in the stage two form's text, in the
     packet review's own fragment shape: '(c)', '(d)(i)'. Read at
     the same standard the intake reader and the packet module
     apply: spaced groups are read as printed groups, a numeral sub
     fragment is read as the roman numeral the statute prints
     ('(1)' as '(i)'), and a citation that runs on in fragments
     sharing its section number ("Sections 7(1) (d) (1) and (d)
     (vii)", "7(1)(d)(i) and (vii)") yields every fragment it
     cites. The fallback takes bare parenthesized fragments. */
  var ROMAN_FRAG = { '1': 'i', '2': 'ii', '3': 'iii', '4': 'iv', '5': 'v',
    '6': 'vi', '7': 'vii', '8': 'viii', '9': 'ix', '10': 'x' };
  function normSubFrag(s) {
    s = String(s).toLowerCase();
    return ROMAN_FRAG[s] || s;
  }
  function exemptionFragments(text) {
    var out = [], seen = {};
    function add(letter, sub) {
      var f = '(' + letter + ')' + (sub ? '(' + sub + ')' : '');
      if (!seen[f]) { seen[f] = 1; out.push(f); }
    }
    var s = String(text || ''), m;
    var re = /(?:section\s*)?7\s*\(\s*1\s*\)\s*\(\s*([a-z])\s*\)\s*(?:\(\s*([a-z0-9]+)\s*\))?/gi;
    while ((m = re.exec(s)) !== null) {
      var letter = m[1].toLowerCase();
      add(letter, m[2] ? normSubFrag(m[2]) : null);
      var rest = s.slice(re.lastIndex, re.lastIndex + 60);
      var cm;
      var contRe = /^\s*(,|and|or)\s*(?:\(\s*([a-z])\s*\)\s*)?(?:\(\s*([a-z0-9]+)\s*\))?/;
      while ((cm = contRe.exec(rest)) !== null) {
        if (!cm[2] && !cm[3]) break;
        if (cm[2]) {
          add(cm[2].toLowerCase(), cm[3] ? normSubFrag(cm[3]) : null);
        } else {
          if (cm[1] === ',' || !/^(i{1,3}|iv|v|vi{0,3}|ix|x)$/i.test(cm[3])) break;
          add(letter, normSubFrag(cm[3]));
        }
        if (!cm[0].length) break;
        rest = rest.slice(cm[0].length);
      }
    }
    if (!out.length) {
      var re2 = /\(\s*([a-z])\s*\)\s*(?:\(\s*(i{1,3}|iv|v|vi{0,3}|ix|x)\s*\))?/g;
      while ((m = re2.exec(s)) !== null) {
        add(m[1].toLowerCase(), m[2] ? m[2].toLowerCase() : null);
      }
    }
    return out;
  }

  /* Fragments back into the words the stage two form carries, for the
     correct and regenerate loop: '(d)(i)' becomes 'Section 7(1)(d)(i)'. */
  function fragmentsToText(frags) {
    var list = Array.isArray(frags) ? frags : String(frags || '').split(/\s*,\s*/);
    return list.filter(function (f) { return String(f || '').trim(); }).map(function (f) {
      f = String(f).trim();
      if (/^7\.5/.test(f)) return 'Section ' + f;
      return 'Section 7(1)' + f;
    }).join(' and ');
  }

  /* The exemption fragments a filing's requests name, across every
     request in it: the packet review reads every response in the
     packet, so the facts it checks them against must cover every
     request's cited exemptions, not only the first request's. Takes
     { exemption, redExempt } shaped request objects, the builder's
     own field names. */
  function foiaExemptionUnion(requests) {
    var out = [];
    (requests || []).forEach(function (r) {
      exemptionFragments((r.exemption || '') + ' ' + (r.redExempt || ''))
        .forEach(function (f) { if (out.indexOf(f) < 0) out.push(f); });
    });
    return out;
  }

  /* The slot list for a FOIA packet, or null when the filing covers a
     single request and the track's default slots already agree with
     the letter. Requests are { what } shaped like the builder's own
     request objects; a silence request takes no response slot,
     because the letter exhibits no response for it. That holds for
     a single request too: the default slots always carry a response
     slot, and a single silence filing seeded from them lettered
     its first supporting document C, around a response slot for a
     response that does not exist and that the letter never cites,
     so the packet's letters drifted from the letter's. */
  function foiaSlotsFor(requests, defaults) {
    if (!requests || !requests.length) return null;
    if (requests.length === 1 && requests[0].what !== 'silence') return null;
    function dflt(kind) {
      if (!defaults) return null;
      for (var i = 0; i < defaults.length; i++) {
        if (defaults[i].kind === kind) return defaults[i];
      }
      return null;
    }
    var slots = [];
    requests.forEach(function (r, i) {
      var n = i + 1, rq = dflt('request'), rs = dflt('response');
      slots.push({
        kind: 'request',
        heading: 'The request as sent (Request ' + n + ')',
        slug: 'request-' + n + '-as-sent',
        description: rq ? rq.description : 'The request as sent, with its proof of sending.'
      });
      if (r.what !== 'silence') {
        slots.push({
          kind: 'response',
          heading: "The body's response (Request " + n + ')',
          slug: 'response-' + n,
          description: rs ? rs.description : "The body's response, designation, or denial letter."
        });
      }
    });
    ['correspondence', 'supporting'].forEach(function (kind) {
      var d = dflt(kind);
      if (d) slots.push({ kind: d.kind, heading: d.heading, slug: d.slug, description: d.description });
    });
    return slots;
  }

  var wiringApi = {
    foiaSlotsFor: foiaSlotsFor,
    foiaExemptionUnion: foiaExemptionUnion,
    exemptionFragments: exemptionFragments,
    fragmentsToText: fragmentsToText
  };
  root.AtlasGatePacketWiring = wiringApi;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = wiringApi;
  }

  /* ---------------- browser wiring -------------------------------- */
  if (typeof document === 'undefined' || !document.getElementById) return;
  var P = root.AtlasGatePacket;
  if (!P || !P.create) return;
  P.configure({ vendorBase: 'assets/vendor/' });

  function $(id) { return document.getElementById(id); }
  function val(id) { var n = $(id); return n ? (n.value || '') : ''; }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function fmtSize(n) {
    if (n >= 1024 * 1024) return (Math.round(n / (1024 * 1024) * 10) / 10) + ' MB';
    if (n >= 1024) return Math.round(n / 1024) + ' KB';
    return n + ' bytes';
  }
  function todayISO() {
    var d = new Date();
    function p(x) { return (x < 10 ? '0' : '') + x; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  /* Carry the reader's files across a packet recreation. The session
     object is the engine's own exposed working state; the snapshot
     keeps, per slot and in slot order, the file sources with their
     original names, the description, and any skip reason. */
  function snapshotFiles(packet) {
    var sess = packet && packet._session;
    if (!sess || !sess.exhibits) return null;
    return sess.exhibits.map(function (ex) {
      return {
        description: ex.description || '',
        skipReason: sess.skips[ex.id] || null,
        files: ex.files.map(function (f) { return { source: f.source, name: f.name }; })
      };
    });
  }
  function restoreFiles(packet, carry) {
    if (!carry) return;
    var slots = packet.exhibits();
    if (!slots.length) return;
    carry.forEach(function (old, i) {
      var target = slots[Math.min(i, slots.length - 1)];
      if (!target) return;
      old.files.forEach(function (f) {
        try { packet.addFile(target.id, f.source, f.name); } catch (e) { /* file stays out */ }
      });
      if (old.description) packet.setDescription(target.id, old.description);
      if (old.skipReason && !old.files.length && i < slots.length) {
        packet.skipExhibit(target.id, old.skipReason);
      }
    });
  }

  function makeController(cfg) {
    var panel = $(cfg.panelId), mount = $(cfg.mountId), buildBtn = $(cfg.buildButtonId);
    if (!panel || !mount || !buildBtn) return;
    var state = { packet: null, signature: null, findings: null, status: '' };

    /* The letter builders register their own Build handlers when the
       document is ready, which is after this file has run, so on a
       real click their handlers run after this one and the letter
       does not exist yet when this handler first looks. The refresh
       therefore waits one turn of the event loop, until the letter
       has been built, before it reads it. */
    buildBtn.addEventListener('click', function () {
      setTimeout(refreshSafely, 0);
    });

    /* If anything in the packet path fails, the failure is stated
       inside the panel, with the panel visible: a reader who built a
       letter always sees the packet panel and its opening line, and
       is never left with a silent absence where the panel should be.
       The letter above the panel is complete either way. */
    function refreshSafely() {
      try {
        refresh();
      } catch (err) {
        state.packet = null;
        panel.style.display = '';
        mount.innerHTML = '';
        mount.appendChild(el('p', 'rbnote',
          'The packet panel could not be put together on this device: ' +
          (err && err.message ? err.message : err) +
          ' Your letter above is complete on its own; the packet is only an option.'));
      }
    }

    function refresh() {
      var out = $(cfg.outputId);
      var letter = out ? (out.value || '') : '';
      if (!letter.replace(/\s/g, '')) {
        state.packet = null; state.signature = null; state.findings = null;
        panel.style.display = 'none';
        mount.innerHTML = '';
        return;
      }
      var snap = cfg.readForm();
      if (!state.packet || state.signature !== snap.signature) {
        var carry = state.packet ? snapshotFiles(state.packet) : null;
        state.packet = P.create(snap.createOptions);
        restoreFiles(state.packet, carry);
        state.findings = null;
      }
      state.packet.setFilingInfo(snap.filingInfo);
      state.packet.setLetter({ text: letter });
      state.packet.setReviewContext(snap.reviewContext);
      state.signature = snap.signature;
      panel.style.display = '';
      renderWalk();
    }

    function setStatus(text) {
      state.status = text || '';
      var n = mount.querySelector('.pkstatus');
      if (n) n.textContent = state.status;
    }

    function renderWalk() {
      var packet = state.packet;
      mount.innerHTML = '';
      if (!packet) return;
      var steps = packet.guideSteps();
      var snap = packet.exhibits();
      steps.forEach(function (step, i) {
        var ex = snap[i];
        var box = el('div', 'pkstep');
        var head = el('p', null);
        var strong = el('strong', null,
          'Step ' + step.step + ': ' + step.heading +
          (step.letter ? ' (Exhibit ' + step.letter + ')' : ''));
        head.appendChild(strong);
        box.appendChild(head);
        if (step.prompt) box.appendChild(el('p', 'rbhelp', step.prompt));
        if (ex && ex.files.length) {
          var list = el('ul', 'pkfiles');
          ex.files.forEach(function (f) {
            var li = el('li', null);
            li.appendChild(document.createTextNode(
              f.name + ' (' + fmtSize(f.size) + ')' +
              (f.packetName ? ', files as ' + f.packetName : '')));
            var rm = el('button', null, 'Remove');
            rm.type = 'button';
            rm.addEventListener('click', function () {
              packet.removeFile(ex.id, f.id);
              state.findings = null;
              renderWalk();
            });
            li.appendChild(document.createTextNode(' '));
            li.appendChild(rm);
            list.appendChild(li);
          });
          box.appendChild(list);
        }
        var fileLabel = el('label', null, 'Add the file or files for this step');
        var input = document.createElement('input');
        input.type = 'file';
        input.multiple = true;
        input.addEventListener('change', function () {
          var files = input.files || [];
          for (var k = 0; k < files.length; k++) {
            try { packet.addFile(step.exhibitId, files[k], files[k].name); } catch (e) { /* skip */ }
          }
          state.findings = null;
          renderWalk();
        });
        fileLabel.appendChild(input);
        box.appendChild(fileLabel);
        var descLabel = el('label', null, 'What this shows, in one line');
        var desc = document.createElement('input');
        desc.type = 'text';
        desc.value = ex ? (ex.description || '') : '';
        desc.addEventListener('change', function () {
          packet.setDescription(step.exhibitId, desc.value);
        });
        descLabel.appendChild(desc);
        box.appendChild(descLabel);
        if (step.skipped) {
          box.appendChild(el('p', 'rbnote',
            'Left out of the packet. Reason given: ' + (step.skipReason || '')));
          var back = el('button', null, 'Put this step back');
          back.type = 'button';
          back.addEventListener('click', function () {
            packet.unskipExhibit(step.exhibitId);
            state.findings = null;
            renderWalk();
          });
          box.appendChild(back);
        } else if (!step.fileCount) {
          var reasonLabel = el('label', null, 'If you do not have this, say why, then leave the step out');
          var reason = document.createElement('input');
          reason.type = 'text';
          reason.placeholder = 'Example: the body never answered';
          reasonLabel.appendChild(reason);
          box.appendChild(reasonLabel);
          var skip = el('button', null, 'Leave this step out');
          skip.type = 'button';
          skip.addEventListener('click', function () {
            packet.skipExhibit(step.exhibitId,
              reason.value.replace(/\s+/g, ' ').trim() || 'Not held by the requester.');
            state.findings = null;
            renderWalk();
          });
          box.appendChild(skip);
        }
        mount.appendChild(box);
      });

      var warns = packet.warnings();
      if (warns.length) {
        var wbox = el('div', 'pkwarn');
        warns.forEach(function (w) { wbox.appendChild(el('p', 'rbnote', w)); });
        mount.appendChild(wbox);
      }

      var controls = el('div', 'pkcontrols');
      var add = el('button', null, 'Add another exhibit');
      add.type = 'button';
      add.addEventListener('click', function () {
        packet.addExhibit({ kind: 'supporting', heading: 'Supporting documents',
          slug: 'supporting-documents', description: '' });
        state.findings = null;
        renderWalk();
      });
      controls.appendChild(add);
      var review = el('button', null, 'Review my packet');
      review.type = 'button';
      review.addEventListener('click', onReview);
      controls.appendChild(review);
      var build = el('button', null, 'Build my packet');
      build.type = 'button';
      build.addEventListener('click', onBuild);
      controls.appendChild(build);
      mount.appendChild(controls);
      mount.appendChild(el('p', 'rbnote pkstatus', state.status));
      var fbox = el('div', 'pkfindings');
      mount.appendChild(fbox);
      if (state.findings) renderFindings(fbox, state.findings);
    }

    function statusWord(s) {
      return { read: 'Read', described: 'On your description', missing: 'Missing',
        mismatched: 'Does not match' }[s] || s;
    }

    function renderFindings(fbox, findings) {
      fbox.innerHTML = '';
      var acks = state.packet.acknowledgments();
      var readLine = [];
      if (findings.exhibitsRead.length) {
        readLine.push('Read from their own text: Exhibit ' + findings.exhibitsRead.join(', Exhibit ') + '.');
      }
      if (findings.exhibitsOcr.length) {
        readLine.push('Read by the reading tools on this device: Exhibit ' + findings.exhibitsOcr.join(', Exhibit ') + '.');
      }
      if (findings.exhibitsDescribed.length) {
        readLine.push('Taken on your description, because the tool could not read them: Exhibit ' +
          findings.exhibitsDescribed.join(', Exhibit ') + '.');
      }
      if (readLine.length) fbox.appendChild(el('p', 'rbnote', readLine.join(' ')));
      /* What OCR read, shown: the opening words of each read, with
         the facts drawn from it, so the reader can check the read
         against the original instead of taking the summary's word. */
      (findings.ocrExcerpts || []).forEach(function (x) {
        var t = 'What the tool read from Exhibit ' + x.letter + ' begins: "' + x.excerpt + '"';
        if (x.dates && x.dates.length) t += ' Dates read in it: ' + x.dates.join(', ') + '.';
        if (x.exemptions && x.exemptions.length) {
          t += ' Exemptions read in it: ' + x.exemptions.join(', ') + '.';
        }
        fbox.appendChild(el('p', 'rbnote', t));
      });
      findings.requirements.forEach(function (r) {
        var row = el('p', null);
        var strong = el('strong', null, r.label + ': ' + statusWord(r.status) + '. ');
        row.appendChild(strong);
        row.appendChild(document.createTextNode(r.detail || ''));
        fbox.appendChild(row);
        if ((r.status === 'missing' || r.status === 'mismatched') && !r.acknowledged && !acks[r.id]) {
          var ack = el('button', null, 'File without this');
          ack.type = 'button';
          ack.addEventListener('click', function () {
            state.packet.acknowledge(r.id);
            renderFindings(fbox, state.findings);
            setStatus('Noted. The packet index will record that this was left as it stands, at your direction.');
          });
          fbox.appendChild(ack);
        }
      });
      (findings.discrepancies || []).forEach(function (d) {
        var row = el('p', null);
        row.appendChild(el('strong', null, 'The letter and the paper disagree: '));
        row.appendChild(document.createTextNode(d.message));
        fbox.appendChild(row);
        var correct = el('button', null, 'Correct the letter');
        correct.type = 'button';
        correct.addEventListener('click', function () { onCorrect(d); });
        fbox.appendChild(correct);
        var keep = el('button', null, 'Keep the letter as written');
        keep.type = 'button';
        keep.addEventListener('click', function () {
          state.packet.acknowledge('letter-check');
          renderFindings(fbox, state.findings);
          setStatus('Kept as written. The disagreement will be recorded on the packet index.');
        });
        fbox.appendChild(keep);
      });
      var blockers = (findings.blockers || []).filter(function (id) { return !acks[id]; });
      if (findings.canBuild || !blockers.length) {
        fbox.appendChild(el('p', 'rbnote',
          'The review is settled. Build the packet when you are ready.'));
      } else {
        fbox.appendChild(el('p', 'rbnote',
          'The packet will not build yet: ' + blockers.length +
          (blockers.length === 1 ? ' item above is' : ' items above are') +
          ' missing or mismatched. Add what is missing, or use the button on the item to file without it.'));
      }
    }

    function onReview() {
      if (!state.packet) return;
      setStatus('Reading your packet...');
      state.packet.review().then(function (findings) {
        state.findings = findings;
        renderWalk();
        setStatus('The review is done. Its findings are listed under the steps.');
      }).catch(function (err) {
        setStatus('The review could not run: ' + (err && err.message ? err.message : err));
      });
    }

    function onBuild() {
      if (!state.packet) return;
      setStatus('Building your packet...');
      state.packet.build().then(function (result) {
        var name = 'filing-packet-' + todayISO() + '.zip';
        P.triggerDownload(result.blob, name);
        setStatus('Your packet is built and downloading as ' + name + ': ' +
          result.entries.length + ' files, ' + fmtSize(result.size) +
          '. The letter is the first file, the exhibit index the second, then your exhibits in order.');
      }).catch(function (err) {
        if (err && err.code === 'PACKET_REVIEW_BLOCKED' && err.findings) {
          state.findings = err.findings;
          renderWalk();
          setStatus('The review found items to settle first. They are listed under the steps.');
        } else {
          setStatus('The packet could not be built: ' + (err && err.message ? err.message : err));
        }
      });
    }

    function onCorrect(disc) {
      if (!cfg.applyCorrection(disc)) {
        setStatus('That disagreement is not one the form can correct on its own. ' +
          'Fix the form above by hand, build the letter again, and review the packet again.');
        return;
      }
      buildBtn.click();
      /* The click's own refresh is queued ahead of this turn (the
         Build handlers run first, the packet refresh one turn
         later), so the rebuilt letter's packet is in place before
         it is marked and reviewed again. */
      setTimeout(function () {
        if (!state.packet) return;
        state.packet.markLetterCorrected();
        state.packet.review().then(function (findings) {
          state.findings = findings;
          renderWalk();
          setStatus('The letter was rebuilt with the date or wording from your paper, ' +
            'and the packet was reviewed again. The index will name the letter as corrected after the evidence check.');
        }).catch(function (err) {
          setStatus('The letter was rebuilt, but the new review could not run: ' +
            (err && err.message ? err.message : err));
        });
      }, 0);
    }
  }

  /* ---------------- the FOIA track -------------------------------- */
  function readFoiaForm() {
    var name = val('rb2-name'), body = val('rb2-body');
    var w = val('rb2-what');
    var internal = (w === 'label') ? val('rb2-label-kind') : w;
    var requests = [{
      reqDate: val('rb2-reqdate'), records: val('rb2-records'), what: internal,
      eventDate: val('rb2-eventdate'), exemption: val('rb2-exempt'),
      feeAmt: val('rb2-fee-amt'), extPromised: val('rb2-extpromised')
    }];
    var blocks = document.querySelectorAll('#rb2-extra-list .rb2-extra');
    Array.prototype.forEach.call(blocks, function (b) {
      function q(cls) { var n = b.querySelector(cls); return n ? (n.value || '') : ''; }
      requests.push({
        reqDate: q('.xr-reqdate'), records: q('.xr-records'), what: q('.xr-what'),
        eventDate: q('.xr-eventdate'), exemption: q('.xr-exempt'),
        feeAmt: q('.xr-feeamt'), extPromised: q('.xr-extpromised')
      });
    });
    var main = requests[0];
    var dates = [];
    requests.forEach(function (r, i) {
      var n = requests.length > 1 ? ' ' + (i + 1) : '';
      if (r.reqDate) dates.push({ label: 'Request' + n + ' sent', value: r.reqDate });
      if (r.eventDate) dates.push({ label: 'Response to request' + n, value: r.eventDate });
    });
    return {
      signature: 'foia|' + requests.map(function (r) {
        return r.what === 'silence' ? 'S' : 'R';
      }).join(','),
      createOptions: {
        track: 'foia',
        slots: foiaSlotsFor(requests, P.defaultSlots ? P.defaultSlots.foia : null) || undefined,
        vendorBase: 'assets/vendor/'
      },
      filingInfo: {
        title: 'Request for Review under the Freedom of Information Act',
        requester: name, body: body, dates: dates
      },
      reviewContext: {
        track: 'foia',
        facts: {
          outcome: main.what, requesterName: name, bodyName: body,
          requestDate: main.reqDate, responseDate: main.eventDate,
          exemptions: foiaExemptionUnion(requests), proofOfSending: false
        }
      }
    };
  }

  function applyFoiaCorrection(disc) {
    function set(id, value) {
      var n = $(id);
      if (!n || value == null || value === '') return false;
      n.value = value;
      return true;
    }
    switch (disc.field) {
      case 'response-date': return set('rb2-eventdate', disc.paperSays);
      case 'request-date': return set('rb2-reqdate', disc.paperSays);
      case 'exemptions': return set('rb2-exempt', fragmentsToText(disc.paperSays));
      case 'fee': return set('rb2-fee-amt', String(disc.paperSays).replace(/[$,]/g, ''));
      case 'deadline': return set('rb2-extpromised', disc.paperSays);
      default: return false;
    }
  }

  makeController({
    panelId: 'rb2-packet', mountId: 'rb2-packet-mount',
    buildButtonId: 'rb2-build', outputId: 'rb2-output',
    readForm: readFoiaForm, applyCorrection: applyFoiaCorrection
  });

  /* ---------------- the Open Meetings Act track -------------------- */
  function readOmaForm() {
    var name = val('rb3-name'), body = val('rb3-body'), date = val('rb3-date');
    var proof = [];
    Array.prototype.forEach.call(document.querySelectorAll('.rb3-proof'), function (n) {
      if (n.checked) proof.push(n.value);
    });
    return {
      signature: 'oma',
      createOptions: { track: 'oma', vendorBase: 'assets/vendor/' },
      filingInfo: {
        title: 'Request for Review under the Open Meetings Act',
        requester: name, body: body,
        dates: date ? [{ label: 'Meeting date', value: date }] : []
      },
      reviewContext: {
        track: 'oma',
        facts: {
          bodyName: body, meetingDate: date,
          noticeStatedAbsent: proof.indexOf('notice') < 0 && proof.indexOf('agenda') < 0,
          minutesStatedAbsent: proof.indexOf('minutes') < 0,
          claimsRecording: proof.indexOf('recording') >= 0 || proof.indexOf('notes') >= 0,
          sentPriorLetter: val('rb3-prior') === 'wrote'
        }
      }
    };
  }

  function applyOmaCorrection(disc) {
    if (disc.field !== 'meeting-date') return false;
    var n = $('rb3-date');
    if (!n || !disc.paperSays) return false;
    n.value = disc.paperSays;
    return true;
  }

  makeController({
    panelId: 'rb3-packet', mountId: 'rb3-packet-mount',
    buildButtonId: 'rb3-build', outputId: 'rb3-output',
    readForm: readOmaForm, applyCorrection: applyOmaCorrection
  });
})();

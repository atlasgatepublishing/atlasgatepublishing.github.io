/* Ask the Records floating widget for Atlas Gate Publishing.
   Adds one fixed button and panel to any page that loads this file.
   Uses the same endpoint, payload, and response handling as ask.html:
   POST https://ask.atlasgatepublishing.com/.netlify/functions/ask with JSON body { question: "..." },
   response { answer: string, sources: [{ url, title }] } or { error: string }.
*/
(function () {
  if (document.getElementById("agp-ask-btn")) {
    return;
  }

  var CSS = [
    "#agp-ask-btn{position:fixed;right:16px;bottom:88px;z-index:99990;",
    "display:inline-flex;align-items:center;gap:8px;",
    "font-family:Archivo,Arial,Helvetica,sans-serif;font-weight:700;font-size:.95rem;",
    "padding:12px 18px;min-height:48px;border:2px solid #fbd341;border-radius:10px;",
    "background:#16324f;color:#ffffff;cursor:pointer;",
    "box-shadow:0 6px 20px rgba(10,20,32,.35);}",
    "#agp-ask-btn:hover{background:#0a1420;}",
    "#agp-ask-btn:focus-visible{outline:3px solid #b8860b;outline-offset:2px;}",
    "#agp-ask-btn svg{flex:0 0 auto;}",
    "#agp-ask-panel{position:fixed;right:16px;bottom:148px;z-index:99991;",
    "width:360px;max-width:calc(100vw - 32px);max-height:calc(100vh - 180px);overflow-y:auto;",
    "border:1px solid #c9d4e0;border-radius:12px;background:#eef3f8;color:#1a1a1a;",
    "box-shadow:0 12px 32px rgba(10,20,32,.35);padding:18px 20px;",
    "font-family:'Source Serif 4',Georgia,serif;}",
    "#agp-ask-panel[hidden]{display:none;}",
    ".agp-ask-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;}",
    ".agp-ask-title{font-family:Archivo,Arial,Helvetica,sans-serif;font-weight:800;",
    "font-size:1.05rem;color:#16324f;margin:0;}",
    "#agp-ask-close{font-family:Archivo,Arial,Helvetica,sans-serif;font-weight:700;",
    "font-size:1.1rem;line-height:1;padding:8px 12px;min-height:40px;",
    "border:1px solid #9db4c8;border-radius:8px;background:#ffffff;color:#16324f;cursor:pointer;}",
    "#agp-ask-close:focus-visible{outline:3px solid #b8860b;outline-offset:2px;}",
    ".agp-ask-intro{font-size:.95rem;line-height:1.5;margin:8px 0 12px;}",
    "#agp-ask-panel label{font-family:Archivo,Arial,Helvetica,sans-serif;font-weight:700;",
    "font-size:.9rem;color:#16324f;display:block;margin:0 0 6px;}",
    "#agp-ask-q{width:100%;box-sizing:border-box;font-family:'Source Serif 4',Georgia,serif;",
    "font-size:16px;line-height:1.5;padding:10px 12px;border:1px solid #9db4c8;",
    "border-radius:8px;background:#ffffff;color:#1a1a1a;resize:vertical;}",
    ".agp-ask-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px;}",
    "#agp-ask-submit{font-family:Archivo,Arial,Helvetica,sans-serif;font-weight:700;",
    "font-size:.95rem;padding:12px 22px;min-height:44px;border:none;border-radius:8px;",
    "background:#16324f;color:#ffffff;cursor:pointer;}",
    "#agp-ask-submit:disabled{opacity:.55;cursor:default;}",
    "#agp-ask-submit:focus-visible{outline:3px solid #b8860b;outline-offset:2px;}",
    ".agp-ask-status{font-family:Archivo,Arial,Helvetica,sans-serif;font-size:.88rem;",
    "color:#44586c;margin:0;}",
    "#agp-ask-answer-area{display:none;margin-top:16px;}",
    ".agp-ask-h{font-family:Archivo,Arial,Helvetica,sans-serif;font-weight:700;",
    "font-size:.95rem;color:#16324f;margin:0 0 8px;}",
    "#agp-ask-answer-text{white-space:pre-wrap;font-size:.98rem;line-height:1.55;}",
    "#agp-ask-sources{margin:0 0 8px;padding-left:22px;}",
    "#agp-ask-sources li{margin-bottom:8px;}",
    ".agp-ask-full{font-size:.9rem;margin:14px 0 0;}",
    "@media (max-width:560px){",
    "#agp-ask-btn{right:12px;bottom:84px;}",
    "#agp-ask-panel{right:12px;left:12px;width:auto;bottom:142px;max-height:calc(100vh - 170px);}",
    "}"
  ].join("");

  var SPARKLE = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#fbd341" d="M12 1.8l2.5 7.7 7.7 2.5-7.7 2.5L12 22.2l-2.5-7.7L1.8 12l7.7-2.5z"/></svg>';

  function build() {
    if (document.getElementById("agp-ask-btn")) {
      return;
    }

    var style = document.createElement("style");
    style.id = "agp-ask-style";
    style.textContent = CSS;
    document.head.appendChild(style);

    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "agp-ask-btn";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "agp-ask-panel");
    btn.innerHTML = SPARKLE + "<span>Ask the Records</span>";

    var panel = document.createElement("section");
    panel.id = "agp-ask-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "false");
    panel.setAttribute("aria-label", "Ask the Records");
    panel.hidden = true;
    panel.innerHTML =
      '<div class="agp-ask-head">' +
        '<p class="agp-ask-title">Ask the Records</p>' +
        '<button type="button" id="agp-ask-close" aria-label="Close Ask the Records panel">&times;</button>' +
      "</div>" +
      '<p class="agp-ask-intro">Ask a question and get an answer built only from the stories and the public records published on this site. Questions are limited to 500 characters.</p>' +
      '<form id="agp-ask-form">' +
        '<label for="agp-ask-q">Your question</label>' +
        '<textarea id="agp-ask-q" rows="3" maxlength="500" placeholder="Example: What did the Sangamon County jail records show about medical care?"></textarea>' +
        '<div class="agp-ask-row">' +
          '<button type="submit" id="agp-ask-submit">Ask</button>' +
          '<p class="agp-ask-status" id="agp-ask-status" aria-live="polite"></p>' +
        "</div>" +
      "</form>" +
      '<div id="agp-ask-answer-area">' +
        '<h3 class="agp-ask-h">Answer</h3>' +
        '<div id="agp-ask-answer-text"></div>' +
        '<h3 class="agp-ask-h">Stories behind this answer</h3>' +
        '<ul id="agp-ask-sources"></ul>' +
      "</div>" +
      '<p class="agp-ask-full">More room to read the answer: <a href="ask.html">open the full Ask the Records page</a>.</p>';

    document.body.appendChild(btn);
    document.body.appendChild(panel);

    var form = panel.querySelector("#agp-ask-form");
    var box = panel.querySelector("#agp-ask-q");
    var submit = panel.querySelector("#agp-ask-submit");
    var status = panel.querySelector("#agp-ask-status");
    var area = panel.querySelector("#agp-ask-answer-area");
    var text = panel.querySelector("#agp-ask-answer-text");
    var sources = panel.querySelector("#agp-ask-sources");
    var closeBtn = panel.querySelector("#agp-ask-close");

    function openPanel() {
      panel.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      box.focus();
    }

    function closePanel() {
      panel.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      btn.focus();
    }

    btn.addEventListener("click", function () {
      if (panel.hidden) {
        openPanel();
      } else {
        closePanel();
      }
    });

    closeBtn.addEventListener("click", closePanel);

    document.addEventListener("keydown", function (ev) {
      if (!panel.hidden && (ev.key === "Escape" || ev.key === "Esc")) {
        closePanel();
      }
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var question = box.value.trim();
      if (!question) {
        status.textContent = "Type a question first.";
        box.focus();
        return;
      }
      submit.disabled = true;
      status.textContent = "Searching the published records...";
      area.style.display = "none";

      fetch("https://ask.atlasgatepublishing.com/.netlify/functions/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question })
      })
        .then(function (res) {
          return res.json().then(function (data) { return { ok: res.ok, data: data }; });
        })
        .then(function (r) {
          submit.disabled = false;
          if (!r.ok || !r.data || typeof r.data.answer !== "string") {
            var msg = (r.data && r.data.error) ? r.data.error : "Something went wrong. Please try again.";
            status.textContent = msg;
            return;
          }
          status.textContent = "";
          text.textContent = r.data.answer;
          sources.innerHTML = "";
          var list = Array.isArray(r.data.sources) ? r.data.sources : [];
          if (list.length === 0) {
            var li = document.createElement("li");
            li.textContent = "No published story covers this question.";
            sources.appendChild(li);
          } else {
            list.forEach(function (s) {
              var li = document.createElement("li");
              var a = document.createElement("a");
              a.href = s.url;
              a.textContent = s.title;
              li.appendChild(a);
              sources.appendChild(li);
            });
          }
          area.style.display = "block";
        })
        .catch(function () {
          submit.disabled = false;
          status.textContent = "The service could not be reached. Please try again in a moment.";
        });
    });
  }

  if (document.body) {
    build();
  } else {
    document.addEventListener("DOMContentLoaded", build);
  }
})();

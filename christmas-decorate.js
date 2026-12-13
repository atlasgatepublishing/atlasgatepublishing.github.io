/* Atlas Gate Publishing: Christmas divider inserter (pass two).
   Terry's word was decorations ALL OVER, not a border. The stylesheet
   dresses the fixed furniture; this script walks the page and slips a
   garland-and-lights divider in between the major blocks, so lights and
   garland recur down the full length of long pages instead of sitting
   only at the top and bottom. It inserts decoration only; it never
   moves, wraps, or alters any existing content. */
(function () {
  function divider() {
    var d = document.createElement("div");
    d.className = "xmas-divider";
    d.setAttribute("aria-hidden", "true");
    return d;
  }
  function before(el) {
    if (!el || !el.parentNode) return;
    var prev = el.previousElementSibling;
    if (prev && prev.className === "xmas-divider") return;
    el.parentNode.insertBefore(divider(), el);
  }

  // Between the major blocks, on every page that has them.
  var singles = [".band", ".wall", ".services", ".signupbox",
                 "nav.readnext", ".records-note", "footer.site-footer"];
  for (var i = 0; i < singles.length; i++) {
    var els = document.querySelectorAll(singles[i]);
    for (var j = 0; j < els.length; j++) before(els[j]);
  }

  // Down the length of long pages: a divider before every section
  // heading from the third onward (the first two sit near the top,
  // which the masthead garland and lights already dress).
  var heads = document.querySelectorAll("h2.section");
  for (var k = 2; k < heads.length; k++) before(heads[k]);
})();

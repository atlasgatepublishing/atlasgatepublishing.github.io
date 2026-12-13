/* Atlas Gate Publishing: lightweight falling snow.
   One fixed canvas, ~100 flakes max, pauses when the tab is hidden,
   and stays off entirely for visitors who prefer reduced motion. */
(function () {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var canvas = document.createElement("canvas");
  canvas.id = "agpSnow";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");
  var W, H, flakes = [];

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    var n = Math.min(110, Math.floor(W / 12));
    flakes = [];
    for (var i = 0; i < n; i++) {
      flakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.8 + Math.random() * 2.2,
        s: 0.4 + Math.random() * 1.1,
        drift: Math.random() * Math.PI * 2,
        a: 0.35 + Math.random() * 0.5
      });
    }
  }

  function tick() {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.s;
      f.drift += 0.008;
      f.x += Math.sin(f.drift) * 0.5;
      if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255," + f.a + ")";
      ctx.fill();
    }
    if (!document.hidden) requestAnimationFrame(tick);
  }

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) requestAnimationFrame(tick);
  });
  resize();
  requestAnimationFrame(tick);
})();

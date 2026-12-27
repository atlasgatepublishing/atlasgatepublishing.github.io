/* Atlas Gate Publishing: New Year decorations.
   Two parts, both inserted at runtime so every page carries them
   from this one file:
   1. A gold star garland strip that sits directly under the
      countdown bar.
   2. A fixed canvas overlay: slow-falling gold sparkles that
      twinkle, with a small firework burst every few seconds.
      Pointer events pass through; the canvas removes itself for
      visitors who prefer reduced motion, and pauses while the
      tab is hidden. */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Garland strip under the countdown bar ---- */
  var garland = document.createElement("div");
  garland.className = "agp-ny-garland";
  garland.setAttribute("aria-hidden", "true");
  var bar = document.querySelector(".agp-ny-countdown");
  if (bar && bar.parentNode) {
    bar.parentNode.insertBefore(garland, bar.nextSibling);
  } else {
    document.body.insertBefore(garland, document.body.firstChild);
  }

  if (reduce) return;

  /* ---- Sparkle and firework canvas ---- */
  var canvas = document.createElement("canvas");
  canvas.className = "agp-ny-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");
  var W, H, running = true;

  function size() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  size();
  window.addEventListener("resize", size);

  var GOLD = ["#f5c542", "#ffd977", "#d4a017", "#fff3c4"];
  function pick() { return GOLD[Math.floor(Math.random() * GOLD.length)]; }

  /* Falling sparkles */
  var N = Math.min(70, Math.floor(window.innerWidth / 18));
  var flakes = [];
  for (var i = 0; i < N; i++) {
    flakes.push({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 0.8 + Math.random() * 1.7,
      vy: 0.25 + Math.random() * 0.6,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.004 + Math.random() * 0.01,
      tw: Math.random() * Math.PI * 2,
      color: pick()
    });
  }

  /* Firework bursts */
  var sparks = [];
  function burst() {
    var cx = W * (0.12 + Math.random() * 0.76);
    var cy = H * (0.08 + Math.random() * 0.3);
    var color = pick();
    var count = 42;
    for (var j = 0; j < count; j++) {
      var a = (j / count) * Math.PI * 2 + Math.random() * 0.15;
      var sp = 1.1 + Math.random() * 2.3;
      sparks.push({
        x: cx, y: cy,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1, decay: 0.008 + Math.random() * 0.01,
        r: 1 + Math.random() * 1.4, color: color
      });
    }
  }
  setInterval(function () { if (running && !document.hidden) burst(); }, 6000);
  setTimeout(burst, 1200);

  function frame() {
    if (!document.hidden) {
      ctx.clearRect(0, 0, W, H);
      var i, f;
      for (i = 0; i < flakes.length; i++) {
        f = flakes[i];
        f.y += f.vy;
        f.sway += f.swaySpeed;
        f.tw += 0.05;
        f.x += Math.sin(f.sway) * 0.35;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        var alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(f.tw));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (i = sparks.length - 1; i >= 0; i--) {
        var s = sparks[i];
        s.x += s.vx; s.y += s.vy;
        s.vy += 0.02; s.vx *= 0.985; s.vy *= 0.985;
        s.life -= s.decay;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(s.life, 0);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  }
  frame();

  document.addEventListener("visibilitychange", function () {
    running = !document.hidden;
  });
})();

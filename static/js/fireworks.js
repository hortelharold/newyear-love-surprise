/* =====================================================
   FIREWORKS + CONFETTI + STARS ENGINE
===================================================== */
(function () {
  "use strict";

  // ---------- STARS ----------
  const starsCanvas = document.getElementById("stars-canvas");
  const sctx = starsCanvas.getContext("2d");
  let stars = [];

  function resizeStars() {
    starsCanvas.width = window.innerWidth;
    starsCanvas.height = window.innerHeight;
    stars = [];
    const count = Math.floor((window.innerWidth * window.innerHeight) / 7000);
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * starsCanvas.width,
        y: Math.random() * starsCanvas.height,
        r: Math.random() * 1.4 + 0.3,
        a: Math.random() * 0.7 + 0.2,
        tw: Math.random() * 0.03 + 0.005,
        dir: Math.random() > 0.5 ? 1 : -1,
      });
    }
  }
  function drawStars() {
    sctx.clearRect(0, 0, starsCanvas.width, starsCanvas.height);
    stars.forEach((s) => {
      s.a += s.tw * s.dir;
      if (s.a > 1 || s.a < 0.1) s.dir *= -1;
      sctx.beginPath();
      sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      sctx.fillStyle = `rgba(255, 235, 255, ${s.a})`;
      sctx.fill();
    });
    requestAnimationFrame(drawStars);
  }
  resizeStars();
  drawStars();
  window.addEventListener("resize", resizeStars);

  // ---------- FIREWORKS ----------
  const fwCanvas = document.getElementById("fireworks-canvas");
  const fctx = fwCanvas.getContext("2d");
  function resizeFW() {
    fwCanvas.width = window.innerWidth;
    fwCanvas.height = window.innerHeight;
  }
  resizeFW();
  window.addEventListener("resize", resizeFW);

  const colors = ["#ff4d8d", "#ffd86f", "#a78bfa", "#ff8a4d", "#ff7eb3", "#ffffff", "#f472b6"];
  let particles = [];
  let fwRunning = false;

  function explode(x, y, count = 70, power = 5) {
    const color = colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * power + 1;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.012 + Math.random() * 0.015,
        color: Math.random() > 0.3 ? color : colors[Math.floor(Math.random() * colors.length)],
        size: Math.random() * 2.5 + 1,
        gravity: 0.05,
      });
    }
  }

  function fwLoop() {
    fctx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.life -= p.decay;

      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      fctx.beginPath();
      fctx.globalAlpha = Math.max(p.life, 0);
      fctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      fctx.fillStyle = p.color;
      fctx.fill();
    }
    fctx.globalAlpha = 1;
    requestAnimationFrame(fwLoop);
  }
  fwLoop();

  function startFireworks(duration = 5000) {
    fwRunning = true;
    const end = Date.now() + duration;
    function launch() {
      if (!fwRunning) return;
      const x = Math.random() * fwCanvas.width * 0.8 + fwCanvas.width * 0.1;
      const y = Math.random() * fwCanvas.height * 0.5 + fwCanvas.height * 0.1;
      explode(x, y, 80, 6);
      if (Date.now() < end) {
        setTimeout(launch, 300 + Math.random() * 400);
      } else {
        fwRunning = false;
      }
    }
    launch();
  }

  // ---------- CONFETTI ----------
  const cCanvas = document.getElementById("confetti-canvas");
  const cctx = cCanvas.getContext("2d");
  function resizeConfetti() {
    cCanvas.width = window.innerWidth;
    cCanvas.height = window.innerHeight;
  }
  resizeConfetti();
  window.addEventListener("resize", resizeConfetti);

  let confetti = [];
  let confettiRunning = false;

  function dropConfetti(count = 150) {
    for (let i = 0; i < count; i++) {
      confetti.push({
        x: Math.random() * cCanvas.width,
        y: -20 - Math.random() * cCanvas.height * 0.5,
        w: Math.random() * 8 + 4,
        h: Math.random() * 12 + 5,
        vy: Math.random() * 3 + 2,
        vx: (Math.random() - 0.5) * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.15,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: Math.random() > 0.5 ? "rect" : "circle",
      });
    }
    if (!confettiRunning) {
      confettiRunning = true;
      confettiLoop();
    }
  }

  function confettiLoop() {
    cctx.clearRect(0, 0, cCanvas.width, cCanvas.height);
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.y += c.vy;
      c.x += c.vx;
      c.rot += c.rotSpeed;
      if (c.y > cCanvas.height + 30) {
        confetti.splice(i, 1);
        continue;
      }
      cctx.save();
      cctx.translate(c.x, c.y);
      cctx.rotate(c.rot);
      cctx.fillStyle = c.color;
      if (c.shape === "rect") {
        cctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      } else {
        cctx.beginPath();
        cctx.arc(0, 0, c.w / 2, 0, Math.PI * 2);
        cctx.fill();
      }
      cctx.restore();
    }
    if (confetti.length > 0) {
      requestAnimationFrame(confettiLoop);
    } else {
      confettiRunning = false;
    }
  }

  // ---------- PUBLIC API ----------
  window.NYLS = {
    startFireworks,
    dropConfetti,
    explode,
    burstAt: (x, y) => explode(x, y, 60, 5),
  };
})();
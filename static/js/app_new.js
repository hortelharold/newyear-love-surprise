/* =====================================================
   A NEW YEAR'S LOVE SURPRISE — MAIN APP LOGIC (FINAL)
===================================================== */
(function () {
  "use strict";

  // ---------- SCENE MANAGEMENT ----------
  const scenes = {
    page1:       document.getElementById("page1"),
    page2:       document.getElementById("page2"),
    page3:       document.getElementById("page3"),
    page4:       document.getElementById("page4"),
    page5:       document.getElementById("page5"),
    pageFinal:   document.getElementById("pageFinal"),
    pageSuccess: document.getElementById("pageSuccess"),
  };

  function showScene(id) {
    Object.values(scenes).forEach((s) => s && s.classList.remove("active"));
    if (scenes[id]) scenes[id].classList.add("active");
  }

  function withLoading(callback, delay = 700) {
    const overlay = document.getElementById("loadingOverlay");
    if (!overlay) { callback(); return; }
    overlay.classList.add("show");
    setTimeout(() => {
      callback();
      overlay.classList.remove("show");
    }, delay);
  }

  // ---------- MUSIC & SFX ----------
  const bgMusic = document.getElementById("bgMusic");
  const musicBtn = document.getElementById("musicToggle");
  const soundBtn = document.getElementById("soundToggle");
  let musicOn = false;
  let sfxOn = true;

  function startMusic() {
    if (musicOn) return;
    bgMusic.volume = 0.5;
    const p = bgMusic.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        musicOn = true;
        if (musicBtn) musicBtn.textContent = "🎵 Music";
      }).catch((err) => {
        console.warn("Music play failed:", err.name, err.message);
      });
    } else {
      musicOn = true;
      if (musicBtn) musicBtn.textContent = "🎵 Music";
    }
  }

  function stopMusic() {
    bgMusic.pause();
    musicOn = false;
    if (musicBtn) musicBtn.textContent = "🔇 Music";
  }

  if (musicBtn) {
    musicBtn.addEventListener("click", function () {
      if (musicOn) stopMusic();
      else startMusic();
    });
  }

  if (soundBtn) {
    soundBtn.addEventListener("click", function () {
      sfxOn = !sfxOn;
      soundBtn.textContent = sfxOn ? "🔊 SFX" : "🔕 SFX";
    });
  }

  // ---------- SFX (WebAudio pop) ----------
  let audioCtx = null;
  function playPop(freq) {
    if (!sfxOn) return;
    freq = freq || 660;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(freq, audioCtx.currentTime);
      o.frequency.exponentialRampToValueAtTime(freq * 1.8, audioCtx.currentTime + 0.12);
      g.gain.setValueAtTime(0.18, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
      o.connect(g).connect(audioCtx.destination);
      o.start();
      o.stop(audioCtx.currentTime + 0.3);
    } catch (_) {}
  }

  // ---------- FLOATING HEARTS ----------
  const heartsLayer = document.getElementById("hearts-layer");
  const heartEmojis = ["❤️", "💖", "💗", "💕", "💘", "💝", "✨", "⭐"];
  function spawnAmbientHeart() {
    if (!heartsLayer) return;
    const el = document.createElement("div");
    el.className = "floating-heart";
    el.textContent = heartEmojis[Math.floor(Math.random() * heartEmojis.length)];
    el.style.left = Math.random() * 100 + "vw";
    el.style.fontSize = (16 + Math.random() * 26) + "px";
    el.style.animationDuration = (6 + Math.random() * 6) + "s";
    heartsLayer.appendChild(el);
    setTimeout(() => el.remove(), 13000);
  }
  setInterval(spawnAmbientHeart, 650);
  for (let i = 0; i < 12; i++) setTimeout(spawnAmbientHeart, i * 200);

  // ---------- CURSOR HEART TRAIL ----------
  const cursorLayer = document.getElementById("cursor-heart-layer");
  let lastCursorTime = 0;
  document.addEventListener("mousemove", function (e) {
    if (!cursorLayer) return;
    const now = Date.now();
    if (now - lastCursorTime < 70) return;
    lastCursorTime = now;
    const el = document.createElement("span");
    el.className = "cursor-heart";
    el.textContent = "❤";
    el.style.left = e.clientX + "px";
    el.style.top = e.clientY + "px";
    cursorLayer.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  });

  // ---------- PAGE 1: GIFT ----------
  const giftBox1 = document.getElementById("giftBox1");
  if (giftBox1) {
    giftBox1.addEventListener("click", function () {
      playPop(720);
      startMusic();               // 🎵 music starts on first user gesture
      giftBox1.classList.add("opening");
      if (window.NYLS) window.NYLS.dropConfetti(120);
      if (window.NYLS) window.NYLS.startFireworks(1500);
      setTimeout(function () {
        withLoading(function () { showScene("page2"); }, 900);
      }, 900);
    });
  }

  // ---------- PAGE 2 → PAGE 3 ----------
  const toPage3Btn = document.getElementById("toPage3");
  if (toPage3Btn) {
    toPage3Btn.addEventListener("click", function () {
      playPop(560);
      withLoading(function () { showScene("page3"); }, 700);
    });
  }

  // ---------- SHRINKING "NO" BUTTON ----------
  function attachShrink(btn, yesBtn, reactionEl, yesCallback) {
    if (!btn || !yesBtn) return;
    let scale = 1;
    const shrink = function (e) {
      if (e) e.preventDefault();
      scale *= 0.78;
      btn.style.transform = "scale(" + scale + ")";
      btn.style.opacity = Math.max(0, scale);
      playPop(300);
      const msgs = [
        "Are you sure? 🥺",
        "Please think again...",
        "The NO button is getting shy 😅",
        "It's almost gone!",
        "Bye bye NO button 👋",
      ];
      if (reactionEl) {
        const idx = Math.min(msgs.length - 1, Math.floor(-Math.log(scale) * 1.3));
        reactionEl.textContent = msgs[idx] || "";
      }
      if (scale < 0.15) {
        btn.style.display = "none";
        if (reactionEl) reactionEl.textContent = "Aww, now only YES is left ❤️";
        yesBtn.style.transform = "scale(1.15)";
      }
    };
    btn.addEventListener("mouseenter", shrink);
    btn.addEventListener("click", shrink);
    btn.addEventListener("touchstart", shrink, { passive: false });
    yesBtn.addEventListener("click", yesCallback);
  }

  // ---------- PAGE 3 ----------
  const yes3 = document.getElementById("yes3");
  const no3 = document.getElementById("no3");
  const reaction3 = document.getElementById("reaction3");

  attachShrink(no3, yes3, reaction3, function () {
    playPop(880);
    if (reaction3) reaction3.textContent = "I knew it! You're making me smile! ❤️";
    if (window.NYLS) window.NYLS.startFireworks(1600);
    if (window.NYLS) window.NYLS.dropConfetti(80);
    setTimeout(function () {
      withLoading(function () { showScene("page4"); }, 1300);
    }, 1200);
  });

  // ---------- PAGE 4 ----------
  const yes4 = document.getElementById("yes4");
  const no4 = document.getElementById("no4");
  const reaction4 = document.getElementById("reaction4");

  attachShrink(no4, yes4, reaction4, function () {
    playPop(920);
    if (reaction4) reaction4.textContent = "Okay! Let's see what's waiting for you! 🎆";
    if (window.NYLS) {
      window.NYLS.startFireworks(2500);
      window.NYLS.dropConfetti(180);
    }
    setTimeout(function () {
      withLoading(function () { showScene("page5"); }, 1400);
    }, 1400);
  });

  // ---------- PAGE 5: BIG SURPRISE ----------
  const giftBox5 = document.getElementById("giftBox5");
  const openSurpriseBtn = document.getElementById("openSurpriseBtn");

  if (openSurpriseBtn) {
    openSurpriseBtn.addEventListener("click", function () {
      playPop(760);
      if (giftBox5) giftBox5.classList.add("opening");
      if (window.NYLS) {
        window.NYLS.startFireworks(3200);
        window.NYLS.dropConfetti(220);
      }
      setTimeout(function () {
        withLoading(function () { showScene("pageFinal"); }, 1200);
      }, 1100);
    });
  }

  // ---------- FINAL YES BUTTONS ----------
  const finalYes1 = document.getElementById("finalYes1");
  const finalYes2 = document.getElementById("finalYes2");
  let finalAnswered = false;

  function handleFinalYes(btn) {
    if (finalAnswered) return;
    finalAnswered = true;
    playPop(980);
    if (window.NYLS) {
      window.NYLS.startFireworks(5000);
      window.NYLS.dropConfetti(260);
    }

    fetch("/api/save-answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ selected_button: btn.dataset.btn }),
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data.ok) console.warn("Save error:", data.error);
      })
      .catch(function (err) { console.warn("Network error:", err); });

    setTimeout(function () {
      withLoading(function () { showScene("pageSuccess"); }, 1500);
    }, 1500);
  }

  if (finalYes1) finalYes1.addEventListener("click", function () { handleFinalYes(finalYes1); });
  if (finalYes2) finalYes2.addEventListener("click", function () { handleFinalYes(finalYes2); });

  // ---------- SEND MESSAGE ----------
  const sendBtn = document.getElementById("sendMessageBtn");
  const messageField = document.getElementById("personalMessage");
  const confirmMsg = document.getElementById("messageConfirm");

  if (sendBtn) {
    sendBtn.addEventListener("click", function () {
      playPop(700);
      const text = messageField ? messageField.value.trim() : "";
      sendBtn.disabled = true;
      sendBtn.textContent = "Sending...";

      fetch("/api/save-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data.ok) {
            if (confirmMsg) confirmMsg.textContent =
              "Your message has been received! Thank you for sharing your thoughts with me. ❤️";
            if (messageField) messageField.disabled = true;
            sendBtn.textContent = "SENT 💌";
          } else {
            if (confirmMsg) {
              confirmMsg.style.color = "#ffb3c6";
              confirmMsg.textContent = data.error || "Something went wrong. Try again.";
            }
            sendBtn.disabled = false;
            sendBtn.textContent = "SEND MESSAGE 💌";
          }
        })
        .catch(function () {
          if (confirmMsg) {
            confirmMsg.style.color = "#ffb3c6";
            confirmMsg.textContent = "Network error. Please try again.";
          }
          sendBtn.disabled = false;
          sendBtn.textContent = "SEND MESSAGE 💌";
        });
    });
  }

  // ---------- RESTART ----------
  const restartBtn = document.getElementById("restartBtn");
  if (restartBtn) {
    restartBtn.addEventListener("click", function () {
      playPop(600);
      finalAnswered = false;
      if (messageField) {
        messageField.disabled = false;
        messageField.value = "";
      }
      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.textContent = "SEND MESSAGE 💌";
      }
      if (confirmMsg) confirmMsg.textContent = "";
      const r3 = document.getElementById("reaction3");
      const r4 = document.getElementById("reaction4");
      if (r3) r3.textContent = "";
      if (r4) r4.textContent = "";
      [no3, no4].forEach(function (b) {
        if (!b) return;
        b.style.display = "";
        b.style.transform = "";
        b.style.opacity = "";
      });
      withLoading(function () { showScene("page1"); }, 600);
    });
  }

})();
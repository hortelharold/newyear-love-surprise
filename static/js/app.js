/* =====================================================
   OUR LITTLE LOVE STORY — MAIN LOGIC (v15 FINAL)
   client_id + cross-platform download + certificate date/time
===================================================== */
(function () {
  "use strict";

  // ---------- CLIENT ID (no cookies) ----------
  var CLIENT_ID_KEY = "loveStoryClientId";
  var clientId = null;

  function generateClientId() {
    return "c" + Date.now().toString(36) + "-" +
           Math.random().toString(36).slice(2, 10) + "-" +
           Math.random().toString(36).slice(2, 10);
  }

  function getClientId() {
    if (clientId) return clientId;
    try {
      var stored = localStorage.getItem(CLIENT_ID_KEY);
      if (stored) { clientId = stored; return clientId; }
    } catch (_) {}
    clientId = generateClientId();
    try { localStorage.setItem(CLIENT_ID_KEY, clientId); } catch (_) {}
    return clientId;
  }

  // ---------- SCENES ----------
  const scenes = {
    page1:           document.getElementById("page1"),
    pageLetter:      document.getElementById("pageLetter"),
    pageLove:        document.getElementById("pageLove"),
    pageLegit:       document.getElementById("pageLegit"),
    pageWhy:         document.getElementById("pageWhy"),
    pageAnnounce:    document.getElementById("pageAnnounce"),
    pageBigGift:     document.getElementById("pageBigGift"),
    pagePersonal:    document.getElementById("pagePersonal"),
    pageFinal:       document.getElementById("pageFinal"),
    pageCertificate: document.getElementById("pageCertificate"),
  };

  function showScene(id) {
    Object.values(scenes).forEach(function (s) {
      if (s) s.classList.remove("active");
    });
    if (scenes[id]) scenes[id].classList.add("active");
    window.scrollTo(0, 0);
  }

  function withLoading(callback, delay) {
    delay = delay || 500;
    var overlay = document.getElementById("loadingOverlay");
    if (!overlay) { callback(); return; }
    overlay.classList.add("show");
    setTimeout(function () {
      try {
        callback();
      } finally {
        overlay.classList.remove("show");
      }
    }, delay);
  }

  // ---------- MUSIC ----------
  var bgMusic = document.getElementById("bgMusic");
  var musicBtn = document.getElementById("musicToggle");
  var volumeSlider = document.getElementById("musicVolume");
  var musicOn = false;

  function startMusic() {
    if (musicOn || !bgMusic) return;
    bgMusic.volume = (volumeSlider ? volumeSlider.value : 50) / 100;
    var p = bgMusic.play();
    if (p && p.then) {
      p.then(function () {
        musicOn = true;
        if (musicBtn) musicBtn.textContent = "🎵 Music";
      }).catch(function (err) {
        console.warn("Music play failed:", err && err.name);
      });
    } else {
      musicOn = true;
      if (musicBtn) musicBtn.textContent = "🎵 Music";
    }
  }

  function stopMusic() {
    if (bgMusic) bgMusic.pause();
    musicOn = false;
    if (musicBtn) musicBtn.textContent = "🔇 Music";
  }

  if (musicBtn) {
    musicBtn.addEventListener("click", function () {
      if (musicOn) stopMusic(); else startMusic();
    });
  }

  if (volumeSlider) {
    volumeSlider.addEventListener("input", function () {
      if (bgMusic) bgMusic.volume = volumeSlider.value / 100;
    });
  }

  // ---------- SFX POP ----------
  var audioCtx = null;
  function playPop(freq) {
    freq = freq || 660;
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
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

  // ---------- AMBIENT HEARTS ----------
  var heartsLayer = document.getElementById("hearts-layer");
  var heartEmojis = ["❤️", "💖", "💗", "💕", "💘", "💝", "✨", "⭐"];
  function spawnHeart() {
    if (!heartsLayer) return;
    var el = document.createElement("div");
    el.className = "floating-heart";
    el.textContent = heartEmojis[Math.floor(Math.random() * heartEmojis.length)];
    el.style.left = Math.random() * 100 + "vw";
    el.style.fontSize = (16 + Math.random() * 24) + "px";
    el.style.animationDuration = (6 + Math.random() * 6) + "s";
    heartsLayer.appendChild(el);
    setTimeout(function () { el.remove(); }, 13000);
  }
  setInterval(spawnHeart, 700);
  for (var hi = 0; hi < 10; hi++) setTimeout(spawnHeart, hi * 200);

  // ---------- CURSOR TRAIL ----------
  var cursorLayer = document.getElementById("cursor-heart-layer");
  var lastCursor = 0;
  document.addEventListener("mousemove", function (e) {
    if (!cursorLayer) return;
    var now = Date.now();
    if (now - lastCursor < 80) return;
    lastCursor = now;
    var el = document.createElement("span");
    el.className = "cursor-heart";
    el.textContent = "❤";
    el.style.left = e.clientX + "px";
    el.style.top = e.clientY + "px";
    cursorLayer.appendChild(el);
    setTimeout(function () { el.remove(); }, 1000);
  });

  // ---------- API HELPERS (client_id based) ----------
  var journeyStarted = false;
  function ensureJourney() {
    if (journeyStarted) return Promise.resolve();
    journeyStarted = true;
    return fetch("/api/session/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: getClientId() }),
    })
      .then(function (r) { return r.json(); })
      .then(function (data) { console.log("[ensureJourney]", data); })
      .catch(function (err) { console.error("[ensureJourney]", err); });
  }

  function apiSave(path, payload) {
    var body = Object.assign({ client_id: getClientId() }, payload || {});
    return fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then(function (r) { return r.json(); })
      .then(function (data) { console.log("[apiSave " + path + "]", data); })
      .catch(function (err) { console.error("[apiSave " + path + "]", err); });
  }

  // =====================================================
  // PAGE 1: FIRST GIFT → LETTER
  // =====================================================
  var letterText = "Hi? HAHAHA, Do i know you? HAHAHA, Who are you? HAHAHA, By the way bebe, I know that you been waiting for my surprise or I'm just the one thinking of it, HAHAHA, (I dont care HAHAHA). This is the final HAHAHA, I didn't really expect that I will meet you, you know HAHAHA (sorry for my english, nag english lang ko para morag choy ba HAHAHA), you know I hardly to have a feelings for someone kay manhid man ko gd HAHAHA pero you know I just really can't believe that I'm going to be fall to you HAHAHA, I don't know why? It's just something that keeping in my mind that you have something special (special child HAHAHA) in my heart, you know I just keep missing you even that we only meet at once HAHAHA, i don't even know why HAHAHA. Basta mao nato HAHAHA. ❤️";

  var giftBox1 = document.getElementById("giftBox1");
  var typedEl = document.getElementById("typedLetter");
  var typedStarted = false;

  function fillLetter() {
    if (typedStarted) return;
    typedStarted = true;
    if (typedEl) typedEl.textContent = letterText;
  }

  if (giftBox1) {
    giftBox1.addEventListener("click", function () {
      playPop(720);
      startMusic();
      ensureJourney();
      giftBox1.classList.add("opening");
      if (window.NYLS) {
        window.NYLS.dropConfetti(140);
        window.NYLS.startFireworks(1500);
      }
      setTimeout(function () {
        withLoading(function () {
          fillLetter();
          showScene("pageLetter");
        }, 800);
      }, 800);
    });
  }

  // =====================================================
  // PAGE 2: DO YOU LOVE ME?
  // =====================================================
  function attachShrink(btn, yesBtn, reactionEl, yesCallback) {
    if (!btn || !yesBtn) return;
    var scale = 1;
    var shrink = function (e) {
      if (e) e.preventDefault();
      scale *= 0.78;
      btn.style.transform = "scale(" + scale + ")";
      btn.style.opacity = Math.max(0, scale);
      playPop(300);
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

  var toPageLoveBtn = document.getElementById("toPageLove");
  if (toPageLoveBtn) {
    toPageLoveBtn.addEventListener("click", function () {
      playPop(560);
      withLoading(function () { showScene("pageLove"); }, 500);
    });
  }

  var loveYes = document.getElementById("loveYes");
  var loveNo = document.getElementById("loveNo");
  var loveReaction = document.getElementById("loveReaction");

  attachShrink(loveNo, loveYes, loveReaction, function () {
    playPop(880);
    if (loveReaction) loveReaction.textContent = "I knew it! You're making me smile! ❤️";
    apiSave("/api/save/love", { answer: "YES" });
    if (window.NYLS) {
      window.NYLS.startFireworks(1600);
      window.NYLS.dropConfetti(80);
    }
    setTimeout(function () {
      withLoading(function () { showScene("pageLegit"); }, 1300);
    }, 1200);
  });

  // =====================================================
  // PAGE 3: LEGIT DYOD TO?
  // =====================================================
  var legitYes = document.getElementById("legitYes");
  var legitNo = document.getElementById("legitNo");
  var legitReaction = document.getElementById("legitReaction");

  if (legitYes) {
    legitYes.addEventListener("click", function () {
      playPop(920);
      if (legitReaction) legitReaction.textContent = "AYYY! LEGIT JUD DIAY! HAHAHA ❤️";
      apiSave("/api/save/legit", { answer: "YES" });
      if (window.NYLS) {
        window.NYLS.startFireworks(2200);
        window.NYLS.dropConfetti(140);
      }
      setTimeout(function () {
        withLoading(function () { showScene("pageWhy"); }, 1400);
      }, 1300);
    });
  }

  if (legitNo) {
    legitNo.addEventListener("click", function () {
      playPop(400);
      if (legitReaction) legitReaction.textContent = "AYAW NA LANG KO I-ILAD HAHAHA! 😭";
      apiSave("/api/save/legit", { answer: "ATIK" });
      setTimeout(function () {
        withLoading(function () {
          journeyStarted = false;
          showScene("page1");
        }, 1400);
      }, 1400);
    });
  }

  // =====================================================
  // PAGE 4: WHY DO YOU LOVE ME?
  // =====================================================
  var whyAnswer = document.getElementById("whyAnswer");
  var whyNext = document.getElementById("whyNext");

  if (whyAnswer) {
    whyAnswer.addEventListener("input", function () {
      whyAnswer.style.height = "auto";
      whyAnswer.style.height = Math.max(140, whyAnswer.scrollHeight) + "px";
    });
  }

  if (whyNext) {
    whyNext.addEventListener("click", function () {
      playPop(700);
      var text = whyAnswer ? whyAnswer.value.trim() : "";
      apiSave("/api/save/why", { text: text });
      withLoading(function () { showScene("pageAnnounce"); }, 500);
    });
  }

  // =====================================================
  // PAGE 5: ANNOUNCE
  // =====================================================
  var toPageBigGiftBtn = document.getElementById("toPageBigGift");
  if (toPageBigGiftBtn) {
    toPageBigGiftBtn.addEventListener("click", function () {
      playPop(760);
      if (window.NYLS) window.NYLS.startFireworks(1600);
      withLoading(function () { showScene("pageBigGift"); }, 600);
    });
  }

  // =====================================================
  // PAGE 6: BIG GIFT
  // =====================================================
  var giftBoxBig = document.getElementById("giftBoxBig");
  var bigGiftHint = document.getElementById("bigGiftHint");
  var bigGiftOpened = false;

  if (giftBoxBig) {
    giftBoxBig.addEventListener("click", function () {
      if (bigGiftOpened) return;
      bigGiftOpened = true;
      playPop(820);
      giftBoxBig.classList.add("opening");
      if (bigGiftHint) bigGiftHint.style.display = "none";
      if (window.NYLS) {
        window.NYLS.startFireworks(3200);
        window.NYLS.dropConfetti(240);
      }
      setTimeout(function () {
        withLoading(function () { showScene("pagePersonal"); }, 1300);
      }, 1300);
    });
  }

  // =====================================================
  // PAGE 6.5: PERSONAL LETTER → FINAL PAGE
  // =====================================================
  var toPageFinalBtn = document.getElementById("toPageFinal");
  if (toPageFinalBtn) {
    toPageFinalBtn.addEventListener("click", function () {
      playPop(780);
      withLoading(function () {
        showScene("pageFinal");
      }, 600);
    });
  }

  // =====================================================
  // PAGE 7: FINAL HEART + QUESTION
  // =====================================================
  var finalHeart = document.getElementById("finalHeart");
  var finalGiftHint = document.getElementById("finalGiftHint");
  var finalReveal = document.getElementById("finalReveal");
  var finalGiftOpened = false;

  if (finalHeart) {
    finalHeart.addEventListener("click", function () {
      if (finalGiftOpened) return;
      finalGiftOpened = true;
      playPop(900);
      finalHeart.classList.add("opening");
      if (finalGiftHint) finalGiftHint.style.display = "none";
      if (window.NYLS) {
        window.NYLS.startFireworks(3500);
        window.NYLS.dropConfetti(260);
      }
      setTimeout(function () {
        if (finalReveal) finalReveal.hidden = false;
        finalHeart.style.display = "none";
      }, 1000);
    });

    finalHeart.addEventListener("touchstart", function (e) {
      e.preventDefault();
      finalHeart.click();
    }, { passive: false });
  }

  var finalNo = document.getElementById("finalNo");
  var finalNotYet = document.getElementById("finalNotYet");
  var finalYes = document.getElementById("finalYes");
  var finalReaction = document.getElementById("finalReaction");

  function resetExperience() {
    journeyStarted = false;
    bigGiftOpened = false;
    finalGiftOpened = false;

    if (giftBox1) giftBox1.classList.remove("opening");
    if (giftBoxBig) {
      giftBoxBig.classList.remove("opening");
      giftBoxBig.style.display = "";
    }
    if (bigGiftHint) bigGiftHint.style.display = "";
    if (finalHeart) {
      finalHeart.classList.remove("opening");
      finalHeart.style.display = "";
    }
    if (finalGiftHint) finalGiftHint.style.display = "";
    if (finalReveal) finalReveal.hidden = true;

    if (loveReaction) loveReaction.textContent = "";
    if (legitReaction) legitReaction.textContent = "";
    if (finalReaction) finalReaction.textContent = "";

    if (loveNo) {
      loveNo.style.display = "";
      loveNo.style.transform = "";
      loveNo.style.opacity = "";
    }
    if (legitNo) {
      legitNo.style.display = "";
      legitNo.style.transform = "";
      legitNo.style.opacity = "";
    }

    typedStarted = false;
    if (typedEl) typedEl.textContent = "";
    if (whyAnswer) whyAnswer.value = "";
  }

  if (finalNo) {
    finalNo.addEventListener("click", function () {
      playPop(400);
      if (finalReaction) finalReaction.textContent = "OUCH! HAHAHA. THANK YOU FOR BEING HONEST. ❤️";
      apiSave("/api/save/final", { button: "SORRY, NO 💔" });
      setTimeout(function () {
        withLoading(function () {
          resetExperience();
          showScene("page1");
        }, 1500);
      }, 1400);
    });
  }

  if (finalNotYet) {
    finalNotYet.addEventListener("click", function () {
      playPop(600);
      if (finalReaction) finalReaction.textContent = "OKAY LANG! I'LL RESPECT YOUR ANSWER. NO PRESSURE. ❤️";
      apiSave("/api/save/final", { button: "NOT YET 🥹" });
      setTimeout(function () {
        withLoading(function () {
          resetExperience();
          showScene("page1");
        }, 1500);
      }, 1400);
    });
  }

  // ---- Certificate date + time formatters ----
  function formatCertDate() {
    var d = new Date();
    var opts = { year: "numeric", month: "long", day: "numeric" };
    return d.toLocaleDateString("en-US", opts);
  }

  function formatCertTime() {
    var d = new Date();
    var opts = { hour: "numeric", minute: "2-digit", hour12: true };
    return d.toLocaleTimeString("en-US", opts);
  }

  if (finalYes) {
    finalYes.addEventListener("click", function () {
      playPop(1000);
      if (finalReaction) finalReaction.textContent = "YES!!! MY HEART IS SO FULL! ❤️🎆";
      apiSave("/api/save/final", { button: "YES, OF COURSE! ❤️" });
      if (window.NYLS) {
        window.NYLS.startFireworks(6000);
        window.NYLS.dropConfetti(400);
      }

      var dateEl = document.getElementById("certDate");
      var timeEl = document.getElementById("certTime");
      if (dateEl) dateEl.textContent = formatCertDate();
      if (timeEl) timeEl.textContent = formatCertTime();

      setTimeout(function () {
        withLoading(function () { showScene("pageCertificate"); }, 1800);
      }, 1800);
    });
  }

  // =====================================================
  // CERTIFICATE DOWNLOAD — PHOTO + PDF
  // Android + iPhone + Desktop cross-platform
  // =====================================================
  var downloadBtn = document.getElementById("downloadCert");
  var downloadPdfBtn = document.getElementById("downloadCertPdf");
  var downloadHint = document.getElementById("downloadHint");

  function isIOS() {
    return /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
           (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  function isAndroid() {
    return /Android/i.test(navigator.userAgent);
  }
  function isMobileDevice() {
    return isIOS() || isAndroid();
  }

  function generateCertificateCanvas() {
    return new Promise(function (resolve, reject) {
      var certEl = document.getElementById("certificate");
      if (!certEl || !window.html2canvas) {
        reject(new Error("html2canvas unavailable"));
        return;
      }
      window.html2canvas(certEl, {
        backgroundColor: "#fff9fb",
        scale: 2,
        useCORS: true,
        allowTaint: true,
      }).then(function (canvas) { resolve(canvas); })
        .catch(reject);
    });
  }

  function dataURLToBlob(dataURL) {
    var parts = dataURL.split(",");
    var mime = parts[0].match(/:(.*?);/)[1];
    var bin = atob(parts[1]);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  function showPreviewImage(dataURL) {
    var scene = document.getElementById("pageCertificate");
    if (!scene) return;
    var old = scene.querySelector("img.cert-preview");
    if (old) old.remove();
    var img = document.createElement("img");
    img.src = dataURL;
    img.alt = "Our Certificate of Love";
    img.style.cssText =
      "display:block;margin:14px auto;max-width:100%;border-radius:12px;" +
      "box-shadow:0 10px 30px rgba(0,0,0,.5);";
    img.classList.add("cert-preview");
    scene.appendChild(img);
    img.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function triggerDownload(dataOrBlob, filename) {
    var url = (dataOrBlob instanceof Blob)
      ? URL.createObjectURL(dataOrBlob)
      : dataOrBlob;

    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.rel = "noopener";
    link.style.display = "none";
    document.body.appendChild(link);

    try {
      var evt = new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        view: window,
      });
      link.dispatchEvent(evt);
    } catch (_) {
      try { link.click(); } catch (_) {}
    }

    setTimeout(function () {
      if (link.parentNode) link.parentNode.removeChild(link);
      if (dataOrBlob instanceof Blob) {
        try { URL.revokeObjectURL(url); } catch (_) {}
      }
    }, 300);
  }

  function tryShareFileIOS(blob, filename, mimeType, successHint) {
    if (!isIOS() || !navigator.canShare) return false;
    try {
      var file = new File([blob], filename, { type: mimeType });
      if (navigator.canShare({ files: [file] })) {
        navigator.share({
          files: [file],
          title: filename,
        }).then(function () {
          if (downloadHint) downloadHint.textContent = successHint;
        }).catch(function () {
          if (downloadHint) {
            downloadHint.textContent =
              "Long-press the image above and tap 'Save Image'. 💕";
          }
        });
        return true;
      }
    } catch (_) {}
    return false;
  }

  // ---------- PHOTO (PNG) DOWNLOAD ----------
  if (downloadBtn) {
    downloadBtn.addEventListener("click", function () {
      playPop(700);
      if (downloadHint) downloadHint.textContent = "Generating your photo... 💕";

      generateCertificateCanvas().then(function (canvas) {
        var dataURL = canvas.toDataURL("image/png");
        var blob = dataURLToBlob(dataURL);

        showPreviewImage(dataURL);

        if (tryShareFileIOS(blob, "Our_Certificate_of_Love.png", "image/png",
                            "Saved! Or long-press the image above to save again 💕")) {
          return;
        }

        triggerDownload(blob, "Our_Certificate_of_Love.png");

        if (downloadHint) {
          if (isAndroid()) {
            downloadHint.textContent =
              "Saved to Downloads 📁 — open Files app to view. Or long-press the image above to save to Photos. 💕";
          } else if (isIOS()) {
            downloadHint.textContent =
              "Long-press the image above → Save Image. 💕";
          } else {
            downloadHint.textContent =
              "Saved as Our_Certificate_of_Love.png 💕";
          }
        }
      }).catch(function (err) {
        console.warn("Certificate photo error:", err);
        if (downloadHint) {
          downloadHint.textContent =
            "Couldn't generate image — take a screenshot instead. ❤️";
        }
      });
    });
  }

  // ---------- PDF DOWNLOAD ----------
  if (downloadPdfBtn) {
    downloadPdfBtn.addEventListener("click", function () {
      playPop(720);
      if (downloadHint) downloadHint.textContent = "Generating your PDF... 💕";

      if (!window.jspdf || !window.jspdf.jsPDF) {
        if (downloadHint) {
          downloadHint.textContent =
            "PDF library not loaded. Try reloading the page.";
        }
        return;
      }

      generateCertificateCanvas().then(function (canvas) {
        var dataURL = canvas.toDataURL("image/png");
        var jsPDF = window.jspdf.jsPDF;

        var pdf = new jsPDF({
          orientation: "portrait",
          unit: "mm",
          format: "a4",
        });
        var pageW = pdf.internal.pageSize.getWidth();
        var pageH = pdf.internal.pageSize.getHeight();
        var imgW = canvas.width;
        var imgH = canvas.height;
        var ratio = imgW / imgH;

        var margin = 8;
        var maxW = pageW - margin * 2;
        var maxH = pageH - margin * 2;
        var finalW = maxW;
        var finalH = finalW / ratio;
        if (finalH > maxH) {
          finalH = maxH;
          finalW = finalH * ratio;
        }
        var x = (pageW - finalW) / 2;
        var y = (pageH - finalH) / 2;

        pdf.addImage(dataURL, "PNG", x, y, finalW, finalH);
        var blob = pdf.output("blob");

        if (tryShareFileIOS(blob, "Our_Certificate_of_Love.pdf", "application/pdf",
                            "Saved! Pick Files to save the PDF 💕")) {
          return;
        }

        triggerDownload(blob, "Our_Certificate_of_Love.pdf");

        if (downloadHint) {
          if (isAndroid()) {
            downloadHint.textContent =
              "Saved to Downloads 📁 — open Files app to view the PDF. 💕";
          } else if (isIOS()) {
            downloadHint.textContent =
              "If nothing saved, tap share icon → Save to Files. 💕";
          } else {
            downloadHint.textContent =
              "Saved as Our_Certificate_of_Love.pdf 💕";
          }
        }
      }).catch(function (err) {
        console.warn("Certificate PDF error:", err);
        if (downloadHint) {
          downloadHint.textContent =
            "Couldn't generate PDF — use the Photo download instead. ❤️";
        }
      });
    });
  }

  // ---------- EXIT CERTIFICATE ----------
  var exitCertBtn = document.getElementById("exitCert");
  if (exitCertBtn) {
    exitCertBtn.addEventListener("click", function () {
      playPop(500);
      var sure = confirm("Leave the certificate and start again?");
      if (!sure) return;
      journeyStarted = false;
      bigGiftOpened = false;
      finalGiftOpened = false;
      if (giftBox1) giftBox1.classList.remove("opening");
      if (giftBoxBig) {
        giftBoxBig.classList.remove("opening");
        giftBoxBig.style.display = "";
      }
      if (bigGiftHint) bigGiftHint.style.display = "";
      if (finalHeart) {
        finalHeart.classList.remove("opening");
        finalHeart.style.display = "";
      }
      if (finalGiftHint) finalGiftHint.style.display = "";
      if (finalReveal) finalReveal.hidden = true;
      typedStarted = false;
      if (typedEl) typedEl.textContent = "";
      if (whyAnswer) whyAnswer.value = "";
      withLoading(function () { showScene("page1"); }, 500);
    });
  }

})();
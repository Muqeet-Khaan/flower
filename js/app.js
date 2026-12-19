(() => {
  "use strict";

  // ── 1. Build True 3D Extruded Typography ("I'm Sorry" / "Amna") ──────────
  function build3DLine(container, text, options) {
    const {
      layers = 12,
      layerStep = 1.45,
      baseDelay = 0,
      stepDelay = 0.065,
      depthColors = ["#7c194a", "#9c2160", "#be3679", "#d95796"],
    } = options;

    container.innerHTML = "";
    const chars = Array.from(text);

    chars.forEach((ch, idx) => {
      const span = document.createElement("span");
      if (ch === " ") {
        span.className = "char-3d char-space";
        span.innerHTML = "&nbsp;";
        container.appendChild(span);
        return;
      }

      span.className = "char-3d";
      const enterDelayNum = baseDelay + idx * stepDelay;
      const enterDelay = enterDelayNum.toFixed(3);
      const waveDelay = (enterDelayNum + 1.22 + idx * 0.12).toFixed(3);
      const shimmerDelay = (idx * 0.16).toFixed(3);
      span.style.setProperty("--enter-delay", `${enterDelay}s`);
      span.style.setProperty("--wave-delay", `${waveDelay}s`);
      span.style.setProperty("--shimmer-delay", `${shimmerDelay}s`);

      const face = document.createElement("span");
      face.className = "char-face";

      // Back extrusion stack (furthest first for natural painting order)
      for (let l = layers; l >= 1; l--) {
        const layer = document.createElement("span");
        layer.className = l === layers ? "char-layer char-layer-back" : "char-layer";
        layer.textContent = ch;
        const z = -(l * layerStep).toFixed(2);
        layer.style.setProperty("--z", `${z}px`);
        if (l < layers) {
          const ci = Math.min(
            depthColors.length - 1,
            Math.floor(((layers - l) / layers) * depthColors.length)
          );
          layer.style.setProperty("--depth-color", depthColors[ci]);
        }
        face.appendChild(layer);
      }

      // Luminous front face
      const front = document.createElement("span");
      front.className = "char-front";
      front.textContent = ch;
      face.appendChild(front);

      span.appendChild(face);
      container.appendChild(span);
    });
  }

  const lineSorry = document.getElementById("lineSorry");
  const lineAmna = document.getElementById("lineAmna");
  build3DLine(lineSorry, "I'm Sorry", {
    layers: 12,
    layerStep: 1.5,
    baseDelay: 0.12,
    stepDelay: 0.068,
    depthColors: ["#681540", "#8d1f58", "#b33273", "#cf5592"],
  });
  build3DLine(lineAmna, "Amna", {
    layers: 16,
    layerStep: 1.6,
    baseDelay: 0.62,
    stepDelay: 0.095,
    depthColors: ["#5f1646", "#8d2266", "#ba3c89", "#e06da8"],
  });

  // ── 2. Mouse / Pointer 3D Parallax on Headline & Photo Cards ────────────
  const heroRig = document.getElementById("heroRig");
  let heroInteractive = false;
  let parallaxTimer = null;

  window.addEventListener("pointermove", (e) => {
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;

    if (heroRig) {
      if (!heroInteractive) {
        heroInteractive = true;
        heroRig.style.animation = "none";
      }
      const rotY = nx * 24;
      const rotX = 6 - ny * 16;
      heroRig.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      clearTimeout(parallaxTimer);
      parallaxTimer = setTimeout(() => {
        heroInteractive = false;
        heroRig.style.animation = "";
        heroRig.style.transform = "";
      }, 2800);
    }
  });

  document.querySelectorAll("[data-tilt]").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.animation = "none";
      card.style.opacity = "1";
      card.style.transform = `perspective(900px) rotateY(${(px * 18).toFixed(2)}deg) rotateX(${(-py * 16).toFixed(2)}deg) translateY(-6px) scale(1.03)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });

  // ── 3. Ambient Falling Rose Petals & Twinkling Stardust Canvas ───────────
  const ambCanvas = document.getElementById("ambientCanvas");
  const actx = ambCanvas.getContext("2d");
  let aw = 0, ah = 0;

  function resizeAmbient() {
    aw = ambCanvas.width = window.innerWidth;
    ah = ambCanvas.height = window.innerHeight;
  }
  resizeAmbient();
  window.addEventListener("resize", resizeAmbient);

  const stars = Array.from({ length: 85 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.6 + Math.random() * 1.6,
    phase: Math.random() * Math.PI * 2,
    speed: 0.8 + Math.random() * 1.8,
    hue: Math.random() > 0.72 ? "150, 226, 255" : Math.random() > 0.4 ? "255, 198, 226" : "255, 250, 255",
  }));

  const petals = Array.from({ length: 24 }, () => ({
    x: Math.random(),
    y: Math.random(),
    size: 5 + Math.random() * 9,
    speedY: 0.018 + Math.random() * 0.032,
    driftX: (Math.random() - 0.5) * 0.014,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 1.4,
    swayPhase: Math.random() * Math.PI * 2,
    alpha: 0.20 + Math.random() * 0.38,
    color: Math.random() > 0.35 ? "#fa62a8" : "#d8b4ff",
  }));

  let lastAmb = performance.now();
  function drawAmbient(now) {
    const dt = Math.min((now - lastAmb) / 1000, 0.08);
    lastAmb = now;
    const t = now / 1000;

    actx.clearRect(0, 0, aw, ah);

    // Twinkling stardust
    for (const s of stars) {
      const a = 0.22 + 0.58 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      actx.fillStyle = `rgba(${s.hue}, ${a.toFixed(3)})`;
      actx.beginPath();
      actx.arc(s.x * aw, s.y * ah, s.r, 0, Math.PI * 2);
      actx.fill();
    }

    // Soft drifting petals
    for (const p of petals) {
      p.y += p.speedY * dt;
      p.x += (p.driftX + Math.sin(t * 0.9 + p.swayPhase) * 0.012) * dt;
      p.rot += p.rotSpeed * dt;
      if (p.y > 1.06) { p.y = -0.06; p.x = Math.random(); }
      if (p.x > 1.06) p.x = -0.06;
      if (p.x < -0.06) p.x = 1.06;

      actx.save();
      actx.translate(p.x * aw, p.y * ah);
      actx.rotate(p.rot);
      actx.scale(1, 0.58 + 0.32 * Math.sin(t * 1.4 + p.swayPhase));
      actx.globalAlpha = p.alpha;
      actx.fillStyle = p.color;
      actx.beginPath();
      actx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      actx.fill();
      actx.restore();
    }

    requestAnimationFrame(drawAmbient);
  }
  requestAnimationFrame(drawAmbient);

  // ── 4. Initialize Live 3D Lily Bouquet ───────────────────────────────────
  const bouquetCanvas = document.getElementById("bouquetCanvas");
  const hudReadout = document.getElementById("hudReadout");
  const bouquet = new window.BouquetApp(bouquetCanvas, hudReadout);

  const replayBtn = document.getElementById("replayBtn");
  const pauseBtn = document.getElementById("pauseBtn");

  replayBtn.addEventListener("click", () => {
    bouquet.replay();
    pauseBtn.textContent = "❚❚ Pause";
    // Also retrigger 3D title unfold animation
    [lineSorry, lineAmna].forEach((line) => {
      line.querySelectorAll(".char-3d").forEach((c) => {
        c.style.animation = "none";
        void c.offsetWidth;
        c.style.animation = "";
      });
    });
  });

  pauseBtn.addEventListener("click", () => {
    const paused = bouquet.togglePause();
    pauseBtn.textContent = paused ? "▶ Play" : "❚❚ Pause";
  });

  // ── 5. Bulletproof Autoplay Audio + Smooth Volume Fade-in ───────────────
  const audio = document.getElementById("bgMusic");
  const musicBtn = document.getElementById("musicBtn");
  const muteBtn = document.getElementById("muteBtn");
  const muteIcon = document.getElementById("muteIcon");
  const volumeSlider = document.getElementById("volumeSlider");
  const autoplayToast = document.getElementById("autoplayToast");

  let targetVolume = parseFloat(volumeSlider.value) || 0.85;
  let fadeTimer = null;
  let unlocked = false;

  audio.volume = targetVolume;

  function syncAudioUI() {
    const playing = !audio.paused && !audio.ended;
    musicBtn.classList.toggle("is-playing", playing);
    muteIcon.textContent = audio.muted || audio.volume === 0 ? "✕" : "♪";
    if (playing) {
      autoplayToast.hidden = true;
    }
  }

  function fadeInAudio() {
    clearInterval(fadeTimer);
    audio.muted = false;
    audio.volume = 0.05;
    let step = 0;
    const total = 18;
    fadeTimer = setInterval(() => {
      step++;
      audio.volume = Math.min(targetVolume, targetVolume * (step / total));
      if (step >= total) clearInterval(fadeTimer);
    }, 60);
  }

  function removeUnlockListeners() {
    ["pointerdown", "click", "touchstart", "keydown"].forEach((ev) => {
      window.removeEventListener(ev, unlockAutoplay, true);
    });
  }

  async function tryAutoplay(useFade = false) {
    try {
      if (useFade) {
        audio.muted = false;
        audio.volume = 0.05;
      } else {
        audio.volume = targetVolume;
      }
      await audio.play();
      unlocked = true;
      if (useFade) fadeInAudio();
      removeUnlockListeners();
      syncAudioUI();
      return true;
    } catch {
      autoplayToast.hidden = false;
      syncAudioUI();
      return false;
    }
  }

  function unlockAutoplay(e) {
    if (unlocked) return;
    // Let the music button handle its own toggle directly
    if (e.target && musicBtn.contains(e.target)) return;
    tryAutoplay(true);
  }

  ["pointerdown", "click", "touchstart", "keydown"].forEach((ev) => {
    window.addEventListener(ev, unlockAutoplay, { capture: true, passive: true });
  });

  autoplayToast.addEventListener("click", () => {
    tryAutoplay(true);
  });

  musicBtn.addEventListener("click", async () => {
    if (audio.paused) {
      await tryAutoplay(false);
    } else {
      audio.pause();
      syncAudioUI();
    }
  });

  muteBtn.addEventListener("click", () => {
    audio.muted = !audio.muted;
    syncAudioUI();
  });

  volumeSlider.addEventListener("input", () => {
    targetVolume = parseFloat(volumeSlider.value);
    audio.volume = targetVolume;
    audio.muted = targetVolume === 0;
    syncAudioUI();
  });

  audio.addEventListener("play", syncAudioUI);
  audio.addEventListener("pause", syncAudioUI);

  // Immediately attempt autoplay as soon as page boots
  tryAutoplay(false);
  window.addEventListener("load", () => {
    if (audio.paused) tryAutoplay(false);
  });
})();

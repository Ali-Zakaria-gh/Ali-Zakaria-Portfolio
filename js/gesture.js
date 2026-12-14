import { t } from "./i18n.js";

const MEDIAPIPE_CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

let landmarkerPromise = null;

export async function loadHandLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const vision = await import(`${MEDIAPIPE_CDN}/vision_bundle.mjs`);
      const fileset = await vision.FilesetResolver.forVisionTasks(`${MEDIAPIPE_CDN}/wasm`);
      return vision.HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
        runningMode: "VIDEO",
        numHands: 1,
      });
    })();
  }
  return landmarkerPromise;
}

export function classifyStaticSign(lm) {
  const indexUp = lm[8].y < lm[6].y;
  const middleUp = lm[12].y < lm[10].y;
  const ringUp = lm[16].y < lm[14].y;
  const pinkyUp = lm[20].y < lm[18].y;
  const thumbUp = lm[4].y < lm[3].y && lm[4].y < lm[5].y;

  const pinchDist = Math.hypot(lm[4].x - lm[8].x, lm[4].y - lm[8].y);
  if (pinchDist < 0.055) return { sign: "pinch", label: "👌 Pinch (Click)", confidence: 0.94 };
  if (indexUp && middleUp && ringUp && pinkyUp) return { sign: "palm", label: "✋ Open Palm", confidence: 0.96 };
  if (!indexUp && !middleUp && !ringUp && !pinkyUp && thumbUp) return { sign: "thumbs_up", label: "👍 Thumbs Up", confidence: 0.93 };
  if (!indexUp && !middleUp && !ringUp && !pinkyUp) return { sign: "fist", label: "✊ Fist", confidence: 0.95 };
  if (indexUp && middleUp && !ringUp && !pinkyUp) return { sign: "peace", label: "✌️ Peace", confidence: 0.92 };
  if (indexUp && !middleUp && !ringUp && !pinkyUp) return { sign: "point", label: "☝️ Pointing", confidence: 0.94 };
  return { sign: "other", label: "🖐 Hand Detected", confidence: 0.8 };
}

export function initGestureNav({ onWaveContact, showToast }) {
  const startBtn = document.getElementById("gesture-start-btn");
  const consentModal = document.getElementById("gesture-consent-modal");
  const consentClose = document.getElementById("gesture-consent-close");
  const confirmBtn = document.getElementById("gesture-confirm-btn");
  const cancelBtn = document.getElementById("gesture-cancel-btn");

  // Hero AI Inference Frame camera elements (primary on desktop)
  const heroFrame = document.getElementById("ai-hero-frame");
  const heroVideo = document.getElementById("hero-gesture-video");
  const heroOverlay = document.getElementById("hero-gesture-overlay");
  const heroExit = document.getElementById("hero-gesture-exit");
  const heroStatusPill = document.getElementById("ai-status-pill");
  const heroStatus = document.getElementById("ai-frame-status");
  const heroCtx = heroOverlay?.getContext("2d");

  // Fallback compact PiP when scrolled past hero
  const pip = document.getElementById("gesture-pip");
  const pipDrag = document.getElementById("gesture-pip-drag");
  const exitBtn = document.getElementById("gesture-exit-btn");
  const statusEl = document.getElementById("gesture-status");
  const pipVideo = document.getElementById("gesture-video");
  const pipOverlay = document.getElementById("gesture-overlay");
  const pipCtx = pipOverlay?.getContext("2d");
  const cursor = document.getElementById("gesture-cursor");

  let active = false;
  let stream = null;
  let rafId = null;
  let heroInView = true;
  let smoothX = window.innerWidth / 2;
  let smoothY = window.innerHeight / 2;
  let lastPinchTime = 0;
  let prevPalmY = null;
  let fistStart = null;
  let waveHistory = [];
  let waveCooldown = 0;

  if (heroFrame && "IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        heroInView = entries[0]?.isIntersecting ?? true;
        if (active && pip) pip.hidden = heroInView;
      },
      { threshold: 0.15 }
    ).observe(heroFrame);
  }

  function openConsent() {
    if (window.innerWidth <= 900) {
      showToast(t("hero.gestureMobileNote"));
      return;
    }
    consentModal.hidden = false;
  }

  function closeConsent() {
    consentModal.hidden = true;
  }

  function stopGesture() {
    active = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (stream) {
      stream.getTracks().forEach((tr) => tr.stop());
      stream = null;
    }
    heroFrame?.classList.remove("is-live-cam");
    if (heroVideo) heroVideo.hidden = true;
    if (heroOverlay) heroOverlay.hidden = true;
    if (heroExit) heroExit.hidden = true;
    if (heroStatusPill) heroStatusPill.hidden = true;
    if (heroStatus) heroStatus.textContent = "model: on-device";
    if (pip) pip.hidden = true;
    if (cursor) cursor.hidden = true;
    prevPalmY = null;
    fistStart = null;
  }

  async function startGesture() {
    closeConsent();
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast(t("gesture.denied"));
      return;
    }

    if (heroStatusPill) heroStatusPill.hidden = false;
    if (heroStatus) heroStatus.textContent = t("gesture.loading");
    if (statusEl) statusEl.textContent = t("gesture.loading");

    try {
      const landmarker = await loadHandLandmarker();
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });

      if (heroVideo) {
        heroVideo.srcObject = stream;
        heroVideo.hidden = false;
        await heroVideo.play();
      }
      if (pipVideo) {
        pipVideo.srcObject = stream;
        await pipVideo.play();
      }

      heroFrame?.classList.add("is-live-cam");
      if (heroOverlay) heroOverlay.hidden = false;
      if (heroExit) heroExit.hidden = false;
      if (pip) pip.hidden = heroInView;
      if (cursor) cursor.hidden = false;
      active = true;

      let lastVideoTime = -1;
      const sourceVideo = heroVideo || pipVideo;
      const tick = () => {
        if (!active) return;
        if (sourceVideo.currentTime !== lastVideoTime && sourceVideo.readyState >= 2) {
          lastVideoTime = sourceVideo.currentTime;
          const result = landmarker.detectForVideo(sourceVideo, performance.now());
          const lm = result?.landmarks?.[0];
          drawOverlay(heroCtx, heroOverlay, lm);
          drawOverlay(pipCtx, pipOverlay, lm);
          const msg = lm ? t("gesture.tracking") : t("gesture.noHand");
          if (heroStatus) heroStatus.textContent = msg;
          if (statusEl) statusEl.textContent = msg;
          if (lm) handleLandmarks(lm);
          else {
            prevPalmY = null;
            fistStart = null;
          }
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    } catch {
      stopGesture();
      showToast(t("gesture.denied"));
    }
  }

  function drawOverlay(ctx, canvas, lm) {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!lm) return;
    ctx.fillStyle = "#22D3EE";
    for (const p of lm) {
      ctx.beginPath();
      ctx.arc(p.x * canvas.width, p.y * canvas.height, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function handleLandmarks(lm) {
    const now = performance.now();
    const { sign } = classifyStaticSign(lm);

    const rawX = (1 - lm[8].x) * window.innerWidth;
    const rawY = lm[8].y * window.innerHeight;
    smoothX += (rawX - smoothX) * 0.26;
    smoothY += (rawY - smoothY) * 0.26;
    cursor.style.left = `${smoothX}px`;
    cursor.style.top = `${smoothY}px`;

    if (sign === "fist") {
      if (!fistStart) fistStart = now;
      if (now - fistStart > 1000) {
        stopGesture();
        showToast("Gesture mode exited ✊");
      }
      return;
    }
    fistStart = null;

    if (sign === "pinch") {
      cursor.classList.add("is-pinching");
      if (now - lastPinchTime > 650) {
        lastPinchTime = now;
        cursor.hidden = true;
        const el = document.elementFromPoint(smoothX, smoothY);
        cursor.hidden = false;
        el?.click();
      }
      return;
    }
    cursor.classList.remove("is-pinching");

    if (sign === "palm") {
      const palmY = lm[9].y;
      if (prevPalmY !== null) {
        const dy = (palmY - prevPalmY) * window.innerHeight * 1.8;
        if (Math.abs(dy) > 4) window.scrollBy(0, dy);
      }
      prevPalmY = palmY;

      waveHistory.push({ x: lm[9].x, t: now });
      waveHistory = waveHistory.filter((pt) => now - pt.t < 900);
      if (waveHistory.length > 8 && now - waveCooldown > 4000) {
        const xs = waveHistory.map((pt) => pt.x);
        const span = Math.max(...xs) - Math.min(...xs);
        const contactEl = document.getElementById("contact");
        const rect = contactEl?.getBoundingClientRect();
        const inContact = rect && rect.top < window.innerHeight * 0.8 && rect.bottom > 100;
        if (span > 0.22 && inContact) {
          waveCooldown = now;
          waveHistory = [];
          onWaveContact?.();
        }
      }
    } else {
      prevPalmY = null;
    }
  }

  let dragging = false;
  let dragOffsetX = 0;
  let dragOffsetY = 0;

  pipDrag?.addEventListener("mousedown", (e) => {
    if (e.target === exitBtn) return;
    dragging = true;
    const r = pip.getBoundingClientRect();
    dragOffsetX = e.clientX - r.left;
    dragOffsetY = e.clientY - r.top;
  });

  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    pip.style.insetInlineStart = "auto";
    pip.style.insetBlockEnd = "auto";
    pip.style.left = `${Math.max(8, Math.min(window.innerWidth - pip.offsetWidth - 8, e.clientX - dragOffsetX))}px`;
    pip.style.top = `${Math.max(8, Math.min(window.innerHeight - pip.offsetHeight - 8, e.clientY - dragOffsetY))}px`;
  });

  window.addEventListener("mouseup", () => {
    dragging = false;
  });

  startBtn?.addEventListener("click", openConsent);
  consentClose?.addEventListener("click", closeConsent);
  cancelBtn?.addEventListener("click", closeConsent);
  confirmBtn?.addEventListener("click", startGesture);
  exitBtn?.addEventListener("click", stopGesture);
  heroExit?.addEventListener("click", stopGesture);

  return { openConsent, stopGesture };
}

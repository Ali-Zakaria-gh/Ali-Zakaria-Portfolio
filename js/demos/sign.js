import { classifyStaticSign, loadHandLandmarker } from "../gesture.js";

/**
 * Lightweight Hand-Sign Recognition Mini-Demo (CafeSign AI showcase)
 * Reuses the lazy-loaded MediaPipe Hand Landmarker without uploading any video.
 */
export function mountSignDemo(container) {
  let stream = null;
  let rafId = null;
  let active = false;

  container.innerHTML = `
    <div class="demo-controls">
      <button type="button" class="btn btn-sm btn-primary" data-sign-start>📷 Start Sign Demo</button>
      <button type="button" class="btn btn-sm btn-ghost" data-sign-stop hidden>Stop</button>
    </div>
    <div class="demo-output" data-sign-out>
      Lightweight demo of CafeSign AI (recognizes ✋ Open Palm, ✊ Fist, 👍 Thumbs Up, ✌️ Peace, ☝️ Pointing locally on-device).
    </div>
    <video data-sign-video autoplay playsinline muted style="display:none;width:100%;margin-top:8px;border-radius:10px;transform:scaleX(-1);"></video>
  `;

  const startBtn = container.querySelector("[data-sign-start]");
  const stopBtn = container.querySelector("[data-sign-stop]");
  const outEl = container.querySelector("[data-sign-out]");
  const video = container.querySelector("[data-sign-video]");

  function stopCamera() {
    active = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    video.style.display = "none";
    stopBtn.hidden = true;
    startBtn.hidden = false;
  }

  startBtn.addEventListener("click", async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      outEl.textContent = "Camera API not supported in this browser.";
      return;
    }
    startBtn.disabled = true;
    outEl.textContent = "Loading MediaPipe Hand Landmarker locally…";
    try {
      const landmarker = await loadHandLandmarker();
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      video.srcObject = stream;
      await video.play();
      video.style.display = "block";
      startBtn.hidden = true;
      startBtn.disabled = false;
      stopBtn.hidden = false;
      active = true;

      let lastTime = -1;
      const tick = () => {
        if (!active) return;
        if (video.currentTime !== lastTime && video.readyState >= 2) {
          lastTime = video.currentTime;
          const res = landmarker.detectForVideo(video, performance.now());
          const lm = res?.landmarks?.[0];
          if (lm) {
            const { label, confidence } = classifyStaticSign(lm);
            outEl.innerHTML = `Detected: <strong>${label}</strong> (${Math.round(confidence * 100)}%) — processed locally.`;
          } else {
            outEl.textContent = "Show your hand to the camera (✋ ✊ 👍 ✌️ ☝️)…";
          }
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    } catch {
      startBtn.disabled = false;
      outEl.textContent = "Camera unavailable or permission denied. Try the full CafeSign AI repository on GitHub!";
      stopCamera();
    }
  });

  stopBtn.addEventListener("click", () => {
    stopCamera();
    outEl.textContent = "Sign demo stopped. Camera released.";
  });

  return function destroy() {
    stopCamera();
    container.innerHTML = "";
  };
}

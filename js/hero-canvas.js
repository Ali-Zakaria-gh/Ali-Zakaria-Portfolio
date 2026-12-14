export function initHeroCanvas() {
  const canvas = document.getElementById("hero-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 0;
  let height = 0;
  let rafId = null;
  let isVisible = true;
  const mouse = { x: -9999, y: -9999 };

  const NODE_COUNT = 38;
  const nodes = Array.from({ length: NODE_COUNT }, () => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.00035,
    vy: (Math.random() - 0.5) * 0.00035,
  }));

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (prefersReduced) drawFrame(false);
  }

  function drawFrame(step = true) {
    ctx.clearRect(0, 0, width, height);
    const isLight = document.documentElement.dataset.theme === "light";
    const strokeBase = isLight ? "8, 145, 178" : "34, 211, 238";

    for (const n of nodes) {
      if (step) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > 1) n.vx *= -1;
        if (n.y < 0 || n.y > 1) n.vy *= -1;
      }
      const px = n.x * width;
      const py = n.y * height;

      const dxm = px - mouse.x;
      const dym = py - mouse.y;
      const distMouse = Math.hypot(dxm, dym);
      if (step && distMouse < 130 && distMouse > 1) {
        n.x += (dxm / distMouse) * 0.0006;
        n.y += (dym / distMouse) * 0.0006;
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const ax = a.x * width;
      const ay = a.y * height;
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const bx = b.x * width;
        const by = b.y * height;
        const dist = Math.hypot(ax - bx, ay - by);
        if (dist < 150) {
          const alpha = (1 - dist / 150) * 0.22;
          ctx.strokeStyle = `rgba(${strokeBase}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }

      ctx.fillStyle = `rgba(${strokeBase}, 0.55)`;
      ctx.beginPath();
      ctx.arc(ax, ay, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop() {
    if (!isVisible || document.hidden || prefersReduced) {
      rafId = null;
      return;
    }
    drawFrame(true);
    rafId = requestAnimationFrame(loop);
  }

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
      if (isVisible && !rafId && !prefersReduced) loop();
    },
    { threshold: 0.05 }
  );
  io.observe(canvas);

  window.addEventListener("resize", resize);
  canvas.parentElement.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });
  canvas.parentElement.addEventListener("mouseleave", () => {
    mouse.x = -9999;
    mouse.y = -9999;
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && isVisible && !rafId && !prefersReduced) loop();
  });

  resize();
  if (!prefersReduced) loop();
}

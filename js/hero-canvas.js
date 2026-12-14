/**
 * Meaningful Hero Background: Tech <-> Project Knowledge Graph
 * Nodes are real skills and real projects; edges connect each project to the technologies it uses.
 */
export function initHeroCanvas(projects = [], skillsList = []) {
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

  // Build graph nodes (projects + skills, capped lightweight < 30 nodes)
  const nodes = [];
  const indexByName = new Map();

  skillsList.slice(0, 14).forEach((skill, i) => {
    indexByName.set(skill, nodes.length);
    nodes.push({
      label: skill,
      kind: "tech",
      x: 0.08 + ((i * 0.29) % 0.84),
      y: 0.12 + ((i * 0.37) % 0.76),
      vx: (Math.random() - 0.5) * 0.00022,
      vy: (Math.random() - 0.5) * 0.00022,
    });
  });

  projects.slice(0, 9).forEach((proj, i) => {
    const idx = nodes.length;
    indexByName.set(proj.slug, idx);
    nodes.push({
      label: proj.title,
      kind: "project",
      x: 0.14 + ((i * 0.33) % 0.72),
      y: 0.18 + ((i * 0.41) % 0.66),
      vx: (Math.random() - 0.5) * 0.00018,
      vy: (Math.random() - 0.5) * 0.00018,
    });
  });

  const edges = [];
  projects.slice(0, 9).forEach((proj) => {
    const pIdx = indexByName.get(proj.slug);
    if (pIdx === undefined) return;
    proj.tech.forEach((tech) => {
      const tIdx = indexByName.get(tech);
      if (tIdx !== undefined) edges.push([pIdx, tIdx]);
    });
  });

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
    const rgb = isLight ? "8, 145, 178" : "34, 211, 238";
    const textRgb = isLight ? "15, 23, 42" : "232, 234, 240";

    const coords = nodes.map((n) => {
      if (step) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0.04 || n.x > 0.96) n.vx *= -1;
        if (n.y < 0.06 || n.y > 0.94) n.vy *= -1;
      }
      const px = n.x * width;
      const py = n.y * height;
      const distMouse = Math.hypot(px - mouse.x, py - mouse.y);
      const proximity = distMouse < 180 ? 1 - distMouse / 180 : 0;
      return { px, py, proximity };
    });

    // Draw edges
    for (const [aIdx, bIdx] of edges) {
      const a = coords[aIdx];
      const b = coords[bIdx];
      const boost = Math.max(a.proximity, b.proximity);
      const alpha = 0.055 + boost * 0.34;
      ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = boost > 0.1 ? 1.3 : 0.8;
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
    }

    // Draw nodes & subtle labels
    ctx.font = '11px "JetBrains Mono", monospace';
    nodes.forEach((n, i) => {
      const { px, py, proximity } = coords[i];
      const radius = (n.kind === "project" ? 3 : 2.2) + proximity * 1.8;
      ctx.fillStyle = `rgba(${rgb}, ${(0.28 + proximity * 0.65).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();

      const labelAlpha = 0.13 + proximity * 0.58;
      ctx.fillStyle = `rgba(${textRgb}, ${labelAlpha.toFixed(3)})`;
      ctx.fillText(n.label, px + 7, py + 3);
    });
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

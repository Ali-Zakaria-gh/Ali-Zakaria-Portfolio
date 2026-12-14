/**
 * Interactive Deadlock Simulation Mini-Demo
 * SVG Resource Allocation Graph (3 Processes, 3 Resources) with Run / Prevent / Reset.
 */
export function mountDeadlockDemo(container) {
  let timers = [];

  container.innerHTML = `
    <div class="demo-controls">
      <button type="button" class="btn btn-sm btn-primary" data-dl-run>▶ Run Cycle</button>
      <button type="button" class="btn btn-sm" data-dl-prevent>🛡 Prevent</button>
      <button type="button" class="btn btn-sm btn-ghost" data-dl-reset>Reset</button>
    </div>
    <svg viewBox="0 0 360 190" width="100%" height="185" role="img" aria-label="Resource Allocation Graph" data-dl-svg></svg>
    <div class="demo-output" data-dl-status>State: <strong>Safe</strong> — click Run Cycle to simulate circular wait.</div>
  `;

  const svg = container.querySelector("[data-dl-svg]");
  const statusEl = container.querySelector("[data-dl-status]");
  const runBtn = container.querySelector("[data-dl-run]");
  const preventBtn = container.querySelector("[data-dl-prevent]");
  const resetBtn = container.querySelector("[data-dl-reset]");

  const nodes = {
    R1: { x: 65, y: 45, type: "res" },
    R2: { x: 180, y: 45, type: "res" },
    R3: { x: 295, y: 45, type: "res" },
    P1: { x: 65, y: 145, type: "proc" },
    P2: { x: 180, y: 145, type: "proc" },
    P3: { x: 295, y: 145, type: "proc" },
  };

  function clearTimers() {
    timers.forEach((id) => clearTimeout(id));
    timers = [];
  }

  function renderGraph(edges, deadlocked = false, safeHighlight = false) {
    const strokeAccent = deadlocked ? "#F87171" : safeHighlight ? "#34D399" : "#22D3EE";
    const lines = edges
      .map((e) => {
        const a = nodes[e.from];
        const b = nodes[e.to];
        const dash = e.dashed ? 'stroke-dasharray="5 4"' : "";
        return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${strokeAccent}" stroke-width="2.2" ${dash} marker-end="url(#dl-arrow)" />`;
      })
      .join("");

    const shapes = Object.entries(nodes)
      .map(([id, n]) => {
        if (n.type === "res") {
          return `
            <rect x="${n.x - 19}" y="${n.y - 16}" width="38" height="32" rx="7" fill="#12151C" stroke="${deadlocked ? "#F87171" : "#34D399"}" stroke-width="2"/>
            <text x="${n.x}" y="${n.y + 4}" text-anchor="middle" fill="#E8EAF0" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">${id}</text>
          `;
        }
        return `
          <circle cx="${n.x}" cy="${n.y}" r="18" fill="#12151C" stroke="${deadlocked ? "#F87171" : "#22D3EE"}" stroke-width="2"/>
          <text x="${n.x}" y="${n.y + 4}" text-anchor="middle" fill="#E8EAF0" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">${id}</text>
        `;
      })
      .join("");

    const banner = deadlocked
      ? `<rect x="88" y="80" width="184" height="28" rx="8" fill="rgba(248,113,113,0.18)" stroke="#F87171" />
         <text x="180" y="98" text-anchor="middle" fill="#F87171" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">DEADLOCK DETECTED</text>`
      : safeHighlight
      ? `<rect x="74" y="80" width="212" height="28" rx="8" fill="rgba(52,211,153,0.16)" stroke="#34D399" />
         <text x="180" y="98" text-anchor="middle" fill="#34D399" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">ORDERED SAFE SEQUENCE</text>`
      : "";

    svg.innerHTML = `
      <defs>
        <marker id="dl-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="${strokeAccent}" />
        </marker>
      </defs>
      ${lines}
      ${shapes}
      ${banner}
    `;
  }

  function reset() {
    clearTimers();
    const base = [
      { from: "R1", to: "P1", dashed: false },
      { from: "R2", to: "P2", dashed: false },
      { from: "R3", to: "P3", dashed: false },
    ];
    renderGraph(base, false, false);
    statusEl.innerHTML = `State: <strong>Safe</strong> — each process holds 1 resource.`;
  }

  runBtn.addEventListener("click", () => {
    clearTimers();
    const base = [
      { from: "R1", to: "P1", dashed: false },
      { from: "R2", to: "P2", dashed: false },
      { from: "R3", to: "P3", dashed: false },
    ];
    const req1 = [...base, { from: "P1", to: "R2", dashed: true }];
    const req2 = [...req1, { from: "P2", to: "R3", dashed: true }];
    const req3 = [...req2, { from: "P3", to: "R1", dashed: true }];

    renderGraph(req1, false, false);
    statusEl.innerHTML = `Step 1: <strong>P1 requests R2</strong> (held by P2)...`;

    timers.push(
      setTimeout(() => {
        renderGraph(req2, false, false);
        statusEl.innerHTML = `Step 2: <strong>P2 requests R3</strong> (held by P3)...`;
      }, 650)
    );

    timers.push(
      setTimeout(() => {
        renderGraph(req3, true, false);
        statusEl.innerHTML = `Step 3: <strong>DEADLOCK!</strong> Circular wait: P1 → R2 → P2 → R3 → P3 → R1`;
      }, 1350)
    );
  });

  preventBtn.addEventListener("click", () => {
    clearTimers();
    const ordered = [
      { from: "R1", to: "P1", dashed: false },
      { from: "P1", to: "R2", dashed: true },
      { from: "R2", to: "P2", dashed: false },
      { from: "P2", to: "R3", dashed: true },
    ];
    renderGraph(ordered, false, true);
    statusEl.innerHTML = `Prevention: <strong>Resource Ordering (R1 &lt; R2 &lt; R3)</strong> blocks P3 → R1. Safe sequence: P3 → P2 → P1.`;
  });

  resetBtn.addEventListener("click", reset);
  reset();

  return function destroy() {
    clearTimers();
    container.innerHTML = "";
  };
}

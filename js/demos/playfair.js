/**
 * Interactive Playfair Cipher Mini-Demo
 * Self-contained widget mounted inside the Playfair project card.
 */
export function mountPlayfairDemo(container) {
  let timer = null;
  let stepIdx = 0;
  let steps = [];
  let grid = [];

  container.innerHTML = `
    <div class="demo-controls">
      <input type="text" class="demo-input" data-pf-key value="MONARCHY" maxlength="20" aria-label="Playfair keyword" placeholder="Key (e.g. MONARCHY)">
      <input type="text" class="demo-input" data-pf-text value="INSTRUMENTS" maxlength="24" aria-label="Plaintext" placeholder="Plaintext">
    </div>
    <div class="demo-controls">
      <button type="button" class="btn btn-sm btn-primary" data-pf-play>▶ Play</button>
      <button type="button" class="btn btn-sm" data-pf-step>Step →</button>
      <button type="button" class="btn btn-sm btn-ghost" data-pf-reset>Reset</button>
    </div>
    <div class="pf-grid" data-pf-grid aria-label="Playfair 5x5 key matrix"></div>
    <div class="demo-output" data-pf-out>Ready — click Play or Step to animate digraph encryption.</div>
  `;

  const keyInput = container.querySelector("[data-pf-key]");
  const textInput = container.querySelector("[data-pf-text]");
  const gridEl = container.querySelector("[data-pf-grid]");
  const outEl = container.querySelector("[data-pf-out]");
  const playBtn = container.querySelector("[data-pf-play]");
  const stepBtn = container.querySelector("[data-pf-step]");
  const resetBtn = container.querySelector("[data-pf-reset]");

  function buildGrid(key) {
    const clean = (key || "KEY").toUpperCase().replace(/[^A-Z]/g, "").replace(/J/g, "I");
    const seen = new Set();
    const chars = [];
    for (const ch of clean + "ABCDEFGHIKLMNOPQRSTUVWXYZ") {
      if (!seen.has(ch)) {
        seen.add(ch);
        chars.push(ch);
      }
    }
    return chars.slice(0, 25);
  }

  function makeDigraphs(text) {
    const clean = (text || "").toUpperCase().replace(/[^A-Z]/g, "").replace(/J/g, "I");
    const pairs = [];
    let i = 0;
    while (i < clean.length) {
      const a = clean[i];
      const b = clean[i + 1];
      if (!b) {
        pairs.push([a, "X"]);
        i += 1;
      } else if (a === b) {
        pairs.push([a, "X"]);
        i += 1;
      } else {
        pairs.push([a, b]);
        i += 2;
      }
    }
    return pairs;
  }

  function computeSteps() {
    grid = buildGrid(keyInput.value);
    const pairs = makeDigraphs(textInput.value);
    steps = pairs.map(([a, b]) => {
      const i1 = grid.indexOf(a);
      const i2 = grid.indexOf(b);
      const r1 = Math.floor(i1 / 5), c1 = i1 % 5;
      const r2 = Math.floor(i2 / 5), c2 = i2 % 5;
      let o1, o2, rule;
      if (r1 === r2) {
        o1 = r1 * 5 + ((c1 + 1) % 5);
        o2 = r2 * 5 + ((c2 + 1) % 5);
        rule = "Same Row →";
      } else if (c1 === c2) {
        o1 = ((r1 + 1) % 5) * 5 + c1;
        o2 = ((r2 + 1) % 5) * 5 + c2;
        rule = "Same Column ↓";
      } else {
        o1 = r1 * 5 + c2;
        o2 = r2 * 5 + c1;
        rule = "Rectangle ▭";
      }
      return { inIdx: [i1, i2], outIdx: [o1, o2], pair: a + b, cipher: grid[o1] + grid[o2], rule };
    });
    stepIdx = 0;
    renderGrid();
    outEl.innerHTML = `Digraphs: <strong>${pairs.map((p) => p.join("")).join(" ") || "—"}</strong>`;
  }

  function renderGrid(active = null) {
    gridEl.innerHTML = grid
      .map((ch, idx) => {
        const cls = active?.outIdx.includes(idx)
          ? "pf-cell is-out"
          : active?.inIdx.includes(idx)
          ? "pf-cell is-in"
          : "pf-cell";
        return `<div class="${cls}">${ch === "I" ? "I/J" : ch}</div>`;
      })
      .join("");
  }

  function advanceStep() {
    if (!steps.length) return false;
    if (stepIdx >= steps.length) stepIdx = 0;
    const st = steps[stepIdx];
    const cipherSoFar = steps.slice(0, stepIdx + 1).map((s) => s.cipher).join("");
    renderGrid(st);
    outEl.innerHTML = `Pair <strong>${st.pair} → ${st.cipher}</strong> (${st.rule}) · Output: <strong>${cipherSoFar}</strong>`;
    stepIdx += 1;
    return stepIdx < steps.length;
  }

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  playBtn.addEventListener("click", () => {
    stopTimer();
    computeSteps();
    if (!steps.length) return;
    advanceStep();
    timer = setInterval(() => {
      if (!advanceStep()) stopTimer();
    }, 850);
  });

  stepBtn.addEventListener("click", () => {
    stopTimer();
    if (!steps.length) computeSteps();
    advanceStep();
  });

  resetBtn.addEventListener("click", () => {
    stopTimer();
    computeSteps();
  });

  keyInput.addEventListener("input", () => {
    stopTimer();
    computeSteps();
  });
  textInput.addEventListener("input", () => {
    stopTimer();
    computeSteps();
  });

  computeSteps();

  return function destroy() {
    stopTimer();
    container.innerHTML = "";
  };
}

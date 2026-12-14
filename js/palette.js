import { t } from "./i18n.js";

export function initPalette({ projects, openProject, actions, showToast }) {
  const modal = document.getElementById("palette-modal");
  const input = document.getElementById("palette-input");
  const resultsEl = document.getElementById("palette-results");
  const trigger = document.getElementById("palette-trigger");

  let flatItems = [];
  let selectedIdx = 0;

  function buildCatalog() {
    const projectItems = projects.map((p) => ({
      group: t("palette.groups.projects"),
      label: p.title,
      hint: p.tech.slice(0, 3).join(" · "),
      search: `${p.title} ${p.tech.join(" ")} ${p.category.join(" ")}`.toLowerCase(),
      run: () => openProject(p.slug),
    }));

    const sectionItems = [
      { id: "projects", label: t("nav.projects") },
      { id: "stack", label: t("nav.stack") },
      { id: "journey", label: t("nav.journey") },
      { id: "contact", label: t("nav.contact") },
    ].map((s) => ({
      group: t("palette.groups.sections"),
      label: s.label,
      hint: `#${s.id}`,
      search: `${s.label} ${s.id}`.toLowerCase(),
      run: () => document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth" }),
    }));

    const actionItems = actions.map((a) => ({
      group: t("palette.groups.actions"),
      label: a.label,
      hint: a.hint || "",
      search: `${a.label} ${a.keywords || ""}`.toLowerCase(),
      run: a.run,
    }));

    return [...projectItems, ...sectionItems, ...actionItems];
  }

  function renderResults(query = "") {
    const q = query.trim().toLowerCase();

    if (q === "sudo hire ali") {
      resultsEl.innerHTML = `<button type="button" class="palette-item is-selected" data-easter="1"><span>🚀 sudo hire ali</span><span class="mono">ENTER</span></button>`;
      flatItems = [
        {
          run: () => {
            showToast(t("palette.easterEgg"));
            document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
          },
        },
      ];
      selectedIdx = 0;
      resultsEl.querySelector("[data-easter]")?.addEventListener("click", () => execute(0));
      return;
    }

    const catalog = buildCatalog();
    const matched = q ? catalog.filter((item) => item.search.includes(q)) : catalog;

    if (!matched.length) {
      resultsEl.innerHTML = `<p class="palette-group-title">${t("palette.empty")}</p>`;
      flatItems = [];
      return;
    }

    const grouped = new Map();
    matched.forEach((item) => {
      if (!grouped.has(item.group)) grouped.set(item.group, []);
      grouped.get(item.group).push(item);
    });

    flatItems = [];
    let html = "";
    grouped.forEach((items, groupName) => {
      html += `<div class="palette-group-title">${groupName}</div>`;
      items.forEach((item) => {
        const idx = flatItems.length;
        flatItems.push(item);
        html += `
          <button type="button" role="option" class="palette-item${idx === 0 ? " is-selected" : ""}" data-pidx="${idx}">
            <span>${item.label}</span>
            <span class="mono">${item.hint}</span>
          </button>
        `;
      });
    });

    selectedIdx = 0;
    resultsEl.innerHTML = html;
    resultsEl.querySelectorAll("[data-pidx]").forEach((btn) => {
      btn.addEventListener("click", () => execute(Number(btn.dataset.pidx)));
    });
  }

  function updateSelection() {
    resultsEl.querySelectorAll("[data-pidx]").forEach((btn) => {
      const active = Number(btn.dataset.pidx) === selectedIdx;
      btn.classList.toggle("is-selected", active);
      if (active) btn.scrollIntoView({ block: "nearest" });
    });
  }

  function execute(idx) {
    const item = flatItems[idx];
    if (!item) return;
    close();
    item.run();
  }

  function open() {
    modal.hidden = false;
    input.value = "";
    renderResults("");
    setTimeout(() => input.focus(), 10);
  }

  function close() {
    modal.hidden = true;
  }

  trigger?.addEventListener("click", open);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });

  input?.addEventListener("input", () => renderResults(input.value));

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (modal.hidden) open();
      else close();
      return;
    }

    if (modal.hidden) return;
    if (e.key === "Escape") {
      close();
    } else if (e.key === "ArrowDown" && flatItems.length) {
      e.preventDefault();
      selectedIdx = (selectedIdx + 1) % flatItems.length;
      updateSelection();
    } else if (e.key === "ArrowUp" && flatItems.length) {
      e.preventDefault();
      selectedIdx = (selectedIdx - 1 + flatItems.length) % flatItems.length;
      updateSelection();
    } else if (e.key === "Enter" && flatItems.length) {
      e.preventDefault();
      execute(selectedIdx);
    }
  });
}

const MODE_KEY = "az_portfolio_mode";

export function initMode(onChange) {
  const saved = localStorage.getItem(MODE_KEY);
  const initial = saved === "engineer" ? "engineer" : "recruiter";
  applyMode(initial);

  document.querySelectorAll("[data-mode-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.modeBtn;
      setMode(mode);
      onChange?.(mode);
    });
  });
}

export function setMode(mode) {
  localStorage.setItem(MODE_KEY, mode);
  applyMode(mode);
}

export function toggleMode() {
  const current = document.documentElement.dataset.mode || "recruiter";
  setMode(current === "recruiter" ? "engineer" : "recruiter");
}

function applyMode(mode) {
  document.documentElement.dataset.mode = mode;
  document.querySelectorAll("[data-mode-btn]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.modeBtn === mode);
    btn.setAttribute("aria-pressed", String(btn.dataset.modeBtn === mode));
  });
}

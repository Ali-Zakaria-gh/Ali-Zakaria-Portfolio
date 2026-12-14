const THEME_KEY = "az_portfolio_theme";

export function initTheme(onChange) {
  const btn = document.getElementById("theme-toggle");
  const saved = localStorage.getItem(THEME_KEY);
  const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
  const initial = saved || (prefersLight ? "light" : "dark");

  applyTheme(initial, btn);

  btn?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next, btn);
    onChange?.(next);
  });
}

export function toggleTheme() {
  document.getElementById("theme-toggle")?.click();
}

function applyTheme(theme, btn) {
  document.documentElement.dataset.theme = theme;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", theme === "dark" ? "#0B0D12" : "#F6F8FB");
  if (btn) btn.textContent = theme === "dark" ? "☀" : "☾";
}

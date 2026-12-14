const LANG_KEY = "az_portfolio_lang";

let dict = {};
let currentLang = "en";
const listeners = new Set();

export async function initI18n() {
  const res = await fetch("data/i18n.json");
  dict = await res.json();

  const saved = localStorage.getItem(LANG_KEY);
  currentLang = saved === "ar" ? "ar" : "en";
  applyLang(currentLang);

  const btn = document.getElementById("lang-toggle");
  btn?.addEventListener("click", () => {
    setLang(currentLang === "en" ? "ar" : "en");
  });
}

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = lang === "ar" ? "ar" : "en";
  localStorage.setItem(LANG_KEY, currentLang);
  applyLang(currentLang);
  listeners.forEach((cb) => cb(currentLang));
}

export function toggleLang() {
  setLang(currentLang === "en" ? "ar" : "en");
}

export function onLangChange(cb) {
  listeners.add(cb);
}

export function t(path) {
  const keys = path.split(".");
  let node = dict[currentLang] || dict.en;
  for (const k of keys) {
    if (node == null) return path;
    node = node[k];
  }
  return node ?? path;
}

export function pick(localized) {
  if (!localized) return "";
  if (typeof localized === "string") return localized;
  return localized[currentLang] || localized.en || "";
}

function applyLang(lang) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

  const btn = document.getElementById("lang-toggle");
  if (btn) btn.textContent = lang === "en" ? "AR" : "EN";

  const title = t("meta.title");
  if (typeof title === "string") document.title = title;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const val = t(el.dataset.i18n);
    if (typeof val === "string") el.textContent = val;
  });

  const paletteInput = document.getElementById("palette-input");
  if (paletteInput) paletteInput.placeholder = t("palette.placeholder");
}

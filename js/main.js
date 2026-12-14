import { CONFIG } from "./config.js";
import { initTheme, toggleTheme } from "./theme.js";
import { initMode, toggleMode } from "./mode.js";
import { initI18n, onLangChange, t, toggleLang } from "./i18n.js";
import { initReveal } from "./reveal.js";
import { initHeroCanvas } from "./hero-canvas.js";
import { initProjects } from "./projects.js";
import { initStack } from "./stack.js";
import { initPalette } from "./palette.js";
import { initGitHubStats } from "./github.js";
import { initGestureNav } from "./gesture.js";

function showToast(message) {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    showToast(text);
  }
}

function renderJourney() {
  const container = document.getElementById("journey-timeline");
  if (!container) return;
  const items = t("journey.items");
  if (!Array.isArray(items)) return;

  container.innerHTML = items
    .map(
      (item) => `
      <article class="timeline-item reveal is-visible">
        <span class="timeline-dot" aria-hidden="true"></span>
        <div class="timeline-period">${item.period}</div>
        <h3>${item.title}</h3>
        <div class="timeline-org">${item.org}</div>
        <p class="card-summary">${item.desc}</p>
      </article>
    `
    )
    .join("");
}

function initScrollSpy() {
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".nav-links .nav-link");
  if (!sections.length || !navLinks.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          navLinks.forEach((a) => {
            a.classList.toggle("is-active", a.getAttribute("href") === `#${id}`);
          });
        }
      });
    },
    { rootMargin: "-40% 0px -50% 0px" }
  );

  sections.forEach((s) => io.observe(s));
}

function initMobileMenu() {
  const btn = document.getElementById("mobile-menu-btn");
  const drawer = document.getElementById("mobile-drawer");
  if (!btn || !drawer) return;

  const toggle = () => {
    const open = !drawer.classList.contains("is-open");
    drawer.classList.toggle("is-open", open);
    drawer.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  };

  btn.addEventListener("click", toggle);
  drawer.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => {
      drawer.classList.remove("is-open");
      drawer.hidden = true;
      btn.setAttribute("aria-expanded", "false");
    });
  });
}

function bindConfigLinks() {
  document.getElementById("footer-year").textContent = String(new Date().getFullYear());
  document.getElementById("hero-github")?.setAttribute("href", CONFIG.GITHUB_URL);
  document.getElementById("hero-cv")?.setAttribute("href", CONFIG.CV_PATH);
  document.getElementById("contact-github")?.setAttribute("href", CONFIG.GITHUB_URL);
  document.getElementById("contact-linkedin")?.setAttribute("href", CONFIG.LINKEDIN_URL);
  const emailText = document.getElementById("contact-email-text");
  if (emailText) emailText.textContent = CONFIG.EMAIL;
  document.getElementById("mailto-link")?.setAttribute("href", `mailto:${CONFIG.EMAIL}`);
  const phoneText = document.getElementById("contact-phone-text");
  if (phoneText) phoneText.textContent = CONFIG.PHONE;

  document.getElementById("copy-email-btn")?.addEventListener("click", () => {
    copyText(CONFIG.EMAIL, t("contact.copied"));
  });
  document.getElementById("copy-phone-btn")?.addEventListener("click", () => {
    copyText(CONFIG.PHONE, t("contact.copied"));
  });
}

async function bootstrap() {
  initTheme();
  initMode();
  bindConfigLinks();
  initMobileMenu();
  await initI18n();

  const res = await fetch("data/projects.json");
  const projects = await res.json();

  let stackApi = null;
  const projectsApi = initProjects(projects, {
    showToast,
    onClearSkill: () => stackApi?.clearActive(),
  });

  stackApi = await initStack(projects, {
    onHoverSkill: (skill) => projectsApi.highlightSkill(skill),
    onSelectSkill: (skill) => projectsApi.filterBySkill(skill),
  });

  renderJourney();
  initScrollSpy();
  initHeroCanvas();
  initReveal();
  initGitHubStats();

  const gestureApi = initGestureNav({
    onWaveContact: () => copyText(CONFIG.EMAIL, t("contact.waveGreeting")),
    showToast,
  });

  initPalette({
    projects,
    openProject: (slug) => projectsApi.openProject(slug),
    showToast,
    actions: [
      { label: "Toggle Dark / Light Theme", hint: "Theme", keywords: "dark light theme", run: toggleTheme },
      { label: "Switch Language (EN / AR)", hint: "i18n", keywords: "arabic english language rtl", run: toggleLang },
      { label: "Toggle Recruiter / Engineer Mode", hint: "Mode", keywords: "recruiter engineer mode", run: toggleMode },
      { label: "Copy Email Address", hint: CONFIG.EMAIL, keywords: "email contact copy", run: () => copyText(CONFIG.EMAIL, t("contact.copied")) },
      { label: "Download CV (PDF)", hint: "CV", keywords: "cv resume pdf download", run: () => document.getElementById("hero-cv")?.click() },
      { label: "Open GitHub Profile", hint: "GitHub", keywords: "github code repos", run: () => window.open(CONFIG.GITHUB_URL, "_blank", "noopener") },
      { label: "Start Hand-Gesture Navigation ✋", hint: "AI", keywords: "hand gesture camera mediapipe", run: () => gestureApi.openConsent() },
    ],
  });

  onLangChange(() => {
    renderJourney();
    stackApi?.rerender();
    projectsApi.rerender();
  });
}

bootstrap();

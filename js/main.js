import { CONFIG } from "./config.js";
import { initTheme, toggleTheme } from "./theme.js";
import { initMode, setMode, toggleMode } from "./mode.js";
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
  setTimeout(() => el.remove(), 3800);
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
  const nowLabel = t("journey.nowBadge");
  if (!Array.isArray(items)) return;

  container.innerHTML = items
    .map(
      (item) => `
      <article class="timeline-item${item.current ? " is-current" : ""}">
        <span class="timeline-dot" aria-hidden="true"></span>
        <div class="timeline-period-row">
          <div class="timeline-period">${item.period}</div>
          ${item.current ? `<span class="timeline-now-badge">${nowLabel}</span>` : ""}
        </div>
        <h3>${item.title}</h3>
        <div class="timeline-org">${item.org}</div>
        <p class="card-summary">${item.desc}</p>
      </article>
    `
    )
    .join("");
}

/**
 * Accurate ScrollSpy: highlights NO nav link while in the Hero,
 * and highlights the exact section currently in view.
 */
function initScrollSpy() {
  const sections = Array.from(document.querySelectorAll("main section[id]"));
  const navLinks = Array.from(document.querySelectorAll(".nav-links .nav-link"));
  if (!sections.length || !navLinks.length) return;

  function update() {
    const scrollPos = window.scrollY + 140;
    const firstSectionTop = sections[0]?.offsetTop ?? 500;

    if (scrollPos < firstSectionTop) {
      navLinks.forEach((a) => a.classList.remove("is-active"));
      return;
    }

    let currentId = "";
    for (const sec of sections) {
      if (sec.offsetTop <= scrollPos) currentId = sec.id;
    }

    navLinks.forEach((a) => {
      a.classList.toggle("is-active", a.getAttribute("href") === `#${currentId}`);
    });
  }

  window.addEventListener("scroll", update, { passive: true });
  update();
}

function initImpactMetrics(projects) {
  const totalProjects = projects.length;
  const totalTests = projects.reduce((sum, p) => sum + (p.metrics?.tests || 0), 0);
  const totalAi = projects.filter((p) => p.metrics?.aiModels || p.metrics?.aiProject).length;
  const totalDomains = new Set(projects.flatMap((p) => p.category)).size + 1; // +1 for Security/OS depth

  const setTarget = (id, val) => {
    const el = document.getElementById(id);
    if (el) {
      el.dataset.countTarget = String(val);
      el.textContent = String(val);
    }
  };
  setTarget("metric-projects", totalProjects);
  setTarget("metric-tests", totalTests || 58);
  setTarget("metric-ai", totalAi || 2);
  setTarget("metric-domains", Math.min(totalDomains, 5));

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const grid = document.getElementById("impact-grid");
  if (!grid || prefersReduced || !("IntersectionObserver" in window)) return;

  const io = new IntersectionObserver(
    (entries) => {
      if (!entries[0]?.isIntersecting) return;
      io.disconnect();
      grid.querySelectorAll("[data-count-target]").forEach((el) => {
        const target = Number(el.dataset.countTarget);
        const start = performance.now();
        const duration = 650;
        const step = (now) => {
          const p = Math.min((now - start) / duration, 1);
          el.textContent = String(Math.round(target * p));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    },
    { threshold: 0.3 }
  );
  io.observe(grid);
}

function initTypingLabel() {
  const el = document.getElementById("ai-typing-label");
  if (!el) return;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fullText = "detected: Ali Zakaria · conf 0.998";
  if (prefersReduced) {
    el.textContent = fullText;
    return;
  }
  el.textContent = "";
  let i = 0;
  const timer = setInterval(() => {
    el.textContent += fullText[i++];
    if (i >= fullText.length) clearInterval(timer);
  }, 24);
}

function initVisitorSelector() {
  const pills = document.querySelectorAll("[data-visitor]");
  const syncPills = (activeVal) => {
    pills.forEach((b) => b.classList.toggle("is-active", b.dataset.visitor === activeVal));
  };

  syncPills(document.documentElement.dataset.mode || "recruiter");

  pills.forEach((btn) => {
    btn.addEventListener("click", () => {
      const role = btn.dataset.visitor;
      syncPills(role);
      if (role === "engineer") {
        setMode("engineer");
      } else if (role === "recruiter") {
        setMode("recruiter");
      } else if (role === "curious") {
        setMode("recruiter");
        showToast(t("hero.curiousHint"));
        document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" });
        document.querySelectorAll(".project-card").forEach((card) => {
          card.classList.remove("is-curious-pulse");
          if (card.querySelector(".badge-interactive")) {
            void card.offsetWidth;
            card.classList.add("is-curious-pulse");
          }
        });
      }
    });
  });

  // Sync back when navbar Recruiter/Engineer toggle is clicked
  document.querySelectorAll("[data-mode-btn]").forEach((navBtn) => {
    navBtn.addEventListener("click", () => syncPills(navBtn.dataset.modeBtn));
  });
}

function initFirstVisitTip() {
  const KEY = "az_seen_ctrlk_tip";
  if (window.innerWidth <= 900 || localStorage.getItem(KEY)) return;
  setTimeout(() => {
    if (!localStorage.getItem(KEY)) {
      localStorage.setItem(KEY, "1");
      showToast(t("palette.firstVisitTip"));
    }
  }, 4000);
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

  document.getElementById("copy-email-btn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    copyText(CONFIG.EMAIL, t("contact.copied"));
  });

  document.getElementById("contact-email-card")?.addEventListener("click", (e) => {
    if (e.target.closest("button") || e.target.closest("a")) return;
    window.location.href = `mailto:${CONFIG.EMAIL}`;
  });

  document.getElementById("back-to-top-btn")?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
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

  initImpactMetrics(projects);
  initTypingLabel();
  initVisitorSelector();
  renderJourney();
  initScrollSpy();
  initHeroCanvas(projects, stackApi.skillsList);
  initReveal();
  initGitHubStats();
  initFirstVisitTip();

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

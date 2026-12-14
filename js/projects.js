import { pick, t } from "./i18n.js";
import { mountPlayfairDemo } from "./demos/playfair.js";
import { mountDeadlockDemo } from "./demos/deadlock.js";
import { mountSignDemo } from "./demos/sign.js";

const DEMO_MOUNTERS = {
  playfair: mountPlayfairDemo,
  deadlock: mountDeadlockDemo,
  sign: mountSignDemo,
};

export function initProjects(projects, { showToast, onClearSkill }) {
  let activeCategory = "All";
  let activeSkill = null;
  let openProject = null;
  const activeDemos = new Map();

  // Lightbox state
  let lbImages = [];
  let lbIdx = 0;
  let touchStartX = 0;

  const filterBar = document.getElementById("filter-bar");
  const grid = document.getElementById("projects-grid");
  const skillBanner = document.getElementById("active-skill-banner");
  const skillNameEl = document.getElementById("active-skill-name");
  const clearSkillBtn = document.getElementById("clear-skill-btn");

  const modal = document.getElementById("project-modal");
  const modalDialog = modal?.querySelector(".modal-dialog");
  const modalTitle = document.getElementById("modal-project-title");
  const modalTech = document.getElementById("modal-project-tech");
  const modalBody = document.getElementById("modal-project-body");
  const modalCloseBtn = document.getElementById("modal-close-btn");

  const lightbox = document.getElementById("lightbox-modal");
  const lbImg = document.getElementById("lightbox-img");
  const lbSpinner = document.getElementById("lightbox-spinner");
  const lbCounter = document.getElementById("lightbox-counter");
  const lbCaption = document.getElementById("lightbox-caption");
  const lbPrevBtn = document.getElementById("lightbox-prev");
  const lbNextBtn = document.getElementById("lightbox-next");

  const categories = ["All", ...new Set(projects.flatMap((p) => p.category))];

  function cleanupDemos() {
    activeDemos.forEach((destroy) => destroy());
    activeDemos.clear();
  }

  function renderFilters() {
    filterBar.innerHTML = categories
      .map((cat) => {
        const label = cat === "All" ? t("projects.all") : cat;
        const active = cat === activeCategory ? " is-active" : "";
        return `<button type="button" role="tab" aria-selected="${cat === activeCategory}" class="filter-btn${active}" data-cat="${cat}">${label}</button>`;
      })
      .join("");

    filterBar.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCategory = btn.dataset.cat;
        renderFilters();
        renderCards();
      });
    });
  }

  function getFilteredProjects() {
    return projects.filter((p) => {
      const catOk = activeCategory === "All" || p.category.includes(activeCategory);
      const skillOk = !activeSkill || p.tech.includes(activeSkill);
      return catOk && skillOk;
    });
  }

  function renderCards() {
    cleanupDemos();
    const list = getFilteredProjects();

    if (activeSkill) {
      skillBanner.hidden = false;
      skillNameEl.textContent = activeSkill;
    } else {
      skillBanner.hidden = true;
    }

    if (!list.length) {
      grid.innerHTML = `<p class="section-subtitle">${t("projects.empty")}</p>`;
      return;
    }

    grid.innerHTML = list
      .map((p) => {
        const chips = p.tech.slice(0, 5).map((s) => `<span class="chip">${s}</span>`).join("");
        const interactiveBadge = p.interactive
          ? `<span class="badge-interactive">⚡ ${t("projects.interactiveBadge")}</span>`
          : p.badge
          ? `<span class="badge-interactive">🤖 ${p.badge}</span>`
          : "";
        const hasTry = Boolean(p.interactive);
        const hasLive = Boolean(p.live);
        const singlePrimary = (hasTry && !hasLive) || (!hasTry && hasLive);
        const primarySpan = singlePrimary ? " span-full" : "";

        const tryBtn = hasTry
          ? `<button type="button" class="btn btn-accent-outline${primarySpan}" data-try-demo="${p.slug}">⚡ ${t("projects.tryIt")}</button>`
          : "";
        const liveBtn = hasLive
          ? `<a href="${p.live}" target="_blank" rel="noopener noreferrer" class="btn btn-primary${primarySpan}">${t("projects.live")} ↗</a>`
          : "";
        const primaryRow = hasTry || hasLive
          ? `<div class="card-actions-row">${tryBtn}${liveBtn}</div>`
          : "";
        const archLine = p.architecture?.length
          ? `<div class="card-arch-line engineer-only">${p.architecture.join(" → ")}</div>`
          : "";

        return `
          <article class="project-card" data-slug="${p.slug}" data-tech="${p.tech.join(",")}"${p.preview ? ` data-preview="${p.preview}"` : ""}>
            <div class="card-media" data-open-modal="${p.slug}" tabindex="0" role="button" aria-label="${p.title} case study">
              <img src="${p.cover}" alt="${p.title} preview" width="640" height="360" loading="lazy" decoding="async">
              ${interactiveBadge}
            </div>
            <div class="card-body">
              <div class="card-title-row">
                <h3 class="card-title" data-open-modal="${p.slug}">${p.title}</h3>
              </div>
              <p class="card-summary">${pick(p.summary)}</p>
              ${archLine}
              <div class="card-tech">${chips}</div>
              <div class="mini-demo-slot" data-demo-slot="${p.slug}" hidden></div>
              <div class="card-actions-grid">
                ${primaryRow}
                <div class="card-actions-row">
                  <a href="${p.github}" target="_blank" rel="noopener noreferrer" class="btn">${t("projects.github")}</a>
                  <button type="button" class="btn btn-ghost" data-open-modal="${p.slug}">${t("projects.details")}</button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    grid.querySelectorAll("[data-open-modal]").forEach((el) => {
      const open = () => openModalBySlug(el.dataset.openModal);
      el.addEventListener("click", open);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });

    grid.querySelectorAll("[data-try-demo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.dataset.tryDemo;
        const proj = projects.find((x) => x.slug === slug);
        const slot = grid.querySelector(`[data-demo-slot="${slug}"]`);
        if (!proj || !slot) return;

        if (activeDemos.has(slug)) {
          activeDemos.get(slug)();
          activeDemos.delete(slug);
          slot.hidden = true;
          btn.textContent = `⚡ ${t("projects.tryIt")}`;
        } else {
          const mounter = DEMO_MOUNTERS[proj.interactive];
          if (!mounter) return;
          slot.hidden = false;
          activeDemos.set(slug, mounter(slot));
          btn.textContent = `✕ ${t("projects.closeDemo")}`;
        }
      });
    });

    bindVideoPreviews();
  }

  function bindVideoPreviews() {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const previewCards = Array.from(grid.querySelectorAll(".project-card[data-preview]"));
    if (!previewCards.length) return;

    const startPreview = (card) => {
      const media = card.querySelector(".card-media");
      const img = media?.querySelector("img");
      if (!media || !img) return;
      let vid = media.querySelector("video");
      if (!vid) {
        vid = document.createElement("video");
        vid.src = card.dataset.preview;
        vid.muted = true;
        vid.loop = true;
        vid.playsInline = true;
        vid.preload = "metadata";
        vid.style.position = "absolute";
        vid.style.inset = "0";
        media.insertBefore(vid, media.querySelector(".badge-interactive"));
      }
      vid.hidden = false;
      vid.play().catch(() => {});
    };

    const stopPreview = (card) => {
      const vid = card.querySelector(".card-media video");
      if (vid) {
        vid.pause();
        vid.hidden = true;
      }
    };

    // Desktop hover
    previewCards.forEach((card) => {
      card.addEventListener("mouseenter", () => startPreview(card));
      card.addEventListener("mouseleave", () => stopPreview(card));
    });

    // Mobile centered-in-viewport autoplay
    if (window.innerWidth <= 900 && "IntersectionObserver" in window) {
      const mobIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) startPreview(entry.target);
            else stopPreview(entry.target);
          });
        },
        { rootMargin: "-25% 0px -25% 0px", threshold: 0.45 }
      );
      previewCards.forEach((c) => mobIo.observe(c));
    }
  }

  function openModalBySlug(slug, updateHash = true) {
    const p = projects.find((x) => x.slug === slug);
    if (!p) return;
    openProject = p;

    modalTitle.textContent = p.title;
    modalTech.innerHTML = p.tech.map((s) => `<span class="chip">${s}</span>`).join("");

    const archHtml = p.architecture?.length
      ? `<div class="arch-flow">${p.architecture
          .map((n, i) => `<span class="arch-node">${n}</span>${i < p.architecture.length - 1 ? '<span class="arch-arrow">→</span>' : ""}`)
          .join("")}</div>`
      : "";

    const challengesHtml = p.challenges?.length
      ? `<ul class="modal-list">${p.challenges.map((c) => `<li>${pick(c)}</li>`).join("")}</ul>`
      : "";

    const featuresHtml = p.features?.length
      ? `<ul class="modal-list">${p.features.map((f) => `<li>${pick(f)}</li>`).join("")}</ul>`
      : "";

    const galleryHtml = p.gallery?.length
      ? `<div class="modal-section" id="modal-gallery-section"><h3>${t("projects.modal.gallery")}</h3><div class="modal-gallery">${p.gallery
          .map((src, i) => `<button type="button" class="gallery-thumb" data-lb-src="${src}" aria-label="View screenshot ${i + 1}"><img src="${src}" alt="${p.title} screenshot ${i + 1}" decoding="async"></button>`)
          .join("")}</div></div>`
      : "";

    const codeHtml = p.codeSnippet?.code
      ? `<pre class="code-block"><code>${escapeHtml(p.codeSnippet.code)}</code></pre>`
      : "";

    modalBody.innerHTML = `
      <div class="modal-section">
        <h3>${t("projects.modal.problem")}</h3>
        <p>${pick(p.problem)}</p>
      </div>
      <div class="modal-section">
        <h3>${t("projects.modal.solution")}</h3>
        <p>${pick(p.solution)}</p>
      </div>
      <div class="modal-section">
        <h3>${t("projects.modal.role")}</h3>
        <p>${pick(p.role)}</p>
      </div>
      ${archHtml ? `<div class="modal-section engineer-only"><h3>${t("projects.modal.architecture")}</h3>${archHtml}</div>` : ""}
      ${challengesHtml ? `<div class="modal-section engineer-only"><h3>${t("projects.modal.challenges")}</h3>${challengesHtml}</div>` : ""}
      ${codeHtml ? `<div class="modal-section engineer-only"><h3>${t("projects.modal.code")}</h3>${codeHtml}</div>` : ""}
      ${featuresHtml ? `<div class="modal-section"><h3>${t("projects.modal.features")}</h3>${featuresHtml}</div>` : ""}
      ${galleryHtml}
      <div class="modal-section">
        <h3>${t("projects.modal.links")}</h3>
        <div class="card-actions">
          <a href="${p.github}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary">${t("projects.github")} ↗</a>
          ${p.live ? `<a href="${p.live}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">${t("projects.live")} ↗</a>` : ""}
          <button type="button" class="btn btn-sm btn-ghost" id="copy-project-link-btn">${t("projects.modal.copyLink")}</button>
        </div>
      </div>
    `;

    // Never render a broken thumbnail; hide Screenshots section if none remain
    const gallerySection = modalBody.querySelector("#modal-gallery-section");
    modalBody.querySelectorAll(".gallery-thumb").forEach((btn) => {
      const img = btn.querySelector("img");
      img?.addEventListener("error", () => {
        btn.remove();
        if (gallerySection && !gallerySection.querySelector(".gallery-thumb")) {
          gallerySection.hidden = true;
        }
      });
      btn.addEventListener("click", () => {
        const validSrcs = Array.from(modalBody.querySelectorAll(".gallery-thumb")).map((b) => b.dataset.lbSrc);
        const clickedIdx = Math.max(0, validSrcs.indexOf(btn.dataset.lbSrc));
        openLightbox(validSrcs, clickedIdx, p.title);
      });
    });

    modalBody.querySelector("#copy-project-link-btn")?.addEventListener("click", async () => {
      const shareUrl = `${window.location.origin}${window.location.pathname}#project/${p.slug}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast(t("projects.modal.linkCopied"));
      } catch {
        showToast(shareUrl);
      }
    });

    modal.hidden = false;
    document.body.classList.add("modal-open");
    modalDialog?.focus();
    if (updateHash && window.location.hash !== `#project/${p.slug}`) {
      history.pushState(null, "", `#project/${p.slug}`);
    }
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    openProject = null;
    document.body.classList.remove("modal-open");
    if (window.location.hash.startsWith("#project/")) {
      history.pushState(null, "", window.location.pathname);
    }
  }

  function openLightbox(images, index, title) {
    if (!images.length) return;
    lbImages = images;
    lbIdx = index;
    const single = images.length <= 1;
    if (lbPrevBtn) lbPrevBtn.hidden = single;
    if (lbNextBtn) lbNextBtn.hidden = single;
    lightbox.hidden = false;
    updateLightbox(title);
  }

  function updateLightbox(title = "") {
    if (!lbImages.length) return;
    lbImg.classList.add("is-loading");
    if (lbSpinner) lbSpinner.hidden = false;

    const targetSrc = lbImages[lbIdx];
    const finish = () => {
      lbImg.classList.remove("is-loading");
      if (lbSpinner) lbSpinner.hidden = true;
    };

    lbImg.onload = finish;
    lbImg.onerror = finish;
    lbImg.src = targetSrc;
    lbImg.alt = `${title} screenshot ${lbIdx + 1}`;
    if (lbImg.complete && lbImg.naturalWidth > 0) finish();

    lbCounter.textContent = `${lbIdx + 1} / ${lbImages.length}`;
    if (lbCaption) lbCaption.textContent = title;
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lbImg.src = "";
  }

  function stepLightbox(delta) {
    if (lbImages.length <= 1) return;
    lbIdx = (lbIdx + delta + lbImages.length) % lbImages.length;
    updateLightbox(openProject?.title || "");
  }

  modalCloseBtn?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  document.getElementById("lightbox-close")?.addEventListener("click", closeLightbox);
  lbPrevBtn?.addEventListener("click", () => stepLightbox(-1));
  lbNextBtn?.addEventListener("click", () => stepLightbox(1));
  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  lightbox?.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].screenX;
  });
  lightbox?.addEventListener("touchend", (e) => {
    const diff = e.changedTouches[0].screenX - touchStartX;
    if (Math.abs(diff) > 40) {
      const isRtl = document.documentElement.dir === "rtl";
      stepLightbox((diff > 0) !== isRtl ? -1 : 1);
    }
  });

  // Focus trap & keyboard handling for modal & lightbox
  document.addEventListener("keydown", (e) => {
    if (!lightbox.hidden) {
      const isRtl = document.documentElement.dir === "rtl";
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(isRtl ? 1 : -1);
      if (e.key === "ArrowRight") stepLightbox(isRtl ? -1 : 1);
      return;
    }

    if (!modal.hidden) {
      if (e.key === "Escape") {
        closeModal();
        return;
      }
      if (e.key === "Tab") {
        const focusable = modalDialog.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  });

  clearSkillBtn?.addEventListener("click", () => {
    activeSkill = null;
    onClearSkill?.();
    renderCards();
  });

  // Deep link handler
  function checkHash() {
    const m = window.location.hash.match(/^#project\/([a-z0-9-]+)$/i);
    if (m) openModalBySlug(m[1], false);
  }
  window.addEventListener("hashchange", checkHash);

  renderFilters();
  renderCards();
  checkHash();

  return {
    highlightSkill(skill) {
      grid.querySelectorAll(".project-card").forEach((card) => {
        if (!skill) {
          card.classList.remove("is-dimmed", "is-highlighted");
          return;
        }
        const techs = (card.dataset.tech || "").split(",");
        if (techs.includes(skill)) {
          card.classList.add("is-highlighted");
          card.classList.remove("is-dimmed");
        } else {
          card.classList.add("is-dimmed");
          card.classList.remove("is-highlighted");
        }
      });
    },
    filterBySkill(skill) {
      activeSkill = skill;
      activeCategory = "All";
      renderFilters();
      renderCards();
      if (skill) {
        document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" });
      }
    },
    openProject: openModalBySlug,
    rerender() {
      renderFilters();
      renderCards();
      if (openProject) openModalBySlug(openProject.slug, false);
    },
  };
}

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

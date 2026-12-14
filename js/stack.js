import { pick } from "./i18n.js";

let skillsData = null;
let activeSkill = null;

export async function initStack(projects, { onHoverSkill, onSelectSkill }) {
  const res = await fetch("data/skills.json");
  skillsData = await res.json();

  function render() {
    const grid = document.getElementById("stack-grid");
    if (!grid || !skillsData) return;

    grid.innerHTML = skillsData.groups
      .map((group) => {
        const chips = group.skills
          .map((skill) => {
            const count = projects.filter((p) => p.tech.includes(skill)).length;
            const activeCls = activeSkill === skill ? " is-active" : "";
            return `
              <button type="button" class="chip chip-interactive${activeCls}" data-skill="${skill}">
                <span>${skill}</span>
                <span class="chip-count">${count}</span>
              </button>
            `;
          })
          .join("");
        return `
          <div class="stack-card reveal is-visible">
            <h3>${pick(group.label)}</h3>
            <div class="stack-chips">${chips}</div>
          </div>
        `;
      })
      .join("");

    grid.querySelectorAll("[data-skill]").forEach((btn) => {
      const skill = btn.dataset.skill;
      btn.addEventListener("mouseenter", () => onHoverSkill(skill));
      btn.addEventListener("mouseleave", () => onHoverSkill(null));
      btn.addEventListener("focus", () => onHoverSkill(skill));
      btn.addEventListener("blur", () => onHoverSkill(null));
      btn.addEventListener("click", () => {
        activeSkill = activeSkill === skill ? null : skill;
        render();
        onSelectSkill(activeSkill);
      });
    });
  }

  render();

  return {
    rerender: render,
    clearActive() {
      activeSkill = null;
      render();
    },
  };
}

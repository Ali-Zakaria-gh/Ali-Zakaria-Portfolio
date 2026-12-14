import { pick, t } from "./i18n.js";

let skillsData = null;
let activeSkill = null;

export async function initStack(projects, { onHoverSkill, onSelectSkill }) {
  const res = await fetch("data/skills.json");
  skillsData = await res.json();

  function render() {
    const grid = document.getElementById("stack-grid");
    if (!grid || !skillsData) return;

    const tooltipTpl = t("stack.usedIn");

    grid.innerHTML = skillsData.groups
      .map((group) => {
        const chips = group.skills
          .map((skill) => {
            const count = projects.filter((p) => p.tech.includes(skill)).length;
            const activeCls = activeSkill === skill ? " is-active" : "";
            const tooltip = typeof tooltipTpl === "string" ? tooltipTpl.replace("{n}", String(count)) : `Used in ${count} projects`;
            return `
              <button type="button" class="chip chip-interactive${activeCls}" dir="ltr" data-skill="${skill}" data-tooltip="${tooltip}" aria-label="${skill} — ${tooltip}">
                <span>${skill}</span>
              </button>
            `;
          })
          .join("");
        return `
          <div class="stack-card">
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

  const flatSkills = skillsData.groups.flatMap((g) => g.skills);

  return {
    skillsList: flatSkills,
    rerender: render,
    clearActive() {
      activeSkill = null;
      render();
    },
  };
}

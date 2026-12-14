# Ali Zakaria — Interactive Software Engineering Portfolio

**Live Portfolio:** [https://ali-zakaria-gh.github.io/Ali-Zakaria-Portfolio/](https://ali-zakaria-gh.github.io/Ali-Zakaria-Portfolio/)

> **"Don't read my portfolio. Run it."**

A zero-dependency personal portfolio built with **pure HTML5, CSS3, and Vanilla JavaScript (ES Modules)** — engineered to deploy directly to **GitHub Pages** at `https://ali-zakaria-gh.github.io/`.

---

## Signature Features

- **✋ Hand-Gesture Navigation (`js/gesture.js`):** Lazy-loaded **MediaPipe Hand Landmarker** running 100% locally in the browser (no video ever uploaded). Supports smoothed index-finger cursor, pinch-to-click, open-palm scroll, wave-to-copy email in Contact, and fist-hold exit.
- **⚡ Live Interactive Mini-Demos (`js/demos/`):**
  - **Playfair Cipher:** Live 5×5 key matrix with animated Step/Play digraph encryption.
  - **Deadlock Simulation:** Interactive SVG Resource Allocation Graph with circular-wait detection and resource-ordering prevention.
  - **Hand-Sign Recognition (CafeSign AI):** Reuses the lazy-loaded MediaPipe engine to classify static hand signs locally.
- **👔 Recruiter / 🧑‍💻 Engineer Reading Mode (`js/mode.js`):** Instant CSS-driven toggle switching between concise executive summaries and deep architecture/challenges/code highlights.
- **⌘K Command Palette (`js/palette.js`):** Fuzzy search across projects, tech stack, sections, and actions (try typing `sudo hire ali`).
- **🔗 Interactive Tech Stack (`js/stack.js`):** Hover any skill to highlight matching projects; click to filter.
- **🌐 Bilingual EN / AR + RTL (`js/i18n.js`):** Seamless English/Arabic switching with logical CSS mirroring and persistent preferences.
- **📊 Live GitHub Telemetry (`js/github.js`):** Public GitHub API stats cached in `localStorage` for 6 hours.

---

## How to Run Locally

Because the site uses ES Modules (`type="module"`), serve it over any local static HTTP server:

```bash
# Option 1: Python
python -m http.server 8000

# Option 2: VS Code Live Server extension
# Right-click index.html -> Open with Live Server
```
Then open `http://localhost:8000`.

---

## How to Add a New Project

You only need to edit **`data/projects.json`** — no HTML or JS changes required:

1. Place your project cover image in `assets/img/projects/<your-slug>/`.
2. Append a new JSON object to `data/projects.json` following the existing schema (`slug`, `title`, `category`, `summary`, `problem`, `solution`, `role`, `challenges`, `features`, `architecture`, `codeSnippet`, `tech`, `cover`, `gallery`, `github`, `live`, `interactive`).

---

## Customization

- **Personal links & GitHub username:** Edit `js/config.js` (`GITHUB_USERNAME`, `LINKEDIN_URL`, `EMAIL`, `PHONE`, `CV_PATH`, `SITE_URL`).
- **Replace CV:** Overwrite `assets/cv/Ali-Zakaria-CV.pdf` with your updated resume.
- **Edit UI copy / Arabic translations:** Update `data/i18n.json`.

---

## Deploy to GitHub Pages

1. Create a public repository named **`Ali-Zakaria-gh.github.io`** (matching your GitHub username).
2. Push this folder to the `main` branch.
3. Open **Settings → Pages** → set Source to **Deploy from a branch** (`main` / `/ (root)`) and click **Save**.
4. Your portfolio will be live at **`https://ali-zakaria-gh.github.io/`**.

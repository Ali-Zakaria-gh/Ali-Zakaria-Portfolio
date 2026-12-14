import { CONFIG } from "./config.js";

const CACHE_KEY = "az_github_stats_v1";
const TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export async function initGitHubStats() {
  const reposEl = document.getElementById("stat-repos");
  const starsEl = document.getElementById("stat-stars");
  const langsEl = document.getElementById("stat-langs");
  const latestEl = document.getElementById("stat-latest");

  const render = (data) => {
    if (reposEl) reposEl.textContent = String(data.publicRepos ?? "9+");
    if (starsEl) starsEl.textContent = String(data.totalStars ?? 0);
    if (langsEl) langsEl.textContent = data.topLangs || "C#, Python, PHP, Java, JS";
    if (latestEl) latestEl.textContent = data.latestRepo || "Ali-Zakaria-gh";
  };

  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    if (cached && Date.now() - cached.ts < TTL_MS) {
      render(cached.data);
      return;
    }
  } catch {
    // ignore storage errors
  }

  try {
    const userRes = await fetch(`https://api.github.com/users/${CONFIG.GITHUB_USERNAME}`);
    if (!userRes.ok) throw new Error("GitHub user fetch failed");
    const user = await userRes.json();

    const reposRes = await fetch(`https://api.github.com/users/${CONFIG.GITHUB_USERNAME}/repos?per_page=100&sort=pushed`);
    if (!reposRes.ok) throw new Error("GitHub repos fetch failed");
    const repos = await reposRes.json();

    const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
    const langCounts = {};
    repos.forEach((r) => {
      if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
    });
    const topLangs = Object.entries(langCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([l]) => l)
      .join(" · ");

    const data = {
      publicRepos: user.public_repos,
      totalStars,
      topLangs: topLangs || "JS · PHP · Python · Java",
      latestRepo: repos[0]?.name || "—",
    };

    localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
    render(data);
  } catch {
    render({
      publicRepos: "9+",
      totalStars: "—",
      topLangs: "ASP.NET · Django · PHP · Java · JS",
      latestRepo: "github.com/" + CONFIG.GITHUB_USERNAME,
    });
  }
}

// Copies the Inhance Digital and Spinifex Group projects (plus EXTRA) from the portfolio into data/projects.json, with their
// posters, preview clips and gallery images. Run from the site folder after changing the portfolio's projects:
//   node --experimental-strip-types --no-warnings tools/export-projects.mjs && node tools/build.mjs
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const PORTFOLIO = new URL("../../Portfolio/", import.meta.url);
const SITE = new URL("../", import.meta.url);
const COMPANIES = ["Inhance Digital", "Spinifex Group"];
// Other projects to include by slug. Teresa, 2026-12-02: "make sure to include OLG as the top 3". (The Snapchat AI
// Photo Booth was added, then removed at her request the same day.)
const EXTRA = ["olg-dream-generator", "glossi-virtual-photo-studio"]; // Glossi: "for 3D work" (Teresa, 2026-12-02)
// Projects to leave out. Teresa, 2026-12-02: "Remove the agency website from here. It's unrelated."
const EXCLUDE = ["inhance-website"];

const { projects } = await import(new URL("src/content/projects.ts", PORTFOLIO).href);
const out = projects
  .filter((p) => (COMPANIES.includes(p.madeAt) || EXTRA.includes(p.slug)) && !EXCLUDE.includes(p.slug))
  .map((p) => ({
    slug: p.slug, client: p.client, title: p.title, madeAt: p.madeAt, summary: p.summary, role: p.role,
    platform: p.platform, tech: p.tech, challengeTitle: p.challengeTitle, challenge: p.challenge, built: p.built,
    howItWorks: p.howItWorks, results: p.results, award: p.award, quote: p.quote, credit: p.credit, links: p.links,
    poster: p.media.poster, preview: p.media.preview, vimeo: p.media.vimeo, youtube: p.media.youtube,
    videoTitle: p.media.videoTitle, videoAspect: p.media.videoAspect, images: p.media.images || [],
  }));

let files = 0;
const copy = (path) => {
  if (!path) return;
  const to = new URL("." + path, SITE);
  mkdirSync(dirname(to.pathname), { recursive: true });
  copyFileSync(new URL("public" + path, PORTFOLIO), to);
  files++;
};
for (const p of out) {
  copy(p.poster);
  copy(p.preview);
  for (const item of p.images) {
    if (typeof item === "string") copy(item);
    else { copy(item.src); copy(item.poster); }
  }
}
writeFileSync(new URL("data/projects.json", SITE), JSON.stringify(out, null, 1));
console.log(`data/projects.json: ${out.length} projects; ${files} media files copied`);

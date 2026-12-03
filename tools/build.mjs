// Builds index.html from the bio text below and data/projects.json (exported from the portfolio's
// src/content/projects.ts). Run from the site folder:  node tools/build.mjs
// No em dashes or en dashes anywhere in the copy (Teresa's rule).
import { readFileSync, writeFileSync, statSync } from "node:fs";

const SITE = "https://roots.alohateresa.com";
const PORTFOLIO = "https://portfolio.alohateresa.com";
const projects = JSON.parse(readFileSync(new URL("../data/projects.json", import.meta.url), "utf8"));

const esc = (s) =>
  String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const words = (paras) => paras.join(" ").split(/\s+/).filter(Boolean).length;
const kb = (path) => {
  const b = statSync(new URL("../" + path, import.meta.url)).size;
  return b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : Math.round(b / 1e3) + " KB";
};

// Width and height of a JPEG or PNG, read from its header, so gallery images reserve their space.
const imageSize = (path) => {
  const buf = readFileSync(new URL("../" + path.replace(/^\//, ""), import.meta.url));
  if (buf[0] === 0x89 && buf[1] === 0x50) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    // SOF0 to SOF15 carry the size, except DHT (C4), JPG (C8) and DAC (CC).
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
    }
    i += 2 + len;
  }
  throw new Error("No image size found in " + path);
};

// The bio is third person so it can be pasted straight into a proposal or an introduction.
// Teresa, 2026-12-02, chose "10+ years in software and nearly 8 years of interactive, 3D and VR work" as the accurate
// count: Inhance Digital Nov 2015 to Nov 2019 (4 yrs), Spinifex Group Nov 2019 to Jan 2022 (2 yrs 2 mos), Glossi
// Jul 2023 to Oct 2024 (Unreal Engine 3D, 1 yr 3 mos) and OLG Mar to Jul 2026 = about 7 years 9 months (Dec 2026).
// Not "10+ years" of it: Olive AI and Bison (2022 to 2023) and Stride (2025 on) weren't interactive or 3D work.
// Teresa, 2026-12-02: no "experiential agencies Inhance Digital and Spinifex Group" line: "we're trying to speak as a
// group with Tilted Windmill".
// Teresa, 2026-12-02: "I feel like it should open with my experience", then "The blurb is really long... we should
// condense it." Experience first, then Hawaiʻi, then mentoring and leadership.
const BIO_FULL = [
  "Teresa Nededog brings 10+ years in software and nearly 8 years of interactive, 3D and VR work. She has built installations and VR and 3D experiences for Gulfstream, HARMAN, Cummins, and Andersen Windows, including a permanent installation for Gulfstream that she initiated. She has led an engineering team of 11 and served as acting Head of Technology for enterprise clients at Spinifex Group. She writes the documentation and product guides for the installations she builds, trains the presenters and staff who run them hands-on, and provides ongoing support for the permanent ones.",
  "A military dependent who finished high school in Hawaiʻi, Teresa graduated from McKinley High School in Honolulu, attended the University of Hawaiʻi at Mānoa with a McKinley Scholarship Fund award, and studied Computer Science at Hawaiʻi Pacific University. She trained at DevLeague, a Honolulu coding bootcamp, and won her first hackathon at Global Game Jam Honolulu.",
  "Since 2015 she has mentored Hawaiʻi's women and youth with the Kīhei-based Maui Economic Development Board's Women in Technology program, giving the keynote at the 2016 Hawaii STEM Conference on Maui and speaking to 7th and 8th grade girls at EXCITE Camp on Oʻahu. Committed to poverty alleviation and fighting addiction, she has given 200+ hours of community service as a Volunteer Ambassador for the Los Angeles Mission and teams up with River of Life Mission in Downtown Honolulu when visiting Hawaiʻi.",
];
const BIO_SHORT = [
  "Teresa Nededog brings 10+ years in software and nearly 8 years of interactive, 3D and VR work. A McKinley High School graduate, she attended the University of Hawaiʻi at Mānoa and studied Computer Science at Hawaiʻi Pacific University. Committed to community service, she has mentored Hawaiʻi's women and youth with the Maui Economic Development Board's Women in Technology program since 2015. She has given 200+ hours of community service as a Volunteer Ambassador for the Los Angeles Mission and teams up with River of Life Mission in Downtown Honolulu when visiting Hawaiʻi.",
];

// Teresa, 2026-12-02: River of Life Mission in Downtown Honolulu. The section is just the heading and media; the
// bio already says why she serves there (her call: "We already covered this up top"). "I don't get to go often because I don't live there
// but I am committed to poverty alleviation in my community", "And fighting drug abuse". Her own photo and clips:
// location data stripped, clips silent (other people's voices), nothing else changed.
const COMMUNITY_PHOTO = {
  file: "photos/teresa-nededog-river-of-life-mission-honolulu.jpg",
  w: 1351, h: 2400,
  alt: "Teresa with six members of the River of Life Mission team under a We Appreciate You banner",
  caption: "Teresa with the team at River of Life Mission in Downtown Honolulu.",
};
const COMMUNITY_CLIPS = [
  {
    file: "media/community/river-of-life-welcome.mp4",
    poster: "media/community/river-of-life-welcome.jpg",
    w: 1280, h: 720, secs: 7,
    alt: "The River of Life Mission welcome table",
    caption: "The welcome table at River of Life Mission.",
  },
  {
    file: "media/community/river-of-life-appreciation.mp4",
    poster: "media/community/river-of-life-appreciation.jpg",
    w: 720, h: 1280, secs: 14,
    alt: "People walking through a We Appreciate You archway at River of Life Mission",
    caption: "An appreciation day at River of Life Mission.",
  },
];

// Order (Teresa, 2026-12-02): the headshot, the 2016 Hawaii STEM Conference photos, then EXCITE Camp.
// The then-and-now pair sits with the EXCITE talk (Teresa: "the excite photos should all be together"). It belongs on
// this proposal page; it stays OFF her main portfolio ("We're leaving off the graduation photo from my portfolio").
const PHOTOS = [
  {
    file: "photos/teresa-nededog-headshot.jpg",
    w: 1600, h: 2400,
    alt: "Teresa Nededog smiling and playing a ukulele, with a plumeria in her hair",
    caption: "", // Teresa, 2026-12-03: no name under the headshot; the bio beside it names her.
    fit: true,
  },
  {
    file: "photos/teresa-nededog-hawaii-stem-conference-2016-keynote.jpg",
    w: 1280, h: 720,
    alt: "Teresa's title slide at the 2016 Hawaii STEM Conference, beside a photo of her speaking to a full ballroom",
    caption:
      "Teresa's keynote at the 2016 Hawaii STEM Conference on Maui, hosted by the Maui Economic Development Board's Women in Technology and STEMworks programs. Photos: Women in Technology Hawaii.",
  },
  {
    file: "photos/teresa-nededog-hawaii-stem-conference-2016-maui.jpg",
    w: 1099, h: 1920,
    alt: "Teresa smiling at the 2016 Hawaii STEM Conference, with a flower in her hair",
    caption: "Teresa at the 2016 Hawaii STEM Conference on Maui.",
  },
  {
    file: "photos/teresa-nededog-hawaii-stem-conference-2016-devleague.jpg",
    w: 1122, h: 1612,
    alt: "Teresa and two attendees, one in a DevLeague shirt, pointing at the camera at the 2016 Hawaii STEM Conference",
    caption: "Teresa with DevLeague at the 2016 Hawaii STEM Conference on Maui.",
  },
  {
    file: "photos/teresa-nededog-hawaii-stem-conference-2016-thank-you-gift.jpg",
    w: 1920, h: 1080,
    alt: "A gift box addressed to Teresa Nededog with an aloha tag, held up against the ocean on Maui",
    // The tag carries three logos: the Hawaii STEM Conference, the Maui Economic Development Board and Women in Technology.
    caption:
      "The tag, from the Hawaii STEM Conference, the Maui Economic Development Board and Women in Technology, reads: \"Mahalo for inspiring the next generation of STEM leaders in Hawaii.\"",
  },
  {
    file: "photos/teresa-nededog-excite-camp-oahu-talk.jpg",
    w: 1056, h: 1920,
    alt: "Teresa speaking to middle school girls at EXCITE Camp on Oʻahu",
    caption:
      "Teresa speaking to 7th and 8th grade girls at EXCITE Camp on Oʻahu, Women in Technology's science and technology day camp. Photo: Women in Technology Hawaii.",
  },
  {
    file: "photos/teresa-nededog-excite-camp-then-and-now.jpg",
    w: 1709, h: 1131, wide: true,
    alt: "Left: Teresa with a camper in glasses at EXCITE Camp on Oʻahu. Right: Teresa with the same camper years later, a university graduate wearing leis.",
    caption: "Years after hearing Teresa speak at EXCITE Camp on Oʻahu (left), one of the campers earned her B.S. in Computer Science from the University of Hawaiʻi at Mānoa, and Teresa was there to celebrate (right). Left photo: Women in Technology Hawaii.",
  },
];

// Teresa, 2026-12-02: "The headshot needs to be next to my bio. The excite camp talk needs to be next then after, the
// keynote ... similar to how you broke up river of life but somewhat bunched together to be one category of Hawaii roots".
const byFile = (name) => {
  const p = PHOTOS.find((x) => x.file.endsWith(name));
  if (!p) throw new Error("No photo " + name);
  return p;
};
const HEADSHOT = byFile("headshot.jpg");
const EXCITE = ["excite-camp-oahu-talk.jpg", "excite-camp-then-and-now.jpg"].map(byFile);
const STEM = [
  "hawaii-stem-conference-2016-keynote.jpg", "hawaii-stem-conference-2016-maui.jpg",
  "hawaii-stem-conference-2016-devleague.jpg", "hawaii-stem-conference-2016-thank-you-gift.jpg",
].map(byFile);

// Teresa, 2026-12-02: "we worked with NOAA data on the FM Global project with the globe", used "to track the
// weather, storms, ocean currents". The details are in its portfolio summary.
// Teresa, 2026-12-02: "Gulfstream is a permanent installation I initiated."
// Card labels, in Teresa's words (2026-12-02): Gulfstream "is a permanent installation I initiated", "FM Global Hacker
// Resilliance is also a permanent installation", and the globe used NOAA data. (Andersen's "Still in use" was removed
// at her request: "Remove still in use for Andersen VR".)
const NOTES = {
  "fm-global-hacker-resilience": ["Permanent installation", "Built with NOAA data"],
  "gulfstream-g400-g800-launch": ["Permanent installation"],
  // "CES Harman had 5 independent installations per vehicle brand" (Teresa, 2026-12-02).
  "harman-ces-2020": ["5 installations, one per brand"],
  // Teresa, 2026-12-02: Glossi "for 3D work".
  "glossi-virtual-photo-studio": ["Real-time 3D"],
};

// Extra lines for a project's copied summary.
const SCOPE = {
  "harman-ces-2020": "Five independent installations, one per vehicle brand, with different, interchangeable content.",
};

// Teresa, 2026-12-02: "Put the installations on the top. Anything that required on-site installation should be
// shown first. The Andersen VR, and Zika, mosquito project ... and the FM Global should be next."
// Installations: Gulfstream's G400 and G800 launch and HARMAN at CES 2020 (she was on site for both), and IBM Security's
// Sounds of Security (2026-12-02: "I was not on site for Sounds of Security but it was an installation as well that
// responded to a sound board"). She wants CES in the top 3, and OLG too (2026-12-02: "make sure to include OLG as
// the top 3"); OLG ran for a live audience in Ontario, but she was not on site for its installation.
// (The Snapchat AI Photo Booth was here briefly; Teresa removed it from this site, 2026-12-02.)
// Teresa, 2026-12-02: FM Global "is also a permanent installation", and "the Cummins projects were all at expos as well".
// Teresa, 2026-12-03: "VR Showroom and Zika should be one of the featured items. Replace Cummins 2.0 and IAA with these two".
const ON_SITE = [
  "gulfstream-g400-g800-launch", "harman-ces-2020", "olg-dream-generator",
  "fm-global-hacker-resilience", "ibm-sounds-of-security",
  "andersen-vr-showroom", "cummins-conexpo", "valent-biosciences",
];
const NEXT = ["glossi-virtual-photo-studio", "cummins-engine-interactive", "cummins-iaa"];
const bySlug = (slug) => {
  const p = projects.find((x) => x.slug === slug);
  if (!p) throw new Error("No project " + slug);
  return p;
};
const onSite = ON_SITE.map(bySlug);
const more = [...NEXT.map(bySlug), ...projects.filter((p) => !ON_SITE.includes(p.slug) && !NEXT.includes(p.slug))];
const ordered = [...onSite, ...more];

// One bio card (Teresa, 2026-12-03): the Short bio shows first; "Full bio" slides the card open and fades the full text
// in, and the button then reads "Short bio" to slide it back. The copy button follows whichever bio is showing.
const bioText = (id, paras, hidden) =>
  `<div class="bio-text" id="${id}"${hidden ? " hidden" : ""}>\n${paras.map((p) => `              <p>${esc(p)}</p>`).join("\n")}\n            </div>`;
const bioPanel = () => `
        <article class="card bio" id="bio-card" data-view="short" data-short-words="${words(BIO_SHORT)}" data-full-words="${words(BIO_FULL)}">
          <div class="bio-head">
            <h3 id="bio-heading">Short bio</h3>
            <span class="count copy-only" id="bio-count">${words(BIO_SHORT)} words</span>
          </div>
          <div class="bio-stage" id="bio-stage">
            ${bioText("bio-short", BIO_SHORT, false)}
            ${bioText("bio-full", BIO_FULL, true)}
          </div>
          <div class="bio-actions">
            <button class="button spin-border" type="button" id="bio-toggle" aria-expanded="false" aria-controls="bio-stage">Full bio</button>
            <button class="button primary copy-only" type="button" id="bio-copy" data-copy-text="bio-short" data-done="Copied">Copy short bio</button>
          </div>
        </article>`;

// Teresa, 2026-12-02: "Clicking on the photos should zoom into them, or reveal the carousel with the caption on the
// bottom if it exists." Every photo and clip is a button (data-zoom = its set) that opens the full-screen viewer.
const zoomAttrs = (group, src, caption, label, type = "image", poster = "") =>
  `class="zoom" type="button" data-zoom="${group}" data-src="${src}" data-type="${type}"` +
  (poster ? ` data-poster="${poster}"` : "") +
  ` data-caption="${esc(caption)}" aria-label="View larger: ${esc(label)}"`;

// A photo with no caption (the headshot, beside her bio) shows no caption line and no Copy caption button.
// fit: true shows the photo at its own shape instead of the 4:5 frame, so there are no dark bars beside it.
const photoCard = (p, id, group) => {
  const shape = p.wide || p.fit ? ` style="aspect-ratio: ${p.w} / ${p.h}"` : "";
  const capLine = p.caption ? `\n            <p id="${id}">${esc(p.caption)}</p>` : "";
  const capButton = p.caption
    ? `\n            <button class="button small" type="button" data-copy-text="${id}" data-done="Copied">Copy caption</button>`
    : "";
  return `
        <figure class="card photo${p.wide ? " wide" : ""}">
          <div class="photo-frame"${shape}>
            <button ${zoomAttrs(group, p.file, p.caption, p.alt)}><img src="${p.file}" alt="${esc(p.alt)}" width="${p.w}" height="${p.h}" loading="lazy"></button>
          </div>
          <figcaption${p.caption ? "" : ' class="copy-only"'}>${capLine}
            <p class="meta copy-only">${p.w} × ${p.h} px · JPEG · ${kb(p.file)}</p>
          </figcaption>
          <div class="actions copy-only">
            <button class="button primary small" type="button" data-copy-img="${p.file}" data-done="Copied">Copy photo</button>${capButton}
            <a class="button small" href="${p.file}" download>Download</a>
          </div>
        </figure>`;
};

// A silent clip in the Community section: plays while on screen; caption and file can be copied in copy mode.
const clipCard = (c, i) => `
        <figure class="card photo">
          <div class="photo-frame">
            <button ${zoomAttrs("community", c.file, c.caption, c.alt, "video", c.poster)}><video src="${c.file}" poster="${c.poster}" muted loop playsinline preload="none" data-loop aria-hidden="true"></video></button>
          </div>
          <figcaption>
            <p id="clipcap-${i + 1}">${esc(c.caption)}</p>
            <p class="meta copy-only">${c.w} × ${c.h} px · MP4, silent · ${c.secs} s · ${kb(c.file)}</p>
          </figcaption>
          <div class="actions copy-only">
            <button class="button small" type="button" data-copy-text="clipcap-${i + 1}" data-done="Copied">Copy caption</button>
            <a class="button small" href="${c.file}" download>Download</a>
          </div>
        </figure>`;

// The full video: Vimeo when there is one, otherwise YouTube, otherwise no Watch button.
const watchButton = (p) => {
  let source;
  if (p.vimeo) source = 'data-vimeo="' + esc(p.vimeo) + '"';
  else if (p.youtube) source = 'data-youtube="' + esc(p.youtube) + '"';
  else return "";
  const title = esc(p.videoTitle || p.client + " " + p.title);
  const aspect = p.videoAspect ? ' data-aspect="' + p.videoAspect + '"' : "";
  return `<button class="button primary small" type="button" ${source} data-title="${title}"${aspect}>Watch video</button>`;
};

const workCard = (p) => {
  const credit = p.credit ? `<p class="credit">${esc(p.credit)}</p>` : "";
  const labels = (NOTES[p.slug] || []).map((n) => `<li class="note-pill">${esc(n)}</li>`).join("");
  const note = labels ? `<ul class="notes">${labels}</ul>` : "";
  const chips = (p.tech || []).map((t) => "<li>" + esc(t) + "</li>").join("");
  const tech = chips ? `<ul class="chips" aria-label="Tech">${chips}</ul>` : "";
  const watch = watchButton(p);
  // The first card's clip plays on its own while on screen, so the first thing seen in Work is moving.
  const lead = p === ordered[0] ? " data-lead" : "";
  // A project with no footage gets a title tile, the same as on the portfolio.
  const media = p.preview
    ? `<video src="${p.preview}" poster="${p.poster}" muted loop playsinline preload="none" aria-hidden="true"${lead}></video>`
    : `<div class="type-tile" aria-hidden="true"><span>${esc(p.title)}</span></div>`;
  return `
          <article class="card work">
            <div class="clip">
              ${media}
            </div>
            <div class="work-body">
              <p class="eyebrow">${esc(p.client)} · ${esc(p.madeAt)}</p>
              <h4>${esc(p.title)}</h4>
              <p class="summary">${esc(p.summary)}</p>
              ${note}
              ${p.role ? `<p class="role">${esc(p.role)}</p>` : ""}
              ${tech}
              ${credit}
              <div class="actions">
                ${watch}
                <button class="button small" type="button" data-case="${p.slug}">Case study</button>
              </div>
            </div>
          </article>`;
};

// ---------- Case studies: a popup per project, so visitors stay on this site ----------

const videoUrl = (p) => {
  if (p.vimeo) return "https://vimeo.com/" + p.vimeo;
  if (p.youtube) return "https://www.youtube.com/watch?v=" + p.youtube;
  return "";
};

// The copy-ready summary: one fact per line, so it pastes cleanly into a document.
const summaryLines = (p) => {
  // "Client: Title", or "Client · Title" when the title has its own colon (OLG's "Dream Generator: ...").
  const name = p.title.includes(":") ? p.client + " · " + p.title : p.client + ": " + p.title;
  const lines = [name, [p.madeAt, p.role].filter(Boolean).join(" · "), p.summary];
  if (SCOPE[p.slug]) lines.push("Scope: " + SCOPE[p.slug]);
  // Results are first person on the portfolio ("I initiated"); a pasted summary reads in the third person.
  if (p.results?.length) lines.push("Results: " + p.results.join(" ").replaceAll(" I initiated", " initiated by Teresa Nededog"));
  if (p.award) lines.push("Award: " + p.award);
  if (p.platform?.length) lines.push("Platform: " + p.platform.join(", "));
  if (p.tech?.length) lines.push("Tech: " + p.tech.join(", "));
  if (videoUrl(p)) lines.push("Video: " + videoUrl(p));
  if (p.credit) lines.push("Credit: " + p.credit);
  return lines;
};

const list = (items) => "<ul>" + items.map((t) => "<li>" + esc(t) + "</li>").join("") + "</ul>";

const caseMedia = (p) => {
  let source = "";
  if (p.vimeo) source = ' data-vimeo="' + esc(p.vimeo) + '"';
  else if (p.youtube) source = ' data-youtube="' + esc(p.youtube) + '"';
  const aspect = p.videoAspect ? ' data-aspect="' + p.videoAspect + '"' : "";
  const play = source
    ? `<button class="button primary case-play" type="button" data-play-inline${source}${aspect} data-title="${esc(p.videoTitle || p.client + " " + p.title)}">Play full video</button>`
    : "";
  if (!p.preview) {
    return `<div class="case-media"><div class="type-tile" aria-hidden="true"><span>${esc(p.title)}</span></div>${play}</div>`;
  }
  return `<div class="case-media"><video src="${p.preview}" poster="${p.poster}" muted loop playsinline aria-hidden="true"></video>${play}</div>`;
};

const shot = (p, item, n) => {
  if (typeof item !== "string") {
    // A silent clip from the project (Gulfstream's on-site footage): plays in place, no copy buttons.
    return `<figure class="shot"><button ${zoomAttrs("case-" + p.slug, item.src, item.label, item.label, "video", item.poster)}><video src="${item.src}" poster="${item.poster}" muted loop playsinline preload="none" aria-hidden="true"></video></button><figcaption>${esc(item.label)}</figcaption></figure>`;
  }
  const { w, h } = imageSize(item);
  const name = item.split("/").pop();
  return `<figure class="shot">
            <button ${zoomAttrs("case-" + p.slug, item, "", p.client + " " + p.title + ", image " + n)}><img src="${item}" alt="${esc(p.client + " " + p.title + ", image " + n)}" width="${w}" height="${h}" loading="lazy"></button>
            <div class="actions copy-only">
              <button class="button small" type="button" data-copy-img="${item}" data-done="Copied">Copy image</button>
              <a class="button small" href="${item}" download="${name}">Download</a>
            </div>
          </figure>`;
};

const caseTemplate = (p) => {
  const facts = [
    ["Built at", p.madeAt],
    ["Role", p.role],
    ["Platform", p.platform?.join(", ")],
    ["Tech", p.tech?.join(", ")],
  ].filter(([, v]) => v);
  const sections = [];
  if (p.challenge) sections.push(`<section><h3>${esc(p.challengeTitle || "The challenge")}</h3><p>${esc(p.challenge)}</p></section>`);
  if (p.built?.length) sections.push(`<section><h3>What I built</h3>${list(p.built)}</section>`);
  if (p.howItWorks?.length) {
    const parts = p.howItWorks.map((x) => `<dt>${esc(x.part)}</dt><dd>${esc(x.detail)}</dd>`).join("");
    sections.push(`<section><h3>How it works</h3><dl class="how">${parts}</dl></section>`);
  }
  if (p.results?.length) sections.push(`<section><h3>Results</h3>${list(p.results)}</section>`);
  if (p.award) sections.push(`<section><h3>Award</h3><p>${esc(p.award)}</p></section>`);
  const shots = (p.images || []).map((item, i) => shot(p, item, i + 1)).join("\n          ");
  const credit = p.credit ? `<p class="credit">${esc(p.credit)}</p>` : "";
  return `
  <template id="case-${p.slug}" data-kicker="${esc(p.client + " · " + p.madeAt)}">
    ${caseMedia(p)}
    <div class="case-body">
      <div class="case-intro">
        <h2 id="case-title">${esc(p.title)}</h2>
        <p class="lede">${esc(p.summary)}</p>
      </div>
      <section class="copy-box copy-only">
        <div class="copy-head">
          <h3>Project summary</h3>
          <button class="button primary small" type="button" data-copy-text="copy-${p.slug}" data-done="Copied">Copy summary</button>
        </div>
        <div class="copy-block" id="copy-${p.slug}" data-join="line">${summaryLines(p).map((l) => "<p>" + esc(l) + "</p>").join("")}</div>
      </section>
      <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      ${sections.join("\n      ")}
      ${shots ? `<section><h3>Images</h3>${credit}<div class="case-gallery">
          ${shots}
        </div></section>` : ""}
      <p class="case-more"><a href="${PORTFOLIO}/work/${p.slug}/" target="_blank" rel="noopener">This project on portfolio.alohateresa.com</a></p>
    </div>
  </template>`;
};

const group = (title, note, items, cls) => `
        <div class="group ${cls}">
          <div class="group-head">
            <h3>${title}</h3>
            <p class="eyebrow">${note}</p>
          </div>
          <div class="work-grid">${items.map((p) => workCard(p)).join("")}
          </div>
        </div>`;
const groupHtml =
  group("Featured work", "Installations, VR and interactive experiences, with on-site support at the Gulfstream launch and CES", onSite, "group-onsite") +
  group("More interactive work", "VR, real-time 3D, data visualization and interactive experiences", more, "group-more");

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Teresa Nededog · Hawaiʻi</title>
  <!-- Shared by link only: kept out of search results. -->
  <meta name="robots" content="noindex, nofollow">
  <meta name="description" content="Teresa Nededog's Hawaiʻi background, mentorship, photos, and interactive installation work.">
  <meta property="og:title" content="Teresa Nededog">
  <meta property="og:description" content="Hawaiʻi background, mentorship, photos, and interactive installation work.">
  <meta property="og:image" content="${SITE}/${PHOTOS[0].file}">
  <meta property="og:url" content="${SITE}/">
  <meta name="theme-color" content="#0a0a0d">
  <link rel="icon" href="icon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="apple-icon.png">
  <link rel="stylesheet" href="site.css">
  <!-- Copy buttons start hidden. The switch in the header turns them on, and this browser remembers the choice
       (localStorage), so a refresh keeps it. Set before the page draws, so nothing flickers. (Teresa, 2026-12-02:
       the setting lives in localStorage only; the address no longer turns it on or off.) -->
  <script>
    (function () {
      var on = false;
      try {
        on = localStorage.getItem("copyMode") === "on";
      } catch (e) {
        // Storage blocked (some private windows): copy buttons stay hidden until the switch is used.
      }
      document.documentElement.dataset.copy = on ? "on" : "off";
    })();
  </script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="top">
    <div class="wrap top-inner">
      <a class="mark" href="#top"><img src="icon.svg" alt="" width="26" height="26"><span>Teresa Nededog</span></a>
      <div class="top-right">
        <nav aria-label="Sections"><a href="#bio">Bio</a><a href="#hawaii">Hawaiʻi</a><a href="#work">Work</a></nav>
        <div class="copy-toggle" id="copy-toggle">
          <button class="switch" id="copy-switch" type="button" role="switch" aria-checked="false" aria-label="Copy buttons" aria-describedby="copy-tip">
            <span class="switch-knob"></span>
          </button>
          <span class="tip" id="copy-tip" role="tooltip">Copy buttons are off. Switch on to copy the bio, photos and project summaries, and to download images.</span>
        </div>
      </div>
    </div>
  </header>

  <main id="main">
    <section class="hero wrap" id="top">
      <p class="eyebrow">Creative technologist · Hawaiʻi roots</p>
      <h1>Teresa <span class="gradient-text">Nededog</span></h1>
      <p class="lede">I'm a kamaʻāina senior software engineer and creative technologist: 10+ years in software and nearly 8 years of interactive, 3D and VR work. I've built interactive installations, VR showrooms and 3D experiences for audiences at CES, product launches and trade shows.</p>
      <div class="actions">
        <a class="button primary" href="#work">See the work</a>
        <a class="button" href="#bio">Read my bio</a>
      </div>
    </section>

    <section class="section wrap" id="bio" aria-labelledby="bio-title">
      <div class="section-head">
        <div>
          <p class="eyebrow">Bio</p>
          <h2 id="bio-title">Experience, Hawaiʻi roots and mentorship</h2>
        </div>
        <p class="hint copy-only">Written in the third person, ready to paste into a proposal or an introduction.</p>
      </div>
      <div class="bio-layout">
        <div class="bio-photo">${photoCard(HEADSHOT, "cap-headshot", "headshot")}
        </div>
        <div class="bios">${bioPanel()}
        </div>
      </div>
    </section>

    <!-- Purpose lines (Teresa, 2026-12-03): from MEDB / Women in Technology and STEMworks materials (Focus Maui Nui,
         Maui Now) and reporting on River of Life Mission (Hawaii News Now 2025, Hawaii Public Radio and Civil Beat 2022).
         Each ends with a link to the organization's own site (EXCITE Camp has no page of its own; Women in Technology runs it). -->
    <section class="section wrap" id="hawaii" aria-labelledby="hawaii-title">
      <div class="section-head">
        <div>
          <p class="eyebrow">Hawaiʻi roots</p>
          <h2 id="hawaii-title">Mentoring and service in Hawaiʻi</h2>
        </div>
        <p class="hint copy-only">Copy a photo straight into a document, or download the file.</p>
      </div>
      <div class="subgroups">
        <div class="subgroup">
          <h3>EXCITE Camp, Oʻahu</h3>
          <p class="sub-purpose">The Maui Economic Development Board's Women in Technology camp for 7th and 8th grade girls, built to inspire, educate and expose them to STEM careers through hands-on projects with industry professionals. <a class="org-link" href="https://www.medb.org/services/education-to-workforce/women-in-technology/" target="_blank" rel="noopener">Women in Technology ↗</a></p>
          <p class="press">Coverage: <a class="org-link" href="https://www.facebook.com/WITHawaii/posts/pfbid021g6VRrkpzYMgFHg2RA554W6bCkodwHeGzsFrV6AiMR3iaDR7Rk8JX9gw8FrGayP7l" target="_blank" rel="noopener">Women in Technology Hawaii on Facebook ↗</a> · <a class="org-link" href="https://www.hawaiibusiness.com/8-ways-to-get-more-women-into-s-t-e-m/" target="_blank" rel="noopener">Hawaii Business Magazine ↗</a></p>
          <div class="photo-grid three">${EXCITE.map((p, i) => photoCard(p, "cap-excite-" + (i + 1), "excite")).join("")}
          </div>
        </div>
        <div class="subgroup">
          <h3>2016 Hawaii STEM Conference, Maui</h3>
          <p class="sub-purpose">Hosted by the Maui Economic Development Board's STEMworks and Women in Technology programs, the conference brings students, teachers and industry professionals from across the islands together each year to empower, inspire and celebrate Hawaiʻi's next generation of STEM leaders. <a class="org-link" href="https://www.hawaiistemconference.org/" target="_blank" rel="noopener">Hawaii STEM Conference ↗</a></p>
          <p class="press">Coverage naming Teresa as keynote: <a class="org-link" href="https://mauinow.com/2016/04/19/7th-hawaii-stem-conference-slated-for-may-6-7/" target="_blank" rel="noopener">Maui Now ↗</a> · <a class="org-link" href="https://www.medb.org/2016-hawaii-stem-conference-set-for-may-6-and-7/" target="_blank" rel="noopener">Maui Economic Development Board ↗</a> · <a class="org-link" href="https://focusmauinui.com/2016-hawaii-stem-conference-downloading-knowledge-uploading-service/" target="_blank" rel="noopener">Focus Maui Nui ↗</a></p>
          <div class="photo-grid">${STEM.map((p, i) => photoCard(p, "cap-stem-" + (i + 1), "stem")).join("")}
          </div>
        </div>
        <div class="subgroup">
          <h3>River of Life Mission in Downtown Honolulu</h3>
          <p class="sub-purpose">For 40 years the mission has served free meals to Oʻahu's people in need, more than 12 million from its Chinatown dining room alone. Today its kitchen prepares meals for distribution across the island and offers job training for homeless clients. <a class="org-link" href="https://www.riveroflifemission.org/" target="_blank" rel="noopener">River of Life Mission ↗</a></p>
          <div class="photo-grid three">${photoCard(COMMUNITY_PHOTO, "cap-community", "community")}${COMMUNITY_CLIPS.map((c, i) => clipCard(c, i)).join("")}
          </div>
        </div>
      </div>
    </section>

    <section class="section wrap" id="work" aria-labelledby="work-title">
      <div class="section-head">
        <div>
          <p class="eyebrow">Work</p>
          <h2 id="work-title">Interactive installations and experiences</h2>
        </div>
        <div class="head-side">
          <p class="hint">At Spinifex Group (2019 to 2022), Inhance Digital (2015 to 2019), Glossi (2023 to 2024) and on contract for The Famous Group (2026). Clips play as you scroll or hover; open a case study for the full video and images.</p>
          <button class="button small copy-only" type="button" data-copy-all data-done="Copied all ${projects.length}">Copy all project summaries</button>
        </div>
      </div>${groupHtml}
    </section>
  </main>

  <footer class="foot">
    <div class="wrap foot-inner">
      <img src="icon.svg" alt="" width="22" height="22">
      <p>More work at <a href="${PORTFOLIO}/">portfolio.alohateresa.com</a></p>
      <p><a href="mailto:hello@alohateresa.com">hello@alohateresa.com</a></p>
    </div>
  </footer>

  <dialog class="case" id="case" aria-labelledby="case-title">
    <div class="case-bar">
      <p class="eyebrow" id="case-kicker"></p>
      <button class="button small" type="button" id="case-close">Close</button>
    </div>
    <div id="case-content"></div>
  </dialog>
${ordered.map(caseTemplate).join("")}

  <dialog class="player" id="player" aria-label="Project video">
    <div class="player-bar">
      <p class="player-title" id="player-title"></p>
      <button class="button small" type="button" id="player-close">Close</button>
    </div>
    <div class="player-frame" id="player-frame"></div>
  </dialog>

  <dialog class="viewer" id="viewer" aria-label="Photo viewer">
    <div class="viewer-bar">
      <p class="viewer-count" id="viewer-count"></p>
      <button class="button small" type="button" id="viewer-close">Close</button>
    </div>
    <div class="viewer-stage" id="viewer-stage">
      <button class="viewer-nav prev" type="button" id="viewer-prev" aria-label="Previous">‹</button>
      <div class="viewer-media" id="viewer-media"></div>
      <button class="viewer-nav next" type="button" id="viewer-next" aria-label="Next">›</button>
    </div>
    <p class="viewer-caption" id="viewer-caption"></p>
  </dialog>

  <p class="sr-only" id="status" aria-live="polite"></p>
  <script src="site.js"></script>
</body>
</html>
`;

if (/[\u2013\u2014]/.test(html)) throw new Error("An em or en dash slipped into the page copy.");
writeFileSync(new URL("../index.html", import.meta.url), html);
console.log(`index.html written: ${projects.length} projects, full bio ${words(BIO_FULL)} words, short bio ${words(BIO_SHORT)} words`);

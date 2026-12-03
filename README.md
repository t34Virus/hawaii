# roots.alohateresa.com

(Moved from hawaii.alohateresa.com to maui.alohateresa.com on 2026-12-02, then to whois.alohateresa.com and
roots.alohateresa.com on 2026-12-03, at Teresa's request.)

Teresa Nededog's Hawaiʻi bio, photos and interactive installation work, shared by link only
(the page tells search engines not to index it). Plain static files: no framework, no build server.

## What's here

- `index.html`: the page. Generated, so edit `tools/build.mjs` instead and rebuild.
- `tools/build.mjs`: the bio text, photo captions, featured project and section headings.
- `data/projects.json`: the Inhance Digital and Spinifex Group projects, exported from the portfolio's
  `src/content/projects.ts` (summaries, roles, tech, Vimeo/YouTube ids).
- `media/`: card posters and short preview clips, copied from the portfolio.
- `photos/`: the shareable photos (the headshot is resized from the original to 1600 x 2400).
- `site.css`, `site.js`: styles (the portfolio's colors and type) and the copy buttons, clips and video player.
- `CNAME`: the custom domain for GitHub Pages.

## Copy mode

All copy and download controls are hidden until the red/green switch at the top right is turned on (green).
Hovering it, or tapping it on a phone, explains what it does. The choice is saved in that browser's
localStorage (`copyMode`), so refreshing or coming back keeps it; the address doesn't change it.
Anything marked with the `copy-only` class follows the switch.

## Project order

Installations come first: Gulfstream, HARMAN CES and OLG (her top three), then FM Global, Sounds of Security and
the Cummins work. Then Andersen VR and the Zika and mosquito project, then the rest (Teresa, 2026-12-02). The lists
are `ON_SITE` and `NEXT` in `tools/build.mjs`.

## Case studies

Each project card's "Case study" button opens a popup on this site (the full video, images with Copy image and
Download, and a one-fact-per-line summary with Copy summary). "Copy all project summaries" in the Work heading
copies all of them. A link ending in `#case-<slug>`, like `#case-harman-ces-2020`, opens that project directly.
The content comes from the portfolio, so change it there, then refresh it here:

```sh
node --experimental-strip-types --no-warnings tools/export-projects.mjs && node tools/build.mjs
```

## Change something

```sh
node tools/build.mjs                           # rebuilds index.html; fails if an em or en dash slips in
npx serve@14.2.4 -l tcp://0.0.0.0:8765 .       # preview at http://localhost:8765
```

To preview on a phone on the same Wi-Fi, open `http://<this Mac's address>:8765`
(`/usr/sbin/ipconfig getifaddr en0` prints it). Use `serve`, not `python3 -m http.server`: iPhones only
play videos from servers that send them in pieces, and Python's server doesn't. Over that plain-http
preview the Copy buttons fall back (text gets selected; photos say to use Download). On the live https
site they copy normally.

## Going live (needs Teresa's go-ahead)

1. A public GitHub repo for this folder (GitHub Pages on a free plan needs a public repo), deployed
   from the `main` branch root.
2. In the repo's Pages settings: custom domain `roots.alohateresa.com`, then Enforce HTTPS once the
   certificate is ready.
3. At Porkbun, a DNS record for alohateresa.com: type CNAME, host `roots`, answer `t34virus.github.io`.
   It takes priority over the existing `*` wildcard record.

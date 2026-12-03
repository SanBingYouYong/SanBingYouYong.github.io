# Shuyuan Zhang — Personal Website

Static academic portfolio built with Astro. This repository was migrated from the
`personal_site` design project at commit `48fb387` (`Document project handoff`).

## Important project rules

- Keep the site local unless Shuyuan explicitly asks for deployment.
- Do not publish this project through OpenAI Sites or recreate `.openai/hosting.json`.
- GitHub Pages is the intended future hosting option.
- Preserve the compact visual scale, blue-and-white academic style, fixed full-width navigation bar, and restrained decoration.
- Do not add homepage sections beyond About, Publications, and Experience. CV and Go outside belong in the navigation only.
- Publication cards should open standalone project pages, allowing each project page to have its own design.

## Current site

- `/` — About, selected publication highlights, and experience.
- `/go-outside/` — Responsive bird-photography grid. Each card starts at its crop rectangle (detected from the baked-in color highlight; plain photos show uncropped), subtly zooms out on hover/focus, and expands across the gallery to reveal the full photograph when clicked or tapped.
- `/semproxy/` — Standalone SemProxy project page: intro video, abstract, figures, and a static ProxyStudio viewer with recorded sessions.
- `/shapecraft/` — Standalone ShapeCraft project page copied from the previous website.
- `/shuyuan_cv.pdf` — Current CV.

The homepage contains the current portrait, education, contact links, Google Scholar and GitHub icons, SemProxy and ShapeCraft publication cards, and experience entries. The reviewing-service entry currently lists SIGGRAPH Asia 2026 and IEEE TVCG.

## Stack

- Astro 5 with static output
- TypeScript
- Plain HTML and CSS
- Small amounts of browser-native JavaScript for interactions such as touch-friendly gallery expansion
- Astro image processing for responsive thumbnails
- npm and `package-lock.json`

There is no backend, database, server adapter, React layer, or Tailwind dependency. `astro.config.mjs` explicitly sets `output: 'static'`.

## Local development

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Astro prints the local URL, normally `http://localhost:4321/`. If that port is occupied it selects another port automatically.

Build the production site:

```bash
npm run build
```

The generated static website is written to `dist/`. Preview that production build locally with:

```bash
npm run preview
```

The generated files should be served over HTTP; opening `dist/index.html` directly through a `file://` URL is not a reliable preview because routes and absolute asset paths may not resolve correctly.

## Relevant files

- `src/pages/index.astro` — Homepage content and structure
- `src/pages/go-outside.astro` — Bird gallery structure and expansion behavior
- `src/data/birdHighlights.json` — Automatically detected normalized highlight rectangles
- `src/data/birdHighlights.manual.json` — Optional manual rectangle overrides
- `scripts/detect-bird-highlights.mjs` — Image-processing utility for regenerating highlight metadata
- `src/components/Header.astro` — Navigation
- `src/layouts/BaseLayout.astro` — Shared document shell and metadata
- `src/styles/global.css` — Site-wide visual system and responsive styling
- `src/assets/` — Images processed by Astro for page thumbnails
- `public/semproxy/` — Self-contained SemProxy project page and assets (about 76 MB: the intro video, figures, and the static studio's session data). Generated, not edited by hand: it is written by `scripts/project_page/export_site.py` in the paper's working repository.
- `src/assets/semproxy/teaser.png` — SemProxy card cover (the paper's teaser figure)
- `public/shapecraft/` — Self-contained ShapeCraft project page and assets
- `public/260901pfp.png` — Portrait served by the site
- `public/shuyuan_cv.pdf` — CV served by the site

## Source and reference files

The original `personal_site` working directory retains these untracked reference
inputs; they were intentionally not migrated into this deployable repository:

- `260901pfp.png`
- `shuyuan_cv.pdf`
- `birds_landing/`
- `SanBingYouYong.github.io的替身` (macOS alias to the previous website)

The versioned copies needed by the site already live under `public/` and `src/assets/`.

## GitHub Pages deployment

This site is suitable for GitHub Pages because the production output is entirely static. No production Node.js server is required.

The preferred repository name is `SanBingYouYong.github.io`, producing:

```text
https://sanbingyouyong.github.io/
```

Using the special username repository keeps the site at the domain root and works naturally with the current root-relative URLs such as `/go-outside/` and `/shapecraft/`.

Deployment is configured for the `SanBingYouYong.github.io` username repository:

- `astro.config.mjs` sets `site` to `https://sanbingyouyong.github.io` and intentionally has no `base` value.
- `.github/workflows/deploy.yml` uses Astro's official GitHub Pages action.
- In GitHub, choose **GitHub Actions** under **Settings → Pages → Build and deployment → Source**.
- Push `main`; pushes to `main` then build and deploy automatically.

If a normal project repository is used instead, Astro will need a repository `base` path and all root-relative site and asset links must be audited and updated. Prefer the username repository unless there is a reason not to.

Official reference: [Deploy your Astro site to GitHub Pages](https://docs.astro.build/en/guides/deploy/github/).

## Repository migration

- `main` contains the Astro site and GitHub Pages workflow.
- The local `2025` branch preserves the previous MkDocs site at its final commit.
- The raw source/reference items from `personal_site` are not part of this repository.
- Nothing is pushed or deployed until `main` is pushed to GitHub.

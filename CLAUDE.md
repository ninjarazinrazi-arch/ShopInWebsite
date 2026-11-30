# ShopIn Ecom website

- Live site: https://shopinecom.com. Hostinger auto-deploys the `main` branch
  of this repository to `public_html`. Pushing to `main` publishes.
  `public_html` also holds the `growth` and `dev` subdomain folders, which are
  not in this repo; never use a deploy method that wipes the folder.
- The whole site is `Shopinecom.dc.html` (template + styles + logic).
  `index.html` must be an exact copy: run `cp Shopinecom.dc.html index.html`
  after every edit.
- Copy rules: no em dashes or en dashes in visible text; core markets are
  US, UK and Europe.

## Design language (all pages)

Navy/blue and white palette. Every page opens on the deep-blue hero stage
(`.sa-hero.sa-hero-dark` or `.pg-hero` with `.hx-glow` + `.hx-grid`), then
alternates white, light-blue (`.sa-tint`), brand-blue (`.sa-blue`) and navy
(`.sa-ink`) sections. Sections are visual, not text blocks: tiles, steppers,
timelines, marquees, org charts. Motion is restrained and purposeful (mask
reveals, fade-ups, count-ups, drawn lines) and off under reduced motion.

## Alignment and quality standard (required for every change)

The owner requires perfect alignment across the whole site, now and for all
future changes. Follow `qa/ALIGNMENT.md` and use the `layout-qa` skill:

1. Build groups of chips, tags, tabs and cards with the `.se-eq` equal-grid
   utility (or `.se-case-grid`), never free-wrapping flex rows.
2. Before merging to `main`, run `node qa/layout-audit.js` against the local
   preview (`python3 qa/serve.py .`). It must report 0 issues.
3. Review desktop (1440px) and phone (390px) screenshots of every changed
   section before publishing.

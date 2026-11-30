#!/usr/bin/env node
/*
 * ShopIn Ecom layout audit.
 *
 * Opens every page of the site at desktop and phone widths and reports
 * alignment problems that a person would notice:
 *   ragged-wrap   items in a wrapping row end on a shorter, uneven last row
 *                 (the "4 chips + 1 lonely chip" problem)
 *   orphan        a grid's last row holds a single item while other rows hold 2+
 *   uneven-height cards side by side in the same row have different heights
 *   text-overflow text spills outside its box
 *   page-overflow the page scrolls sideways
 *   hidden-content an animated element never revealed (stays invisible)
 *
 * Usage:
 *   node qa/layout-audit.js [baseUrl] [--only=/services/ebay-store-management]
 * baseUrl defaults to http://127.0.0.1:8765 (serve the repo root with SPA fallback).
 * Exit code is 1 when any issue is found, so it can gate a deploy.
 *
 * Opt out on purpose: add data-audit-skip to an element (marquees, carousels
 * that are meant to overflow, decorative layers). Its subtree is skipped.
 */
const { chromium } = require('playwright');

const BASE = (process.argv[2] && !process.argv[2].startsWith('--')) ? process.argv[2].replace(/\/$/, '') : 'http://127.0.0.1:8765';
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);

const ROUTES = [
  '/', '/services', '/about', '/case-studies', '/resources', '/contact', '/privacy',
  '/services/amazon-account-management', '/services/tiktok-shop-management', '/services/global-expansion',
  '/services/walmart-seller-management', '/services/ebay-store-management',
  '/case/womens-lifestyle', '/case/mens-grooming', '/case/smart-gadgets', '/case/uk-flagship', '/case/us-scale', '/case/health-wellness'
];
const VIEWPORTS = [{ name: 'desktop', width: 1440, height: 900 }, { name: 'phone', width: 390, height: 844 }];

function audit() {
  const out = [];
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.05; };
  const skip = (el) => !!el.closest('[data-audit-skip],header,nav,footer,[aria-hidden="true"]');
  const label = (el) => {
    const t = (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    const cls = (el.className && el.className.toString ? el.className.toString() : '').split(' ').filter(Boolean).slice(0, 2).join('.');
    return el.tagName.toLowerCase() + (cls ? '.' + cls : '') + (t ? ' "' + t + '"' : '');
  };
  const scrollsX = (el) => { let n = el; while (n && n !== document.body) { const o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll') return true; n = n.parentElement; } return false; };
  const boxy = (el) => { const cs = getComputedStyle(el); return (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') || parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none'; };
  // group children into visual rows by vertical overlap (handles align-items:center)
  const rows = (kids) => { const m = []; kids.forEach(k => { const r = k.getBoundingClientRect(); let row = m.find(x => r.top < x.bottom - 2 && r.bottom > x.top + 2); if (!row) { row = { top: r.top, bottom: r.bottom, items: [] }; m.push(row); } row.top = Math.min(row.top, r.top); row.bottom = Math.max(row.bottom, r.bottom); row.items.push({ el: k, r }); }); return m.sort((a, b) => a.top - b.top); };

  if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) out.push({ type: 'page-overflow', where: 'document', detail: document.documentElement.scrollWidth + 'px wide' });

  const main = document.querySelector('main') || document.body;
  main.querySelectorAll('*').forEach(el => {
    if (skip(el) || !vis(el)) return;
    const cs = getComputedStyle(el);
    const kids = [...el.children].filter(k => vis(k) && getComputedStyle(k).position !== 'absolute' && getComputedStyle(k).position !== 'fixed');
    if (kids.length >= 3 && !scrollsX(el)) {
      const isWrapFlex = cs.display.includes('flex') && cs.flexWrap === 'wrap' && cs.flexDirection.startsWith('row');
      const isGrid = cs.display.includes('grid');
      if (isWrapFlex || isGrid) {
        const rs = rows(kids);
        if (rs.length > 1) {
          const first = rs[0].items.length, last = rs[rs.length - 1].items.length;
          if (isWrapFlex && last < first) {
            const widths = kids.map(k => Math.round(k.getBoundingClientRect().width));
            const uneven = Math.max(...widths) - Math.min(...widths) > 8;
            const lastSpan = rs[rs.length - 1].items.reduce((a, i) => a + i.r.width, 0);
            const firstSpan = rs[0].items.reduce((a, i) => a + i.r.width, 0);
            if (uneven || lastSpan < firstSpan * 0.85) out.push({ type: 'ragged-wrap', where: label(el), detail: rs.map(r => r.items.length).join('+') + ' items per row' });
          }
          if (isGrid && first >= 2 && last === 1) {
            const it = rs[rs.length - 1].items[0];
            if (it.r.width < (el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) * 0.9) out.push({ type: 'orphan', where: label(el), detail: rs.map(r => r.items.length).join('+') + ' items per row' });
          }
        }
        rs.forEach(r => {
          if (r.items.length < 2) return;
          const spans = (el) => { const cs = getComputedStyle(el); return /span\s*[2-9]/.test(cs.gridRowEnd + ' ' + cs.gridRowStart); };
          const boxed = r.items.filter(i => boxy(i.el) && i.r.height >= 56 && i.r.width >= 120 && !spans(i.el));
          if (boxed.length < 2) return;
          const hs = boxed.map(i => Math.round(i.r.height));
          if (Math.max(...hs) - Math.min(...hs) > 4) out.push({ type: 'uneven-height', where: label(el), detail: 'heights ' + hs.join('/') });
        });
      }
    }
    if (el.children.length === 0 && (el.innerText || '').trim() && cs.overflow === 'visible' && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && !scrollsX(el)) {
      out.push({ type: 'text-overflow', where: label(el), detail: el.scrollWidth + ' > ' + el.clientWidth });
    }
  });
  // content that never revealed (e.g. markup outside the app root, broken reveal init)
  document.querySelectorAll('[data-sa]:not(.is-in), .sa-r:not(.is-in), .fx-h:not(.fx-in)').forEach(el => {
    if (el.closest('[data-audit-skip]')) return;
    out.push({ type: 'hidden-content', where: label(el), detail: 'never revealed after scrolling the page' });
  });
  const seen = new Set();
  return out.filter(o => { const k = o.type + o.where + o.detail; if (seen.has(k)) return false; seen.add(k); return true; });
}

(async () => {
  const browser = await chromium.launch();
  let total = 0;
  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    for (const route of ROUTES) {
      if (ONLY && route !== ONLY) continue;
      await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 60000 });
      const H = await page.evaluate(() => document.body.scrollHeight);
      for (let y = 0; y < H; y += 600) { await page.evaluate(v => window.scrollTo(0, v), y); await page.waitForTimeout(25); }
      await page.waitForTimeout(1600);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(300);
      const issues = await page.evaluate(audit);
      total += issues.length;
      if (issues.length) {
        console.log(`\n[${vp.name}] ${route}  (${issues.length})`);
        issues.forEach(i => console.log(`  ${i.type.padEnd(14)} ${i.where}  ->  ${i.detail}`));
      }
    }
    await page.close();
  }
  await browser.close();
  console.log(`\n${total} issue(s) found.`);
  process.exit(total ? 1 : 0);
})();

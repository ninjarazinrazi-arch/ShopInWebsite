---
name: layout-qa
description: Check and fix alignment on the ShopIn Ecom website before publishing. Use after any change to Shopinecom.dc.html, before merging to main, or when the owner reports anything misaligned, uneven, ragged or crowded.
---

# Layout QA for shopinecom.com

The owner requires perfect alignment on every page. Run this whenever the
site changes, and always before pushing to `main` (which deploys live).

## Steps

1. Sync the entry file: `cp Shopinecom.dc.html index.html`.
2. Start the preview if it is not running:
   `python3 qa/serve.py . >/dev/null 2>&1 &` (serves http://127.0.0.1:8765).
3. Run the audit: `node qa/layout-audit.js`.
   - `--only=/services/ebay-store-management` checks one route.
   - Issue types: `ragged-wrap`, `orphan`, `uneven-height`, `text-overflow`,
     `page-overflow`.
4. Fix each issue with the patterns in `qa/ALIGNMENT.md`:
   - Ragged chip, tag or tab rows: replace the flex-wrap container with
     `class="se-eq"` and `style="--c:N;--ct:N;--cm:N;--g:Xpx"`, choosing
     column counts that divide the item count at each breakpoint.
   - Odd item counts in 2 columns: add `se-eq-odd`.
   - Small tag lists: add `se-eq-chips`.
   - Card grids with a lonely last card: `.se-case-grid`, or span cards.
   - Filter chips on phones: `.se-scroll-row`.
5. Re-run until it prints `0 issue(s) found.`
6. Screenshot each changed section at 1440px and 390px (Playwright,
   deviceScaleFactor 1) and look at them. The audit cannot judge taste:
   check spacing, alignment of text baselines and that nothing looks
   cramped.
7. Only then commit and push to `main`, and confirm the live page updated
   (`curl -s "https://shopinecom.com/index.html?v=$RANDOM" | grep -c <new text>`).

## Notes

- `qa/`, `.claude/` and `CLAUDE.md` are blocked from public access by
  `.htaccess`; keep that rule if `.htaccess` changes.
- False positives: wrap an element that is meant to overflow in
  `data-audit-skip`.

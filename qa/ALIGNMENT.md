# Alignment standard (ShopIn Ecom website)

The client's rule: nothing on the site may look misaligned. Every group of
chips, tags, tabs, cards or stats must sit on an even grid at every screen
size. This file is the standard; `qa/layout-audit.js` enforces it.

## Rules

1. **No free-wrapping groups of three or more items.** A row of chips, tags,
   tabs or cards must not use `display:flex; flex-wrap:wrap` and let items
   size to their text. That produces uneven widths and a short last row
   (for example 4 + 1 or 7 + 3).
2. **Use equal columns that divide the item count.** Pick column counts per
   breakpoint so every row is full:
   - 4 items: 2 x 2 (or 4 x 1)
   - 5 items: 5 x 1, or 2 columns with the last item spanning the row
   - 6 items: 3 x 2 desktop, 2 x 3 phone
   - 7 items in a 3-column card grid: first and last card span 2 columns
   - 10 items: 5 x 2 desktop, 2 x 5 phone
3. **An odd last item spans the full row** (`.se-eq-odd`), never sits alone at
   half width.
4. **Cards side by side have equal heights** (grid rows stretch; do not set
   `align-items:start` on card grids).
5. **Text that wraps inside a chip is left-aligned** and the chip uses a
   10px radius, not a pill.
6. **Phones (<= 640px):** stack to 1 or 2 equal columns, or use a deliberate
   horizontal scroll row (`.se-scroll-row`) for filter chips. Never let items
   wrap raggedly.
7. **No sideways page scroll** and no text spilling out of its box.

8. **Never style dynamic text with a descendant `span` selector.** The page
   runtime wraps every `{{ value }}` in `<span class="sc-interp">`, so a rule
   like `.card span{font-size:15px}` also shrinks values inside `<b>` or
   headings. Use child selectors (`.card>span`) instead.

## Tools

Equal-grid utility (in the `<style>` block of `Shopinecom.dc.html`):

```html
<div class="se-eq" style="--c:3;--ct:3;--cm:2;--g:10px"> ... </div>
```

- `--c` desktop columns, `--ct` tablet columns (<= 960px), `--cm` phone
  columns (<= 640px), `--g` gap.
- Add `se-eq-odd` so an odd last item spans the row.
- Add `se-eq-chips` for small tag lists (left-aligned, 2 columns when there
  are 4 or more).
- `.se-case-grid` is the 3-column card grid with the 7-item rule built in.
- `.se-scroll-row` turns a chip row into a horizontal scroller on phones.

## Check before every deploy

```bash
python3 qa/serve.py . &          # preview on http://127.0.0.1:8765
node qa/layout-audit.js          # must print "0 issue(s) found."
```

The audit opens all 18 routes at 1440px and 390px. Exit code 1 means a
problem; fix it before merging to `main` (Hostinger deploys `main` live).
Mark something that is meant to overflow (a marquee, a carousel) with
`data-audit-skip`. Also look at screenshots: the audit cannot judge taste.

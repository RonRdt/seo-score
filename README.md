# seo-score

SEO Score app for wedoart-il.com (GitHub Pages).

## Version 7 (December 29, 2026)

- New screen: 2 scan buttons, 4 tabs (Products, Collections, Blogs, Statistics), and one tile for each group of checks. A tile opens the checks of its group, each with "Show" and "Fix all".
- New group "Metafields" with 4 checks: "Metafields agree with the page" (critical), "Metafields filled from the page" (major), "Pairs well with" products in stock (minor), "Google may show the page" (critical).
- An empty metafield counts only when the product page itself gives the value. "It is correct" takes one point off one product. Fields that the page can fill, but that are a matter of choice, are in an optional list and do not count.
- Every fix shows the change first and saves only on "Save to the store". Metafield changes have an "Undo".
- "Scan changed only" has no limit for the number of changed products.
- Files: `index.html` (scoring of the texts), `metafields.js` (metafield rules), `mfdata.js` (names of the metafield values and the fields of each category), `core.js` (scans and saved data), `fixes.js` (fixes), `ui.js` and `app.css` (screen).
- `mfdata.js` is a copy of the store's list of values. When a new value or category is added in the store, this file needs an update.
- To return to version 6: open the link "Open the old version (6)" in Statistics, or put `v6/index.html` back as `index.html` (with `icon.svg` in place of `../icon.svg`).

## Turn on the Rescan products button (one time, done)

On your computer, in a terminal:

1. `npm install -g @shopify/cli`
2. `git clone https://github.com/RonRdt/seo-score && cd seo-score`
3. `shopify app deploy` (sign in with the Shopify account that owns the app, confirm the release)
4. In Shopify admin open Apps > SEO Score and approve the new "read products" permission when asked.

Then click "Rescan products" on the SEO Score page.

## What the page does (version 3, November 2026)

- **Needs attention**: every product, collection and article below 100 in one list, with the exact reason, Edit / View links and a per-item Rescan.
- **Saved scans**: scan details are kept in the browser (IndexedDB), so lists survive a reload. "Since the previous scan" shows what dropped, improved or is new.
- **Extra checks** (not part of the score): FAQs missing in the 7 other languages, and hair products missing the `collection:hair-care` tag.
- **Bulk fixes** change product text in the store. They sit in their own box and need a second click to confirm.
- `collection:` tags do not count toward the 5-10 tag total.
- Export: "Export to-fix list" and "Export everything" save a CSV with barcodes.

## Version 6 (December 2026)

- Compact top area: one header row, slim number tiles, the list of changes opens from its tile.
- The list opens on "All" when nothing needs attention. The toolbar and the column headings stay in view.
- Filters: vendor, score range, has video, changed since last scan. Column selector (saved in the browser).
- Bulk actions: select lines, then "Fix selected", "Rescan selected" or "Mark done selected".
- "Scan changed only": scans the products changed after the last scan, then all collections and blogs.
- View and Rescan buttons on each line. Product thumbnail, vendor, image count and last change date.
- An opened line shows every check with pass or fail and the measured value, the score history and the last fix.
- "Mark done" asks for a reason. The reason is saved with the marked-done list in the store.

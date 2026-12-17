# seo-score

SEO Score app for wedoart-il.com (GitHub Pages).

## Turn on the Rescan products button (one time)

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

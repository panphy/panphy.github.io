---
name: verify
description: How to check a PanPhy Labs change by really running it (the local server, the browser widths to look at, the repository checker, the accessibility smoke check, the deck check and the app tests). Use before committing or pushing a change, or when asked to verify, test or check one.
---

# Verifying a change

Check what changed, the way someone would use it, and show the output or a screenshot as proof. Verification is incremental: a check that passed still counts for files that have not changed since.

## Which checks a change needs

| Change | Check |
| --- | --- |
| Code, content, caching or workflow | `node .github/scripts/check.mjs --base origin/main`, once before pushing |
| An app with tests | `node .github/scripts/affected.mjs --base origin/main` lists the tests the pull request will run; run those with `node --test` (all of the app's tests, not a chosen few) |
| PanPhyPlot data handling or fitting | `node --test tools/panphyplot/tests/*.test.cjs misc/panphyplotog/tests/regression.test.cjs` |
| A page's layout or controls | `node .github/scripts/a11y-smoke.mjs [page ...]` and the browser checks below |
| A teaching deck | `node .github/scripts/deck-check.mjs [deck ...]`, and a look at the changed slides at 16:9 only |
| A cached file, `sw.js` or the update prompt | skill `service-worker` |
| A printed resource's source | skill `workbook-pdfs` |
| Documentation only | Accuracy and links; no scripts |

The page scripts need Node 22+ and Chrome but no packages, and serve the repository themselves; set `CHROME` if the browser is not in a usual place. Each script's header says what it checks. PanPhy3D's kernel tests need the CAD packages (`tools/panphy3d/README.md`).

## In the browser

- Serve with `python3 -m http.server 8000` (`http://localhost:8000`) and open the page in an uncached origin or a clean browser context, so no stale service worker answers. A port a browser has used before can still show the old cached app; use a new port when in doubt.
- PanPhy3D loads about forty modules at once, which makes `python3 -m http.server` reset connections ("Failed to fetch dynamically imported module"). Serve it with a threaded server that has a long request queue (a short script in `.tmp/`, removed afterwards).
- Go through the part that changed, then try something that should fail (an empty or out-of-range value, a wrong file, Reset part-way through) and read the console for errors.
- Look at desktop and tablet (768px) widths, and check that the page does not look broken on a phone (375px wide, upright and on its side). Check both themes when colors or theme-dependent content changed.

# PanPhy3D manual screenshots

Twenty-three light and dark WebP pairs for `../manual.html`. Retake them all when the app's interface changes (a new
tile, tool or panel). The script drives the real app through the manual's own steps and needs Chrome and `cwebp`:

```sh
python3 -m http.server 8000
node tools/panphy3d/manual/capture.mjs
```

- Add a group's name to retake only that one; the names are at the top of `capture.mjs`. To take several at once, give
  each a `PORT` of its own.
- `BASE=http://localhost:PORT` names another server, `CHROME=…` another browser, and `CDN_DIR=…/node_modules` serves the
  libraries from npm packages where jsDelivr cannot be reached.
- The script places its pointer by the 1440 × 960 layout, so a change to the layout, or to how the view is framed, needs
  its coordinates checked.
- Check every image against its caption and alt text. A new image goes in `sw.js` and in the offline list in
  `index.html`.

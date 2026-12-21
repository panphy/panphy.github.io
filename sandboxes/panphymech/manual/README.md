# PanPhyMech manual screenshots

Fifteen light and dark WebP pairs for `../manual.html`: five for the pendulum walkthrough, five for building a car
body (`build-*`) and five for the gear train (`gear-*`). Retake them all when the app's interface changes. The script
drives the real app through the manual's own steps and needs Chrome and `cwebp`:

```sh
python3 -m http.server 8000
node sandboxes/panphymech/manual/capture.mjs
```

Add `pendulum`, `build`, `drive` or `gears` to retake one group. `BASE=http://localhost:PORT` names another server and
`CHROME=…` another browser. Then check each image against its caption and alt text. A new image goes in `sw.js` and
in `OFFLINE_CARD_REQUIREMENTS` in `index.html`; bump `BUILD_ID`.

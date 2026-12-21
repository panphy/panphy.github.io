# PanPhyCircuits manual screenshots

Five light and dark WebP pairs for the walkthrough in `../manual.html`, all of **Examples → Ammeter and voltmeter
connections**. Retake them all when the app's interface changes. The script drives the real app and needs Chrome
and `cwebp`:

```sh
python3 -m http.server 8000
node sandboxes/panphycircuits/manual/capture.mjs
```

`BASE=http://localhost:PORT` names another server and `CHROME=…` another browser. Then check each image against its
caption. A new image goes in `sw.js` and in `OFFLINE_CARD_REQUIREMENTS` in `index.html`; bump `BUILD_ID`.

# PanPhy3D manual screenshots

Twenty-one light/dark WebP pairs illustrate `../manual.html`: five for the name tag walkthrough (`box`, `hole`, `round`, `text`, `export`), three for the Tip: revolve a pot section (`pot-outline`, `pot-solid`, `pot-hollow`) and thirteen in the reference (`pot-pad`, the number pad; `mate`, a bar set on a block by Face to face and spun, with its Inspector card; `objects`, a group on a locked plate with a hidden sphere, and the Objects list; `loft`, two drawings with the Loft panel open; `sweep`, a round bar swept along an open path; `sweep-edges`, a cup's outer rim selected with the Sweep card for edges; `measure`, the Measurement tool from a box to a post and down the box's edge, which glows; `angle`, the Angle tool at a pyramid's base corner; `dome`, a post's top domed; `lowpoly`, a ball made low poly; `gears`, two spur gears and a rack in mesh with the Parts menu open; `trace`, the Trace a picture dialog; `more`, the tablet toolbar). The local CSS and script follow the PanPhyMech manual: Spectrum surfaces, Contents, expandable reference topics and theme-aware screenshot zoom with focus restoration.

Retake all of them whenever the app’s interface changes (a new tile, tool or panel) with `capture.mjs`, which drives the real app in headless Chrome at 1440 × 960 (768 × 1024 for the tablet toolbar) with the pointer and keyboard, and writes the WebP files here (quality 90). It needs Chrome and `cwebp`; serve the repository root first, then run it from there:

```
python3 -m http.server 8000
node tools/panphy3d/manual/capture.mjs
```

Pass `tag`, `pot`, `loft`, `sweep`, `sweep-edges`, `trace`, `measure`, `angle`, `dome`, `lowpoly`, `gears`, `objects`, `mate` or `more` to retake one group, `BASE=http://localhost:PORT` for another server and `CHROME=…` for another browser. Where jsDelivr cannot be reached, `CDN_DIR=…/node_modules` serves three, replicad and replicad-opencascadejs from npm packages of the pinned versions. The script uses a throwaway profile and software WebGL, and captures each pair from the same state, without notifications, the pointer over the model or motion in panel pictures. It follows the manual’s own steps and numbers, and places its pointer by the 1440 × 960 layout, so a change to the layout or to the fit of the view needs its coordinates checked. Check every image against its caption and alt text, and update the HTML if the dimensions change.

Verify step links, Contents, direct links to closed topics, keyboard closing and focus return, Actual size zoom and both themes at desktop and tablet widths. The manual and its images are in `ASSETS_TO_CACHE` (`sw.js`) and the homepage’s offline requirements, so list any new image in both.

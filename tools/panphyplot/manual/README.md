# PanPhyPlot manual screenshots

Twelve light and dark WebP pairs for the Scatter and Bar walkthroughs and the reference in `../manual.html`. There is
no capture script: take them by hand in a clean browser session with service workers blocked.

- **Scatter:** choose **Try sample data** on an empty sheet and follow the manual's six pendulum steps. **Bar:** the
  same on an empty Bar sheet; for `bar-compare`, add a second bar sheet with the same ball names, name the sheets
  From 1 m and From 2 m, and group bars by Columns.
- **Size:** a 1680 × 980 window (1920 × 780 for the graph) at a device pixel ratio of 2, saved as WebP at quality 90
  without resizing. Keep each image under 500 KB and the set under 2 MB.
- Take both themes in the same state, with no notifications and no personal data.
- Put the real pixel size of each image in the manual, or Actual size shows it blurred.

A new image goes in `sw.js` and in `OFFLINE_CARD_REQUIREMENTS` in `index.html`; bump `BUILD_ID`. Keep the manual's
topic anchors, since other pages link to them.

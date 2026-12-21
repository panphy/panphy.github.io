# PanPhyPlotOG

The introduction to graphing at `/misc/panphyplotog.html`: one x-y dataset, uncertainty bars and basic fits. It is
network-only and works on phones. More involved work belongs in `/tools/panphyplot.html`.

- It saves its own dataset (`panphyplotog-intro-state-v1`). On first use it copies the last one from PanPhyPlot's
  older saves, which it never writes to.
- The two apps share no files. `js/fit-core.js` is a copy of PanPhyPlot's numerical core and must stay identical
  to it, so check both apps when it changes.

```sh
node --test misc/panphyplotog/tests/regression.test.cjs tools/panphyplot/tests/*.test.cjs
```

/* PanPhy3D geometry worker. Loads the replicad CAD kernel (OpenCascade compiled to WebAssembly)
   from the CDN and runs the operations in kernel-core.js off the main thread, so the page stays
   responsive while a shape is being cut or rounded. */
import opencascade from 'https://cdn.jsdelivr.net/npm/replicad-opencascadejs@1.2.1/dist/replicad_single.js';
import * as replicad from 'https://cdn.jsdelivr.net/npm/replicad@1.2.1/dist/replicad.js';
import { createKernel } from './kernel-core.js?v=20261210zc';

const WASM_URL = 'https://cdn.jsdelivr.net/npm/replicad-opencascadejs@1.2.1/dist/replicad_single.wasm';

const kernel = opencascade({ locateFile: () => WASM_URL, print() {}, printErr() {} }).then((oc) => {
  replicad.setOC(oc);
  return createKernel(replicad, { font: new URL('../fonts/figtree-800-latin.ttf', import.meta.url).href });
});

self.onmessage = async ({ data }) => {
  const { id, op, args } = data;
  try {
    const out = await (await kernel).run(op, args);
    self.postMessage({ id, ok: true, result: out.result }, out.transfer || []);
  } catch (error) {
    self.postMessage({ id, ok: false, error: (error && error.message) || 'FAILED' });
  }
};

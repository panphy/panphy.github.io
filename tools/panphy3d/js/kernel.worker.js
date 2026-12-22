/* PanPhy3D geometry worker. Loads the replicad CAD kernel (OpenCascade compiled to WebAssembly)
   from the CDN and runs the operations in kernel-core.js off the main thread, so the page stays
   responsive while a shape is being cut or rounded. */
import opencascade from 'https://cdn.jsdelivr.net/npm/replicad-opencascadejs@1.2.1/dist/replicad_single.js';
import * as replicad from 'https://cdn.jsdelivr.net/npm/replicad@1.2.1/dist/replicad.js';
import { createKernel } from './kernel-core.js?v=20261222i';

const WASM_URL = 'https://cdn.jsdelivr.net/npm/replicad-opencascadejs@1.2.1/dist/replicad_single.wasm';

// That file once unpacked, in bytes: what its download is measured against. It changes with the
// pinned version.
const WASM_BYTES = 22942327;

// The number of the first shape this worker keeps, from its name (see started in js/kernel.js).
const FIRST_KEY = Number(self.name.split('-').pop()) || 1;

// The first worker (named so by js/kernel.js) is sent the engine already compiled: the page
// fetched it as it opened, while the app's modules were loading (panphy3d.html).
// { engine: null } says that failed.
const fromPage = self.name.startsWith('panphy3d-engine');
let given;
const sent = new Promise((resolve) => { given = resolve; });

// The engine is one large file. Where the page has not sent it, it is fetched here, in place of
// the loader's own fetch, so that what has come can be counted and the page told (it shows a
// progress bar), and it is still compiled as it comes.
async function engine(imports) {
  const made = fromPage ? await sent : null;
  if (made) return WebAssembly.instantiate(made, imports);
  const response = await fetch(WASM_URL);
  if (!response.ok) throw new Error('ENGINE_UNAVAILABLE');
  if (!response.body || typeof TransformStream !== 'function' || !WebAssembly.instantiateStreaming) {
    return (await WebAssembly.instantiate(await response.arrayBuffer(), imports)).instance;
  }
  let come = 0;
  let told = 0;
  const counted = response.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      come += chunk.byteLength;
      const part = Math.min(1, come / WASM_BYTES);
      if (part - told >= 0.01) {
        told = part;
        self.postMessage({ progress: part });
      }
      controller.enqueue(chunk);
    }
  }));
  const { instance } = await WebAssembly.instantiateStreaming(new Response(counted, { headers: { 'content-type': 'application/wasm' } }), imports);
  self.postMessage({ progress: 1 });
  return instance;
}

// A fetch that fails ends the wait for the kernel, so that the page can say so.
let failed;
const broken = new Promise((_, reject) => { failed = reject; });
const loaded = opencascade({
  locateFile: () => WASM_URL, print() {}, printErr() {},
  instantiateWasm(imports, done) {
    engine(imports).then(done, failed);
    return {};
  }
});
const kernel = Promise.race([loaded, broken]).then((oc) => {
  replicad.setOC(oc);
  return createKernel(replicad, { font: new URL('../fonts/figtree-800-latin.ttf', import.meta.url).href, firstKey: FIRST_KEY });
});

self.onmessage = async ({ data }) => {
  if ('engine' in data) return void given(data.engine);
  const { id, op, args } = data;
  try {
    const out = await (await kernel).run(op, args);
    self.postMessage({ id, ok: true, result: out.result }, out.transfer || []);
  } catch (error) {
    self.postMessage({ id, ok: false, error: (error && error.message) || 'FAILED' });
  }
};

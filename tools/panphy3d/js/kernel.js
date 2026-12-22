/* Main-thread side of the geometry worker: call(op, args) returns a promise for the result.
   early: what the page began as it opened (see panphy3d.html), { engine, part, onprogress }: a
   promise of the engine compiled (or of null), and how much of it has come. The first worker is
   given that engine; one started later (after Stop) fetches the engine itself, from the cache.
   onProgress(part): how much of the engine has come, from 0 to 1, as the page or the worker
   reports it. */

const KEYS_EACH = 1e9; // more shapes than one worker can come to make
export function createKernelClient({ early = null, onProgress = null } = {}) {
  const pending = new Map();
  let seq = 0;
  let dead = null;
  let starts = 0; // workers begun: each numbers its shapes from a place of its own
  let worker = started(early);
  if (early) {
    early.onprogress = onProgress;
    if (onProgress && early.part) onProgress(early.part);
  }

  // given: the page's early fetch, for a worker that is to wait for the engine from it.
  // A key kept from before Stop must never name another shape: numbered from 1 again, a copy pasted after
  // it could be whatever had taken its number. The worker reads where to begin from its name.
  function started(given = null) {
    const first = starts++ * KEYS_EACH + 1;
    const made = new Worker(new URL('./kernel.worker.js?v=20261222b', import.meta.url), { type: 'module', name: `panphy3d-${given ? 'engine' : 'alone'}-${first}` });
    if (given) {
      // A compiled engine that cannot be sent leaves the worker to fetch its own.
      const send = (engine) => {
        try {
          made.postMessage({ engine });
        } catch {
          made.postMessage({ engine: null });
        }
      };
      given.engine.then(send, () => send(null));
    }
    made.onmessage = ({ data }) => {
      if (data.progress !== undefined) return void (onProgress && onProgress(data.progress));
      const waiting = pending.get(data.id);
      if (!waiting) return;
      pending.delete(data.id);
      if (data.ok) waiting.resolve(data.result);
      else waiting.reject(new Error(data.error));
    };
    // The worker script or one of its CDN imports could not be loaded.
    made.onerror = (event) => {
      event.preventDefault();
      dead = new Error('ENGINE_UNAVAILABLE');
      for (const waiting of pending.values()) waiting.reject(dead);
      pending.clear();
    };
    return made;
  }

  function call(op, args) {
    if (dead) return Promise.reject(dead);
    return new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      worker.postMessage({ id, op, args });
    });
  }

  function stop() {
    worker.terminate();
    const stopped = new Error('STOPPED');
    for (const waiting of pending.values()) waiting.reject(stopped);
    pending.clear();
    return stopped;
  }

  // Stops the worker and whatever it is doing: anything still waiting fails as STOPPED.
  function terminate() {
    dead = stop();
  }

  // The same, and a new worker takes its place: it has none of the shapes the old one held.
  function restart() {
    stop();
    dead = null; // an engine that could not be loaded is tried again by the new worker
    worker = started();
  }

  return { call, terminate, restart, busy: () => pending.size > 0 };
}

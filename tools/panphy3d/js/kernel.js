/* Main-thread side of the geometry worker: call(op, args) returns a promise for the result. */

export function createKernelClient() {
  const worker = new Worker(new URL('./kernel.worker.js?v=20261210ze', import.meta.url), { type: 'module' });
  const pending = new Map();
  let seq = 0;
  let dead = null;

  worker.onmessage = ({ data }) => {
    const waiting = pending.get(data.id);
    if (!waiting) return;
    pending.delete(data.id);
    if (data.ok) waiting.resolve(data.result);
    else waiting.reject(new Error(data.error));
  };

  // The worker script or one of its CDN imports could not be loaded.
  worker.onerror = (event) => {
    event.preventDefault();
    dead = new Error('ENGINE_UNAVAILABLE');
    for (const waiting of pending.values()) waiting.reject(dead);
    pending.clear();
  };

  function call(op, args) {
    if (dead) return Promise.reject(dead);
    return new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      worker.postMessage({ id, op, args });
    });
  }

  // Stops the worker and whatever it is doing: anything still waiting fails as STOPPED.
  function terminate() {
    worker.terminate();
    dead = new Error('STOPPED');
    for (const waiting of pending.values()) waiting.reject(dead);
    pending.clear();
  }

  return { call, terminate };
}

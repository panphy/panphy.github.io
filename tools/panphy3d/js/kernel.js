/* Main-thread side of the geometry worker: call(op, args) returns a promise for the result. */

export function createKernelClient() {
  const pending = new Map();
  let seq = 0;
  let dead = null;
  let worker = started();

  function started() {
    const made = new Worker(new URL('./kernel.worker.js?v=20261211f', import.meta.url), { type: 'module' });
    made.onmessage = ({ data }) => {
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
    worker = started();
  }

  return { call, terminate, restart, busy: () => pending.size > 0 };
}

/* The order of a live operation's steps: a face pull, a rounding or a drawing pull that the user
   adjusts while the kernel works. It knows nothing of the document or the screen; the app
   (app-live.js) passes hooks for those (see createLiveSteps).

   Each request gets the next number. A drag over a slow solid shows a preview instead of asking
   the kernel, and an answer to a request older than the newest preview is thrown away, as is any
   answer once the operation is closed. Requests made while the kernel works are not queued: only
   the newest one runs next. */

export const SLOW_STEP_MS = 150; // a kernel step this slow switches the drag to the preview

// Whether a drag step shows a preview instead of asking the kernel: once the operation is slow,
// and for a threaded rod's end pulled out from the start. A drawing with taper or twist does not
// pull straight, so no prism shows it, and it is built at each step.
export function previewsDrag({ kind, slow, cap = false, taper = 0, twist = 0, wrapped = false }, value) {
  if (kind === 'pull') return slow || (cap && value >= 0);
  // Nor does text wrapped round a face: its letters stand straight out from a curve.
  if (kind === 'extrude') return slow && !taper && !twist && !wrapped;
  // Moved corners have no quick outline to show: each step is built.
  if (kind === 'corners') return false;
  return slow;
}

/* hooks:
   resolve(value)       → the value to build (a pull stops at a thin wall), awaited; may throw
   compute(value)       → the kernel's result for that value
   apply(value, result) → show the result; result is null for value 0
   same(value, had)     → the value is the one already shown: drop the preview (had: one was
                          on screen), keep the solid
   discard(result)      → an answer nobody wants any more
   fail(error, value, had) → returns a value to try instead, or undefined to give up
   busy()               → called when work starts; returns a function called when it stops
   now()                → milliseconds, for timing kernel steps */
export function createLiveSteps(hooks, { value = 0, slow = false } = {}) {
  const now = hooks.now || (() => performance.now());
  let seq = 0;
  let previewSeq = 0;
  let want = null;
  let closed = false;
  let running = null;

  const steps = {
    value,
    preview: null, // the distance a preview shows, until a kernel result replaces it
    slow,
    failed: false,
    get busy() {
      return running !== null;
    },

    // A drag step over a slow solid: show it, ask the kernel nothing.
    drag(v) {
      if (closed) return;
      previewSeq = ++seq;
      want = null;
      steps.preview = v;
    },

    // Ask for a value. A preview on screen stays until its replacement is ready.
    request(v, rebuild = false) {
      if (closed) return;
      want = { value: v, seq: ++seq, rebuild };
      start();
    },

    // The gesture ended: build what the preview shows, unless something was asked after it (a
    // cancelled drag asks for where it started). Resolves when the work is done.
    release() {
      if (steps.preview != null && previewSeq === seq) steps.request(steps.preview);
      return steps.idle();
    },

    async idle() {
      while (running) await running;
    },

    // Nothing more is wanted, and nothing still on its way is shown.
    close() {
      closed = true;
      want = null;
      steps.preview = null;
    }
  };

  const stale = (n) => closed || n < previewSeq;
  const dropPreview = () => {
    const had = steps.preview != null;
    steps.preview = null;
    return had;
  };

  function start() {
    if (running) return;
    running = loop().finally(() => {
      running = null;
      // A request made after the loop's last check, before this ran.
      if (want && !closed) start();
    });
  }

  async function loop() {
    const done = hooks.busy?.();
    try {
      while (want && !closed) {
        const { value: asked, seq: n, rebuild } = want;
        want = null;
        steps.failed = false;
        let target = asked;
        try {
          target = await hooks.resolve(asked);
          // A newer request made while the wall was measured is the one to build.
          if (stale(n) || want) continue;
          if (target === steps.value && !rebuild) {
            hooks.same(target, dropPreview());
            continue;
          }
          let result = null;
          if (target !== 0) {
            const from = now();
            result = await hooks.compute(target);
            if (now() - from > SLOW_STEP_MS) steps.slow = true;
            if (stale(n)) {
              hooks.discard(result);
              continue;
            }
          }
          steps.preview = null;
          steps.value = target;
          hooks.apply(target, result);
        } catch (error) {
          if (stale(n)) continue;
          const retry = hooks.fail(error, target, dropPreview());
          if (retry !== undefined) {
            want ??= { value: retry, seq: n };
          } else steps.failed = true;
        }
      }
    } finally {
      done?.();
    }
  }

  return steps;
}

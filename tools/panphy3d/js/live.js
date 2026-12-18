/* The order of a live operation's steps: a face pull, a rounding or a drawing pull that the user
   adjusts while the kernel works. It knows nothing of the document or the screen; the app
   (app-live.js) passes hooks for those (see createLiveSteps).

   Each request gets the next number. A drag over a slow solid shows a preview instead of asking
   the kernel, and an answer to a request older than the newest preview is thrown away, as is any
   answer once the operation is closed. Requests made while the kernel works are not queued: only
   the newest one runs next.

   A preview can also be checked: the kernel builds the value it shows in the background (check),
   so a preview the kernel will refuse can say so before the gesture ends. A release on the value
   checked uses that build rather than making it again. */

export const SLOW_STEP_MS = 150; // a kernel step this slow switches the drag to the preview

// Whether a drag step shows a preview instead of asking the kernel: once the operation is slow,
// and for a threaded rod's end pulled out from the start (a face's preview winds round with its
// twist, previewPull in view.js). A drawing with taper or twist does not pull straight, so no
// prism shows it, and it is built at each step. Text wrapped round a round
// face has a preview of its own, its letters standing straight out from the curve, and moved
// corners theirs, the solid as shown with its points there moved (previewCorners in view.js).
export function previewsDrag({ kind, slow, cap = false, taper = 0, twist = 0 }, value) {
  if (kind === 'pull') return slow || (cap && value >= 0);
  if (kind === 'extrude') return slow && !taper && !twist;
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
   checked(value, error) → a check's answer for the value: error null where the kernel built it
   busy()               → called when work starts; returns a function called when it stops
   now()                → milliseconds, for timing kernel steps */
export function createLiveSteps(hooks, { value = 0, slow = false } = {}) {
  const now = hooks.now || (() => performance.now());
  let seq = 0;
  let previewSeq = 0;
  let want = null;
  let closed = false;
  let running = null;
  // The newest check: { value, promise, gone }. gone once its build is used or thrown away.
  let checked = null;
  let checking = false;
  let asking = null; // the value the loop is building, from want

  const steps = {
    value,
    preview: null, // the distance a preview shows, until a kernel result replaces it
    slow,
    failed: false,
    get busy() {
      return running !== null;
    },
    get checking() {
      return checking;
    },

    // A drag step over a slow solid: show it, ask the kernel nothing.
    drag(v) {
      if (closed) return;
      previewSeq = ++seq;
      want = null;
      steps.preview = v;
    },

    // Ask for a value. A preview on screen stays until its replacement is ready.
    // reuse: a rebuild may take a check, which was made after the change (see forget).
    request(v, rebuild = false, reuse = false) {
      if (closed) return;
      // A rebuild is of something changed, which a check made before it did not see.
      if (rebuild && !reuse) drop();
      want = { value: v, seq: ++seq, rebuild, reuse };
      start();
    },

    // The gesture ended: build what the preview shows, unless something was asked after it (a
    // cancelled drag asks for where it started). Resolves when the work is done.
    release() {
      const built = steps.preview != null && previewSeq === seq ? steps.preview : null;
      // A check of another value than the one to build is not wanted now (the loop takes one of
      // that value: a rebuild asked just before, as a dome's top knob let go, may be underway).
      if (checked && checked.value !== (built ?? want?.value ?? asking)) drop();
      if (built != null) steps.request(built);
      return steps.idle();
    },

    // Build v in the background, to learn whether the kernel can, while the preview shows it.
    // One check at a time, none while a step runs, and none of a value just checked.
    check(v) {
      if (closed || checking || running || checked?.value === v) return;
      drop();
      const entry = { value: v, gone: false };
      entry.promise = hooks.compute(v);
      checked = entry;
      checking = true;
      entry.promise.then(() => null, (error) => error).then((error) => {
        checking = false;
        // A refusal is kept too: a release on it fails at once rather than asking again.
        if (closed || checked !== entry) return;
        hooks.checked?.(v, error);
      });
    },

    // What is built changed (a dome's top moved): a check made before is no use.
    forget() {
      drop();
    },

    async idle() {
      while (running) await running;
    },

    // Nothing more is wanted, and nothing still on its way is shown.
    close() {
      closed = true;
      want = null;
      steps.preview = null;
      drop();
    }
  };

  // The newest check is not wanted: its build is thrown away once it comes.
  const drop = () => {
    const entry = checked;
    checked = null;
    if (!entry || entry.gone) return;
    entry.gone = true;
    entry.promise.then((result) => hooks.discard(result), () => {});
  };
  // The newest check's build of value, taken for a step, or null.
  const take = (value) => {
    if (!checked || checked.gone || checked.value !== value) return null;
    const entry = checked;
    checked = null;
    entry.gone = true;
    return entry.promise;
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
        const { value: asked, seq: n, rebuild, reuse } = want;
        asking = asked;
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
            const built = rebuild && !reuse ? null : take(target);
            result = await (built || hooks.compute(target));
            if (!built && now() - from > SLOW_STEP_MS) steps.slow = true;
            if (stale(n)) {
              hooks.discard(result);
              continue;
            }
          }
          steps.preview = null;
          steps.value = target;
          hooks.apply(target, result);
        } catch (error) {
          // A refusal of what a newer request has already replaced is not wanted either: told of
          // it, a corner move went on to look for how far the old one could go.
          if (stale(n) || want) continue;
          const retry = hooks.fail(error, target, dropPreview());
          if (retry !== undefined) {
            want ??= { value: retry, seq: n };
          } else steps.failed = true;
        }
      }
    } finally {
      asking = null;
      done?.();
    }
  }

  return steps;
}

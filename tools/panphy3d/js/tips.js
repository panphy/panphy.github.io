/* PanPhy3D touch tooltips. A title only shows under a mouse, so on a touch screen a long press on
   anything with a title shows it in a bubble, and lifting the finger then does not press it. */

const HOLD = 500; // milliseconds a finger rests before the bubble shows
const SLIP = 10; // pixels a finger may move and still be resting
const LINGER = 1600; // milliseconds the bubble stays after the finger lifts

export function createTips(root = document.body) {
  const bubble = document.createElement('div');
  bubble.className = 'tip';
  bubble.setAttribute('role', 'tooltip');
  bubble.hidden = true;
  root.append(bubble);

  let press = null; // { id, x, y, timer }
  let hideTimer = 0;
  let swallow = false; // the click that follows a long press is not a press of the button

  // A disabled button takes no pointer events (see .tool:disabled), so the press lands on what is
  // behind it: the titled thing under the finger is then found by where it is.
  function titled(event) {
    const direct = event.target instanceof Element && event.target.closest('[title]');
    if (direct) return direct;
    return [...document.querySelectorAll('button[title]:disabled')].find((el) => {
      const r = el.getBoundingClientRect();
      return r.width && event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
    }) || null;
  }

  function show(el) {
    // A keyboard shortcut is no use to a finger.
    bubble.textContent = el.title.replace(/\s*\((?:Ctrl\+[^)]*|Backspace[^)]*|Del|Esc|F|Shift-click)\)$/, '');
    bubble.hidden = false;
    const r = el.getBoundingClientRect();
    const w = bubble.offsetWidth;
    const height = bubble.offsetHeight;
    const x = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    // Below what is pressed, where a finger does not cover it; above when there is no room below.
    const y = r.bottom + 10 + height <= window.innerHeight - 8 ? r.bottom + 10 : Math.max(8, r.top - 10 - height);
    bubble.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }

  function hide() {
    clearTimeout(hideTimer);
    bubble.hidden = true;
  }

  function drop() {
    if (press) clearTimeout(press.timer);
    press = null;
  }

  document.addEventListener('pointerdown', (event) => {
    drop();
    hide();
    swallow = false;
    if (event.pointerType === 'mouse' || !event.isPrimary) return;
    const el = titled(event);
    if (!el || !el.title) return;
    press = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      timer: setTimeout(() => {
        press.shown = true;
        swallow = true;
        show(el);
      }, HOLD)
    };
  }, true);

  document.addEventListener('pointermove', (event) => {
    if (press && !press.shown && event.pointerId === press.id && Math.hypot(event.clientX - press.x, event.clientY - press.y) > SLIP) drop();
  }, true);

  const lift = (event) => {
    if (!press || event.pointerId !== press.id) return;
    const shown = press.shown;
    drop();
    if (!shown) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      swallow = false;
      hide();
    }, LINGER);
  };
  document.addEventListener('pointerup', lift, true);
  document.addEventListener('pointercancel', lift, true);

  document.addEventListener('click', (event) => {
    if (!swallow) return;
    swallow = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  // A long press must not open the browser's own menu over the bubble.
  document.addEventListener('contextmenu', (event) => {
    if (press || !bubble.hidden) event.preventDefault();
  }, true);
}

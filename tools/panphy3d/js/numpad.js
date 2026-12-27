/* PanPhy3D number pad: types an exact value on the canvas, so a tablet's keyboard never covers the
   model. open() fills it; it answers through the apply(value) it was opened with. The value, its
   range and its unit come as they are to be shown: the app converts (openPad in app-state.js). */
import { fmt, withinShown } from './geom.js?v=20261227b';
import { icon } from './icons.js?v=20261227b';

const KEYS = [
  ['7'], ['8'], ['9'], ['back', 'Delete the last digit', icon('backspace')],
  ['4'], ['5'], ['6'], ['sign', 'Positive or negative', '±'],
  ['1'], ['2'], ['3'], ['ok', 'Apply', icon('check')],
  ['0'], ['.', 'Decimal point']
];
const MAX_DIGITS = 8;
const MAX_DECIMALS = 3; // as a value is shown, and as many as are typed unless open() says

function make(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

// root is the pad's (hidden) container; changed() is called whenever the pad opens or closes.
export function createNumpad(root, changed) {
  let entry = null; // { name, value, text, fresh, signed, min, max, apply, decimals }

  const name = make('span', 'numpad-name');
  const value = make('output', 'numpad-value');
  const unit = make('span', 'numpad-unit', 'mm');
  const shut = make('button', 'numpad-close');
  shut.type = 'button';
  shut.setAttribute('aria-label', 'Close');
  shut.innerHTML = icon('close');
  shut.addEventListener('click', () => close());
  const display = make('div', 'numpad-display');
  display.append(name, value, unit, shut);

  const keys = make('div', 'numpad-keys');
  const buttons = {};
  for (const [key, label, face] of KEYS) {
    const button = make('button', '');
    button.type = 'button';
    button.dataset.key = key;
    if (label) button.setAttribute('aria-label', label);
    if (face && face.startsWith('<')) button.innerHTML = face;
    else button.textContent = face || key;
    button.addEventListener('click', () => press(key));
    buttons[key] = button;
    keys.append(button);
  }
  root.append(display, keys);

  function show() {
    value.textContent = entry.text === '' ? ' ' : entry.text;
    value.classList.toggle('is-fresh', entry.fresh);
    name.textContent = entry.name;
    root.classList.remove('is-invalid');
  }

  function submit() {
    // Unless another was typed, the value the pad opened with, and not as it is shown, rounded.
    const number = withinShown(entry.fresh ? entry.value : parseFloat(entry.text), entry.min, entry.max, 10 ** -MAX_DECIMALS);
    if (!Number.isFinite(number) || number < entry.min || number > entry.max) {
      // The name gives way to the range that is allowed, until the next key.
      name.textContent = `${fmt(entry.min, MAX_DECIMALS)} to ${fmt(entry.max, MAX_DECIMALS)}`;
      root.classList.add('is-invalid');
      return;
    }
    const { apply } = entry;
    close();
    apply(number);
  }

  // A fresh pad shows the present value, which the first digit replaces. Its sign can be changed
  // first, and is kept: over 9, the sign and then 60 make -60.
  function press(key) {
    if (!entry) return;
    if (key === 'ok') return void submit();
    let text = entry.text;
    if (key === 'back') text = entry.fresh ? '' : text.slice(0, -1);
    else if (key === 'sign') {
      if (entry.min >= 0) return;
      text = text.startsWith('-') ? text.slice(1) : `-${text}`;
      if (entry.fresh) {
        Object.assign(entry, { text, value: -entry.value, signed: true });
        return void show();
      }
    } else {
      if (entry.fresh) text = text.startsWith('-') && entry.signed ? '-' : '';
      const digits = text.replace('-', '');
      if (key === '.') {
        if (digits.includes('.')) return;
        text += digits === '' ? '0.' : '.';
      } else {
        const [whole, decimals] = digits.split('.');
        if (decimals === undefined ? whole.length >= MAX_DIGITS : decimals.length >= entry.decimals) return;
        text = digits === '0' ? text.slice(0, -1) + key : text + key;
      }
    }
    entry.text = text;
    entry.fresh = false;
    show();
  }

  function open({ name: title, value: now, min, max, apply, unit: unitName = 'mm', decimals = MAX_DECIMALS }) {
    // The chip it was opened from with the keyboard takes the focus back when the pad goes.
    const from = document.activeElement;
    const opener = from instanceof HTMLElement && from !== document.body && !root.contains(from) && from.matches(':focus-visible') ? from : null;
    entry = { name: title, value: now, text: fmt(now, MAX_DECIMALS), fresh: true, min, max, apply, decimals, opener };
    buttons.sign.disabled = min >= 0;
    unit.textContent = unitName;
    root.setAttribute('aria-label', `${title} in ${unitName}`);
    show();
    root.hidden = false;
    root.focus({ preventScroll: true });
    changed();
  }

  function close() {
    if (!entry) return;
    const { opener } = entry;
    // Hidden with the focus in it, the pad left the focus on the page.
    const within = root.contains(document.activeElement);
    entry = null;
    root.hidden = true;
    changed();
    if (!within || !opener) return;
    // A solid's size chips are out of sight while the pad is up, and come back with the next
    // frame or two: the focus is theirs once they can take it, unless it has gone elsewhere.
    const back = (tries) => {
      if (!opener.isConnected || (document.activeElement && document.activeElement !== document.body)) return;
      opener.focus({ preventScroll: true });
      if (document.activeElement !== opener && tries > 0) requestAnimationFrame(() => back(tries - 1));
    };
    back(4);
  }

  // Keys typed on a real keyboard while the pad is open. Returns whether the key was the pad's.
  function keydown(event) {
    // Ctrl+A selects the value typed: the next digit replaces it, as when the pad opened.
    if (entry && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'a') {
      const number = parseFloat(entry.text);
      if (!entry.fresh && Number.isFinite(number)) Object.assign(entry, { value: number, fresh: true, signed: false });
      show();
      return true;
    }
    if (!entry || event.ctrlKey || event.metaKey || event.altKey) return false;
    const key = event.key;
    if (key >= '0' && key <= '9') press(key);
    else if (key === '.' || key === ',') press('.');
    else if (key === 'Backspace' || key === 'Delete') press('back');
    // A minus typed over a value that is negative already starts another negative one.
    else if (key === '-' && entry.fresh && !entry.signed && entry.text.startsWith('-')) entry.signed = true;
    else if (key === '-') press('sign');
    else if (key === 'Enter') {
      // A focused key or the close button handles Enter itself. So does a button outside the pad,
      // reached with Tab: Enter presses it, and the pad goes as it does at a press outside it.
      if (event.target instanceof HTMLButtonElement) {
        if (!root.contains(event.target)) close();
        return false;
      }
      press('ok');
    } else if (key === 'Escape') close();
    else return false;
    return true;
  }

  return { open, close, keydown, isOpen: () => entry !== null, name: () => (entry ? entry.name : null) };
}

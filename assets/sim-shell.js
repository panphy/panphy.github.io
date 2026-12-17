/* Tabs beside a simulation's 3D view (see sim-shell.css): one kind of information at a time.
   A page marks them up as role="tab" buttons with aria-controls naming their panels, in a .tabs tablist.
   `sim-tab` is dispatched on the document, with the panel's id, whenever a panel opens, so that graphs in it
   can be drawn now that they have a size. */
(function () {
  const list = document.querySelector('.workspace .tabs');
  const tabs = [...list.querySelectorAll('[role=tab]')];
  const pane = list.parentElement;
  const panel = tab => document.getElementById(tab.getAttribute('aria-controls'));

  function show(id) {
    tabs.forEach(tab => {
      const on = tab.getAttribute('aria-controls') === id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      panel(tab).hidden = !on;
    });
    pane.scrollTop = 0;
    document.dispatchEvent(new CustomEvent('sim-tab', { detail: id }));
  }
  tabs.forEach(tab => {
    tab.addEventListener('click', () => show(tab.getAttribute('aria-controls')));
    tab.addEventListener('keydown', event => {
      const index = tabs.indexOf(tab);
      const target = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      const next = tabs[(target + tabs.length) % tabs.length];
      next.focus();
      show(next.getAttribute('aria-controls'));
    });
  });
  // Marks a view focused by a press rather than by Tab, until the focus leaves it (see sim-shell.css).
  const viewer = document.getElementById('viewer');
  viewer.addEventListener('pointerdown', () => viewer.classList.add('is-pointed'), true);
  viewer.addEventListener('blur', () => viewer.classList.remove('is-pointed'));
  // A control on the 3D view is not a drag or a key press on the model.
  document.querySelectorAll('.view-tools').forEach(tools => {
    ['pointerdown', 'pointerup', 'keydown'].forEach(type => tools.addEventListener(type, event => event.stopPropagation()));
  });
  // "About this model" shows only the paragraphs for the experiment on screen, which the page names on <body>.
  const showAbout = () => {
    const current = document.body.dataset.mode ?? document.body.dataset.model;
    document.querySelectorAll('[data-about]').forEach(el => { el.hidden = !el.dataset.about.split(' ').includes(current); });
  };
  new MutationObserver(showAbout).observe(document.body, { attributes: true, attributeFilter: ['data-mode', 'data-model'] });
  showAbout();
})();

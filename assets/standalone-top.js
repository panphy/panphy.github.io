// iOS reports display-mode "browser" for a page added to the Home Screen without a manifest,
// though it opens without browser chrome; standalone-top.css keys off this class instead.
// Pages that load /assets/theme.js get the same class from it and need not load this.
if (window.navigator?.standalone === true) document.documentElement.classList.add('is-standalone');

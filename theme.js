// Resolve the colour scheme before the stylesheet loads to avoid a bright flash.
(() => {
  'use strict';
  const key = 'sga.theme';
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const colour = document.querySelector('meta[name="theme-color"]');
  let preference;
  let control;
  try { preference = localStorage.getItem(key); } catch { /* Storage is optional. */ }

  function apply() {
    const dark = preference === 'dark' || (preference !== 'light' && system.matches);
    root.dataset.theme = dark ? 'dark' : 'light';
    colour.content = dark ? '#0b1426' : '#ffffff';
    if (control) {
      control.setAttribute('aria-checked', String(dark));
      control.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
      window.dispatchEvent(new Event('themechange'));
    }
  }

  apply();
  document.addEventListener('DOMContentLoaded', () => {
    control = document.querySelector('.lighting');
    apply();
    control.hidden = false;
    control.addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, preference); } catch { /* Use in-page preference. */ }
      apply();
    });
    system.addEventListener('change', () => { if (!preference) apply(); });
    window.addEventListener('storage', event => {
      if (event.key === key || event.key === null) {
        preference = event.newValue;
        apply();
      }
    });
  });
})();

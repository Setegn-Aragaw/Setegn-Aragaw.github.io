(() => {
  'use strict';
  const head = document.querySelector('.site-head');
  const nav = document.querySelector('#navigation');
  const menu = head.querySelector('.menu');
  const links = Array.from(nav.querySelectorAll('a'));
  const sections = links.map(link => document.querySelector(link.hash));
  const contact = document.getElementById('contact');
  const compact = window.matchMedia('(max-width: 60rem)');

  head.classList.add('with-menu');
  menu.hidden = false;
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }
  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    setMenu(open);
    if (open) (nav.querySelector('[aria-current]') || links[0]).focus({preventScroll: true});
  });
  document.addEventListener('click', event => {
    if (event.target.closest('a') || !head.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  head.addEventListener('focusout', event => {
    if (event.relatedTarget && !head.contains(event.relatedTarget)) setMenu(false);
  });
  compact.addEventListener('change', () => setMenu(false));

  let scheduled = false;
  function updatePosition() {
    const threshold = head.offsetHeight + Math.min(155, innerHeight * .2);
    let selected = 0;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= threshold) selected = index;
    });
    if (contact.getBoundingClientRect().top <= threshold ||
        (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2 &&
          location.hash === '#contact')) selected = -1;
    links.forEach((link, index) => {
      if (index === selected) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    scheduled = false;
  }
  function scheduleUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(updatePosition);
  }
  updatePosition();
  ['scroll','resize','load','hashchange'].forEach(type => window.addEventListener(type, scheduleUpdate, {passive:true}));
  document.querySelectorAll('details').forEach(item => item.addEventListener('toggle', scheduleUpdate));

  const copy = document.querySelector('#copy');
  const mailLink = document.querySelector('.email-row a');
  const status = document.querySelector('.feedback');
  let timer;
  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(mailLink.textContent.trim());
        status.textContent = 'Email copied';
      } catch {
        const selection = window.getSelection();
        selection.selectAllChildren(mailLink);
        status.textContent = 'Email selected for copying';
      }
      timer = setTimeout(() => { status.textContent = ''; }, 2400);
    });
  }

  // Values are read from the accessible table, including the gaps in each measured series.
  const plot = document.querySelector('.plot');
  const input = plot.querySelector('input');
  const output = plot.querySelector('output');
  const data = Array.from(document.querySelectorAll('.chart tbody tr'), tr =>
    Array.from(tr.cells, cell => cell.textContent));
  function selectPoint(show = true) {
    const [n, ndi, t2] = data[input.valueAsNumber - 1];
    const units = value => value === '—' ? '—' : value + ' Å';
    const x = (42 + 48 * (n-1)) / 406;
    input.setAttribute('aria-valuetext', n + ' repeat units, NDI-capped ' + units(ndi) + ', T2-capped ' + units(t2));
    if (!show) return;
    plot.style.setProperty('--point', x * 100 + '%');
    output.style.left = x > .5 ? '0' : 'auto';
    output.style.right = x > .5 ? 'auto' : '0';
    output.textContent = 'n = ' + n + '\nNDI-capped   ' + units(ndi) + '\nT2-capped     ' + units(t2);
    output.hidden = false;
    plot.classList.add('active');
  }
  function hidePoint() {
    output.hidden = true;
    plot.classList.remove('active');
  }
  input.hidden = false;
  selectPoint(false);
  input.addEventListener('input', () => selectPoint());
  input.addEventListener('focus', () => selectPoint());
  input.addEventListener('blur', hidePoint);
  input.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
    const box = plot.getBoundingClientRect();
    input.value = Math.round(((event.clientX - box.left) / box.width * 406 - 42) / 48) + 1;
    selectPoint();
  });
  input.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') hidePoint();
  });
  input.addEventListener('keydown', event => { if (event.key === 'Escape') hidePoint(); });
  document.addEventListener('pointerdown', event => {
    if (event.target !== input) hidePoint();
  });
})();

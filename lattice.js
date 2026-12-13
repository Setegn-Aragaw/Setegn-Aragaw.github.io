// A ball-and-stick lattice. The scene is illustrative, separate from the paper's measurements.
(() => {
  'use strict';
  const canvas = document.querySelector('#lattice');
  const frame = canvas.closest('.model');
  const motion = frame.querySelector('.motion');
  const context = canvas.getContext('2d');
  if (!context) return;
  const TAU = Math.PI * 2;
  const turn = Math.PI / 180;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let dark = root.dataset.theme === 'dark';
  let playing = !reduced.matches;
  let visible = true;
  let yaw = -32 * turn;
  let pitch = -23 * turn;
  let clock = 0;
  let lastTime, request, pointer;
  let size = 0;

  // Each bond joins the nearest sites on one of the three lattice axes.
  const sites = [];
  const bonds = [];
  for (let x = -1; x <= 1; ++x) {
    for (let y = -1; y <= 1; ++y) {
      for (let z = -1; z <= 1; ++z) {
        const i = sites.length;
        const blue = (x + y + z) % 2 !== 0;
        sites.push({x, y, z, blue, radius: blue ? .217 : .155});
        if (x > -1) bonds.push([i-9, i]);
        if (y > -1) bonds.push([i-3, i]);
        if (z > -1) bonds.push([i-1, i]);
      }
    }
  }

  // Cache lit spheres. Reflections use a fixed studio light, so they stay in
  // world space while the lattice rotates beneath them.
  function sphere(blue) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 256;
    const c = sprite.getContext('2d');
    c.translate(128, 128);
    c.scale(124, 124);
    function gradient(g, stops) {
      stops.forEach(([at, value]) => g.addColorStop(at, value));
      return g;
    }
    const radial = (x, y, r, stops) => gradient(c.createRadialGradient(x,y,0,x,y,r),stops);
    const disc = () => {
      c.beginPath();
      c.arc(0,0,1,0,TAU);
      c.fill();
    };
    c.fillStyle = radial(-.4,-.53,1.57,
      blue ? [[0,'#a8e9ff'],[.13,'#669fff'],[.31,'#2665ff'],[.54,'#103bd7'],
        [.72,'#001c8b'],[.84,'#051960'],[.95,'#1643c5'],[1,'#1dc0ff']] :
      [[0,'#ffffff'],[.22,'#fafcff'],[.48,'#d6e4f7'],[.67,'#9aafd3'],
        [.82,'#526f9f'],[.95,'#b9d9ff'],[1,'#edfdff']]);
    disc();
    c.clip();
    c.fillStyle = radial(0,0,1,[[0,'#ffffff00'],[.73,'#ecfcff00'],[.95,'#ccefff35'],[1,'#a3d3ffae']]);
    disc();
    c.fillStyle = radial(.28,.94,.75,[[0,blue ? '#05c6ffde':'#fff'],[.43,blue ? '#1fa5ff38':'#bbddff80'],[1,'#57d8ff00']]);
    disc();
    c.fillStyle = radial(-.38,-.6,.58,[[0,'#fff'],[.3,'#ffffff57'],[1,'#fff0']]);
    disc();
    function glint(x,y,rx,ry,angle,opacity) {
      c.beginPath();
      c.ellipse(x, y, rx, ry, angle, 0, TAU);
      c.fillStyle = 'rgba(255,255,255,' + opacity + ')';
      c.fill();
    }
    glint(-.38,-.63,.25,.102,-.55,.89);
    glint(-.65,-.38,.069,.047,-1.05,.81);
    glint(.74,-.32,.041,.221,-.32,.42);
    glint(.41,.79,.204,.032,-.48,.58);
    c.lineWidth = .028;
    c.strokeStyle = '#ffffffa3';
    c.beginPath();
    c.arc(0,0,.962,3.12,5.17);
    c.stroke();
    return sprite;
  }
  const cobalt = sphere(true);
  const silver = sphere(false);

  function project() {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const tilt = pitch + (Math.sin(clock * .52) * .054);
    const cx = Math.cos(tilt), sx = Math.sin(tilt);
    return sites.map(site => {
      const {x,y,z,radius,blue} = site;
      const side = x*cy + z*sy;
      const depth = z*cy - x*sy;
      const height = y*cx - depth*sx;
      const d = y*sx + depth*cx;
      const scale = 1 / (1 - d / 9);
      return {x:side*scale, y: height*scale, z:d, scale, r:radius*scale, blue};
    });
  }

  function drawBond(a, b) {
    const c = context;
    const dx = b.x - a.x, dy = b.y - a.y;
    const length = Math.hypot(dx,dy);
    if (length < Math.max(a.r,b.r)) return;
    const r = (a.scale + b.scale) * .015;
    // A cylinder coming out of a sphere begins at the projected point
    // on its surface. The near sphere hides the other end.
    const from = a.z <= b.z ? Math.min(a.r, length*a.r/b.scale) : 0;
    const to = length - (b.z <= a.z ? Math.min(b.r,length*b.r/a.scale) : 0);
    if (to <= from) return;
    c.save();
    c.translate(a.x,a.y);
    c.rotate(Math.atan2(dy, dx));
    // Keep the light edge facing the upper left as a rod turns.
    const edge = dx - dy > 0 ? r : -r;
    const steel = c.createLinearGradient(0,-edge,0,edge);
    steel.addColorStop(0, dark ? '#507ad4' : '#6788bd');
    steel.addColorStop(.26, '#c2e3ff');
    steel.addColorStop(.37, '#ffffff');
    steel.addColorStop(.62, dark ? '#709df2' : '#94b2e3');
    steel.addColorStop(.9, dark ? '#294994' : '#4b689a');
    steel.addColorStop(1, '#92bfff');
    c.fillStyle = steel;
    c.beginPath();
    if (c.roundRect) c.roundRect(from-r*.45,-r,to-from+r*.9,r*2,r*.76);
    else c.rect(from,-r,to-from,r*2);
    c.fill();
    const shade = c.createLinearGradient(0,0,length,0);
    shade.addColorStop(0,'#062478c7');
    shade.addColorStop(.36,'#224fa300');
    shade.addColorStop(.64,'#224fa300');
    shade.addColorStop(1,'#062478c7');
    c.fillStyle = shade;
    c.fill();
    c.restore();
  }

  function paint() {
    const c = context;
    c.setTransform(1,0,0,1,0,0);
    c.clearRect(0,0,size,size);
    const unit = size * .235;
    c.setTransform(unit,0,0,unit,size/2,size*.484);
    const atoms = project();
    const parts = bonds.map(([i,j]) => ({
      a: atoms[i], b: atoms[j], z:(atoms[i].z+atoms[j].z)/2
    }));
    for (const atom of atoms) parts.push({atom,z:atom.z});
    parts.sort((a,b) => a.z - b.z);
    const fade = dark ? '#08152d' : '#e9f3ff';
    for (const {atom,a,b,z} of parts) {
      const mist = Math.max(0, (.65-z)*.115);
      if (atom) {
        const {x,y,r,blue} = atom;
        const s = r * 128/124;
        c.drawImage(blue ? cobalt : silver, x-s, y-s, 2*s, 2*s);
        if (mist) {
          c.globalAlpha = mist;
          c.fillStyle = fade;
          c.beginPath();
          c.arc(x,y,r,0,TAU);
          c.fill();
          c.globalAlpha = 1;
        }
      } else {
        c.globalAlpha = 1 - mist;
        drawBond(a,b);
        c.globalAlpha = 1;
      }
    }
    frame.classList.add('ready');
  }

  function fit() {
    const display = canvas.clientWidth;
    if (!display) return;
    const next = Math.min(1500, Math.round(display * Math.min(devicePixelRatio || 1, 2.5)));
    if (size === next) return;
    size = canvas.width = canvas.height = next;
    paint();
  }

  function tick(now) {
    if (lastTime === undefined || now - lastTime >= 30) {
      const dt = lastTime === undefined ? 0 : Math.min(.1, (now-lastTime)/1000);
      lastTime = now;
      clock += dt;
      yaw += dt * .105;
      paint();
    }
    request = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(request);
    lastTime = undefined;
    if (visible && !document.hidden && playing && !pointer) request = requestAnimationFrame(tick);
    motion.setAttribute('aria-label', playing ? 'Pause rotation' : 'Start rotation');
    motion.title = motion.getAttribute('aria-label');
    frame.classList.toggle('paused',!playing);
  }
  function rotate(x,y) {
    yaw += x;
    pitch = Math.max(-1.4,Math.min(1.4,pitch - y));
    paint();
  }
  motion.addEventListener('click', () => {playing = !playing; sync();});
  reduced.addEventListener('change', () => {playing = !reduced.matches; sync();});
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointer = e;
    sync();
  });
  canvas.addEventListener('pointermove', e => {
    if (!pointer || pointer.pointerId !== e.pointerId) return;
    const gain = 4/canvas.clientWidth;
    rotate((e.clientX - pointer.clientX) * gain,(e.clientY - pointer.clientY) * gain);
    pointer = e;
  });
  canvas.addEventListener('lostpointercapture', () => { pointer = null; sync(); });
  canvas.addEventListener('keydown', e => {
    const direction = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1] }[e.key];
    if (!direction) return;
    e.preventDefault();
    rotate(direction[0]*.19,direction[1]*.19);
  });
  window.addEventListener('themechange', () => { dark = root.dataset.theme === 'dark'; paint(); });
  document.addEventListener('visibilitychange',sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; sync();}).observe(frame);
  }
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(canvas);
  else window.addEventListener('resize',fit);
  fit();
  sync();
  motion.hidden = false;
})();

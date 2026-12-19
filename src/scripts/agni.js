// Plays the recordings of Agni onto one canvas: drive forwards and back, turn around, or loop a close-up.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const tall = matchMedia('(max-width: 56rem), (max-aspect-ratio: 1/1)');
const TURN = 48;

export function start(root) {
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d', { alpha: false });
  let files = new Map(), source = null, fade = 1, last = null, seen = true, at = 0, going = 0, turn = 0, live = false;
  const url = (n) => `${root.dataset.base}${tall.matches ? 'tall' : 'wide'}-${n}`;

  const film = (name) => {
    if (files.has(name)) return files.get(name);
    const v = Object.assign(document.createElement('video'), { src: url(`${name}.mp4`), muted: true, playsInline: true, preload: 'auto' });
    v.loop = name !== 'drive' && name !== 'back';
    v.ready = new Promise((ok) => v.addEventListener('loadeddata', () => ok(v), { once: true }));
    files.set(name, v);
    return v;
  };
  const still = (i) => {
    const key = `orbit-${String(i).padStart(2, '0')}`;
    if (!files.has(key)) files.set(key, Object.assign(new Image(), { src: url(`${key}.webp`) }));
    return files.get(key);
  };
  const ok = (s) => s && (s.videoWidth || s.naturalWidth) && (s.readyState ?? 4) >= 2;

  const cover = (s, alpha) => {
    const w = s.videoWidth || s.naturalWidth || s.width, h = s.videoHeight || s.naturalHeight || s.height, k = Math.max(canvas.width / w, canvas.height / h);
    ctx.globalAlpha = alpha;
    ctx.drawImage(s, (canvas.width - w * k) / 2, (canvas.height - h * k) / 2, w * k, h * k);
  };
  let running = false;
  const frame = () => {
    if (ok(source)) {
      if (fade < 1 && last) cover(last, 1);
      cover(source, calm.matches ? 1 : fade);
      fade = calm.matches ? 1 : Math.min(1, fade + 0.07);
      if (!live) { live = true; root.dataset.ready = ''; }
    }
    if (seen && (!ok(source) || fade < 1 || drag || (source.paused === false))) requestAnimationFrame(frame);
    else running = false;
  };
  const draw = () => { if (!running) { running = true; requestAnimationFrame(frame); } };

  /** Swap what is on screen. A cut between matching frames needs no fade. */
  const use = (next, soft = true) => {
    if (next === source) return draw();
    if (soft && live) {
      last = last ?? document.createElement('canvas');
      last.width = canvas.width; last.height = canvas.height;
      last.getContext('2d').drawImage(canvas, 0, 0);
      fade = 0;
    } else fade = 1;
    source?.pause?.();
    source = next;
    draw();
  };
  const seek = (v, t) => new Promise((done) => {
    if (Math.abs(v.currentTime - t) < 0.02) return done();
    v.addEventListener('seeked', done, { once: true });
    v.currentTime = t;
  });

  const mark = (name) => {
    root.dataset.view = name;
    for (const r of root.querySelectorAll('input[name=system]')) r.checked = r.value === name;
  };
  async function show(name) {
    mark(name);
    going = 0; turn = 0;
    const v = await film(name === 'whole' ? 'drive' : name).ready;
    if (root.dataset.view !== name) return;
    if (name === 'whole') await seek(v, at); else v.currentTime = 0;
    use(v);
    if (name !== 'whole' && !calm.matches) v.play().then(draw);
  }

  const where = () => (source === files.get('back') ? source.duration - source.currentTime : source === files.get('drive') ? source.currentTime : at);
  async function go(dir) {
    if (going === dir) return;
    const was = source, near = was === files.get('drive') || was === files.get('back');
    if (near) at = where();
    going = dir;
    if (!dir) { if (near) was.pause(); return; }
    mark('whole');
    const v = await film(dir > 0 ? 'drive' : 'back').ready;
    if (going !== dir) return;
    if (dir > 0 && at > v.duration - 0.1) at = 0;                          // end of the recording: start again
    if (was !== v || !near) await seek(v, dir > 0 ? at : v.duration - at);
    if (going !== dir) return;
    use(v, !near);
    v.play().then(() => { if (!going) v.pause(); draw(); });
  }

  // Held keys and buttons.
  const keys = { ArrowRight: 1, ArrowUp: 1, d: 1, w: 1, ArrowLeft: -1, ArrowDown: -1, a: -1, s: -1 };
  root.addEventListener('keydown', (e) => {
    if (!keys[e.key] || e.ctrlKey || e.metaKey || e.altKey || e.target.type === 'radio') return;
    e.preventDefault(); go(keys[e.key]);
  });
  root.addEventListener('keyup', (e) => keys[e.key] && go(0));
  root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) go(0); });
  for (const b of root.querySelectorAll('[data-drive]')) {
    const d = b.dataset.drive === 'forward' ? 1 : -1;
    b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); go(d); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => go(0));
    b.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); go(d); } });
    b.addEventListener('keyup', () => go(0));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  root.addEventListener('change', (e) => e.target.name === 'system' && show(e.target.value));

  // Drag to walk around the parked rover.
  let drag = null;
  canvas.addEventListener('pointerenter', () => { for (let i = 0; i < TURN; i++) still(i); }, { once: true });
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, from: turn, moved: false };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 4) return;
    turn = (((drag.from - Math.round(dx / (canvas.clientWidth / 60))) % TURN) + TURN) % TURN;
    const s = still(turn);
    if (!ok(s)) return;
    if (!drag.moved) { drag.moved = true; going = 0; mark('whole'); at = 0; use(s); }
    else { source = s; draw(); }
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { drag = null; });

  const size = () => {
    const k = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * k; canvas.height = canvas.clientHeight * k;
    draw();
  };
  new ResizeObserver(size).observe(canvas);
  tall.addEventListener('change', () => { files.forEach((f) => f.pause?.()); files = new Map(); source = null; show(root.dataset.view); });
  let first = true;
  new IntersectionObserver(async ([e]) => {
    seen = e.isIntersecting;
    if (!seen) { source?.pause?.(); return; }
    if (first) {
      first = false;
      await show('whole');
      // One short roll forward, so it is clear the rover moves.
      if (!calm.matches && root.dataset.view === 'whole' && !going) { await go(1); setTimeout(() => going === 1 && !root.querySelector('.pad button:active') && go(0), 2600); }
      film('back');
    } else { if (root.dataset.view !== 'whole' && !calm.matches) source?.play?.().then(draw); draw(); }
  }, { threshold: 0.35 }).observe(canvas);
}

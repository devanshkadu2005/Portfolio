// Torn-paper brush. Each stamp is a rough polygon; the union of all live stamps
// becomes a clip-path on the overlay, so the other world shows through the tear.
const LIFE = 1700; // ms before a stamp has shrunk to nothing
const HOLD = 0.55; // share of its life a stamp stays at full size

export function createBrush(hero, figure, { reduced }) {
  let overlay = null;
  let stamps = [];
  let last = null;
  let resting = null; // blob kept open under a cursor that has stopped moving
  let raf = 0;
  let lastInput = 0;
  let wander = 0;
  let visible = true;
  let intro = null;
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const coarse = window.matchMedia('(hover: none), (pointer: coarse)');

  const size = () => Math.max(46, figure.offsetWidth * (coarse.matches ? 0.15 : 0.125));

  // Slow waves set the overall shape, fast jitter frays the edge.
  const blob = (x, y, t, k = 1) => {
    const pts = [];
    const n = 44;
    const r = size() * k * (0.8 + Math.random() * 0.4);
    const w = [2, 3, 5].map((f) => [f, Math.random() * 6.28, 0.16 / Math.sqrt(f)]);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      let j = 1;
      w.forEach(([f, ph, amp]) => { j += Math.sin(a * f + ph) * amp; });
      j += (Math.random() - 0.5) * 0.085 + (Math.random() > 0.93 ? 0.09 : 0);
      pts.push(Math.cos(a) * j * r, Math.sin(a) * j * r);
    }
    return { x, y, t, pts };
  };

  const stroke = (x, y, now) => {
    if (last) {
      const d = Math.hypot(x - last.x, y - last.y);
      const step = size() * 0.5;
      if (d < step) return;
      const n = Math.min(24, Math.floor(d / step));
      for (let i = 1; i < n; i++) {
        stamps.push(blob(last.x + ((x - last.x) * i) / n, last.y + ((y - last.y) * i) / n, now));
      }
    }
    stamps.push(blob(x, y, now));
    last = { x, y };
  };

  const local = (e) => {
    const r = hero.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top, r];
  };

  const shape = (s, k) => {
    let d = '';
    for (let i = 0; i < s.pts.length; i += 2) {
      d += `${i ? 'L' : 'M'}${(s.x + s.pts[i] * k).toFixed(1)} ${(s.y + s.pts[i + 1] * k).toFixed(1)}`;
    }
    return `${d}Z`;
  };

  // A path across the shoulders and down the figure, in fractions of its box.
  const along = (p) => {
    const f = figure;
    return [
      f.offsetLeft + f.offsetWidth * (0.24 + 0.5 * p + Math.sin(p * 9) * 0.09),
      f.offsetTop + f.offsetHeight * (0.36 - Math.sin(p * Math.PI) * 0.2 + p * 0.12),
    ];
  };

  function frame(now) {
    raf = 0;
    if (intro !== null) {
      const p = (now - intro) / 1500;
      if (p >= 1) { intro = null; last = null; } else if (p >= 0) stroke(...along(p), now);
    } else if (coarse.matches && !reduced && visible && now - lastInput > 2600) {
      wander += 0.013; // circles the arms, neck and waist, where drawing and photo differ most
      const f = figure;
      stroke(
        f.offsetLeft + f.offsetWidth * (0.47 + Math.cos(wander) * 0.29),
        f.offsetTop + f.offsetHeight * (0.48 + Math.sin(wander) * 0.31),
        now
      );
    }

    stamps = stamps.filter((s) => now - s.t < LIFE);
    let d = '';
    stamps.forEach((s) => {
      const age = (now - s.t) / LIFE;
      const k = age < HOLD ? 1 : Math.pow(1 - (age - HOLD) / (1 - HOLD), 0.7);
      d += shape(s, k);
    });
    if (resting) d += shape(resting, Math.min(1, (now - resting.t) / 140));

    if (overlay) {
      overlay.style.visibility = d ? 'visible' : 'hidden';
      if (d) overlay.style.clipPath = `path("${d}")`;
    }

    let moving = false;
    if (!reduced && !coarse.matches) {
      tilt.x += (tilt.tx - tilt.x) * 0.07;
      tilt.y += (tilt.ty - tilt.y) * 0.07;
      hero.style.setProperty('--mx', tilt.x.toFixed(4));
      hero.style.setProperty('--my', tilt.y.toFixed(4));
      moving = Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) > 0.002;
    }
    const wandering = coarse.matches && !reduced && visible;
    if (visible && (stamps.length || intro !== null || moving || wandering || (resting && now - resting.t < 200))) wake();
  }

  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

  const onMove = (e) => {
    const [x, y, r] = local(e);
    const now = performance.now();
    if (intro !== null) { intro = null; last = null; }
    lastInput = now;
    stroke(x, y, now);
    if (e.pointerType === 'mouse') {
      if (resting) { resting.x = x; resting.y = y; } else resting = blob(x, y, now, 1.15);
      tilt.tx = (x / r.width) * 2 - 1;
      tilt.ty = (y / r.height) * 2 - 1;
    }
    wake();
  };
  const onLeave = () => {
    if (resting) stamps.push({ ...resting, t: performance.now() - LIFE * HOLD });
    resting = null; last = null; tilt.tx = 0; tilt.ty = 0;
    wake();
  };

  hero.addEventListener('pointermove', onMove);
  hero.addEventListener('pointerdown', onMove);
  hero.addEventListener('pointerleave', onLeave);
  hero.addEventListener('pointercancel', onLeave);
  const io = new IntersectionObserver((seen) => { visible = seen[seen.length - 1].isIntersecting; if (visible) wake(); });
  io.observe(hero);

  return {
    setOverlay(el, base) {
      if (base) { base.style.clipPath = ''; base.style.visibility = ''; }
      overlay = el;
      overlay.style.visibility = 'hidden';
      wake();
    },
    // One stroke on load, so people learn the hero can be painted.
    playIntro() {
      if (reduced || lastInput) return;
      intro = performance.now() + 900;
      wake();
    },
    destroy() {
      cancelAnimationFrame(raf);
      io.disconnect();
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerdown', onMove);
      hero.removeEventListener('pointerleave', onLeave);
      hero.removeEventListener('pointercancel', onLeave);
    },
  };
}

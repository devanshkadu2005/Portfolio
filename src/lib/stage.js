import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, InstancedMesh, BoxGeometry, MeshStandardMaterial,
  HemisphereLight, DirectionalLight, Object3D, Color, DynamicDrawUsage, Raycaster, Vector2, Vector3, Sphere,
} from 'three';

// 1,024 boxes that rearrange themselves into one shape per project.
const COUNT = 1024;
const F = 10; // floats per box: position, rotation, scale, colour index
const CREAM = 0;
const BLUE = 1;
const DIM = 2;
const PALETTE = ['#efe4d2', '#7ea2ff', '#4a443c'].map((c) => new Color(c));
const PER = COUNT / 4; // AGNIYA: boxes per number
const TALL = 3; // height of a column holding 100
const FLOOR = -1.75;

const noise = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const set = (a, i, x, y, z, rx, ry, rz, sx, sy, sz, c) => { a.set([x, y, z, rx, ry, rz, sx, sy, sz, c], i * F); };
const colX = (col) => (col - 1.5) * 1.35;

// Each shape fills the boxes and returns how much space it needs (w, h), whether it
// should keep facing the viewer, and optional points for HTML labels to follow.

// AGNIYA, what the server sees: four sealed lumps, all the same size whatever is inside.
function sealed(a) {
  for (let i = 0; i < COUNT; i++) {
    const at = (k) => (noise(i, k) - 0.5) * 0.95;
    const s = 0.13 + noise(i, 4) * 0.1;
    set(a, i, colX(Math.floor(i / PER)) + at(1), at(2) - 0.5, at(3), noise(i, 5) * 6, noise(i, 6) * 6, noise(i, 7) * 6, s, s, s, noise(i, 8) > 0.9 ? BLUE : noise(i, 9) > 0.55 ? CREAM : DIM);
  }
  return { w: 6, h: 4.5, front: true, labels: [0, 1, 2, 3].map((c) => [colX(c), 0.35, 0]) };
}

// AGNIYA, what you see: one column per number, as tall as the number is big.
function columns(a, { values }) {
  for (let i = 0; i < COUNT; i++) {
    const col = Math.floor(i / PER);
    const k = i % PER;
    const h = (Math.max(1, values[col]) / 100) * TALL;
    const layer = h / 16;
    set(a, i, colX(col) + ((k % 4) - 1.5) * 0.235, FLOOR + (Math.floor(k / 16) + 0.5) * layer, (Math.floor((k % 16) / 4) - 1.5) * 0.235, 0, 0, 0, 0.21, layer * 0.86, 0.21, col % 2 ? BLUE : CREAM);
  }
  return { w: 6, h: 4.5, front: true, labels: values.map((v, c) => [colX(c), FLOOR + (Math.max(1, v) / 100) * TALL, 0]) };
}

// Cedar: box i is combination i. Each extra rule doubles the block along one axis.
const AXIS = [[0, 3, 6, 9], [1, 4, 7], [2, 5, 8]];
function lattice(a, { decisions }) {
  const total = decisions.length;
  const n = Math.log2(total);
  const pitch = 0.36;
  const size = AXIS.map((bits) => 2 ** bits.filter((b) => b < n).length);
  for (let i = 0; i < COUNT; i++) {
    const m = i % total; // hidden boxes wait inside the one they split from
    const p = AXIS.map((bits, axis) => {
      let at = 0;
      bits.forEach((b, k) => { if (b < n && m & (1 << b)) at += 1 << k; });
      return (at - (size[axis] - 1) / 2) * pitch;
    });
    const s = i < total ? 0.265 : 0;
    set(a, i, p[0], p[1], p[2], 0, 0, 0, s, s, s, decisions[m] ? BLUE : DIM);
  }
  const w = Math.hypot(size[0], size[2]) * pitch;
  return { w: Math.max(2, w * 1.12), h: Math.max(1.6, size[1] * pitch * 1.3 + size[0] * pitch * 0.22) };
}

// WidViz: a long reel of frames that folds down to a 4 x 4 storyboard.
const PAGE = [[0, 0.2, 0.92, 0.07], [-0.27, -0.09, 0.38, 0.34], [0.22, 0.02, 0.46, 0.05], [0.22, -0.1, 0.46, 0.05], [0.14, -0.22, 0.3, 0.05]]; // x, y, width, height
function reel(a, { t, kept }) {
  const e = t * t * (3 - 2 * t);
  for (let i = 0; i < COUNT; i++) {
    const th = (i / 128) * Math.PI * 2;
    const x = Math.cos(th) * 3;
    const z = Math.sin(th) * 3;
    const y = (i / 128 - 4) * 0.36;
    if (i % 64 === 0) {
      const k = i / 64;
      const mix = (from, to) => from + (to - from) * e;
      set(a, i, mix(x, ((k % 4) - 1.5) * 1.3), mix(y, (1.5 - Math.floor(k / 4)) * 0.8), mix(z, 0), 0, mix(Math.PI / 2 - th, k % 2 ? -Math.PI : 0), 0, mix(0.13, 1.16), mix(0.24, 0.66), 0.03, BLUE);
    } else if (i % 64 <= PAGE.length) { // a few frames become the heading, picture and lines on each page
      const k = Math.floor(i / 64);
      const [px, py, pw, ph] = PAGE[(i % 64) - 1];
      const mix = (from, to) => from + (to - from) * e;
      set(a, i, mix(x, ((k % 4) - 1.5) * 1.3 + px * (k % 3 === 1 ? -1 : 1)), mix(y, (1.5 - Math.floor(k / 4)) * 0.8 + py), mix(z, 0.03), 0, mix(Math.PI / 2 - th, 0), 0, mix(0.13, pw), mix(0.24, ph), 0.03, t > 0.5 ? DIM : CREAM);
    } else {
      const s = 16 + noise(i, 1) * (COUNT - 16) < kept ? 1 : 0;
      set(a, i, x, y, z, 0, Math.PI / 2 - th, 0, 0.13 * s, 0.24 * s, 0.03 * s, noise(i, 2) > 0.35 ? CREAM : DIM);
    }
  }
  return { w: 7.4 - e * 1.6, h: 4.3 - e * 0.5, front: t > 0.3 };
}

const NEAR = [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]];
const SHAPES = { sealed, columns, lattice, reel };

export function createStage(canvas, { reduced, onLabels, onHover, onGrab }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 60);
  const pivot = new Group();
  scene.add(pivot, new HemisphereLight(0xfff4e4, 0x1a2236, 1.5));
  const key = new DirectionalLight(0xffffff, 2.6);
  key.position.set(3, 5, 6);
  const rim = new DirectionalLight(0x8fb0ff, 1.6);
  rim.position.set(-5, 1, -4);
  scene.add(key, rim);

  const geometry = new BoxGeometry(1, 1, 1);
  const material = new MeshStandardMaterial({ roughness: 0.62, metalness: 0.05 });
  const mesh = new InstancedMesh(geometry, material, COUNT);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.boundingSphere = new Sphere(new Vector3(), 9); // boxes move, so never let picking cache a tighter one
  pivot.add(mesh);

  const target = new Float32Array(COUNT * F);
  const now = new Float32Array(COUNT * F);
  const tint = Array.from({ length: COUNT }, () => PALETTE[CREAM].clone());
  const dummy = new Object3D();
  sealed(now);
  let goal = sealed(target);
  const view = { w: goal.w, h: goal.h };
  const labels = goal.labels.map((p) => [...p]);
  let marked = -1;
  let markedColour = DIM;
  let settling = true;

  const write = (dt) => {
    let rest = 0;
    for (let i = 0; i < COUNT; i++) {
      const k = reduced ? 1 : 1 - Math.exp(-dt * (3.2 + noise(i, 11) * 5));
      const o = i * F;
      for (let j = 0; j < 9; j++) {
        const d = target[o + j] - now[o + j];
        now[o + j] += d * k;
        rest = Math.max(rest, Math.abs(d));
      }
      dummy.position.set(now[o], now[o + 1], now[o + 2]);
      dummy.rotation.set(now[o + 3], now[o + 4], now[o + 5]);
      dummy.scale.set(now[o + 6] || 1e-5, now[o + 7] || 1e-5, now[o + 8] || 1e-5);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      const ink = PALETTE[target[o + 9]];
      mesh.setColorAt(i, tint[i].lerp(ink, k));
      rest = Math.max(rest, Math.abs(tint[i].r - ink.r) * 0.2);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 5);
    ['w', 'h'].forEach((d) => { view[d] += (goal[d] - view[d]) * k; });
    goal.labels?.forEach((p, i) => p.forEach((v, j) => { labels[i][j] += (v - labels[i][j]) * k; }));
    settling = rest > 0.002 || Math.abs(goal.w - view.w) > 0.002;
  };

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    wake();
  };

  const distance = () => Math.max(view.h, view.w / camera.aspect) / 2 / Math.tan((camera.fov * Math.PI) / 360);
  const aim = () => {
    const d = distance();
    camera.position.set(0, d * 0.2, d * 1.03);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  };

  /* which box is under the pointer */
  const ray = new Raycaster();
  const point = new Vector2();
  const pick = (e) => {
    const r = canvas.getBoundingClientRect();
    for (const [dx, dy] of NEAR) { // look around a little, so the gaps between boxes count as a hit
      point.set(((e.clientX + dx - r.left) / r.width) * 2 - 1, 1 - ((e.clientY + dy - r.top) / r.height) * 2);
      ray.setFromCamera(point, camera);
      const hit = ray.intersectObject(mesh)[0];
      if (hit) return hit.instanceId;
    }
    return -1;
  };
  const clear = () => onHover?.(-1);
  const leave = (e) => { if (e.pointerType === 'mouse') clear(); }; // after a tap, keep what it showed

  /* turntable: drag with inertia, auto-spin eases back in after a pause */
  let angle = -0.5;
  let vel = 0;
  let drag = null;
  let resumeAt = 0;
  let last = performance.now();
  let raf = 0;
  let visible = false;
  const spot = new Vector3();
  const hold = () => { resumeAt = performance.now() + 2600; wake(); };

  const down = (e) => {
    if (e.button !== 0) return;
    if (e.pointerType === 'mouse' && onGrab?.(pick(e), e)) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), on: e.pointerType === 'mouse' };
    vel = 0;
    if (drag.on) canvas.setPointerCapture(e.pointerId);
    hold();
  };
  const move = (e) => {
    if (!drag && e.pointerType === 'mouse') { // hold still while someone is looking at a box
      resumeAt = performance.now() + 1500;
      onHover?.(pick(e), e);
    }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.on) { // touch: sideways spins, up and down scrolls the page
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      drag.on = true;
      canvas.setPointerCapture(e.pointerId);
    }
    const t = performance.now();
    const da = dx * 0.01;
    angle += da;
    vel = vel * 0.4 + (da / (Math.max(8, t - drag.t) / 1000)) * 0.6;
    clear();
    Object.assign(drag, { x: e.clientX, y: e.clientY, t });
    hold();
  };
  const up = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on && e.type === 'pointerup') onHover?.(pick(e), e); // a tap, not a swipe
    if (performance.now() - drag.t > 90) vel = 0;
    drag = null;
    hold();
  };

  function frame(t) {
    raf = 0;
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    if (!drag) {
      if (Math.abs(vel) > 0.02) { angle += vel * dt; vel *= Math.exp(-dt * 2.6); }
      else if (goal.front) { // sway in front of the viewer instead of turning away
        angle -= Math.round(angle / (Math.PI * 2)) * Math.PI * 2;
        const to = reduced ? 0 : 0.26 * Math.sin(t / 2400);
        if (t > resumeAt || Math.abs(angle) > 0.75) angle += (to - angle) * (reduced ? 1 : 1 - Math.exp(-dt * 2.6));
      } else if (!reduced && t > resumeAt) angle += 0.28 * dt * Math.min(1, (t - resumeAt) / 900);
    }
    pivot.rotation.y = angle;
    if (settling) write(dt);
    aim();
    renderer.render(scene, camera);
    if (goal.labels && onLabels) {
      onLabels(labels.map((p) => {
        spot.set(...p).applyMatrix4(pivot.matrixWorld).project(camera);
        return [((spot.x + 1) / 2) * canvas.clientWidth, ((1 - spot.y) / 2) * canvas.clientHeight];
      }));
    }
    if (visible && (!reduced || settling || drag || Math.abs(vel) > 0.02)) wake();
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', leave);
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = performance.now(); wake(); });
  io.observe(canvas);

  return {
    show(shape, params) { goal = SHAPES[shape](target, params); marked = -1; settling = true; wake(); },
    // light up one box, or none with -1
    mark(i) {
      if (i === marked) return;
      if (marked >= 0) target[marked * F + 9] = markedColour;
      marked = i;
      if (i >= 0) { markedColour = target[i * F + 9]; target[i * F + 9] = CREAM; }
      settling = true;
      wake();
    },
    // how much a column's number changes per pixel dragged
    perPixel: () => (100 / TALL) * ((2 * distance() * Math.tan((camera.fov * Math.PI) / 360)) / canvas.clientHeight),
    destroy() {
      visible = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('pointerleave', leave);
      geometry.dispose();
      material.dispose();
      mesh.dispose();
      renderer.dispose();
    },
  };
}

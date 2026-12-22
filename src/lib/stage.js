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
const STONE = 3;
const HALF = 4; // between STONE and BLUE, for muscles trained a little
const PALETTE = ['#efe4d2', '#7ea2ff', '#4a443c', '#91877a', '#8390bd'].map((c) => new Color(c));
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

// Avanguard: the message as the AI gets it. One bar per word, blue slabs where a detail was sealed.
// A blocked message falls to the floor instead.
function message(a, { tokens, blocked }) {
  const LINE = 24;
  const cells = []; // one per character: [line, column, token]
  const ends = [];
  let line = 0;
  let col = 0;
  tokens.forEach((t, k) => {
    const len = t.sealed ? 7 : Math.min(LINE, t.text.length);
    if (col && col + len > LINE) { line += 1; col = 0; }
    for (let c = 0; c < len && cells.length < COUNT; c++) cells.push([line, col + c, k]);
    col += len;
    ends[line] = col;
    col += 1;
  });
  const lines = Math.max(1, ends.length);
  const layers = Math.max(1, Math.min(5, Math.floor(COUNT / Math.max(1, cells.length))));
  const step = 0.24;
  for (let i = 0; i < COUNT; i++) {
    const cell = cells[i % Math.max(1, cells.length)];
    const layer = Math.floor(i / Math.max(1, cells.length));
    if (!cell || layer >= layers) { set(a, i, 0, blocked ? FLOOR : 0, 0, 0, 0, 0, 0, 0, 0, DIM); continue; }
    const [l, c, k] = cell;
    const sealedWord = Boolean(tokens[k].sealed);
    if (blocked) {
      const s = 0.12 + noise(i, 1) * 0.12;
      const reach = 2.7 * Math.sqrt(noise(i, 2));
      const th = noise(i, 3) * Math.PI * 2;
      set(a, i, Math.cos(th) * reach, -1.25 + noise(i, 4) * Math.max(0.1, 0.9 - reach * 0.3), Math.sin(th) * reach * 0.6, noise(i, 5) * 6, noise(i, 6) * 6, noise(i, 7) * 6, s, s, s, noise(i, 8) > 0.86 ? CREAM : DIM);
    } else {
      const { mark } = tokens[k]; // PromptLens: words to fix stand out, words to cut sink back
      const big = sealedWord || mark === 'fix';
      const deep = big ? 0.085 : 0.045;
      const z = (layer - (layers - 1) / 2) * deep;
      set(a, i, (c - (Math.max(...ends) - 1) / 2) * step, ((lines - 1) / 2 - l) * 0.6, z - (mark === 'cut' ? 0.25 : 0), 0, 0, 0, step * (big ? 1.01 : 0.92), big ? 0.46 : mark === 'cut' ? 0.16 : 0.26, deep, big ? BLUE : mark === 'cut' ? DIM : CREAM);
    }
  }
  const wide = Math.max(...ends);
  const labels = blocked ? [] : tokens.flatMap((t, k) => {
    const own = t.sealed ? cells.filter((cell) => cell[2] === k) : [];
    return own.length ? [[((own[0][1] + own[own.length - 1][1]) / 2 - (wide - 1) / 2) * step, ((lines - 1) / 2 - own[0][0]) * 0.6, 0.24]] : [];
  });
  return { w: 6.4, h: Math.max(3, lines * 0.6 + 1), front: true, labels, lit: HALF, info: (i) => (Math.floor(i / Math.max(1, cells.length)) < layers ? cells[i % cells.length]?.[2] : undefined) };
}

// Lost & Found: two bottles, half the boxes each. A match slots them into one another, ring by ring.
const girth = (y) => { // radius of the bottle from bottom (0) to top (1)
  if (y < 0.62) return 0.62;
  if (y < 0.76) return 0.62 - 0.36 * Math.sin(((y - 0.62) / 0.14) * (Math.PI / 2));
  return y < 0.84 ? 0.26 : 0.32;
};
function bottles(a, { matched, near }) {
  const RINGS = 32;
  const ROUND = 16;
  const H = 3.1;
  const apart = matched ? 0 : 1.75 - near * 0.7;
  for (let i = 0; i < COUNT; i++) {
    const other = i >= COUNT / 2;
    const ring = Math.floor((i % (COUNT / 2)) / ROUND);
    const y = matched ? (ring * 2 + (other ? 1 : 0) + 0.5) / (RINGS * 2) : (ring + 0.5) / RINGS;
    const th = (((i % ROUND) + (matched && other ? 0.5 : 0)) / ROUND) * Math.PI * 2;
    const rad = girth(y);
    const tall = H / RINGS / (matched ? 2 : 1);
    set(a, i, (other ? apart : -apart) + Math.cos(th) * rad, (y - 0.5) * H, Math.sin(th) * rad, 0, -th, 0, 0.1, tall * 0.8, ((Math.PI * 2 * rad) / ROUND) * 0.9, other ? BLUE : CREAM);
  }
  const top = H / 2 + 0.12;
  return { w: matched ? 4.2 : 5.4, h: 4.3, front: true, labels: matched ? [[0, top, 0]] : [[-apart, top, 0], [apart, top, 0]] };
}

// Cadence: a figure 34 units tall, cut into boxes. Only its surface is kept, and every box knows its muscle.
const between = (p, a, b, ra, rb) => { // inside a limb that tapers from a to b
  const d = b.map((v, k) => v - a[k]);
  const t = Math.min(1, Math.max(0, d.reduce((n, v, k) => n + v * (p[k] - a[k]), 0) / d.reduce((n, v) => n + v * v, 0)));
  return Math.hypot(...p.map((v, k) => v - a[k] - d[k] * t)) <= ra + (rb - ra) * t;
};
const WAIST = [[14, 3.3, 2], [16, 3.9, 2.4], [19.5, 3.1, 1.9], [23.5, 4.5, 2.5], [26, 4.4, 2.2], [27.4, 2.6, 1.5]]; // height, half width, half depth
function muscleAt(x, y, z) { // undefined = empty space, '' = body without a named muscle
  const p = [Math.abs(x), y, z];
  const front = z > 0;
  if (Math.hypot(p[0] / 2.25, (y - 31.3) / 2.75, z / 2.4) <= 1) return '';
  if (Math.hypot(p[0] - 5.5, y - 25.2, z) <= 1.95) return z > 0.5 ? 'FRONT_DELTS' : z < -0.5 ? 'REAR_DELTS' : 'SIDE_DELTS';
  if (between(p, [6.3, 24.4, 0], [8, 20, 0], 1.5, 1.3)) return front ? 'BICEPS' : 'TRICEPS';
  if (between(p, [8, 20, 0], [9.5, 15.6, 0.6], 1.4, 0.8)) return 'FOREARMS';
  if (between(p, [9.7, 15, 0.7], [10, 13.7, 0.8], 0.95, 0.8)) return '';
  const k = WAIST.findIndex(([h], j) => j < WAIST.length - 1 && y >= h && y <= WAIST[j + 1][0]);
  if (k >= 0) {
    const [h0, w0, d0] = WAIST[k];
    const [h1, w1, d1] = WAIST[k + 1];
    const t = (y - h0) / (h1 - h0);
    if (Math.hypot(p[0] / (w0 + (w1 - w0) * t), z / (d0 + (d1 - d0) * t)) <= 1) {
      if (front) return y >= 22.3 ? 'CHEST' : y >= 16.5 && p[0] <= 2.6 ? 'ABS' : '';
      if (y < 17) return 'GLUTES';
      if (y < 19.5) return 'LOWER_BACK';
      return y >= 25 || (p[0] <= 1.2 && y >= 22.5) ? 'TRAPS' : 'LATS';
    }
  }
  if (between(p, [0, 26.5, 0], [0, 29, 0], 1.7, 1.3)) return front ? '' : 'TRAPS';
  if (!front && Math.hypot(p[0] - 1.9, y - 15.2, z + 0.9) <= 2) return 'GLUTES';
  if (between(p, [2.05, 15.5, 0], [2.4, 9, 0], 2.1, 1.45)) return front ? 'QUADS' : 'HAMSTRINGS';
  if (between(p, [2.4, 9, 0], [2.5, 6.8, -0.2], 1.4, 1.5) || between(p, [2.5, 6.8, -0.2], [2.6, 1.6, 0], 1.5, 0.85)) return front || y < 4 ? '' : 'CALVES';
  if (p[0] >= 1.7 && p[0] <= 3.5 && y <= 1.6 && z >= -1.3 && z <= 2.6) return '';
  return undefined;
}
const CUT = 0.78; // size of one box; much smaller and the figure needs more than COUNT
let figure;
function buildFigure() {
  const spots = [];
  const inside = (x, y, z) => muscleAt(x, y, z) !== undefined;
  for (let y = CUT / 2; y < 34; y += CUT) {
    for (let x = CUT * -15.5; x < 12; x += CUT) {
      for (let z = CUT * -4; z < 3.2; z += CUT) {
        const m = muscleAt(x, y, z);
        if (m === undefined) continue;
        if ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].every(([i, j, k]) => inside(x + i * CUT, y + j * CUT, z + k * CUT))) continue;
        spots.push([x, y - 17, z, m]);
      }
    }
  }
  return spots;
}
function body(a, { load }) {
  figure ??= buildFigure();
  const peak = Math.max(1, ...Object.values(load));
  const pitch = 0.118;
  for (let i = 0; i < COUNT; i++) {
    const spot = figure[i];
    if (!spot) { set(a, i, 0, 0, 0, 0, 0, 0, 0, 0, 0, STONE); continue; }
    const [x, y, z, m] = spot;
    const share = (load[m] ?? 0) / peak;
    const s = pitch * CUT * (share ? 1 : 0.88);
    set(a, i, x * pitch, y * pitch, z * pitch, 0, 0, 0, s, s, s, share > 0.5 ? BLUE : share ? HALF : STONE);
  }
  return { w: 2.9, h: 4.35, info: (i) => figure[i]?.[3] || undefined };
}

// Emotion Analyzer: one bar per emotion, as tall as the models are sure.
function bars(a, { values, top }) {
  const N = values.length;
  const EACH = 160;
  const x = (c) => (c - (N - 1) / 2) * 1.02;
  const tall = (v) => 0.06 + (v / 100) * 3.1;
  for (let i = 0; i < COUNT; i++) {
    const c = Math.floor(i / EACH);
    const k = i % EACH;
    if (c >= N) { set(a, i, 0, FLOOR, 0, 0, 0, 0, 0, 0, 0, DIM); continue; }
    const layer = tall(values[c]) / 10;
    set(a, i, x(c) + ((k % 4) - 1.5) * 0.185, FLOOR + (Math.floor(k / 16) + 0.5) * layer, (Math.floor((k % 16) / 4) - 1.5) * 0.185, 0, 0, 0, 0.165, layer * 0.86, 0.165, c === top ? BLUE : CREAM);
  }
  return { w: 6.5, h: 4.5, front: true, labels: values.map((v, c) => [x(c), FLOOR + tall(v) + 0.2, 0]) };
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
  return { w: Math.max(2, w * 1.12), h: Math.max(1.6, size[1] * pitch * 1.3 + size[0] * pitch * 0.22), info: (i) => (i < total ? i : undefined) };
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

// Encrypted Drive: your files on the left, the same files as the server holds them on the right.
// Searching on the server also puts a sealed entry there for every word, and the search lights some of them up.
function drive(a, { files, word, found, onServer, entries, hits }) {
  const HALF_COUNT = COUNT / 2;
  const PAGE_BOXES = Math.floor(HALF_COUNT / files.length);
  const keys = [];
  const cell = (k) => [(k % 3) - 1, 1.5 - Math.floor(k / 3)];
  const hide = (i, x, y) => set(a, i, x, y, 0, 0, 0, 0, 0, 0, 0, DIM);
  for (let i = 0; i < HALF_COUNT; i++) { // a page per file, a bar per word
    const f = Math.floor(i / PAGE_BOXES);
    const k = i % PAGE_BOXES;
    if (f >= files.length) { hide(i, -1.75, 0); continue; }
    const [cx, cy] = cell(f);
    const x = -1.75 + cx * 0.98;
    const y = cy * 0.88 - 0.1;
    const hit = found.includes(f);
    const z = hit ? 0.3 : 0;
    if (k === 0) { set(a, i, x, y, z, 0, 0, 0, 0.86, 0.76, 0.05, hit ? BLUE : STONE); keys[i] = `f${f}`; continue; }
    let row = 0;
    let at = 0;
    const spots = files[f].map((w) => {
      const len = Math.min(0.7, w.length * 0.045);
      if (at && at + len > 0.72) { row += 1; at = 0; }
      const spot = [at + len / 2 - 0.36, 0.26 - row * 0.13, len];
      at += len + 0.05;
      return spot;
    });
    const spot = spots[k - 1];
    if (!spot) { hide(i, x, y); continue; }
    set(a, i, x + spot[0], y + spot[1], z + 0.045, 0, 0, 0, spot[2], 0.065, 0.04, hit && files[f][k - 1] === word ? CREAM : DIM);
    keys[i] = `f${f}`;
  }
  const BLOCK = 27; // 3 x 3 x 3 boxes per sealed file, all the same size
  const squeeze = onServer ? 0.56 : 1;
  for (let j = 0; j < HALF_COUNT; j++) {
    const i = HALF_COUNT + j;
    const f = Math.floor(j / BLOCK);
    if (f < files.length) {
      const k = j % BLOCK;
      const [cx, cy] = cell(f);
      const s = 0.19 * (onServer ? 0.72 : 1);
      set(a, i, 1.75 + cx * 0.98 + ((k % 3) - 1) * s, (cy * 0.88 - 0.1) * squeeze + (onServer ? 0.72 : 0) + ((Math.floor(k / 3) % 3) - 1) * s, (Math.floor(k / 9) - 1) * s, 0, 0, 0, s * 0.93, s * 0.93, s * 0.93, DIM);
      keys[i] = `b${f}`;
    } else {
      const e = j - files.length * BLOCK;
      const PER_ROW = 13;
      const x = 1.75 + ((e % PER_ROW) - (PER_ROW - 1) / 2) * 0.22;
      const y = -0.72 - Math.floor(e / PER_ROW) * 0.22;
      if (!onServer || e >= entries) { hide(i, e < entries ? x : 1.75, e < entries ? y : 0); continue; }
      const lit = hits.includes(e);
      const s = lit ? 0.21 : 0.15;
      set(a, i, x, y, lit ? 0.25 : 0, 0, 0, 0, s, s, s, lit ? CREAM : STONE);
      keys[i] = `e${e}`;
    }
  }
  return { w: 7, h: 4.5, front: true, lit: HALF, labels: [[-1.75, 1.72, 0], [1.75, 1.72, 0]], info: (i) => keys[i] };
}

// MediKiosk: one capsule per dose, a column per day. Days the paper doesn't mention stay grey.
function pills(a, { day, cols, days, mode }) { // days: null when the paper doesn't say
  const PILL = 18; // 6 slices of 3 turned boxes, so it looks round
  const w = Math.min(0.98, 5.4 / cols);
  const keys = [];
  const rows = day.length;
  const y = (row) => 1.05 - row * (1.9 / (rows - 1));
  const x = (c) => (c - (cols - 1) / 2) * w + 0.45;
  for (let i = 0; i < COUNT; i++) {
    const slot = Math.floor(i / PILL);
    const k = i % PILL;
    const row = Math.floor(slot / cols);
    const c = slot % cols;
    const dose = mode === 'one' ? slot === 0 : row < rows && Boolean(day[row]) && mode !== 'empty' && (!days || c < days);
    if (mode !== 'one' && row >= rows) { set(a, i, 0, -0.85, 0, 0, 0, 0, 0, 0, 0, DIM); continue; }
    if (!dose) { // an empty slot is a small flat tile
      const s = k === 0 && mode !== 'one' && mode !== 'stopped' ? Math.min(0.2, w * 0.4) : 0;
      set(a, i, mode === 'one' ? 0.45 : x(c), mode === 'one' ? 0.1 : y(row), 0, 0, 0, 0, s, s, 0.03 * (s ? 1 : 0), DIM);
      continue;
    }
    const slice = Math.floor(k / 3);
    const len = mode === 'one' ? 2.2 : w * 0.86;
    const fat = len * 0.36 * (slice === 0 || slice === 5 ? 0.7 : 1);
    const along = ((slice - 2.5) / 6) * len;
    const turn = (k % 3) * (Math.PI / 6);
    const sure = mode === 'one' || days || c === 0;
    const colour = mode === 'stopped' ? DIM : !sure ? DIM : slice < 3 ? BLUE : CREAM;
    if (mode === 'stopped') { // fallen over in a heap
      const tilt = noise(slot, 3) * 6;
      const px = (x(c) - 0.45) * 0.6 + (noise(slot, 1) - 0.5) * 0.7;
      const py = -0.7 + noise(slot, 2) * 0.55;
      set(a, i, px + Math.cos(tilt) * along, py + Math.sin(tilt) * along, (noise(slot, 4) - 0.5) * 1.2, turn, 0, tilt, (len / 6) * 0.98, fat, fat, colour);
    } else {
      set(a, i, (mode === 'one' ? 0.45 : x(c)) + along, mode === 'one' ? 0.1 : y(row), 0, turn, 0, 0, (len / 6) * 0.98, fat, fat, colour);
    }
    keys[i] = `${row}-${c}`;
  }
  const left = x(0) - w / 2 - 0.6;
  return { w: 7, h: 3.9, front: true, info: (i) => (mode === 'stopped' ? undefined : keys[i]), labels: mode === 'one' || mode === 'stopped' ? [] : day.map((_, row) => [left, y(row) - 0.12, 0]) };
}

// Pune Pocket: the evening from 18:00 to midnight, 5 minutes per slice, with curfew as a wall.
function evening(a, { plan, curfew, start }) {
  const SLICES = 72;
  const EACH = 14;
  const wide = 6.6 / SLICES;
  const keys = [];
  const x = (minute) => ((minute - start) / 5 - SLICES / 2) * wide;
  const wall = Math.round((curfew - start) / 5);
  for (let i = 0; i < COUNT; i++) {
    const s = Math.floor(i / EACH);
    const k = i % EACH;
    const at = start + s * 5 + 2.5;
    const px = x(at);
    if (s >= SLICES) { set(a, i, 0, -1.2, 0, 0, 0, 0, 0, 0, 0, DIM); continue; }
    const here = plan ? plan.stops.findIndex((p) => at >= p.arrive && at < p.leave) : -1;
    const moving = plan && here < 0 && at < plan.home;
    if (s === wall) {
      set(a, i, px, -1.2 + (k + 0.5) * 0.19, 0, 0, 0, 0, wide * 0.95, 0.175, 0.62, CREAM);
      keys[i] = 'wall';
      continue;
    }
    const tall = here >= 0 ? 7 : moving ? 2 : s < wall ? 1 : 0;
    const level = Math.floor(k / 2);
    if (level >= tall) { set(a, i, px, -1.2, 0, 0, 0, 0, 0, 0, 0, DIM); continue; }
    set(a, i, px, -1.2 + (level + 0.5) * 0.16, ((k % 2) - 0.5) * 0.24, 0, 0, 0, wide * 0.9, 0.145, 0.22, here >= 0 ? (here % 2 ? HALF : BLUE) : moving ? STONE : DIM);
    if (here >= 0) keys[i] = String(here); else if (moving) keys[i] = 'trip';
  }
  const labels = (plan?.stops ?? []).map((p, n) => [x((p.arrive + p.leave) / 2), 0.12 + (n % 2) * 0.56, 0]);
  return { w: 7, h: 3.9, front: true, info: (i) => keys[i], labels: [...labels, [x(curfew + 2.5), 1.58, 0]] };
}

const NEAR = [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]];
const SHAPES = { sealed, columns, message, bottles, body, bars, lattice, reel, drive, pills, evening };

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
  let marked; // what is lit up: a word, a muscle
  let unlit = [];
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
      onLabels(goal.labels.map((_, i) => {
        const p = labels[i];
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
  const io = new IntersectionObserver((seen) => { visible = seen[seen.length - 1].isIntersecting; last = performance.now(); wake(); });
  io.observe(canvas);

  return {
    show(shape, params) {
      goal = SHAPES[shape](target, params);
      goal.labels?.forEach((p, i) => { labels[i] ??= [...p]; });
      marked = undefined;
      settling = true;
      wake();
    },
    // which word or muscle a box belongs to
    info: (i) => (i < 0 ? undefined : goal.info?.(i)),
    // light up every box of one word or muscle, or none
    mark(what) {
      if (what === marked) return;
      if (marked !== undefined) unlit.forEach(([o, colour]) => { target[o] = colour; });
      unlit = [];
      marked = what;
      for (let i = 0; what !== undefined && i < COUNT; i++) {
        const o = i * F + 9;
        if (goal.info(i) === what) { unlit.push([o, target[o]]); target[o] = goal.lit ?? CREAM; }
      }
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
      renderer.forceContextLoss();
    },
  };
}

/*
 * Faithful real-time Web Canvas port of lily_bouquet.py
 * ASCII / code-token 3D rotating lily bouquet, roses, foliage, pleated pink
 * wrapping paper, satin ribbon bow, blue Morpho butterfly, and fairy-dust intro.
 */
(() => {
  "use strict";

  // ── Configuration (matching lily_bouquet.py) ─────────────────────────────
  const LOOP_SECONDS = 11.0;
  const START_ANGLE = 30.0;
  const BACKGROUND = [5, 5, 5];
  const SEED = 4;

  const INTRO_SECONDS = 4.0;
  const INTRO_FLIGHT = 0.22;
  const INTRO_DOTS = 14000;
  const INTRO_DOT_SIZE = 2.0;
  const INTRO_TURNS = 1.3;
  const INTRO_GLOW = 0.14;
  const BLOOM_START = 0.52;
  const BLOOM_END = 1.0;

  const LILY_RINGS = [
    [3, 27.0, 30.0],
    [6, 70.0, 0.0],
  ];
  const LILY_LENGTH = 1.22;
  const PETAL_WIDTH = 0.33;
  const SEPAL_WIDTH = 0.22;
  const DEW_PER_PETAL = 4;
  const ROSE_SIZE = 0.43;
  const ROSE_CREAM_RATIO = 0.40;
  const LEAF_COUNT = 26;
  const BREATH = 0.05;

  const BUTTERFLY = true;
  const BUTTERFLY_SPAN = 1.35;
  const BUTTERFLY_FLAPS = 30;

  const CLOSEUP_LILY = 1;
  const CLOSEUP_ZOOM = 1.58;
  const CLOSEUP_TIMES = [0.18, 0.40, 0.62, 0.86];
  const CLOSEUP_SLOWDOWN = 0.62;

  const CAMERA_TILT = 30.0;
  const CAMERA_DISTANCE = 17.0;
  const VIEW_WIDTH = 7.35;
  const CENTER_HEIGHT = 0.92;

  const CELL_FILL = 0.58;
  const BRIGHTNESS = 1.24;
  const OUTLINE = 0.55;
  const PAPER_GRAIN = 1.45;
  const REF_WIDTH = 1080;

  // Color palette
  const LILY_WHITE = [255, 242, 248];
  const LILY_PINK = [250, 98, 168];
  const LILY_DEEP = [214, 14, 100];
  const LILY_SPOT = [122, 0, 44];
  const LILY_THROAT = [190, 216, 84];
  const PETAL_SHADOW = [236, 128, 184];
  const FILAMENT_COLOR = [224, 226, 172];
  const ANTHER_COLOR = [164, 60, 16];
  const STIGMA_COLOR = [150, 70, 110];
  const ROSE_PINK = [244, 150, 150];
  const ROSE_PINK_DARK = [128, 34, 52];
  const ROSE_CREAM = [250, 230, 188];
  const ROSE_CREAM_DARK = [146, 98, 56];
  const LEAF_LIGHT = [104, 158, 74];
  const LEAF_DARK = [16, 46, 26];
  const PAPER_LIGHT = [246, 164, 184];
  const PAPER_DARK = [150, 62, 92];
  const RIBBON_LIGHT = [255, 236, 226];
  const RIBBON_DARK = [176, 120, 124];
  const MORPHO_LIGHT = [120, 222, 255];
  const MORPHO_BLUE = [26, 120, 246];
  const MORPHO_EDGE = [22, 34, 84];
  const DUST_COLOR = [150, 226, 255];
  const PAPER_RIM = [255, 226, 232];
  const DEW_WHITE = [255, 250, 255];
  const BODY_COLOR = [92, 70, 62];
  const GLOW_COLOR = [255, 244, 248];
  const MORPHO_DOT = [230, 240, 255];

  // Material indices
  const EMPTY_M = 0;
  const LILY_M = 1;
  const STAMEN_M = 2;
  const ROSE_M = 3;
  const LEAF_M = 4;
  const PAPER_M = 5;
  const RIBBON_M = 6;
  const WING_M = 7;
  const DEW_M = 8;

  const SHINE_TABLE = new Float32Array([0, 0.13, 0.25, 0.04, 0.12, 0.10, 0.38, 0.30, 0.20]);
  const AMBIENT_TABLE = new Float32Array([0, 0.50, 0.54, 0.46, 0.38, 0.60, 0.58, 0.66, 0.62]);

  const TOKENS = [
    [" ", " ", " "],
    ["~;", "lily()", "bloom{}lily()"],
    ["i;", "ij", "01"],
    ["(;)", "rose()", "rose(){}"],
    [";,", "leaf;", "leaf()"],
    [":;", "wrap=", "paper[]="],
    ["=-", "bow()", "ribbon[]"],
    ["\\/", "fly()", "morpho{}"],
    ["o", "o", "@"],
  ];

  const TAU = Math.PI * 2;
  const GOLDEN = Math.PI * (3.0 - Math.sqrt(5.0));
  const DEG = Math.PI / 180.0;
  const DOME_CENTER = [0.0, -0.45, 0.0];

  function norm3(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1e-9;
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  const KEY_LIGHT = norm3([-0.50, 0.68, 0.54]);
  const RIM_LIGHT = norm3([0.80, 0.35, 0.10]);

  // ── Seeded PRNG (mulberry32 + Box-Muller gaussian) ────────────────────────
  class RNG {
    constructor(seed) {
      this.s = seed >>> 0;
      this._hasSpare = false;
      this._spare = 0;
    }
    random() {
      let t = (this.s += 0x6d2b79f5) >>> 0;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    uniform(lo, hi) {
      return lo + (hi - lo) * this.random();
    }
    normal(mean = 0, std = 1) {
      if (this._hasSpare) {
        this._hasSpare = false;
        return mean + std * this._spare;
      }
      let u = 0, v = 0;
      while (u === 0) u = this.random();
      while (v === 0) v = this.random();
      const mag = Math.sqrt(-2.0 * Math.log(u));
      this._spare = mag * Math.sin(TAU * v);
      this._hasSpare = true;
      return mean + std * mag * Math.cos(TAU * v);
    }
  }

  // ── Math helpers ─────────────────────────────────────────────────────────
  function clamp(x, lo, hi) {
    return x < lo ? lo : x > hi ? hi : x;
  }

  function smoothstep(lo, hi, x) {
    const t = clamp((x - lo) / (hi - lo), 0, 1);
    return t * t * (3.0 - 2.0 * t);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function interp1d(x, xp, fp) {
    const n = xp.length;
    if (x <= xp[0]) return fp[0];
    if (x >= xp[n - 1]) return fp[n - 1];
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (xp[mid] <= x) lo = mid;
      else hi = mid;
    }
    const t = (x - xp[lo]) / (xp[hi] - xp[lo]);
    return fp[lo] + (fp[hi] - fp[lo]) * t;
  }

  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  function dot3(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function direction(polar, azimuth) {
    const sp = Math.sin(polar);
    return [sp * Math.sin(azimuth), Math.cos(polar), sp * Math.cos(azimuth)];
  }

  function flowerFrame(axis, spin) {
    const ref = Math.abs(axis[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
    const side = norm3(cross3(ref, axis));
    const other = cross3(side, axis);
    const c = Math.cos(spin);
    const s = Math.sin(spin);
    // 3x3 row-major matrix: rows are [row0, axis, row2]
    return [
      c * side[0] + s * other[0], c * side[1] + s * other[1], c * side[2] + s * other[2],
      axis[0], axis[1], axis[2],
      c * other[0] - s * side[0], c * other[1] - s * side[1], c * other[2] - s * side[2],
    ];
  }

  function bezier(pts, n) {
    const out = new Float32Array(n * 3);
    const p0 = pts[0], p1 = pts[1], p2 = pts[2], p3 = pts[3];
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0;
      const mt = 1 - t;
      const b0 = mt * mt * mt;
      const b1 = 3 * t * mt * mt;
      const b2 = 3 * t * t * mt;
      const b3 = t * t * t;
      out[i * 3] = b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0];
      out[i * 3 + 1] = b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1];
      out[i * 3 + 2] = b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2];
    }
    return out;
  }

  function pathLength(path) {
    const n = path.length / 3;
    let sum = 0;
    for (let i = 1; i < n; i++) {
      sum += Math.hypot(
        path[i * 3] - path[(i - 1) * 3],
        path[i * 3 + 1] - path[(i - 1) * 3 + 1],
        path[i * 3 + 2] - path[(i - 1) * 3 + 2]
      );
    }
    return sum;
  }

  function resample(path, n) {
    const oldN = path.length / 3;
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? (i / (n - 1)) * (oldN - 1) : 0;
      const i0 = Math.min(oldN - 1, Math.floor(u));
      const i1 = Math.min(oldN - 1, i0 + 1);
      const t = u - i0;
      out[i * 3] = path[i0 * 3] + (path[i1 * 3] - path[i0 * 3]) * t;
      out[i * 3 + 1] = path[i0 * 3 + 1] + (path[i1 * 3 + 1] - path[i0 * 3 + 1]) * t;
      out[i * 3 + 2] = path[i0 * 3 + 2] + (path[i1 * 3 + 2] - path[i0 * 3 + 2]) * t;
    }
    return out;
  }

  function spreadOrder(rows, cols) {
    const out = new Float32Array(rows * cols);
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      const br = r * 0.7548776662;
      for (let c = 0; c < cols; c++) {
        out[idx++] = (br + c * 0.5698402910) % 1.0;
      }
    }
    return out;
  }

  function sheetNormals(grid, rows, cols) {
    const out = new Float32Array(rows * cols * 3);
    for (let r = 0; r < rows; r++) {
      const r0 = r > 0 ? r - 1 : 0;
      const r1 = r < rows - 1 ? r + 1 : rows - 1;
      const rs = r === 0 || r === rows - 1 ? 1.0 : 2.0;
      for (let c = 0; c < cols; c++) {
        const c0 = c > 0 ? c - 1 : 0;
        const c1 = c < cols - 1 ? c + 1 : cols - 1;
        const cs = c === 0 || c === cols - 1 ? 1.0 : 2.0;
        const ar = (r1 * cols + c) * 3;
        const br = (r0 * cols + c) * 3;
        const ac = (r * cols + c1) * 3;
        const bc = (r * cols + c0) * 3;
        const ux = (grid[ar] - grid[br]) / rs;
        const uy = (grid[ar + 1] - grid[br + 1]) / rs;
        const uz = (grid[ar + 2] - grid[br + 2]) / rs;
        const vx = (grid[ac] - grid[bc]) / cs;
        const vy = (grid[ac + 1] - grid[bc + 1]) / cs;
        const vz = (grid[ac + 2] - grid[bc + 2]) / cs;
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz) || 1e-9;
        const o = (r * cols + c) * 3;
        out[o] = nx / l;
        out[o + 1] = ny / l;
        out[o + 2] = nz / l;
      }
    }
    return out;
  }

  function tube(path, profile, spacing) {
    const n = Math.max(3, Math.floor(pathLength(path) / spacing));
    const center = resample(path, n);
    const prof = Array.isArray(profile) ? profile : [profile];
    const px = prof.map((_, i) => (prof.length > 1 ? i / (prof.length - 1) : 0));
    const r = new Float32Array(n);
    let rMax = 0;
    for (let i = 0; i < n; i++) {
      const val = interp1d(n > 1 ? i / (n - 1) : 0, px, prof);
      r[i] = val;
      if (val > rMax) rMax = val;
    }
    const m = Math.max(6, Math.floor((TAU * rMax) / spacing));
    const pos = new Float32Array(n * m * 3);
    const nrm = new Float32Array(n * m * 3);
    const upRef = [0.31, 0.22, 0.92];
    for (let i = 0; i < n; i++) {
      const i0 = i > 0 ? i - 1 : 0;
      const i1 = i < n - 1 ? i + 1 : n - 1;
      const tang = norm3([
        center[i1 * 3] - center[i0 * 3],
        center[i1 * 3 + 1] - center[i0 * 3 + 1],
        center[i1 * 3 + 2] - center[i0 * 3 + 2],
      ]);
      const side = norm3(cross3(tang, upRef));
      const up = cross3(side, tang);
      const rad = r[i];
      const cx = center[i * 3], cy = center[i * 3 + 1], cz = center[i * 3 + 2];
      for (let j = 0; j < m; j++) {
        const a = (TAU * j) / m;
        const ca = Math.cos(a), sa = Math.sin(a);
        const nx = side[0] * ca + up[0] * sa;
        const ny = side[1] * ca + up[1] * sa;
        const nz = side[2] * ca + up[2] * sa;
        const idx = (i * m + j) * 3;
        nrm[idx] = nx;
        nrm[idx + 1] = ny;
        nrm[idx + 2] = nz;
        pos[idx] = cx + nx * rad;
        pos[idx + 1] = cy + ny * rad;
        pos[idx + 2] = cz + nz * rad;
      }
    }
    return { pos, nrm, count: n * m };
  }

  // ── Point Cloud Builder ──────────────────────────────────────────────────
  class Points {
    constructor() {
      this.parts = [];
      this.done = [];
      this.chunks = [];
      this.raw = [];
      this.total = 0;
    }

    add(pos, nrm, col, material, order = null) {
      const count = pos.length / 3;
      if (count === 0) return;
      let ord = order;
      if (!ord) {
        ord = new Float32Array(count);
        for (let i = 0; i < count; i++) ord[i] = (i * 0.6180339887) % 1.0;
      }
      this.parts.push({ pos, nrm, col, material, ord, count });
    }

    close(axis = [0, 0, 0], hidden = -1.0) {
      this.raw = this.parts.map((p) => p.pos);
      let count = 0;
      for (const p of this.parts) count += p.count;
      if (count === 0) {
        this.parts = [];
        return;
      }
      const pos = new Float32Array(count * 3);
      const nrm = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const ord = new Float32Array(count);
      const mat = new Int8Array(count);
      let off = 0;
      for (const p of this.parts) {
        pos.set(p.pos, off * 3);
        nrm.set(p.nrm, off * 3);
        col.set(p.col, off * 3);
        ord.set(p.ord, off);
        mat.fill(p.material, off, off + p.count);
        off += p.count;
      }
      this.parts = [];

      const rank = new Int32Array(count);
      for (let i = 0; i < count; i++) rank[i] = i;
      rank.sort((a, b) => ord[a] - ord[b]);

      const sPos = new Float32Array(count * 3);
      const sNrm = new Float32Array(count * 3);
      const sCol = new Float32Array(count * 3);
      const sMat = new Int8Array(count);

      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (let i = 0; i < count; i++) {
        const r = rank[i];
        const x = pos[r * 3], y = pos[r * 3 + 1], z = pos[r * 3 + 2];
        sPos[i * 3] = x; sPos[i * 3 + 1] = y; sPos[i * 3 + 2] = z;
        sNrm[i * 3] = nrm[r * 3]; sNrm[i * 3 + 1] = nrm[r * 3 + 1]; sNrm[i * 3 + 2] = nrm[r * 3 + 2];
        sCol[i * 3] = col[r * 3]; sCol[i * 3 + 1] = col[r * 3 + 1]; sCol[i * 3 + 2] = col[r * 3 + 2];
        sMat[i] = mat[r];
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      }
      const center = [(minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5];
      let radius = 0;
      for (let i = 0; i < count; i++) {
        const d = Math.hypot(
          sPos[i * 3] - center[0],
          sPos[i * 3 + 1] - center[1],
          sPos[i * 3 + 2] - center[2]
        );
        if (d > radius) radius = d;
      }
      this.done.push({ pos: sPos, nrm: sNrm, col: sCol, mat: sMat, count });
      this.chunks.push({ start: this.total, count, center, radius, axis, hidden });
      this.total += count;
    }

    build() {
      const n = this.total;
      const pos = new Float32Array(n * 3);
      const nrm = new Float32Array(n * 3);
      const col = new Float32Array(n * 3);
      const mat = new Int8Array(n);
      let off = 0;
      for (const d of this.done) {
        pos.set(d.pos, off * 3);
        nrm.set(d.nrm, off * 3);
        col.set(d.col, off * 3);
        mat.set(d.mat, off);
        off += d.count;
      }
      return { pos, nrm, col, mat, chunks: this.chunks, count: n };
    }
  }

  // ── Arrangement ──────────────────────────────────────────────────────────
  function arrange() {
    const rng = new RNG(SEED);
    const lilies = [];
    for (const [count, polar, turn] of LILY_RINGS) {
      for (let k = 0; k < count; k++) {
        lilies.push(
          direction(
            (polar + rng.uniform(-3, 3)) * DEG,
            (TAU * k) / count + (turn + rng.uniform(-4, 4)) * DEG
          )
        );
      }
    }
    const cosFloor = Math.cos(93.0 * DEG);
    const cosLily = Math.cos(0.30);
    const cosRose = Math.cos(0.42);
    const roses = [];
    for (let i = 0; i < 6500; i++) {
      const s = norm3([rng.normal(), rng.normal(), rng.normal()]);
      if (s[1] <= cosFloor) continue;
      let clear = true;
      for (let j = 0; j < lilies.length; j++) {
        if (dot3(s, lilies[j]) >= cosLily) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;
      for (let j = 0; j < roses.length; j++) {
        if (dot3(s, roses[j]) >= cosRose) {
          clear = false;
          break;
        }
      }
      if (clear) roses.push(s);
    }
    return { lilies, roses };
  }

  function visibleFromOutside(pos, size) {
    const n = pos.length / 3;
    const seen = new Uint8Array(n);
    const views = [[0, 0]];
    for (const polar of [0.45, 0.90, 1.35]) {
      for (let k = 0; k < 10; k++) views.push([polar, (TAU * k) / 10]);
    }
    const xs = new Float32Array(n);
    const ys = new Float32Array(n);
    const ds = new Float32Array(n);
    const cs = new Int32Array(n);
    const rs = new Int32Array(n);
    for (const [polar, azimuth] of views) {
      const axis = direction(polar, azimuth);
      const f = flowerFrame(axis, 0.0);
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (let i = 0; i < n; i++) {
        const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2];
        const x = px * f[0] + py * f[1] + pz * f[2];
        const d = px * f[3] + py * f[4] + pz * f[5];
        const y = px * f[6] + py * f[7] + pz * f[8];
        xs[i] = x; ds[i] = d; ys[i] = y;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
      const cols = Math.floor((maxX - minX) / size) + 1;
      const rows = Math.floor((maxY - minY) / size) + 1;
      const top = new Float32Array(rows * cols);
      top.fill(-Infinity);
      for (let i = 0; i < n; i++) {
        const c = Math.floor((xs[i] - minX) / size);
        const r = Math.floor((ys[i] - minY) / size);
        cs[i] = c; rs[i] = r;
        const idx = r * cols + c;
        if (ds[i] > top[idx]) top[idx] = ds[i];
      }
      for (let i = 0; i < n; i++) {
        const idx = rs[i] * cols + cs[i];
        if (ds[i] >= top[idx] - 0.04) seen[i] = 1;
      }
    }
    return seen;
  }

  // ── Roses ────────────────────────────────────────────────────────────────
  function buildRose(points, axis, light, dark, spin, spacing, lilyDirs, kept) {
    const f = flowerFrame(axis, spin);
    const ox = DOME_CENTER[0] + axis[0] * 1.60;
    const oy = DOME_CENTER[1] + axis[1] * 1.60;
    const oz = DOME_CENTER[2] + axis[2] * 1.60;
    const petals = 17;
    const cosA = Math.cos(0.50), cosB = Math.cos(0.18);

    for (let k = 0; k < petals; k++) {
      const q = k / (petals - 1);
      const reach = ROSE_SIZE * (0.95 + 0.22 * q);
      const span = 1.35 - 0.50 * q;
      const ns = Math.max(6, Math.floor((0.75 * reach) / spacing));
      const nu = Math.max(6, Math.floor((2 * span * ROSE_SIZE * (0.25 + 0.75 * q)) / spacing));
      const total = ns * nu;
      const grid = new Float32Array(total * 3);
      const col = new Float32Array(total * 3);
      const ord = spreadOrder(ns, nu);
      const lean = (3 + 62 * Math.pow(q, 1.15)) * DEG;
      const sinLean = Math.sin(lean), cosLean = Math.cos(lean);
      const waveK = 0.08 * Math.sin(k * 2.1);

      for (let i = 0; i < ns; i++) {
        const s = ns > 1 ? 0.25 + (0.75 * i) / (ns - 1) : 1;
        const curl = 0.55 * q * smoothstep(0.62, 1.0, s);
        const toneBase = smoothstep(0.62, 1.0, s) * (0.85 + 0.15 * q) + waveK;
        const t = clamp(toneBase, 0, 1);
        const br = lerp(dark[0], light[0], t);
        const bg = lerp(dark[1], light[1], t);
        const bb = lerp(dark[2], light[2], t);

        for (let j = 0; j < nu; j++) {
          const u = nu > 1 ? -1 + (2 * j) / (nu - 1) : 0;
          const edge = 1.0 - 0.20 * Math.pow(Math.abs(u), 2.6);
          const radius =
            0.035 + 0.11 * q + reach * s * edge * sinLean * 0.80 + 0.11 * curl + 0.03 * u * (1 - 0.4 * q);
          const height =
            reach * s * edge * cosLean * (1.0 - 0.12 * q) - 0.09 * curl + 0.06 * (1 - q);
          const angle = GOLDEN * k + u * span;
          const lx = radius * Math.cos(angle);
          const ly = height;
          const lz = radius * Math.sin(angle);
          const px = ox + lx * f[0] + ly * f[3] + lz * f[6];
          const py = oy + lx * f[1] + ly * f[4] + lz * f[7];
          const pz = oz + lx * f[2] + ly * f[5] + lz * f[8];
          const idx = i * nu + j;
          grid[idx * 3] = px; grid[idx * 3 + 1] = py; grid[idx * 3 + 2] = pz;

          const dn = norm3([px - DOME_CENTER[0], py - DOME_CENTER[1], pz - DOME_CENTER[2]]);
          let cover = -1;
          for (let l = 0; l < lilyDirs.length; l++) {
            const d = dot3(dn, lilyDirs[l]);
            if (d > cover) cover = d;
          }
          const shade1 = 1.0 - 0.28 * smoothstep(cosA, cosB, cover);
          const shade2 = 1.0 - 0.45 * smoothstep(0.70, 1.22, radius / ROSE_SIZE);
          const mult = shade1 * shade2;
          col[idx * 3] = br * mult;
          col[idx * 3 + 1] = bg * mult;
          col[idx * 3 + 2] = bb * mult;
        }
      }
      const nrm = sheetNormals(grid, ns, nu);
      if (kept) {
        const mask = kept[k];
        let kc = 0;
        for (let i = 0; i < total; i++) if (mask[i]) kc++;
        if (kc === 0) continue;
        const kp = new Float32Array(kc * 3);
        const kn = new Float32Array(kc * 3);
        const kcol = new Float32Array(kc * 3);
        const ko = new Float32Array(kc);
        let o = 0;
        for (let i = 0; i < total; i++) {
          if (!mask[i]) continue;
          kp[o * 3] = grid[i * 3]; kp[o * 3 + 1] = grid[i * 3 + 1]; kp[o * 3 + 2] = grid[i * 3 + 2];
          kn[o * 3] = nrm[i * 3]; kn[o * 3 + 1] = nrm[i * 3 + 1]; kn[o * 3 + 2] = nrm[i * 3 + 2];
          kcol[o * 3] = col[i * 3]; kcol[o * 3 + 1] = col[i * 3 + 1]; kcol[o * 3 + 2] = col[i * 3 + 2];
          ko[o] = ord[i];
          o++;
        }
        points.add(kp, kn, kcol, ROSE_M, ko);
      } else {
        points.add(grid, nrm, col, ROSE_M, ord);
      }
    }
    points.close(axis, -0.60);
  }

  function roseVisibility(spacing) {
    const sample = new Points();
    const up = [0, 1, 0];
    buildRose(sample, up, ROSE_PINK, ROSE_PINK_DARK, 0.0, spacing, [up], null);
    let total = 0;
    for (const r of sample.raw) total += r.length;
    const all = new Float32Array(total);
    let off = 0;
    for (const r of sample.raw) {
      all.set(r, off);
      off += r.length;
    }
    const seen = visibleFromOutside(all, spacing * 2.0);
    const masks = [];
    off = 0;
    for (const r of sample.raw) {
      const cnt = r.length / 3;
      masks.push(seen.subarray(off, off + cnt));
      off += cnt;
    }
    return masks;
  }

  // ── Foliage & Spiky Leaves ───────────────────────────────────────────────
  function buildLeaves(points, rng, spacing, roseDirs, lilyDirs) {
    const count = Math.floor((TAU * 2 * 1.56 * 1.56) / Math.pow(1.3 * spacing, 2));
    const cosHole = Math.cos(0.20);
    const buckets = roseDirs.map(() => ({ pos: [], nrm: [], col: [] }));

    for (let i = 0; i < count; i++) {
      const height = 1.0 - (2.0 * (i + 0.5)) / count;
      if (height <= -0.37) continue;
      const turn = GOLDEN * i;
      const ring = Math.sqrt(Math.max(0, 1.0 - height * height));
      const dx = ring * Math.sin(turn), dy = height, dz = ring * Math.cos(turn);
      let best = 0, bestDot = -2;
      for (let r = 0; r < roseDirs.length; r++) {
        const d = dx * roseDirs[r][0] + dy * roseDirs[r][1] + dz * roseDirs[r][2];
        if (d > bestDot) { bestDot = d; best = r; }
      }
      if (bestDot >= cosHole) continue;
      const az = Math.atan2(dx, dz);
      const polar = Math.acos(clamp(dy, -1, 1));
      const tone = 0.28 + 0.22 * Math.sin(9 * turn + 14 * polar) * Math.sin(17 * polar - 4 * turn);
      const b = buckets[best];
      b.pos.push(DOME_CENTER[0] + dx * 1.56, DOME_CENTER[1] + dy * 1.56, DOME_CENTER[2] + dz * 1.56);
      b.nrm.push(dx, dy, dz);
      b.col.push(
        lerp(LEAF_DARK[0], LEAF_LIGHT[0], tone) * 0.6,
        lerp(LEAF_DARK[1], LEAF_LIGHT[1], tone) * 0.6,
        lerp(LEAF_DARK[2], LEAF_LIGHT[2], tone) * 0.6
      );
    }

    for (let k = 0; k < roseDirs.length; k++) {
      const b = buckets[k];
      if (b.pos.length === 0) continue;
      points.add(new Float32Array(b.pos), new Float32Array(b.nrm), new Float32Array(b.col), LEAF_M);
      points.close(roseDirs[k], -0.45);
    }

    const cosAvoid = Math.cos(0.36);
    for (let k = 0; k < LEAF_COUNT; k++) {
      const az = (TAU * (k + rng.uniform(-0.3, 0.3))) / LEAF_COUNT;
      const axis = direction(rng.uniform(58, 86) * DEG, az);
      let blocked = false;
      for (let l = 0; l < lilyDirs.length; l++) {
        if (dot3(lilyDirs[l], axis) > cosAvoid) { blocked = true; break; }
      }
      if (blocked) continue;
      let side = norm3(cross3(axis, [0, 1, 0]));
      const twist = rng.uniform(-0.5, 0.5);
      const axS = cross3(axis, side);
      side = norm3([side[0] + twist * axS[0], side[1] + twist * axS[1], side[2] + twist * axS[2]]);
      const back = cross3(side, axis);
      const length = rng.uniform(0.95, 1.25);
      const width = rng.uniform(0.13, 0.19);
      const ns = Math.max(8, Math.floor(length / spacing));
      const nv = Math.max(5, Math.floor((2 * width) / spacing));
      const grid = new Float32Array(ns * nv * 3);
      const col = new Float32Array(ns * nv * 3);
      const jTone = rng.uniform(-0.1, 0.1);
      for (let i = 0; i < ns; i++) {
        const s = ns > 1 ? i / (ns - 1) : 0;
        const w = width * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(s, 0.8))), 0.8);
        const along = 1.45 + length * s;
        for (let j = 0; j < nv; j++) {
          const v = nv > 1 ? -1 + (2 * j) / (nv - 1) : 0;
          const bOff = 0.22 * s * s + 0.05 * Math.abs(v);
          const idx = (i * nv + j) * 3;
          grid[idx] = DOME_CENTER[0] + axis[0] * along + side[0] * (w * v) + back[0] * bOff;
          grid[idx + 1] = DOME_CENTER[1] + axis[1] * along + side[1] * (w * v) + back[1] * bOff;
          grid[idx + 2] = DOME_CENTER[2] + axis[2] * along + side[2] * (w * v) + back[2] * bOff;
          const tone = clamp(0.35 + 0.45 * s - 0.35 * Math.exp(-Math.pow(v / 0.22, 2)) + jTone, 0, 1);
          col[idx] = lerp(LEAF_DARK[0], LEAF_LIGHT[0], tone);
          col[idx + 1] = lerp(LEAF_DARK[1], LEAF_LIGHT[1], tone);
          col[idx + 2] = lerp(LEAF_DARK[2], LEAF_LIGHT[2], tone);
        }
      }
      points.add(grid, sheetNormals(grid, ns, nv), col, LEAF_M, spreadOrder(ns, nv));
      points.close();
    }
  }

  // ── Wrapping Paper Cone ──────────────────────────────────────────────────
  function buildPaper(points, spacing) {
    const stops = [0.0, 0.10, 0.16, 0.50, 0.78, 1.0, 1.2];
    const radii = [0.95, 0.42, 0.36, 1.34, 2.16, 2.76, 3.18];
    const heights = [-5.15, -4.42, -4.10, -2.10, -0.80, 0.02, 0.52];
    const layers = [
      [5, 0.2, 0.0],
      [6, 0.75, 0.09],
    ];
    for (let layer = 0; layer < 2; layer++) {
      const [corners, turn, gap] = layers[layer];
      const na = Math.max(48, Math.floor((TAU * 2.5) / spacing));
      const ns = Math.max(40, Math.floor(6.4 / spacing));
      const grid = new Float32Array(ns * na * 3);
      const col = new Float32Array(ns * na * 3);
      const qArr = new Float32Array(ns * na);
      const rArr = new Float32Array(ns * na);
      const ord = spreadOrder(ns, na);
      const aArr = new Float32Array(na);

      for (let j = 0; j < na; j++) aArr[j] = (TAU * j) / na;
      for (let i = 0; i < ns; i++) {
        const s = ns > 1 ? i / (ns - 1) : 0;
        const rimMix = 0.75 * smoothstep(0.975, 0.99, s);
        const sBoost = 0.22 * smoothstep(0.35, 1.0, s);
        for (let j = 0; j < na; j++) {
          const a = aArr[j];
          const frac = ((a / TAU) * corners + turn) % 1.0;
          const wedge = Math.abs(frac * 2 - 1);
          const q = s * (0.84 + (0.25 - 0.05 * layer) * Math.pow(wedge, 1.2));
          const fold = Math.sin(a * corners * 3 + 1.4 * layer) + 0.5 * Math.sin(a * corners * 5 + 2.0);
          let r = interp1d(q, stops, radii) + gap * smoothstep(0.2, 0.8, q);
          r *= 1 + 0.040 * fold * smoothstep(0.02, 0.35, q) * (1 - 0.45 * q) + 0.05 * fold * smoothstep(0.12, 0.0, q);
          const y = interp1d(q, stops, heights) - 0.10 * layer * smoothstep(0.3, 0.9, q);
          const idx = i * na + j;
          qArr[idx] = q;
          rArr[idx] = r;
          grid[idx * 3] = r * Math.sin(a);
          grid[idx * 3 + 1] = y;
          grid[idx * 3 + 2] = r * Math.cos(a);
          const tone = clamp(0.62 + 0.10 * fold + sBoost - 0.45 * Math.exp(-Math.pow((q - 0.14) / 0.06, 2)), 0, 1);
          let cr = lerp(PAPER_DARK[0], PAPER_LIGHT[0], tone);
          let cg = lerp(PAPER_DARK[1], PAPER_LIGHT[1], tone);
          let cb = lerp(PAPER_DARK[2], PAPER_LIGHT[2], tone);
          col[idx * 3] = lerp(cr, PAPER_RIM[0], rimMix);
          col[idx * 3 + 1] = lerp(cg, PAPER_RIM[1], rimMix);
          col[idx * 3 + 2] = lerp(cb, PAPER_RIM[2], rimMix);
        }
      }
      const nrm = sheetNormals(grid, ns, na);
      const rChunks = 10, cChunks = 16;
      for (let rc = 0; rc < rChunks; rc++) {
        const r0 = Math.floor((rc * ns) / rChunks);
        const r1 = Math.floor(((rc + 1) * ns) / rChunks);
        for (let cc = 0; cc < cChunks; cc++) {
          const c0 = Math.floor((cc * na) / cChunks);
          const c1 = Math.floor(((cc + 1) * na) / cChunks);
          const kp = [], kn = [], kcol = [], ko = [];
          let qSum = 0, qCnt = 0;
          for (let i = r0; i < r1; i++) {
            for (let j = c0; j < c1; j++) {
              const idx = i * na + j;
              qSum += qArr[idx];
              qCnt++;
              if ((ord[idx] * 7.0) % 1.0 < (1.15 * rArr[idx]) / 2.9) {
                kp.push(grid[idx * 3], grid[idx * 3 + 1], grid[idx * 3 + 2]);
                kn.push(nrm[idx * 3], nrm[idx * 3 + 1], nrm[idx * 3 + 2]);
                kcol.push(col[idx * 3], col[idx * 3 + 1], col[idx * 3 + 2]);
                ko.push(ord[idx]);
              }
            }
          }
          if (kp.length === 0) continue;
          const midA = 0.5 * (aArr[c0] + aArr[Math.min(na - 1, c1 - 1)]);
          const inner = qSum / Math.max(1, qCnt) < 0.70;
          points.add(
            new Float32Array(kp),
            new Float32Array(kn),
            new Float32Array(kcol),
            PAPER_M,
            new Float32Array(ko)
          );
          points.close(inner ? [Math.sin(midA), 0, Math.cos(midA)] : [0, 0, 0], -0.15);
        }
      }
    }
  }

  // ── Satin Ribbon & Bow ───────────────────────────────────────────────────
  function buildRibbon(points, spacing) {
    const na = Math.max(24, Math.floor((TAU * 0.5) / spacing));
    const nh = Math.max(6, Math.floor(0.34 / spacing));
    const band = new Float32Array(nh * na * 3);
    const bCol = new Float32Array(nh * na * 3);
    for (let i = 0; i < nh; i++) {
      const h = nh > 1 ? -1 + (2 * i) / (nh - 1) : 0;
      const r = 0.44 + 0.03 * Math.cos(h * 2.5);
      const tone = 0.80 + 0.2 * Math.sin(h * 9);
      const cr = lerp(RIBBON_DARK[0], RIBBON_LIGHT[0], tone);
      const cg = lerp(RIBBON_DARK[1], RIBBON_LIGHT[1], tone);
      const cb = lerp(RIBBON_DARK[2], RIBBON_LIGHT[2], tone);
      for (let j = 0; j < na; j++) {
        const a = (TAU * j) / na;
        const idx = (i * na + j) * 3;
        band[idx] = r * Math.sin(a);
        band[idx + 1] = -4.22 + 0.17 * h;
        band[idx + 2] = r * Math.cos(a);
        bCol[idx] = cr; bCol[idx + 1] = cg; bCol[idx + 2] = cb;
      }
    }
    points.add(band, sheetNormals(band, nh, na), bCol, RIBBON_M, spreadOrder(nh, na));

    const front = [0.0, -4.20, 0.52];
    for (const sign of [-1, 1]) {
      const loop = bezier(
        [[0, 0, 0], [sign * 0.85, 0.80, 0.16], [sign * 1.45, -0.25, 0.20], [0, 0, 0.10]],
        60
      );
      const tail = bezier(
        [[0, 0, 0.05], [sign * 0.20, -0.35, 0.22], [sign * 0.28, -0.75, 0.20], [sign * 0.62, -1.22, 0.30]],
        40
      );
      for (const [path, width, isLoop] of [[loop, 0.17, true], [tail, 0.13, false]]) {
        const n = Math.max(8, Math.floor(pathLength(path) / spacing));
        const center = resample(path, n);
        const nv = Math.max(6, Math.floor((2 * width) / spacing));
        const grid = new Float32Array(n * nv * 3);
        const col = new Float32Array(n * nv * 3);
        for (let i = 0; i < n; i++) {
          const t = n > 1 ? i / (n - 1) : 0;
          const i0 = i > 0 ? i - 1 : 0;
          const i1 = i < n - 1 ? i + 1 : n - 1;
          const tang = [
            center[i1 * 3] - center[i0 * 3],
            center[i1 * 3 + 1] - center[i0 * 3 + 1],
            center[i1 * 3 + 2] - center[i0 * 3 + 2],
          ];
          const flat = norm3(cross3(tang, [0, 0, 1]));
          const across = norm3([0.75 * flat[0], 0.75 * flat[1], 0.75 * flat[2] + 0.66]);
          const pinch = isLoop ? smoothstep(1.0, 0.7, t) : 1.0;
          const w = width * (0.35 + 0.65 * smoothstep(0, 0.3, t) * pinch);
          const cx = front[0] + center[i * 3];
          const cy = front[1] + center[i * 3 + 1];
          const cz = front[2] + center[i * 3 + 2];
          for (let j = 0; j < nv; j++) {
            const v = nv > 1 ? -1 + (2 * j) / (nv - 1) : 0;
            const idx = (i * nv + j) * 3;
            grid[idx] = cx + across[0] * w * v;
            grid[idx + 1] = cy + across[1] * w * v;
            grid[idx + 2] = cz + across[2] * w * v;
            const tone = clamp(0.55 + 0.45 * Math.abs(v) + 0.2 * Math.sin(5 * t), 0, 1);
            col[idx] = lerp(RIBBON_DARK[0], RIBBON_LIGHT[0], tone);
            col[idx + 1] = lerp(RIBBON_DARK[1], RIBBON_LIGHT[1], tone);
            col[idx + 2] = lerp(RIBBON_DARK[2], RIBBON_LIGHT[2], tone);
          }
        }
        points.add(grid, sheetNormals(grid, n, nv), col, RIBBON_M, spreadOrder(n, nv));
      }
    }

    const bRng = new RNG(1);
    const ballN = 520;
    const bp = new Float32Array(ballN * 3);
    const bn = new Float32Array(ballN * 3);
    const bc = new Float32Array(ballN * 3);
    for (let i = 0; i < ballN; i++) {
      const d = norm3([bRng.normal(), bRng.normal(), bRng.normal()]);
      bn[i * 3] = d[0]; bn[i * 3 + 1] = d[1]; bn[i * 3 + 2] = d[2];
      bp[i * 3] = front[0] + d[0] * 0.13;
      bp[i * 3 + 1] = front[1] + d[1] * 0.15;
      bp[i * 3 + 2] = front[2] + 0.08 + d[2] * 0.11;
      bc[i * 3] = RIBBON_LIGHT[0]; bc[i * 3 + 1] = RIBBON_LIGHT[1]; bc[i * 3 + 2] = RIBBON_LIGHT[2];
    }
    points.add(bp, bn, bc, RIBBON_M);
    points.close();
  }

  // ── Lilies (animated blooming petals, freckles, dew drops, stamens) ──────
  class Lilies {
    constructor(axes, spacing) {
      const rng = new RNG(SEED + 2);
      this.count = axes.length;
      this.STEPS = 320;
      this.frames = axes.map((a) => flowerFrame(a, rng.uniform(0, TAU)));
      this.origins = axes.map((a) => [
        DOME_CENTER[0] + a[0] * 1.80,
        DOME_CENTER[1] + a[1] * 1.80,
        DOME_CENTER[2] + a[2] * 1.80,
      ]);
      this.size = new Float32Array(this.count);
      this.offset = new Float32Array(this.count);
      for (let i = 0; i < this.count; i++) {
        this.size[i] = rng.uniform(0.95, 1.06);
        this.offset[i] = rng.uniform(0, TAU);
      }

      // Build petal/dew data per lily sorted by spread order
      const allLily = [], allRow = [], allStep = [];
      const allCosP = [], allSinP = [], allAcross = [], allLift = [];
      const allTiltV = [], allTiltS = [], allColR = [], allColG = [], allColB = [];
      const allMat = [];
      this.chunks = [];
      let start = 0;

      for (let lily = 0; lily < this.count; lily++) {
        const tmp = [];
        for (let k = 0; k < 6; k++) {
          const wavePhase = rng.uniform(0, TAU);
          this._pushPetal(tmp, lily, k, rng, spacing, wavePhase);
          this._pushDew(tmp, lily, k, rng, spacing, wavePhase);
        }
        tmp.sort((a, b) => a.ord - b.ord);
        for (let i = 0; i < tmp.length; i++) {
          const p = tmp[i];
          allLily.push(p.lily);
          allRow.push(p.row);
          allStep.push(p.step);
          allCosP.push(p.cp);
          allSinP.push(p.sp);
          allAcross.push(p.across);
          allLift.push(p.lift);
          allTiltV.push(p.tv);
          allTiltS.push(p.ts);
          allColR.push(p.r);
          allColG.push(p.g);
          allColB.push(p.b);
          allMat.push(p.mat);
        }
        const ax = axes[lily];
        const o = this.origins[lily];
        this.chunks.push({
          start,
          count: tmp.length,
          center: [o[0] + ax[0] * 0.45, o[1] + ax[1] * 0.45, o[2] + ax[2] * 0.45],
          radius: 1.30,
          axis: ax,
          hidden: -0.75,
        });
        start += tmp.length;
      }

      this.petals = start;
      this.lily = new Uint8Array(allLily);
      this.row = new Uint8Array(allRow);
      this.step = new Uint16Array(allStep);
      this.cosPhi = new Float32Array(allCosP);
      this.sinPhi = new Float32Array(allSinP);
      this.across = new Float32Array(allAcross);
      this.lift = new Float32Array(allLift);
      this.tiltV = new Float32Array(allTiltV);
      this.tiltS = new Float32Array(allTiltS);

      const st = this._buildStamens(spacing * 1.45);
      this.stamenPos = st.pos;
      this.stamenNrm = st.nrm;
      this.stamenCount = st.count;

      for (let lily = 0; lily < this.count; lily++) {
        const ax = axes[lily];
        const o = this.origins[lily];
        this.chunks.push({
          start,
          count: this.stamenCount,
          center: [o[0] + ax[0] * 0.45, o[1] + ax[1] * 0.45, o[2] + ax[2] * 0.45],
          radius: 0.70,
          axis: ax,
          hidden: -0.75,
        });
        start += this.stamenCount;
      }

      const total = this.petals + this.count * this.stamenCount;
      this.color = new Float32Array(total * 3);
      this.material = new Int8Array(total);
      this.owner = new Uint8Array(total);
      for (let i = 0; i < this.petals; i++) {
        this.color[i * 3] = allColR[i];
        this.color[i * 3 + 1] = allColG[i];
        this.color[i * 3 + 2] = allColB[i];
        this.material[i] = allMat[i];
        this.owner[i] = this.lily[i];
      }
      for (let lily = 0; lily < this.count; lily++) {
        const base = this.petals + lily * this.stamenCount;
        this.color.set(st.col, base * 3);
        this.material.set(st.mat, base);
        this.owner.fill(lily, base, base + this.stamenCount);
      }

      // Precompute curve tables
      this._knots = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
      this._closed = new Float32Array(this.STEPS + 1);
      this._open0 = new Float32Array(this.STEPS + 1);
      this._open1 = new Float32Array(this.STEPS + 1);
      for (let i = 0; i <= this.STEPS; i++) {
        const s = i / this.STEPS;
        this._closed[i] = interp1d(s, this._knots, [24, 14, 4, -4, -10, -15]);
        this._open0[i] = interp1d(s, this._knots, [22, 38, 56, 76, 108, 158]);
        this._open1[i] = interp1d(s, this._knots, [26, 43, 64, 88, 124, 176]);
      }
      this._cSin = new Float32Array(this.count * 2 * (this.STEPS + 1));
      this._cCos = new Float32Array(this.count * 2 * (this.STEPS + 1));
      this._cR = new Float32Array(this.count * 2 * (this.STEPS + 1));
      this._cH = new Float32Array(this.count * 2 * (this.STEPS + 1));
      this._bloom = new Float32Array(this.count);
      this._tf = new Float32Array(this.count * 9);
      this._to = new Float32Array(this.count * 3);
    }

    _surface(s, v, width, wavePhase) {
      const shape = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(0.07 + 0.93 * s, 0.95)), 0), 0.80);
      const sv = v >= 0 ? (v > 0 ? 1 : 0) : -1;
      const wave = 17 * s + wavePhase + 1.2 * sv;
      const av = Math.abs(v);
      let lift = ((0.17 * v * v - 0.055 * Math.exp(-Math.pow(v / 0.16, 2))) * shape * width) / 0.29;
      lift += 0.050 * Math.sin(wave) * Math.pow(av, 2.5) * shape;
      const tv = -(
        0.80 * v +
        0.55 * sv * Math.exp(-Math.pow((av - 0.12) / 0.14, 2)) +
        0.10 * Math.sin(v * 30.0) * (1 - v * v)
      );
      const ts = -0.48 * Math.cos(wave) * Math.pow(av, 2.5);
      return [shape, lift, tv, ts];
    }

    _petalColor(s, v) {
      const sv = v >= 0 ? (v > 0 ? 1 : 0) : -1;
      const av = Math.abs(v);
      const edge = 0.80 + 0.06 * Math.sin(23 * s + 2.0 * sv) - 0.22 * smoothstep(0.55, 1.0, s);
      const blush = smoothstep(edge + 0.14, edge - 0.40, av) * (0.25 + 0.75 * smoothstep(1.04, 0.62, s));
      let r = lerp(LILY_WHITE[0], LILY_PINK[0], blush);
      let g = lerp(LILY_WHITE[1], LILY_PINK[1], blush);
      let b = lerp(LILY_WHITE[2], LILY_PINK[2], blush);
      const heart = Math.exp(-Math.pow(v / (0.46 - 0.22 * s), 2)) * smoothstep(1.02, 0.50, s);
      r = lerp(r, LILY_DEEP[0], 0.80 * heart);
      g = lerp(g, LILY_DEEP[1], 0.80 * heart);
      b = lerp(b, LILY_DEEP[2], 0.80 * heart);
      const vein = 0.5 + 0.5 * Math.cos(v * 30.0 * (1.0 - 0.15 * s));
      const vm = 0.20 * vein * vein * vein * blush;
      r = lerp(r, LILY_DEEP[0], vm);
      g = lerp(g, LILY_DEEP[1], vm);
      b = lerp(b, LILY_DEEP[2], vm);
      const rib = Math.exp(-Math.pow(v / 0.055, 2)) * smoothstep(0.95, 0.60, s);
      r = lerp(r, LILY_WHITE[0], 0.28 * rib);
      g = lerp(g, LILY_WHITE[1], 0.28 * rib);
      b = lerp(b, LILY_WHITE[2], 0.28 * rib);
      const nectar = smoothstep(0.30, 0.12, s) * Math.exp(-Math.pow(v / 0.30, 2));
      const wm = 0.55 * smoothstep(0.26, 0.10, s);
      r = lerp(r, LILY_WHITE[0], wm);
      g = lerp(g, LILY_WHITE[1], wm);
      b = lerp(b, LILY_WHITE[2], wm);
      r = lerp(r, LILY_THROAT[0], nectar);
      g = lerp(g, LILY_THROAT[1], nectar);
      b = lerp(b, LILY_THROAT[2], nectar);
      const dm = 0.60 + 0.40 * smoothstep(0.0, 0.20, s);
      return [r * dm, g * dm, b * dm];
    }

    _pushPetal(out, lily, k, rng, spacing, wavePhase) {
      const kind = k % 2;
      const width = kind ? SEPAL_WIDTH : PETAL_WIDTH;
      const ns = Math.max(12, Math.floor(LILY_LENGTH / spacing));
      const nv = Math.max(7, Math.floor((2 * width) / spacing));
      const ord = spreadOrder(ns, nv);
      const freckles = kind ? 28 : 42;
      const fs = new Float32Array(freckles);
      const fv = new Float32Array(freckles);
      const fsize = new Float32Array(freckles);
      for (let f = 0; f < freckles; f++) {
        fs[f] = 0.16 + 0.48 * Math.pow(rng.random(), 0.9);
        fv[f] = rng.uniform(-0.70, 0.70);
        fsize[f] = rng.uniform(0.010, 0.018);
      }
      const phi = (TAU * k) / 6;
      const cp = Math.cos(phi), sp = Math.sin(phi);
      const row = lily * 2 + kind;

      for (let i = 0; i < ns; i++) {
        const s = ns > 1 ? i / (ns - 1) : 0;
        const step = Math.round(s * this.STEPS);
        for (let j = 0; j < nv; j++) {
          const v = nv > 1 ? -1 + (2 * j) / (nv - 1) : 0;
          let [shape, lift, tv, ts] = this._surface(s, v, width, wavePhase);
          let [r, g, b] = this._petalColor(s, v);

          let peak = 0, pds = 0, pdv = 0, psz = 1;
          for (let f = 0; f < freckles; f++) {
            const ds = ((s - fs[f]) * LILY_LENGTH) / 1.5;
            const dv = (v - fv[f]) * width;
            const sz = fsize[f];
            const bump = Math.exp(-(ds * ds + dv * dv) / (sz * sz));
            if (bump > peak) {
              peak = bump;
              pds = ds;
              pdv = dv;
              psz = sz;
            }
          }
          if (peak > 0.004) {
            lift += 0.014 * peak;
            tv += (0.9 * peak * pdv) / psz;
            ts += (0.9 * peak * pds) / psz;
            const sm = 0.92 * Math.min(1.25 * peak, 1.0);
            r = lerp(r, LILY_SPOT[0], sm);
            g = lerp(g, LILY_SPOT[1], sm);
            b = lerp(b, LILY_SPOT[2], sm);
          }

          out.push({
            lily, row, step, cp, sp,
            across: v * shape * width,
            lift, tv, ts, r, g, b,
            mat: LILY_M,
            ord: ord[i * nv + j],
          });
        }
      }
    }

    _pushDew(out, lily, k, rng, spacing, wavePhase) {
      const kind = k % 2;
      const width = kind ? SEPAL_WIDTH : PETAL_WIDTH;
      const phi = (TAU * k) / 6;
      const cp = Math.cos(phi), sp = Math.sin(phi);
      const row = lily * 2 + kind;
      const n = Math.max(5, Math.floor((2 * 0.034) / (spacing * 0.85)));
      let ordIdx = 0;
      const totalApprox = DEW_PER_PETAL * n * n;

      for (let d = 0; d < DEW_PER_PETAL; d++) {
        const atS = rng.uniform(0.34, 0.90);
        const atV = rng.uniform(-0.75, 0.75);
        const radius = rng.uniform(0.016, 0.034);
        const [shape, lift0] = this._surface(atS, atV, width, wavePhase);
        const baseCol = this._petalColor(atS, atV);
        for (let i = 0; i < n; i++) {
          const a = n > 1 ? -1 + (2 * i) / (n - 1) : 0;
          for (let j = 0; j < n; j++) {
            const b = n > 1 ? -1 + (2 * j) / (n - 1) : 0;
            if (a * a + b * b > 1.0) continue;
            const s = clamp(atS + (a * radius) / LILY_LENGTH, 0, 1);
            const dome = Math.sqrt(Math.max(1.0 - a * a - b * b, 0));
            const wm = 0.12 + 0.50 * smoothstep(0.2, 1.0, -a);
            const dm = 0.74 + 0.26 * dome;
            out.push({
              lily, row,
              step: Math.round(s * this.STEPS),
              cp, sp,
              across: atV * shape * width + b * radius,
              lift: lift0 + 0.008 + 0.75 * radius * dome,
              tv: 1.1 * b,
              ts: 1.1 * a,
              r: lerp(baseCol[0], DEW_WHITE[0], wm) * dm,
              g: lerp(baseCol[1], DEW_WHITE[1], wm) * dm,
              b: lerp(baseCol[2], DEW_WHITE[2], wm) * dm,
              mat: DEW_M,
              ord: (ordIdx++ % totalApprox) / totalApprox,
            });
          }
        }
      }
    }

    _buildStamens(spacing) {
      const pts = new Points();
      const sRng = new RNG(2);
      for (let k = 0; k < 7; k++) {
        const angle = (TAU * (k + 0.5)) / 6;
        const isPistil = k === 6;
        const ox = Math.cos(angle), oz = Math.sin(angle);
        const reach = isPistil ? 0.90 : 0.72;
        const spread = isPistil ? 0.14 : 0.46;
        const path = bezier(
          [
            [0, 0.05, 0],
            [ox * 0.17 * spread, reach * 0.4, oz * 0.17 * spread],
            [ox * 0.38 * spread, reach * 0.8, oz * 0.38 * spread],
            [ox * spread, reach, oz * spread],
          ],
          24
        );
        const rad = isPistil ? [0.022, 0.018, 0.020] : [0.018, 0.013, 0.009];
        const t = tube(path, rad, spacing * 0.8);
        const fc = new Float32Array(t.count * 3);
        for (let i = 0; i < t.count; i++) {
          fc[i * 3] = FILAMENT_COLOR[0];
          fc[i * 3 + 1] = FILAMENT_COLOR[1];
          fc[i * 3 + 2] = FILAMENT_COLOR[2];
        }
        pts.add(t.pos, t.nrm, fc, STAMEN_M);
        const tipX = path[path.length - 3];
        const tipY = path[path.length - 2];
        const tipZ = path[path.length - 1];
        if (isPistil) {
          const bn = 420;
          const bp = new Float32Array(bn * 3);
          const bm = new Float32Array(bn * 3);
          const bc = new Float32Array(bn * 3);
          for (let i = 0; i < bn; i++) {
            const d = norm3([sRng.normal(), sRng.normal(), sRng.normal()]);
            const lobe = 1.0 + 0.22 * Math.cos(3 * Math.atan2(d[2], d[0]));
            bm[i * 3] = d[0]; bm[i * 3 + 1] = d[1]; bm[i * 3 + 2] = d[2];
            bp[i * 3] = tipX + d[0] * 0.058 * lobe;
            bp[i * 3 + 1] = tipY + d[1] * 0.035 * lobe;
            bp[i * 3 + 2] = tipZ + d[2] * 0.058 * lobe;
            bc[i * 3] = STIGMA_COLOR[0]; bc[i * 3 + 1] = STIGMA_COLOR[1]; bc[i * 3 + 2] = STIGMA_COLOR[2];
          }
          pts.add(bp, bm, bc, STAMEN_M);
        } else {
          const tang = cross3([0, 1, 0], [ox, 0, oz]);
          const bar = new Float32Array(14 * 3);
          for (let i = 0; i < 14; i++) {
            const a = -1 + (2 * i) / 13;
            bar[i * 3] = tipX + 0.100 * a * tang[0];
            bar[i * 3 + 1] = tipY + 0.100 * a * tang[1] - 0.030 * a * a;
            bar[i * 3 + 2] = tipZ + 0.100 * a * tang[2];
          }
          const bt = tube(bar, [0.016, 0.036, 0.040, 0.036, 0.016], spacing * 0.7);
          const ac = new Float32Array(bt.count * 3);
          for (let i = 0; i < bt.count; i++) {
            ac[i * 3] = ANTHER_COLOR[0];
            ac[i * 3 + 1] = ANTHER_COLOR[1];
            ac[i * 3 + 2] = ANTHER_COLOR[2];
          }
          pts.add(bt.pos, bt.nrm, ac, STAMEN_M);
        }
      }
      pts.close();
      return pts.build();
    }

    prepareFrame(bloom, turn) {
      const stepLen = LILY_LENGTH / this.STEPS;
      const stride = this.STEPS + 1;
      for (let lily = 0; lily < this.count; lily++) {
        const b = bloom[lily];
        this._bloom[lily] = b;
        for (let kind = 0; kind < 2; kind++) {
          const open = kind ? this._open1 : this._open0;
          const base = (lily * 2 + kind) * stride;
          let rSum = 0.05, hSum = 0.0;
          for (let s = 0; s <= this.STEPS; s++) {
            const th = (this._closed[s] + (open[s] - this._closed[s]) * b) * DEG;
            const sn = Math.sin(th), cs = Math.cos(th);
            rSum += sn * stepLen;
            hSum += cs * stepLen;
            this._cSin[base + s] = sn;
            this._cCos[base + s] = cs;
            this._cR[base + s] = rSum > 0.01 ? rSum : 0.01;
            this._cH[base + s] = hSum;
          }
        }
        // frames[lily] @ turn
        const F = this.frames[lily];
        const fo = lily * 9;
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            this._tf[fo + r * 3 + c] =
              F[r * 3] * turn[c] + F[r * 3 + 1] * turn[3 + c] + F[r * 3 + 2] * turn[6 + c];
          }
        }
        const O = this.origins[lily];
        this._to[lily * 3] = O[0] * turn[0] + O[1] * turn[3] + O[2] * turn[6];
        this._to[lily * 3 + 1] = O[0] * turn[1] + O[1] * turn[4] + O[2] * turn[7];
        this._to[lily * 3 + 2] = O[0] * turn[2] + O[1] * turn[5] + O[2] * turn[8];
      }
    }

    petalPos(id, out, outOff) {
      const lily = this.lily[id];
      const key = this.row[id] * (this.STEPS + 1) + this.step[id];
      const lift = this.lift[id];
      const radial = this._cR[key] - lift * this._cCos[key];
      const height = this._cH[key] + lift * this._cSin[key];
      const across = this.across[id] * (0.55 + 0.45 * this._bloom[lily]);
      const c = this.cosPhi[id], s = this.sinPhi[id];
      const sz = this.size[lily];
      const lx = (radial * c - across * s) * sz;
      const ly = height * sz;
      const lz = (radial * s + across * c) * sz;
      const fo = lily * 9;
      const tf = this._tf;
      out[outOff] = lx * tf[fo] + ly * tf[fo + 3] + lz * tf[fo + 6] + this._to[lily * 3];
      out[outOff + 1] = lx * tf[fo + 1] + ly * tf[fo + 4] + lz * tf[fo + 7] + this._to[lily * 3 + 1];
      out[outOff + 2] = lx * tf[fo + 2] + ly * tf[fo + 5] + lz * tf[fo + 8] + this._to[lily * 3 + 2];
    }

    petalNrm(id, out, outOff) {
      const lily = this.lily[id];
      const key = this.row[id] * (this.STEPS + 1) + this.step[id];
      const sn = this._cSin[key], cs = this._cCos[key];
      const along = this.tiltS[id], side = this.tiltV[id];
      const radial = along * sn - cs;
      const height = sn + along * cs;
      const c = this.cosPhi[id], s = this.sinPhi[id];
      const lx = radial * c - side * s;
      const ly = height;
      const lz = radial * s + side * c;
      const fo = lily * 9;
      const tf = this._tf;
      let nx = lx * tf[fo] + ly * tf[fo + 3] + lz * tf[fo + 6];
      let ny = lx * tf[fo + 1] + ly * tf[fo + 4] + lz * tf[fo + 7];
      let nz = lx * tf[fo + 2] + ly * tf[fo + 5] + lz * tf[fo + 8];
      const inv = 1.0 / (Math.hypot(nx, ny, nz) || 1e-9);
      out[outOff] = nx * inv; out[outOff + 1] = ny * inv; out[outOff + 2] = nz * inv;
    }

    stamenPos(id, out, outOff) {
      const lily = Math.floor(id / this.stamenCount);
      const pt = id - lily * this.stamenCount;
      const grow = 0.35 + 0.65 * this._bloom[lily];
      const g2 = grow * grow;
      const sz = this.size[lily];
      const lx = this.stamenPos[pt * 3] * g2 * sz;
      const ly = this.stamenPos[pt * 3 + 1] * grow * sz;
      const lz = this.stamenPos[pt * 3 + 2] * g2 * sz;
      const fo = lily * 9;
      const tf = this._tf;
      out[outOff] = lx * tf[fo] + ly * tf[fo + 3] + lz * tf[fo + 6] + this._to[lily * 3];
      out[outOff + 1] = lx * tf[fo + 1] + ly * tf[fo + 4] + lz * tf[fo + 7] + this._to[lily * 3 + 1];
      out[outOff + 2] = lx * tf[fo + 2] + ly * tf[fo + 5] + lz * tf[fo + 8] + this._to[lily * 3 + 2];
    }

    stamenNrm(id, out, outOff) {
      const lily = Math.floor(id / this.stamenCount);
      const pt = id - lily * this.stamenCount;
      const lx = this.stamenNrm[pt * 3];
      const ly = this.stamenNrm[pt * 3 + 1];
      const lz = this.stamenNrm[pt * 3 + 2];
      const fo = lily * 9;
      const tf = this._tf;
      out[outOff] = lx * tf[fo] + ly * tf[fo + 3] + lz * tf[fo + 6];
      out[outOff + 1] = lx * tf[fo + 1] + ly * tf[fo + 4] + lz * tf[fo + 7];
      out[outOff + 2] = lx * tf[fo + 2] + ly * tf[fo + 5] + lz * tf[fo + 8];
    }
  }

  // ── Blue Morpho Butterfly ────────────────────────────────────────────────
  class Butterfly {
    constructor(spacing) {
      const half = BUTTERFLY_SPAN / 2;
      const step = (spacing * 0.75) / half;
      const foreX = [-12, 2, 22, 42, 58, 72];
      const foreY = [0.40, 0.74, 0.96, 1.08, 0.80, 0.0];
      const hindX = [-84, -70, -48, -28, -8, 6];
      const hindY = [0.0, 0.55, 0.80, 0.80, 0.66, 0.0];

      const wx = [], wz = [], wc = [];
      for (let x = step; x < 1.1; x += step) {
        for (let z = -1.1; z < 1.1; z += step) {
          const r = Math.hypot(x, z);
          const a = (Math.atan2(z, x) * 180) / Math.PI;
          const limit = Math.max(interp1d(a, foreX, foreY), interp1d(a, hindX, hindY));
          if (r >= limit) continue;
          const q = r / limit;
          let cr = lerp(MORPHO_LIGHT[0], MORPHO_BLUE[0], smoothstep(0.10, 0.62, q));
          let cg = lerp(MORPHO_LIGHT[1], MORPHO_BLUE[1], smoothstep(0.10, 0.62, q));
          let cb = lerp(MORPHO_LIGHT[2], MORPHO_BLUE[2], smoothstep(0.10, 0.62, q));
          const em = smoothstep(0.80, 0.88, q);
          cr = lerp(cr, MORPHO_EDGE[0], em);
          cg = lerp(cg, MORPHO_EDGE[1], em);
          cb = lerp(cb, MORPHO_EDGE[2], em);
          if (Math.sin(a * 0.42) > 0.75) {
            const dm = smoothstep(0.90, 0.93, q);
            cr = lerp(cr, MORPHO_DOT[0], dm);
            cg = lerp(cg, MORPHO_DOT[1], dm);
            cb = lerp(cb, MORPHO_DOT[2], dm);
          }
          wx.push(x * half);
          wz.push(z * half);
          wc.push(cr, cg, cb);
        }
      }
      this.wingX = new Float32Array(wx);
      this.wingZ = new Float32Array(wz);
      this.wingCount = this.wingX.length;

      const bodyParts = [
        tube(
          new Float32Array([0, 0, -0.52 * half, 0, 0.02 * half, 0, 0, 0.02 * half, 0.46 * half]),
          [0.02, 0.06, 0.07, 0.10, 0.07, 0.05].map((v) => v * half),
          spacing * 0.65
        ),
      ];
      for (const sign of [-1, 1]) {
        bodyParts.push(
          tube(
            new Float32Array([
              0, 0.03 * half, 0.42 * half,
              sign * 0.12 * half, 0.12 * half, 0.62 * half,
              sign * 0.24 * half, 0.16 * half, 0.80 * half,
            ]),
            0.012,
            spacing * 0.65
          )
        );
      }
      let bc = 0;
      for (const p of bodyParts) bc += p.count;
      this.body = new Float32Array(bc * 3);
      this.bodyN = new Float32Array(bc * 3);
      this.bodyCount = bc;
      let off = 0;
      for (const p of bodyParts) {
        this.body.set(p.pos, off * 3);
        this.bodyN.set(p.nrm, off * 3);
        off += p.count;
      }

      this.count = this.wingCount * 2 + this.bodyCount;
      this.color = new Float32Array(this.count * 3);
      this.material = new Int8Array(this.count);
      this.material.fill(WING_M);
      this.color.set(wc, 0);
      this.color.set(wc, this.wingCount * 3);
      for (let i = 0; i < this.bodyCount; i++) {
        const o = (this.wingCount * 2 + i) * 3;
        this.color[o] = BODY_COLOR[0];
        this.color[o + 1] = BODY_COLOR[1];
        this.color[o + 2] = BODY_COLOR[2];
      }
      this.posBuf = new Float32Array(this.count * 3);
      this.nrmBuf = new Float32Array(this.count * 3);
    }

    static path(seconds) {
      const phase = (TAU * seconds) / LOOP_SECONDS;
      const early = INTRO_SECONDS > 0 ? Math.max(0.0, -seconds / INTRO_SECONDS) : 0.0;
      const orbit = phase - TAU * INTRO_TURNS * Math.pow(early, 1.6);
      const height = 2.15 + 0.28 * Math.sin(2 * phase + 0.6) + 0.10 * Math.sin(5 * phase);
      return [
        2.30 * Math.sin(orbit) - 5.0 * Math.pow(early, 7),
        height - 6.6 * Math.pow(early, 1.4),
        (1.9 + 0.5 * early) * Math.cos(orbit),
      ];
    }

    pose(seconds, viewT) {
      const phase = (TAU * seconds) / LOOP_SECONDS;
      const beat = Math.sin(BUTTERFLY_FLAPS * phase);
      const flap = (24 + 40 * beat) * DEG;
      const c = Math.cos(flap), s = Math.sin(flap);
      const p0 = Butterfly.path(seconds - 0.04);
      const p1 = Butterfly.path(seconds + 0.04);
      const ahead = norm3([(p1[0] - p0[0]) * 1.0, (p1[1] - p0[1]) * 0.6, (p1[2] - p0[2]) * 1.0]);
      const side = norm3(cross3([-0.15, 1.0, 0.75], ahead));
      const up = cross3(ahead, side);
      const where = Butterfly.path(seconds);
      where[1] -= 0.05 * beat;

      const xformPos = (lx, ly, lz, o) => {
        const wx = lx * side[0] + ly * up[0] + lz * ahead[0] + where[0];
        const wy = lx * side[1] + ly * up[1] + lz * ahead[1] + where[1];
        const wz = lx * side[2] + ly * up[2] + lz * ahead[2] + where[2];
        this.posBuf[o] = wx * viewT[0] + wy * viewT[3] + wz * viewT[6];
        this.posBuf[o + 1] = wx * viewT[1] + wy * viewT[4] + wz * viewT[7];
        this.posBuf[o + 2] = wx * viewT[2] + wy * viewT[5] + wz * viewT[8];
      };
      const xformNrm = (lx, ly, lz, o) => {
        const wx = lx * side[0] + ly * up[0] + lz * ahead[0];
        const wy = lx * side[1] + ly * up[1] + lz * ahead[1];
        const wz = lx * side[2] + ly * up[2] + lz * ahead[2];
        this.nrmBuf[o] = wx * viewT[0] + wy * viewT[3] + wz * viewT[6];
        this.nrmBuf[o + 1] = wx * viewT[1] + wy * viewT[4] + wz * viewT[7];
        this.nrmBuf[o + 2] = wx * viewT[2] + wy * viewT[5] + wz * viewT[8];
      };

      const wc = this.wingCount;
      for (let i = 0; i < wc; i++) {
        const x = this.wingX[i], z = this.wingZ[i];
        xformPos(x * c, x * s, z, i * 3);
        xformNrm(-s, c, 0, i * 3);
        xformPos(-x * c, x * s, z, (wc + i) * 3);
        xformNrm(s, c, 0, (wc + i) * 3);
      }
      const bStart = wc * 2;
      for (let i = 0; i < this.bodyCount; i++) {
        const o = (bStart + i) * 3;
        xformPos(this.body[i * 3], this.body[i * 3 + 1], this.body[i * 3 + 2], o);
        xformNrm(this.bodyN[i * 3], this.bodyN[i * 3 + 1], this.bodyN[i * 3 + 2], o);
      }
    }
  }

  // ── Fairy-Dust Intro ─────────────────────────────────────────────────────
  class Intro {
    constructor(width, height, arrive, weight, trailX, trailY, maxDots) {
      const rng = new RNG(5);
      this.width = width;
      this.height = height;
      const n = arrive.length;
      this.arrive = new Float32Array(n);
      const score = new Float32Array(n);
      const idx = new Int32Array(n);
      for (let i = 0; i < n; i++) {
        const j = rng.uniform(-0.03, 0.03);
        this.arrive[i] = INTRO_FLIGHT + clamp(arrive[i] + j, 0, 1) * (0.98 - INTRO_FLIGHT);
        score[i] = rng.random() / weight[i];
        idx[i] = i;
      }
      idx.sort((a, b) => score[a] - score[b]);
      const dots = Math.min(n, Math.floor(maxDots * Math.min(1.0, (1.25 * width) / REF_WIDTH + 0.35)));
      this.pick = idx.slice(0, dots);
      this.pick.sort();
      const tn = trailX.length;
      const tx = trailX.map((_, i) => i / (tn - 1));
      this.startX = new Float32Array(dots);
      this.startY = new Float32Array(dots);
      this.driftX = new Float32Array(dots);
      this.driftY = new Float32Array(dots);
      for (let i = 0; i < dots; i++) {
        const launch = this.arrive[this.pick[i]] - INTRO_FLIGHT;
        this.startX[i] = interp1d(launch, tx, trailX) + rng.normal(0, 0.022 * width);
        this.startY[i] = interp1d(launch, tx, trailY) + rng.normal(0, 0.022 * width);
        this.driftX[i] = rng.normal(0, 0.10) * width;
        this.driftY[i] = rng.uniform(0.02, 0.16) * width;
      }
    }
  }

  // ── Scene ────────────────────────────────────────────────────────────────
  class Scene {
    constructor(width, height, cellW, cellH) {
      this.width = width;
      this.height = height;
      this.cellW = cellW;
      this.cellH = cellH;
      this.cols = Math.ceil(width / cellW);
      this.rows = Math.ceil(height / cellH);
      this.totalCells = this.cols * this.rows;
      this.cx = width / 2;
      this.cy = height / 2;
      this.focal = (width * CAMERA_DISTANCE) / VIEW_WIDTH;

      const coarse = ((0.82 * cellW) / this.focal) * CAMERA_DISTANCE;
      const spacing = Math.max(0.036, coarse / (CLOSEUP_ZOOM * 0.92));

      const { lilies: lilyDirs, roses: roseDirs } = arrange();
      const rng = new RNG(SEED + 1);
      const pts = new Points();
      buildPaper(pts, spacing * PAPER_GRAIN);
      buildRibbon(pts, Math.max(0.038, coarse / 1.45));
      buildLeaves(pts, rng, spacing * 1.05, roseDirs, lilyDirs);
      const kept = roseVisibility(spacing * 1.12);
      for (const axis of roseDirs) {
        const cream = rng.random() < ROSE_CREAM_RATIO;
        buildRose(
          pts,
          axis,
          cream ? ROSE_CREAM : ROSE_PINK,
          cream ? ROSE_CREAM_DARK : ROSE_PINK_DARK,
          rng.uniform(0, TAU),
          spacing * 1.12,
          lilyDirs,
          kept
        );
      }
      const stat = pts.build();
      this.pos = stat.pos;
      this.nrm = stat.nrm;
      this.fixed = stat.count;

      this.lilies = new Lilies(lilyDirs, spacing * 1.08);
      this.petalEnd = this.fixed + this.lilies.petals;
      this.bouquet = this.fixed + this.lilies.owner.length;

      this.butterfly = BUTTERFLY ? new Butterfly(Math.max(0.032, coarse / 1.85)) : null;
      const flyCount = this.butterfly ? this.butterfly.count : 0;
      const totalPts = this.bouquet + flyCount;

      this.color = new Float32Array(totalPts * 3);
      this.material = new Int8Array(totalPts);
      this.color.set(stat.col, 0);
      this.material.set(stat.mat, 0);
      this.color.set(this.lilies.color, this.fixed * 3);
      this.material.set(this.lilies.material, this.fixed);
      if (this.butterfly) {
        this.color.set(this.butterfly.color, this.bouquet * 3);
        this.material.set(this.butterfly.material, this.bouquet);
      }

      this.chunks = stat.chunks.concat(
        this.lilies.chunks.map((c) => ({
          start: this.fixed + c.start,
          count: c.count,
          center: c.center,
          radius: c.radius,
          axis: c.axis,
          hidden: c.hidden,
          isPaper: false,
        }))
      );
      for (let i = 0; i < stat.chunks.length; i++) {
        this.chunks[i].isPaper = this.material[stat.chunks[i].start] === PAPER_M;
      }

      const hFrame = this.lilies.frames[CLOSEUP_LILY];
      const hOrig = this.lilies.origins[CLOSEUP_LILY];
      this.hero = [
        hOrig[0] + hFrame[3] * 0.45,
        hOrig[1] + hFrame[4] * 0.45,
        hOrig[2] + hFrame[5] * 0.45,
      ];

      // Intro plan
      const arrive = new Float32Array(this.bouquet);
      const weight = new Float32Array(this.bouquet);
      for (let i = 0; i < this.bouquet; i++) {
        const y = i < this.fixed ? this.pos[i * 3 + 1] : this.lilies.origins[this.lilies.owner[i - this.fixed]][1];
        const climb = clamp((y + 5.2) / 7.0, 0, 1);
        const m = this.material[i];
        const isWrap = m === PAPER_M || m === RIBBON_M;
        const isLily = m === LILY_M || m === STAMEN_M || m === DEW_M;
        arrive[i] = isWrap ? 0.70 * climb : isLily ? 0.02 + 0.80 * climb : 0.05 + 0.80 * climb;
        weight[i] = isLily ? 2.0 : 1.0;
      }

      const tilt = CAMERA_TILT * DEG;
      const st = Math.sin(tilt), ct = Math.cos(tilt);
      const trailX = new Float32Array(240);
      const trailY = new Float32Array(240);
      for (let i = 0; i < 240; i++) {
        const u = i / 239;
        const p = Butterfly.path((u - 1.0) * INTRO_SECONDS);
        const zm = this.focal / (CAMERA_DISTANCE - p[1] * st - p[2] * ct);
        const lifted = p[1] * ct - p[2] * st + CENTER_HEIGHT;
        trailX[i] = this.cx + zm * p[0];
        trailY[i] = this.cy - zm * lifted;
      }
      this.intro = new Intro(width, height, arrive, weight, trailX, trailY, INTRO_DOTS);

      // Reusable frame buffers
      this.detail = 1.0;
      const maxHit = Math.max(2048, this.bouquet + flyCount);
      this._near = new Float32Array(this.totalCells);
      this._nearTmp = new Float32Array(this.totalCells);
      this._sumR = new Float32Array(this.totalCells);
      this._sumG = new Float32Array(this.totalCells);
      this._sumB = new Float32Array(this.totalCells);
      this._count = new Int32Array(this.totalCells);
      this._sparkle = new Float32Array(this.totalCells);
      this._mat = new Int8Array(this.totalCells);
      this._cellR = new Float32Array(this.totalCells);
      this._cellG = new Float32Array(this.totalCells);
      this._cellB = new Float32Array(this.totalCells);
      this._ao = new Float32Array(this.totalCells);

      this._ptId = new Int32Array(maxHit);
      this._ptCell = new Int32Array(maxHit);
      this._ptDepth = new Float32Array(maxHit);
      this._ptX = new Float32Array(maxHit);
      this._ptY = new Float32Array(maxHit);
      this._ptZ = new Float32Array(maxHit);
      this._tmpVec = new Float32Array(3);
      this._bloom = new Float32Array(this.lilies.count);
      this._turn = new Float32Array(9);
      this._viewT = new Float32Array(9);
    }

    adapt(elapsedMs) {
      const change = elapsedMs > 28 ? 0.92 : 1.02;
      this.detail = Math.min(1.0, Math.max(0.55, this.detail * change));
    }

    closeness(phase, t) {
      if (t < 1.0) return 0.0;
      const [b, f, l, e] = CLOSEUP_TIMES;
      const u = phase / TAU;
      return smoothstep(b, f, u) * smoothstep(e, l, u);
    }

    render(phase, t, extraYaw) {
      const seconds = t < 1.0 ? (t - 1.0) * INTRO_SECONDS : (phase * LOOP_SECONDS) / TAU;
      const yaw = phase + CLOSEUP_SLOWDOWN * Math.sin(phase) + START_ANGLE * DEG + extraYaw;
      const tilt = CAMERA_TILT * DEG;
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cx = Math.cos(tilt), sx = Math.sin(tilt);

      // view = [[1,0,0],[0,cx,-sx],[0,sx,cx]]  => view.T = [[1,0,0],[0,cx,sx],[0,-sx,cx]]
      const viewT = this._viewT;
      viewT[0] = 1; viewT[1] = 0; viewT[2] = 0;
      viewT[3] = 0; viewT[4] = cx; viewT[5] = sx;
      viewT[6] = 0; viewT[7] = -sx; viewT[8] = cx;

      // turn = (view @ yawMat).T
      const turn = this._turn;
      turn[0] = cy;       turn[1] = -sy * sx; turn[2] = sy * cx;
      turn[3] = 0;        turn[4] = cx;       turn[5] = sx;
      turn[6] = -sy;      turn[7] = -cy * sx; turn[8] = cy * cx;

      const close = this.closeness(phase, t);
      const zoom = Math.pow(CLOSEUP_ZOOM, close);
      const shift = (1.0 - 1.0 / zoom) / (1.0 - 1.0 / CLOSEUP_ZOOM);
      const hx = this.hero[0] * turn[0] + this.hero[1] * turn[3] + this.hero[2] * turn[6];
      const hy = this.hero[0] * turn[1] + this.hero[1] * turn[4] + this.hero[2] * turn[7];
      const panX = hx * shift;
      const panY = -CENTER_HEIGHT * (1.0 - shift) + hy * shift;

      const forming = t < 1.0;
      let bloomSum = 0;
      for (let i = 0; i < this.lilies.count; i++) {
        const order = (0.30 * (this.lilies.count - 1 - i)) / Math.max(1, this.lilies.count - 1);
        const opened = smoothstep(0, 1, ((t - BLOOM_START) / (BLOOM_END - BLOOM_START)) * 1.30 - order);
        const val = opened * (1.0 - BREATH * (0.5 + 0.5 * Math.sin(2 * phase + this.lilies.offset[i])));
        this._bloom[i] = val;
        bloomSum += val;
      }
      this.lilies.prepareFrame(this._bloom, turn);
      if (this.butterfly) this.butterfly.pose(seconds, viewT);

      const cols = this.cols, rows = this.rows, total = this.totalCells;
      const near = this._near;
      near.fill(Infinity);
      const focalZoom = this.focal * zoom;
      const invCW = 1 / this.cellW, invCH = 1 / this.cellH;
      const ageArr = forming ? this.intro.arrive : null;

      let hit = 0;
      const ptId = this._ptId, ptCell = this._ptCell, ptDepth = this._ptDepth;
      const ptX = this._ptX, ptY = this._ptY, ptZ = this._ptZ;
      const tmp = this._tmpVec;
      const posArr = this.pos;

      const zoomRatio = zoom / CLOSEUP_ZOOM;
      const baseShare = 0.90 * this.detail * zoomRatio * zoomRatio;

      for (let ci = 0; ci < this.chunks.length; ci++) {
        const ch = this.chunks[ci];
        const ccx = ch.center[0] * turn[0] + ch.center[1] * turn[3] + ch.center[2] * turn[6];
        const ccy = ch.center[0] * turn[1] + ch.center[1] * turn[4] + ch.center[2] * turn[7];
        const ccz = ch.center[0] * turn[2] + ch.center[1] * turn[5] + ch.center[2] * turn[8];
        const sc = focalZoom / (CAMERA_DISTANCE - ccz);
        const reach = ch.radius * sc * 1.15;
        if (Math.abs(sc * (ccx - panX)) >= this.cx + reach) continue;
        if (Math.abs(sc * (ccy - panY)) >= this.cy + reach) continue;
        const az = ch.axis[0] * turn[2] + ch.axis[1] * turn[5] + ch.axis[2] * turn[8];
        if (!(az > ch.hidden || (forming && ch.isPaper))) continue;

        const grain = ch.isPaper ? PAPER_GRAIN * PAPER_GRAIN : 1.0;
        const share = Math.min(1.0, baseShare * grain);
        const end = ch.start + Math.ceil(ch.count * share);

        for (let id = ch.start; id < end; id++) {
          if (ageArr !== null && t < ageArr[id]) continue;
          let px, py, pz;
          if (id < this.fixed) {
            const o = id * 3;
            const ox = posArr[o], oy = posArr[o + 1], oz = posArr[o + 2];
            px = ox * turn[0] + oy * turn[3] + oz * turn[6];
            py = ox * turn[1] + oy * turn[4] + oz * turn[7];
            pz = ox * turn[2] + oy * turn[5] + oz * turn[8];
          } else if (id < this.petalEnd) {
            this.lilies.petalPos(id - this.fixed, tmp, 0);
            px = tmp[0]; py = tmp[1]; pz = tmp[2];
          } else {
            this.lilies.stamenPos(id - this.petalEnd, tmp, 0);
            px = tmp[0]; py = tmp[1]; pz = tmp[2];
          }
          const depth = CAMERA_DISTANCE - pz;
          const s = focalZoom / depth;
          const col = Math.floor((this.cx + s * (px - panX)) * invCW);
          const row = Math.floor((this.cy - s * (py - panY)) * invCH);
          if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
          const cell = row * cols + col;
          if (depth < near[cell]) near[cell] = depth;
          ptId[hit] = id;
          ptCell[hit] = cell;
          ptDepth[hit] = depth;
          ptX[hit] = px; ptY[hit] = py; ptZ[hit] = pz;
          hit++;
        }
      }

      if (this.butterfly) {
        const bp = this.butterfly.posBuf;
        for (let i = 0; i < this.butterfly.count; i++) {
          const o = i * 3;
          const px = bp[o], py = bp[o + 1], pz = bp[o + 2];
          const depth = CAMERA_DISTANCE - pz;
          const s = focalZoom / depth;
          const col = Math.floor((this.cx + s * (px - panX)) * invCW);
          const row = Math.floor((this.cy - s * (py - panY)) * invCH);
          if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
          const cell = row * cols + col;
          if (depth < near[cell]) near[cell] = depth;
          ptId[hit] = this.bouquet + i;
          ptCell[hit] = cell;
          ptDepth[hit] = depth;
          ptX[hit] = px; ptY[hit] = py; ptZ[hit] = pz;
          hit++;
        }
      }

      // Shade front surface points
      const sumR = this._sumR, sumG = this._sumG, sumB = this._sumB;
      const cnt = this._count, sparkle = this._sparkle, matBuf = this._mat;
      sumR.fill(0); sumG.fill(0); sumB.fill(0);
      cnt.fill(0); sparkle.fill(0); matBuf.fill(EMPTY_M);

      const eps = 0.042 / Math.sqrt(zoom);
      const nrmArr = this.nrm;
      const colArr = this.color;
      const matArr = this.material;
      const kx = KEY_LIGHT[0], ky = KEY_LIGHT[1], kz = KEY_LIGHT[2];
      const rx = RIM_LIGHT[0], ry = RIM_LIGHT[1], rz = RIM_LIGHT[2];
      const pshR = PETAL_SHADOW[0] / 255 - 1;
      const pshG = PETAL_SHADOW[1] / 255 - 1;
      const pshB = PETAL_SHADOW[2] / 255 - 1;
      const flyNrm = this.butterfly ? this.butterfly.nrmBuf : null;

      for (let i = 0; i < hit; i++) {
        const cell = ptCell[i];
        const d = ptDepth[i];
        if (d > near[cell] + eps) continue;
        const id = ptId[i];
        let nx, ny, nz;
        if (id < this.fixed) {
          const o = id * 3;
          const ox = nrmArr[o], oy = nrmArr[o + 1], oz = nrmArr[o + 2];
          nx = ox * turn[0] + oy * turn[3] + oz * turn[6];
          ny = ox * turn[1] + oy * turn[4] + oz * turn[7];
          nz = ox * turn[2] + oy * turn[5] + oz * turn[8];
        } else if (id < this.petalEnd) {
          this.lilies.petalNrm(id - this.fixed, tmp, 0);
          nx = tmp[0]; ny = tmp[1]; nz = tmp[2];
        } else if (id < this.bouquet) {
          this.lilies.stamenNrm(id - this.petalEnd, tmp, 0);
          nx = tmp[0]; ny = tmp[1]; nz = tmp[2];
        } else {
          const fo = (id - this.bouquet) * 3;
          nx = flyNrm[fo]; ny = flyNrm[fo + 1]; nz = flyNrm[fo + 2];
        }

        let vx = -ptX[i], vy = -ptY[i], vz = CAMERA_DISTANCE - ptZ[i];
        const vl = 1.0 / (Math.hypot(vx, vy, vz) || 1e-9);
        vx *= vl; vy *= vl; vz *= vl;

        let facing = nx * vx + ny * vy + nz * vz;
        if (facing < 0) { nx = -nx; ny = -ny; nz = -nz; facing = -facing; }

        const key = nx * kx + ny * ky + nz * kz;
        const diffuse = key > -0.35 ? (key + 0.35) / 1.35 : 0;
        const rDot = nx * rx + ny * ry + nz * rz;
        const rim = rDot > 0 ? rDot * (1 - facing) * (1 - facing) : 0;

        let hx2 = kx + vx, hy2 = ky + vy, hz2 = kz + vz;
        const hl = 1.0 / (Math.hypot(hx2, hy2, hz2) || 1e-9);
        const mirror = Math.max(0, (nx * hx2 + ny * hy2 + nz * hz2) * hl);

        const m = matArr[id];
        const amb = AMBIENT_TABLE[m];
        const light = amb + (1.10 - amb) * diffuse + 0.30 * rim;
        const co = id * 3;
        let cr = colArr[co] * light;
        let cg = colArr[co + 1] * light;
        let cb = colArr[co + 2] * light;

        if (m === LILY_M || m === DEW_M) {
          const sh = clamp(1.05 - light, 0, 0.5) * 2.0;
          cr *= 1 + sh * pshR;
          cg *= 1 + sh * pshG;
          cb *= 1 + sh * pshB;
        }
        const m2 = mirror * mirror;
        const m4 = m2 * m2;
        const m8 = m4 * m4;
        const m24 = m8 * m8 * m8;
        const spec = 255.0 * SHINE_TABLE[m] * m24;
        cr += spec; cg += spec; cb += spec;

        if (forming && id < this.bouquet) {
          const age = (t - ageArr[id]) * INTRO_SECONDS;
          const fresh = 0.7 * Math.exp(-age / INTRO_GLOW);
          cr = lerp(cr, GLOW_COLOR[0], fresh);
          cg = lerp(cg, GLOW_COLOR[1], fresh);
          cb = lerp(cb, GLOW_COLOR[2], fresh);
        }

        sumR[cell] += cr; sumG[cell] += cg; sumB[cell] += cb;
        cnt[cell]++;
        if (d === near[cell]) matBuf[cell] = m;
        if (m === DEW_M) {
          const gl = smoothstep(0.90, 0.985, mirror);
          if (gl > 0.2 && gl > sparkle[cell]) sparkle[cell] = gl;
        }
      }

      // Resolve cells + contact outline AO
      const cR = this._cellR, cG = this._cellG, cB = this._cellB, nT = this._nearTmp;
      for (let i = 0; i < total; i++) {
        nT[i] = Number.isFinite(near[i]) ? near[i] : 99.0;
      }
      for (let r = 0; r < rows; r++) {
        const heightFade = 1.0 - 0.92 * close * smoothstep(0.76, 0.93, (r + 0.5) / rows);
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const f = nT[i];
          const up = r > 0 ? nT[i - cols] : 99;
          const dn = r < rows - 1 ? nT[i + cols] : 99;
          const lf = c > 0 ? nT[i - 1] : 99;
          const rt = c < cols - 1 ? nT[i + 1] : 99;
          const closest = Math.min(up, dn, lf, rt);
          const ao = 1.0 - OUTLINE * smoothstep(0.10, 0.50, f - closest);
          const inv = cnt[i] > 0 ? (ao * BRIGHTNESS) / cnt[i] : 0;
          let rr = sumR[i] * inv;
          let gg = sumG[i] * inv;
          let bb = sumB[i] * inv;
          const sp = sparkle[i];
          if (sp > 0) {
            const sm = Math.min(sp, 1.0);
            rr = lerp(rr, 255, sm);
            gg = lerp(gg, 255, sm);
            bb = lerp(bb, 255, sm);
            if (sp > 0.45) matBuf[i] = DEW_M;
          }
          cR[i] = rr * heightFade;
          cG[i] = gg * heightFade;
          cB[i] = bb * heightFade;
        }
      }

      // Close single-pixel gaps (2 passes)
      for (let pass = 0; pass < 2; pass++) {
        for (let r = 1; r < rows - 1; r++) {
          for (let c = 1; c < cols - 1; c++) {
            const i = r * cols + c;
            const cur = nT[i];
            const lf = nT[i - 1], rt = nT[i + 1];
            const mx = Math.max(lf, rt);
            if (cur > mx + 0.09 && Math.abs(lf - rt) < 0.16 && mx < 99) {
              cR[i] = 0.5 * (cR[i - 1] + cR[i + 1]);
              cG[i] = 0.5 * (cG[i - 1] + cG[i + 1]);
              cB[i] = 0.5 * (cB[i - 1] + cB[i + 1]);
              matBuf[i] = matBuf[i - 1];
              nT[i] = mx;
              continue;
            }
            const up = nT[i - cols], dn = nT[i + cols];
            const my = Math.max(up, dn);
            if (cur > my + 0.09 && Math.abs(up - dn) < 0.16 && my < 99) {
              cR[i] = 0.5 * (cR[i - cols] + cR[i + cols]);
              cG[i] = 0.5 * (cG[i - cols] + cG[i + cols]);
              cB[i] = 0.5 * (cB[i - cols] + cB[i + cols]);
              matBuf[i] = matBuf[i - cols];
              nT[i] = my;
            }
          }
        }
      }

      return {
        cR, cG, cB,
        mat: matBuf,
        angle: (yaw * 180) / Math.PI,
        bloom: bloomSum / this.lilies.count,
        forming, t, zoom, panX, panY, turn, focalZoom,
      };
    }
  }

  // ── Fast Atlas-Based ASCII Canvas Painter ────────────────────────────────
  class BouquetApp {
    constructor(canvas, hudEl) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: true });
      this.hudEl = hudEl;
      this.seconds = 0;
      this.paused = false;
      this.extraYaw = 0;
      this.yawVel = 0;
      this.dragging = false;
      this.lastX = 0;
      this.lastTime = 0;
      this.rafId = null;

      this._buildAtlas(9);
      this.resize();
      this._bindEvents();
      this._loop = this._loop.bind(this);
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this._loop);
    }

    _buildAtlas(fontSize) {
      const charSet = new Set();
      for (const group of TOKENS) {
        for (const text of group) {
          for (const ch of text) charSet.add(ch);
        }
      }
      this.chars = Array.from(charSet).sort();
      this.blankIdx = this.chars.indexOf(" ");

      const probe = document.createElement("canvas");
      const pctx = probe.getContext("2d");
      const fontSpec = `700 ${fontSize}px Consolas, "JetBrains Mono", "Courier New", monospace`;
      pctx.font = fontSpec;
      this.cellW = Math.max(5, Math.ceil(pctx.measureText("0").width));
      this.cellH = Math.max(7, Math.round(fontSize * 0.96));
      probe.width = this.cellW;
      probe.height = this.cellH;

      this.glyphAlpha = this.chars.map((ch) => {
        pctx.clearRect(0, 0, this.cellW, this.cellH);
        pctx.fillStyle = "#fff";
        pctx.font = fontSpec;
        pctx.textBaseline = "middle";
        pctx.textAlign = "left";
        pctx.fillText(ch, 0, this.cellH * 0.54);
        const data = pctx.getImageData(0, 0, this.cellW, this.cellH).data;
        const lum = new Float32Array(this.cellW * this.cellH);
        for (let i = 0; i < lum.length; i++) {
          const ink = data[i * 4 + 3] / 255;
          lum[i] = CELL_FILL + (1 - CELL_FILL) * ink;
        }
        return lum;
      });

      this.flatTokens = [];
      this.tokenLen = [];
      for (const group of TOKENS) {
        for (const text of group) {
          this.flatTokens.push(Array.from(text).map((c) => this.chars.indexOf(c)));
          this.tokenLen.push(text.length);
        }
      }
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const targetW = Math.max(260, Math.min(600, Math.round(rect.width)));
      const targetH = Math.max(400, Math.min(820, Math.round(rect.height || targetW * 1.48)));
      const fontSize = Math.max(7, Math.min(10, Math.round(targetW / 54)));
      this._buildAtlas(fontSize);

      const cols = Math.floor(targetW / this.cellW);
      const rows = Math.floor(targetH / this.cellH);
      this.renderW = cols * this.cellW;
      this.renderH = rows * this.cellH;
      this.canvas.width = this.renderW;
      this.canvas.height = this.renderH;

      this.imageData = this.ctx.createImageData(this.renderW, this.renderH);
      this.pixels32 = new Uint32Array(this.imageData.data.buffer);
      this.scene = new Scene(this.renderW, this.renderH, this.cellW, this.cellH);
    }

    _bindEvents() {
      const onResize = () => {
        clearTimeout(this._resizeTimer);
        this._resizeTimer = setTimeout(() => this.resize(), 180);
      };
      window.addEventListener("resize", onResize);

      this.canvas.addEventListener("pointerdown", (e) => {
        this.dragging = true;
        this.lastX = e.clientX;
        this.yawVel = 0;
        this.canvas.setPointerCapture(e.pointerId);
      });
      this.canvas.addEventListener("pointermove", (e) => {
        if (!this.dragging) return;
        const dx = e.clientX - this.lastX;
        this.lastX = e.clientX;
        this.extraYaw += dx * 0.008;
        this.yawVel = dx * 0.008;
      });
      const endDrag = () => {
        this.dragging = false;
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
    }

    replay() {
      this.seconds = 0;
      this.paused = false;
    }

    togglePause() {
      this.paused = !this.paused;
      return this.paused;
    }

    _drawDots(res) {
      const { t, focalZoom, panX, panY, turn } = res;
      const intro = this.scene.intro;
      const dots = intro.pick;
      const W = this.renderW, H = this.renderH;
      const px32 = this.pixels32;
      const dotSize = Math.max(1, Math.round((INTRO_DOT_SIZE * W) / 560));
      const tmp = this.scene._tmpVec;

      for (let i = 0; i < dots.length; i++) {
        const id = dots[i];
        const p = 1.0 + (t - intro.arrive[id]) / INTRO_FLIGHT;
        if (p <= 0 || p >= 1) continue;
        let wx, wy, wz;
        if (id < this.scene.fixed) {
          const o = id * 3;
          const ox = this.scene.pos[o], oy = this.scene.pos[o + 1], oz = this.scene.pos[o + 2];
          wx = ox * turn[0] + oy * turn[3] + oz * turn[6];
          wy = ox * turn[1] + oy * turn[4] + oz * turn[7];
          wz = ox * turn[2] + oy * turn[5] + oz * turn[8];
        } else if (id < this.scene.petalEnd) {
          this.scene.lilies.petalPos(id - this.scene.fixed, tmp, 0);
          wx = tmp[0]; wy = tmp[1]; wz = tmp[2];
        } else {
          this.scene.lilies.stamenPos(id - this.scene.petalEnd, tmp, 0);
          wx = tmp[0]; wy = tmp[1]; wz = tmp[2];
        }
        const sc = focalZoom / (CAMERA_DISTANCE - wz);
        const tx = this.scene.cx + sc * (wx - panX);
        const ty = this.scene.cy - sc * (wy - panY);
        const ease = smoothstep(0, 1, p);
        const arc = Math.sin(Math.PI * p);
        const x = Math.round(intro.startX[i] * (1 - ease) + tx * ease + intro.driftX[i] * arc);
        const y = Math.round(intro.startY[i] * (1 - ease) + ty * ease + intro.driftY[i] * arc);
        if (x < 0 || y < 0 || x >= W - dotSize || y >= H - dotSize) continue;

        const co = id * 3;
        let tr = this.scene.color[co], tg = this.scene.color[co + 1], tb = this.scene.color[co + 2];
        const peak = Math.max(tr, tg, tb, 1);
        const boost = Math.max(1, 185 / peak);
        tr *= boost; tg *= boost; tb *= boost;
        const dm = 0.85 * Math.pow(1 - p, 1.5);
        const r = Math.min(255, Math.max(0, Math.round(lerp(tr, DUST_COLOR[0], dm))));
        const g = Math.min(255, Math.max(0, Math.round(lerp(tg, DUST_COLOR[1], dm))));
        const b = Math.min(255, Math.max(0, Math.round(lerp(tb, DUST_COLOR[2], dm))));
        const packed = (255 << 24) | (b << 16) | (g << 8) | r;
        for (let dy = 0; dy < dotSize; dy++) {
          const rowOff = (y + dy) * W + x;
          for (let dx = 0; dx < dotSize; dx++) {
            px32[rowOff + dx] = packed;
          }
        }
      }
    }

    _loop(now) {
      const dt = Math.min((now - this.lastTime) / 1000, 0.08);
      this.lastTime = now;
      if (!this.paused) this.seconds += dt;
      if (!this.dragging && Math.abs(this.yawVel) > 0.0001) {
        this.extraYaw += this.yawVel;
        this.yawVel *= 0.92;
      }

      const start = performance.now();
      const phase = TAU * ((((this.seconds - INTRO_SECONDS) / LOOP_SECONDS) % 1 + 1) % 1);
      const t = INTRO_SECONDS > 0 ? this.seconds / INTRO_SECONDS : 1.0;
      const res = this.scene.render(phase, t, this.extraYaw);
      const { cols, rows } = this.scene;
      const { cR, cG, cB, mat } = res;
      const px32 = this.pixels32;
      const W = this.renderW;
      const cw = this.cellW, ch = this.cellH;
      const glyphAlpha = this.glyphAlpha;

      // Clear to transparent dark so page radial glow subtly peeks around bouquet
      px32.fill(0);

      let letters = 0;
      for (let r = 0; r < rows; r++) {
        const py0 = r * ch;
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const rr = cR[i] < 0 ? 0 : cR[i] > 255 ? 255 : cR[i];
          const gg = cG[i] < 0 ? 0 : cG[i] > 255 ? 255 : cG[i];
          const bb = cB[i] < 0 ? 0 : cB[i] > 255 ? 255 : cB[i];
          const light = rr * 0.30 + gg * 0.59 + bb * 0.11;
          if (light < 6) continue;
          const m = mat[i];
          if (m === EMPTY_M) continue;
          letters++;
          const tokIdx = m * 3 + (light > 52 ? 1 : 0) + (light > 118 ? 1 : 0);
          const tok = this.flatTokens[tokIdx];
          const chIdx = tok[(c + 5 * r) % this.tokenLen[tokIdx]];
          const glyph = glyphAlpha[chIdx];
          const px0 = c * cw;
          for (let gy = 0; gy < ch; gy++) {
            const dst = (py0 + gy) * W + px0;
            const gRow = gy * cw;
            for (let gx = 0; gx < cw; gx++) {
              const a = glyph[gRow + gx];
              const pr = (rr * a) | 0;
              const pg = (gg * a) | 0;
              const pb = (bb * a) | 0;
              // Soft alpha ramp so outer bouquet blends seamlessly into velvet night
              const alpha = Math.min(255, Math.max(0, (light * 3.1) | 0));
              px32[dst + gx] = (alpha << 24) | (pb << 16) | (pg << 8) | pr;
            }
          }
        }
      }

      if (res.forming) this._drawDots(res);
      this.ctx.putImageData(this.imageData, 0, 0);
      this.scene.adapt(performance.now() - start);

      if (this.hudEl) {
        const ang = (((res.angle % 360) + 360) % 360).toFixed(1).padStart(5, "0");
        const blm = Math.round(res.bloom * 100);
        this.hudEl.textContent = `rotation ${ang}°  ·  bloom ${blm}%  ·  letters ${letters.toLocaleString()}`;
      }

      this.rafId = requestAnimationFrame(this._loop);
    }
  }

  window.BouquetApp = BouquetApp;
})();

// Procedural 2.5D pre-rendered medieval MMORPG scenery renderer.
// Coordinate convention: ctx is already translated to object bottom ground-contact center (0, 0).
// Tile size: 96x48 (2:1 isometric), character height ~80px, lighting from top-left.
import { houses, roofSurface, doorstep, windowLight, signboard, marketTrim, wellTrim } from './buildings.js';

const TAU = Math.PI * 2;
const VARIANTS = 4;
const CACHE = new Map();

function normalizeVariant(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    const n = Math.trunc(seed);
    return ((n % VARIANTS) + VARIANTS) % VARIANTS;
  }
  const s = String(seed ?? 1);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h % VARIANTS;
}

function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function createRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// 2:1 isometric projection: u -> down-right (+1, +0.5), v -> down-left (-1, +0.5), z -> up (0, -1)
function iso(u, v, z = 0) {
  return [u - v, 0.5 * (u + v) - z];
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function rgb(r, g, b, a = 1) {
  const rr = clamp(Math.round(r), 0, 255);
  const gg = clamp(Math.round(g), 0, 255);
  const bb = clamp(Math.round(b), 0, 255);
  return a >= 1 ? `rgb(${rr},${gg},${bb})` : `rgba(${rr},${gg},${bb},${a.toFixed(3)})`;
}

function shadeCol(base, k, a = 1) {
  return rgb(base[0] * k, base[1] * k, base[2] * k, a);
}

function mixCol(c1, c2, t, a = 1) {
  return rgb(
    c1[0] + (c2[0] - c1[0]) * t,
    c1[1] + (c2[1] - c1[1]) * t,
    c1[2] + (c2[2] - c1[2]) * t,
    a
  );
}

function poly(c, pts, fill, stroke, lw = 1) {
  if (!pts.length) return;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  if (fill) {
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    if (fill) c.closePath();
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}

function ellipse(c, x, y, rx, ry, fill, stroke, lw = 1, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.2, rx), Math.max(0.2, ry), rot, 0, TAU);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}

// Micro-grain & tactile pre-rendered bevel pass applied only to opaque sprite pixels.
function applyPreRenderGrain(ctx, w, h, seedInt, strength = 9) {
  let img;
  try {
    img = ctx.getImageData(0, 0, w, h);
  } catch {
    return;
  }
  const d = img.data;
  const origLum = new Float32Array(w * h);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    origLum[p] = d[i + 3] > 28 ? (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) : -1;
  }
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const idx = (row + x) * 4;
      const a = d[idx + 3];
      if (a < 28) continue;

      // Fast deterministic spatial hash for fine 1px grain + subtle 2px clumping
      let n1 = Math.imul(x + seedInt * 17, 374761393) ^ Math.imul(y + seedInt * 31, 668265263);
      n1 = Math.imul(n1 ^ (n1 >>> 13), 1274126177);
      const fine = (((n1 ^ (n1 >>> 16)) >>> 0) / 4294967296 - 0.5) * 2;

      const gx = x >> 1;
      const gy = y >> 1;
      let n2 = Math.imul(gx + seedInt * 13, 1597334677) ^ Math.imul(gy + seedInt * 29, 3812015801);
      n2 = Math.imul(n2 ^ (n2 >>> 13), 1274126177);
      const coarse = (((n2 ^ (n2 >>> 16)) >>> 0) / 4294967296 - 0.5) * 2;

      const lum = origLum[row + x];
      const darkScale = clamp(lum / 85, 0.22, 1.0);

      // Subtle directional micro-emboss from top-left to sharpen pre-rendered surface detail
      let relief = 0;
      if (x > 0 && y > 0) {
        const ul = origLum[row - w + x - 1];
        if (ul >= 0) {
          relief = clamp((lum - ul) * 0.08, -4.5, 4.5);
        }
      }

      const delta = (fine * 0.72 + coarse * 0.28) * strength * darkScale + relief;
      // Slight warm-cool organic variation so desaturated tones never look sterile
      const warmBias = coarse * 1.4 * darkScale;

      d[idx] = clamp(d[idx] + delta + warmBias, 0, 255);
      d[idx + 1] = clamp(d[idx + 1] + delta + warmBias * 0.35, 0, 255);
      d[idx + 2] = clamp(d[idx + 2] + delta - warmBias * 0.55, 0, 255);
    }
  }
  ctx.putImageData(img, 0, 0);
}

// Bake a 2-layer sprite: velvety cast shadow layer + micro-grained body layer.
function bakeSprite(w, h, ax, ay, seedInt, drawShadow, drawBody, grainStrength = 9) {
  const out = makeCanvas(w, h);
  const fc = out.getContext('2d');
  fc.save();
  fc.translate(ax, ay);
  drawShadow(fc);
  fc.restore();

  const body = makeCanvas(w, h);
  // Its pixels are read right after, so it stays in memory instead of on the graphics chip.
  const bc = body.getContext('2d', {willReadFrequently: true});
  bc.save();
  bc.translate(ax, ay);
  drawBody(bc);
  bc.restore();

  applyPreRenderGrain(bc, w, h, seedInt, grainStrength);
  fc.drawImage(body, 0, 0);
  return { canvas: out, ax, ay, w, h };
}

// ============================================================================
// Shared Material & Natural Texture Painters
// ============================================================================

function paintSoftShadowPoly(c, pts, layers = 4, baseAlpha = 0.095) {
  for (let i = layers; i >= 1; i--) {
    const spread = i * 2.1;
    c.save();
    c.beginPath();
    let cx = 0, cy = 0;
    for (const p of pts) {
      cx += p[0];
      cy += p[1];
    }
    cx /= pts.length;
    cy /= pts.length;
    for (let j = 0; j < pts.length; j++) {
      const dx = pts[j][0] - cx;
      const dy = pts[j][1] - cy;
      const len = Math.hypot(dx, dy) || 1;
      const px = pts[j][0] + (dx / len) * spread;
      const py = pts[j][1] + (dy / len) * (spread * 0.55);
      if (j === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = `rgba(14,11,8,${(baseAlpha * (1.25 - i / (layers + 1.5))).toFixed(3)})`;
    c.fill();
    c.restore();
  }
}

function paintSoftShadowEllipse(c, x, y, rx, ry, alpha = 0.34, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(1, ry / Math.max(1, rx));
  const g = c.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
  g.addColorStop(0, `rgba(12,10,7,${alpha.toFixed(3)})`);
  g.addColorStop(0.62, `rgba(14,11,8,${(alpha * 0.68).toFixed(3)})`);
  g.addColorStop(1, 'rgba(14,11,8,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, rx, 0, TAU);
  c.fill();
  c.restore();
}

// Paint staggered dressed medieval stonework on a local 2D rectangle (0,0)-(w,h).
function paintStoneRect(c, r, w, h, opts = {}) {
  const {
    rows = 4,
    lit = 1.0,
    base = [118, 108, 96],
    mossBottom = 0.55,
    mortar = '#231e19',
    irregular = 0.25,
  } = opts;
  if (photo && rows > 1 && paintWall(c, r, 0, 0, w, h, 'stone', {spanX: 96, lit, tint: base, tintBy: 0.35})) {
    if (mossBottom > 0) paintDamp(c, r, w, h, mossBottom);
    return;
  }

  c.save();
  c.fillStyle = mortar;
  c.fillRect(0, 0, w, h);

  const rowH = h / rows;
  for (let row = 0; row < rows; row++) {
    const y0 = row * rowH;
    const bh = rowH - 1.05;
    let x = 0;
    let colIdx = 0;
    const stagger = (row % 2) * (rowH * 0.72);
    while (x < w - 0.5) {
      let bw = colIdx === 0 && stagger > 0
        ? stagger
        : rowH * (1.35 + (r() - 0.5) * 0.75);
      if (x + bw > w - 3) bw = w - x;
      const sx = x + 0.5;
      const sy = y0 + 0.5;
      const sw = Math.max(2, bw - 1.05);
      const sh = Math.max(2, bh);

      const v = (0.86 + r() * 0.28) * lit;
      const warm = (r() - 0.5) * 14;
      const col = [base[0] * v + warm * 0.6, base[1] * v + warm * 0.2, base[2] * v - warm * 0.3];

      const ch = Math.min(2.2, sh * 0.22) * (0.5 + r() * irregular * 2);
      const pts = [
        [sx + ch, sy],
        [sx + sw - ch, sy],
        [sx + sw, sy + ch],
        [sx + sw, sy + sh - ch],
        [sx + sw - ch, sy + sh],
        [sx + ch, sy + sh],
        [sx, sy + sh - ch],
        [sx, sy + ch],
      ];

      const g = c.createLinearGradient(sx, sy, sx + sw * 0.4, sy + sh);
      g.addColorStop(0, shadeCol(col, 1.12));
      g.addColorStop(0.55, shadeCol(col, 0.98));
      g.addColorStop(1, shadeCol(col, 0.8));
      poly(c, pts, g);

      // Top-left stone bevel highlight & bottom-right crevice shadow
      c.strokeStyle = rgb(col[0] + 42 * lit, col[1] + 38 * lit, col[2] + 30 * lit, 0.32);
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(sx, sy + sh - ch);
      c.lineTo(sx, sy + ch);
      c.lineTo(sx + ch, sy);
      c.lineTo(sx + sw - ch, sy);
      c.stroke();

      c.strokeStyle = 'rgba(16,13,10,0.44)';
      c.lineWidth = 1.0;
      c.beginPath();
      c.moveTo(sx + sw, sy + ch);
      c.lineTo(sx + sw, sy + sh - ch);
      c.lineTo(sx + sw - ch, sy + sh);
      c.lineTo(sx + ch, sy + sh);
      c.stroke();

      // Surface pitting & hairline crack
      const pits = Math.max(1, Math.floor((sw * sh) / 28));
      for (let p = 0; p < pits; p++) {
        c.fillStyle = r() < 0.55 ? 'rgba(20,16,12,0.22)' : 'rgba(220,208,190,0.14)';
        c.fillRect(sx + r() * (sw - 1.5), sy + r() * (sh - 1.5), 0.8 + r() * 1.6, 0.8 + r() * 1.1);
      }
      if (r() < 0.22 && sw > 7) {
        const cx = sx + sw * (0.25 + r() * 0.5);
        c.strokeStyle = 'rgba(18,14,11,0.42)';
        c.lineWidth = 0.7;
        c.beginPath();
        c.moveTo(cx, sy + 0.5);
        c.lineTo(cx + (r() - 0.5) * 3, sy + sh * 0.55);
        c.lineTo(cx + (r() - 0.5) * 4, sy + sh - 0.5);
        c.stroke();
      }

      x += bw;
      colIdx++;
    }
  }

  // Ground dampness & moss staining near bottom
  if (mossBottom > 0) {
    const damp = c.createLinearGradient(0, h * 0.45, 0, h);
    damp.addColorStop(0, 'rgba(18,16,12,0)');
    damp.addColorStop(1, `rgba(18,16,12,${(0.38 * mossBottom).toFixed(3)})`);
    c.fillStyle = damp;
    c.fillRect(0, h * 0.45, w, h * 0.55);

    const specks = Math.floor(w * 0.9 * mossBottom);
    for (let i = 0; i < specks; i++) {
      const mx = r() * w;
      const my = h - Math.pow(r(), 2.2) * h * 0.48;
      ellipse(
        c,
        mx,
        my,
        0.9 + r() * 2.2,
        0.7 + r() * 1.5,
        r() < 0.5 ? `rgba(56,70,32,${(0.28 * lit).toFixed(3)})` : `rgba(34,44,20,${(0.34 * lit).toFixed(3)})`
      );
    }
  }
  c.restore();
}

// Photographed wall materials for the houses: cells of map-walls.webp (see art/map/build_real.py).
// `span` is how many units one cell covers. Returns false while there is no picture, so the caller paints by hand.
const WALLS = {plaster: [0, 0], stone: [256, 0], clay: [512, 0], slate: [0, 256], beam: [256, 256], planks: [512, 256]};
let photo = null; // the house being painted: its roof picture and how strongly its own colour tints it
function paintWall(c, r, x, y, w, h, kind, {spanX, spanY = spanX, lit = 1, tint = null, tintBy = 0.5, turn = false, offset = true}) {
  if (!ATLAS.walls) return false;
  const [sx, sy] = WALLS[kind];
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.imageSmoothingQuality = 'high';
  const ox = offset ? r() * spanX : 0;
  if (turn) { c.save(); c.translate(x + w, y); c.rotate(Math.PI / 2); }
  const across = turn ? h : w, down = turn ? w : h, x0 = turn ? 0 : x, y0 = turn ? 0 : y;
  for (let v = 0; v < down; v += spanY) {
    for (let u = -ox; u < across; u += spanX) c.drawImage(ATLAS.walls, sx + 0.5, sy + 0.5, 255, 255, x0 + u, y0 + v, spanX + 0.3, spanY + 0.3);
  }
  if (turn) c.restore();
  if (tint) {
    c.globalAlpha = tintBy;
    c.globalCompositeOperation = 'color';
    c.fillStyle = shadeCol(tint, 1);
    c.fillRect(x, y, w, h);
    c.globalAlpha = 1;
  }
  if (lit < 1) {
    c.globalCompositeOperation = 'multiply';
    const v = Math.round(255 * lit);
    c.fillStyle = `rgb(${v},${v},${Math.min(255, Math.round(v * 1.05))})`;
    c.fillRect(x, y, w, h);
  } else if (lit > 1) {
    c.globalCompositeOperation = 'soft-light';
    c.fillStyle = `rgba(255,236,200,${Math.min(0.6, (lit - 1) * 3).toFixed(3)})`;
    c.fillRect(x, y, w, h);
  }
  c.restore();
  return true;
}
// Damp climbing from the ground, with moss.
function paintDamp(c, r, w, h, moss) {
  const damp = c.createLinearGradient(0, h * 0.35, 0, h);
  damp.addColorStop(0, 'rgba(22,20,14,0)');
  damp.addColorStop(1, `rgba(22,24,14,${(0.5 * moss).toFixed(3)})`);
  c.fillStyle = damp;
  c.fillRect(0, h * 0.35, w, h * 0.65);
  for (let i = 0; i < w * 0.6 * moss; i++) {
    ellipse(c, r() * w, h - Math.pow(r(), 2.4) * h * 0.4, 0.8 + r() * 2, 0.6 + r() * 1.2, r() < 0.5 ? 'rgba(62,78,34,0.3)' : 'rgba(34,46,20,0.34)');
  }
}

// Paint aged medieval wattle-and-daub plaster with damp streaks & subtle mottling.
function paintPlasterRect(c, r, w, h, lit = 1.0, base = [152, 140, 122]) {
  if (photo && paintWall(c, r, 0, 0, w, h, 'plaster', {spanX: 110, lit, tint: base, tintBy: 0.4})) return;
  c.save();
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, shadeCol(base, lit * 0.86));
  g.addColorStop(0.22, shadeCol(base, lit * 1.02));
  g.addColorStop(0.82, shadeCol(base, lit * 0.96));
  g.addColorStop(1, shadeCol(base, lit * 0.8));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);

  // Mottled trowel stains & lime patina
  const patches = Math.max(8, Math.floor((w * h) / 75));
  for (let i = 0; i < patches; i++) {
    const px = r() * w;
    const py = r() * h;
    const rx = 2 + r() * 7;
    const ry = 1.5 + r() * 5;
    ellipse(
      c,
      px,
      py,
      rx,
      ry,
      r() < 0.55
        ? `rgba(45,38,28,${(0.06 + r() * 0.08).toFixed(3)})`
        : `rgba(218,208,190,${(0.06 + r() * 0.07).toFixed(3)})`
    );
  }

  // Subtle vertical rainwater runoff streaks below upper beams
  const streaks = Math.max(3, Math.floor(w / 9));
  for (let i = 0; i < streaks; i++) {
    const sx = r() * w;
    const sh = 6 + r() * (h * 0.55);
    c.fillStyle = `rgba(38,32,24,${(0.08 + r() * 0.09).toFixed(3)})`;
    c.fillRect(sx, 0, 0.8 + r() * 1.4, sh);
  }

  // Hairline plaster cracks
  if (w > 14 && h > 14 && r() < 0.65) {
    let cx = w * (0.2 + r() * 0.6);
    let cy = h * (0.1 + r() * 0.35);
    c.strokeStyle = 'rgba(42,35,27,0.34)';
    c.lineWidth = 0.65;
    c.beginPath();
    c.moveTo(cx, cy);
    for (let s = 0; s < 4; s++) {
      cx += (r() - 0.5) * 6;
      cy += 2.5 + r() * 4.5;
      c.lineTo(cx, cy);
    }
    c.stroke();
  }
  c.restore();
}

// Paint dark weathered medieval oak timber beam or plank.
function paintTimberRect(c, r, x, y, w, h, lit = 1.0, horizontal = true, base = [82, 63, 45]) {
  const thick = horizontal ? h : w, wide = thick > 12;
  const real = photo && paintWall(c, r, x, y, w, h, wide ? 'planks' : 'beam',
    wide ? {spanX: 44, lit, turn: !horizontal} : {spanX: thick * 9, spanY: thick, lit, tint: base, tintBy: 0.5, turn: !horizontal});
  c.save();
  const g = horizontal
    ? c.createLinearGradient(x, y, x, y + h)
    : c.createLinearGradient(x, y, x + w, y);
  if (real) {
    g.addColorStop(0, 'rgba(255,226,180,0.16)');
    g.addColorStop(0.35, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(10,6,3,0.42)');
  } else {
    g.addColorStop(0, shadeCol(base, lit * 1.18));
    g.addColorStop(0.35, shadeCol(base, lit * 0.98));
    g.addColorStop(1, shadeCol(base, lit * 0.68));
  }
  c.fillStyle = g;
  c.fillRect(x, y, w, h);

  // Wood grain fibers
  const lines = real ? 0 : Math.max(2, Math.floor((horizontal ? h : w) * 0.8));
  for (let i = 0; i < lines; i++) {
    c.fillStyle = r() < 0.6 ? 'rgba(20,14,9,0.26)' : 'rgba(170,142,110,0.14)';
    if (horizontal) {
      c.fillRect(x + r() * w * 0.25, y + r() * h, w * (0.4 + r() * 0.55), 0.75);
    } else {
      c.fillRect(x + r() * w, y + r() * h * 0.25, 0.75, h * (0.4 + r() * 0.55));
    }
  }

  // Edge highlight & dark seam
  c.strokeStyle = rgb(base[0] * lit + 36, base[1] * lit + 28, base[2] * lit + 18, 0.26);
  c.lineWidth = 0.8;
  c.beginPath();
  if (horizontal) {
    c.moveTo(x, y + 0.5);
    c.lineTo(x + w, y + 0.5);
  } else {
    c.moveTo(x + 0.5, y);
    c.lineTo(x + 0.5, y + h);
  }
  c.stroke();

  c.strokeStyle = 'rgba(14,10,6,0.58)';
  c.lineWidth = 0.9;
  c.strokeRect(x + 0.2, y + 0.2, Math.max(0.5, w - 0.4), Math.max(0.5, h - 0.4));
  c.restore();
}

// Paint overlapping weathered medieval wooden shakes / clay shingles on a local rect (0,0)-(w,h).
// y = 0 is ridge (top), y = h is eave (bottom).
function paintShingleRect(c, r, w, h, opts = {}) {
  const {
    rows = 12,
    lit = 1.0,
    base = [116, 98, 82],
    moss = 0.45,
    sootCenter = -1,
  } = opts;

  c.save();
  // Dark under-roof shadow backing
  c.fillStyle = '#241d17';
  c.fillRect(0, 0, w, h);

  const slate = photo?.roof === 'slate';
  const real = photo && paintWall(c, r, 0, 0, w, h, photo.roof, {
    spanX: slate ? 100 : 80, spanY: slate ? 72 : 50, lit, tint: base, tintBy: photo.tint,
  });
  const rowH = h / rows;
  // Draw top-to-bottom so lower rows visually tuck underneath—actually on real roofs
  // upper rows overlap lower rows! So draw bottom-to-top (row = rows-1 down to 0).
  for (let row = real ? -1 : rows - 1; row >= 0; row--) {
    const y0 = row * rowH;
    // Slight directional falloff across slope: brighter near upper-left ridge, richer near eave
    const rowLit = lit * (1.06 - (row / rows) * 0.16);
    const stagger = (row % 2) * 4.5 + (r() - 0.5) * 1.5;
    let x = -stagger;
    while (x < w) {
      const tw = 6.2 + r() * 4.4;
      const sx = Math.max(0, x);
      const ex = Math.min(w, x + tw);
      const sw = ex - sx;
      if (sw > 1.2) {
        const drop = (r() - 0.45) * 1.4;
        const sh = rowH * 1.18 + drop;
        const v = rowLit * (0.83 + r() * 0.34);
        const shift = (r() - 0.5) * 14;
        const tileCol = [
          base[0] * v + shift * 0.65,
          base[1] * v + shift * 0.35,
          base[2] * v - shift * 0.15,
        ];

        // Drop shadow cast by this shingle onto the row beneath
        c.fillStyle = 'rgba(15,11,8,0.52)';
        c.fillRect(sx, y0 + sh - 0.3, sw, 2.2);

        const g = c.createLinearGradient(sx, y0, sx, y0 + sh);
        g.addColorStop(0, shadeCol(tileCol, 0.84));
        g.addColorStop(0.28, shadeCol(tileCol, 1.05));
        g.addColorStop(0.86, shadeCol(tileCol, 0.96));
        g.addColorStop(1, shadeCol(tileCol, 1.12));
        c.fillStyle = g;
        c.fillRect(sx, y0, sw - 0.65, sh);

        // Weathered grain line & chipped edge
        c.fillStyle = 'rgba(18,14,10,0.45)';
        c.fillRect(ex - 0.75, y0, 0.75, sh);
        if (r() < 0.55) {
          c.fillStyle = 'rgba(20,16,12,0.22)';
          c.fillRect(sx + r() * (sw - 1.5), y0 + 1, 0.7, sh - 1.5);
        }
        // Sunlit lower-left tip glint on weathered wood/clay
        if (r() < 0.45) {
          c.fillStyle = rgb(tileCol[0] + 38, tileCol[1] + 34, tileCol[2] + 28, 0.24 * lit);
          c.fillRect(sx + 0.5, y0 + sh - 1.3, sw * 0.7, 1.0);
        }
      }
      x += tw;
    }
  }

  // Subtle horizontal lath / weathering bands & soot near chimney
  if (sootCenter >= 0) {
    const sg = c.createRadialGradient(sootCenter, h * 0.14, 2, sootCenter, h * 0.18, w * 0.28);
    sg.addColorStop(0, 'rgba(18,15,12,0.44)');
    sg.addColorStop(1, 'rgba(18,15,12,0)');
    c.fillStyle = sg;
    c.fillRect(0, 0, w, h);
  }

  // Moss & lichen clusters in damp roof zones
  if (moss > 0) {
    const clusters = Math.floor(w * 0.22 * moss);
    for (let i = 0; i < clusters; i++) {
      const mx = r() * w;
      const my = h * (0.2 + Math.pow(r(), 0.65) * 0.78);
      const count = 3 + Math.floor(r() * 6);
      for (let k = 0; k < count; k++) {
        ellipse(
          c,
          mx + (r() - 0.5) * 8,
          my + (r() - 0.5) * 5,
          1 + r() * 2.1,
          0.8 + r() * 1.6,
          r() < 0.55
            ? `rgba(62,74,34,${(0.28 + r() * 0.22).toFixed(3)})`
            : `rgba(38,48,22,${(0.32 + r() * 0.22).toFixed(3)})`
        );
      }
    }
  }

  // Subtle top-left sunlight gradient across whole roof plane
  const sun = c.createLinearGradient(0, 0, w, h);
  sun.addColorStop(0, `rgba(235,222,198,${(0.11 * lit).toFixed(3)})`);
  sun.addColorStop(0.55, 'rgba(0,0,0,0)');
  sun.addColorStop(1, 'rgba(14,11,8,0.22)');
  c.fillStyle = sun;
  c.fillRect(0, 0, w, h);
  c.restore();
}

// Paint organic bark trunk or limb segment with vertical furrows & top-left lighting.
function paintBarkSegment(c, r, x0, y0, w0, x1, y1, w1, base = [74, 62, 50], lit = 1.0) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  // Ensure normal points roughly left (-x) for sunlit edge
  const sign = nx < 0 ? 1 : -1;
  const lx = nx * sign;
  const ly = ny * sign;

  const p0L = [x0 + lx * w0 * 0.5, y0 + ly * w0 * 0.5];
  const p0R = [x0 - lx * w0 * 0.5, y0 - ly * w0 * 0.5];
  const p1R = [x1 - lx * w1 * 0.5, y1 - ly * w1 * 0.5];
  const p1L = [x1 + lx * w1 * 0.5, y1 + ly * w1 * 0.5];

  const mx = (x0 + x1) * 0.5;
  const my = (y0 + y1) * 0.5;
  const mw = (w0 + w1) * 0.5;
  const g = c.createLinearGradient(
    mx + lx * mw * 0.55,
    my + ly * mw * 0.55,
    mx - lx * mw * 0.55,
    my - ly * mw * 0.55
  );
  g.addColorStop(0, shadeCol(base, lit * 1.28));
  g.addColorStop(0.32, shadeCol(base, lit * 1.02));
  g.addColorStop(0.68, shadeCol(base, lit * 0.66));
  g.addColorStop(1, shadeCol(base, lit * 0.42));

  c.save();
  poly(c, [p0L, p1L, p1R, p0R], g);
  c.beginPath();
  c.moveTo(p0L[0], p0L[1]);
  c.lineTo(p1L[0], p1L[1]);
  c.lineTo(p1R[0], p1R[1]);
  c.lineTo(p0R[0], p0R[1]);
  c.closePath();
  c.clip();

  // Longitudinal bark furrows
  const furrows = Math.max(3, Math.floor(mw * 0.55));
  for (let i = 0; i < furrows; i++) {
    const t = -0.45 + (i / Math.max(1, furrows - 1)) * 0.9 + (r() - 0.5) * 0.08;
    const bx0 = x0 + lx * w0 * t;
    const by0 = y0 + ly * w0 * t;
    const bx1 = x1 + lx * w1 * (t + (r() - 0.5) * 0.14);
    const by1 = y1 + ly * w1 * (t + (r() - 0.5) * 0.14);
    const midx = (bx0 + bx1) * 0.5 + lx * (r() - 0.5) * 2.4;
    const midy = (by0 + by1) * 0.5 + ly * (r() - 0.5) * 2.4;

    c.strokeStyle = t > 0.08
      ? rgb(base[0] * 1.4, base[1] * 1.36, base[2] * 1.28, 0.34 * lit)
      : 'rgba(16,12,9,0.48)';
    c.lineWidth = 0.8 + r() * 1.1;
    c.beginPath();
    c.moveTo(bx0, by0);
    c.quadraticCurveTo(midx, midy, bx1, by1);
    c.stroke();
  }

  // Bark knots & pale lichen specks on sunlit side
  if (mw > 7 && len > 12) {
    const specks = Math.floor(len * 0.25);
    for (let i = 0; i < specks; i++) {
      const f = r();
      const s = 0.05 + r() * 0.42;
      const px = x0 + dx * f + lx * (w0 + (w1 - w0) * f) * s;
      const py = y0 + dy * f + ly * (w0 + (w1 - w0) * f) * s;
      c.fillStyle = r() < 0.65 ? 'rgba(136,140,118,0.22)' : 'rgba(22,17,13,0.34)';
      c.fillRect(px, py, 1 + r() * 1.4, 0.9 + r() * 1.3);
    }
  }
  c.restore();
}

// ============================================================================
// 1. HOUSE — Medieval timber-framed stone-wall cottage (~248w x ~205h)
// ============================================================================
const ROOFS = [{roof: 'slate', tint: 0.35}, {roof: 'slate', tint: 0.7}, {roof: 'clay', tint: 0.7}, {roof: 'clay', tint: 0.1}];
function buildHouse(variant) {
  const seedInt = hashString(`house:${variant}`);
  const r = createRng(seedInt);

  // Dimensions tuned so visible house spans ~248w x ~205h around ground center (0,0)
  const U = 62; // half-length along SE axis
  const V = 46; // half-width along SW axis
  const ovU = 9; // gable overhang
  const ovV = 9; // eave overhang
  const plinthH = 23;
  const wallH = 63;
  const eaveH = 59;
  const ridgeH = 110;

  // Palette shifts per variant (all low-saturation realistic medieval tones)
  const house = houses[variant];
  const plasterPalettes = [
    [152, 140, 122],
    [144, 134, 120],
    [156, 142, 120],
    [140, 133, 122],
  ];
  const {tile:roofCol, stone:stoneCol, oak:timberCol} = house;
  const plasterCol = plasterPalettes[variant];

  const hasDormer = variant !== 3;
  const chimneyU = variant % 2 === 0 ? -24 : 10;
  const chimneyV = -12;
  const hasOculus = variant !== 2;

  const w = 365;
  const h = 265;
  const ax = 152;
  const ay = 178;

  function drawShadow(c) {
    // Cast shadow extending down-right from top-left sunlight
    const sdx = 52;
    const sdy = 22;
    const cBL = iso(-U, V, 0);
    const cB = iso(U, V, 0);
    const cBR = iso(U, -V, 0);
    const cT = iso(-U, -V, 0);
    const roofPeakSh = [iso(-U - ovU, 0, 0)[0] + sdx * 1.18, iso(-U - ovU, 0, 0)[1] + sdy * 1.18];
    const roofRightSh = [iso(U + ovU, -V - ovV, 0)[0] + sdx * 1.05, iso(U + ovU, -V - ovV, 0)[1] + sdy * 1.05];
    const roofFrontSh = [iso(U + ovU, V + ovV, 0)[0] + sdx * 0.75, iso(U + ovU, V + ovV, 0)[1] + sdy * 0.75];

    paintSoftShadowPoly(c, [cBL, cB, roofFrontSh, roofRightSh, roofPeakSh, cT], 5, 0.088);

    // Dense contact ambient occlusion hugging the base walls
    paintSoftShadowPoly(
      c,
      [
        [cBL[0] - 4, cBL[1] + 1],
        [cB[0], cB[1] + 5],
        [cBR[0] + 5, cBR[1] + 1],
        [cT[0], cT[1] - 2],
      ],
      3,
      0.16
    );
  }

  function drawBody(c) {
    const lenU = U * 2;
    const lenV = V * 2;

    // ------------------------------------------------------------------
    // A. FRONT-LEFT WALL (Sunlit SW-facing wall, along +u)
    // ------------------------------------------------------------------
    {
      const orig = iso(-U, V, wallH);
      c.save();
      c.transform(1, 0.5, 0, 1, orig[0], orig[1]);

      // Upper aged lime-plaster wall
      const upperH = wallH - plinthH;
      paintPlasterRect(c, r, lenU, upperH, 1.04, plasterCol);

      // Lower dressed fieldstone foundation plinth (at bottom of wall: y = upperH)
      c.save();
      c.translate(0, upperH);
      paintStoneRect(c, r, lenU, plinthH, {
        rows: 3,
        lit: 1.04,
        base: stoneCol,
        mossBottom: 0.72,
      });
      c.restore();

      // Slight projecting stone cap ledge between plinth and timber wall
      c.save();
      c.translate(0, upperH - 2.5);
      paintStoneRect(c, r, lenU, 4.5, { rows: 1, lit: 1.14, base: [132, 122, 110], mossBottom: 0.1 });
      c.restore();

      // Half-timber framing (posts, sill beam, wall plate, diagonal corner braces)
      const postW = 5.5;
      paintTimberRect(c, r, 0, 0, lenU, 5, 1.0, true, timberCol); // top wall plate
      paintTimberRect(c, r, 0, upperH - 5, lenU, 4.5, 1.02, true, timberCol); // sill beam
      paintTimberRect(c, r, 0, 0, postW, upperH, 1.08, false, timberCol); // left corner post
      paintTimberRect(c, r, lenU - postW, 0, postW, upperH, 0.96, false, timberCol); // front corner post

      // Intermediate vertical studs flanking door and window
      const doorX = 26;
      const doorW = 24;
      const doorTop = upperH - 21; // door height ~44px (plinth 23 + 21)
      const studXs = [doorX - 4.5, doorX + doorW, 80, 102];
      for (const sx of studXs) {
        paintTimberRect(c, r, sx, 4, 4.2, upperH - 8, 1.0, false, timberCol);
      }

      // Diagonal corner timber braces
      c.save();
      c.strokeStyle = shadeCol(timberCol, 0.92);
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(postW, 18);
      c.lineTo(18, 4.5);
      c.moveTo(lenU - postW, 18);
      c.lineTo(lenU - 18, 4.5);
      c.stroke();
      c.strokeStyle = 'rgba(20,14,9,0.55)';
      c.lineWidth = 0.8;
      c.stroke();
      c.restore();

      // Recessed arched oak door with stone surround & iron strap hinges
      const doorH = wallH - doorTop;
      // Stone arch jambs & voussoirs
      c.save();
      c.fillStyle = '#3e352d';
      c.beginPath();
      c.moveTo(doorX - 3.5, wallH);
      c.lineTo(doorX - 3.5, doorTop + 8);
      c.arc(doorX + doorW * 0.5, doorTop + 8, doorW * 0.5 + 3.5, Math.PI, 0, false);
      c.lineTo(doorX + doorW + 3.5, wallH);
      c.closePath();
      c.fill();

      // Individual arch stones
      for (let i = 0; i < 7; i++) {
        const a0 = Math.PI + (i / 7) * Math.PI;
        const a1 = Math.PI + ((i + 1) / 7) * Math.PI;
        const cx = doorX + doorW * 0.5;
        const cy = doorTop + 8;
        const rIn = doorW * 0.5 - 0.3;
        const rOut = doorW * 0.5 + 3.6;
        const v = 0.88 + r() * 0.24;
        poly(
          c,
          [
            [cx + Math.cos(a0) * rIn, cy + Math.sin(a0) * rIn],
            [cx + Math.cos(a0) * rOut, cy + Math.sin(a0) * rOut],
            [cx + Math.cos(a1) * rOut, cy + Math.sin(a1) * rOut],
            [cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn],
          ],
          shadeCol(stoneCol, v),
          'rgba(18,14,11,0.5)',
          0.7
        );
      }

      // Recessed dark doorway shadow + oak plank door
      c.beginPath();
      c.moveTo(doorX, wallH);
      c.lineTo(doorX, doorTop + 8);
      c.arc(doorX + doorW * 0.5, doorTop + 8, doorW * 0.5, Math.PI, 0, false);
      c.lineTo(doorX + doorW, wallH);
      c.closePath();
      c.clip();

      // Recessed outer shadow on left/top inside arch
      paintTimberRect(c, r, doorX, doorTop - 4, doorW, doorH + 4, 0.88, false, [72, 54, 38]);
      for (let px = doorX + 4.8; px < doorX + doorW - 1; px += 4.8) {
        c.fillStyle = 'rgba(15,10,7,0.62)';
        c.fillRect(px, doorTop - 4, 0.9, doorH + 4);
      }
      // Horizontal wrought-iron strap hinges & ring handle
      for (const hy of [doorTop + 14, doorTop + 31]) {
        c.fillStyle = '#252628';
        c.fillRect(doorX, hy, doorW * 0.68, 2.4);
        c.fillStyle = 'rgba(148,150,152,0.34)';
        c.fillRect(doorX + 1, hy, doorW * 0.62, 0.7);
      }
      ellipse(c, doorX + doorW - 5.5, doorTop + 24, 2.2, 2.4, null, '#5a5c5e', 1.1);
      // Deep top/left recess AO inside doorframe
      c.fillStyle = 'rgba(12,9,6,0.48)';
      c.fillRect(doorX, doorTop - 4, 3, doorH + 4);
      c.fillRect(doorX, doorTop - 4, doorW, 5);
      c.restore();

      // Stone threshold step at bottom of door
      c.fillStyle = shadeCol(stoneCol, 1.14);
      c.fillRect(doorX - 3, wallH - 3.5, doorW + 6, 3.8);
      c.fillStyle = 'rgba(18,14,10,0.5)';
      c.fillRect(doorX - 3, wallH - 0.7, doorW + 6, 1.1);

      // Mullioned leaded window on right bay (between x=84 and x=102)
      const wx = 84.5;
      const wy = 11;
      const ww = 17;
      const wh = 18;
      paintTimberRect(c, r, wx - 2.2, wy - 2.2, ww + 4.4, wh + 4.4, 0.94, true, timberCol);
      windowLight(c, wx, wy, ww, wh, house.light);
      // Diamond/grid lead muntins
      c.strokeStyle = 'rgba(26,22,18,0.85)';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(wx + ww * 0.5, wy);
      c.lineTo(wx + ww * 0.5, wy + wh);
      c.moveTo(wx, wy + wh * 0.5);
      c.lineTo(wx + ww, wy + wh * 0.5);
      c.stroke();
      c.strokeStyle = 'rgba(180,175,160,0.18)';
      c.lineWidth = 0.6;
      c.beginPath();
      c.moveTo(wx + 2, wy + 2);
      c.lineTo(wx + ww * 0.45, wy + wh * 0.42);
      c.stroke();
      // Hinged wooden shutters flanking the window
      paintTimberRect(c, r, wx - 7.2, wy - 0.5, 5.2, wh + 1, 1.05, false, [66, 51, 38]);
      paintTimberRect(c, r, wx + ww + 2, wy - 0.5, 5.2, wh + 1, 0.92, false, [66, 51, 38]);
      // Projecting window sill
      paintTimberRect(c, r, wx - 3.2, wy + wh + 1.5, ww + 6.4, 3.2, 1.15, true, timberCol);

      // Deep eave cast shadow across top of sunlit wall
      const eaveSh = c.createLinearGradient(0, 0, 0, 15);
      eaveSh.addColorStop(0, 'rgba(12,9,6,0.72)');
      eaveSh.addColorStop(0.6, 'rgba(14,10,7,0.34)');
      eaveSh.addColorStop(1, 'rgba(14,10,7,0)');
      c.fillStyle = eaveSh;
      c.fillRect(0, 0, lenU, 15);

      // Exposed rafter tails peeking under the eave
      for (let rx = 7; rx < lenU - 4; rx += 13) {
        c.fillStyle = '#241a12';
        c.fillRect(rx, 0.5, 3.2, 4.2);
      }
      doorstep(c, house);
      c.restore();
    }

    // ------------------------------------------------------------------
    // B. FRONT-RIGHT GABLE WALL (Shaded SE-facing wall, along -v)
    // ------------------------------------------------------------------
    {
      const orig = iso(U, V, wallH);
      c.save();
      c.transform(1, -0.5, 0, 1, orig[0], orig[1]);

      const upperH = wallH - plinthH;
      const shadeLit = 0.66;

      // Rectangular lower wall + triangular gable peak extending above y=0
      const peakX = lenV * 0.5;
      const peakY = -(ridgeH - wallH);

      // Clip to complete gable + wall house silhouette
      c.save();
      c.beginPath();
      c.moveTo(0, wallH);
      c.lineTo(0, 0);
      c.lineTo(peakX, peakY);
      c.lineTo(lenV, 0);
      c.lineTo(lenV, wallH);
      c.closePath();
      c.clip();

      // Upper gable stonework / aged plaster (variant 0,1: stone gable like reference; 2,3: half-timber)
      if (variant < 2) {
        c.save();
        c.translate(0, peakY);
        paintStoneRect(c, r, lenV, wallH - peakY, {
          rows: 11,
          lit: shadeLit,
          base: [112, 104, 94],
          mossBottom: 0.72,
        });
        c.restore();
      } else {
        c.save();
        c.translate(0, peakY);
        paintPlasterRect(c, r, lenV, upperH - peakY, shadeLit * 1.04, plasterCol);
        c.restore();
        c.save();
        c.translate(0, upperH);
        paintStoneRect(c, r, lenV, plinthH, {
          rows: 3,
          lit: shadeLit,
          base: stoneCol,
          mossBottom: 0.75,
        });
        c.restore();
        c.save();
        c.translate(0, upperH - 2.2);
        paintStoneRect(c, r, lenV, 4.2, { rows: 1, lit: shadeLit * 1.1, base: [128, 118, 106], mossBottom: 0.1 });
        c.restore();
      }

      // Shaded timber framing beams across gable & wall
      paintTimberRect(c, r, 0, 0, 5.2, wallH, shadeLit * 0.98, false, timberCol);
      paintTimberRect(c, r, lenV - 5.2, 0, 5.2, wallH, shadeLit * 0.88, false, timberCol);
      paintTimberRect(c, r, 0, upperH - 4.5, lenV, 4.2, shadeLit, true, timberCol);
      paintTimberRect(c, r, 0, -2, lenV, 4.6, shadeLit * 0.95, true, timberCol);
      if (variant >= 2) {
        paintTimberRect(c, r, peakX - 2.2, peakY, 4.4, upperH - peakY, shadeLit, false, timberCol);
        paintTimberRect(c, r, 14, peakY * 0.5, lenV - 28, 3.8, shadeLit, true, timberCol);
      }

      // Round stone oculus window in upper gable (inspired by classic medieval stone gable!)
      if (hasOculus) {
        const ox = peakX;
        const oy = peakY * 0.42;
        const orad = 9.2;
        ellipse(c, ox, oy, orad + 3.2, orad + 3.2, shadeCol(stoneCol, shadeLit * 1.12), '#1c1713', 1);
        // Stone ring segments
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * TAU;
          c.strokeStyle = 'rgba(20,16,12,0.45)';
          c.lineWidth = 0.8;
          c.beginPath();
          c.moveTo(ox + Math.cos(ang) * orad, oy + Math.sin(ang) * orad);
          c.lineTo(ox + Math.cos(ang) * (orad + 3.2), oy + Math.sin(ang) * (orad + 3.2));
          c.stroke();
        }
        ellipse(c, ox, oy, orad, orad, '#151517');
        // Deep inner stone reveal highlight on lower-right inside ring
        c.strokeStyle = 'rgba(135,124,110,0.35)';
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(ox, oy, orad - 0.8, 0.2, 1.8);
        c.stroke();
        // Cross iron bars inside oculus
        c.strokeStyle = '#292624';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(ox - orad, oy);
        c.lineTo(ox + orad, oy);
        c.moveTo(ox, oy - orad);
        c.lineTo(ox, oy + orad);
        c.stroke();
      } else {
        // Timber loft shutter hatch
        const hx = peakX - 8;
        const hy = peakY * 0.52 - 7;
        paintTimberRect(c, r, hx, hy, 16, 17, shadeLit * 0.9, false, [62, 47, 34]);
        c.fillStyle = 'rgba(12,9,6,0.65)';
        c.fillRect(hx + 7.5, hy + 1, 1.1, 15);
      }

      // Lower recessed shaded window
      const swx = peakX - 9;
      const swy = 14;
      paintTimberRect(c, r, swx - 2, swy - 2, 22, 22, shadeLit * 0.9, true, timberCol);
      windowLight(c, swx, swy, 18, 18, house.light);
      c.strokeStyle = '#332c24';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(swx + 9, swy);
      c.lineTo(swx + 9, swy + 18);
      c.moveTo(swx, swy + 9);
      c.lineTo(swx + 18, swy + 9);
      c.stroke();

      // Stacked firewood rack tucked against lower right wall
      const fx = lenV - 24;
      const fy = wallH - 14;
      paintTimberRect(c, r, fx - 1, fy - 2, 20, 2.4, shadeLit * 0.95, true, timberCol);
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          const lx = fx + 2.2 + col * 4.4 + (row % 2) * 1.4;
          const ly = fy + 2 + row * 3.8;
          ellipse(c, lx, ly, 2.2, 2.0, shadeCol([118, 94, 68], shadeLit * (0.85 + r() * 0.25)), '#1e1610', 0.7);
        }
      }

      // Deep rake shadow under overhanging gable roof verge
      c.strokeStyle = 'rgba(10,8,6,0.65)';
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(-2, 1);
      c.lineTo(peakX, peakY + 2);
      c.lineTo(lenV + 2, 1);
      c.stroke();

      // Cool shaded ambient tint over right-facing wall
      c.fillStyle = 'rgba(16,20,26,0.14)';
      c.fillRect(0, peakY, lenV, wallH - peakY);
      signboard(c, house.sign, 9, 10, 24);
      c.restore();

      // Thick stone gable coping / timber bargeboard capping the rake edge
      const rakePts = [
        [-ovV * 0.95, 5.5],
        [peakX, peakY - 4.5],
        [lenV + ovV * 0.95, 5.5],
        [lenV + ovV * 0.95, 10.5],
        [peakX, peakY + 2.5],
        [-ovV * 0.95, 10.5],
      ];
      poly(c, rakePts, shadeCol(stoneCol, 0.78), '#1c1713', 1.1);
      // Sunlit top edge along left rake coping
      c.strokeStyle = rgb(stoneCol[0] * 1.15, stoneCol[1] * 1.12, stoneCol[2] * 1.05, 0.55);
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(-ovV * 0.95, 5.5);
      c.lineTo(peakX, peakY - 4.5);
      c.stroke();

      c.restore();
    }

    // ------------------------------------------------------------------
    // C. WEATHERED STONE CHIMNEY (rises from back-right slope behind ridge)
    // ------------------------------------------------------------------
    {
      // Chimney height tuned so peak hits ~205px total house height
      const chU = chimneyU;
      const chV = chimneyV;
      const cu = 11;
      const cv = 10;
      const chBase = ridgeH - 18;
      const chTop = ridgeH + 15;
      const chH = chTop - chBase;

      // Chimney front-left wall (sunlit)
      const fl = iso(chU - cu, chV + cv, chTop);
      c.save();
      c.transform(1, 0.5, 0, 1, fl[0], fl[1]);
      paintStoneRect(c, r, cu * 2, chH, { rows: 5, lit: 1.02, base: [120, 110, 98], mossBottom: 0.15 });
      // Soot darkening near top
      const sg = c.createLinearGradient(0, 0, 0, 12);
      sg.addColorStop(0, 'rgba(16,13,10,0.45)');
      sg.addColorStop(1, 'rgba(16,13,10,0)');
      c.fillStyle = sg;
      c.fillRect(0, 0, cu * 2, 12);
      c.restore();

      // Chimney front-right wall (shaded)
      const fr = iso(chU + cu, chV + cv, chTop);
      c.save();
      c.transform(1, -0.5, 0, 1, fr[0], fr[1]);
      paintStoneRect(c, r, cv * 2, chH, { rows: 5, lit: 0.62, base: [115, 106, 95], mossBottom: 0.15 });
      c.restore();

      // Corbeled stone cap + dark flue opening
      const capU = cu + 2.2;
      const capV = cv + 2.2;
      const pT = iso(chU - capU, chV - capV, chTop + 3.5);
      const pL = iso(chU - capU, chV + capV, chTop + 3.5);
      const pB = iso(chU + capU, chV + capV, chTop + 3.5);
      const pR = iso(chU + capU, chV - capV, chTop + 3.5);
      // Cap rim thickness
      poly(c, [pL, pB, [pB[0], pB[1] + 4], [pL[0], pL[1] + 4]], shadeCol(stoneCol, 0.96), '#1f1a15', 0.8);
      poly(c, [pB, pR, [pR[0], pR[1] + 4], [pB[0], pB[1] + 4]], shadeCol(stoneCol, 0.62), '#1a1511', 0.8);
      // Top surface
      poly(c, [pT, pR, pB, pL], shadeCol(stoneCol, 1.08), '#26201a', 0.8);
      // Recessed dark soot flue
      const fT = iso(chU - cu * 0.55, chV - cv * 0.55, chTop + 3.5);
      const fL = iso(chU - cu * 0.55, chV + cv * 0.55, chTop + 3.5);
      const fB = iso(chU + cu * 0.55, chV + cv * 0.55, chTop + 3.5);
      const fR = iso(chU + cu * 0.55, chV - cv * 0.55, chTop + 3.5);
      poly(c, [fT, fR, fB, fL], '#151210');
    }

    // ------------------------------------------------------------------
    // D. MAIN PITCHED SHINGLE ROOF SLOPE (Front-left sunlit plane)
    // ------------------------------------------------------------------
    {
      const rLen = (U + ovU) * 2;
      const slopeLen = 72;
      const pRidge0 = iso(-U - ovU, 0, ridgeH);
      const pEave0 = iso(-U - ovU, V + ovV, eaveH);
      const sdx = (pEave0[0] - pRidge0[0]) / slopeLen;
      const sdy = (pEave0[1] - pRidge0[1]) / slopeLen;

      c.save();
      c.transform(1, 0.5, sdx, sdy, pRidge0[0], pRidge0[1]);
      paintShingleRect(c, r, rLen, slopeLen, {
        rows: 13,
        lit: 1.06,
        base: roofCol,
        moss: 0.52,
        sootCenter: chimneyU + U + ovU,
      });
      if (!photo) roofSurface(c, house.roof, rLen, slopeLen);

      // Heavy ridge cap tiles along y = 0
      const capCount = 12;
      const capW = rLen / capCount;
      for (let i = 0; i < capCount; i++) {
        const cx = i * capW;
        const v = 0.92 + r() * 0.2;
        c.fillStyle = shadeCol(roofCol, v * 1.12);
        c.fillRect(cx, -3.2, capW - 0.8, 5.2);
        c.fillStyle = 'rgba(235,224,205,0.28)';
        c.fillRect(cx + 0.5, -3.0, capW - 1.5, 1.3);
        c.fillStyle = 'rgba(14,11,8,0.58)';
        c.fillRect(cx, 1.8, capW, 1.4);
      }

      // Thick dark eave trim lip along bottom edge of shingles
      c.fillStyle = '#2d231a';
      c.fillRect(0, slopeLen - 1.5, rLen, 3.2);
      c.strokeStyle = 'rgba(14,10,7,0.75)';
      c.lineWidth = 1.2;
      c.strokeRect(0, -3.2, rLen, slopeLen + 4.5);
      c.restore();

      // Thick sunlit wooden eave fascia board thickness (visible underside rim along front-left eave)
      const e0 = iso(-U - ovU, V + ovV, eaveH);
      const e1 = iso(U + ovU, V + ovV, eaveH);
      poly(
        c,
        [e0, e1, [e1[0], e1[1] + 4.2], [e0[0], e0[1] + 4.2]],
        shadeCol(timberCol, 0.72),
        '#19120d',
        0.9
      );
    }

    // ------------------------------------------------------------------
    // E. ROOF DORMER (adds rich stepped medieval roof silhouette!)
    // ------------------------------------------------------------------
    if (hasDormer) {
      const dU = variant === 1 ? -14 : 6;
      const dHalfU = 13;
      const dV0 = 10;
      const dV1 = 36;
      const dBaseZ = 78;
      const dEaveZ = 93;
      const dPeakZ = 106;

      // Dormer cast shadow onto main roof slope
      const ds0 = iso(dU + dHalfU, dV0, dEaveZ - 2);
      const ds1 = iso(dU + dHalfU + 12, dV1 + 3, dBaseZ - 6);
      const ds2 = iso(dU + dHalfU, dV1, dBaseZ);
      poly(c, [ds0, ds1, ds2], 'rgba(14,10,8,0.42)');

      // Dormer front-left gable face (with tiny recessed attic window)
      const dfL = iso(dU - dHalfU, dV1, dEaveZ);
      const dfR = iso(dU + dHalfU, dV1, dEaveZ);
      const dfPeak = iso(dU, dV1, dPeakZ);
      const dfBL = iso(dU - dHalfU, dV1, dBaseZ);
      const dfBR = iso(dU + dHalfU, dV1, dBaseZ);
      poly(c, [dfBL, dfL, dfPeak, dfR, dfBR], shadeCol(plasterCol, 0.96), '#241b13', 1);

      // Tiny leaded dormer window
      c.save();
      c.transform(1, 0.5, 0, 1, ...iso(dU, dV1, dEaveZ));
      c.fillStyle = '#271d16';
      c.fillRect(-6, -2, 12, 15);
      c.globalAlpha = 0.68;
      windowLight(c, -4.5, 0, 9, 11, house.light);
      c.fillStyle = '#281d13';
      c.fillRect(-1, 0, 2, 11);
      c.fillRect(-5, 5, 10, 1);
      c.restore();

      // Dormer shaded right cheek wall
      const dc0 = iso(dU + dHalfU, dV0, dEaveZ);
      const dc1 = iso(dU + dHalfU, dV1, dEaveZ);
      const dc2 = iso(dU + dHalfU, dV1, dBaseZ);
      poly(c, [dc0, dc1, dc2], shadeCol(plasterCol, 0.62), '#1c1510', 0.9);

      // Dormer pitched roof (left sunlit slope + right shaded slope)
      const drBack = iso(dU, dV0 - 4, dPeakZ);
      const drFront = iso(dU, dV1 + 3, dPeakZ);
      const drLeftBack = iso(dU - dHalfU - 3, dV0, dEaveZ - 2);
      const drLeftFront = iso(dU - dHalfU - 3, dV1 + 3, dEaveZ - 2);
      const drRightBack = iso(dU + dHalfU + 3, dV0, dEaveZ - 2);
      const drRightFront = iso(dU + dHalfU + 3, dV1 + 3, dEaveZ - 2);

      // Left sunlit dormer roof slope (real shingled texture)
      {
        const dLen = 28;
        const dSlope = 19;
        const ux = (drFront[0] - drBack[0]) / dLen;
        const uy = (drFront[1] - drBack[1]) / dLen;
        const vx = (drLeftBack[0] - drBack[0]) / dSlope;
        const vy = (drLeftBack[1] - drBack[1]) / dSlope;
        c.save();
        c.transform(ux, uy, vx, vy, drBack[0], drBack[1]);
        paintShingleRect(c, r, dLen, dSlope, { rows: 4, lit: 1.08, base: roofCol, moss: 0.35 });
        c.restore();
        poly(c, [drBack, drFront, drLeftFront, drLeftBack], null, '#221a14', 0.95);
      }
      // Right shaded dormer roof slope (shingled texture in shade)
      {
        const dLen = 28;
        const dSlope = 19;
        const ux = (drFront[0] - drBack[0]) / dLen;
        const uy = (drFront[1] - drBack[1]) / dLen;
        const vx = (drRightBack[0] - drBack[0]) / dSlope;
        const vy = (drRightBack[1] - drBack[1]) / dSlope;
        c.save();
        c.transform(ux, uy, vx, vy, drBack[0], drBack[1]);
        paintShingleRect(c, r, dLen, dSlope, { rows: 4, lit: 0.68, base: roofCol, moss: 0.25 });
        c.restore();
        poly(c, [drBack, drRightBack, drRightFront, drFront], null, '#1c1510', 0.95);
      }
      // Dormer ridge cap & timber gable bargeboard
      c.strokeStyle = rgb(roofCol[0] * 1.24, roofCol[1] * 1.18, roofCol[2] * 1.1, 0.72);
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(drBack[0], drBack[1]);
      c.lineTo(drFront[0], drFront[1]);
      c.stroke();
      c.strokeStyle = '#382a1e';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(drLeftFront[0], drLeftFront[1]);
      c.lineTo(drFront[0], drFront[1]);
      c.lineTo(drRightFront[0], drRightFront[1]);
      c.stroke();
    }

    // Ground grass/moss tufts tucked against the front base corners
    const baseCorners = [iso(-U + 8, V + 2, 0), iso(2, V + 2, 0), iso(U - 4, V + 1, 0), iso(U + 2, 4, 0)];
    for (const bc of baseCorners) {
      for (let i = 0; i < 6; i++) {
        const tx = bc[0] + (r() - 0.5) * 14;
        const ty = bc[1] + (r() - 0.5) * 5;
        ellipse(c, tx, ty, 1.2 + r() * 2.2, 0.8 + r() * 1.2, r() < 0.5 ? '#35431e' : '#263115');
      }
    }
  }

  if (ATLAS.walls) photo = ROOFS[variant];
  try { return bakeSprite(w, h, ax, ay, seedInt, drawShadow, drawBody, 8); } finally { photo = null; }
}

// ============================================================================
// 2. STALL — Canvas-awning medieval market stall (~142w x ~100h)
// ============================================================================
function buildStall(variant) {
  const seedInt = hashString(`stall:${variant}`);
  const r = createRng(seedInt);

  const U = 37;
  const V = 20;
  const counterH = 21;
  const frontPostH = 52;
  const backPostH = 59;

  // Muted low-saturation weathered medieval canvas palettes (subdued contrast, aged linen)
  const clothPalettes = [
    [[114, 84, 68], [136, 125, 108]],   // weathered russet & raw hemp
    [[140, 67, 45], [183, 151, 101]],   // madder and wheat
    [[51, 95, 87], [163, 152, 123]],    // sea green and linen
    [[84, 88, 92], [128, 121, 110]],    // muted slate & coarse wool
  ];
  const [stripeA, stripeB] = clothPalettes[variant];
  const timberCol = [82, 62, 44];

  const w = 225;
  const h = 148;
  const ax = 94;
  const ay = 104;

  function drawShadow(c) {
    const sdx = 34;
    const sdy = 15;
    const pBL = iso(-U, V, 0);
    const pB = iso(U, V, 0);
    const pBR = iso(U, -V, 0);
    const pT = iso(-U, -V, 0);

    paintSoftShadowPoly(
      c,
      [
        pBL,
        pB,
        [pB[0] + sdx * 0.85, pB[1] + sdy * 0.85],
        [pBR[0] + sdx * 1.1, pBR[1] + sdy * 1.1],
        [pT[0] + sdx, pT[1] + sdy],
        pT,
      ],
      4,
      0.095
    );
    paintSoftShadowPoly(c, [pBL, pB, pBR, pT], 3, 0.16);
  }

  function drawBody(c) {
    // Back timber posts (drawn behind counter & goods)
    for (const [pu, pv] of [[-U + 2, -V + 2], [U - 2, -V + 2]]) {
      const b = iso(pu, pv, 0);
      const t = iso(pu, pv, backPostH);
      paintTimberRect(c, r, b[0] - 2.6, t[1], 5.2, backPostH, 0.78, false, timberCol);
    }

    // Shaded dark interior under-counter cavity
    const inBackL = iso(-U + 3, -V + 3, counterH);
    const inBackR = iso(U - 3, -V + 3, counterH);
    const inBotR = iso(U - 3, -V + 3, 0);
    const inBotL = iso(-U + 3, -V + 3, 0);
    poly(c, [inBackL, inBackR, inBotR, inBotL], 'rgba(20,15,11,0.85)');

    // Counter wooden body — Front-left wall (sunlit planks)
    {
      const orig = iso(-U, V, counterH);
      c.save();
      c.transform(1, 0.5, 0, 1, orig[0], orig[1]);
      const len = U * 2;
      const planks = 4;
      const ph = counterH / planks;
      for (let i = 0; i < planks; i++) {
        paintTimberRect(c, r, 0, i * ph, len, ph - 0.6, 0.96 + (r() - 0.5) * 0.12, true, [96, 75, 54]);
      }
      // Corner framing & diagonal brace
      paintTimberRect(c, r, 0, 0, 4.5, counterH, 1.06, false, timberCol);
      paintTimberRect(c, r, len - 4.5, 0, 4.5, counterH, 0.94, false, timberCol);
      paintTimberRect(c, r, len * 0.5 - 2, 0, 4, counterH, 0.98, false, timberCol);
      // Under-countertop overhang shadow
      c.fillStyle = 'rgba(14,10,7,0.48)';
      c.fillRect(0, 0, len, 4.5);
      c.restore();
    }

    // Counter wooden body — Front-right wall (shaded planks)
    {
      const orig = iso(U, V, counterH);
      c.save();
      c.transform(1, -0.5, 0, 1, orig[0], orig[1]);
      const len = V * 2;
      const planks = 4;
      const ph = counterH / planks;
      for (let i = 0; i < planks; i++) {
        paintTimberRect(c, r, 0, i * ph, len, ph - 0.6, 0.64 + (r() - 0.5) * 0.08, true, [92, 72, 52]);
      }
      paintTimberRect(c, r, 0, 0, 4.5, counterH, 0.68, false, timberCol);
      paintTimberRect(c, r, len - 4.5, 0, 4.5, counterH, 0.58, false, timberCol);
      c.fillStyle = 'rgba(10,8,6,0.52)';
      c.fillRect(0, 0, len, 4.5);
      c.restore();
    }

    // Counter top planked tabletop (slightly overhanging)
    {
      const pad = 2.5;
      const orig = iso(-U - pad, -V - pad, counterH);
      c.save();
      c.transform(1, 0.5, -1, 0.5, orig[0], orig[1]);
      const lenU = (U + pad) * 2;
      const lenV = (V + pad) * 2;
      const boards = 5;
      const bw = lenV / boards;
      for (let i = 0; i < boards; i++) {
        paintTimberRect(c, r, 0, i * bw, lenU, bw - 0.6, 1.05 + (r() - 0.5) * 0.1, true, [106, 84, 60]);
      }
      // Canopy shadow cast across back half of tabletop
      const cs = c.createLinearGradient(0, 0, 0, lenV);
      cs.addColorStop(0, 'rgba(14,10,7,0.44)');
      cs.addColorStop(0.55, 'rgba(14,10,7,0.18)');
      cs.addColorStop(1, 'rgba(14,10,7,0)');
      c.fillStyle = cs;
      c.fillRect(0, 0, lenU, lenV);
      c.restore();
    }

    // ------------------------------------------------------------------
    // Displayed Medieval Goods on the Counter
    // ------------------------------------------------------------------
    // 1) Wooden produce tray with muted russet apples / dried goods (left)
    {
      const p = iso(-18, 4, counterH + 1);
      // Shallow crate box
      poly(
        c,
        [
          [p[0] - 12, p[1] - 2],
          [p[0] + 2, p[1] + 5],
          [p[0] + 13, p[1] - 1],
          [p[0] - 1, p[1] - 8],
        ],
        '#4b3827',
        '#1f160f',
        0.9
      );
      const itemCols = variant % 2 === 0
        ? [[124, 62, 48], [136, 76, 52], [108, 52, 42]]
        : [[126, 108, 66], [112, 92, 54], [94, 82, 48]];
      for (let i = 0; i < 11; i++) {
        const ix = p[0] + (r() - 0.5) * 14;
        const iy = p[1] - 2.5 + (r() - 0.5) * 6.5;
        const ic = itemCols[i % itemCols.length];
        ellipse(c, ix, iy, 2.4, 2.0, shadeCol(ic, 0.85 + r() * 0.3), 'rgba(20,14,10,0.55)', 0.6);
        ellipse(c, ix - 0.7, iy - 0.6, 0.8, 0.6, 'rgba(230,210,185,0.28)');
      }
    }

    // 2) Rolled linen/wool cloth bolts (center)
    {
      const bolts = [
        { u: -1, v: -3, col: [116, 104, 86] },
        { u: 5, v: -5, col: [98, 72, 62] },
        { u: 2, v: 2, col: [78, 88, 74] },
      ];
      for (const b of bolts) {
        const p = iso(b.u, b.v, counterH + 3.5);
        ellipse(c, p[0], p[1] + 2.5, 8.5, 3.6, 'rgba(12,9,6,0.34)');
        poly(
          c,
          [
            [p[0] - 7, p[1] - 2],
            [p[0] + 5, p[1] + 4],
            [p[0] + 8, p[1] - 1],
            [p[0] - 4, p[1] - 7],
          ],
          shadeCol(b.col, 1.05),
          '#1d1712',
          0.8
        );
        ellipse(c, p[0] + 6.5, p[1] + 1.5, 2.2, 3.0, shadeCol(b.col, 0.74), '#1c1611', 0.7);
      }
    }

    // 3) Stoneware jugs & dusty apothecary glass flasks (right)
    {
      const jars = [
        { u: 18, v: 2, h: 11, rad: 3.6, col: [118, 98, 78] },
        { u: 24, v: -2, h: 9, rad: 3.0, col: [74, 96, 92] },
        { u: 15, v: 9, h: 8, rad: 2.8, col: [122, 84, 58] },
      ];
      for (const j of jars) {
        const p = iso(j.u, j.v, counterH + 1);
        ellipse(c, p[0] + 1.5, p[1] + 1, j.rad * 1.1, j.rad * 0.55, 'rgba(12,9,6,0.38)');
        const jg = c.createLinearGradient(p[0] - j.rad, p[1], p[0] + j.rad, p[1]);
        jg.addColorStop(0, shadeCol(j.col, 1.25));
        jg.addColorStop(0.55, shadeCol(j.col, 0.92));
        jg.addColorStop(1, shadeCol(j.col, 0.55));
        ellipse(c, p[0], p[1] - j.h * 0.42, j.rad, j.h * 0.48, jg, '#1b1510', 0.8);
        c.fillStyle = shadeCol(j.col, 0.9);
        c.fillRect(p[0] - 1.5, p[1] - j.h, 3, 3.2);
        ellipse(c, p[0], p[1] - j.h, 1.8, 0.9, '#231b14');
        // Subtle sunlit glass/glaze glint
        c.fillStyle = 'rgba(235,228,212,0.36)';
        c.fillRect(p[0] - j.rad * 0.55, p[1] - j.h * 0.62, 1.1, j.h * 0.34);
      }
    }

    // Front timber posts (in front of counter corners)
    for (const [pu, pv] of [[-U + 2, V - 2], [U - 2, V - 2]]) {
      const b = iso(pu, pv, 0);
      const t = iso(pu, pv, frontPostH);
      paintTimberRect(c, r, b[0] - 2.6, t[1], 5.2, frontPostH, pu < 0 ? 1.06 : 0.86, false, timberCol);
    }

    // Front crossbar & hanging dried herb bundle / wrought-iron lantern
    {
      const pL = iso(-U + 2, V - 2, frontPostH - 4);
      const pR = iso(U - 2, V - 2, frontPostH - 4);
      c.strokeStyle = '#3b2c1e';
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(pL[0], pL[1]);
      c.lineTo(pR[0], pR[1]);
      c.stroke();

      // Dried herb bundle hanging toward right
      const hp = [pR[0] - 18, pR[1] - 9];
      c.strokeStyle = '#6c5a42';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(hp[0], hp[1]);
      c.lineTo(hp[0], hp[1] + 5);
      c.stroke();
      for (let i = -2; i <= 2; i++) {
        ellipse(c, hp[0] + i * 1.4, hp[1] + 9.5 + Math.abs(i) * 0.5, 1.5, 4.2, i % 2 ? '#424d27' : '#595434');
      }
    }

    // Plump burlap grain sack leaning against front-left base
    {
      const sp = iso(-U + 7, V + 4, 0);
      ellipse(c, sp[0] + 2, sp[1] + 2, 10, 4.5, 'rgba(12,9,6,0.4)');
      const sg = c.createLinearGradient(sp[0] - 8, sp[1] - 12, sp[0] + 8, sp[1] - 4);
      sg.addColorStop(0, '#96876d');
      sg.addColorStop(0.55, '#7a6c56');
      sg.addColorStop(1, '#4c4234');
      ellipse(c, sp[0], sp[1] - 8.5, 8.2, 9.8, sg, '#262018', 0.9);
      // Tied sack neck & ruffle
      poly(
        c,
        [
          [sp[0] - 3, sp[1] - 17],
          [sp[0] + 3, sp[1] - 17],
          [sp[0] + 4.5, sp[1] - 21],
          [sp[0] - 4.5, sp[1] - 21],
        ],
        '#85765e',
        '#2b241b',
        0.8
      );
      c.strokeStyle = '#473828';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(sp[0] - 3.5, sp[1] - 17);
      c.lineTo(sp[0] + 3.5, sp[1] - 17);
      c.stroke();
    }

    // ------------------------------------------------------------------
    // Sloped Weathered Canvas Awning with Catenary Sag & Scalloped Valance
    // ------------------------------------------------------------------
    {
      const ovU = 7;
      const ovV = 5;
      const aBackL = iso(-U - ovU, -V - ovV, backPostH + 3);
      const aBackR = iso(U + ovU, -V - ovV, backPostH + 3);
      const aFrontL = iso(-U - ovU, V + ovV, frontPostH - 1);
      const aFrontR = iso(U + ovU, V + ovV, frontPostH - 1);

      // Dark underside cloth edge peeking under front-right
      const valDrop = 6.2;
      poly(
        c,
        [
          aFrontR,
          aBackR,
          [aBackR[0], aBackR[1] + valDrop - 1],
          [aFrontR[0], aFrontR[1] + valDrop],
        ],
        shadeCol(stripeA, 0.56),
        '#1d1712',
        0.9
      );

      // Striped draped canopy top (6 cloth panels with subtle sag)
      const stripes = 7;
      for (let i = 0; i < stripes; i++) {
        const t0 = i / stripes;
        const t1 = (i + 1) / stripes;
        const col = i % 2 === 0 ? stripeA : stripeB;
        const b0 = [aBackL[0] + (aBackR[0] - aBackL[0]) * t0, aBackL[1] + (aBackR[1] - aBackL[1]) * t0];
        const b1 = [aBackL[0] + (aBackR[0] - aBackL[0]) * t1, aBackL[1] + (aBackR[1] - aBackL[1]) * t1];
        const f0 = [aFrontL[0] + (aFrontR[0] - aFrontL[0]) * t0, aFrontL[1] + (aFrontR[1] - aFrontL[1]) * t0];
        const f1 = [aFrontL[0] + (aFrontR[0] - aFrontL[0]) * t1, aFrontL[1] + (aFrontR[1] - aFrontL[1]) * t1];

        // Subtle sag between rafters
        const sag0 = Math.sin(t0 * Math.PI * 2) * 1.4;
        const sag1 = Math.sin(t1 * Math.PI * 2) * 1.4;
        const shade = 1.08 - t0 * 0.16;

        const g = c.createLinearGradient(b0[0], b0[1], f1[0], f1[1]);
        g.addColorStop(0, shadeCol(col, shade * 1.1));
        g.addColorStop(0.55, shadeCol(col, shade * 0.96));
        g.addColorStop(1, shadeCol(col, shade * 0.86));

        c.beginPath();
        c.moveTo(b0[0], b0[1]);
        c.lineTo(b1[0], b1[1]);
        c.quadraticCurveTo((b1[0] + f1[0]) * 0.5, (b1[1] + f1[1]) * 0.5 + 2.4 + sag1, f1[0], f1[1]);
        c.lineTo(f0[0], f0[1]);
        c.quadraticCurveTo((b0[0] + f0[0]) * 0.5, (b0[1] + f0[1]) * 0.5 + 2.4 + sag0, b0[0], b0[1]);
        c.closePath();
        c.fillStyle = g;
        c.fill();

        // Stitched seam shadow between cloth panels
        c.strokeStyle = 'rgba(20,15,11,0.34)';
        c.lineWidth = 0.8;
        c.stroke();

        // Hanging scalloped front valance flap
        const fxMid = (f0[0] + f1[0]) * 0.5;
        const fyMid = (f0[1] + f1[1]) * 0.5;
        c.beginPath();
        c.moveTo(f0[0], f0[1]);
        c.lineTo(f1[0], f1[1]);
        c.lineTo(f1[0], f1[1] + valDrop - 2);
        c.quadraticCurveTo(fxMid, fyMid + valDrop + 3.2, f0[0], f0[1] + valDrop - 2);
        c.closePath();
        c.fillStyle = shadeCol(col, shade * 0.78);
        c.fill();
        c.strokeStyle = 'rgba(18,14,10,0.52)';
        c.lineWidth = 0.85;
        c.stroke();
      }

      // Woven fabric cross-hatch grain & weathering stains on awning
      c.save();
      c.beginPath();
      c.moveTo(aBackL[0], aBackL[1]);
      c.lineTo(aBackR[0], aBackR[1]);
      c.lineTo(aFrontR[0], aFrontR[1]);
      c.lineTo(aFrontL[0], aFrontL[1]);
      c.closePath();
      c.clip();
      for (let i = 0; i < 40; i++) {
        const px = aFrontL[0] + r() * (aBackR[0] - aFrontL[0]);
        const py = aBackL[1] + r() * (aFrontR[1] - aBackL[1]);
        ellipse(c, px, py, 2 + r() * 5, 1.2 + r() * 3, r() < 0.6 ? 'rgba(32,25,18,0.1)' : 'rgba(225,214,194,0.08)');
      }
      c.restore();

      // Sunlit ridge highlight along upper-left awning edge
      c.strokeStyle = 'rgba(232,222,202,0.34)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(aBackL[0], aBackL[1]);
      c.lineTo(aFrontL[0], aFrontL[1]);
      c.stroke();

      // Dark outline around awning top
      poly(c, [aBackL, aBackR, aFrontR, aFrontL], null, 'rgba(20,15,11,0.68)', 1.1);
      marketTrim(c, variant, aFrontL, aFrontR, aBackL);
    }
  }

  return bakeSprite(w, h, ax, ay, seedInt, drawShadow, drawBody, 8.5);
}

// ============================================================================
// 3. TREE — Lush pre-rendered broadleaf oak/elm (~145w x ~178h)
// ============================================================================
function buildTree(variant) {
  const seedInt = hashString(`tree:${variant}`);
  const r = createRng(seedInt);

  // Subtle low-saturation olive / deep forest-moss leaf palettes matching reference tree
  const leafPalettes = [
    // Deep rich medieval olive (closest to reference right-side tree)
    [[18, 25, 10], [32, 43, 18], [49, 63, 27], [68, 84, 37], [89, 104, 48], [108, 120, 60]],
    // Slightly darker forest green-olive
    [[16, 23, 11], [28, 40, 20], [43, 59, 28], [61, 79, 38], [80, 98, 49], [98, 114, 60]],
    // Aged late-summer warm olive-ochre
    [[20, 23, 10], [36, 41, 18], [55, 61, 26], [76, 83, 36], [97, 101, 47], [116, 118, 58]],
    // Deep woodland moss-olive
    [[16, 24, 9], [30, 42, 17], [46, 62, 25], [64, 81, 34], [84, 101, 44], [102, 116, 56]],
  ];
  const pal = leafPalettes[variant];
  const barkCol = [70, 59, 48];

  const lean = (variant === 0 ? -5 : variant === 1 ? 6 : variant === 2 ? -3 : 4);
  const forkY = -58 - variant * 3;

  const w = 248;
  const h = 212;
  const ax = 96;
  const ay = 178;

  // Define 3D-ish foliage bough clusters: { x, y, rx, ry, z (depth 0=back..1=front), sun }
  const backMasses = [
    { x: -34 + lean, y: -116, rx: 32, ry: 24, sun: 0.25 },
    { x: 26 + lean, y: -120, rx: 34, ry: 25, sun: 0.18 },
    { x: 0 + lean, y: -136, rx: 36, ry: 26, sun: 0.28 },
    { x: 38 + lean, y: -92, rx: 28, ry: 22, sun: 0.12 },
    { x: -42 + lean, y: -90, rx: 27, ry: 21, sun: 0.22 },
  ];

  const frontMasses = [
    // Lower-right shadowed boughs
    { x: 40 + lean, y: -84, rx: 28, ry: 20, sun: 0.18 },
    { x: 18 + lean, y: -76, rx: 25, ry: 18, sun: 0.26 },
    { x: 46 + lean, y: -106, rx: 25, ry: 19, sun: 0.30 },
    // Mid canopy boughs
    { x: -16 + lean, y: -86, rx: 26, ry: 19, sun: 0.45 },
    { x: 22 + lean, y: -114, rx: 30, ry: 22, sun: 0.48 },
    { x: -46 + lean, y: -98, rx: 26, ry: 21, sun: 0.62 },
    // Upper sunlit boughs (top-left light!)
    { x: -32 + lean, y: -124, rx: 30, ry: 22, sun: 0.78 },
    { x: -6 + lean, y: -112, rx: 28, ry: 21, sun: 0.70 },
    { x: 10 + lean, y: -140, rx: 29, ry: 22, sun: 0.74 },
    { x: -20 + lean, y: -146, rx: 27, ry: 20, sun: 0.90 },
    { x: -4 + lean, y: -153, rx: 21, ry: 15, sun: 0.95 },
  ];

  // Perturb cluster centers slightly per variant
  for (const m of [...backMasses, ...frontMasses]) {
    m.x += (r() - 0.5) * 8;
    m.y += (r() - 0.5) * 6;
  }

  // Paint one natural pre-rendered foliage cluster as dozens of jagged tiny leaf clumps (NO cartoon circles!)
  function paintFoliageMass(c, m, isBack) {
    const count = isBack ? 48 : 74;
    const baseDark = isBack ? 0.62 : 1.0;

    // Soft dark interior core to knit leaves together without looking flat
    for (let k = 0; k < 5; k++) {
      const kx = m.x + (r() - 0.5) * m.rx * 0.7;
      const ky = m.y + (r() - 0.5) * m.ry * 0.7;
      ellipse(c, kx, ky, m.rx * 0.42, m.ry * 0.4, shadeCol(pal[0], baseDark, 0.72));
    }

    // Scatter individual leaf-cluster dabs ordered roughly bottom-right (shadow) -> top-left (sunlit)
    const leaves = [];
    for (let i = 0; i < count; i++) {
      const ang = r() * TAU;
      const rad = Math.pow(r(), 0.58);
      const lx = m.x + Math.cos(ang) * m.rx * rad + (r() - 0.5) * 4;
      const ly = m.y + Math.sin(ang) * m.ry * rad + (r() - 0.5) * 3;
      // Local directional light factor within this bough (top-left = bright, bottom-right = dark)
      const localSun = (-Math.cos(ang) * 0.55 - Math.sin(ang) * 0.45) * rad;
      const lightVal = clamp(m.sun * 0.72 + 0.22 + localSun * 0.42 + (r() - 0.5) * 0.18, 0, 1);
      leaves.push({ x: lx, y: ly, l: lightVal, sz: 1.8 + r() * 2.9, rot: r() * TAU });
    }
    leaves.sort((a, b) => a.l - b.l);

    for (const lf of leaves) {
      const pIdx = isBack
        ? Math.min(2, Math.floor(lf.l * 3))
        : Math.min(pal.length - 1, Math.floor(lf.l * pal.length));
      const col = shadeCol(pal[pIdx], baseDark * (0.9 + r() * 0.2));

      // Draw tiny crisp irregular 3-leaf spray / jagged pixel cluster
      c.save();
      c.translate(lf.x, lf.y);
      c.rotate(lf.rot);
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(-lf.sz, 0);
      c.lineTo(-lf.sz * 0.2, -lf.sz * 0.75);
      c.lineTo(lf.sz * 0.9, -lf.sz * 0.2);
      c.lineTo(lf.sz * 0.4, lf.sz * 0.65);
      c.lineTo(-lf.sz * 0.5, lf.sz * 0.45);
      c.closePath();
      c.fill();

      // Tiny bright sunlit fleck on upper-left outer tips
      if (!isBack && lf.l > 0.76 && r() < 0.62) {
        c.fillStyle = shadeCol(pal[5], 1.04, 0.85);
        c.fillRect(-lf.sz * 0.45, -lf.sz * 0.45, 1.5, 1.3);
      }
      c.restore();
    }
  }

  function drawShadow(c) {
    // Broad irregular dappled canopy shadow extending seamlessly from trunk base down-right
    paintSoftShadowEllipse(c, 42, 10, 62, 24, 0.27, 0.08);
    paintSoftShadowEllipse(c, 22, 6, 44, 19, 0.24, -0.04);
    paintSoftShadowEllipse(c, 66, 16, 36, 15, 0.16, 0.1);
    // Dark trunk & root contact AO
    paintSoftShadowEllipse(c, 3, 2, 25, 10.5, 0.48, 0);
  }

  function drawBody(c) {
    // 1. Back canopy dark foliage (behind upper trunk & branches)
    for (const m of backMasses) {
      paintFoliageMass(c, m, true);
    }

    // 2. Flared roots & gnarled trunk
    const roots = [
      { ex: -21, ey: 5, w0: 8.5, w1: 2.2 },
      { ex: -11, ey: 9, w0: 8.0, w1: 2.4 },
      { ex: 4, ey: 10, w0: 7.5, w1: 2.2 },
      { ex: 18, ey: 6, w0: 7.5, w1: 2.0 },
      { ex: 22, ey: -2, w0: 6.0, w1: 1.8 },
    ];
    for (const rt of roots) {
      const mx = rt.ex * 0.48;
      const my = -6 + rt.ey * 0.55;
      paintBarkSegment(c, r, 0, -14, rt.w0, mx, my, (rt.w0 + rt.w1) * 0.5, barkCol, rt.ex < 0 ? 1.06 : 0.78);
      paintBarkSegment(c, r, mx, my, (rt.w0 + rt.w1) * 0.5, rt.ex, rt.ey, rt.w1, barkCol, rt.ex < 0 ? 1.0 : 0.72);
    }

    // Curved gnarled main trunk in 3 segments (slightly twisted like reference ancient oak)
    const t1x = lean * 0.25 + (variant % 2 === 0 ? 4.5 : -4.0);
    const t1y = forkY * 0.36;
    const t2x = lean * 0.72 + (variant % 2 === 0 ? -3.0 : 3.5);
    const t2y = forkY * 0.72;
    const t3x = lean;
    const t3y = forkY;

    paintBarkSegment(c, r, 0, 2, 24, t1x, t1y, 18.5, barkCol, 1.0);
    paintBarkSegment(c, r, t1x, t1y + 2, 19, t2x, t2y, 16, barkCol, 1.0);
    paintBarkSegment(c, r, t2x, t2y + 2, 16.5, t3x, t3y, 14, barkCol, 0.96);

    // Primary & secondary gnarled limbs reaching into the crown
    const branches = [
      { x1: -23 + lean, y1: forkY - 21, x2: -45 + lean, y2: forkY - 39, w0: 9.0, lit: 1.04 },
      { x1: -8 + lean, y1: forkY - 30, x2: -18 + lean, y2: forkY - 62, w0: 7.8, lit: 1.0 },
      { x1: 15 + lean, y1: forkY - 25, x2: 35 + lean, y2: forkY - 45, w0: 8.4, lit: 0.82 },
      { x1: 6 + lean, y1: forkY - 34, x2: 18 + lean, y2: forkY - 64, w0: 6.8, lit: 0.86 },
      { x1: 25 + lean, y1: forkY - 12, x2: 42 + lean, y2: forkY - 22, w0: 5.8, lit: 0.74 },
    ];
    for (const br of branches) {
      paintBarkSegment(c, r, t3x, t3y + 3, br.w0, br.x1, br.y1, br.w0 * 0.62, barkCol, br.lit);
      paintBarkSegment(c, r, br.x1, br.y1, br.w0 * 0.62, br.x2, br.y2, 2.2, barkCol, br.lit * 0.9);
    }

    // Small moss tufts & root dirt clinging to tree base
    for (let i = 0; i < 16; i++) {
      const mx = (r() - 0.5) * 32;
      const my = -2 + r() * 10;
      ellipse(c, mx, my, 1.4 + r() * 2.4, 0.8 + r() * 1.4, r() < 0.5 ? '#35441c' : '#242f13');
    }

    // 3. Mid & foreground foliage boughs (with subtle foreground branch peek-throughs)
    for (let idx = 0; idx < frontMasses.length; idx++) {
      paintFoliageMass(c, frontMasses[idx], false);
      // After lower-mid foliage masses, draw a couple short gnarled dark branch segments peeking through
      if (idx === 3) {
        paintBarkSegment(c, r, t3x - 3, t3y - 6, 6.2, -20 + lean, forkY - 22, 3.6, barkCol, 0.92);
        paintBarkSegment(c, r, t3x + 4, t3y - 8, 5.4, 18 + lean, forkY - 24, 3.0, barkCol, 0.72);
      }
    }

    // 4. Crisp outer stray leaf twigs for botanical silhouette
    for (let i = 0; i < 34; i++) {
      const m = frontMasses[Math.floor(r() * frontMasses.length)];
      const ang = r() * TAU;
      const px = m.x + Math.cos(ang) * (m.rx + 1 + r() * 5);
      const py = m.y + Math.sin(ang) * (m.ry + 1 + r() * 4);
      const isLit = px < lean + 6 && py < -105;
      const col = isLit ? pal[4] : pal[1];
      ellipse(c, px, py, 1.4 + r() * 1.6, 1.1 + r() * 1.3, shadeCol(col, 0.9 + r() * 0.22));
    }
  }

  return bakeSprite(w, h, ax, ay, seedInt, drawShadow, drawBody, 7.5);
}

// ============================================================================
// 4. PINE — Dark medieval conifer / spruce (~105w x ~160h)
// ============================================================================
function buildPine(variant) {
  const seedInt = hashString(`pine:${variant}`);
  const r = createRng(seedInt);

  const palettes = [
    [[14, 22, 11], [23, 36, 18], [34, 52, 26], [48, 70, 36], [64, 88, 48]],
    [[13, 21, 14], [21, 34, 22], [31, 49, 32], [44, 66, 44], [58, 84, 56]],
    [[16, 22, 11], [27, 37, 18], [39, 53, 26], [54, 71, 36], [70, 88, 46]],
    [[12, 19, 11], [20, 31, 17], [30, 46, 24], [43, 63, 34], [57, 80, 44]],
  ];
  const pal = palettes[variant];
  const barkCol = [68, 50, 39];
  const lean = (variant - 1.5) * 1.8;

  const w = 188;
  const h = 190;
  const ax = 72;
  const ay = 160;

  function drawShadow(c) {
    // Tapered ragged conical cast shadow down-right
    paintSoftShadowPoly(
      c,
      [
        [-14, 5],
        [8, 12],
        [82, 26],
        [96, 17],
        [44, -2],
        [-8, -5],
      ],
      4,
      0.088
    );
    paintSoftShadowEllipse(c, 2, 2, 20, 8.5, 0.48, 0);
  }

  // Paint one jagged drooping conifer bough spray with directional needle strokes
  function paintNeedleSpray(c, x, y, lenX, lenY, spread, lightFactor, darkBack = false) {
    const steps = Math.max(8, Math.floor(Math.hypot(lenX, lenY) * 0.9));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const droop = t * t * 6.5;
      const bx = x + lenX * t;
      const by = y + lenY * t + droop;
      const rad = spread * (1.05 - t * 0.58);
      const needles = 4 + Math.floor(rad * 0.75);

      for (let n = 0; n < needles; n++) {
        const ox = (r() - 0.5) * rad * 1.4;
        const oy = (r() - 0.5) * rad * 1.1;
        const nx = bx + ox;
        const ny = by + oy;

        const lv = clamp(lightFactor - t * 0.08 - (oy / Math.max(1, rad)) * 0.25 + (r() - 0.5) * 0.22, 0, 1);
        const idx = darkBack
          ? Math.min(1, Math.floor(lv * 2))
          : Math.min(pal.length - 1, Math.floor(lv * pal.length));

        const ang = Math.atan2(lenY + 12, lenX) + (r() - 0.5) * 1.35;
        const nLen = 2.6 + r() * 3.8;
        c.strokeStyle = shadeCol(pal[idx], darkBack ? 0.72 : 0.92 + r() * 0.18);
        c.lineWidth = 1.1 + r() * 1.1;
        c.beginPath();
        c.moveTo(nx, ny);
        c.lineTo(nx + Math.cos(ang) * nLen, ny + Math.sin(ang) * nLen);
        c.stroke();
      }
    }
  }

  function drawBody(c) {
    // 1. Straight rough conifer trunk & root flare
    const roots = [
      [-13, 4, 5.5],
      [-5, 7, 5.5],
      [6, 7, 5.0],
      [14, 3, 4.8],
    ];
    for (const [rx, ry, rw] of roots) {
      paintBarkSegment(c, r, 0, -9, rw, rx, ry, 1.8, barkCol, rx < 0 ? 1.05 : 0.72);
    }
    paintBarkSegment(c, r, 0, 2, 13.5, lean * 0.4, -55, 9.5, barkCol, 1.0);
    paintBarkSegment(c, r, lean * 0.4, -52, 9.5, lean, -138, 3.2, barkCol, 0.92);

    // 1–2 dry snapped lower twigs for natural realism
    c.strokeStyle = '#33251b';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-4, -22);
    c.lineTo(-14, -18);
    c.moveTo(4, -26);
    c.lineTo(13, -21);
    c.stroke();

    // 2. Tiered drooping pine boughs (bottom-to-top with organic asymmetry & gaps)
    const tiers = 8;
    const baseY = -34;
    const topY = -148;

    for (let t = 0; t < tiers; t++) {
      const f = t / (tiers - 1); // 0 = bottom widest, 1 = spire top
      const ty = baseY + (topY - baseY) * f + (r() - 0.5) * 4.5;
      const cx = lean * f;
      const baseSpan = 37 * Math.pow(1 - f, 0.84) + 5;
      const leftSpan = baseSpan * (0.84 + r() * 0.30);
      const rightSpan = baseSpan * (0.84 + r() * 0.30);
      const spread = 7.6 * (1 - f * 0.44);

      // Dark back-shadow layer for this tier
      paintNeedleSpray(c, cx, ty - 2, -leftSpan * 0.94, 7 + (r() - 0.5) * 3, spread * 1.1, 0.25, true);
      paintNeedleSpray(c, cx, ty - 2, rightSpan * 0.94, 7 + (r() - 0.5) * 3, spread * 1.1, 0.12, true);
      paintNeedleSpray(c, cx, ty + 2, (r() - 0.5) * 5, 10, spread * 1.0, 0.15, true);

      // Shaded right-side boughs
      paintNeedleSpray(c, cx + 2, ty + (r() - 0.5) * 3, rightSpan, 8 + (1 - f) * 5, spread, 0.24 + f * 0.12, false);
      paintNeedleSpray(c, cx + 1, ty + 2, rightSpan * 0.62, 11 + (1 - f) * 4, spread * 0.95, 0.30 + f * 0.12, false);

      // Center front-hanging drooping bough
      if (t !== 1 || variant % 2 === 0) {
        paintNeedleSpray(c, cx - 2, ty + 1, -leftSpan * 0.24, 13 + (1 - f) * 5, spread * 0.95, 0.52 + f * 0.15, false);
      }
      paintNeedleSpray(c, cx + 2, ty + 1, rightSpan * 0.24, 12 + (1 - f) * 4, spread * 0.9, 0.36 + f * 0.14, false);

      // Sunlit left-side boughs (catching top-left light!)
      paintNeedleSpray(c, cx - 2, ty + (r() - 0.5) * 3, -leftSpan, 7 + (1 - f) * 5, spread, 0.72 + f * 0.2, false);
      paintNeedleSpray(c, cx - 1, ty - 2, -leftSpan * 0.62, 5 + (1 - f) * 3, spread * 0.85, 0.84 + f * 0.16, false);
    }

    // Pointed irregular conifer leader tip at spire top
    const spireX = lean;
    paintNeedleSpray(c, spireX, topY + 2, -2, -9, 3.6, 0.86, false);
    paintNeedleSpray(c, spireX, topY + 1, 2, -7, 3.2, 0.45, false);

    // Fallen dark pine needle litter at base
    for (let i = 0; i < 18; i++) {
      const lx = (r() - 0.5) * 34;
      const ly = -2 + r() * 10;
      c.fillStyle = r() < 0.5 ? 'rgba(34,27,18,0.55)' : 'rgba(26,35,18,0.5)';
      c.fillRect(lx, ly, 1.5 + r() * 2, 0.9);
    }
  }

  return bakeSprite(w, h, ax, ay, seedInt, drawShadow, drawBody, 7);
}

// ============================================================================
// 5. WELL — Medieval stone well with windlass & shingle roof (~88w x ~75h)
// ============================================================================
function buildWell(variant) {
  const seedInt = hashString(`well:${variant}`);
  const r = createRng(seedInt);

  const stoneCol = [122, 113, 102];
  const timberCol = [78, 59, 43];
  const roofPalettes = [
    [114, 96, 80],
    [102, 92, 82],
    [108, 88, 72],
    [96, 92, 84],
  ];
  const roofCol = roofPalettes[variant];
  const rx = 31;
  const ry = 13.5;
  const wallH = 20;

  const w = 156;
  const h = 104;
  const ax = 62;
  const ay = 72;

  function drawShadow(c) {
    // Cast shadow down-right for stone well + roof canopy
    paintSoftShadowEllipse(c, 22, 8, 42, 17, 0.30, 0.1);
    paintSoftShadowEllipse(c, 32, 11, 28, 12, 0.18, 0.08);
    // Tight base contact shadow
    paintSoftShadowEllipse(c, 0, 2, rx + 5, ry + 3, 0.48, 0);
  }

  function drawBody(c) {
    // Subtle cobble apron stones & moss around base
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * TAU + (r() - 0.5) * 0.2;
      const sx = Math.cos(ang) * (rx + 3 + r() * 4);
      const sy = Math.sin(ang) * (ry + 2 + r() * 2.5) + 1;
      ellipse(
        c,
        sx,
        sy,
        3.2 + r() * 2.5,
        1.7 + r() * 1.2,
        shadeCol(stoneCol, sx < 0 ? 0.92 : 0.65),
        'rgba(18,14,10,0.45)',
        0.7
      );
    }

    // ------------------------------------------------------------------
    // Cylindrical dressed-stone well wall (3 staggered courses around front)
    // ------------------------------------------------------------------
    const courses = 3;
    const ch = wallH / courses;
    const segs = 10;

    // Dark mortar cylinder core
    c.fillStyle = '#201b16';
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
    c.lineTo(-rx, -wallH);
    c.ellipse(0, -wallH, rx, ry, 0, Math.PI, 0, true);
    c.closePath();
    c.fill();

    for (let row = 0; row < courses; row++) {
      const yBot = -row * ch;
      const yTop = -(row + 1) * ch;
      const offset = (row % 2) * (Math.PI / segs) * 0.85;
      for (let i = 0; i < segs; i++) {
        const a0 = clamp(Math.PI - (i / segs) * Math.PI - offset + 0.02, 0.02, Math.PI - 0.02);
        const a1 = clamp(Math.PI - ((i + 1) / segs) * Math.PI - offset - 0.02, 0.02, Math.PI - 0.02);
        if (a0 - a1 < 0.05) continue;

        const midA = (a0 + a1) * 0.5;
        // Cylindrical top-left lighting: brightest around left-front (a ≈ 2.4 rad), dark on right (a ≈ 0.3 rad)
        const cylLit = 0.54 + Math.max(0, Math.cos(midA - 2.35)) * 0.64;
        const v = cylLit * (0.88 + r() * 0.24);

        const x0 = Math.cos(a0) * rx;
        const y0 = Math.sin(a0) * ry;
        const x1 = Math.cos(a1) * rx;
        const y1 = Math.sin(a1) * ry;

        const pts = [
          [x0, yTop + y0 + 0.4],
          [x1, yTop + y1 + 0.4],
          [x1, yBot + y1 - 0.4],
          [x0, yBot + y0 - 0.4],
        ];
        poly(c, pts, shadeCol(stoneCol, v), 'rgba(20,16,12,0.58)', 0.8);

        // Top sunlit stone bevel
        c.strokeStyle = rgb(stoneCol[0] * v + 35, stoneCol[1] * v + 30, stoneCol[2] * v + 22, 0.28);
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(pts[0][0], pts[0][1] + 0.5);
        c.lineTo(pts[1][0], pts[1][1] + 0.5);
        c.stroke();
      }
    }

    // Damp moss & dirt staining around bottom of well wall
    for (let i = 0; i < 18; i++) {
      const a = 0.15 + r() * (Math.PI - 0.3);
      const mx = Math.cos(a) * (rx - 1);
      const my = Math.sin(a) * ry - r() * 7;
      ellipse(c, mx, my, 1.3 + r() * 2.2, 0.9 + r() * 1.4, r() < 0.55 ? 'rgba(54,68,30,0.48)' : 'rgba(28,38,16,0.52)');
    }

    // ------------------------------------------------------------------
    // Beveled stone coping rim & dark water interior
    // ------------------------------------------------------------------
    const rimRx = rx + 2.5;
    const rimRy = ry + 1.4;
    // Rim thickness lip
    c.fillStyle = '#4e463e';
    c.beginPath();
    c.ellipse(0, -wallH + 3.2, rimRx, rimRy, 0, 0, Math.PI);
    c.lineTo(-rimRx, -wallH);
    c.ellipse(0, -wallH, rimRx, rimRy, 0, Math.PI, 0, true);
    c.closePath();
    c.fill();

    // Top flat stone ring
    const rg = c.createLinearGradient(-rimRx, -wallH - rimRy, rimRx, -wallH + rimRy);
    rg.addColorStop(0, shadeCol(stoneCol, 1.18));
    rg.addColorStop(0.55, shadeCol(stoneCol, 0.95));
    rg.addColorStop(1, shadeCol(stoneCol, 0.68));
    ellipse(c, 0, -wallH, rimRx, rimRy, rg, '#221c16', 1);

    // Radial stone coping joints
    const inRx = rx - 6.5;
    const inRy = ry - 3.6;
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * TAU + 0.18;
      c.strokeStyle = 'rgba(22,18,14,0.45)';
      c.lineWidth = 0.85;
      c.beginPath();
      c.moveTo(Math.cos(ang) * inRx, -wallH + Math.sin(ang) * inRy);
      c.lineTo(Math.cos(ang) * rimRx, -wallH + Math.sin(ang) * rimRy);
      c.stroke();
    }

    // Recessed dark shaft & cool water glint inside well
    ellipse(c, 0, -wallH + 0.5, inRx, inRy, '#101417', '#1e1914', 1);
    c.save();
    c.beginPath();
    c.ellipse(0, -wallH + 0.5, inRx, inRy, 0, 0, TAU);
    c.clip();
    // Faint sunlit inner stone edge on back-right wall inside well
    ellipse(c, 3, -wallH + 3.5, inRx, inRy, '#2a2722');
    ellipse(c, 0, -wallH + 5.5, inRx * 0.92, inRy * 0.85, '#0e161a');
    // Subtle crescent water reflection
    c.strokeStyle = 'rgba(135,160,168,0.22)';
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(1, -wallH + 5.5, inRx * 0.45, inRy * 0.35, 0, 0.4, 2.5);
    c.stroke();
    c.restore();

    // ------------------------------------------------------------------
    // Timber Posts, Windlass Axle, Rope, Crank & Wooden Bucket
    // ------------------------------------------------------------------
    const postTop = -44;
    const postX = 25;
    // Left sunlit post & right shaded post
    paintTimberRect(c, r, -postX - 2.6, postTop, 5.2, 26, 1.06, false, timberCol);
    paintTimberRect(c, r, postX - 2.6, postTop, 5.2, 26, 0.72, false, timberCol);

    // Small wooden bucket hanging from rope (or resting on coping rim)
    const bucketOnRim = variant % 2 === 0;
    const bx = bucketOnRim ? -15 : 1;
    const by = bucketOnRim ? -wallH + 1 : -wallH - 3;

    // Horizontal windlass roller & coiled hemp rope
    const axY = -34;
    paintTimberRect(c, r, -postX + 2, axY - 2.2, postX * 2 - 4, 4.4, 0.95, true, [92, 72, 52]);
    // Coiled rope wraps around center of axle
    for (let rxp = -9; rxp <= 9; rxp += 2.3) {
      c.strokeStyle = rxp < 2 ? '#8f7d60' : '#63543f';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(rxp, axY - 2.8);
      c.lineTo(rxp + 0.6, axY + 2.8);
      c.stroke();
    }
    // Hanging rope down to bucket
    c.strokeStyle = '#7e6e54';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(1, axY + 2);
    c.lineTo(1, bucketOnRim ? -wallH + 3 : by - 9);
    c.stroke();

    // Wrought-iron crank handle sticking out on right post
    c.strokeStyle = '#2d2f32';
    c.lineWidth = 2.0;
    c.beginPath();
    c.moveTo(postX + 2.4, axY);
    c.lineTo(postX + 8.5, axY);
    c.lineTo(postX + 8.5, axY + 6.5);
    c.lineTo(postX + 13.5, axY + 6.5);
    c.stroke();
    c.strokeStyle = 'rgba(150,154,158,0.38)';
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(postX + 2.6, axY - 0.6);
    c.lineTo(postX + 8.4, axY - 0.6);
    c.stroke();

    // Wooden stave bucket with iron hoops
    {
      const bw = 5.4;
      const bh = 8.2;
      poly(
        c,
        [
          [bx - bw, by - bh],
          [bx + bw, by - bh],
          [bx + bw * 0.8, by],
          [bx - bw * 0.8, by],
        ],
        '#695038',
        '#1f1710',
        0.8
      );
      c.strokeStyle = '#2c2e30';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(bx - bw * 0.92, by - bh * 0.72);
      c.lineTo(bx + bw * 0.92, by - bh * 0.72);
      c.moveTo(bx - bw * 0.84, by - bh * 0.25);
      c.lineTo(bx + bw * 0.84, by - bh * 0.25);
      c.stroke();
      ellipse(c, bx, by - bh, bw, 2.2, '#2a2219', '#1b140e', 0.7);
      // Bucket wire bail handle
      c.strokeStyle = '#383a3c';
      c.lineWidth = 0.9;
      c.beginPath();
      c.arc(bx, by - bh, bw * 0.85, Math.PI, 0);
      c.stroke();
    }

    // ------------------------------------------------------------------
    // Steep Pitched Wooden-Shingle Canopy Roof
    // ------------------------------------------------------------------
    const rRidgeL = [-37, -54];
    const rRidgeR = [35, -52];
    const rFrontL = [-44, -37];
    const rFrontR = [28, -35];
    const rBackR = [41, -43];

    wellTrim(c, variant);
    // Dark interior gable shadow under roof
    poly(c, [[-postX, postTop], [0, -52], [postX, postTop], [postX, postTop + 5], [-postX, postTop + 5]], '#1a140f');

    // Right shaded gable triangle edge
    poly(c, [rRidgeR, rBackR, rFrontR], shadeCol(timberCol, 0.58), '#19130e', 0.9);

    // Front-facing pitched shingle roof slope (transformed cleanly onto slope plane)
    {
      const rLen = 80;
      const sLen = 20;
      const ux = (rRidgeR[0] - rRidgeL[0]) / rLen;
      const uy = (rRidgeR[1] - rRidgeL[1]) / rLen;
      const vx = (rFrontL[0] - rRidgeL[0]) / sLen;
      const vy = (rFrontL[1] - rRidgeL[1]) / sLen;
      c.save();
      c.transform(ux, uy, vx, vy, rRidgeL[0], rRidgeL[1]);
      paintShingleRect(c, r, rLen, sLen, {
        rows: 5,
        lit: 1.04,
        base: roofCol,
        moss: 0.58,
      });
      roofSurface(c, variant % 2 ? 1 : 2, rLen, sLen);
      // Ridge cap beam
      paintTimberRect(c, r, -1, -2.5, rLen + 2, 3.6, 1.08, true, [96, 80, 66]);
      c.restore();

      // Roof front eave trim edge
      poly(
        c,
        [rFrontL, rFrontR, [rFrontR[0], rFrontR[1] + 2.8], [rFrontL[0], rFrontL[1] + 2.8]],
        '#2c2219',
        '#17110c',
        0.8
      );
    }
  }

  return bakeSprite(w, h, ax, ay, seedInt, drawShadow, drawBody, 8);
}

// ============================================================================
// 6. CRATE — Wooden crates & banded oak barrels cluster (~64w x ~48h)
// ============================================================================
function buildCrate(variant) {
  const seedInt = hashString(`crate:${variant}`);
  const r = createRng(seedInt);

  const w = 104;
  const h = 76;
  const ax = 44;
  const ay = 54;

  // Draw an isometric framed wooden crate centered at (cx, cy) ground point
  function paintIsoCrate(c, cx, cy, su, sv, sh, woodBase = [110, 86, 60], ironBound = false) {
    // Ground contact shadow
    paintSoftShadowPoly(
      c,
      [
        [cx - su - sv - 1, cy + 0.5 * (sv - su)],
        [cx + su - sv, cy + 0.5 * (su + sv) + 2],
        [cx + su + sv + 4, cy + 0.5 * (su - sv) + 2],
        [cx - su + sv + 3, cy - 0.5 * (su + sv)],
      ],
      2,
      0.22
    );

    const pTop = [cx + (-su + sv), cy + 0.5 * (-su - sv) - sh];
    const pLeft = [cx + (-su - sv), cy + 0.5 * (-su + sv) - sh];
    const pFront = [cx + (su - sv), cy + 0.5 * (su + sv) - sh];

    const drawFace = (wLen, lit) => {
      // Recessed plank panel
      const planks = 4;
      const ph = sh / planks;
      for (let i = 0; i < planks; i++) {
        paintTimberRect(c, r, 0, i * ph, wLen, ph - 0.4, lit * (0.9 + (r() - 0.5) * 0.14), true, woodBase);
      }
      // Diagonal bracing batten
      c.save();
      c.strokeStyle = shadeCol(woodBase, lit * 0.94);
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(3, sh - 3);
      c.lineTo(wLen - 3, 3);
      c.stroke();
      c.strokeStyle = 'rgba(18,13,8,0.52)';
      c.lineWidth = 0.7;
      c.stroke();
      c.restore();

      // Perimeter outer frame battens
      const bw = 3.4;
      paintTimberRect(c, r, 0, 0, wLen, bw, lit * 1.06, true, woodBase);
      paintTimberRect(c, r, 0, sh - bw, wLen, bw, lit * 0.9, true, woodBase);
      paintTimberRect(c, r, 0, 0, bw, sh, lit * 1.04, false, woodBase);
      paintTimberRect(c, r, wLen - bw, 0, bw, sh, lit * 0.88, false, woodBase);

      // Corner wrought-iron nails / brackets
      const nailCol = ironBound ? '#383a3d' : '#241c15';
      for (const [nx, ny] of [[1.6, 1.6], [wLen - 1.8, 1.6], [1.6, sh - 1.8], [wLen - 1.8, sh - 1.8]]) {
        c.fillStyle = nailCol;
        c.fillRect(nx - 0.7, ny - 0.7, ironBound ? 2.4 : 1.3, ironBound ? 2.4 : 1.3);
      }
    };

    // Front-left sunlit face
    c.save();
    c.transform(1, 0.5, 0, 1, pLeft[0], pLeft[1]);
    drawFace(su * 2, 0.98);
    c.restore();

    // Front-right shaded face
    c.save();
    c.transform(1, -0.5, 0, 1, pFront[0], pFront[1]);
    drawFace(sv * 2, 0.62);
    c.restore();

    // Top sunlit lid
    c.save();
    c.transform(1, 0.5, -1, 0.5, pTop[0], pTop[1]);
    const lu = su * 2;
    const lv = sv * 2;
    const planks = 4;
    const pw = lv / planks;
    for (let i = 0; i < planks; i++) {
      paintTimberRect(c, r, 0, i * pw, lu, pw - 0.4, 1.12 + (r() - 0.5) * 0.1, true, woodBase);
    }
    paintTimberRect(c, r, 0, 0, lu, 3, 1.16, true, woodBase);
    paintTimberRect(c, r, 0, lv - 3, lu, 3, 1.06, true, woodBase);
    c.restore();
  }

  // Draw a bulging oak barrel with wrought-iron hoops centered at ground (cx, cy)
  function paintBarrel(c, cx, cy, rad = 9.5, bh = 23, woodBase = [102, 76, 52]) {
    paintSoftShadowEllipse(c, cx + 3, cy + 1.5, rad * 1.15, rad * 0.58, 0.34, 0.08);

    const topY = cy - bh;
    const ry = rad * 0.46;
    const midRad = rad * 1.16;

    // Barrel body path (bulging curved sides)
    c.save();
    c.beginPath();
    c.moveTo(cx - rad, topY);
    c.quadraticCurveTo(cx - midRad - 1, cy - bh * 0.5, cx - rad * 0.92, cy);
    c.ellipse(cx, cy, rad * 0.92, ry * 0.92, 0, Math.PI, 0, true);
    c.quadraticCurveTo(cx + midRad + 1, cy - bh * 0.5, cx + rad, topY);
    c.ellipse(cx, topY, rad, ry, 0, 0, Math.PI, true);
    c.closePath();

    const bg = c.createLinearGradient(cx - midRad, topY, cx + midRad, topY);
    bg.addColorStop(0, shadeCol(woodBase, 1.2));
    bg.addColorStop(0.28, shadeCol(woodBase, 1.08));
    bg.addColorStop(0.65, shadeCol(woodBase, 0.72));
    bg.addColorStop(1, shadeCol(woodBase, 0.44));
    c.fillStyle = bg;
    c.fill();
    c.clip();

    // Vertical curved stave joints
    for (let i = -3; i <= 3; i++) {
      const f = i / 3.8;
      const sx0 = cx + f * rad;
      const sxm = cx + f * midRad;
      c.strokeStyle = 'rgba(18,12,8,0.52)';
      c.lineWidth = 0.85;
      c.beginPath();
      c.moveTo(sx0, topY);
      c.quadraticCurveTo(sxm, cy - bh * 0.5, sx0 * 0.96 + cx * 0.04, cy + ry);
      c.stroke();
    }

    // Damp darkening near barrel base
    const dg = c.createLinearGradient(0, cy - bh * 0.4, 0, cy + ry);
    dg.addColorStop(0, 'rgba(14,10,7,0)');
    dg.addColorStop(1, 'rgba(14,10,7,0.42)');
    c.fillStyle = dg;
    c.fillRect(cx - midRad - 2, cy - bh * 0.4, midRad * 2 + 4, bh * 0.6);

    // Three wrought-iron hoops wrapping around the bulging curve
    for (const hf of [0.16, 0.52, 0.85]) {
      const hy = topY + bh * hf;
      const hRad = rad + (midRad - rad) * Math.sin(hf * Math.PI);
      const hg = c.createLinearGradient(cx - hRad, hy, cx + hRad, hy);
      hg.addColorStop(0, '#5d6064');
      hg.addColorStop(0.25, '#46494c');
      hg.addColorStop(0.7, '#26282a');
      hg.addColorStop(1, '#161718');
      c.strokeStyle = hg;
      c.lineWidth = 2.3;
      c.beginPath();
      c.ellipse(cx, hy, hRad, ry * 0.95, 0, 0.04, Math.PI - 0.04);
      c.stroke();
      // Crisp metallic highlight on sunlit left of hoop
      c.strokeStyle = 'rgba(185,188,192,0.28)';
      c.lineWidth = 0.65;
      c.beginPath();
      c.ellipse(cx, hy - 0.8, hRad - 0.2, ry * 0.9, 0, 2.0, 2.85);
      c.stroke();
    }
    c.restore();

    // Barrel body outline
    c.strokeStyle = 'rgba(16,12,8,0.68)';
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(cx - rad, topY);
    c.quadraticCurveTo(cx - midRad - 1, cy - bh * 0.5, cx - rad * 0.92, cy);
    c.ellipse(cx, cy, rad * 0.92, ry * 0.92, 0, Math.PI, 0, true);
    c.quadraticCurveTo(cx + midRad + 1, cy - bh * 0.5, cx + rad, topY);
    c.stroke();

    // Recessed circular top lid with bung plug
    ellipse(c, cx, topY, rad, ry, shadeCol(woodBase, 1.12), '#1e1610', 0.9);
    ellipse(c, cx, topY + 0.7, rad * 0.8, ry * 0.76, shadeCol(woodBase, 0.82), '#261d14', 0.7);
    c.strokeStyle = 'rgba(20,14,10,0.45)';
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(cx - rad * 0.6, topY - 0.5);
    c.lineTo(cx + rad * 0.6, topY - 0.5);
    c.moveTo(cx - rad * 0.55, topY + 1.8);
    c.lineTo(cx + rad * 0.55, topY + 1.8);
    c.stroke();
    ellipse(c, cx + 2.5, topY + 0.5, 1.5, 0.8, '#36281c');
  }

  function paintSack(c, cx, cy) {
    paintSoftShadowEllipse(c, cx + 2, cy + 1, 9, 4.2, 0.34);
    const sg = c.createLinearGradient(cx - 7, cy - 10, cx + 7, cy - 2);
    sg.addColorStop(0, '#93846a');
    sg.addColorStop(0.55, '#766852');
    sg.addColorStop(1, '#4a4032');
    ellipse(c, cx, cy - 6.5, 7.6, 7.2, sg, '#241e16', 0.85);
    poly(c, [[cx - 2.6, cy - 12.5], [cx + 2.6, cy - 12.5], [cx + 3.6, cy - 15.5], [cx - 3.6, cy - 15.5]], '#807159', '#251e16', 0.75);
  }

  function drawShadow(c) {
    paintSoftShadowEllipse(c, 12, 5, 34, 14, 0.32, 0.08);
    paintSoftShadowEllipse(c, -2, 2, 24, 11, 0.28, -0.05);
  }

  function drawBody(c) {
    if (variant === 0) {
      // Main isometric supply crate + oak barrel + small grain sack
      paintIsoCrate(c, -9, -1, 14, 14, 20, [110, 86, 60], false);
      paintBarrel(c, 14.5, 2, 10, 23, [98, 73, 50]);
      paintSack(c, -1, 10);
    } else if (variant === 1) {
      // Stacked crates + standing barrel
      paintIsoCrate(c, -9, 2, 14, 14, 18, [106, 82, 58], true);
      paintIsoCrate(c, -9, -16, 9, 9, 11.5, [116, 92, 66], false);
      paintBarrel(c, 15, 3, 9.8, 22, [96, 72, 49]);
    } else if (variant === 2) {
      // Two barrels + medium crate + keg
      paintBarrel(c, -13.5, -2, 9.8, 23.5, [100, 75, 52]);
      paintIsoCrate(c, 9.5, 0, 13, 13, 18.5, [108, 84, 58], false);
      paintBarrel(c, -5.5, 8, 8.2, 17.5, [92, 68, 46]);
    } else {
      // Heavy iron-bound crate + tall barrel + sack
      paintIsoCrate(c, -8, -2, 14.5, 13.5, 20, [98, 76, 54], true);
      paintBarrel(c, 15, 1, 10.2, 23.5, [102, 76, 52]);
      paintSack(c, 4.5, 10.5);
    }
  }

  return bakeSprite(w, h, ax, ay, seedInt, drawShadow, drawBody, 8);
}

// ============================================================================
// 7. RUIN — Weathered fractured stone column ruin (~74w x ~104h)
// ============================================================================
function buildRuin(variant) {
  const seedInt = hashString(`ruin:${variant}`);
  const r = createRng(seedInt);

  const stoneBase = [
    [126, 118, 108],
    [118, 112, 104],
    [128, 118, 104],
    [114, 110, 104],
  ][variant];

  const colRad = 12.5;
  const plinthH = 12;
  const colH = 61 + (variant % 2) * 4;
  const breakTilt = variant % 2 === 0 ? 10 : -9;

  const w = 152;
  const h = 138;
  const ax = 54;
  const ay = 108;

  function drawShadow(c) {
    // Elongated directional column shadow falling down-right
    paintSoftShadowPoly(
      c,
      [
        [-16, 4],
        [4, 14],
        [68, 29],
        [80, 19],
        [20, -4],
        [-14, -7],
      ],
      4,
      0.088
    );
    paintSoftShadowEllipse(c, 0, 3, 30, 13, 0.42, 0);
  }

  // Paint a weathered fallen stone drum or rubble block
  function paintRubble(c, cx, cy, rx, ry, hBlock) {
    paintSoftShadowEllipse(c, cx + 2.5, cy + 1.5, rx * 1.15, ry * 1.1, 0.36);
    const pts = [
      [cx - rx, cy],
      [cx - rx * 0.2, cy + ry],
      [cx + rx, cy + ry * 0.25],
      [cx + rx * 0.9, cy - hBlock + ry * 0.2],
      [cx + rx * 0.1, cy - hBlock - ry * 0.65],
      [cx - rx * 0.9, cy - hBlock],
    ];
    poly(c, pts, shadeCol(stoneBase, 0.82), '#211c17', 0.85);
    // Sunlit top fracture face
    poly(
      c,
      [
        [cx - rx * 0.9, cy - hBlock],
        [cx + rx * 0.1, cy - hBlock - ry * 0.65],
        [cx + rx * 0.9, cy - hBlock + ry * 0.2],
        [cx - rx * 0.1, cy - hBlock + ry * 0.55],
      ],
      shadeCol(stoneBase, 1.08),
      'rgba(22,18,14,0.45)',
      0.7
    );
    // Shaded right facet
    poly(
      c,
      [
        [cx - rx * 0.1, cy - hBlock + ry * 0.55],
        [cx + rx * 0.9, cy - hBlock + ry * 0.2],
        [cx + rx, cy + ry * 0.25],
        [cx - rx * 0.2, cy + ry],
      ],
      shadeCol(stoneBase, 0.58)
    );
  }

  // Paint creeping dark medieval ivy vine & leaf clusters
  function paintIvyCluster(c, pts) {
    c.strokeStyle = '#253116';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.stroke();

    const ivyCols = [[26, 36, 16], [42, 56, 24], [60, 76, 34], [78, 94, 44]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const count = 4 + Math.floor(r() * 4);
      for (let k = 0; k < count; k++) {
        const t = r();
        const lx = x0 + (x1 - x0) * t + (r() - 0.5) * 7;
        const ly = y0 + (y1 - y0) * t + (r() - 0.5) * 5;
        const litIdx = lx < 1 ? Math.min(3, 1 + Math.floor(r() * 3)) : Math.floor(r() * 2);
        ellipse(c, lx, ly, 1.4 + r() * 1.9, 1.1 + r() * 1.5, shadeCol(ivyCols[litIdx], 0.9 + r() * 0.22), 'rgba(14,18,9,0.45)', 0.5, r() * TAU);
      }
    }
  }

  function drawBody(c) {
    // 1. Stepped isometric weathered stone plinth
    const drawPlinthTier = (pu, pv, zBot, tierH, litScale = 1.0) => {
      const zTop = zBot + tierH;
      const pT = iso(-pu, -pv, zTop);
      const pL = iso(-pu, pv, zTop);
      const pF = iso(pu, pv, zTop);
      const pR = iso(pu, -pv, zTop);

      // Front-left face (sunlit)
      c.save();
      c.transform(1, 0.5, 0, 1, pL[0], pL[1]);
      paintStoneRect(c, r, pu * 2, tierH, { rows: 1, lit: 1.04 * litScale, base: stoneBase, mossBottom: zBot === 0 ? 0.7 : 0.2 });
      c.restore();

      // Front-right face (shaded)
      c.save();
      c.transform(1, -0.5, 0, 1, pF[0], pF[1]);
      paintStoneRect(c, r, pv * 2, tierH, { rows: 1, lit: 0.62 * litScale, base: stoneBase, mossBottom: zBot === 0 ? 0.75 : 0.25 });
      c.restore();

      // Top face
      const tg = c.createLinearGradient(pL[0], pT[1], pR[0], pF[1]);
      tg.addColorStop(0, shadeCol(stoneBase, 1.16 * litScale));
      tg.addColorStop(0.55, shadeCol(stoneBase, 0.96 * litScale));
      tg.addColorStop(1, shadeCol(stoneBase, 0.76 * litScale));
      poly(c, [pT, pR, pF, pL], tg, '#231e19', 0.9);

      // Cracks across top slab
      c.strokeStyle = 'rgba(22,18,14,0.48)';
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(pL[0] + 6, pL[1] - 1);
      c.lineTo(pL[0] + 14, pL[1] + 2);
      c.lineTo(pF[0] - 4, pF[1] - 6);
      c.stroke();
    };

    // Lower wide plinth slab + upper molded pedestal
    drawPlinthTier(18.5, 18.5, 0, 7, 0.96);
    drawPlinthTier(14.5, 14.5, 7, 5, 1.02);

    // Molded circular torus base collar under the column shaft
    const baseY = -plinthH - 1;
    ellipse(c, 0, baseY + 1, colRad + 2.8, (colRad + 2.8) * 0.46, shadeCol(stoneBase, 0.76), '#201b16', 0.9);
    ellipse(c, 0, baseY - 2, colRad + 2.2, (colRad + 2.2) * 0.44, shadeCol(stoneBase, 1.04), '#221d18', 0.85);

    // ------------------------------------------------------------------
    // 2. Fluted & Drummed Weathered Stone Column with Jagged Broken Top
    // ------------------------------------------------------------------
    const topBaseY = baseY - colH;
    const breakPts = [];
    const segs = 10;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs; // 0 = left edge (-colRad), 1 = right edge (+colRad)
      const x = -colRad + t * colRad * 2;
      const slopeY = topBaseY + (t - 0.5) * breakTilt;
      const jag = (i === 0 || i === segs) ? 0 : (r() - 0.5) * 6.5;
      breakPts.push([x, slopeY + jag]);
    }

    c.save();
    // Clip to shaft body with jagged fractured top edge & slight chipped side notches
    const notchL1 = baseY - colH * 0.42;
    const notchR1 = baseY - colH * 0.65;
    c.beginPath();
    c.moveTo(-colRad, baseY - 2);
    c.lineTo(-colRad, notchL1 + 4);
    c.lineTo(-colRad + 1.8, notchL1 + 1);
    c.lineTo(-colRad, notchL1 - 2.5);
    for (const bp of breakPts) c.lineTo(bp[0], bp[1]);
    c.lineTo(colRad, notchR1 - 3);
    c.lineTo(colRad - 2.0, notchR1);
    c.lineTo(colRad, notchR1 + 3.5);
    c.lineTo(colRad, baseY - 2);
    c.ellipse(0, baseY - 2, colRad, colRad * 0.42, 0, 0, Math.PI, false);
    c.closePath();

    // Base cylindrical stone gradient
    const cg = c.createLinearGradient(-colRad, 0, colRad, 0);
    cg.addColorStop(0, shadeCol(stoneBase, 1.18));
    cg.addColorStop(0.26, shadeCol(stoneBase, 1.08));
    cg.addColorStop(0.58, shadeCol(stoneBase, 0.78));
    cg.addColorStop(0.86, shadeCol(stoneBase, 0.52));
    cg.addColorStop(1, shadeCol(stoneBase, 0.4));
    c.fillStyle = cg;
    c.fill();
    c.clip();

    // Vertical carved classical flutes (concave grooves with bright left lip & shaded right trough)
    const flutes = 7;
    for (let i = 0; i < flutes; i++) {
      const a0 = Math.PI - (i / flutes) * Math.PI;
      const a1 = Math.PI - ((i + 1) / flutes) * Math.PI;
      const x0 = Math.cos(a0) * colRad;
      const x1 = Math.cos(a1) * colRad;
      const fw = x1 - x0;
      if (fw < 1.2) continue;

      const midA = (a0 + a1) * 0.5;
      const lit = 0.55 + Math.max(0, Math.cos(midA - 2.3)) * 0.6;
      const fg = c.createLinearGradient(x0, 0, x1, 0);
      fg.addColorStop(0, shadeCol(stoneBase, lit * 0.74, 0.55));
      fg.addColorStop(0.45, shadeCol(stoneBase, lit * 0.94, 0.35));
      fg.addColorStop(0.85, shadeCol(stoneBase, lit * 1.2, 0.45));
      fg.addColorStop(1, 'rgba(20,16,12,0.45)');
      c.fillStyle = fg;
      c.fillRect(x0, topBaseY - 16, fw, colH + 24);
    }

    // Horizontal stacked column drum seams
    for (const frac of [0.28, 0.56, 0.8]) {
      const sy = baseY - colH * frac;
      c.strokeStyle = 'rgba(20,16,12,0.68)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(0, sy, colRad + 0.5, colRad * 0.4, 0, 0.05, Math.PI - 0.05);
      c.stroke();
      c.strokeStyle = 'rgba(225,214,196,0.22)';
      c.lineWidth = 0.7;
      c.beginPath();
      c.ellipse(0, sy + 1.1, colRad, colRad * 0.38, 0, 1.4, Math.PI - 0.15);
      c.stroke();
    }

    // Deep vertical weathering cracks & chipped gouges
    for (let i = 0; i < 4; i++) {
      let cx = (r() - 0.5) * colRad * 1.4;
      let cy = topBaseY + 6 + r() * (colH * 0.55);
      c.strokeStyle = 'rgba(18,14,10,0.62)';
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (r() - 0.5) * 3.2;
        cy += 3.5 + r() * 4.5;
        c.lineTo(cx, cy);
      }
      c.stroke();
    }

    // Weathered stone pitting & damp base darkening
    const bgDamp = c.createLinearGradient(0, baseY - 24, 0, baseY + 4);
    bgDamp.addColorStop(0, 'rgba(18,16,12,0)');
    bgDamp.addColorStop(1, 'rgba(18,16,12,0.42)');
    c.fillStyle = bgDamp;
    c.fillRect(-colRad, baseY - 24, colRad * 2, 28);
    c.restore();

    // Jagged fractured top surface (revealing broken interior stone plane)
    {
      const topPoly = [];
      for (const bp of breakPts) topPoly.push(bp);
      for (let i = breakPts.length - 1; i >= 0; i--) {
        const t = i / segs;
        const backCurve = -Math.sin(t * Math.PI) * colRad * 0.45;
        topPoly.push([breakPts[i][0], breakPts[i][1] + backCurve - 2.2]);
      }
      poly(c, topPoly, shadeCol(stoneBase, 1.12), '#241e18', 0.9);
      // Interior jagged fracture facets
      for (let i = 1; i < breakPts.length - 1; i += 2) {
        const bp = breakPts[i];
        poly(
          c,
          [
            bp,
            breakPts[i + 1],
            [bp[0] + 1, bp[1] - 4.2],
          ],
          shadeCol(stoneBase, i < segs * 0.5 ? 1.24 : 0.82)
        );
      }
    }

    // Column outer contour
    c.strokeStyle = 'rgba(20,16,12,0.68)';
    c.lineWidth = 0.95;
    c.beginPath();
    c.moveTo(-colRad, baseY - 2);
    c.lineTo(breakPts[0][0], breakPts[0][1]);
    c.moveTo(colRad, baseY - 2);
    c.lineTo(breakPts[breakPts.length - 1][0], breakPts[breakPts.length - 1][1]);
    c.stroke();

    // 3. Creeping dark ivy & moss climbing up the weathered shaft
    if (variant % 2 === 0) {
      paintIvyCluster(c, [
        [10, 4],
        [13, -10],
        [9, -25],
        [2, -38],
        [8, -53],
        [4, -64],
      ]);
    } else {
      paintIvyCluster(c, [
        [-11, 5],
        [-12, -12],
        [-6, -28],
        [4, -42],
        [10, -56],
      ]);
    }

    // 4. Fallen broken stone rubble & fluted drum chunks around the plinth base
    if (variant === 0 || variant === 2) {
      paintRubble(c, -21, 5, 9.2, 4.6, 7.6);
      paintRubble(c, 19, 8, 7.4, 3.8, 5.6);
      paintRubble(c, -10, 11, 4.8, 2.5, 3.4);
    } else {
      paintRubble(c, 21, 5, 9.5, 4.8, 8.2);
      paintRubble(c, -20, 8, 6.8, 3.5, 5.2);
      paintRubble(c, 9, 11, 4.6, 2.4, 3.2);
    }

    // Ground moss tufts wedged into plinth & rubble cracks
    for (let i = 0; i < 14; i++) {
      const mx = (r() - 0.5) * 52;
      const my = 1 + r() * 12;
      ellipse(c, mx, my, 1.3 + r() * 2.2, 0.8 + r() * 1.2, r() < 0.5 ? '#34421d' : '#242f13');
    }
  }

  return bakeSprite(w, h, ax, ay, seedInt, drawShadow, drawBody, 8.5);
}

// ============================================================================
// Blender WebP Atlas Loader & World/Graveyard Prop Sprites
// ============================================================================
const ATLAS = {trees: null, nature: null, graveyard: null, lands: null, places: null, walls: null};
const ATLAS_KINDS = {
  trees: ['tree', 'pine', 'fir', 'birch', 'autumn', 'sapling', 'willow', 'deadtree'],
  nature: ['bush', 'fern', 'rock', 'pebbles', 'log', 'mushroom', 'ruin'],
  graveyard: ['tomb', 'open_grave', 'fence_x', 'fence_y', 'fence_post', 'mausoleum', 'grave_lantern'],
  lands: ['mangrove', 'swampstump', 'reeds', 'glowshroom', 'lilypad', 'snowpine', 'frozentree', 'snowbush', 'snowrock', 'icespike', 'campfire', 'waystone', 'tent', 'cliff', 'snowcliff'],
  walls: ['house'],
  places: ['arch', 'pillar', 'statue', 'menhir', 'shrine', 'bones', 'ribs', 'skull', 'cart', 'boat', 'wreck', 'wreckage', 'barrels', 'tower', 'hut', 'cabin', 'totem', 'shroomtree', 'bell', 'standard', 'rack', 'ballista', 'cage', 'bench', 'shelf', 'sled', 'icearch', 'crystal'],
};

function clearKinds(kinds) {
  for (const key of CACHE.keys()) {
    const k = key.split(':')[0];
    if (kinds.includes(k)) CACHE.delete(key);
  }
}

// Kinds whose sheet is still on its way. They stay unseen for that moment: painting a
// stand-in for each of them froze the page for seconds, only to be thrown away.
const awaited = new Set();

for (const [name, file] of [
  ['trees', './map-trees.webp'],
  ['nature', './map-nature.webp'],
  ['graveyard', './map-graveyard.webp'],
  ['lands', './map-landprops.webp'],
  ['places', './map-places.webp'],
  ['walls', './map-walls.webp'],
]) {
  if (typeof Image !== 'undefined') {
    const img = new Image();
    for (const kind of ATLAS_KINDS[name]) awaited.add(kind);
    img.src = new URL(file, import.meta.url).href;
    img.decode().then(() => {
      ATLAS[name] = img;
      clearKinds(ATLAS_KINDS[name]);
    }).catch(() => {}).finally(() => { for (const kind of ATLAS_KINDS[name]) awaited.delete(kind); });
  }
}

// Crop a baked sprite canvas to its tight non-empty alpha bounds so per-frame
// drawImage calls never composite huge transparent margins.
function trimCanvas(src, ax, ay) {
  const w = src.width, h = src.height;
  let data;
  try {
    data = src.getContext('2d').getImageData(0, 0, w, h).data;
  } catch {
    return {canvas: src, ax, ay, w, h};
  }
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[row + x * 4 + 3] > 3) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < x0) return {canvas: src, ax, ay, w, h};
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const trimmed = makeCanvas(cw, ch);
  trimmed.getContext('2d').drawImage(src, x0, y0, cw, ch, 0, 0, cw, ch);
  return {canvas: trimmed, ax: ax - x0, ay: ay - y0, w: cw, h: ch};
}

// Bake a pre-rendered atlas cell with soft directional ground shadow & optional lantern glow.
function bakeAtlasProp(img, sx, sy, sw, sh, ax, ay, opts = {}) {
  const {
    flip = false,
    scale = 1,
    shadowRx = 34,
    shadowRy = 14,
    shadowOx = 18,
    shadowOy = 6,
    shadowAlpha = 0.34,
    contactRx = 20,
    contactRy = 9,
    glow = null,
    padRight = 46,
  } = opts;
  const dw = Math.round(sw * scale);
  const dh = Math.round(sh * scale);
  const outW = dw + padRight;
  const outH = dh + 22;
  const outAx = Math.round(ax * scale);
  const outAy = Math.round(ay * scale);
  const out = makeCanvas(outW, outH);
  // Keep this one in main memory. Reading pixels back from the graphics card stops the game.
  const c = out.getContext('2d', {willReadFrequently: true});

  // Soft cast shadow down-right from top-left light
  c.save();
  c.translate(outAx, outAy);
  if (shadowRx > 0) paintSoftShadowEllipse(c, shadowOx, shadowOy, shadowRx, shadowRy, shadowAlpha, 0.08);
  if (contactRx > 0) paintSoftShadowEllipse(c, 0, 2, contactRx, contactRy, Math.min(0.48, shadowAlpha + 0.12), 0);
  c.restore();

  // Draw crisp Blender render
  c.save();
  if (flip) {
    c.translate(outAx * 2, 0);
    c.scale(-1, 1);
  }
  c.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
  c.restore();

  // Optional subtle warm lantern/candle glow pool baked onto sprite
  if (glow) {
    c.save();
    c.translate(outAx, outAy);
    for (const [gx, gy, gr, col, a] of glow) {
      const rg = c.createRadialGradient(gx, gy, 1, gx, gy, gr);
      rg.addColorStop(0, col);
      rg.addColorStop(0.45, `rgba(255,168,64,${(a * 0.45).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(255,140,40,0)');
      c.fillStyle = rg;
      c.beginPath();
      c.arc(gx, gy, gr, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  return trimCanvas(out, outAx, outAy);
}

function makeTreeBuilder(cells, opts = {}, fallback = buildTree) {
  return variant => {
    if (!ATLAS.trees) return fallback(variant);
    const [col, row] = cells[variant % cells.length];
    const scale = (opts.scales?.[variant % opts.scales.length]) ?? 0.94;
    const flip = (variant % 2 === 1) && (opts.allowFlip !== false);
    return bakeAtlasProp(ATLAS.trees, col * 256, row * 256, 256, 256, 128, 224, {
      flip,
      scale,
      shadowRx: opts.shadowRx ?? 56,
      shadowRy: opts.shadowRy ?? 22,
      shadowOx: opts.shadowOx ?? 34,
      shadowOy: opts.shadowOy ?? 9,
      shadowAlpha: opts.shadowAlpha ?? 0.30,
      contactRx: opts.contactRx ?? 24,
      contactRy: opts.contactRy ?? 10,
      padRight: 64,
    });
  };
}

function makeNatureBuilder(cells, opts = {}, fallback = null) {
  return variant => {
    if (!ATLAS.nature) return fallback ? fallback(variant) : buildSimpleFallback(opts.kind || 'rock', variant);
    const [col, row] = cells[variant % cells.length];
    const scale = (opts.scales?.[variant % opts.scales.length]) ?? 0.95;
    const flip = (variant % 2 === 1) && (opts.allowFlip !== false);
    return bakeAtlasProp(ATLAS.nature, col * 160, row * 160, 160, 160, 80, 128, {
      flip,
      scale,
      shadowRx: opts.shadowRx ?? 28,
      shadowRy: opts.shadowRy ?? 12,
      shadowOx: opts.shadowOx ?? 14,
      shadowOy: opts.shadowOy ?? 5,
      shadowAlpha: opts.shadowAlpha ?? 0.30,
      contactRx: opts.contactRx ?? 18,
      contactRy: opts.contactRy ?? 8,
      padRight: 40,
    });
  };
}

function makeGraveBuilder(cells, opts = {}) {
  return variant => {
    if (!ATLAS.graveyard) return buildSimpleFallback(opts.kind || 'tomb', variant);
    const [col, row] = cells[variant % cells.length];
    const scale = (opts.scales?.[variant % opts.scales.length]) ?? 1.0;
    const flip = (variant % 2 === 1) && (opts.allowFlip === true);
    const glow = typeof opts.glow === 'function' ? opts.glow(variant) : opts.glow;
    return bakeAtlasProp(ATLAS.graveyard, col * 160, row * 192, 160, 192, 80, 152, {
      flip,
      scale,
      shadowRx: opts.shadowRx ?? 30,
      shadowRy: opts.shadowRy ?? 13,
      shadowOx: opts.shadowOx ?? 18,
      shadowOy: opts.shadowOy ?? 6,
      shadowAlpha: opts.shadowAlpha ?? 0.32,
      contactRx: opts.contactRx ?? 20,
      contactRy: opts.contactRy ?? 9,
      glow,
      padRight: 44,
    });
  };
}

// Swamp and frost props. Cells are 256 pixels with the foot at 128,224.
function makeLandBuilder(cells, opts = {}) {
  return variant => {
    const sheet = ATLAS[opts.sheet || 'lands'];
    if (!sheet) return buildSimpleFallback(opts.low ? 'bush' : 'rock', variant);
    const [col, row] = cells[variant % cells.length];
    return bakeAtlasProp(sheet, col * 256, row * 256, 256, 256, 128, opts.foot || 224, {
      flip: variant % 2 === 1 && opts.allowFlip !== false,
      scale: (opts.scales || [0.94, 1.04, 0.88, 1])[variant % 4],
      shadowRx: opts.shadowRx ?? 30, shadowRy: opts.shadowRy ?? 12,
      shadowOx: opts.shadowOx ?? 16, shadowOy: 6, shadowAlpha: opts.shadowAlpha ?? 0.3,
      contactRx: opts.contactRx ?? 18, contactRy: opts.contactRy ?? 8, padRight: 64,
    });
  };
}

// Landmarks of the named places. They face one way, except where a mirrored one looks right too.
const makePlaceBuilder = (cells, rx, scale = 1, opts = {}) => makeLandBuilder(cells.map(n => [n % 8, n >> 3]),
  {sheet: 'places', foot: 208, allowFlip: false, scales: [scale, scale, scale, scale], shadowRx: rx, shadowRy: rx * 0.4, shadowOx: rx * 0.5, contactRx: rx * 0.7, contactRy: rx * 0.3, ...opts});

// Organic gothic melted-wax candle cluster on mossy stone (walkable graveyard accent).
function buildCandles(variant) {
  const seedInt = hashString(`candles:${variant}`);
  const r = createRng(seedInt);
  const w = 78, h = 68, ax = 39, ay = 46;
  const out = makeCanvas(w, h);
  const c = out.getContext('2d');
  c.translate(ax, ay);
  // Warm amber candlelight spill across cold graveyard soil
  const g = c.createRadialGradient(0, -3, 1, 0, -3, 32);
  g.addColorStop(0, 'rgba(255,196,88,0.46)');
  g.addColorStop(0.45, 'rgba(240,138,44,0.18)');
  g.addColorStop(1, 'rgba(220,108,28,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, -3, 32, 0, TAU);
  c.fill();
  // Irregular weathered stone fragment + melted wax puddle
  poly(c, [[-11, 2], [-5, 6], [8, 5], [12, 0], [6, -4], [-7, -3]], '#484d50', '#232629', 0.8);
  ellipse(c, 0, 1, 7.5, 3.2, 'rgba(198,184,148,0.52)');
  const layout = [
    [-5.5, 1.2, 6.5, 2.5, -0.08],
    [-0.5, -0.8, 12.0, 3.2, 0.04],
    [4.8, 1.5, 8.2, 2.7, 0.11],
  ];
  if (variant % 2 === 1) layout.push([2.2, 2.8, 4.8, 2.2, -0.05]);
  for (const [bx, by, ch, cw, tilt] of layout) {
    const h = ch + (r() - 0.5) * 2.2;
    c.save();
    c.translate(bx, by);
    c.rotate(tilt);
    c.fillStyle = '#d2c49e';
    c.fillRect(-cw * 0.5, -h, cw, h);
    c.fillStyle = '#8f8266';
    c.fillRect(0.2, -h, cw * 0.45, h);
    // Tiny dark wick + warm layered flame droplet
    c.fillStyle = '#241b14';
    c.fillRect(-0.4, -h - 1.5, 0.8, 1.6);
    ellipse(c, 0, -h - 3.2, 1.5, 2.7, '#ffaa32');
    ellipse(c, 0, -h - 2.7, 0.75, 1.4, '#fff6ca');
    c.restore();
  }
  return {canvas: out, ax, ay, w, h};
}

// Fast clean procedural fallback used only before WebP sheets decode or if offline.
function buildSimpleFallback(kind, variant) {
  if (kind === 'ruin') return buildRuin(variant);
  const w = 110, h = 110, ax = 55, ay = 86;
  const out = makeCanvas(w, h);
  const c = out.getContext('2d');
  c.translate(ax, ay);
  paintSoftShadowEllipse(c, 6, 3, 22, 9, 0.32);
  if (kind === 'bush' || kind === 'fern') {
    ellipse(c, 0, -10, 20, 12, '#3d5224', '#1a2410', 1);
    ellipse(c, -6, -14, 12, 8, '#536b30');
  } else if (kind === 'mushroom') {
    ellipse(c, 0, -3, 10, 5, '#3b4a22');
    for (const [mx, my, r] of [[-5, -9, 5], [4, -11, 6], [1, -6, 4]]) {
      c.fillStyle = '#cfc3a8';
      c.fillRect(mx - 1.2, my, 2.4, 7);
      ellipse(c, mx, my, r, r * 0.6, '#a85432', '#26140c', 0.8);
    }
  } else if (kind === 'log') {
    poly(c, [[-28, -4], [24, 12], [28, 4], [-24, -12]], '#584432', '#1c150f', 1);
  } else if (kind === 'open_grave') {
    poly(c, [[-26, -6], [6, -18], [28, 4], [-4, 16]], '#1a1816', '#4a4339', 2);
  } else if (kind === 'fence_x' || kind === 'fence_y') {
    const s = kind === 'fence_x' ? 1 : -1;
    c.strokeStyle = '#252930';
    c.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.moveTo(i * 11 * s, i * 5.5);
      c.lineTo(i * 11 * s, i * 5.5 - 38);
      c.stroke();
    }
  } else if (kind === 'mausoleum') {
    poly(c, [[-28, 0], [0, 14], [28, 0], [28, -36], [0, -56], [-28, -36]], '#5d6368', '#1b1e22', 1.2);
  } else if (kind === 'grave_lantern') {
    c.fillStyle = '#22262c';
    c.fillRect(-3, -64, 6, 64);
    ellipse(c, -12, -56, 7, 9, '#ffbf48');
  } else {
    // Tombstone / rock / fence_post
    poly(c, [[-12, 2], [12, 2], [10, -34], [0, -44], [-10, -34]], '#686e72', '#1e2124', 1.1);
  }
  return {canvas: out, ax, ay, w, h};
}

// ============================================================================
// Builder Registry & Cached Public Entrypoint
// ============================================================================
const BUILDERS = {
  // Village architecture (kept crisp & untouched with buildings.js)
  house: buildHouse,
  stall: buildStall,
  well: buildWell,
  crate: buildCrate,

  // Trees (Blender atlas with procedural fallback)
  tree: makeTreeBuilder([[0, 0], [1, 0]], {scales: [0.96, 1.04, 0.90, 1.0]}, buildTree),
  pine: makeTreeBuilder([[2, 0], [3, 0]], {scales: [0.96, 1.04, 0.90, 0.98], shadowRx: 44, shadowRy: 17}, buildPine),
  fir: makeTreeBuilder([[3, 0], [2, 0]], {scales: [0.94, 0.86, 1.0, 0.90], shadowRx: 40, shadowRy: 16}, buildPine),
  birch: makeTreeBuilder([[4, 0]], {scales: [0.95, 1.02, 0.88, 0.98], shadowRx: 44, shadowRy: 18}, buildTree),
  autumn: makeTreeBuilder([[0, 1]], {scales: [0.94, 1.02, 0.88, 0.98], shadowRx: 50, shadowRy: 20}, buildTree),
  sapling: makeTreeBuilder([[1, 1]], {scales: [0.92, 1.0, 0.85, 0.96], shadowRx: 34, shadowRy: 14, contactRx: 16, contactRy: 7}, buildTree),
  willow: makeTreeBuilder([[2, 1]], {scales: [0.98, 1.05, 0.92, 1.0], shadowRx: 56, shadowRy: 22}, buildTree),
  deadtree: makeTreeBuilder([[3, 1], [4, 1]], {scales: [0.96, 1.04, 0.90, 1.0], shadowRx: 42, shadowRy: 16, shadowAlpha: 0.26}, buildRuin),

  // Forest & Wilderness props
  bush: makeNatureBuilder([[0, 0], [2, 0]], {kind: 'bush', scales: [0.92, 1.02, 0.86, 0.96], shadowRx: 26, shadowRy: 11}),
  fern: makeNatureBuilder([[1, 0]], {kind: 'fern', scales: [0.88, 0.98, 0.80, 0.92], shadowRx: 20, shadowRy: 8, shadowAlpha: 0.20, contactRx: 14, contactRy: 6}),
  rock: makeNatureBuilder([[3, 0], [4, 0]], {kind: 'rock', scales: [1.0, 1.12, 0.92, 1.06], shadowRx: 36, shadowRy: 15}),
  pebbles: makeNatureBuilder([[5, 0]], {kind: 'pebbles', scales: [0.85, 0.95, 0.78, 0.90], shadowRx: 16, shadowRy: 7, shadowAlpha: 0.22, contactRx: 12, contactRy: 5}),
  log: makeNatureBuilder([[0, 1], [1, 1]], {kind: 'log', scales: [1.04, 1.10, 0.96, 1.06], allowFlip: false, shadowRx: 40, shadowRy: 16, shadowOx: 12}),
  mushroom: makeNatureBuilder([[2, 1], [3, 1]], {kind: 'mushroom', scales: [0.88, 0.96, 0.82, 0.92], shadowRx: 16, shadowRy: 7, shadowAlpha: 0.22, contactRx: 10, contactRy: 5}),
  ruin: makeNatureBuilder([[4, 1], [5, 1]], {kind: 'ruin', scales: [1.0, 1.08, 0.94, 1.04], shadowRx: 42, shadowRy: 17, shadowOx: 22}, buildRuin),

  // 荒塚墓園 Graveyard props
  tomb: makeGraveBuilder([[0, 0], [1, 0], [2, 0], [3, 0]], {
    kind: 'tomb',
    scales: [1.04, 1.04, 1.04, 1.02],
    shadowRx: 32,
    shadowRy: 13,
    glow: v => (v % 4 === 0 ? [[12, -16, 20, 'rgba(255,198,94,0.42)', 0.65]] : null),
  }),
  open_grave: makeGraveBuilder([[4, 0], [5, 0]], {
    kind: 'open_grave',
    scales: [1.02, 1.02],
    shadowRx: 0,
    contactRx: 0,
  }),
  fence_x: makeGraveBuilder([[0, 1]], {kind: 'fence_x', scales: [1.02], shadowRx: 34, shadowRy: 12, shadowOx: 12, contactRx: 24, contactRy: 9}),
  fence_y: makeGraveBuilder([[1, 1]], {kind: 'fence_y', scales: [1.02], shadowRx: 34, shadowRy: 12, shadowOx: 12, contactRx: 24, contactRy: 9}),
  fence_post: makeGraveBuilder([[2, 1]], {kind: 'fence_post', scales: [1.02], shadowRx: 28, shadowRy: 12, shadowOx: 18, contactRx: 18, contactRy: 8}),
  mausoleum: makeGraveBuilder([[3, 1], [4, 1]], {kind: 'mausoleum', scales: [1.08, 1.08], shadowRx: 46, shadowRy: 20, shadowOx: 24, contactRx: 32, contactRy: 14}),
  grave_lantern: makeGraveBuilder([[5, 1]], {
    kind: 'grave_lantern',
    scales: [1.05],
    shadowRx: 26,
    shadowRy: 11,
    shadowOx: 16,
    contactRx: 14,
    contactRy: 6,
    glow: [
      [-16, -74, 42, 'rgba(255,204,96,0.58)', 0.95],
      [0, -4, 34, 'rgba(255,178,72,0.28)', 0.55],
      [10, -14, 18, 'rgba(255,186,78,0.40)', 0.6],
    ],
  }),
  candles: buildCandles,

  // Swamp and frost
  mangrove: makeLandBuilder([[0, 0], [1, 0]], {shadowRx: 58, shadowRy: 22, shadowOx: 30, contactRx: 34, contactRy: 13, scales: [1, 1.1, 0.92, 1.04]}),
  swampstump: makeLandBuilder([[2, 0]], {}),
  reeds: makeLandBuilder([[3, 0]], {low: true, shadowRx: 18, shadowRy: 7, shadowAlpha: 0.2, contactRx: 12, contactRy: 5, scales: [0.8, 0.9, 0.72, 0.84]}),
  glowshroom: makeLandBuilder([[4, 0], [5, 0]], {low: true, shadowRx: 22, shadowRy: 9, scales: [0.6, 0.72, 0.52, 0.64]}),
  lilypad: makeLandBuilder([[0, 1]], {low: true, shadowRx: 0, contactRx: 0, scales: [0.8, 0.95, 0.7, 0.86]}),
  snowpine: makeLandBuilder([[1, 1], [2, 1]], {shadowRx: 44, shadowRy: 17, shadowOx: 24, scales: [0.98, 1.06, 0.9, 1.12]}),
  frozentree: makeLandBuilder([[3, 1]], {shadowRx: 40, shadowRy: 15, shadowAlpha: 0.24}),
  snowbush: makeLandBuilder([[4, 1]], {low: true, shadowRx: 20, shadowRy: 8, scales: [0.7, 0.8, 0.62, 0.74]}),
  snowrock: makeLandBuilder([[5, 1], [0, 2]], {scales: [0.86, 1, 0.78, 0.92]}),
  icespike: makeLandBuilder([[1, 2], [2, 2]], {shadowRx: 26, shadowRy: 10, shadowAlpha: 0.2, scales: [0.62, 0.74, 0.54, 0.68]}),
  campfire: makeLandBuilder([[3, 2]], {allowFlip: false, shadowRx: 0, scales: [1, 1, 1, 1]}),
  waystone: makeLandBuilder([[4, 2]], {allowFlip: false, shadowRx: 34, shadowRy: 13, shadowOx: 24, scales: [1.12, 1.12, 1.12, 1.12]}),
  tent: makeLandBuilder([[5, 2]], {allowFlip: false, shadowRx: 48, shadowRy: 19, scales: [1.2, 1.2, 1.2, 1.2]}),
  cliff: makeLandBuilder([[0, 3], [1, 3], [2, 3]], {shadowRx: 60, shadowRy: 26, shadowOx: 30, contactRx: 0, scales: [1, 1.06, 0.96, 1.02]}),
  // Landmarks
  arch: makePlaceBuilder([0], 40, 1.12),
  pillar: makePlaceBuilder([1, 2], 30, 1.06),
  statue: makePlaceBuilder([3, 4], 34, 1.14),
  menhir: makePlaceBuilder([5, 6], 32, 1.05, {allowFlip: true}),
  shrine: makePlaceBuilder([7], 40, 1.06),
  bones: makePlaceBuilder([8], 0, 0.92, {allowFlip: true, contactRx: 0}),
  ribs: makePlaceBuilder([9], 56, 1.2, {allowFlip: true}),
  skull: makePlaceBuilder([10], 42, 1),
  cart: makePlaceBuilder([11], 44, 1, {allowFlip: true}),
  boat: makePlaceBuilder([12], 46, 1.06, {allowFlip: true}),
  wreck: makePlaceBuilder([13], 74, 1.3),
  wreckage: makePlaceBuilder([14], 34, 1),
  barrels: makePlaceBuilder([15], 28, 0.94, {allowFlip: true}),
  tower: makePlaceBuilder([16], 64, 1.26),
  hut: makePlaceBuilder([17], 60, 1.16),
  cabin: makePlaceBuilder([18], 66, 1.12),
  totem: makePlaceBuilder([19, 20], 26, 1.05),
  shroomtree: makePlaceBuilder([21, 22], 46, 1.14, {allowFlip: true}),
  bell: makePlaceBuilder([23], 40, 1.05),
  standard: makePlaceBuilder([24, 25], 18, 1.05),
  rack: makePlaceBuilder([26], 34, 1),
  ballista: makePlaceBuilder([27], 48, 1.08, {allowFlip: true}),
  cage: makePlaceBuilder([28], 34, 1),
  bench: makePlaceBuilder([29], 30, 0.95),
  shelf: makePlaceBuilder([30, 31], 34, 1.05),
  sled: makePlaceBuilder([32], 42, 0.95, {allowFlip: true}),
  icearch: makePlaceBuilder([33], 62, 1.24, {allowFlip: true}),
  crystal: makePlaceBuilder([34, 35, 36], 44, 1.08),
  snowcliff: makeLandBuilder([[3, 3], [4, 3], [5, 3]], {shadowRx: 60, shadowRy: 26, shadowOx: 30, contactRx: 0, scales: [1, 1.06, 0.96, 1.02]}),
};

// New sprites are prepared a few at a time, so that a full view never stops the picture.
let spent = 0, restUntil = 0;

function getSprite(kind, seed) {
  const builder = BUILDERS[kind];
  if (!builder) return null;
  // Village lots share low seed bits. Mix in higher bits only for these three builders.
  const building = kind === 'house' || kind === 'stall' || kind === 'well';
  const variant = normalizeVariant(building && Number.isInteger(seed) ? seed ^ (seed >>> 3) : seed);
  const key = `${kind}:${variant}`;
  let entry = CACHE.get(key);
  if (!entry) {
    const start = performance.now();
    if (awaited.has(kind) || start < restUntil) return null;
    entry = builder(variant);
    CACHE.set(key, entry);
    const now = performance.now();
    if ((spent += now - start) > 12) { spent = 0; restUntil = now + 16; }
  }
  return entry;
}

export function drawScenery(ctx, kind, seed = 1) {
  if (!ctx || typeof kind !== 'string') return;
  const entry = getSprite(kind, seed);
  if (!entry) return;
  ctx.drawImage(entry.canvas, -entry.ax, -entry.ay);
}

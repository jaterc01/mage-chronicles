// Black-iron castle art module: floor(n), wall(n), gate(c), torch(c, ms),
// plus throne-hall specials throneFloor(x, y) and throneWall(x, y).
// Exact canvas sizes and anchor points match render.js's flagstones, masonry, gate and torch.
const TAU = Math.PI * 2;
const ATLAS_URL = new URL('./map-castle.webp', import.meta.url);

let atlas = null;
const floorCache = [];
const wallCache = [];
const throneFloorCache = new Map();
const throneWallCache = new Map();

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

function hashSeed(a, b) {
  return ((Math.imul(a, 1376312589) ^ Math.imul(b, 12335253)) >>> 0);
}

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function poly(c, pts, fill, stroke, lw = 1) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  if (fill) {
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}

function oval(c, x, y, rx, ry, fill, stroke, lw = 1) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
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

function paintStoneBlock(c, r, x, y, w, h, base) {
  c.save();
  c.translate(x, y);
  const chip = () => 0.8 + r() * Math.min(3.0, h * 0.22);
  const a = chip(), b = chip(), d = chip(), e = chip();
  const pts = [[0, a], [a, 0], [w - b, 0], [w, b], [w, h - d], [w - d, h], [e, h], [0, h - e]];
  const col = t => `rgb(${Math.max(0, Math.min(255, Math.round(base + t - 5)))},${Math.max(0, Math.min(255, Math.round(base + t + 1)))},${Math.max(0, Math.min(255, Math.round(base + t + 10)))})`;
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, col(12));
  g.addColorStop(1, col(-8));
  poly(c, pts, g);
  c.clip();
  for (let k = 0; k < (w * h) / 16; k++) {
    c.fillStyle = r() < 0.45 ? 'rgba(190,210,232,0.10)' : 'rgba(6,8,12,0.22)';
    c.fillRect(r() * w, r() * h, 0.8 + r() * 3.0, 0.7 + r());
  }
  // Crisp sunlit bevel on top and left edges, shadow bevel on bottom and right
  poly(c, [[0, h - e], [0, a], [a, 0], [w - b, 0]], null, col(38), 1.5);
  poly(c, [[w, b], [w, h - d], [w - d, h], [e, h]], null, 'rgba(6,9,14,0.68)', 1.8);
  if (r() < 0.34) {
    const cx = r() * w;
    poly(c, [[cx, 0], [cx - 2, h * 0.32], [cx + 2, h * 0.62], [cx - 3, h]], null, 'rgba(8,12,18,0.58)', 1);
  }
  c.restore();
}

// Architectural rarity distribution across the 32 floor variants:
// mostly calm worn basalt flagstones (0,2,5), sparse antique inlays (1,3,7), rare grates (6) & damp stone (4).
const FLOOR_PICK = [
  0, 2, 5, 0, 2, 1, 0, 5,
  2, 0, 6, 2, 5, 0, 3, 2,
  0, 5, 2, 0, 4, 2, 0, 7,
  5, 0, 2, 1, 0, 6, 5, 2,
];

// What lies on the photographed slabs: a drain, or a thin line of old bronze.
export function inlay(n) {
  const idx = FLOOR_PICK[((n % 32) + 32) % 32];
  if (![1, 6, 7].includes(idx)) return null;
  const known = inlayCache.find(item => item.idx === idx);
  if (known) return known.canvas;
  const canvas = makeCanvas(98, 50);
  paintInlayCanvas(canvas, idx);
  inlayCache.push({canvas, idx});
  return canvas;
}
function paintInlayCanvas(canvas, idx) {
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, 98, 50);
  const ring = s => { c.beginPath(); c.moveTo(49, 25 - 24 * s); c.lineTo(49 + 48 * s, 25); c.lineTo(49, 25 + 24 * s); c.lineTo(49 - 48 * s, 25); c.closePath(); };
  if (idx === 6) {
    if (!atlas) return;
    c.save(); ring(0.56); c.clip();
    c.drawImage(atlas, idx * 98, 0, 98, 50, 0, 0, 98, 50);
    c.restore();
    return;
  }
  for (const [s, color, w] of [[0.84, 'rgba(8,9,12,0.42)', 3], [0.84, 'rgba(164,134,84,0.42)', 1.3]]) {
    ring(s); c.strokeStyle = color; c.lineWidth = w; c.stroke();
  }
}

function paintFloorCanvas(canvas, n) {
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, 98, 50);
  const r = rng(hashSeed(n + 1, 29));

  if (atlas) {
    const idx = FLOOR_PICK[((n % 32) + 32) % 32];
    c.save();
    if ((n >> 2) % 2 === 1 && idx !== 1 && idx !== 3 && idx !== 7) {
      c.translate(98, 0);
      c.scale(-1, 1);
    }
    c.drawImage(atlas, idx * 98, 0, 98, 50, 0, 0, 98, 50);
    c.restore();

    c.save();
    c.beginPath();
    c.moveTo(49, 1);
    c.lineTo(97, 25);
    c.lineTo(49, 49);
    c.lineTo(1, 25);
    c.closePath();
    c.clip();

    const tone = (r() - 0.5) * 0.14;
    if (tone > 0.02) {
      c.fillStyle = `rgba(148,166,190,${tone.toFixed(3)})`;
      c.fillRect(0, 0, 98, 50);
    } else if (tone < -0.02) {
      c.fillStyle = `rgba(6,9,14,${(-tone * 1.3).toFixed(3)})`;
      c.fillRect(0, 0, 98, 50);
    }
    if (n % 7 === 2) {
      c.strokeStyle = 'rgba(8,10,16,0.52)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(30 + r() * 20, 12 + r() * 8);
      c.lineTo(46 + r() * 14, 24 + r() * 6);
      c.lineTo(60 + r() * 16, 32 + r() * 6);
      c.stroke();
    }
    c.restore();
    return;
  }

  c.save();
  c.setTransform(0.75, 0.375, -0.75, 0.375, 49, 0.75);
  c.fillStyle = '#0e131a';
  c.fillRect(-1, -1, 66, 66);
  const rows = n % 4 === 0 ? 1 : 2;
  for (let i = 0; i < rows; i++) {
    const split = r() < 0.45 ? 64 : 22 + Math.floor(r() * 22);
    paintStoneBlock(c, r, 0, (64 * i) / rows, split - 1, 64 / rows - 1, 48 + r() * 16);
    if (split < 64) {
      paintStoneBlock(c, r, split, (64 * i) / rows, 63 - split, 64 / rows - 1, 48 + r() * 16);
    }
  }
  if (n % 5 === 1 || n % 8 === 7) {
    c.strokeStyle = 'rgba(182,146,84,0.42)';
    c.lineWidth = 1.6;
    c.strokeRect(8, 8, 48, 48);
  }
  c.restore();
}

function paintThroneFloorCanvas(canvas, kind) {
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, 98, 50);
  if (atlas) {
    c.drawImage(atlas, 340 + kind * 98, 330, 98, 50, 0, 0, 98, 50);
    return;
  }
  // Procedural royal crimson-gold carpet / dais fallback
  c.save();
  c.setTransform(0.75, 0.375, -0.75, 0.375, 49, 0.75);
  c.fillStyle = '#252c36';
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = kind === 3 ? '#5f1920' : '#6c1e25';
  if (kind === 1) c.fillRect(0, 8, 64, 48);
  else if (kind === 2) c.fillRect(8, 0, 48, 64);
  else c.fillRect(2, 2, 60, 60);
  c.strokeStyle = '#d4aa58';
  c.lineWidth = 2.6;
  if (kind === 1) {
    c.beginPath(); c.moveTo(0, 11); c.lineTo(64, 11); c.moveTo(0, 53); c.lineTo(64, 53); c.stroke();
  } else if (kind === 2) {
    c.beginPath(); c.moveTo(11, 0); c.lineTo(11, 64); c.moveTo(53, 0); c.lineTo(53, 64); c.stroke();
  } else {
    c.strokeRect(6, 6, 52, 52);
  }
  c.restore();
}

function paintWallCanvas(canvas, n) {
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, 110, 136);
  const idx = ((n % 10) + 10) % 10;
  const r = rng(hashSeed(n + 1, 5));

  if (atlas) {
    const sx = idx < 6 ? idx * 110 : (idx - 6) * 110;
    const sy = idx < 6 ? 52 : 190;
    c.drawImage(atlas, sx, sy, 110, 136, 0, 0, 110, 136);

    // Subtle painterly top-left stone bevel accents, base damp shading & hairline moss
    c.save();
    c.translate(55, 108);
    // Darker damp shadow along the ground base of both faces
    for (const side of [-1, 1]) {
      c.save();
      c.transform(side, -0.5, 0, 1, 0, -59);
      const baseShade = c.createLinearGradient(0, 60, 0, 84);
      baseShade.addColorStop(0, 'rgba(6,8,12,0)');
      baseShade.addColorStop(1, 'rgba(6,8,12,0.42)');
      c.fillStyle = baseShade;
      c.fillRect(0, 60, 48, 24);

      // Subtle damp moss streaks near base on select walls
      if (idx % 3 === 0) {
        c.fillStyle = 'rgba(42,60,34,0.34)';
        for (let m = 0; m < 7; m++) {
          c.fillRect(4 + r() * 38, 66 + r() * 14, 1.5 + r() * 2.5, 2 + r() * 4);
        }
      }
      // Subtle top-left sunlight rim along coping edge
      if (side < 0) {
        c.strokeStyle = 'rgba(182,196,216,0.28)';
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(1, 1);
        c.lineTo(47, 1);
        c.stroke();
      }
      c.restore();
    }
    c.restore();
    return;
  }

  // Real stone-block procedural fallback (varied stone tones + beveled coping top, no black hole)
  c.save();
  c.translate(55, 108);
  for (const side of [-1, 1]) {
    c.save();
    c.transform(side, -0.5, 0, 1, 0, -59);
    c.fillStyle = '#181e27';
    c.fillRect(-0.5, 0, 49, 84);
    for (let j = 0; j < 6; j++) {
      let x = 0;
      while (x < 48) {
        const w = j % 2 === 0 && x === 0 ? 30 : 18;
        const bw = Math.min(w, 48 - x);
        paintStoneBlock(c, r, x, j * 14, bw - 0.8, 13.2, 46 + r() * 18 + (side < 0 ? 10 : -5) - (j === 5 ? 8 : 0));
        x += bw;
      }
    }
    // Forged black-iron horizontal bands & bronze rivets
    for (const by of [4, 75]) {
      c.fillStyle = side < 0 ? '#242b36' : '#161b23';
      c.fillRect(0, by, 48, 5.5);
      c.fillStyle = 'rgba(196,158,92,0.75)';
      for (let rx = 6; rx < 46; rx += 12) c.fillRect(rx, by + 1.8, 2, 2);
    }
    c.restore();
  }
  // Solid beveled stone coping top surface (never a black hole!)
  c.save();
  c.transform(0.75, 0.375, -0.75, 0.375, 0, -108);
  c.fillStyle = '#1d242e';
  c.fillRect(0, 0, 64, 64);
  for (let iy = 0; iy < 2; iy++) {
    for (let ix = 0; ix < 2; ix++) {
      paintStoneBlock(c, r, ix * 32, iy * 32, 31, 31, 56 + r() * 12);
    }
  }
  c.restore();
  c.restore();
}

function paintThroneWallCanvas(canvas, kind) {
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, 110, 136);
  const idx = kind === 'throne' ? 0 : kind === 'statue' ? 1 : 2;
  if (atlas) {
    // Subtle warm firelight halo baked behind the royal braziers
    if (kind === 'brazier') {
      const g = c.createRadialGradient(55, 42, 4, 55, 42, 42);
      g.addColorStop(0, 'rgba(255,204,96,0.52)');
      g.addColorStop(0.5, 'rgba(255,112,32,0.22)');
      g.addColorStop(1, 'rgba(255,80,20,0)');
      c.fillStyle = g;
      c.fillRect(10, 0, 90, 90);
    }
    c.drawImage(atlas, idx * 110, 330, 110, 136, 0, 0, 110, 136);
    return;
  }
  // Clean procedural fallback
  paintWallCanvas(canvas, idx);
}

const inlayCache = [];
function redrawCached() {
  for (const item of inlayCache) paintInlayCanvas(item.canvas, item.idx);
  for (const item of floorCache) paintFloorCanvas(item.canvas, item.n);
  for (const item of wallCache) paintWallCanvas(item.canvas, item.n);
  for (const [, item] of throneFloorCache) paintThroneFloorCanvas(item.canvas, item.kind);
  for (const [, item] of throneWallCache) paintThroneWallCanvas(item.canvas, item.kind);
}

async function loadAtlas() {
  if (typeof Image === 'undefined') return;
  try {
    const img = new Image();
    img.src = ATLAS_URL.href;
    await img.decode();
    atlas = img;
    redrawCached();
  } catch {
    // Keep procedural fallback silently.
  }
}
loadAtlas();

// Throne-hall royal floor layout centered on Black-Iron Lord (54,55) and Throne (53,53):
// Returns a 98x50 canvas for throne-hall carpet/dais tiles, or null outside the throne hall.
export function throneFloor(x, y) {
  let kind = -1;
  if (x === 54 && y === 55) kind = 3; // Royal obsidian & gold dais medallion under Black-Iron Lord
  else if (x >= 52 && x <= 56 && y >= 52 && y <= 56) kind = 0; // Main royal crimson-gold carpet square
  else if (y === 53 && x >= 47 && x <= 58) kind = 1; // West entrance & east runner along X
  else if (x === 53 && y >= 48 && y <= 58) kind = 2; // North & south doorway runners along Y
  else if (y === 54 && x >= 52 && x <= 56) kind = 0;
  if (kind < 0) return null;

  let entry = throneFloorCache.get(kind);
  if (!entry) {
    const canvas = makeCanvas(98, 50);
    paintThroneFloorCanvas(canvas, kind);
    entry = {canvas, kind};
    throneFloorCache.set(kind, entry);
  }
  return entry.canvas;
}

// Throne-hall monuments on the 5 existing blocked '#' pillars inside x:51..55, y:51..55:
// Returns a 110x136 canvas matching wall(n), or null for normal castle walls.
export function throneWall(x, y) {
  let kind = null;
  if (x === 53 && y === 53) kind = 'throne'; // Grand Black-Iron Throne behind boss
  else if ((x === 51 && y === 51) || (x === 55 && y === 51)) kind = 'statue'; // Armored knight statues
  else if ((x === 51 && y === 55) || (x === 55 && y === 55)) kind = 'brazier'; // Royal flaming iron braziers
  if (!kind) return null;

  let entry = throneWallCache.get(kind);
  if (!entry) {
    const canvas = makeCanvas(110, 136);
    paintThroneWallCanvas(canvas, kind);
    entry = {canvas, kind};
    throneWallCache.set(kind, entry);
  }
  return entry.canvas;
}

export function floor(n, x, y) {
  if (x !== undefined && y !== undefined) {
    const special = throneFloor(x, y);
    if (special) return special;
  }
  const canvas = makeCanvas(98, 50);
  paintFloorCanvas(canvas, n);
  floorCache.push({canvas, n});
  return canvas;
}

export function wall(n, x, y) {
  if (x !== undefined && y !== undefined) {
    const special = throneWall(x, y);
    if (special) return special;
  }
  const canvas = makeCanvas(110, 136);
  paintWallCanvas(canvas, n);
  wallCache.push({canvas, n});
  return canvas;
}

export function gate(c) {
  c.save();
  oval(c, 0, 2, 34, 14, 'rgba(6,9,14,0.34)');

  if (atlas) {
    c.drawImage(atlas, 504, 190, 64, 128, -25 - 32, -12 - 108, 64, 128);
    // High wrought-iron lintel & raised portcullis spikes (doorway stays clearly open!)
    c.strokeStyle = '#1c222c';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-25, -88);
    c.lineTo(25, -64);
    c.stroke();
    c.strokeStyle = '#758296';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-25, -90.5);
    c.lineTo(25, -66.5);
    c.stroke();
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const sx = -25 + 50 * t;
      const sy = -88 + 24 * t;
      poly(c, [[sx - 2.2, sy + 2], [sx + 2.2, sy + 2], [sx, sy + 14]], '#252c38', '#0d1016', 0.8);
      c.fillStyle = '#c49f60';
      c.fillRect(sx - 1, sy - 1.5, 2, 2.5);
    }
    c.drawImage(atlas, 440, 190, 64, 128, 25 - 32, 12 - 108, 64, 128);
    c.restore();
    return;
  }

  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 25, s * 12);
    c.fillStyle = '#1a1f28';
    c.fillRect(-7, -78, 14, 78);
    c.fillStyle = '#5d6878';
    c.fillRect(-6, -77, 2.5, 76);
    for (const y of [-72, -48, -14]) {
      c.fillStyle = '#9a7a4a';
      c.fillRect(-8, y, 16, 4.5);
      oval(c, 0, y + 2, 1.5, 1.5, '#e6c27a');
    }
    poly(c, [[-7, -78], [0, -92], [7, -78]], '#525c6b', '#0d1016', 1);
    c.restore();
  }
  c.strokeStyle = '#1f2530';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-25, -86);
  c.lineTo(25, -62);
  c.stroke();
  c.restore();
}

export function torch(c, ms) {
  const t = Number.isFinite(ms) ? ms : 0;

  if (atlas) {
    c.drawImage(atlas, 568, 190, 40, 48, -20, -40, 40, 48);
  } else {
    poly(c, [[-3.5, 0], [3.5, 0], [5.5, -22], [-5.5, -22]], '#1c212a', '#646f7e', 1);
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#b48a4c';
      c.fillRect(-4.5, -6 - i * 7, 9, 2.2);
    }
    poly(c, [[-10, -25], [10, -25], [5.5, -16], [-5.5, -16]], '#262b35', '#c89752', 1.4);
  }

  const pulse = 0.88 + 0.12 * Math.sin(t * 0.015);
  const g = c.createRadialGradient(0, -32, 2, 0, -32, 22 * pulse);
  g.addColorStop(0, 'rgba(255,216,122,0.52)');
  g.addColorStop(0.45, 'rgba(255,118,34,0.24)');
  g.addColorStop(1, 'rgba(255,80,20,0)');
  c.fillStyle = g;
  c.fillRect(-24, -56, 48, 48);

  const sway1 = Math.sin(t * 0.013) * 2.8;
  const sway2 = Math.cos(t * 0.019) * 1.9;
  const stretch = 1 + Math.sin(t * 0.023) * 0.09;

  for (let j = 0; j < 3; j++) {
    c.save();
    c.translate(0, -24);
    c.scale(1 - j * 0.25, (1 - j * 0.21) * stretch);
    c.fillStyle = j === 0 ? '#e85314' : j === 1 ? '#ffae2a' : '#fff6c4';
    c.beginPath();
    c.moveTo(-7.5, 1);
    c.quadraticCurveTo(-10, -9, -4.5 + sway2 * 0.5, -14);
    c.quadraticCurveTo(sway1 - 2, -26, sway1 + 1.5, -34 + sway2);
    c.quadraticCurveTo(sway1 + 4, -22, 6.5 - sway2 * 0.4, -13);
    c.quadraticCurveTo(9.5, -7, 7, 1);
    c.quadraticCurveTo(0, 4, -7.5, 1);
    c.closePath();
    c.fill();
    c.restore();
  }

  for (let i = 0; i < 6; i++) {
    const f = ((t / 920) + i * 0.167) % 1;
    const ex = Math.sin(i * 2.1 + f * 6.2) * (5 + f * 4.5);
    const ey = -31 - f * 42;
    const r = Math.max(0.45, 1.3 - f * 0.9);
    c.fillStyle = f < 0.4 ? '#ffe48e' : '#ff8c32';
    c.globalAlpha = Math.sin(f * Math.PI) * 0.9;
    c.fillRect(ex - r * 0.5, ey - r * 0.7, r, r * 1.5);
  }
  c.globalAlpha = 1;
}

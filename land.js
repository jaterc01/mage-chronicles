// World terrain renderer (main thread + Worker) and deterministic prop placement.
// Visible patches still on their way. The page covers the view until they arrive,
// so a teleport fades instead of freezing.
export const terrain = {missing: 0};

const BUF = 256; // Offscreen patch buffer size (1px real-terrain gutter on all 4 sides)
const SIDE = 254; // World stride per patch; cropping 1..255 eliminates bilinear edge hairlines
const TEX_SIZE = 512; // Quadrant size inside 1024x1024 map-ground.webp
const TEX_PERIOD = 496; // Inner seamless period inside 8px wrap-padded 512x512 quadrant
const TEX_PAD = 8;
const STEP = 4; // Coarse biome-evaluation stride (65x65 samples per 256x256 buffer)
const GRID = BUF / STEP + 1;
const GROUND_URL = new URL('./map-ground.webp', import.meta.url);
// From photographs, one sheet to a map: open ground, path, a second ground in patches, and what was laid on top.
// home: grass, earth, woodland, cobbles. grave: dead grass, gravel, leaves, slate. castle: dirt, gravel, slate, cobbles.
// swamp: mud, trodden mud, roots, moss. frost: snow, trodden snow, frozen soil, slate.
const REAL_URLS = {
  home: new URL('./map-home.webp', import.meta.url),
  grave: new URL('./map-grave-ground.webp', import.meta.url),
  castle: new URL('./map-castle-ground.webp', import.meta.url),
  swamp: new URL('./map-swamp-ground.webp', import.meta.url),
  frost: new URL('./map-frost-ground.webp', import.meta.url),
};
const LANDS_URL = new URL('./map-lands.webp', import.meta.url); // mud, snow / poison water, frozen ground

const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a, b, k) => a + (b - a) * k;
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

function surface(w, h) {
  if (typeof document === 'undefined') return new OffscreenCanvas(w, h);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function hash(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function vnoise(x, y, s) {
  const fx = x / s, fy = y / s;
  const i = Math.floor(fx), j = Math.floor(fy);
  const ux = fx - i, uy = fy - j;
  const sx = ux * ux * (3 - 2 * ux);
  const sy = uy * uy * (3 - 2 * uy);
  return mix(
    mix(hash(i, j), hash(i + 1, j), sx),
    mix(hash(i, j + 1), hash(i + 1, j + 1), sx),
    sy
  );
}

// Distance from point (px,py) to line segment (ax,ay)-(bx,by) in tile coordinates.
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
  t = clamp01(t);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

// The open map, its paths and its ground plan. The page and the worker each keep a copy.
// A plan has one letter per tile: ~ deep water nobody can enter, p paving, c castle hall, y graveyard.
let rows = null, plan = null, land = 'home', ROAD_SEGS = [], segs = [];
function learn(map, extra = {}) {
  rows = map;
  plan = extra.look?.length ? extra.look : null;
  land = extra.land || extra.id || 'home';
  // One map's ground is 4 MB in memory, so only the open map keeps its own.
  // A sheet that could not be read is asked for again on the next visit.
  for (const id of Object.keys(sheets)) if (id !== land && id !== 'old') { delete real[id]; delete sheets[id]; delete textures[id]; }
  segs = ROAD_SEGS = extra.roads || [];
}
const wet = (x, y) => rows?.[y]?.[x] === 'w' ? 1 : 0;
// How much of one letter of the plan is around a point, from 0 to 1.
function planAt(ch, tx, ty) {
  if (!plan) return 0;
  const x = Math.floor(tx), y = Math.floor(ty), fx = tx - x, fy = ty - y;
  const at = (a, b) => plan[b]?.[a] === ch ? 1 : 0;
  return mix(mix(at(x, y), at(x + 1, y), fx), mix(at(x, y + 1), at(x + 1, y + 1), fx), fy);
}
// How deep in water a place is: 0 on land, 1 in the middle of a pool.
function depthAt(tx, ty) {
  const x = Math.floor(tx), y = Math.floor(ty), fx = tx - x, fy = ty - y;
  return mix(mix(wet(x, y), wet(x + 1, y), fx), mix(wet(x, y + 1), wet(x + 1, y + 1), fx), fy);
}

function roadMetrics(tx, ty, wobble) {
  let bestSigned = 99;
  let bestCenter = 99;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    const d = segDist(tx, ty, s[0], s[1], s[2], s[3]);
    const signed = d - s[4];
    if (signed < bestSigned) {
      bestSigned = signed;
      bestCenter = d;
    }
  }
  // Sharper irregular road edge so grass visibly creeps into packed earth
  const road = 1 - smoothstep(-0.24, 0.42, bestSigned + wobble * 0.65);
  // Subtle paired wagon wheel ruts ~0.48 tiles off road centerline
  const rut = Math.exp(-Math.pow((Math.abs(bestCenter - 0.48 + wobble * 0.08)) / 0.14, 2)) * smoothstep(0.45, 0.85, road);
  return {road, rut, signed: bestSigned};
}

function sampleBiome(tx, ty) {
  const n1 = vnoise(tx, ty, 5.2);
  const n2 = vnoise(tx + 37, ty - 19, 1.8);
  const wobble = (n1 - 0.5) * 0.78 + (n2 - 0.5) * 0.42;

  const village = land === 'home' ? 1 - smoothstep(7.5, 13.5, Math.hypot(tx - 16, ty - 16) + (n1 - 0.5) * 1.8) : 0;
  const frost = land === 'frost' ? 1 : 0, swamp = land === 'swamp' ? 1 : 0;
  const hall = smoothstep(0.1, 0.6, planAt('c', tx, ty) + (n2 - 0.5) * 0.2);
  const castle = land === 'castle' ? Math.max(hall, 0.34 + (n1 - 0.5) * 0.3) : hall;
  const yard = smoothstep(0.1, 0.8, planAt('y', tx, ty) + (n1 - 0.5) * 0.3);
  const grave = land === 'grave' ? Math.max(yard, 0.2 + n1 * 0.45) : land === 'castle' ? 0.5 : yard;
  const lake = smoothstep(0.34, 0.6, planAt('~', tx, ty) + (n2 - 0.5) * 0.3);
  const pave = smoothstep(0.3, 0.62, planAt('p', tx, ty) + (n2 - 0.5) * 0.36);

  const forest = clamp01((1 - village) * (1 - grave * 0.85) * smoothstep(0.24, 0.76, n1 * 0.62 + n2 * 0.38));

  const rm = roadMetrics(tx, ty, wobble);
  const road = rm.road * (1 - castle * 0.65) * (1 - lake);
  const rut = rm.rut * (1 - village * 0.7) * (1 - castle * 0.8);

  const canopy = smoothstep(0.35, 0.78, vnoise(tx + 11, ty + 29, 4.0)) * (1 - village * 0.75) * (1 - road * 0.75);
  const puddleNoise = vnoise(tx - 43, ty + 51, 3.4);
  const puddle = smoothstep(0.79, 0.89, puddleNoise) * (1 - village) * (1 - road) * (1 - castle) * (1 - frost) * (1 - swamp);
  const water = swamp > 0.02 ? smoothstep(0.36, 0.56, depthAt(tx, ty) + (n2 - 0.5) * 0.34) : 0;
  // Bare ice and frozen soil show between the drifts.
  const ice = frost > 0.02 ? smoothstep(0.60, 0.74, vnoise(tx + 5, ty - 61, 6.4) * 0.75 + n2 * 0.25) : 0;

  return {village, grave, castle, forest, road, rut, canopy, puddle, swamp, frost, water, ice, lake, pave};
}

// Fast procedural fallback atlas if map-ground.webp has not decoded yet or fails.
function buildFallbackAtlas() {
  const w = TEX_SIZE * 2, h = TEX_SIZE * 2;
  const data = new Uint8ClampedArray(w * h * 4);
  const pNoise = (u, v, freq, seed) => {
    const pu = (((u - TEX_PAD) % TEX_PERIOD) + TEX_PERIOD) % TEX_PERIOD;
    const pv = (((v - TEX_PAD) % TEX_PERIOD) + TEX_PERIOD) % TEX_PERIOD;
    const x = (pu / TEX_PERIOD) * freq;
    const y = (pv / TEX_PERIOD) * freq;
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const x0 = ix % freq, x1 = (ix + 1) % freq;
    const y0 = iy % freq, y1 = (iy + 1) % freq;
    return mix(
      mix(hash(x0 + seed, y0 + seed * 3), hash(x1 + seed, y0 + seed * 3), sx),
      mix(hash(x0 + seed, y1 + seed * 3), hash(x1 + seed, y1 + seed * 3), sx),
      sy
    );
  };
  const palettes = [
    [[56, 68, 34], [90, 102, 50]],    // meadow
    [[108, 90, 68], [156, 134, 102]], // dirt road
    [[44, 52, 28], [78, 72, 42]],     // forest floor
    [[56, 59, 59], [82, 80, 72]],     // graveyard soil
  ];
  for (let q = 0; q < 4; q++) {
    const qx = (q & 1) * TEX_SIZE, qy = (q >> 1) * TEX_SIZE;
    const [ca, cb] = palettes[q];
    const sd = (q + 1) * 97;
    for (let v = 0; v < TEX_SIZE; v++) {
      for (let u = 0; u < TEX_SIZE; u++) {
        const n = pNoise(u, v, 8, sd) * 0.55 + pNoise(u, v, 24, sd + 19) * 0.30 + pNoise(u, v, 56, sd + 41) * 0.15;
        const idx = ((qy + v) * w + (qx + u)) * 4;
        data[idx] = mix(ca[0], cb[0], n);
        data[idx + 1] = mix(ca[1], cb[1], n);
        data[idx + 2] = mix(ca[2], cb[2], n);
        data[idx + 3] = 255;
      }
    }
  }
  return data;
}

// Plain colours until the second sheet arrives.
function buildFallbackLands() {
  const w = TEX_SIZE * 2, data = new Uint8ClampedArray(w * w * 4);
  const plain = [[62, 56, 36], [150, 162, 182], [30, 62, 48], [74, 86, 104]];
  for (let i = 0; i < w * w; i++) {
    const c = plain[(i % w >= TEX_SIZE ? 1 : 0) + (i >= w * TEX_SIZE ? 2 : 0)];
    data[i * 4] = c[0]; data[i * 4 + 1] = c[1]; data[i * 4 + 2] = c[2]; data[i * 4 + 3] = 255;
  }
  return data;
}
const real = {}; // map -> its photographed ground
let landPixels = null;
const getLandPixels = () => landPixels ??= buildFallbackLands();

let groundPixels = null;
function getGroundPixels() {
  return real[land] || (groundPixels ??= buildFallbackAtlas());
}

async function readSheet(url) {
  const res = await fetch(url);
  if (!res.ok) throw Error(url);
  const bmp = await createImageBitmap(await res.blob());
  const c = surface(TEX_SIZE * 2, TEX_SIZE * 2);
  const ctx = c.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(bmp, 0, 0, TEX_SIZE * 2, TEX_SIZE * 2);
  bmp.close?.();
  return ctx.getImageData(0, 0, TEX_SIZE * 2, TEX_SIZE * 2).data;
}
// Every map needs only its own sheet. The painted ones ('old') stand in for a sheet that cannot be read.
const sheets = {}, textures = {}; // textures: which sheets were read, or cannot be
function loadGroundPixels(name) {
  return sheets[name] ??= (async () => {
    if (typeof fetch !== 'function' || typeof createImageBitmap !== 'function') return;
    if (REAL_URLS[name]) {
      const pixels = await readSheet(REAL_URLS[name]).catch(() => null);
      if (name !== land) return void delete sheets[name];
      if (pixels) {
        real[name] = pixels;
        // The usual brightness of each quarter: whatever lies higher than that shows first where two grounds meet.
        pixels.usual = [0, 1, 2, 3].map(q => {
          let sum = 0;
          for (let i = 0; i < 1024; i++) sum += pixels[(((q >> 1) * TEX_SIZE + 8 + (i >> 5) * 15) * TEX_SIZE * 2 + (q & 1) * TEX_SIZE + 8 + (i & 31) * 15) * 4 + 1];
          return sum / 1024;
        });
      } else await loadGroundPixels('old');
    } else {
      const [ground, lands] = await Promise.all([GROUND_URL, LANDS_URL].map(url => readSheet(url).catch(() => null)));
      groundPixels = ground || groundPixels;
      landPixels = lands || landPixels;
      if (!ground || !lands) delete sheets.old;
    }
    textures[name] = true;
  })();
}

function stone(c, x, y, w, h, angle, r) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = '#302720b0';
  c.beginPath();
  if (c.roundRect) c.roundRect(-w / 2, -h / 2 + 1.4, w, h, 2.2);
  else c.rect(-w / 2, -h / 2 + 1.4, w, h);
  c.fill();
  const light = 42 + Math.floor(r() * 15);
  c.fillStyle = `hsl(${26 + r() * 10} 13% ${light}%)`;
  c.fill();
  c.strokeStyle = '#2a241e66';
  c.lineWidth = 1.05;
  c.stroke();
  c.beginPath();
  c.moveTo(-w / 2 + 0.6, 0);
  c.lineTo(-w / 2 + 1.4, -h / 2 + 1);
  c.lineTo(w / 2 - 2, -h / 2 + 0.5);
  c.strokeStyle = '#ffedc568';
  c.stroke();
  c.restore();
}

function plaza() {
  const canvas = surface(710, 360);
  const c = canvas.getContext('2d');
  c.translate(355, 180);
  c.scale(1, 0.5);
  let n = 3;
  const r = () => hash(n++, 342);
  for (let ring = 0; ring < 24; ring++) {
    const radius = ring * 14 + 6;
    const num = Math.max(4, Math.floor((Math.PI * 2 * radius) / (ring % 5 === 0 ? 16 : 24)));
    for (let i = 0; i < num; i++) {
      if (ring >= 20 && r() < 0.24 * (ring - 19)) continue;
      const a = ((i + ring * 0.376) * 2 * Math.PI) / num;
      stone(c, radius * Math.cos(a), radius * Math.sin(a), 12 + r(), (radius * 2 * Math.PI) / num - 1, a, r);
    }
  }
  return canvas;
}

// Reusable typed buffers for coarse 4x4 biome weights and wrap lookup tables (zero GC per patch)
const gVillage = new Float32Array(GRID * GRID);
const gGrave = new Float32Array(GRID * GRID);
const gCastle = new Float32Array(GRID * GRID);
const gForest = new Float32Array(GRID * GRID);
const gRoad = new Float32Array(GRID * GRID);
const gRut = new Float32Array(GRID * GRID);
const gCanopy = new Float32Array(GRID * GRID);
const gPuddle = new Float32Array(GRID * GRID);
const gSwamp = new Float32Array(GRID * GRID);
const gFrost = new Float32Array(GRID * GRID);
const gWater = new Float32Array(GRID * GRID);
const gIce = new Float32Array(GRID * GRID);
const gLake = new Float32Array(GRID * GRID);
const gPave = new Float32Array(GRID * GRID);
const gSwap = new Float32Array(GRID * GRID); // which of two readings of the open ground shows, so that no tile repeats in sight
const gSquare = new Float32Array(GRID * GRID); // distance to the middle of the village square, in tiles
const uLUT = new Int32Array(BUF);
const u2LUT = new Int32Array(BUF);
const vLUT = new Int32Array(BUF);
const v2LUT = new Int32Array(BUF);

function fillWrapLUT(out, start) {
  let cur = ((start % TEX_PERIOD) + TEX_PERIOD) % TEX_PERIOD;
  for (let i = 0; i < BUF; i++) {
    out[i] = TEX_PAD + cur;
    if (++cur === TEX_PERIOD) cur = 0;
  }
}

function paintTuft(c, x, y, dark, lit, scale = 1) {
  // Crisp 3-blade grass tuft with shadow side on right & sunlit side on left
  c.lineWidth = 1.1;
  c.strokeStyle = dark;
  c.beginPath();
  c.moveTo(x + 1, y + 0.6);
  c.lineTo(x - 1.5 * scale, y - 3.6 * scale);
  c.moveTo(x + 1.4, y + 0.6);
  c.lineTo(x + 1.6 * scale, y - 4.4 * scale);
  c.moveTo(x + 2.2, y + 0.6);
  c.lineTo(x + 4.0 * scale, y - 2.8 * scale);
  c.stroke();

  c.strokeStyle = lit;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x - 2.2 * scale, y - 4.0 * scale);
  c.moveTo(x + 0.7, y);
  c.lineTo(x + 0.6 * scale, y - 4.8 * scale);
  c.moveTo(x + 1.4, y);
  c.lineTo(x + 3.1 * scale, y - 3.1 * scale);
  c.stroke();
}

function paintGroundDetails(c, left, top, i, j) {
  let seed = 1;
  const r = () => hash(seed++, i * 1009 + j * 37);

  // Crisp localized painterly details: creeping road-edge tufts, clover, wildflowers,
  // fallen woodland leaves, pebbles with sunlit bevels, and puddle glints.
  for (let q = 0; q < 130; q++) {
    const u = 6 + r() * (BUF - 12);
    const v = 6 + r() * (BUF - 12);
    const wx = left + u, wy = top + v;
    const tx = (wx / 48 + wy / 24) * 0.5;
    const ty = (wy / 24 - wx / 48) * 0.5;
    if (land === 'home' && Math.hypot(tx - 16, ty - 16) < 7.2) continue;
    const b = sampleBiome(tx, ty);
    if (b.castle > 0.62 || b.lake > 0.1 || b.pave > 0.4) continue;

    if (b.frost > 0.4) {
      // Drift edges, buried stones and single blades of dead grass.
      if (q % 5 === 0) {
        paintTuft(c, u, v, 'rgba(52,56,60,0.5)', 'rgba(146,140,120,0.62)', 0.7 + r() * 0.3);
      } else if (q % 2) {
        const rw = 5 + r() * 13;
        c.fillStyle = 'rgba(70,92,124,0.16)';
        c.beginPath(); c.ellipse(u + 1.5, v + 1.5, rw, rw * 0.2, -0.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(228,238,250,0.26)';
        c.beginPath(); c.ellipse(u, v, rw, rw * 0.18, -0.2, 0, Math.PI * 2); c.fill();
      }
      continue;
    }
    if (b.swamp > 0.4) {
      if (b.water > 0.45) {
        c.fillStyle = q % 3 ? 'rgba(150,196,120,0.16)' : 'rgba(190,226,190,0.24)';
        c.beginPath(); c.ellipse(u, v, 2 + r() * 6, 0.9, 0, 0, Math.PI * 2); c.fill();
      } else if (q % 4 === 0) {
        c.fillStyle = 'rgba(18,18,10,0.45)';
        c.fillRect(u, v, 6 + r() * 8, 1.4);
      } else {
        paintTuft(c, u, v, 'rgba(18,24,12,0.66)', b.water > 0.05 ? 'rgba(112,128,60,0.7)' : 'rgba(84,96,48,0.62)', 0.9 + r() * 0.5);
      }
      continue;
    }

    if (b.puddle > 0.25) {
      c.fillStyle = 'rgba(176,208,224,0.30)';
      c.fillRect(u, v, 3 + r() * 5, 1.0);
    } else if (b.road > 0.14 && b.road < 0.72 && b.grave < 0.45) {
      // Grass tufts & tiny stones creeping irregularly into the dirt path border
      if (q % 3 !== 0) {
        paintTuft(c, u, v, 'rgba(30,40,18,0.68)', 'rgba(128,140,70,0.72)', 0.9 + r() * 0.35);
      } else {
        const rw = 1.8 + r() * 2.2;
        c.fillStyle = 'rgba(46,36,26,0.52)';
        c.beginPath();
        c.ellipse(u + 0.8, v + 0.7, rw, rw * 0.55, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#9c8b70';
        c.beginPath();
        c.ellipse(u, v, rw, rw * 0.52, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = 'rgba(222,208,180,0.55)';
        c.fillRect(u - rw * 0.5, v - rw * 0.3, rw * 0.6, 0.9);
      }
    } else if (b.road >= 0.72) {
      // Crisp small road pebbles & worn gravel stones
      const rw = 1.6 + r() * 2.2;
      c.fillStyle = 'rgba(48,38,28,0.45)';
      c.beginPath();
      c.ellipse(u + 0.7, v + 0.6, rw, rw * 0.54, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = q % 2 ? '#8f806a' : '#a9977c';
      c.beginPath();
      c.ellipse(u, v, rw, rw * 0.52, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(232,218,190,0.48)';
      c.fillRect(u - rw * 0.4, v - rw * 0.28, rw * 0.55, 0.8);
    } else if (b.grave > 0.42) {
      // Graveyard withered grass tufts & chipped grey stone shards
      if (q % 3 === 0) {
        c.fillStyle = 'rgba(32,35,38,0.55)';
        c.fillRect(u + 0.8, v + 0.8, 3.5 + r() * 2.5, 2.0);
        c.fillStyle = 'rgba(98,102,102,0.58)';
        c.fillRect(u, v, 3.2 + r() * 2.2, 1.8);
      } else {
        paintTuft(c, u, v, 'rgba(34,38,36,0.62)', 'rgba(104,106,86,0.58)', 0.85);
      }
    } else {
      // Crisp meadow / woodland accents: wildflowers, clover, fallen leaves, grass tufts
      if (q % 9 === 0 && b.forest < 0.65) {
        const fcol = q % 27 === 0 ? '#e4d8b4' : q % 18 === 0 ? '#d8ae58' : '#b2a6cc';
        c.fillStyle = 'rgba(28,38,16,0.72)';
        c.fillRect(u - 1.5, v, 4, 2);
        c.fillStyle = fcol;
        c.fillRect(u - 1.6, v - 1.6, 2.0, 1.8);
        c.fillRect(u + 1.1, v - 0.8, 1.8, 1.6);
      } else if (b.forest > 0.30 && q % 3 === 0) {
        // Crisp fallen woodland leaf with shadow
        c.fillStyle = 'rgba(22,18,12,0.52)';
        c.beginPath();
        c.ellipse(u + 0.8, v + 0.7, 2.4, 1.2, r() * Math.PI, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = q % 6 === 0 ? '#8e572a' : '#73532a';
        c.beginPath();
        c.ellipse(u, v, 2.2, 1.1, r() * Math.PI, 0, Math.PI * 2);
        c.fill();
      } else {
        paintTuft(
          c, u, v,
          'rgba(28,38,16,0.62)',
          b.forest > 0.45 ? 'rgba(96,114,54,0.62)' : 'rgba(126,138,68,0.64)',
          0.8 + r() * 0.4
        );
      }
    }
  }
}

// Colour of the water nobody can enter.
const LAKES = {home: [34, 78, 92], grave: [28, 44, 52], castle: [22, 34, 48], swamp: [22, 48, 36], frost: [120, 164, 188]};

function patch(i, j, square) {
  // Only the paths that can reach this patch are measured for each of its points.
  const mx = ((i + 0.5) / 48 + (j + 0.5) / 24) * SIDE / 2, my = ((j + 0.5) / 24 - (i + 0.5) / 48) * SIDE / 2;
  segs = ROAD_SEGS.filter(s => segDist(mx, my, s[0], s[1], s[2], s[3]) - s[4] < 8);
  try { return paintPatch(i, j, square); } finally { segs = ROAD_SEGS; }
}

// The ground of the four far maps from their photographs. The coarse grids hold how much of everything lies where.
function blendLand(d, tex, left, top, laid) {
  const W = TEX_SIZE * 2, [m0, m1, m2, m3] = tex.usual;
  const swamp = land === 'swamp', frost = land === 'frost', grave = land === 'grave', castle = land === 'castle';
  const [lr, lg, lb] = LAKES[land], shadeBy = swamp ? 0.24 : frost ? 0.1 : 0.18;
  for (let v = 0; v < BUF; v++) {
    const by = Math.min(GRID - 2, v >> 2), fy = (v - by * STEP) / STEP, iy = 1 - fy, r0 = by * GRID;
    const rowA = vLUT[v] * W, rowB = v2LUT[v] * W, low = TEX_SIZE * W;
    for (let u = 0; u < BUF; u++) {
      const bx = u >> 2, fx = (u & 3) / STEP, ix = 1 - fx, a = r0 + bx, b0 = a + 1, e = a + GRID, f0 = e + 1;
      const wa = ix * iy, wb = fx * iy, we = ix * fy, wf = fx * fy;
      const at = g => g[a] * wa + g[b0] * wb + g[e] * we + g[f0] * wf;
      const pa = (rowA + uLUT[u]) * 4, pb = (rowB + u2LUT[u]) * 4;

      // Open ground, read at two places.
      const s = clamp01((at(gSwap) - 0.5) * 6 + 0.5 + (tex[pb + 1] - tex[pa + 1]) * 0.012);
      let r = tex[pa] + (tex[pb] - tex[pa]) * s, g = tex[pa + 1] + (tex[pb + 1] - tex[pa + 1]) * s, b = tex[pa + 2] + (tex[pb + 2] - tex[pa + 2]) * s;
      const low0 = (m0 - g) * 0.013;

      const second = at(gForest);
      if (second > 0.01) {
        const p = pb + low * 4;
        const k = castle ? clamp01((second - 0.5) * 3 + 0.5) : clamp01((second - 0.5) * 2 + 0.5 + low0 + (tex[p + 1] - m2) * 0.008);
        const q = castle ? pa + low * 4 : p; // slabs keep to one reading, or they would be cut
        r += (tex[q] - r) * k; g += (tex[q + 1] - g) * k; b += (tex[q + 2] - b) * k;
      }

      const way = at(gRoad);
      if (way > 0.02) {
        const p = pa + TEX_SIZE * 4, rut = 1 - at(gRut) * 0.17;
        const k = clamp01((way - 0.5) * 2.2 + 0.5 + low0 + (tex[p + 1] - m1) * 0.006);
        r += (tex[p] * rut - r) * k; g += (tex[p + 1] * rut - g) * k; b += (tex[p + 2] * rut - b) * k;
      }

      const shade = 1 - at(gCanopy) * shadeBy;
      if (grave) {
        // The yards lie cold and dark.
        const cold = at(gGrave);
        r *= shade * (1 - cold * 0.24); g *= shade * (1 - cold * 0.16); b *= shade * (1 + cold * 0.04);
      } else { r *= shade; g *= shade; b *= shade; }

      const puddle = at(gPuddle);
      if (puddle > 0.01) {
        const k = clamp01(puddle * 1.3 - 0.2 + low0) * 0.72;
        r += (34 - r) * k; g += (46 - g) * k; b += (54 - b) * k;
      }

      if (swamp) {
        const water = at(gWater);
        if (water > 0.01) {
          // Soaked mud, a line of scum, then the pool with moss drifting on it.
          const p = pb + (low + TEX_SIZE) * 4, edge = water + low0 * 0.35;
          const soak = 1 - 0.46 * smoothstep(0.02, 0.3, edge), deep = smoothstep(0.38, 0.6, edge);
          const drift = Math.max(smoothstep(0.62, 0.86, at(gSwap) + (tex[p + 1] - m3) * 0.006), Math.max(0, 1 - Math.abs(edge - 0.54) * 7) * 0.8) * 0.75;
          const calm = 1.12 - water * 0.3 + (tex[pa + 1] - m0) * 0.002;
          r = mix(r * soak, mix(24 * calm, tex[p] * 0.95, drift), deep);
          g = mix(g * soak, mix(52 * calm, tex[p + 1] * 1.02, drift), deep);
          b = mix(b * soak, mix(42 * calm, tex[p + 2] * 1.05, drift), deep);
        }
      }

      if (laid) {
        const pave = at(gPave);
        if (pave > 0.01) {
          const p = pa + (low + TEX_SIZE) * 4;
          if (swamp) {
            // Sunken slabs under moss, two to a tile.
            const px = left + u, py = top + v, aa = px / 96 + py / 48 + 0.5, ee = py / 48 - px / 96 + 0.5;
            const row = Math.floor(ee * 2), fa = aa * 2 + (row & 1) * 0.5, slab = Math.floor(fa);
            const ja = fa - slab, je = ee * 2 - row, joint = Math.min(ja, 1 - ja, je, 1 - je);
            const tone = 0.84 + hash(slab, row) * 0.32, lit = joint < 0.05 ? 0.5 : joint < 0.1 && ja + je < 0.6 ? 1.14 : 1;
            const moss = clamp01(0.06 + (tex[p + 1] - m3) * 0.016 + (joint < 0.12 ? 0.3 : 0) + (at(gSwap) - 0.42) * 1.5);
            const grain = 1 + (tex[pa + 1] - m0) * 0.006, k = clamp01(pave * 1.5 - 0.25 + low0) * (joint < 0.05 ? 0.75 : 0.96);
            r += (mix(94 * grain, tex[p], moss) * tone * lit - r) * k;
            g += (mix(96 * grain, tex[p + 1], moss) * tone * lit - g) * k;
            b += (mix(82 * grain, tex[p + 2], moss) * tone * lit - b) * k;
          } else {
            // Earth and grass creep in from the sides and lie in the hollows.
            const k = clamp01(pave * 1.9 - 0.35 - smoothstep(0.52, 0.8, at(gSwap)) * (castle ? 0.9 : 1.35) + (tex[p + 1] - m3) * 0.01 + low0 * 0.8);
            r += (tex[p] - r) * k; g += (tex[p + 1] - g) * k; b += (tex[p + 2] - b) * k;
          }
        }
        const lake = at(gLake);
        if (lake > 0.01) {
          const deep = smoothstep(0.34, 0.6, lake + low0 * 0.2), ripple = (tex[pb + 1] - m0) * 0.12;
          const rim = Math.max(0, 1 - Math.abs(lake - 0.2) * 5), foam = Math.max(0, 1 - Math.abs(lake - 0.5) * 8), dim = 1 - rim * 0.45;
          if (frost) {
            // Clear ice with pale cracks, and snow blown over it.
            const wx = left + u, wy = (top + v) * 2;
            const big = Math.max(0, 1 - Math.abs(vnoise(wx * 0.017, wy * 0.017, 1.7) - 0.5) * 60);
            const fine = Math.max(0, 1 - Math.abs(vnoise(wx * 0.052 + 9, wy * 0.052, 1.7) - 0.5) * 26) * 0.35;
            const crack = Math.max(big, fine), blown = smoothstep(0.56, 0.86, at(gSwap) + (tex[pa + 1] - m0) * 0.012) * 0.62;
            const depth = (vnoise(wx, wy, 70) - 0.5) * 34 + ripple;
            r = mix(r * dim, mix(lr * 0.86 + depth + crack * 46, tex[pa], blown), deep);
            g = mix(g * dim, mix(lg * 0.9 + depth + crack * 40, tex[pa + 1], blown), deep);
            b = mix(b * dim, mix(lb * 0.95 + depth * 0.8 + crack * 30, tex[pa + 2], blown), deep);
          } else {
            const dark = 1.25 - lake * 0.4;
            r = mix(r * dim, lr * dark + ripple, deep) + foam * 22;
            g = mix(g * dim, lg * dark + ripple, deep) + foam * 27;
            b = mix(b * dim, lb * dark + ripple, deep) + foam * 25;
          }
        }
      }

      const o = (v * BUF + u) * 4;
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
    }
  }
}

function paintPatch(i, j, square) {
  const canvas = surface(BUF, BUF);
  const c = canvas.getContext('2d');
  const left = i * SIDE - 1, top = j * SIDE - 1;
  const image = c.createImageData(BUF, BUF);
  const d = image.data;
  const tex = getGroundPixels();
  const atlasW = TEX_SIZE * 2;

  const wild = getLandPixels();
  let far = false; // swamp or snow
  let laid = false; // lakes or paving
  const photo = tex === real[land], home = photo && land === 'home', wide = photo && !home;
  let cobbled = false;

  // 1. Evaluate biome & road weights on coarse 65x65 grid
  for (let gy = 0; gy < GRID; gy++) {
    const wy = top + gy * STEP;
    const rowOff = gy * GRID;
    for (let gx = 0; gx < GRID; gx++) {
      const wx = left + gx * STEP;
      const tx = (wx / 48 + wy / 24) * 0.5;
      const ty = (wy / 24 - wx / 48) * 0.5;
      const b = sampleBiome(tx, ty);
      const idx = rowOff + gx;
      gVillage[idx] = b.village;
      gGrave[idx] = b.grave;
      gCastle[idx] = b.castle;
      gForest[idx] = b.forest;
      gRoad[idx] = b.road;
      gRut[idx] = b.rut;
      gCanopy[idx] = b.canopy;
      gPuddle[idx] = b.puddle;
      gSwamp[idx] = b.swamp;
      gFrost[idx] = b.frost;
      gWater[idx] = b.water;
      gIce[idx] = b.ice;
      gLake[idx] = b.lake;
      gPave[idx] = b.pave;
      far ||= b.swamp + b.frost > 0.005;
      laid ||= b.lake + b.pave > 0.005;
      if (wide) {
        gSwap[idx] = vnoise(tx - 90, ty + 33, 2.9);
        if (land === 'castle') gForest[idx] = smoothstep(0.15, 0.4, planAt('c', tx, ty));
        else if (land === 'frost') gForest[idx] = b.ice;
      }
      if (home) {
        gSquare[idx] = Math.hypot(tx - 16, ty - 16);
        cobbled ||= gSquare[idx] < 6.4;
      }
    }
  }

  fillWrapLUT(uLUT, left);
  fillWrapLUT(u2LUT, left + 227);
  fillWrapLUT(vLUT, top);
  fillWrapLUT(v2LUT, top + 163);

  if (wide) {
    blendLand(d, tex, left, top, laid);
    c.putImageData(image, 0, 0);
    paintGroundDetails(c, left, top, i, j);
    return canvas;
  }

  // 2. Blend crisp 512x512 seamless ground textures + sharp creeping road edges + ruts + area mood
  for (let by = 0; by < GRID - 1; by++) {
    const r0 = by * GRID, r1 = r0 + GRID;
    const baseV = by * STEP;
    for (let bx = 0; bx < GRID - 1; bx++) {
      const i00 = r0 + bx, i10 = i00 + 1, i01 = r1 + bx, i11 = i01 + 1;
      const baseU = bx * STEP;

      const v00 = gVillage[i00], v10 = gVillage[i10], v01 = gVillage[i01], v11 = gVillage[i11];
      const gr00 = gGrave[i00], gr10 = gGrave[i10], gr01 = gGrave[i01], gr11 = gGrave[i11];
      const cs00 = gCastle[i00], cs10 = gCastle[i10], cs01 = gCastle[i01], cs11 = gCastle[i11];
      const fo00 = gForest[i00], fo10 = gForest[i10], fo01 = gForest[i01], fo11 = gForest[i11];
      const rd00 = gRoad[i00], rd10 = gRoad[i10], rd01 = gRoad[i01], rd11 = gRoad[i11];
      const ru00 = gRut[i00], ru10 = gRut[i10], ru01 = gRut[i01], ru11 = gRut[i11];
      const cn00 = gCanopy[i00], cn10 = gCanopy[i10], cn01 = gCanopy[i01], cn11 = gCanopy[i11];
      const pd00 = gPuddle[i00], pd10 = gPuddle[i10], pd01 = gPuddle[i01], pd11 = gPuddle[i11];

      for (let dv = 0; dv < STEP; dv++) {
        const fy = dv * 0.25, iy = 1 - fy;
        const v = baseV + dv;
        const tvRow = vLUT[v] * atlasW;
        const tv2Row = (v2LUT[v] + TEX_SIZE) * atlasW;
        const tvGRow = (vLUT[v] + TEX_SIZE) * atlasW;
        const rowK = (v * BUF + baseU) * 4;

        for (let du = 0; du < STEP; du++) {
          const fx = du * 0.25, ix = 1 - fx;
          const w00 = ix * iy, w10 = fx * iy, w01 = ix * fy, w11 = fx * fy;
          const u = baseU + du;
          const tu = uLUT[u];
          const tu2 = u2LUT[u];

          const village = v00 * w00 + v10 * w10 + v01 * w01 + v11 * w11;
          const grave = gr00 * w00 + gr10 * w10 + gr01 * w01 + gr11 * w11;
          const castle = cs00 * w00 + cs10 * w10 + cs01 * w01 + cs11 * w11;
          const forest = fo00 * w00 + fo10 * w10 + fo01 * w01 + fo11 * w11;
          const roadRaw = rd00 * w00 + rd10 * w10 + rd01 * w01 + rd11 * w11;
          const rut = ru00 * w00 + ru10 * w10 + ru01 * w01 + ru11 * w11;
          const canopy = cn00 * w00 + cn10 * w10 + cn01 * w01 + cn11 * w11;
          const puddle = pd00 * w00 + pd10 * w10 + pd01 * w01 + pd11 * w11;

          const mIdx = (tvRow + tu) * 4;
          const dIdx = (tvRow + tu + TEX_SIZE) * 4;
          const fIdx = (tv2Row + tu2) * 4;
          const gIdx = (tvGRow + tu + TEX_SIZE) * 4;

          let r = tex[mIdx] + (tex[fIdx] - tex[mIdx]) * forest;
          let g = tex[mIdx + 1] + (tex[fIdx + 1] - tex[mIdx + 1]) * forest;
          let b = tex[mIdx + 2] + (tex[fIdx + 2] - tex[mIdx + 2]) * forest;

          // Crisp irregular road boundary: grass blade variation breaks up the transition
          if (roadRaw > 0.02) {
            const jitter = (tex[mIdx + 1] - 84) * 0.014;
            const road = clamp01((roadRaw - 0.5) * 2.1 + 0.5 + jitter);
            if (road > 0.005) {
              let dr = tex[dIdx], dg = tex[dIdx + 1], db = tex[dIdx + 2];
              // Compacted wagon wheel ruts slightly darker than sandy road center
              if (rut > 0.02) {
                const kRut = 1 - rut * 0.16;
                dr *= kRut;
                dg *= kRut;
                db *= kRut * 0.98;
              }
              r += (dr - r) * road;
              g += (dg - g) * road;
              b += (db - b) * road;
            }
          }

          if (grave > 0.005) {
            const gMix = grave * (1 - roadRaw * 0.42);
            r += (tex[gIdx] - r) * gMix;
            g += (tex[gIdx + 1] - g) * gMix;
            b += (tex[gIdx + 2] - b) * gMix;
          }

          if (castle > 0.005) {
            const cr = tex[gIdx] * 0.62;
            const cg = tex[gIdx + 1] * 0.66;
            const cb = tex[gIdx + 2] * 0.78;
            r += (cr - r) * castle;
            g += (cg - g) * castle;
            b += (cb - b) * castle;
          }

          if (puddle > 0.01) {
            const pm = puddle * 0.72;
            r += (34 - r) * pm;
            g += (50 - g) * pm;
            b += (56 - b) * pm;
          }

          const shade = 1 - canopy * 0.18 + village * 0.06;
          r *= shade * (1 + village * 0.04 - grave * 0.11);
          g *= shade * (1 + village * 0.02 - grave * 0.07);
          b *= shade * (1 - village * 0.04 + grave * 0.08 + castle * 0.08);

          if (far) {
            const swamp = gSwamp[i00] * w00 + gSwamp[i10] * w10 + gSwamp[i01] * w01 + gSwamp[i11] * w11;
            const frost = gFrost[i00] * w00 + gFrost[i10] * w10 + gFrost[i01] * w01 + gFrost[i11] * w11;
            if (swamp > 0.005) {
              const water = gWater[i00] * w00 + gWater[i10] * w10 + gWater[i01] * w01 + gWater[i11] * w11;
              const road = clamp01((roadRaw - 0.5) * 2.1 + 0.5) * 0.8, dim = 1 - canopy * 0.26;
              let sr = mix(wild[mIdx] * 1.12, tex[dIdx] * 0.56, road) * dim;
              let sg = mix(wild[mIdx + 1] * 1.12, tex[dIdx + 1] * 0.58, road) * dim;
              let sb = mix(wild[mIdx + 2] * 1.12, tex[dIdx + 2] * 0.56, road) * dim;
              if (water > 0.01) {
                // A dark wet rim, then a pale line of scum, then the pool.
                const rim = 1 - 0.42 * Math.max(0, 1 - Math.abs(water - 0.22) * 5);
                const scum = Math.max(0, 1 - Math.abs(water - 0.52) * 9) * 0.5;
                const deep = smoothstep(0.38, 0.62, water), shade = 0.82 + 0.4 * (1 - water);
                sr = mix(sr * rim, wild[(tvGRow + tu) * 4] * shade, deep) + scum * 46;
                sg = mix(sg * rim, wild[(tvGRow + tu) * 4 + 1] * shade, deep) + scum * 62;
                sb = mix(sb * rim, wild[(tvGRow + tu) * 4 + 2] * shade, deep) + scum * 26;
              }
              r += (sr - r) * swamp;
              g += (sg - g) * swamp;
              b += (sb - b) * swamp;
            }
            if (frost > 0.005) {
              const ice = gIce[i00] * w00 + gIce[i10] * w10 + gIce[i01] * w01 + gIce[i11] * w11;
              const road = clamp01((roadRaw - 0.5) * 2.1 + 0.5) * 0.62;
              const bare = clamp01(ice + (wild[dIdx + 1] - 156) * 0.012 * ice), dim = 0.93 - canopy * 0.12;
              let fr = mix(wild[dIdx] * dim, wild[gIdx] * 1.18, bare);
              let fg = mix(wild[dIdx + 1] * dim, wild[gIdx + 1] * 1.2, bare);
              let fb = mix(wild[dIdx + 2] * dim, wild[gIdx + 2] * 1.24, bare);
              if (road > 0.01) {
                fr = mix(fr, tex[dIdx] * 0.86, road);
                fg = mix(fg, tex[dIdx + 1] * 0.92, road);
                fb = mix(fb, tex[dIdx + 2] * 1.08, road);
              }
              r += (fr - r) * frost;
              g += (fg - g) * frost;
              b += (fb - b) * frost;
            }
          }

          if (laid) {
            const pave = gPave[i00] * w00 + gPave[i10] * w10 + gPave[i01] * w01 + gPave[i11] * w11;
            const lake = gLake[i00] * w00 + gLake[i10] * w10 + gLake[i01] * w01 + gLake[i11] * w11;
            if (pave > 0.01 && home) {
              const show = clamp01(pave * 1.5 - 0.25 + (tex[gIdx] - 102) * 0.012);
              r += (tex[gIdx] - r) * show;
              g += (tex[gIdx + 1] - g) * show;
              b += (tex[gIdx + 2] - b) * show;
            } else if (pave > 0.01) {
              // Worn slabs, two to a tile, with grass or snow in the joints.
              const px = left + u, py = top + v, a = px / 96 + py / 48 + 0.5, e = py / 48 - px / 96 + 0.5;
              const row = Math.floor(e * 2), fa = a * 2 + (row & 1) * 0.5, slab = Math.floor(fa);
              const ja = fa - slab, je = e * 2 - row, joint = Math.min(ja, 1 - ja, je, 1 - je);
              const tone = 0.86 + hash(slab, row) * 0.3, lit = joint < 0.05 ? 0.42 : joint < 0.1 && ja + je < 0.6 ? 1.16 : 1;
              const show = clamp01(pave * 1.5 - 0.25 + (tex[mIdx + 1] - 84) * 0.012) * (joint < 0.05 ? 0.7 : 0.94);
              const s = tone * lit * (land === 'frost' ? 1.45 : 1.12);
              r += (tex[gIdx] * s * 1.05 - r) * show;
              g += (tex[gIdx + 1] * s - g) * show;
              b += (tex[gIdx + 2] * s * 0.96 - b) * show;
            }
            if (lake > 0.01) {
              const [lr, lg, lb] = LAKES[land], ripple = (tex[fIdx + 1] - 62) * 0.16 + (home ? 0 : (tex[gIdx] - 70) * 0.12);
              const rim = Math.max(0, 1 - Math.abs(lake - 0.2) * 5), foam = Math.max(0, 1 - Math.abs(lake - 0.5) * 8);
              const deep = smoothstep(0.34, 0.6, lake), dim = 1 - rim * 0.45, dark = 1.25 - lake * 0.4;
              if (land === 'frost') {
                // Clear ice with pale cracks.
                const crack = Math.max(0, 1 - Math.abs(vnoise((left + u) * 0.02, (top + v) * 0.04, 1.7) - 0.5) * 34);
                r = mix(r * dim, lr + ripple + crack * 46, deep); g = mix(g * dim, lg + ripple + crack * 44, deep); b = mix(b * dim, lb + ripple + crack * 34, deep);
              } else {
                r = mix(r * dim, lr * dark + ripple, deep) + foam * 26;
                g = mix(g * dim, lg * dark + ripple, deep) + foam * 32;
                b = mix(b * dim, lb * dark + ripple, deep) + foam * 30;
              }
            }
          }

          if (cobbled) {
            // The square: whole stones hold out at the worn rim, and two darker rings mark its middle.
            const far = gSquare[i00] * w00 + gSquare[i10] * w10 + gSquare[i01] * w01 + gSquare[i11] * w11;
            const show = clamp01((5.3 - far) * 1.15 + (tex[gIdx] - 102) * 0.016);
            if (show > 0.01) {
              const ring = Math.max(smoothstep(0.16, 0.06, Math.abs(far - 4.3)), smoothstep(0.14, 0.05, Math.abs(far - 1.7)));
              const tone = 1.1 - ring * 0.36 - smoothstep(3.6, 5.6, far) * 0.12;
              r += (tex[gIdx] * tone * 1.03 - r) * show;
              g += (tex[gIdx + 1] * tone - g) * show;
              b += (tex[gIdx + 2] * tone * 0.95 - b) * show;
            }
          }

          const k = rowK + du * 4;
          d[k] = r;
          d[k + 1] = g;
          d[k + 2] = b;
          d[k + 3] = 255;
        }
      }
    }
  }

  c.putImageData(image, 0, 0);
  paintGroundDetails(c, left, top, i, j);

  if (land === 'home' && !home && left < 360 && left + BUF > -360 && top < 960 && top + BUF > 580) {
    c.drawImage(square, -355 - left, 588 - top);
  }
  return canvas;
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let square;
  // Painting starts with the real textures at hand, so nothing is painted twice. One message at a time.
  let turn = Promise.resolve();
  self.onmessage = ({data}) => { turn = turn.then(() => handle(data)); };
  const handle = async data => {
    if (data.map) {
      learn(data.map, data.extra);
      await loadGroundPixels(land);
      return;
    }
    try {
      const image = patch(data.i, data.j, square ??= plaza()).transferToImageBitmap();
      self.postMessage({id: data.id, image, photo: !!real[land]}, [image]);
    } catch { self.postMessage({id: data.id}); }
  };
}

// A few painters stay for the whole session. Their textures are ready when the next map opens.
let painters = null, jobs = 0;
const hired = () => painters ??= (() => {
  if (typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function' || !OffscreenCanvas.prototype.transferToImageBitmap) return [];
  try {
    return Array.from({length: Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1))},
      () => new Worker(import.meta.url, {type: 'module'}));
  } catch { return []; }
})();

// The other maps' sheets follow quietly, ready for the first journey.
let sent = false;
function fetchAhead(id) {
  if (sent || typeof fetch !== 'function') return;
  sent = true;
  setTimeout(async () => {
    for (const other of Object.keys(REAL_URLS)) if (other !== id) await fetch(REAL_URLS[other], {priority: 'low'}).then(r => r.blob()).catch(() => 0);
  }, 6000);
}

export function createLand(map, extra = {}) {
  extra = {id: extra.id, land: extra.land, look: extra.look, roads: extra.roads};
  learn(map, extra);
  const cache = new Map(), rough = new Set(), painted = new Set(); // painted: patches in the cache that are not from photographs
  const keep = (key, image, photo) => { cache.set(key, image); if (photo) painted.delete(key); else painted.add(key); };
  let square, waiting = 0, textured = textures[land];
  const id = land;
  fetchAhead(id);
  const draw = (i, j) => {
    const key = i + ':' + j;
    if (!textured) rough.add(key);
    keep(key, patch(i, j, square ??= plaza()), !!real[land]);
  };
  const defer = window.requestIdleCallback?.bind(window) ?? (fn => setTimeout(fn, 24));
  const active = new Map(); // patch -> the painter at work on it
  let bounds, queue = [], wanted = new Set(), crew = [...hired()], idle = false;

  const dismiss = worker => {
    worker.terminate();
    crew = crew.filter(w => w !== worker);
    painters = painters.filter(w => w !== worker);
    for (const [key, job] of active) if (job.worker === worker) { active.delete(key); queue.unshift(job); }
    prefetch();
  };
  for (const worker of crew) {
    worker.postMessage({map, extra});
    worker.onerror = worker.onmessageerror = () => dismiss(worker);
    worker.onmessage = ({data}) => {
      if (!data.image) return dismiss(worker);
      const job = [...active.values()].find(job => job.id === data.id);
      if (job) active.delete(job.key);
      if (job && wanted.has(job.key) && !cache.has(job.key)) keep(job.key, data.image, data.photo);
      else data.image.close?.();
      prefetch();
    };
  }

  // The page itself paints only when no painter can. Patches made before the textures came are redone.
  if (!textured) loadGroundPixels(id).then(() => {
    if (land !== id) return;
    textured = true;
    for (const key of rough) { cache.get(key)?.close?.(); cache.delete(key); painted.delete(key); }
    if (rough.size) bounds = null;
    rough.clear();
  });

  function prefetch() {
    if (document.hidden) return;
    while (queue.length) {
      const worker = crew.find(w => ![...active.values()].some(job => job.worker === w));
      if (crew.length ? !worker : idle) return;
      const job = queue.shift();
      if (cache.has(job.key) || active.has(job.key)) continue;
      if (worker) {
        active.set(job.key, Object.assign(job, {worker, id: ++jobs}));
        worker.postMessage({id: job.id, i: job.i, j: job.j});
      } else {
        idle = true;
        defer(() => {
          idle = false;
          if (wanted.has(job.key) && !cache.has(job.key)) draw(job.i, job.j);
        }, {timeout: 150});
      }
    }
  }

  function paint(c, x, y, w, h) {
    const left = Math.floor(x / SIDE), right = Math.floor((x + w) / SIDE);
    const top = Math.floor(y / SIDE), bottom = Math.floor((y + h) / SIDE);
    if (!bounds || left !== bounds.left || right !== bounds.right || top !== bounds.top || bottom !== bounds.bottom) {
      const dx = Math.sign(x - (bounds?.x ?? x)), dy = Math.sign(y - (bounds?.y ?? y));
      bounds = {x, y, left, right, top, bottom};
      wanted.clear();
      queue = [];
      for (let j = top - 1; j <= bottom + 1; j++) {
        for (let i = left - 1; i <= right + 1; i++) {
          const key = i + ':' + j;
          wanted.add(key);
          if (cache.has(key) || active.has(key)) continue;
          const u = i < left ? -1 : i > right ? 1 : 0;
          const v = j < top ? -1 : j > bottom ? 1 : 0;
          queue.push({i, j, key, priority: u || v ? u * dx + v * dy : 9});
        }
      }
      queue.sort((a, b) => b.priority - a.priority);
      for (const [key, image] of cache) {
        if (!wanted.has(key)) {
          image.close?.();
          cache.delete(key);
          painted.delete(key);
        }
      }
    }
    const gaps = [];
    for (let j = top; j <= bottom; j++) {
      for (let i = left; i <= right; i++) {
        if (!cache.has(i + ':' + j)) gaps.push([i, j]);
      }
    }
    if (!gaps.length) waiting = 0;
    terrain.missing = crew.length && gaps.length > 2 && performance.now() - (waiting ||= performance.now()) < 4000 ? gaps.length : 0;
    if (!terrain.missing) {
      for (const [i, j] of gaps) draw(i, j);
    }
    prefetch();
    for (let j = top; j <= bottom; j++) {
      for (let i = left; i <= right; i++) {
        const image = cache.get(i + ':' + j);
        if (image) c.drawImage(image, 1, 1, SIDE, SIDE, i * SIDE, j * SIDE, SIDE + 0.5, SIDE + 0.5);
      }
    }
  }
  // Castle floors lie in the photograph. As soon as one patch in sight is painted, the floor tiles are needed.
  Object.defineProperty(paint, 'photo', {get: () => cache.size > 0 && !painted.size});
  // Another map is about to open. Nothing of this one may stay behind. The painters stay.
  paint.dispose = () => {
    crew = []; active.clear(); queue = []; wanted.clear();
    for (const [, image] of cache) image.close?.();
    cache.clear();
  };
  return paint;
}

// Entrances and waystones stay clear of tall trees so gameplay stays readable.
let hubs = [];
const nearClearHub = (x, y) => hubs.some(h => Math.hypot(x - h[0], y - h[1]) < h[2]);

// Rock and trees close the new lands off. A slow noise makes them come in ridges and groves.
function wilds(add, map, isBlocked, x, y, open) {
  const frost = land === 'frost', blocked = map[y][x] === '#';
  const n = hash(x + 311, y + 97), n2 = hash(y + 13, x + 29), n3 = hash(x + 71, y + 43);
  let near = 9;
  for (let d = 1; d < 4 && near > 8; d++) {
    for (let b = -d; b <= d && near > 8; b++) for (let a = -d; a <= d; a++) {
      const c = map[y + b]?.[x + a];
      if (c && c !== '#') { near = d; break; }
    }
  }
  if (blocked) {
    // Out of reach nothing needs to be solid, only full.
    if (near > 8 && n > 0.42) return;
    // Nothing tall stands in front of a fire or a waystone.
    if (open.some(p => x - p.x >= -1 && x - p.x <= 3 && y - p.y >= -1 && y - p.y <= 3)) {
      if (n < 0.5) add(frost ? 'snowbush' : 'reeds', x, y);
      return;
    }
    const edge = Math.min(x, y, map[0].length - 1 - x, map.length - 1 - y) < 3;
    const ridge = vnoise(x, y, 5.5) > (edge ? 0.34 : 0.56);
    if (ridge) add(frost ? 'snowcliff' : 'cliff', x, y);
    else if (frost) add(n2 < 0.68 ? 'snowpine' : n2 < 0.82 ? 'frozentree' : 'snowrock', x, y);
    else add(n2 < 0.74 ? 'mangrove' : n2 < 0.9 ? 'swampstump' : 'willow', x, y);
    return;
  }
  if (map[y][x] === 's' || nearClearHub(x, y)) return;
  if (map[y][x] === 'w') {
    if (n < 0.1) add('lilypad', x, y);
    return;
  }
  if (roadMetrics(x, y, 0).signed < 0.4) return;
  // Only low things stand where one can walk, so that nothing hides a warning on the ground.
  if (frost) {
    if (n < 0.035) add('snowbush', x, y);
    else if (n < 0.052) add('icespike', x, y);
    else if (n < 0.066) add('snowrock', x, y);
    return;
  }
  const shore = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => map[y + b]?.[x + a] === 'w');
  if (shore && n < 0.2) add('reeds', x, y);
  else if (n > 0.955 - (vnoise(x, y, 4) > 0.6 ? 0.06 : 0)) add('glowshroom', x, y);
  else if (n3 < 0.03) add('swampstump', x, y);
  else if (n3 > 0.96) add('fern', x, y);
}

const near4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Dead wood, stones and forgotten graves around the fenced yards.
function deadwood(add, map, isBlocked, x, y) {
  const n = hash(x + 53, y + 17), n2 = hash(y + 13, x + 29), n3 = hash(x + 71, y + 43);
  if (map[y][x] === '#') {
    const ridge = vnoise(x + 9, y + 4, 5) > 0.62;
    if (ridge) add(n2 < 0.8 ? 'rock' : 'ruin', x, y);
    else add(n2 < 0.44 ? 'deadtree' : n2 < 0.72 ? 'fir' : n2 < 0.86 ? 'pine' : n2 < 0.94 ? 'tomb' : 'log', x, y);
    return;
  }
  if (map[y][x] === 's' || nearClearHub(x, y) || roadMetrics(x, y, 0).signed < 0.5) return;
  if (n < 0.018) add('tomb', x, y);
  else if (n < 0.03) add('candles', x, y);
  else if (n < 0.036) add('open_grave', x, y);
  else if (n < 0.075) add(n3 < 0.5 ? 'pebbles' : 'fern', x, y);
  else if (n < 0.1) add(n3 < 0.6 ? 'bush' : 'mushroom', x, y);
}

// The grounds outside the castle walls: rubble, bare trees and what a long siege left.
function bailey(add, map, isBlocked, x, y) {
  const n = hash(x + 91, y + 7), n2 = hash(y + 13, x + 29), n3 = hash(x + 71, y + 43);
  if (map[y][x] === '#') {
    const ridge = vnoise(x + 31, y + 8, 5.5) > 0.5;
    if (ridge) add(n2 < 0.86 ? 'rock' : 'ruin', x, y);
    else add(n2 < 0.5 ? 'fir' : n2 < 0.8 ? 'pine' : 'deadtree', x, y);
    return;
  }
  if (map[y][x] === 's' || nearClearHub(x, y) || roadMetrics(x, y, 0).signed < 0.5) return;
  if (n < 0.03) add('pebbles', x, y);
  else if (n < 0.045) add('ruin', x, y);
  else if (n < 0.07) add(n3 < 0.5 ? 'bush' : 'fern', x, y);
  else if (n < 0.078) add('log', x, y);
}

// Fences and tombs of a graveyard. The blocked tiles say where they stand.
function yard(add, isBlocked, x, y) {
  if (!isBlocked(x, y)) {
    if (hash(x, y) > 0.965 && roadMetrics(x, y, 0).signed > 0.4) add('candles', x, y);
    return;
  }
  const hasL = isBlocked(x - 1, y), hasR = isBlocked(x + 1, y);
  const hasU = isBlocked(x, y - 1), hasD = isBlocked(x, y + 1);
  if ((hasL || hasR) && (hasU || hasD)) add('fence_post', x, y);
  else if (hasL || hasR) add(hasL && hasR ? 'fence_x' : 'fence_post', x, y);
  else if (hasU || hasD) add(hasU && hasD ? 'fence_y' : 'fence_post', x, y);
  else add('tomb', x, y);
}

// Species mix for lush forest clumps
const forestTrees = ['tree', 'pine', 'tree', 'pine', 'fir', 'birch', 'autumn', 'sapling', 'willow'];
function forest(add, map, isBlocked, x, y) {
  const n = hash(x, y), n2 = hash(y + 13, x + 29), n3 = hash(x + 71, y + 43);
  if (map[y][x] === '#') {
    // Solid groves, boulders and ruins
    const cluster = ((x >> 2) * 31 + (y >> 2) * 17) & 7;
    if (cluster === 1 && n2 < 0.55) add('rock', x, y);
    else if (cluster === 4 && n2 < 0.45) add('ruin', x, y);
    else if (cluster === 6 && n2 < 0.35) add('log', x, y);
    else add(forestTrees[Math.floor(n2 * forestTrees.length)], x, y);
    return;
  }
  const rm = roadMetrics(x, y, 0);
  // Keep roads, entrances and monster hubs clear
  if (rm.signed < 0.55 || nearClearHub(x, y)) return;
  // Clumped groves, thinner near paths and denser in the deep woods
  const grove = vnoise(x, y, 3.6), nearPath = rm.signed < 1.65;
  const trees = nearPath ? 0.045 : grove > 0.52 ? 0.21 : 0.065;
  if (n < trees) add(nearPath && n3 < 0.45 ? 'sapling' : forestTrees[Math.floor(n2 * forestTrees.length)], x, y);
  else if (n < trees + (grove > 0.46 ? 0.085 : 0.035)) {
    if (n3 < 0.34) add('bush', x, y);
    else if (n3 < 0.62) add('fern', x, y);
    else if (n3 < 0.80) add('mushroom', x, y);
    else if (n3 < 0.92) add('pebbles', x, y);
    else if (!nearPath) add('log', x, y);
  }
}

const FILL = {home: forest, grave: deadwood, castle: bailey, swamp: wilds, frost: wilds};

// Everything that stands on the map. The places come first, hand-placed in the map file,
// and the wild growth fills what is left.
export function landscape(map, iso, {id = 'home', land, look = [], stones = [], fires = [], tents = [], decor = [], spawn, destinations = [], clear = []} = {}) {
  const open = [...stones, ...fires], fill = FILL[land || id];
  hubs = [...clear, ...[spawn, ...stones, ...destinations].filter(Boolean).map(p => [p.x, p.y, 2.2])];
  const result = [];
  const H = map.length;
  const W = map[0]?.length || 0;
  const isBlocked = (x, y) => x >= 0 && y >= 0 && x < W && y < H && map[y][x] === '#';
  const placed = new Set();

  function add(kind, x, y, seed = x * 157 + y) {
    const key = x + ',' + y;
    if (placed.has(key)) return;
    placed.add(key);
    const p = iso(x, y);
    result.push({...p, kind, seed, depth: p.y});
  }

  for (const s of stones) add('waystone', s.x, s.y, 0);
  for (const f of fires) add('campfire', f.x, f.y, 0);
  for (const s of tents) add('tent', s.x, s.y, 0);
  for (const [kind, x, y, seed] of decor) if (kind) add(kind, x, y, seed); else placed.add(x + ',' + y);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const ground = look[y]?.[x];
      if (ground === 'c' || id === 'home' && x >= 8 && x <= 24 && y >= 8 && y <= 24) continue;
      if (ground === '~') {
        // Open water carries leaves, and reeds stand where it is shallow.
        const n = hash(x + 5, y + 61);
        if (id !== 'frost' && near4.some(([a, b]) => look[y + b]?.[x + a] !== '~')) { if (n < 0.24) add('reeds', x, y); }
        else if ((id === 'home' || id === 'swamp') && n < 0.06) add('lilypad', x, y);
        continue;
      }
      if (ground === 'y') yard(add, isBlocked, x, y);
      else if (ground === 'p' && !isBlocked(x, y)) { if (hash(x + 3, y + 9) < 0.03) add('pebbles', x, y); }
      else fill(add, map, isBlocked, x, y, open);
    }
  }
  return result;
}

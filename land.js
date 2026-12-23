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

// Main dirt road network in tile coordinates: village -> forest, graveyard, castle.
const ROAD_SEGS = [
  // East road from village plaza -> 東境林地 (32,16) -> curving toward castle north gate (48,40)
  [16, 16, 25, 16, 1.32],
  [25, 16, 33, 16, 1.15],
  [33, 16, 41, 18, 1.02],
  [41, 18, 46, 26, 0.96],
  [46, 26, 48, 39, 1.05],
  // Southeast branch -> 荒塚墓園 north entrance (36,37)-(36,38) -> interior -> castle west gates
  [23, 22, 30, 31, 1.02],
  [30, 31, 36, 37, 1.02],
  [36, 37, 36, 46, 0.90],
  [26, 42, 38, 42, 0.86],
  [36, 46, 39, 50, 0.92],
  [39, 50, 41, 52, 0.92],
  // South village road -> southern forest & connecting east to graveyard west gate
  [16, 16, 16, 26, 1.24],
  [16, 26, 16, 38, 0.98],
  [16, 38, 26, 42, 0.90],
  // North and west trails fading out from village
  [16, 16, 16, 6, 1.04],
  [16, 16, 6, 16, 1.04],
];

function roadMetrics(tx, ty, wobble) {
  let bestSigned = 99;
  let bestCenter = 99;
  for (let i = 0; i < ROAD_SEGS.length; i++) {
    const s = ROAD_SEGS[i];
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

  const dVillage = Math.hypot(tx - 16, ty - 16);
  const village = 1 - smoothstep(7.5, 13.5, dVillage + (n1 - 0.5) * 1.8);

  const gx = Math.max(0, 29.5 - tx, tx - 41.5);
  const gy = Math.max(0, 37.5 - ty, ty - 46.5);
  const grave = 1 - smoothstep(0.2, 3.6, Math.hypot(gx, gy) + (n1 - 0.5) * 1.5);

  const cx = Math.max(0, 39.2 - tx);
  const cy = Math.max(0, 39.2 - ty);
  const castle = 1 - smoothstep(0.0, 2.8, Math.hypot(cx, cy) + (n2 - 0.5) * 0.8);

  const forest = clamp01((1 - village) * (1 - grave * 0.85) * smoothstep(0.24, 0.76, n1 * 0.62 + n2 * 0.38));

  const rm = roadMetrics(tx, ty, wobble);
  const road = rm.road * (1 - castle * 0.65);
  const rut = rm.rut * (1 - village * 0.7) * (1 - castle * 0.8);

  const canopy = smoothstep(0.35, 0.78, vnoise(tx + 11, ty + 29, 4.0)) * (1 - village * 0.75) * (1 - road * 0.75);
  const puddleNoise = vnoise(tx - 43, ty + 51, 3.4);
  const puddle = smoothstep(0.79, 0.89, puddleNoise) * (1 - village) * (1 - road) * (1 - castle);

  return {village, grave, castle, forest, road, rut, canopy, puddle};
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

let groundPixels = null;
function getGroundPixels() {
  return groundPixels ??= buildFallbackAtlas();
}

async function loadGroundPixels() {
  try {
    if (typeof fetch !== 'function' || typeof createImageBitmap !== 'function') return false;
    const res = await fetch(GROUND_URL);
    if (!res.ok) return false;
    const bmp = await createImageBitmap(await res.blob());
    const c = surface(TEX_SIZE * 2, TEX_SIZE * 2);
    const ctx = c.getContext('2d');
    ctx.drawImage(bmp, 0, 0, TEX_SIZE * 2, TEX_SIZE * 2);
    bmp.close?.();
    groundPixels = ctx.getImageData(0, 0, TEX_SIZE * 2, TEX_SIZE * 2).data;
    return true;
  } catch {
    return false;
  }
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
    if (Math.hypot(tx - 16, ty - 16) < 7.2) continue;
    const b = sampleBiome(tx, ty);
    if (b.castle > 0.62) continue;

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

function patch(i, j, square) {
  const canvas = surface(BUF, BUF);
  const c = canvas.getContext('2d');
  const left = i * SIDE - 1, top = j * SIDE - 1;
  const image = c.createImageData(BUF, BUF);
  const d = image.data;
  const tex = getGroundPixels();
  const atlasW = TEX_SIZE * 2;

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
    }
  }

  fillWrapLUT(uLUT, left);
  fillWrapLUT(u2LUT, left + 227);
  fillWrapLUT(vLUT, top);
  fillWrapLUT(v2LUT, top + 163);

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

  if (left < 360 && left + BUF > -360 && top < 960 && top + BUF > 580) {
    c.drawImage(square, -355 - left, 588 - top);
  }
  return canvas;
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  const square = plaza();
  loadGroundPixels().then(loaded => {
    if (loaded) self.postMessage({ready: true});
  });
  self.onmessage = ({data: [i, j]}) => {
    const image = patch(i, j, square).transferToImageBitmap();
    self.postMessage(image, [image]);
  };
}

export function createLand() {
  const cache = new Map();
  let square, waiting = 0;
  const draw = (i, j) => patch(i, j, square ??= plaza());
  const defer = window.requestIdleCallback?.bind(window) ?? (fn => setTimeout(fn, 24));
  let worker, active, bounds, queue = [], wanted = new Set(), gen = 0;

  function refreshAll() {
    gen++;
    for (const [, image] of cache) image.close?.();
    cache.clear();
    queue = [];
    bounds = null;
  }

  function fallback() {
    worker?.terminate();
    worker = null;
    if (active) queue.unshift(active);
    active = null;
  }

  if (typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && OffscreenCanvas.prototype.transferToImageBitmap) {
    try {
      worker = new Worker(import.meta.url, {type: 'module'});
      worker.onerror = worker.onmessageerror = fallback;
      worker.onmessage = ({data}) => {
        if (data && data.ready) {
          refreshAll();
          prefetch();
          return;
        }
        if (active && active.gen === gen && wanted.has(active.key) && !cache.has(active.key)) {
          cache.set(active.key, data);
        } else {
          data.close?.();
        }
        active = null;
        prefetch();
      };
    } catch {
      fallback();
    }
  }

  loadGroundPixels().then(loaded => {
    if (loaded) {
      refreshAll();
      prefetch();
    }
  });

  function prefetch() {
    if (active || document.hidden) return;
    while (queue.length) {
      const job = queue.shift();
      if (cache.has(job.key)) continue;
      job.gen = gen;
      active = job;
      if (worker) worker.postMessage([job.i, job.j]);
      else defer(() => {
        if (job.gen === gen && wanted.has(job.key) && !cache.has(job.key)) cache.set(job.key, draw(job.i, job.j));
        active = null;
      }, {timeout: 150});
      break;
    }
  }

  return function paint(c, x, y, w, h) {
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
          if (cache.has(key) || key === active?.key) continue;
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
    terrain.missing = worker && gaps.length > 2 && performance.now() - (waiting ||= performance.now()) < 4000 ? gaps.length : 0;
    if (!terrain.missing) {
      for (const [i, j] of gaps) cache.set(i + ':' + j, draw(i, j));
    }
    prefetch();
    for (let j = top; j <= bottom; j++) {
      for (let i = left; i <= right; i++) {
        const image = cache.get(i + ':' + j);
        if (image) c.drawImage(image, 1, 1, SIDE, SIDE, i * SIDE, j * SIDE, SIDE + 0.5, SIDE + 0.5);
      }
    }
  };
}

// Keep key spawn & teleport hubs clear of tall trees so gameplay stays readable.
const CLEAR_HUBS = [
  [16, 16, 6.2], // village plaza
  [32, 16, 2.2], // 東境林地 teleport
  [36, 37, 2.2], // 荒塚墓園 teleport
  [48, 40, 2.6], // castle north gate
  [40, 50, 2.2], [40, 52, 2.2], // castle west gates
  [28, 16, 1.4], [30, 20, 1.4], [36, 16, 1.4], [44, 16, 1.4],
  [48, 24, 1.4], [52, 30, 1.4], [24, 32, 1.4], [16, 36, 1.4],
  [16, 44, 1.4], [10, 48, 1.4], [20, 52, 1.4], [32, 52, 1.4],
];

function nearClearHub(x, y) {
  for (let i = 0; i < CLEAR_HUBS.length; i++) {
    const h = CLEAR_HUBS[i];
    if (Math.hypot(x - h[0], y - h[1]) < h[2]) return true;
  }
  return false;
}

export function landscape(map, iso) {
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

  // Curated 海島村 village layout + rich woodland framing around the village edge
  for (const [kind, x, y] of [
    ['house', 10, 15], ['house', 15, 10], ['house', 11, 20], ['house', 20, 11],
    ['house', 22, 15], ['house', 16, 23], ['stall', 12, 15], ['well', 13, 12],
    ['stall', 18, 13], ['crate', 19, 14], ['crate', 14, 12], ['crate', 19, 17],
    ['tree', 11, 14], ['birch', 13, 20], ['autumn', 19, 10], ['tree', 10, 19],
    ['pine', 17, 11], ['willow', 18, 22], ['tree', 21, 14], ['tree', 10, 12],
    ['crate', 14, 20], ['ruin', 9, 16], ['sapling', 16, 21], ['ruin', 22, 17],
    ['tree', 13, 9], ['well', 23, 23],
    // Village edge woodland framing (matching & enriching original village edge canopy)
    ['tree', 21, 22], ['pine', 24, 21], ['tree', 25, 23], ['birch', 25, 19],
    ['autumn', 24, 12], ['pine', 25, 14], ['sapling', 20, 24], ['tree', 26, 21],
    ['bush', 12, 11], ['bush', 21, 19], ['bush', 12, 22], ['bush', 22, 24],
    ['bush', 24, 20], ['fern', 22, 21],
    // Single intentional roadside supply stack right outside village east gate
    ['crate', 25, 17],
  ]) add(kind, x, y);

  // Curated interior graveyard monuments on the 6 blocked interior '#' tiles (keep!)
  const graveInterior = new Map([
    ['34,41', ['mausoleum', 0]],
    ['36,41', ['tomb', 0]],
    ['38,41', ['tomb', 1]],
    ['34,44', ['tomb', 2]],
    ['36,44', ['deadtree', 0]],
    ['38,44', ['mausoleum', 1]],
  ]);

  // Curated open graves & candle clusters on off-path walkable graveyard tiles (keep!)
  for (const [kind, x, y, sd] of [
    ['open_grave', 32, 40, 0],
    ['open_grave', 37, 43, 1],
    ['open_grave', 33, 45, 0],
    ['candles', 35, 41, 1],
    ['candles', 37, 44, 2],
    ['candles', 31, 41, 3],
    ['candles', 35, 39, 4],
  ]) {
    if (!isBlocked(x, y)) add(kind, x, y, sd);
  }

  // Species mix for 東境林地 lush forest clumps
  const forestTrees = ['tree', 'pine', 'tree', 'pine', 'fir', 'birch', 'autumn', 'sapling', 'willow'];

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if ((x >= 8 && x <= 24 && y >= 8 && y <= 24) || (x >= 40 && y >= 40)) continue;
      const blocked = map[y][x] === '#';
      const border = x === 0 || y === 0 || x === W - 1 || y === H - 1;
      const grave = x >= 29 && x <= 43 && y >= 37 && y <= 47;
      const n = hash(x, y);
      const n2 = hash(y + 13, x + 29);
      const n3 = hash(x + 71, y + 43);

      if (blocked) {
        if (border) {
          const kinds = ['tree', 'pine', 'fir', 'birch', 'autumn', 'willow', 'rock'];
          add(kinds[Math.floor(n2 * kinds.length)], x, y);
        } else if (grave) {
          const special = graveInterior.get(`${x},${y}`);
          if (special) {
            add(special[0], x, y, special[1]);
          } else {
            const hasL = isBlocked(x - 1, y), hasR = isBlocked(x + 1, y);
            const hasU = isBlocked(x, y - 1), hasD = isBlocked(x, y + 1);
            const horiz = hasL || hasR;
            const vert = hasU || hasD;

            if ((x === 35 && y === 38) || (x === 30 && y === 41) || (x === 35 && y === 46)) {
              add('grave_lantern', x, y);
            } else if ((x === 30 && y === 38) || (x === 42 && y === 38) || (x === 30 && y === 46)) {
              add(x === 30 && y === 38 ? 'fence_post' : 'deadtree', x, y);
            } else if (horiz && vert) {
              add('fence_post', x, y);
            } else if (horiz) {
              if (!hasL || !hasR) add('fence_post', x, y);
              else if (x === 39 && y === 38) add('tomb', x, y, 3);
              else add('fence_x', x, y);
            } else if (vert) {
              if (!hasU || !hasD) add('fence_post', x, y);
              else add('fence_y', x, y);
            } else {
              add('tomb', x, y);
            }
          }
        } else {
          // Forest blocked '#' clusters -> unmistakable solid groves, boulders & ruins
          const cluster = ((x >> 2) * 31 + (y >> 2) * 17) & 7;
          if (cluster === 1 && n2 < 0.55) add('rock', x, y);
          else if (cluster === 4 && n2 < 0.45) add('ruin', x, y);
          else if (cluster === 6 && n2 < 0.35) add('log', x, y);
          else add(forestTrees[Math.floor(n2 * forestTrees.length)], x, y);
        }
      } else {
        const rm = roadMetrics(x, y, 0);
        // Keep roads, village/graveyard/castle entrances, and monster hubs clear
        if (rm.signed < 0.55 || nearClearHub(x, y)) continue;
        if (x >= 38 && y >= 38) continue;

        if (grave) {
          if (n > 0.968 && y !== 38 && y !== 46 && x !== 30) {
            add('candles', x, y);
          }
        } else {
          // Lush clumped woodland groves in 東境林地 (thinner near paths, denser in deep woods)
          const grove = vnoise(x, y, 3.6);
          const nearPath = rm.signed < 1.65;
          const treeThresh = nearPath ? 0.045 : grove > 0.52 ? 0.21 : 0.065;

          if (n < treeThresh) {
            // Pick diverse woodland species & sizes (pines, oaks, birches, autumn elms, saplings, willows)
            const kind = nearPath && n3 < 0.45
              ? 'sapling'
              : forestTrees[Math.floor(n2 * forestTrees.length)];
            add(kind, x, y);
          } else if (n < treeThresh + (grove > 0.46 ? 0.085 : 0.035)) {
            // Forest undergrowth around tree clumps (bushes, ferns, mushrooms, fallen logs, pebbles)
            if (n3 < 0.34) add('bush', x, y);
            else if (n3 < 0.62) add('fern', x, y);
            else if (n3 < 0.80) add('mushroom', x, y);
            else if (n3 < 0.92) add('pebbles', x, y);
            else if (!nearPath) add('log', x, y);
          }
        }
      }
    }
  }

  return result;
}

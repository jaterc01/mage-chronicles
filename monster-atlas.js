// Pre-rendered 2:1 isometric monster and beast sprite atlases (WebP).
// Sheets load one by one via relative module URLs (old sheets first, then beasts).
// Variant looks are recoloured once per sheet at load time (no extra image files).
import {MONSTER_ATLAS} from './monster-atlas-data.js';
import {BEAST_ATLAS} from './beast-atlas-data.js';
import {LANDS_ATLAS} from './lands-atlas-data.js';

const OLD_COUNT = MONSTER_ATLAS.sheets.length;
const sheets = [...MONSTER_ATLAS.sheets, ...BEAST_ATLAS.sheets, ...LANDS_ATLAS.sheets];
const monsters = {...MONSTER_ATLAS.monsters};
for (const [k, v] of Object.entries(BEAST_ATLAS.monsters)) {
  monsters[k] = {...v, s: v.s + OLD_COUNT};
}
for (const [k, v] of Object.entries(LANDS_ATLAS.monsters)) {
  monsters[k] = {...v, s: v.s + OLD_COUNT + BEAST_ATLAS.sheets.length};
}

const images = new Array(sheets.length).fill(null);
const states = new Array(sheets.length).fill(0); // 0=idle, 1=loading, 2=ready, -1=failed
const variantSheets = Object.create(null); // look -> {img, ox, oy}
const listeners = new Set();

// Derived looks built from a base model with optional load-time recolouring and scale.
export const LOOKS = {
  wolf:   {base: 'wolf',   scale: 1.0,  beast: true},
  spider: {base: 'spider', scale: 1.0,  beast: true},
  wraith: {base: 'wraith', scale: 1.0,  beast: true},
  golem:  {base: 'golem',  scale: 1.0,  beast: true},
  drake:  {base: 'drake',  scale: 1.0,  beast: true},
  hound:  {base: 'wolf',   scale: 1.0,  beast: true, recolor: 'hound'},
  alpha:  {base: 'wolf',   scale: 1.35, beast: true, recolor: 'alpha'},
  matron: {base: 'spider', scale: 1.4,  beast: true, recolor: 'matron'},
  rime:   {base: 'golem',  scale: 1.0,  beast: true, recolor: 'rime'},
  knight: {base: 'warden', scale: 1.0,  beast: false},
  guard:  {base: 'pet',    scale: 1.0,  beast: false},
  gator:    {base: 'gator',     scale: 1.0,  beast: true},
  sporeling:{base: 'sporeling', scale: 1.0,  beast: true},
  sporelet: {base: 'sporeling', scale: 0.6,  beast: true},
  mite:     {base: 'mite',      scale: 1.0,  beast: true},
  yeti:     {base: 'yeti',      scale: 1.0,  beast: true},
  witch:    {base: 'witch',     scale: 1.0,  beast: true},
  treant:   {base: 'treant',    scale: 1.0,  beast: true},
  rootking: {base: 'treant',    scale: 1.3,  beast: true, recolor: 'rootking'},
  sexton:   {base: 'wraith',    scale: 1.45, beast: true},
  marshal:  {base: 'warden',    scale: 1.25, beast: false},
  jailer:   {base: 'golem',     scale: 1.4,  beast: true},
  brood:    {base: 'gator',     scale: 1.45, beast: true},
  oracle:   {base: 'witch',     scale: 1.35, beast: true},
  wyrm:     {base: 'drake',     scale: 1.5,  beast: true, recolor: 'wyrm'},
};

// Optional tint washes keyed by dye for common monsters (default dye stays unmodified).
const VARIANTS = {
  skeleton: {def: 0, tints: [null, '#7a3324', '#2b5c4d']},
  archer:   {def: 1, tints: ['#23386b', null, '#2c5e3a']},
  zombie:   {def: 0, tints: [null, '#4b6b8f', '#6e2c2e']},
  ghoul:    {def: 0, tints: [null, '#241d30', '#7d2820']},
  slime:    {def: 0, tints: [null, '#7b35a8', '#b8881f']},
};

const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const clamp255 = v => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
const lerp = (a, b, t) => a + (b - a) * t;
const softLight = (b, s) => s <= 0.5
  ? b - (1 - 2 * s) * b * (1 - b)
  : b + (2 * s - 1) * ((b <= 0.25 ? ((16 * b - 12) * b + 4) * b : Math.sqrt(b)) - b);

// Single-pass pixel recolour keeping base shading, dark ink, highlights, eyes and glowing accents.
export function recolorPixel(mode, r, g, b) {
  const rf = r / 255, gf = g / 255, bf = b / 255;
  const lum = 0.299 * rf + 0.587 * gf + 0.114 * bf;
  // Preserve crisp dark outline & deep crease shadows.
  if (lum < 0.11) return [r, g, b];

  if (mode === 'hound') {
    // Keep glowing amber eyes and crimson tongue; boost ember warmth on eyes.
    if (r > 170 && g > 130 && r - b > 60) {
      return [255, clamp255(g * 0.78 + 18), clamp255(b * 0.25)];
    }
    if (r > g + 30 && r > b + 30) return [r, g, b];

    // Nearly black body fur (lum < 0.50), dark red mane on brighter ruff/highlights, warm ember rim on peaks.
    const maneW = clamp01((lum - 0.48) / 0.22);
    const emberW = clamp01((lum - 0.72) / 0.22);
    // Nearly black charcoal-soot coat keeping fur folds readable.
    const bR = rf * 0.34 + 0.016, bG = gf * 0.26 + 0.010, bB = bf * 0.28 + 0.012;
    // Deep dark crimson-red mane (blended ~60% soft-light/multiply keeping strand detail).
    const mR = lerp(rf * 0.76, softLight(rf, 0.76) * 0.88, 0.60);
    const mG = lerp(gf * 0.16, softLight(gf, 0.12) * 0.36, 0.60);
    const mB = lerp(bf * 0.15, softLight(bf, 0.10) * 0.34, 0.60);
    let oR = lerp(bR, mR, maneW);
    let oG = lerp(bG, mG, maneW);
    let oB = lerp(bB, mB, maneW);
    // Fiery ember glow on highest lit ruff tips & edges.
    oR = lerp(oR, Math.min(1, oR * 1.12 + 0.44), emberW * 0.78);
    oG = lerp(oG, oG * 0.90 + 0.22, emberW * 0.70);
    oB = lerp(oB, oB * 0.45 + 0.02, emberW * 0.60);
    return [clamp255(oR * 255), clamp255(oG * 255), clamp255(oB * 255)];
  }

  if (mode === 'alpha') {
    // Keep glowing amber eyes and crimson tongue.
    if (r > 170 && g > 130 && r - b > 60) return [r, g, b];
    if (r > g + 30 && r > b + 30) return [r, g, b];

    // Keep dark muzzle, nose, paws & back shadows clearly dark; shift mid/light coat to pale silver-blue.
    const darkKeep = clamp01((0.30 - lum) / 0.16);
    const coatLift = clamp01((lum - 0.26) / 0.32);
    const hiLift = clamp01((lum - 0.62) / 0.30);
    // Blend 58% cool silver-blue multiply/soft-light onto midtones & ruff.
    const sR = lerp(rf, softLight(rf, 0.64) * 0.92, 0.56) + coatLift * 0.12 + hiLift * 0.10;
    const sG = lerp(gf, softLight(gf, 0.78) * 0.98, 0.58) + coatLift * 0.16 + hiLift * 0.10;
    const sB = lerp(bf, softLight(bf, 0.94) * 1.06, 0.62) + coatLift * 0.22 + hiLift * 0.10;
    // Cool dark charcoal-slate for muzzle, paws, and deep shadows.
    const dR = rf * 0.82, dG = gf * 0.90, dB = Math.min(1, bf * 1.06 + 0.02);
    return [
      clamp255(lerp(sR, dR, darkKeep) * 255),
      clamp255(lerp(sG, dG, darkKeep) * 255),
      clamp255(lerp(sB, dB, darkKeep) * 255),
    ];
  }

  if (mode === 'matron') {
    // Keep glowing spider eyes vivid.
    if (g > 185 && r > 160 && g - b > 65) return [r, g, b];

    // Separate green carapace body (g > r && g - b > 10) from brown legs and pale markings.
    const greenness = clamp01((g - r - 1) / 8) * clamp01((g - b - 9) / 16);
    const bodyW = greenness * clamp01((0.66 - lum) / 0.14);

    // Dark royal violet body (55-65% shaded blend keeping specular carapace sheen & crevices).
    const vR = lerp(lum * 0.58, softLight(lum, 0.44) * 0.78 + 0.05, 0.60);
    const vG = lerp(lum * 0.24, softLight(lum, 0.14) * 0.40 + 0.01, 0.62);
    const vB = lerp(lum * 0.78, softLight(lum, 0.68) * 1.05 + 0.08, 0.62);

    // Bone-white legs & abdomen chevron markings with cool bone-grey 3D shading.
    const legCurve = Math.pow(clamp01(lum * 1.28), 0.72);
    const bR = clamp01(0.14 + legCurve * 0.84);
    const bG = clamp01(0.12 + legCurve * 0.80);
    const bB = clamp01(0.14 + legCurve * 0.74);

    return [
      clamp255(lerp(bR, vR, bodyW) * 255),
      clamp255(lerp(bG, vG, bodyW) * 255),
      clamp255(lerp(bB, vB, bodyW) * 255),
    ];
  }

  if (mode === 'wyrm') {
    // A dragon of old ice: slate scales, pale blue ridges, cold fire where the ember glow was.
    const hot = clamp01((r - b - 60) / 90) * clamp01((lum - 0.42) / 0.2);
    const l = Math.pow(lum, 0.86);
    const edge = clamp01((lum - 0.55) / 0.3);
    return [
      clamp255(lerp(l * 0.42 + 0.02 + edge * 0.34, 0.55, hot) * 255),
      clamp255(lerp(l * 0.74 + 0.05 + edge * 0.24, 0.95, hot) * 255),
      clamp255(lerp(l * 1.02 + 0.13 + edge * 0.10, 1.0, hot) * 255),
    ];
  }

  if (mode === 'rootking') {
    // The old king: black wood, blood red moss and golden leaves.
    const green = clamp01((g - Math.max(r, b) + 6) / 26);
    const glow = clamp01((Math.min(g, b) - r - 50) / 60);
    const gold = clamp01((lum - 0.42) / 0.3);
    return [
      clamp255(lerp(lerp(rf * 0.62, lum * 1.25 + 0.14 + gold * 0.2, green), 1.0, glow) * 255),
      clamp255(lerp(lerp(gf * 0.54, lum * 0.34 + gold * 0.46, green), 0.55, glow) * 255),
      clamp255(lerp(lerp(bf * 0.64, lum * 0.22, green), 0.2, glow) * 255),
    ];
  }

  if (mode === 'rime') {
    // 1) Glowing amber cracks & eyes (warm r >= g - 4, high r - b) -> blazing bright ice-cyan!
    const warmAmber = clamp01((r - g + 14) / 10);
    const glowW = warmAmber * clamp01((r - b - 60) / 38) * clamp01((r - 160) / 50);
    if (glowW > 0.02) {
      const hot = clamp01((lum - 0.64) / 0.34);
      const cR = lerp(0.05, 0.46, hot);
      const cG = lerp(0.88, 1.00, hot);
      const cB = 1.00;
      if (glowW >= 0.95) return [clamp255(cR * 255), clamp255(cG * 255), clamp255(cB * 255)];
      const rock = recolorRimeRock(rf, gf, bf, lum, 0);
      return [
        clamp255(lerp(rock[0], cR, glowW) * 255),
        clamp255(lerp(rock[1], cG, glowW) * 255),
        clamp255(lerp(rock[2], cB, glowW) * 255),
      ];
    }
    // 2) Upward moss on boulders -> crisp white frost on top; 3) Granite -> grey-blue rock.
    const mossW = clamp01((g - r - 1) / 8) * clamp01((g - b - 10) / 18);
    const out = recolorRimeRock(rf, gf, bf, lum, mossW);
    return [clamp255(out[0] * 255), clamp255(out[1] * 255), clamp255(out[2] * 255)];
  }

  return [r, g, b];
}

function recolorRimeRock(rf, gf, bf, lum, mossW) {
  // Grey-blue granite (blended ~58% preserving bright chipped rock highlights & dark facets).
  const rR = lerp(rf, softLight(rf, 0.38) * 0.82, 0.58);
  const rG = lerp(gf, softLight(gf, 0.56) * 0.94, 0.58);
  const rB = lerp(bf, softLight(bf, 0.78) * 1.12, 0.62);
  // Crisp white-blue snow/frost cap where moss sits on top of boulders.
  const frostL = clamp01(0.56 + lum * 0.52);
  const fR = frostL * 0.92;
  const fG = frostL * 0.97;
  const fB = Math.min(1, frostL * 1.04);
  return [lerp(rR, fR, mossW), lerp(rG, fG, mossW), lerp(rB, fB, mossW)];
}

const breathe = () => new Promise(r => setTimeout(r, 4));

// Recolouring takes about a second in all. It works in short turns, or the game would stand still.
async function buildVariantSheet(art, baseSpec, mode) {
  if (typeof document === 'undefined') return null;
  let minX = art.width, minY = art.height, maxX = 0, maxY = 0;
  const boxes = [];
  for (const dirFrames of Object.values(baseSpec.f)) {
    for (const list of Object.values(dirFrames)) {
      for (const box of list) {
        boxes.push(box);
        if (box[0] < minX) minX = box[0];
        if (box[1] < minY) minY = box[1];
        if (box[0] + box[2] > maxX) maxX = box[0] + box[2];
        if (box[1] + box[3] > maxY) maxY = box[1] + box[3];
      }
    }
  }
  const w = Math.max(1, maxX - minX), h = Math.max(1, maxY - minY);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  // Kept in plain memory: every strip is read back once.
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  let until = performance.now() + 5;
  // Copy and recolour only this base monster's frames, a few rows at a time.
  for (const [sx, sy, sw, sh] of boxes) {
    for (let row = 0; row < sh; row += 16) {
      if (performance.now() > until) { await breathe(); until = performance.now() + 5; }
      const rows = Math.min(16, sh - row), x = sx - minX, y = sy - minY + row;
      ctx.drawImage(art, sx, sy + row, sw, rows, x, y, sw, rows);
      const strip = ctx.getImageData(x, y, sw, rows), d = strip.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] === 0) continue;
        const [nr, ng, nb] = recolorPixel(mode, d[i], d[i + 1], d[i + 2]);
        d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
      }
      ctx.putImageData(strip, x, y);
    }
  }
  return {img: await createImageBitmap(canvas), ox: minX, oy: minY};
}

export function resolveLook(kind, role = '') {
  const key = kind === 'ghoul' && role === 'warden' ? 'warden' : kind;
  const entry = LOOKS[key];
  const base = entry ? entry.base : key;
  const spec = monsters[base];
  return spec ? {key, base, spec, scale: entry?.scale || 1, recolor: entry?.recolor || null, beast: !!entry?.beast} : null;
}

export function isBeastLook(key) {
  return !!LOOKS[key];
}

export function isMonsterAtlasReady(key) {
  const info = resolveLook(key);
  if (!info) return false;
  const idx = info.spec.s;
  if (states[idx] === 0) loadSheet(idx);
  return states[idx] === 2;
}

export function onMonsterAtlasReady(fn) {
  listeners.add(fn);
}

let wanted = null;
function loadSheet(idx) {
  if (states[idx] !== 0 || typeof createImageBitmap === 'undefined') return;
  states[idx] = 1;
  // Unpack the picture off the main thread. Drawing a fresh file would stop the game.
  fetch(new URL('./' + sheets[idx], import.meta.url))
    .then(r => { if (!r.ok) throw Error(r.status); return r.blob(); })
    .then(createImageBitmap)
    .then(async art => {
      images[idx] = art;
      // Single load-time recolour pass for every derived variant stored on this sheet.
      for (const [look, entry] of Object.entries(LOOKS)) {
        if (entry.recolor && monsters[entry.base]?.s === idx) {
          variantSheets[look] = await buildVariantSheet(art, monsters[entry.base], entry.recolor);
        }
      }
      states[idx] = 2;
    }, () => { states[idx] = -1; })
    .then(() => { for (const fn of listeners) fn(idx); });
}

// Fetch every sheet while the player is still in the lobby, one after another.
// Old monster sheets load first; new beast sheets follow in the same queue.
// Only the looks of the open map are worth it, so name them. A sheet nobody needs is given back.
export function preloadMonsters(looks) {
  if (looks) {
    wanted = new Set(looks.map(k => resolveLook(k)?.spec.s));
    states.forEach((s, i) => {
      if (s !== 2 || wanted.has(i)) return;
      for (const [look, entry] of Object.entries(LOOKS)) if (monsters[entry.base]?.s === i) { variantSheets[look]?.img?.close?.(); delete variantSheets[look]; }
      images[i]?.close?.(); images[i] = null; states[i] = 0;
    });
  }
  const next = states.findIndex((s, i) => s === 0 && (!wanted || wanted.has(i)));
  if (next < 0 || typeof createImageBitmap === 'undefined') return;
  const more = () => { listeners.delete(more); setTimeout(() => preloadMonsters(), 60); };
  listeners.add(more);
  loadSheet(next);
}

function selectAction(phase, idle, attack, hurt) {
  if (hurt > 0) return ['hurt', hurt < 0.48 ? 0 : 1];
  if (attack > 0) {
    // Contact happens at 0.42 (frame 2); 0..0.42 winds up, 0.42..1 recovers.
    const f = attack < 0.20 ? 0 : attack < 0.36 ? 1 : attack < 0.49 ? 2
      : attack < 0.65 ? 3 : attack < 0.82 ? 4 : 5;
    return ['attack', f];
  }
  if (phase != null) {
    const norm = (((phase / (Math.PI * 2)) % 1) + 1) % 1;
    return ['walk', Math.floor(norm * 8) & 7];
  }
  return ['idle', idle > 0 ? 1 : 0];
}

// The sheets hold few frames, so nearby moments share one drawing. Null while the sheet is missing.
export function frameOf(key, role, phase, idle, attack, hurt) {
  const info = resolveLook(key, role);
  return info && states[info.spec.s] === 2 ? selectAction(phase, idle, attack, hurt).join('') : null;
}

function drawFrame(c, info, dir, act, fi, dye) {
  const sheetIdx = info.spec.s;
  if (states[sheetIdx] === 0) loadSheet(sheetIdx);
  if (states[sheetIdx] !== 2) return false;
  const img = images[sheetIdx];

  const dirFrames = info.spec.f[dir];
  const box = dirFrames?.[act]?.[fi];
  if (!box) return false;

  const [sx, sy, sw, sh, ax, ay] = box;
  const mult = info.scale / (info.spec.r || 2);
  const dx = -ax * mult, dy = -ay * mult, dw = sw * mult, dh = sh * mult;

  if (info.recolor && variantSheets[info.key]) {
    const v = variantSheets[info.key];
    c.drawImage(v.img, sx - v.ox, sy - v.oy, sw, sh, dx, dy, dw, dh);
  } else {
    c.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    // Subtle palette variation when a non-default dye is supplied for common monsters.
    const v = VARIANTS[info.key];
    if (v && dye != null && dye !== v.def) {
      const tint = v.tints[((dye | 0) % 3 + 3) % 3];
      if (tint) {
        c.save();
        c.globalCompositeOperation = 'source-atop';
        c.globalAlpha = 0.24;
        c.fillStyle = tint;
        c.fillRect(dx, dy, dw, dh);
        c.restore();
      }
    }
  }
  return true;
}

// Draw one monster sprite frame at the foot origin in world coordinates (canvas is 2x).
// Returns true if drawn from atlas, or false to fall back to procedural painting or silhouette.
export function paintMonsterAtlas(c, kind, dye, role, angle, phase, idle, attack, hurt) {
  const info = resolveLook(kind, role);
  if (!info) return false;
  const rawDir = ((Math.round(angle * 4 / Math.PI) % 8) + 8) % 8;
  const dir = rawDir > 2 && rawDir < 6 ? (12 - rawDir) % 8 : rawDir;
  const [act, fi] = selectAction(phase, idle, attack, hurt);
  return drawFrame(c, info, dir, act, fi, dye);
}

// Draw the pre-rendered "dead" frame for a beast look, mirrored for left-facing angles.
export function paintMonsterDead(c, look, angle) {
  const info = resolveLook(look);
  if (!info || !info.beast) return false;
  const rawDir = ((Math.round(angle * 4 / Math.PI) % 8) + 8) % 8;
  const flipped = rawDir > 2 && rawDir < 6;
  const dir = flipped ? (12 - rawDir) % 8 : rawDir;
  c.save();
  if (flipped) c.scale(-1, 1);
  const ok = drawFrame(c, info, dir, 'dead', 0, null);
  c.restore();
  return ok;
}

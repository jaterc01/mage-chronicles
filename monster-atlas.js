// Pre-rendered 2:1 isometric monster sprite atlases (2x resolution WebP).
// Sheets load one by one via relative module URLs. The drawn monsters stand in until ready.
import {MONSTER_ATLAS} from './monster-atlas-data.js';

const {sheets, monsters} = MONSTER_ATLAS;
const images = new Array(sheets.length).fill(null);
const states = new Array(sheets.length).fill(0); // 0=idle, 1=loading, 2=ready, -1=failed
const listeners = new Set();

// Optional tint washes keyed by dye for common monsters (default dye stays unmodified).
const VARIANTS = {
  skeleton: {def: 0, tints: [null, '#7a3324', '#2b5c4d']},
  archer:   {def: 1, tints: ['#23386b', null, '#2c5e3a']},
  zombie:   {def: 0, tints: [null, '#4b6b8f', '#6e2c2e']},
  ghoul:    {def: 0, tints: [null, '#241d30', '#7d2820']},
  slime:    {def: 0, tints: [null, '#7b35a8', '#b8881f']},
};

export function onMonsterAtlasReady(fn) {
  listeners.add(fn);
}

function loadSheet(idx) {
  if (states[idx] !== 0 || typeof createImageBitmap === 'undefined') return;
  states[idx] = 1;
  // Unpack the picture off the main thread. Drawing a fresh file would stop the game.
  fetch(new URL('./' + sheets[idx], import.meta.url))
    .then(r => { if (!r.ok) throw Error(r.status); return r.blob(); })
    .then(createImageBitmap)
    .then(art => { images[idx] = art; states[idx] = 2; }, () => { states[idx] = -1; })
    .then(() => { for (const fn of listeners) fn(idx); });
}

// Fetch every sheet while the player is still in the lobby, one after another.
// A monster must not change its looks when the player first meets it.
export function preloadMonsters() {
  const next = states.indexOf(0);
  if (next < 0 || typeof createImageBitmap === 'undefined') return;
  const more = () => { listeners.delete(more); setTimeout(preloadMonsters, 60); };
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

// Draw one monster sprite frame at the foot origin in world coordinates (canvas is 2x).
// Returns true if drawn from atlas, or false to fall back to procedural painting.
export function paintMonsterAtlas(c, kind, dye, role, angle, phase, idle, attack, hurt) {
  const key = kind === 'ghoul' && role === 'warden' ? 'warden' : kind;
  const spec = monsters[key];
  if (!spec) return false;
  const sheetIdx = spec.s;
  if (states[sheetIdx] === 0) loadSheet(sheetIdx);
  if (states[sheetIdx] !== 2) return false;
  const img = images[sheetIdx];

  const rawDir = ((Math.round(angle * 4 / Math.PI) % 8) + 8) % 8;
  const dir = rawDir > 2 && rawDir < 6 ? (12 - rawDir) % 8 : rawDir;
  const dirFrames = spec.f[dir];
  if (!dirFrames) return false;

  const [act, fi] = selectAction(phase, idle, attack, hurt);
  const box = dirFrames[act]?.[fi];
  if (!box) return false;

  const [sx, sy, sw, sh, ax, ay] = box;
  const inv = 1 / (spec.r || 2);
  const dx = -ax * inv, dy = -ay * inv, dw = sw * inv, dh = sh * inv;
  c.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);

  // Subtle palette variation when a non-default dye is supplied for common monsters.
  const v = VARIANTS[key];
  if (v && dye !== v.def) {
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
  return true;
}

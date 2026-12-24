// Combat and world sound bank for Mage Web (法師紀元).
// Pure event-to-cue mapping + mono 44.1 kHz audio sprite metadata (OGG Vorbis + MP3).

export const SOUNDS = Object.freeze({
  "hit.bone": ["snd-hit-bone-1", "snd-hit-bone-2", "snd-hit-bone-3"],
  "hit.flesh": ["snd-hit-flesh-1", "snd-hit-flesh-2", "snd-hit-flesh-3"],
  "hit.metal": ["snd-hit-metal-1", "snd-hit-metal-2", "snd-hit-metal-3"],
  "hit.slime": ["snd-hit-slime-1", "snd-hit-slime-2", "snd-hit-slime-3"],
  "impact.light": ["snd-impact-light-1", "snd-impact-light-2", "snd-impact-light-3"],
  "impact.fire": ["snd-impact-fire-1", "snd-impact-fire-2", "snd-impact-fire-3"],
  "impact.ice": ["snd-impact-ice-1", "snd-impact-ice-2", "snd-impact-ice-3"],
  "impact.turn": ["snd-impact-turn-1", "snd-impact-turn-2", "snd-impact-turn-3"],
  "cast.light": ["snd-cast-light-1", "snd-cast-light-2", "snd-cast-light-3"],
  "cast.fire": ["snd-cast-fire-1", "snd-cast-fire-2"],
  "cast.ice": ["snd-cast-ice-1", "snd-cast-ice-2"],
  "cast.turn": ["snd-cast-turn-1", "snd-cast-turn-2"],
  "cast.heal": ["snd-cast-heal-1", "snd-cast-heal-2"],
  "cast.summon": ["snd-cast-summon-1", "snd-cast-summon-2"],
  "death.bone": ["snd-death-bone-1", "snd-death-bone-2"],
  "death.flesh": ["snd-death-flesh-1", "snd-death-flesh-2"],
  "death.metal": ["snd-death-metal-1", "snd-death-metal-2"],
  "death.slime": ["snd-death-slime-1", "snd-death-slime-2"],
  "death.ice": ["snd-death-ice-1", "snd-death-ice-2"],
  "death.fire": ["snd-death-fire-1", "snd-death-fire-2"],
  "contact.bone": ["snd-contact-bone-1", "snd-contact-bone-2"],
  "contact.flesh": ["snd-contact-flesh-1", "snd-contact-flesh-2"],
  "contact.metal": ["snd-contact-metal-1", "snd-contact-metal-2"],
  "hurt": ["snd-hurt-1", "snd-hurt-2"],
  "miss": ["snd-miss-1", "snd-miss-2"],
  "loot.coin": ["snd-loot-coin-1", "snd-loot-coin-2"],
  "loot.item": ["snd-loot-item-1", "snd-loot-item-2"],
  "loot.sweep": ["snd-loot-sweep-1", "snd-loot-sweep-2"],
  "level": ["snd-level-1", "snd-level-2"],
  "potion": ["snd-potion-1", "snd-potion-2"],
  "step.grass": ["snd-step-grass-1", "snd-step-grass-2"],
  "step.stone": ["snd-step-stone-1", "snd-step-stone-2"],
});

export const BANK = Object.freeze({
  sampleRate: 44100,
  totalSec: 37.301,
  urls: Object.freeze({
    ogg: new URL('./snd-bank.ogg', import.meta.url).href,
    mp3: new URL('./snd-bank.mp3', import.meta.url).href,
  }),
  // Measured [startSec, durationSec] per format to account for codec framing/padding.
  offsets: Object.freeze({
    ogg: Object.freeze({
    "snd-hit-bone-1": [0.0, 0.2311],
    "snd-hit-bone-2": [0.3367, 0.22],
    "snd-hit-bone-3": [0.6627, 0.246],
    "snd-hit-flesh-1": [1.0147, 0.226],
    "snd-hit-flesh-2": [1.3468, 0.226],
    "snd-hit-flesh-3": [1.6788, 0.226],
    "snd-hit-metal-1": [2.0107, 0.345],
    "snd-hit-metal-2": [2.4617, 0.345],
    "snd-hit-metal-3": [2.9127, 0.345],
    "snd-hit-slime-1": [3.364, 0.258],
    "snd-hit-slime-2": [3.7277, 0.258],
    "snd-hit-slime-3": [4.0919, 0.2578],
    "snd-impact-light-1": [4.4554, 0.304],
    "snd-impact-light-2": [4.8653, 0.304],
    "snd-impact-light-3": [5.2754, 0.304],
    "snd-impact-fire-1": [5.6855, 0.554],
    "snd-impact-fire-2": [6.3454, 0.554],
    "snd-impact-fire-3": [7.0054, 0.554],
    "snd-impact-ice-1": [7.6655, 0.396],
    "snd-impact-ice-2": [8.1674, 0.396],
    "snd-impact-ice-3": [8.6694, 0.396],
    "snd-impact-turn-1": [9.1715, 0.804],
    "snd-impact-turn-2": [10.0817, 0.804],
    "snd-impact-turn-3": [10.9915, 0.804],
    "snd-cast-light-1": [11.9015, 0.314],
    "snd-cast-light-2": [12.3217, 0.314],
    "snd-cast-light-3": [12.7415, 0.3139],
    "snd-cast-fire-1": [13.1616, 0.444],
    "snd-cast-fire-2": [13.7116, 0.444],
    "snd-cast-ice-1": [14.2615, 0.388],
    "snd-cast-ice-2": [14.7554, 0.388],
    "snd-cast-turn-1": [15.2494, 0.544],
    "snd-cast-turn-2": [15.8995, 0.544],
    "snd-cast-heal-1": [16.5494, 0.6639],
    "snd-cast-heal-2": [17.3195, 0.6637],
    "snd-cast-summon-1": [18.0893, 0.7212],
    "snd-cast-summon-2": [18.9164, 0.722],
    "snd-death-bone-1": [19.7446, 0.6877],
    "snd-death-bone-2": [20.5383, 0.6348],
    "snd-death-flesh-1": [21.2788, 0.3724],
    "snd-death-flesh-2": [21.7572, 0.384],
    "snd-death-metal-1": [22.2473, 0.644],
    "snd-death-metal-2": [22.9973, 0.644],
    "snd-death-slime-1": [23.7471, 0.4538],
    "snd-death-slime-2": [24.307, 0.459],
    "snd-death-ice-1": [24.872, 0.5038],
    "snd-death-ice-2": [25.4816, 0.5369],
    "snd-death-fire-1": [26.1246, 0.577],
    "snd-death-fire-2": [26.8078, 0.5769],
    "snd-contact-bone-1": [27.4906, 0.114],
    "snd-contact-bone-2": [27.7108, 0.114],
    "snd-contact-flesh-1": [27.9306, 0.144],
    "snd-contact-flesh-2": [28.1807, 0.144],
    "snd-contact-metal-1": [28.4307, 0.144],
    "snd-contact-metal-2": [28.6806, 0.144],
    "snd-hurt-1": [28.9309, 0.314],
    "snd-hurt-2": [29.3508, 0.314],
    "snd-miss-1": [29.7709, 0.097],
    "snd-miss-2": [29.9739, 0.1155],
    "snd-loot-coin-1": [30.1954, 0.288],
    "snd-loot-coin-2": [30.5895, 0.288],
    "snd-loot-item-1": [30.9832, 0.292],
    "snd-loot-item-2": [31.3813, 0.2874],
    "snd-loot-sweep-1": [31.7749, 0.5139],
    "snd-loot-sweep-2": [32.3949, 0.514],
    "snd-level-1": [33.0144, 1.044],
    "snd-level-2": [34.1648, 1.0434],
    "snd-potion-1": [35.3141, 0.424],
    "snd-potion-2": [35.8441, 0.424],
    "snd-step-grass-1": [36.3742, 0.1579],
    "snd-step-grass-2": [36.6382, 0.1577],
    "snd-step-stone-1": [36.9014, 0.1031],
    "snd-step-stone-2": [37.1106, 0.144],
    }),
    mp3: Object.freeze({
    "snd-hit-bone-1": [0.0, 0.2311],
    "snd-hit-bone-2": [0.3367, 0.22],
    "snd-hit-bone-3": [0.6627, 0.246],
    "snd-hit-flesh-1": [1.0147, 0.226],
    "snd-hit-flesh-2": [1.3468, 0.226],
    "snd-hit-flesh-3": [1.6788, 0.226],
    "snd-hit-metal-1": [2.0107, 0.345],
    "snd-hit-metal-2": [2.4617, 0.345],
    "snd-hit-metal-3": [2.9127, 0.345],
    "snd-hit-slime-1": [3.364, 0.258],
    "snd-hit-slime-2": [3.7277, 0.258],
    "snd-hit-slime-3": [4.0919, 0.2578],
    "snd-impact-light-1": [4.4554, 0.304],
    "snd-impact-light-2": [4.8654, 0.304],
    "snd-impact-light-3": [5.2754, 0.304],
    "snd-impact-fire-1": [5.6855, 0.554],
    "snd-impact-fire-2": [6.3454, 0.554],
    "snd-impact-fire-3": [7.0054, 0.554],
    "snd-impact-ice-1": [7.6655, 0.396],
    "snd-impact-ice-2": [8.1674, 0.396],
    "snd-impact-ice-3": [8.6694, 0.396],
    "snd-impact-turn-1": [9.1715, 0.804],
    "snd-impact-turn-2": [10.0817, 0.804],
    "snd-impact-turn-3": [10.9915, 0.804],
    "snd-cast-light-1": [11.9015, 0.314],
    "snd-cast-light-2": [12.3218, 0.314],
    "snd-cast-light-3": [12.7415, 0.3139],
    "snd-cast-fire-1": [13.1616, 0.444],
    "snd-cast-fire-2": [13.7115, 0.444],
    "snd-cast-ice-1": [14.2615, 0.388],
    "snd-cast-ice-2": [14.7554, 0.388],
    "snd-cast-turn-1": [15.2494, 0.544],
    "snd-cast-turn-2": [15.8995, 0.544],
    "snd-cast-heal-1": [16.5494, 0.6639],
    "snd-cast-heal-2": [17.3195, 0.6637],
    "snd-cast-summon-1": [18.0893, 0.7212],
    "snd-cast-summon-2": [18.9164, 0.722],
    "snd-death-bone-1": [19.7446, 0.6877],
    "snd-death-bone-2": [20.5383, 0.6348],
    "snd-death-flesh-1": [21.2788, 0.3724],
    "snd-death-flesh-2": [21.7572, 0.384],
    "snd-death-metal-1": [22.2473, 0.644],
    "snd-death-metal-2": [22.9973, 0.644],
    "snd-death-slime-1": [23.7471, 0.4538],
    "snd-death-slime-2": [24.307, 0.459],
    "snd-death-ice-1": [24.872, 0.5038],
    "snd-death-ice-2": [25.4818, 0.5369],
    "snd-death-fire-1": [26.1246, 0.577],
    "snd-death-fire-2": [26.8078, 0.5769],
    "snd-contact-bone-1": [27.4906, 0.114],
    "snd-contact-bone-2": [27.7108, 0.114],
    "snd-contact-flesh-1": [27.9306, 0.144],
    "snd-contact-flesh-2": [28.1807, 0.144],
    "snd-contact-metal-1": [28.4307, 0.144],
    "snd-contact-metal-2": [28.6806, 0.144],
    "snd-hurt-1": [28.9309, 0.314],
    "snd-hurt-2": [29.3508, 0.314],
    "snd-miss-1": [29.7709, 0.097],
    "snd-miss-2": [29.9739, 0.1155],
    "snd-loot-coin-1": [30.1954, 0.288],
    "snd-loot-coin-2": [30.5895, 0.288],
    "snd-loot-item-1": [30.9832, 0.292],
    "snd-loot-item-2": [31.3813, 0.2874],
    "snd-loot-sweep-1": [31.7749, 0.5139],
    "snd-loot-sweep-2": [32.3949, 0.514],
    "snd-level-1": [33.0144, 1.044],
    "snd-level-2": [34.1648, 1.0434],
    "snd-potion-1": [35.3141, 0.424],
    "snd-potion-2": [35.8441, 0.424],
    "snd-step-grass-1": [36.3742, 0.1579],
    "snd-step-grass-2": [36.6382, 0.1577],
    "snd-step-stone-1": [36.9014, 0.1031],
    "snd-step-stone-2": [37.1106, 0.144],
    }),
  }),
});

const BONE_KINDS = new Set(['skeleton', 'archer', 'pet', 'guard']);
const METAL_KINDS = new Set(['boss', 'warden', 'golem', 'rime', 'knight']);
const FLESH_KINDS = new Set(['zombie', 'ghoul']);
// Soft bodies stay soft, however strong the monster is.
const BEASTS = new Set(['wolf', 'spider', 'wraith', 'drake', 'hound', 'alpha', 'matron']);
// Newer spells reuse recorded gestures at another pitch.
const CAST_AS = {siphon: ['turn', 0.78], chain: ['light', 0.82], root: ['ice', 0.72], rally: ['summon', 1.12], mend: ['heal', 0.86], meteor: ['fire', 0.68], blaze: ['fire', 0.9], frost: ['ice', 0.9], aegis: ['turn', 1.1]};
const SPELL_CASTS = new Set(['light', 'fire', 'ice', 'turn', 'heal', 'summon']);

export function material(kind, elite) {
  if (BEASTS.has(kind)) return 'flesh';
  if (elite) return 'metal';
  if (METAL_KINDS.has(kind)) return 'metal';
  if (BONE_KINDS.has(kind)) return 'bone';
  if (kind === 'slime') return 'slime';
  if (FLESH_KINDS.has(kind)) return 'flesh';
  return 'flesh';
}

function cue(id, gain, delay, rate) {
  return { id, gain, delay, rate };
}

function deathCues(mat, by, baseDelay = 0, scale = 1) {
  if (by === 'ice') {
    return [
      cue('death.ice', +(0.92 * scale).toFixed(2), baseDelay, [0.95, 1.06]),
      cue('death.' + mat, +(0.52 * scale).toFixed(2), baseDelay + 40, [0.95, 1.05]),
    ];
  }
  if (by === 'fire') {
    return [
      cue('death.fire', +(0.88 * scale).toFixed(2), baseDelay, [0.94, 1.06]),
      cue('death.' + mat, +(0.52 * scale).toFixed(2), baseDelay + 45, [0.94, 1.05]),
    ];
  }
  return [cue('death.' + mat, +(0.92 * scale).toFixed(2), baseDelay, [0.94, 1.06])];
}

// Pure mapping from a game event to layered sound cues (delay in ms).
export function cues(event) {
  if (!event || typeof event !== 'object') return [];
  const { type, kind, elite, by, item, lethal, count, sweep, skill, surface, look } = event;
  const mat = material(kind, elite);

  switch (type) {
    case 'attack': {
      const list = [cue('hit.' + mat, 0.92, 0, [0.94, 1.07])];
      if (lethal) list.push(...deathCues(mat, 'attack', 45, 0.92));
      return list;
    }
    case 'light': {
      const list = [
        cue('impact.light', 0.88, 0, [0.96, 1.06]),
        cue('hit.' + mat, 0.68, 14, [0.94, 1.08]),
      ];
      if (lethal) list.push(...deathCues(mat, 'light', 55, 0.90));
      return list;
    }
    case 'fire': {
      const list = [
        cue('impact.fire', 0.96, 0, [0.93, 1.05]),
        cue('hit.' + mat, 0.62, 18, [0.92, 1.06]),
      ];
      if (lethal) list.push(...deathCues(mat, 'fire', 65, 0.90));
      return list;
    }
    case 'ice': {
      const list = [
        cue('impact.ice', 0.92, 0, [0.95, 1.07]),
        cue('hit.' + mat, 0.60, 16, [0.94, 1.06]),
      ];
      if (lethal) list.push(...deathCues(mat, 'ice', 55, 0.92));
      return list;
    }
    case 'turn': {
      const list = [
        cue('impact.turn', 1.0, 0, [0.97, 1.03]),
        cue('hit.' + mat, 0.64, 20, [0.93, 1.05]),
      ];
      if (lethal) list.push(...deathCues(mat, 'turn', 70, 0.95));
      return list;
    }
    case 'kill':
      return deathCues(mat, by, 0, 1);
    case 'cast': {
      const k = skill || by;
      if (Object.hasOwn(CAST_AS, k)) {
        const [id, rate] = CAST_AS[k];
        return [cue('cast.' + id, 0.8, 0, [rate * 0.98, rate * 1.04])];
      }
      if (!SPELL_CASTS.has(k)) return [];
      const gain = k === 'light' ? 0.78 : k === 'fire' ? 0.86 : k === 'ice' ? 0.82 : 0.88;
      return [cue('cast.' + k, gain, 0, [0.96, 1.05])];
    }
    case 'hurt':
      return [
        cue('hurt', 0.86, 0, [0.96, 1.05]),
        cue('hit.flesh', 0.44, 0, [0.92, 1.04]),
      ];
    case 'siphon':
      return [cue('cast.heal', 0.5, 0, [0.62, 0.68]), cue('hit.' + mat, 0.6, 10, [0.8, 0.9])];
    case 'chain':
      return [cue('impact.light', 0.95, 0, [1.16, 1.3]), cue('hit.' + mat, 0.5, 14, [0.94, 1.08])];
    case 'root':
      return [cue('death.ice', 0.55, 0, [0.6, 0.68]), cue('hit.flesh', 0.7, 30, [0.7, 0.78])];
    case 'rally':
      return [cue('level', 0.7, 0, [0.66, 0.7]), cue('cast.summon', 0.6, 0, [1.2, 1.26])];
    case 'mend':
      return [cue('cast.heal', 0.95, 0, [0.84, 0.88])];
    case 'bolt':
      return look === 'drake' ? [cue('impact.fire', 0.6, 0, [1.08, 1.18])]
        : look === 'wraith' ? [cue('impact.turn', 0.4, 0, [1.3, 1.42]), cue('hit.' + mat, 0.4, 10, [0.9, 1])]
        : [cue('hit.' + mat, 0.7, 0, [1.05, 1.18])];
    case 'blast':
      if (skill === 'meteor') return [cue('impact.fire', 1, 0, [0.6, 0.66]), cue('death.metal', 0.7, 20, [0.55, 0.6]), cue('death.fire', 0.7, 90, [0.7, 0.76])];
      return [cue(skill === 'frost' ? 'impact.ice' : 'impact.fire', 1, 0, [0.80, 0.88])];
    case 'aegis':
      return [cue('cast.heal', 0.8, 0, [1.14, 1.2])];
    case 'heal':
      return [cue('cast.heal', 0.88, 0, [0.98, 1.03])];
    case 'summon':
      return [cue('cast.summon', 0.92, 0, [0.96, 1.04])];
    case 'loot': {
      if (sweep || item === 'sweep' || (Number(count) > 1 && item !== 'gold')) {
        return [cue('loot.sweep', 0.88, 0, [0.97, 1.04])];
      }
      if (item === 'gold') {
        return [cue('loot.coin', 0.82, 0, [0.95, 1.08])];
      }
      return [cue('loot.item', 0.84, 0, [0.95, 1.06])];
    }
    case 'drink':
      return [cue('potion', 0.84, 0, [0.96, 1.05])];
    case 'level':
      return [cue('level', 0.96, 0, [0.99, 1.01])];
    case 'miss':
      return [cue('miss', 0.72, 0, [0.92, 1.08])];
    case 'contact': {
      const cmat = mat === 'bone' || mat === 'metal' ? mat : 'flesh';
      return [cue('contact.' + cmat, 0.56, 0, [0.92, 1.10])];
    }
    case 'step':
      return [cue(surface === 'stone' ? 'step.stone' : 'step.grass', 0.36, 0, [0.92, 1.10])];
    default:
      return [];
  }
}

// Pure variation selector that avoids immediate repeats when 2+ clips exist.
export function pick(category, lastClip = '', rng = Math.random) {
  const list = SOUNDS[category];
  if (!list || !list.length) return null;
  if (list.length === 1) return list[0];
  const pool = list.filter(id => id !== lastClip);
  const src = pool.length ? pool : list;
  const r = Math.max(0, Math.min(0.999999, Number(rng()) || 0));
  return src[Math.floor(r * src.length)];
}

// Detect browser-specific MP3 encoder delay if the decoder does not strip LAME gapless padding.
export function measureLeadShift(audioBuffer, threshold = 0.08) {
  if (!audioBuffer || typeof audioBuffer.getChannelData !== 'function') return 0;
  const data = audioBuffer.getChannelData(0);
  const limit = Math.min(data.length, Math.floor(audioBuffer.sampleRate * 0.06));
  for (let i = 0; i < limit; i++) {
    if (Math.abs(data[i]) >= threshold) {
      return Math.max(0, i / audioBuffer.sampleRate - 0.001);
    }
  }
  return 0;
}

// Optional browser loader for the audio sprite bank. Never throws; returns null on failure.
export async function loadBank(ac, { timeoutMs = 6000 } = {}) {
  if (!ac || typeof fetch !== 'function') return null;
  let preferMp3 = false;
  try {
    if (typeof Audio !== 'undefined') {
      const a = new Audio();
      preferMp3 = !a.canPlayType('audio/ogg; codecs="vorbis"');
    }
  } catch {}
  const order = preferMp3 ? ['mp3', 'ogg'] : ['ogg', 'mp3'];
  for (const format of order) {
    try {
      const res = await fetch(BANK.urls[format]);
      if (!res.ok) continue;
      const buf = await res.arrayBuffer();
      const buffer = await Promise.race([
        ac.decodeAudioData(buf),
        new Promise(resolve => setTimeout(() => resolve(null), timeoutMs)),
      ]);
      if (!buffer) continue;
      const shift = format === 'mp3' ? measureLeadShift(buffer) : 0;
      return { buffer, format, offsets: BANK.offsets[format], shift };
    } catch { /* Try fallback format. */ }
  }
  return null;
}

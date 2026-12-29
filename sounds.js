// Combat and world sound bank for Mage Web (法師紀元).
// Pure event-to-cue mapping + mono 44.1 kHz audio sprite metadata (OGG Vorbis + MP3).

import {CLICK, CLIPS} from './score-data.js';

export const SOUNDS = Object.freeze({
  "hit.bone": ["snd-hit-bone-1", "snd-hit-bone-2", "snd-hit-bone-3"],
  "hit.flesh": ["snd-hit-flesh-1", "snd-hit-flesh-2", "snd-hit-flesh-3"],
  "hit.metal": ["snd-hit-metal-1", "snd-hit-metal-2", "snd-hit-metal-3"],
  "hit.slime": ["snd-hit-slime-1", "snd-hit-slime-2", "snd-hit-slime-3"],
  "impact.turn": ["snd-impact-turn-1", "snd-impact-turn-2", "snd-impact-turn-3"],
  "cast.turn": ["snd-cast-turn-1", "snd-cast-turn-2"],
  "death.bone": ["snd-death-bone-1", "snd-death-bone-2"],
  "death.metal": ["snd-death-metal-1", "snd-death-metal-2"],
  "death.slime": ["snd-death-slime-1", "snd-death-slime-2"],
  "death.fire": ["snd-death-fire-1", "snd-death-fire-2"],
  "contact.bone": ["snd-contact-bone-1", "snd-contact-bone-2"],
  "contact.flesh": ["snd-contact-flesh-1", "snd-contact-flesh-2"],
  "loot.sweep": ["snd-loot-sweep-1", "snd-loot-sweep-2"],
  "potion": ["snd-potion-1", "snd-potion-2"],
  "hurt": ["snd-hurt-1", "snd-hurt-2", "snd-hurt-3", "snd-hurt-4"],
  "hurt.big": ["snd-hurt-big-1", "snd-hurt-big-2"],
  "poison": ["snd-poison-1", "snd-poison-2", "snd-poison-3"],
  "miss": ["snd-miss-1", "snd-miss-2", "snd-miss-3"],
  "dodge": ["snd-dodge-1", "snd-dodge-2", "snd-dodge-3"],
  "charge": ["snd-charge-1", "snd-charge-2", "snd-charge-3"],
  "cast.light": ["snd-cast-light-1", "snd-cast-light-2", "snd-cast-light-3", "snd-cast-light-4"],
  "cast.fire": ["snd-cast-fire-1", "snd-cast-fire-2", "snd-cast-fire-3"],
  "cast.ice": ["snd-cast-ice-1", "snd-cast-ice-2", "snd-cast-ice-3"],
  "cast.heal": ["snd-cast-heal-1", "snd-cast-heal-2", "snd-cast-heal-3"],
  "cast.summon": ["snd-cast-summon-1", "snd-cast-summon-2"],
  "impact.light": ["snd-impact-light-1", "snd-impact-light-2", "snd-impact-light-3", "snd-impact-light-4"],
  "impact.fire": ["snd-impact-fire-1", "snd-impact-fire-2", "snd-impact-fire-3"],
  "impact.ice": ["snd-impact-ice-1", "snd-impact-ice-2", "snd-impact-ice-3", "snd-impact-ice-4"],
  "contact.metal": ["snd-contact-metal-1", "snd-contact-metal-2", "snd-contact-metal-3"],
  "death.ice": ["snd-death-ice-1", "snd-death-ice-2"],
  "death.flesh": ["snd-death-flesh-1", "snd-death-flesh-2"],
  "loot.coin": ["snd-loot-coin-1", "snd-loot-coin-2", "snd-loot-coin-3", "snd-loot-coin-4"],
  "loot.item": ["snd-loot-item-1", "snd-loot-item-2", "snd-loot-item-3"],
  "level": ["snd-level-1", "snd-level-2"],
  "rare": ["snd-rare-1", "snd-rare-2"],
  "enhance": ["snd-enhance-1", "snd-enhance-2"],
  "break": ["snd-break-1", "snd-break-2"],
  "boon": ["snd-boon-1", "snd-boon-2"],
  "graze": ["snd-graze-1", "snd-graze-2", "snd-graze-3"],
  "teleport": ["snd-teleport-1", "snd-teleport-2"],
  "step.grass": ["snd-step-grass-1", "snd-step-grass-2", "snd-step-grass-3", "snd-step-grass-4", "snd-step-grass-5"],
  "step.stone": ["snd-step-stone-1", "snd-step-stone-2", "snd-step-stone-3", "snd-step-stone-4", "snd-step-stone-5"],
});

// The second bank, for the swamp, the frost and the signs. Its places are in score-data.js.
export const LANDS = Object.freeze(Object.keys(CLIPS).reduce((all, id) => {
  const name = 'land.' + id.replace(/-\d+$/, '');
  return {...all, [name]: [...(all[name] || []), id]};
}, {}));

export const BANK = Object.freeze({
  sampleRate: 44100,
  totalSec: 61.908,
  urls: Object.freeze({
    ogg: new URL('./snd-bank.ogg', import.meta.url).href,
    mp3: new URL('./snd-bank.mp3', import.meta.url).href,
  }),
  // Measured [startSec, durationSec] per format to account for codec framing/padding.
  offsets: Object.freeze({
    ogg: Object.freeze({
    "snd-hit-bone-1": [0.0, 0.2225],
    "snd-hit-bone-2": [0.3125, 0.2115],
    "snd-hit-bone-3": [0.614, 0.2403],
    "snd-hit-flesh-1": [0.9443, 0.222],
    "snd-hit-flesh-2": [1.2562, 0.2162],
    "snd-hit-flesh-3": [1.5624, 0.222],
    "snd-hit-metal-1": [1.8744, 0.338],
    "snd-hit-metal-2": [2.3024, 0.341],
    "snd-hit-metal-3": [2.7334, 0.337],
    "snd-hit-slime-1": [3.1604, 0.254],
    "snd-hit-slime-2": [3.5044, 0.2467],
    "snd-hit-slime-3": [3.8411, 0.2478],
    "snd-impact-turn-1": [4.1789, 0.7856],
    "snd-impact-turn-2": [5.0545, 0.7858],
    "snd-impact-turn-3": [5.9303, 0.7855],
    "snd-cast-turn-1": [6.8058, 0.5329],
    "snd-cast-turn-2": [7.4288, 0.5323],
    "snd-death-bone-1": [8.0511, 0.673],
    "snd-death-bone-2": [8.8141, 0.593],
    "snd-death-metal-1": [9.4971, 0.6221],
    "snd-death-metal-2": [10.2092, 0.6243],
    "snd-death-slime-1": [10.9236, 0.4329],
    "snd-death-slime-2": [11.4464, 0.4403],
    "snd-death-fire-1": [11.9768, 0.5593],
    "snd-death-fire-2": [12.6261, 0.5619],
    "snd-contact-bone-1": [13.278, 0.11],
    "snd-contact-bone-2": [13.478, 0.11],
    "snd-contact-flesh-1": [13.678, 0.14],
    "snd-contact-flesh-2": [13.908, 0.14],
    "snd-loot-sweep-1": [14.138, 0.5041],
    "snd-loot-sweep-2": [14.7321, 0.5026],
    "snd-potion-1": [15.3246, 0.4163],
    "snd-potion-2": [15.831, 0.417],
    "snd-hurt-1": [16.3379, 0.2284],
    "snd-hurt-2": [16.6564, 0.2446],
    "snd-hurt-3": [16.9909, 0.2265],
    "snd-hurt-4": [17.3074, 0.2391],
    "snd-hurt-big-1": [17.6365, 0.3824],
    "snd-hurt-big-2": [18.1089, 0.4033],
    "snd-poison-1": [18.6022, 0.24],
    "snd-poison-2": [18.9322, 0.24],
    "snd-poison-3": [19.2622, 0.24],
    "snd-miss-1": [19.5922, 0.1164],
    "snd-miss-2": [19.7986, 0.117],
    "snd-miss-3": [20.0056, 0.1153],
    "snd-dodge-1": [20.2109, 0.2701],
    "snd-dodge-2": [20.571, 0.3036],
    "snd-dodge-3": [20.9646, 0.3094],
    "snd-charge-1": [21.364, 0.497],
    "snd-charge-2": [21.951, 0.4977],
    "snd-charge-3": [22.5387, 0.4991],
    "snd-cast-light-1": [23.1278, 0.312],
    "snd-cast-light-2": [23.5298, 0.3044],
    "snd-cast-light-3": [23.9242, 0.312],
    "snd-cast-light-4": [24.3262, 0.3053],
    "snd-cast-fire-1": [24.7215, 0.5161],
    "snd-cast-fire-2": [25.3275, 0.52],
    "snd-cast-fire-3": [25.9375, 0.52],
    "snd-cast-ice-1": [26.5475, 0.4127],
    "snd-cast-ice-2": [27.0502, 0.4207],
    "snd-cast-ice-3": [27.561, 0.4225],
    "snd-cast-heal-1": [28.0734, 0.8395],
    "snd-cast-heal-2": [29.003, 0.8518],
    "snd-cast-heal-3": [29.9448, 0.8566],
    "snd-cast-summon-1": [30.8914, 0.8376],
    "snd-cast-summon-2": [31.819, 0.8526],
    "snd-impact-light-1": [32.7617, 0.2507],
    "snd-impact-light-2": [33.1024, 0.2594],
    "snd-impact-light-3": [33.4518, 0.2603],
    "snd-impact-light-4": [33.8021, 0.2585],
    "snd-impact-fire-1": [34.1506, 0.5328],
    "snd-impact-fire-2": [34.7734, 0.5469],
    "snd-impact-fire-3": [35.4103, 0.5464],
    "snd-impact-ice-1": [36.0468, 0.2825],
    "snd-impact-ice-2": [36.4193, 0.2535],
    "snd-impact-ice-3": [36.7628, 0.2529],
    "snd-impact-ice-4": [37.1057, 0.304],
    "snd-contact-metal-1": [37.4998, 0.1747],
    "snd-contact-metal-2": [37.7645, 0.1922],
    "snd-contact-metal-3": [38.0467, 0.2594],
    "snd-death-ice-1": [38.3961, 0.5544],
    "snd-death-ice-2": [39.0405, 0.5544],
    "snd-death-flesh-1": [39.6849, 0.3487],
    "snd-death-flesh-2": [40.1235, 0.3835],
    "snd-loot-coin-1": [40.5971, 0.2613],
    "snd-loot-coin-2": [40.9483, 0.3288],
    "snd-loot-coin-3": [41.3671, 0.34],
    "snd-loot-coin-4": [41.7971, 0.2982],
    "snd-loot-item-1": [42.1853, 0.4161],
    "snd-loot-item-2": [42.6914, 0.4292],
    "snd-loot-item-3": [43.2105, 0.4176],
    "snd-level-1": [43.7182, 1.3681],
    "snd-level-2": [45.1762, 1.3585],
    "snd-rare-1": [46.6247, 1.28],
    "snd-rare-2": [47.9947, 1.28],
    "snd-enhance-1": [49.3647, 1.0427],
    "snd-enhance-2": [50.4974, 1.0403],
    "snd-break-1": [51.6277, 0.8248],
    "snd-break-2": [52.5425, 0.8276],
    "snd-boon-1": [53.4601, 1.036],
    "snd-boon-2": [54.5862, 1.0191],
    "snd-graze-1": [55.6953, 0.3945],
    "snd-graze-2": [56.1798, 0.3942],
    "snd-graze-3": [56.664, 0.3837],
    "snd-teleport-1": [57.1377, 1.0774],
    "snd-teleport-2": [58.3051, 1.1048],
    "snd-step-grass-1": [59.4999, 0.16],
    "snd-step-grass-2": [59.7499, 0.16],
    "snd-step-grass-3": [59.9999, 0.16],
    "snd-step-grass-4": [60.2499, 0.16],
    "snd-step-grass-5": [60.4999, 0.16],
    "snd-step-stone-1": [60.7499, 0.1187],
    "snd-step-stone-2": [60.9586, 0.144],
    "snd-step-stone-3": [61.1926, 0.1498],
    "snd-step-stone-4": [61.4324, 0.17],
    "snd-step-stone-5": [61.6924, 0.1254],
    }),
    mp3: Object.freeze({
    "snd-hit-bone-1": [0.0, 0.2225],
    "snd-hit-bone-2": [0.3125, 0.2115],
    "snd-hit-bone-3": [0.614, 0.2403],
    "snd-hit-flesh-1": [0.9443, 0.222],
    "snd-hit-flesh-2": [1.2562, 0.2162],
    "snd-hit-flesh-3": [1.5624, 0.222],
    "snd-hit-metal-1": [1.8744, 0.338],
    "snd-hit-metal-2": [2.3024, 0.341],
    "snd-hit-metal-3": [2.7334, 0.337],
    "snd-hit-slime-1": [3.1604, 0.254],
    "snd-hit-slime-2": [3.5044, 0.2467],
    "snd-hit-slime-3": [3.8411, 0.2478],
    "snd-impact-turn-1": [4.1789, 0.7856],
    "snd-impact-turn-2": [5.0545, 0.7858],
    "snd-impact-turn-3": [5.9303, 0.7855],
    "snd-cast-turn-1": [6.8058, 0.5329],
    "snd-cast-turn-2": [7.4288, 0.5323],
    "snd-death-bone-1": [8.0511, 0.673],
    "snd-death-bone-2": [8.8141, 0.593],
    "snd-death-metal-1": [9.4971, 0.6221],
    "snd-death-metal-2": [10.2092, 0.6243],
    "snd-death-slime-1": [10.9236, 0.4329],
    "snd-death-slime-2": [11.4464, 0.4403],
    "snd-death-fire-1": [11.9768, 0.5593],
    "snd-death-fire-2": [12.6261, 0.5619],
    "snd-contact-bone-1": [13.278, 0.11],
    "snd-contact-bone-2": [13.478, 0.11],
    "snd-contact-flesh-1": [13.678, 0.14],
    "snd-contact-flesh-2": [13.908, 0.14],
    "snd-loot-sweep-1": [14.138, 0.5041],
    "snd-loot-sweep-2": [14.7321, 0.5026],
    "snd-potion-1": [15.3246, 0.4163],
    "snd-potion-2": [15.831, 0.417],
    "snd-hurt-1": [16.3379, 0.2284],
    "snd-hurt-2": [16.6564, 0.2446],
    "snd-hurt-3": [16.9909, 0.2265],
    "snd-hurt-4": [17.3074, 0.2391],
    "snd-hurt-big-1": [17.6365, 0.3824],
    "snd-hurt-big-2": [18.1089, 0.4033],
    "snd-poison-1": [18.6022, 0.24],
    "snd-poison-2": [18.9322, 0.24],
    "snd-poison-3": [19.2622, 0.24],
    "snd-miss-1": [19.5922, 0.1164],
    "snd-miss-2": [19.7986, 0.117],
    "snd-miss-3": [20.0056, 0.1153],
    "snd-dodge-1": [20.2109, 0.2701],
    "snd-dodge-2": [20.571, 0.3036],
    "snd-dodge-3": [20.9646, 0.3094],
    "snd-charge-1": [21.364, 0.497],
    "snd-charge-2": [21.951, 0.4977],
    "snd-charge-3": [22.5387, 0.4991],
    "snd-cast-light-1": [23.1278, 0.312],
    "snd-cast-light-2": [23.5298, 0.3044],
    "snd-cast-light-3": [23.9242, 0.312],
    "snd-cast-light-4": [24.3262, 0.3053],
    "snd-cast-fire-1": [24.7215, 0.5161],
    "snd-cast-fire-2": [25.3275, 0.52],
    "snd-cast-fire-3": [25.9375, 0.52],
    "snd-cast-ice-1": [26.5475, 0.4127],
    "snd-cast-ice-2": [27.0502, 0.4207],
    "snd-cast-ice-3": [27.561, 0.4225],
    "snd-cast-heal-1": [28.0734, 0.8395],
    "snd-cast-heal-2": [29.003, 0.8518],
    "snd-cast-heal-3": [29.9448, 0.8566],
    "snd-cast-summon-1": [30.8914, 0.8376],
    "snd-cast-summon-2": [31.819, 0.8526],
    "snd-impact-light-1": [32.7617, 0.2507],
    "snd-impact-light-2": [33.1024, 0.2594],
    "snd-impact-light-3": [33.4518, 0.2603],
    "snd-impact-light-4": [33.8021, 0.2585],
    "snd-impact-fire-1": [34.1506, 0.5328],
    "snd-impact-fire-2": [34.7734, 0.5469],
    "snd-impact-fire-3": [35.4103, 0.5464],
    "snd-impact-ice-1": [36.0468, 0.2825],
    "snd-impact-ice-2": [36.4193, 0.2535],
    "snd-impact-ice-3": [36.7628, 0.2529],
    "snd-impact-ice-4": [37.1057, 0.304],
    "snd-contact-metal-1": [37.4998, 0.1747],
    "snd-contact-metal-2": [37.7645, 0.1922],
    "snd-contact-metal-3": [38.0467, 0.2594],
    "snd-death-ice-1": [38.3961, 0.5544],
    "snd-death-ice-2": [39.0405, 0.5544],
    "snd-death-flesh-1": [39.6849, 0.3487],
    "snd-death-flesh-2": [40.1235, 0.3835],
    "snd-loot-coin-1": [40.5971, 0.2613],
    "snd-loot-coin-2": [40.9483, 0.3288],
    "snd-loot-coin-3": [41.3671, 0.34],
    "snd-loot-coin-4": [41.7971, 0.2982],
    "snd-loot-item-1": [42.1853, 0.4161],
    "snd-loot-item-2": [42.6914, 0.4292],
    "snd-loot-item-3": [43.2105, 0.4176],
    "snd-level-1": [43.7182, 1.3681],
    "snd-level-2": [45.1762, 1.3585],
    "snd-rare-1": [46.6247, 1.28],
    "snd-rare-2": [47.9947, 1.28],
    "snd-enhance-1": [49.3647, 1.0427],
    "snd-enhance-2": [50.4974, 1.0403],
    "snd-break-1": [51.6277, 0.8248],
    "snd-break-2": [52.5425, 0.8276],
    "snd-boon-1": [53.4601, 1.036],
    "snd-boon-2": [54.5862, 1.0191],
    "snd-graze-1": [55.6953, 0.3945],
    "snd-graze-2": [56.1798, 0.3942],
    "snd-graze-3": [56.664, 0.3837],
    "snd-teleport-1": [57.1377, 1.0774],
    "snd-teleport-2": [58.3051, 1.1048],
    "snd-step-grass-1": [59.4999, 0.16],
    "snd-step-grass-2": [59.7499, 0.16],
    "snd-step-grass-3": [59.9999, 0.16],
    "snd-step-grass-4": [60.2499, 0.16],
    "snd-step-grass-5": [60.4999, 0.16],
    "snd-step-stone-1": [60.7499, 0.1187],
    "snd-step-stone-2": [60.9586, 0.144],
    "snd-step-stone-3": [61.1926, 0.1498],
    "snd-step-stone-4": [61.4324, 0.17],
    "snd-step-stone-5": [61.6924, 0.1254],
    }),
  }),
});

const BONE_KINDS = new Set(['skeleton', 'archer', 'pet', 'guard']);
const METAL_KINDS = new Set(['boss', 'warden', 'golem', 'rime', 'knight', 'marshal', 'jailer']);
const FLESH_KINDS = new Set(['zombie', 'ghoul']);
// Soft bodies stay soft, however strong the monster is.
const BEASTS = new Set(['wolf', 'spider', 'wraith', 'drake', 'hound', 'alpha', 'matron', 'gator', 'yeti', 'witch', 'wyrm', 'sexton', 'brood', 'oracle']);
const HARD = new Set(['mite', 'marshwisp', 'treant', 'rootking']), SOFT = new Set(['slime', 'sporeling', 'sporelet']);
// What a monster says now and then: sound, loudness, pitch.
export const VOICES = {gator: ['growl', 0.5, 0.86], yeti: ['growl', 0.62, 0.66], mite: ['chirr', 0.4, 1.1], sporeling: ['chirr', 0.3, 0.6], sporelet: ['chirr', 0.26, 0.92],
  witch: ['whisper', 0.42, 1], marshwisp: ['whisper', 0.4, 1.5], treant: ['growl', 0.5, 0.5], rootking: ['roar', 0.42, 0.62], wyrm: ['roar', 0.5, 0.82],
  wolf: ['growl', 0.3, 1.5], hound: ['growl', 0.34, 1.35], alpha: ['growl', 0.5, 1.15], wraith: ['whisper', 0.4, 0.8], spider: ['chirr', 0.28, 1.45], drake: ['growl', 0.5, 1.05],
  sexton: ['whisper', 0.5, 0.6], jailer: ['growl', 0.5, 0.45], brood: ['roar', 0.4, 0.95], oracle: ['whisper', 0.52, 0.72]};
// Newer spells reuse recorded gestures at another pitch.
const CAST_AS = {siphon: ['turn', 0.78], chain: ['light', 0.82], root: ['ice', 0.72], rally: ['summon', 1.12], mend: ['heal', 0.86], meteor: ['fire', 0.68], blaze: ['fire', 0.9], frost: ['ice', 0.9], aegis: ['turn', 1.1], venom: ['summon', 0.74], nova: ['ice', 0.7]};
const SPELL_CASTS = new Set(['light', 'fire', 'ice', 'turn', 'heal', 'summon']);

export function material(kind, elite) {
  if (BEASTS.has(kind)) return 'flesh';
  if (HARD.has(kind)) return 'bone';
  if (SOFT.has(kind)) return 'slime';
  if (elite) return 'metal';
  if (METAL_KINDS.has(kind)) return 'metal';
  if (BONE_KINDS.has(kind)) return 'bone';
  if (FLESH_KINDS.has(kind)) return 'flesh';
  return 'flesh';
}

// Seconds before the same sound may come again. What happens in every fight must not become a drum roll.
export const REST = {hurt: 0.38, 'hurt.big': 0.5, poison: 0.9, graze: 0.25, dodge: 0.2, 'land.growl': 0.3, 'land.roar': 0.8, 'land.whisper': 0.3};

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
  const { type, kind, elite, by, item, lethal, count, sweep, skill, surface, look, big } = event;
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
      // Cloth and a dull blow. Only a hard one stands out.
      return big ? [cue('hurt.big', 0.8, 0, [0.94, 1.05])] : [cue('hurt', 0.42, 0, [0.92, 1.1])];
    case 'poison':
      return [cue('poison', 0.3, 0, [0.92, 1.1])];
    case 'charge':
      return [cue('charge', 0.3, 0, [0.98, 1.02])];
    case 'drain':
      return [cue('cast.heal', 0.5, 0, [0.74, 0.8])];
    case 'rare':
      return [cue('rare', 1, 0, [0.99, 1.01])];
    case 'enhance':
    case 'break':
      return [cue(type, 0.95, 0, [0.99, 1.01])];
    case 'teleport':
      return [cue('teleport', 0.8, 0, [0.98, 1.02])];
    case 'siphon':
      return [cue('cast.heal', 0.5, 0, [0.62, 0.68]), cue('hit.' + mat, 0.6, 10, [0.8, 0.9])];
    case 'chain':
      return [cue('impact.light', 0.9, 0, [1.08, 1.18]), cue('hit.' + mat, 0.5, 14, [0.94, 1.08])];
    case 'root':
      return [cue('death.ice', 0.55, 0, [0.6, 0.68]), cue('hit.flesh', 0.7, 30, [0.7, 0.78])];
    case 'rally':
      return [cue('level', 0.7, 0, [0.66, 0.7]), cue('cast.summon', 0.6, 0, [1.2, 1.26])];
    case 'mend':
      return [cue('cast.heal', 0.95, 0, [0.84, 0.88])];
    case 'bolt':
      return look === 'wyrm' ? [cue('impact.ice', 0.7, 0, [0.72, 0.8]), cue('land.frostburst', 0.4, 0, [1.1, 1.2])]
        : look === 'marshwisp' ? [cue('impact.light', 0.4, 0, [0.8, 0.9]), cue('land.whisper', 0.25, 0, [1.1, 1.25])]
        : look === 'drake' ? [cue('impact.fire', 0.6, 0, [1.08, 1.18])]
        : look === 'wraith' ? [cue('impact.turn', 0.4, 0, [1.3, 1.42]), cue('hit.' + mat, 0.4, 10, [0.9, 1])]
        : [cue('hit.' + mat, 0.7, 0, [1.05, 1.18])];
    case 'blast':
      if (skill === 'venom') return [cue('land.venom', 0.95, 0, [0.97, 1.04])];
      if (skill === 'nova') return [cue('land.nova', 1, 0, [0.97, 1.03]), cue('land.frostburst', 0.6, 60, [0.8, 0.86])];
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
        return [cue('loot.coin', 0.6, 0, [0.95, 1.08])];
      }
      return [cue('loot.item', 0.66, 0, [0.95, 1.06])];
    }
    case 'drink':
      return [cue('potion', 0.84, 0, [0.96, 1.05])];
    case 'level':
      return [cue('level', 0.96, 0, [0.99, 1.01])];
    case 'venom':
      return [cue('land.spore', 0.24, 0, [1.3, 1.5])];
    case 'omen':
      return [cue('land.omen', 0.62, 0, look === 'icefall' ? [1.2, 1.26] : look === 'root' ? [0.84, 0.9] : [0.98, 1.04])];
    case 'burst':
      if (look === 'quake') return [cue('land.boom', 1, 0, [0.9, 1])];
      if (look === 'root') return [cue('land.root', 0.95, 0, [0.92, 1.05]), cue('land.boom', 0.35, 0, [1.2, 1.3])];
      if (look === 'spore' || look === 'web' || look === 'goo') return [cue('land.spore', look === 'goo' ? 0.5 : 0.9, 0, look === 'spore' ? [0.92, 1.05] : [1.2, 1.32])];
      if (look === 'blade' || look === 'blood') return [cue('land.block', 0.55, 0, [1.25, 1.4])];
      if (look === 'fire') return [cue('land.boom', 0.42, 0, [1.35, 1.5])];
      if (look === 'soul') return [cue('land.whisper', 0.6, 0, [0.86, 0.96])];
      if (look === 'water') return [cue('land.splash', 0.95, 0, [0.88, 1])];
      return [cue('land.frostburst', look === 'shard' ? 0.7 : 0.95, 0, look === 'icefall' ? [0.86, 0.94] : [0.98, 1.1])];
    case 'ambush':
      return [cue('land.ambush', 0.9, 0, [0.96, 1.04]), cue('land.splash', 0.8, 0, [0.9, 1.05]), cue('land.growl', 0.7, 70, [0.86, 0.94])];
    case 'shield':
      return [cue('land.shield', 0.7, 0, [0.97, 1.05])];
    case 'crack':
      return [cue('land.block', 0.85, 0, [0.72, 0.8])];
    case 'howl':
      return [cue('land.growl', 0.7, 0, [1.35, 1.5])];
    case 'drift':
      return [cue('land.whisper', 0.35, 0, [1.2, 1.35])];
    case 'dodge':
      return [cue('dodge', 0.6, 0, [0.95, 1.08])];
    case 'graze':
      return [cue('graze', 0.4, 0, [0.99, 1.01])];
    case 'boon':
      return [cue('boon', 0.8, 0, [0.99, 1.01])];
    case 'triumph':
    case 'revenge':
      return [cue('rare', 1, 0, [0.88, 0.9]), cue('boon', 0.5, 0, [0.99, 1.01])];
    case 'rival':
    case 'round':
      return [cue('land.roar', type==='rival' ? 0.9 : 0.35, 0, [1.1, 1.2])];
    case 'block':
      return [cue('land.block', 0.7, 0, [0.95, 1.08])];
    case 'roar':
      return [cue('land.roar', 1, 0, [0.82, 0.9])];
    case 'fade':
      return [cue('land.whisper', 0.4, 0, [0.8, 0.9])];
    case 'rift':
    case 'riftopen':
    case 'riftclose':
    case 'stone':
      return [cue('land.' + type, 0.95, 0, [0.99, 1.01])];
    case 'page':
      return [cue('land.page', 0.6, 0, [0.96, 1.05])];
    case 'voice': {
      const v = VOICES[kind];
      return v ? [cue('land.' + v[0], v[1], 0, [v[2] * 0.94, v[2] * 1.06])] : [];
    }
    case 'miss':
      return [cue('miss', 0.5, 0, [0.92, 1.08])];
    case 'contact': {
      const cmat = mat === 'bone' || mat === 'metal' ? mat : 'flesh';
      return [cue('contact.' + cmat, 0.4, 0, [0.92, 1.10])];
    }
    case 'step':
      return [cue({stone: 'step.stone', snow: 'land.stepsnow', water: 'land.stepwater'}[surface] || 'step.grass', 0.2, 0, [0.9, 1.12])];
    default:
      return [];
  }
}

// Pure variation selector that avoids immediate repeats when 2+ clips exist.
export function pick(category, lastClip = '', rng = Math.random) {
  const list = SOUNDS[category] || LANDS[category];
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

// The marker click at the start tells how far the decoder has moved everything.
export async function loadLands(ac) {
  try {
    const res = await fetch(new URL('./lands-bank.mp3', import.meta.url));
    if (!res.ok) return null;
    const buffer = await ac.decodeAudioData(await res.arrayBuffer()), d = buffer.getChannelData(0), end = Math.min(d.length, buffer.sampleRate * 0.24);
    let i = 0;
    while (i < end && Math.abs(d[i]) < 0.12) i++;
    return {buffer, offsets: CLIPS, shift: i < end ? i / buffer.sampleRate - CLICK : 0};
  } catch { return null; }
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

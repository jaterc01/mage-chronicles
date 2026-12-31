// Combat and world sound bank for Mage Web (法師紀元).
// Pure event-to-cue mapping + mono 44.1 kHz audio sprite metadata (OGG Vorbis + MP3).

import {CLICK, CLIPS} from './score-data.js';

export const SOUNDS = Object.freeze({
  "hit.slime": ["snd-hit-slime-1", "snd-hit-slime-2", "snd-hit-slime-3"],
  "death.bone": ["snd-death-bone-1", "snd-death-bone-2"],
  "death.metal": ["snd-death-metal-1", "snd-death-metal-2"],
  "death.slime": ["snd-death-slime-1", "snd-death-slime-2"],
  "contact.bone": ["snd-contact-bone-1", "snd-contact-bone-2"],
  "contact.flesh": ["snd-contact-flesh-1", "snd-contact-flesh-2"],
  "loot.sweep": ["snd-loot-sweep-1", "snd-loot-sweep-2"],
  "hurt": ["snd-hurt-1", "snd-hurt-2", "snd-hurt-3", "snd-hurt-4"],
  "hurt.big": ["snd-hurt-big-1", "snd-hurt-big-2"],
  "poison": ["snd-poison-1", "snd-poison-2", "snd-poison-3"],
  "contact.metal": ["snd-contact-metal-1", "snd-contact-metal-2", "snd-contact-metal-3"],
  "loot.coin": ["snd-loot-coin-1", "snd-loot-coin-2", "snd-loot-coin-3", "snd-loot-coin-4"],
  "loot.item": ["snd-loot-item-1", "snd-loot-item-2", "snd-loot-item-3"],
  "level": ["snd-level-1", "snd-level-2"],
  "rare": ["snd-rare-1", "snd-rare-2"],
  "enhance": ["snd-enhance-1", "snd-enhance-2"],
  "break": ["snd-break-1", "snd-break-2"],
  "boon": ["snd-boon-1", "snd-boon-2"],
  "graze": ["snd-graze-1", "snd-graze-2", "snd-graze-3"],
  "step.grass": ["snd-step-grass-1", "snd-step-grass-2", "snd-step-grass-3", "snd-step-grass-4", "snd-step-grass-5"],
  "step.stone": ["snd-step-stone-1", "snd-step-stone-2", "snd-step-stone-3", "snd-step-stone-4", "snd-step-stone-5"],
  "charge.fire": ["snd-charge-fire-1", "snd-charge-fire-2"],
  "charge.ice": ["snd-charge-ice-1", "snd-charge-ice-2"],
  "charge.spark": ["snd-charge-spark-1", "snd-charge-spark-2"],
  "charge.storm": ["snd-charge-storm-1", "snd-charge-storm-2"],
  "charge": ["snd-charge-1", "snd-charge-2", "snd-charge-3"],
  "cast.light": ["snd-cast-light-1", "snd-cast-light-2", "snd-cast-light-3", "snd-cast-light-4"],
  "cast.fire": ["snd-cast-fire-1", "snd-cast-fire-2", "snd-cast-fire-3"],
  "cast.ice": ["snd-cast-ice-1", "snd-cast-ice-2", "snd-cast-ice-3"],
  "cast.chain": ["snd-cast-chain-1", "snd-cast-chain-2", "snd-cast-chain-3"],
  "cast.heal": ["snd-cast-heal-1", "snd-cast-heal-2", "snd-cast-heal-3"],
  "cast.turn": ["snd-cast-turn-1", "snd-cast-turn-2"],
  "cast.summon": ["snd-cast-summon-1", "snd-cast-summon-2"],
  "cast.aegis": ["snd-cast-aegis-1", "snd-cast-aegis-2"],
  "cast.siphon": ["snd-cast-siphon-1", "snd-cast-siphon-2"],
  "impact.light": ["snd-impact-light-1", "snd-impact-light-2", "snd-impact-light-3", "snd-impact-light-4"],
  "impact.fire": ["snd-impact-fire-1", "snd-impact-fire-2", "snd-impact-fire-3"],
  "impact.ice": ["snd-impact-ice-1", "snd-impact-ice-2", "snd-impact-ice-3", "snd-impact-ice-4"],
  "impact.chain": ["snd-impact-chain-1", "snd-impact-chain-2", "snd-impact-chain-3"],
  "impact.arc": ["snd-impact-arc-1", "snd-impact-arc-2", "snd-impact-arc-3"],
  "impact.turn": ["snd-impact-turn-1", "snd-impact-turn-2", "snd-impact-turn-3"],
  "impact.meteor": ["snd-impact-meteor-1", "snd-impact-meteor-2"],
  "impact.blaze": ["snd-impact-blaze-1", "snd-impact-blaze-2"],
  "impact.frost": ["snd-impact-frost-1", "snd-impact-frost-2"],
  "impact.root": ["snd-impact-root-1", "snd-impact-root-2"],
  "potion": ["snd-potion-1", "snd-potion-2"],
  "hit.flesh": ["snd-hit-flesh-1", "snd-hit-flesh-2", "snd-hit-flesh-3", "snd-hit-flesh-4"],
  "hit.bone": ["snd-hit-bone-1", "snd-hit-bone-2", "snd-hit-bone-3", "snd-hit-bone-4"],
  "hit.metal": ["snd-hit-metal-1", "snd-hit-metal-2", "snd-hit-metal-3"],
  "hit.heavy": ["snd-hit-heavy-1", "snd-hit-heavy-2", "snd-hit-heavy-3"],
  "death.flesh": ["snd-death-flesh-1", "snd-death-flesh-2"],
  "death.fire": ["snd-death-fire-1", "snd-death-fire-2"],
  "death.ice": ["snd-death-ice-1", "snd-death-ice-2"],
  "dodge": ["snd-dodge-1", "snd-dodge-2", "snd-dodge-3"],
  "miss": ["snd-miss-1", "snd-miss-2", "snd-miss-3"],
  "teleport": ["snd-teleport-1", "snd-teleport-2"],
});

// The second bank, for the swamp, the frost and the signs. Its places are in score-data.js.
export const LANDS = Object.freeze(Object.keys(CLIPS).reduce((all, id) => {
  const name = 'land.' + id.replace(/-\d+$/, '');
  return {...all, [name]: [...(all[name] || []), id]};
}, {}));

export const BANK = Object.freeze({
  sampleRate: 44100,
  totalSec: 97.575,
  urls: Object.freeze({
    ogg: new URL('./snd-bank.ogg', import.meta.url).href,
    mp3: new URL('./snd-bank.mp3', import.meta.url).href,
  }),
  // Measured [startSec, durationSec] per format to account for codec framing/padding.
  offsets: Object.freeze({
    ogg: Object.freeze({
    "snd-hit-slime-1": [0.0, 0.254],
    "snd-hit-slime-2": [0.344, 0.2467],
    "snd-hit-slime-3": [0.6807, 0.2478],
    "snd-death-bone-1": [1.0185, 0.673],
    "snd-death-bone-2": [1.7815, 0.593],
    "snd-death-metal-1": [2.4645, 0.6221],
    "snd-death-metal-2": [3.1766, 0.6243],
    "snd-death-slime-1": [3.891, 0.4329],
    "snd-death-slime-2": [4.4139, 0.4403],
    "snd-contact-bone-1": [4.9442, 0.11],
    "snd-contact-bone-2": [5.1442, 0.11],
    "snd-contact-flesh-1": [5.3442, 0.14],
    "snd-contact-flesh-2": [5.5742, 0.14],
    "snd-loot-sweep-1": [5.8042, 0.5041],
    "snd-loot-sweep-2": [6.3983, 0.5026],
    "snd-hurt-1": [6.9908, 0.2284],
    "snd-hurt-2": [7.3093, 0.2446],
    "snd-hurt-3": [7.6438, 0.2265],
    "snd-hurt-4": [7.9603, 0.2391],
    "snd-hurt-big-1": [8.2894, 0.3824],
    "snd-hurt-big-2": [8.7618, 0.4033],
    "snd-poison-1": [9.2551, 0.24],
    "snd-poison-2": [9.5851, 0.24],
    "snd-poison-3": [9.9151, 0.24],
    "snd-contact-metal-1": [10.2451, 0.1747],
    "snd-contact-metal-2": [10.5098, 0.1922],
    "snd-contact-metal-3": [10.792, 0.2594],
    "snd-loot-coin-1": [11.1414, 0.2613],
    "snd-loot-coin-2": [11.4927, 0.3288],
    "snd-loot-coin-3": [11.9115, 0.34],
    "snd-loot-coin-4": [12.3415, 0.2982],
    "snd-loot-item-1": [12.7297, 0.4161],
    "snd-loot-item-2": [13.2357, 0.4292],
    "snd-loot-item-3": [13.7549, 0.4176],
    "snd-level-1": [14.2625, 1.3681],
    "snd-level-2": [15.7206, 1.3585],
    "snd-rare-1": [17.1691, 1.28],
    "snd-rare-2": [18.5391, 1.28],
    "snd-enhance-1": [19.9091, 1.0427],
    "snd-enhance-2": [21.0417, 1.0403],
    "snd-break-1": [22.1721, 0.8248],
    "snd-break-2": [23.0869, 0.8276],
    "snd-boon-1": [24.0045, 1.036],
    "snd-boon-2": [25.1305, 1.0191],
    "snd-graze-1": [26.2397, 0.3945],
    "snd-graze-2": [26.7242, 0.3942],
    "snd-graze-3": [27.2084, 0.3837],
    "snd-step-grass-1": [27.6821, 0.16],
    "snd-step-grass-2": [27.9321, 0.16],
    "snd-step-grass-3": [28.1821, 0.16],
    "snd-step-grass-4": [28.4321, 0.16],
    "snd-step-grass-5": [28.6821, 0.16],
    "snd-step-stone-1": [28.9321, 0.1187],
    "snd-step-stone-2": [29.1408, 0.144],
    "snd-step-stone-3": [29.3748, 0.1498],
    "snd-step-stone-4": [29.6146, 0.17],
    "snd-step-stone-5": [29.8746, 0.1254],
    "snd-charge-fire-1": [30.09, 0.5558],
    "snd-charge-fire-2": [30.7358, 0.563],
    "snd-charge-ice-1": [31.3889, 0.4717],
    "snd-charge-ice-2": [31.9506, 0.483],
    "snd-charge-spark-1": [32.5236, 0.5],
    "snd-charge-spark-2": [33.1136, 0.5],
    "snd-charge-storm-1": [33.7036, 1.0385],
    "snd-charge-storm-2": [34.8321, 1.0039],
    "snd-charge-1": [35.926, 0.3505],
    "snd-charge-2": [36.3666, 0.2968],
    "snd-charge-3": [36.7534, 0.36],
    "snd-cast-light-1": [37.2033, 0.2753],
    "snd-cast-light-2": [37.5687, 0.2783],
    "snd-cast-light-3": [37.937, 0.2764],
    "snd-cast-light-4": [38.3033, 0.2809],
    "snd-cast-fire-1": [38.6743, 0.5326],
    "snd-cast-fire-2": [39.2969, 0.5223],
    "snd-cast-fire-3": [39.9092, 0.5295],
    "snd-cast-ice-1": [40.5286, 0.5381],
    "snd-cast-ice-2": [41.1568, 0.5504],
    "snd-cast-ice-3": [41.7971, 0.5674],
    "snd-cast-chain-1": [42.4545, 0.5567],
    "snd-cast-chain-2": [43.1012, 0.5514],
    "snd-cast-chain-3": [43.7426, 0.5632],
    "snd-cast-heal-1": [44.3957, 1.3629],
    "snd-cast-heal-2": [45.8487, 1.3427],
    "snd-cast-heal-3": [47.2814, 1.364],
    "snd-cast-turn-1": [48.7354, 0.6633],
    "snd-cast-turn-2": [49.4886, 0.6544],
    "snd-cast-summon-1": [50.233, 1.2244],
    "snd-cast-summon-2": [51.5474, 1.2178],
    "snd-cast-aegis-1": [52.8553, 1.0616],
    "snd-cast-aegis-2": [54.0068, 1.023],
    "snd-cast-siphon-1": [55.1198, 0.8433],
    "snd-cast-siphon-2": [56.0531, 0.859],
    "snd-impact-light-1": [57.0021, 0.4541],
    "snd-impact-light-2": [57.5463, 0.4487],
    "snd-impact-light-3": [58.085, 0.4531],
    "snd-impact-light-4": [58.628, 0.4168],
    "snd-impact-fire-1": [59.1348, 0.8168],
    "snd-impact-fire-2": [60.0417, 0.841],
    "snd-impact-fire-3": [60.9727, 0.8481],
    "snd-impact-ice-1": [61.9108, 0.6767],
    "snd-impact-ice-2": [62.6775, 0.6947],
    "snd-impact-ice-3": [63.4622, 0.6655],
    "snd-impact-ice-4": [64.2177, 0.6941],
    "snd-impact-chain-1": [65.0019, 0.4607],
    "snd-impact-chain-2": [65.5526, 0.4653],
    "snd-impact-chain-3": [66.1078, 0.4552],
    "snd-impact-arc-1": [66.653, 0.1602],
    "snd-impact-arc-2": [66.9032, 0.1564],
    "snd-impact-arc-3": [67.1497, 0.1589],
    "snd-impact-turn-1": [67.3986, 1.33],
    "snd-impact-turn-2": [68.8186, 1.33],
    "snd-impact-turn-3": [70.2385, 1.33],
    "snd-impact-meteor-1": [71.6585, 1.319],
    "snd-impact-meteor-2": [73.0676, 1.2194],
    "snd-impact-blaze-1": [74.377, 1.0589],
    "snd-impact-blaze-2": [75.5259, 1.0541],
    "snd-impact-frost-1": [76.6699, 1.0261],
    "snd-impact-frost-2": [77.7861, 1.0413],
    "snd-impact-root-1": [78.9174, 0.884],
    "snd-impact-root-2": [79.8914, 0.9054],
    "snd-potion-1": [80.8868, 0.4955],
    "snd-potion-2": [81.4723, 0.4939],
    "snd-hit-flesh-1": [82.0562, 0.2795],
    "snd-hit-flesh-2": [82.4257, 0.2698],
    "snd-hit-flesh-3": [82.7856, 0.2666],
    "snd-hit-flesh-4": [83.1421, 0.2403],
    "snd-hit-bone-1": [83.4724, 0.2033],
    "snd-hit-bone-2": [83.7657, 0.2422],
    "snd-hit-bone-3": [84.0979, 0.2447],
    "snd-hit-bone-4": [84.4326, 0.242],
    "snd-hit-metal-1": [84.7646, 0.4211],
    "snd-hit-metal-2": [85.2757, 0.4086],
    "snd-hit-metal-3": [85.7743, 0.4179],
    "snd-hit-heavy-1": [86.2822, 0.4685],
    "snd-hit-heavy-2": [86.8407, 0.3959],
    "snd-hit-heavy-3": [87.3266, 0.435],
    "snd-death-flesh-1": [87.8516, 0.457],
    "snd-death-flesh-2": [88.3986, 0.4593],
    "snd-death-fire-1": [88.948, 0.8644],
    "snd-death-fire-2": [89.9024, 0.8595],
    "snd-death-ice-1": [90.8519, 0.8389],
    "snd-death-ice-2": [91.7808, 0.8534],
    "snd-dodge-1": [92.7241, 0.3993],
    "snd-dodge-2": [93.2134, 0.3979],
    "snd-dodge-3": [93.7013, 0.4032],
    "snd-miss-1": [94.1945, 0.2607],
    "snd-miss-2": [94.5452, 0.2615],
    "snd-miss-3": [94.8966, 0.2547],
    "snd-teleport-1": [95.2414, 1.0601],
    "snd-teleport-2": [96.3915, 1.0933],
    }),
    mp3: Object.freeze({
    "snd-hit-slime-1": [0.0, 0.254],
    "snd-hit-slime-2": [0.344, 0.2467],
    "snd-hit-slime-3": [0.6807, 0.2478],
    "snd-death-bone-1": [1.0185, 0.673],
    "snd-death-bone-2": [1.7815, 0.593],
    "snd-death-metal-1": [2.4645, 0.6221],
    "snd-death-metal-2": [3.1766, 0.6243],
    "snd-death-slime-1": [3.891, 0.4329],
    "snd-death-slime-2": [4.4139, 0.4403],
    "snd-contact-bone-1": [4.9442, 0.11],
    "snd-contact-bone-2": [5.1442, 0.11],
    "snd-contact-flesh-1": [5.3442, 0.14],
    "snd-contact-flesh-2": [5.5742, 0.14],
    "snd-loot-sweep-1": [5.8042, 0.5041],
    "snd-loot-sweep-2": [6.3983, 0.5026],
    "snd-hurt-1": [6.9908, 0.2284],
    "snd-hurt-2": [7.3093, 0.2446],
    "snd-hurt-3": [7.6438, 0.2265],
    "snd-hurt-4": [7.9603, 0.2391],
    "snd-hurt-big-1": [8.2894, 0.3824],
    "snd-hurt-big-2": [8.7618, 0.4033],
    "snd-poison-1": [9.2551, 0.24],
    "snd-poison-2": [9.5851, 0.24],
    "snd-poison-3": [9.9151, 0.24],
    "snd-contact-metal-1": [10.2451, 0.1747],
    "snd-contact-metal-2": [10.5098, 0.1922],
    "snd-contact-metal-3": [10.792, 0.2594],
    "snd-loot-coin-1": [11.1414, 0.2613],
    "snd-loot-coin-2": [11.4927, 0.3288],
    "snd-loot-coin-3": [11.9115, 0.34],
    "snd-loot-coin-4": [12.3415, 0.2982],
    "snd-loot-item-1": [12.7297, 0.4161],
    "snd-loot-item-2": [13.2357, 0.4292],
    "snd-loot-item-3": [13.7549, 0.4176],
    "snd-level-1": [14.2625, 1.3681],
    "snd-level-2": [15.7206, 1.3585],
    "snd-rare-1": [17.1691, 1.28],
    "snd-rare-2": [18.5391, 1.28],
    "snd-enhance-1": [19.9091, 1.0427],
    "snd-enhance-2": [21.0417, 1.0403],
    "snd-break-1": [22.1721, 0.8248],
    "snd-break-2": [23.0869, 0.8276],
    "snd-boon-1": [24.0045, 1.036],
    "snd-boon-2": [25.1305, 1.0191],
    "snd-graze-1": [26.2397, 0.3945],
    "snd-graze-2": [26.7242, 0.3942],
    "snd-graze-3": [27.2084, 0.3837],
    "snd-step-grass-1": [27.6821, 0.16],
    "snd-step-grass-2": [27.9321, 0.16],
    "snd-step-grass-3": [28.1821, 0.16],
    "snd-step-grass-4": [28.4321, 0.16],
    "snd-step-grass-5": [28.6821, 0.16],
    "snd-step-stone-1": [28.9321, 0.1187],
    "snd-step-stone-2": [29.1408, 0.144],
    "snd-step-stone-3": [29.3748, 0.1498],
    "snd-step-stone-4": [29.6146, 0.17],
    "snd-step-stone-5": [29.8746, 0.1254],
    "snd-charge-fire-1": [30.09, 0.5558],
    "snd-charge-fire-2": [30.7358, 0.563],
    "snd-charge-ice-1": [31.3889, 0.4717],
    "snd-charge-ice-2": [31.9506, 0.483],
    "snd-charge-spark-1": [32.5236, 0.5],
    "snd-charge-spark-2": [33.1136, 0.5],
    "snd-charge-storm-1": [33.7036, 1.0385],
    "snd-charge-storm-2": [34.8321, 1.0039],
    "snd-charge-1": [35.926, 0.3505],
    "snd-charge-2": [36.3666, 0.2968],
    "snd-charge-3": [36.7534, 0.36],
    "snd-cast-light-1": [37.2033, 0.2753],
    "snd-cast-light-2": [37.5687, 0.2783],
    "snd-cast-light-3": [37.937, 0.2764],
    "snd-cast-light-4": [38.3033, 0.2809],
    "snd-cast-fire-1": [38.6743, 0.5326],
    "snd-cast-fire-2": [39.2969, 0.5223],
    "snd-cast-fire-3": [39.9092, 0.5295],
    "snd-cast-ice-1": [40.5286, 0.5381],
    "snd-cast-ice-2": [41.1568, 0.5504],
    "snd-cast-ice-3": [41.7971, 0.5674],
    "snd-cast-chain-1": [42.4545, 0.5567],
    "snd-cast-chain-2": [43.1012, 0.5514],
    "snd-cast-chain-3": [43.7426, 0.5632],
    "snd-cast-heal-1": [44.3957, 1.3629],
    "snd-cast-heal-2": [45.8487, 1.3427],
    "snd-cast-heal-3": [47.2814, 1.364],
    "snd-cast-turn-1": [48.7354, 0.6633],
    "snd-cast-turn-2": [49.4886, 0.6544],
    "snd-cast-summon-1": [50.233, 1.2244],
    "snd-cast-summon-2": [51.5474, 1.2178],
    "snd-cast-aegis-1": [52.8553, 1.0616],
    "snd-cast-aegis-2": [54.0068, 1.023],
    "snd-cast-siphon-1": [55.1198, 0.8433],
    "snd-cast-siphon-2": [56.0531, 0.859],
    "snd-impact-light-1": [57.0021, 0.4541],
    "snd-impact-light-2": [57.5463, 0.4487],
    "snd-impact-light-3": [58.085, 0.4531],
    "snd-impact-light-4": [58.628, 0.4168],
    "snd-impact-fire-1": [59.1348, 0.8168],
    "snd-impact-fire-2": [60.0417, 0.841],
    "snd-impact-fire-3": [60.9727, 0.8481],
    "snd-impact-ice-1": [61.9108, 0.6767],
    "snd-impact-ice-2": [62.6775, 0.6947],
    "snd-impact-ice-3": [63.4622, 0.6655],
    "snd-impact-ice-4": [64.2177, 0.6941],
    "snd-impact-chain-1": [65.0019, 0.4607],
    "snd-impact-chain-2": [65.5526, 0.4653],
    "snd-impact-chain-3": [66.1078, 0.4552],
    "snd-impact-arc-1": [66.653, 0.1602],
    "snd-impact-arc-2": [66.9032, 0.1564],
    "snd-impact-arc-3": [67.1497, 0.1589],
    "snd-impact-turn-1": [67.3986, 1.33],
    "snd-impact-turn-2": [68.8186, 1.33],
    "snd-impact-turn-3": [70.2385, 1.33],
    "snd-impact-meteor-1": [71.6585, 1.319],
    "snd-impact-meteor-2": [73.0676, 1.2194],
    "snd-impact-blaze-1": [74.377, 1.0589],
    "snd-impact-blaze-2": [75.5259, 1.0541],
    "snd-impact-frost-1": [76.6699, 1.0261],
    "snd-impact-frost-2": [77.7861, 1.0413],
    "snd-impact-root-1": [78.9174, 0.884],
    "snd-impact-root-2": [79.8914, 0.9054],
    "snd-potion-1": [80.8868, 0.4955],
    "snd-potion-2": [81.4723, 0.4939],
    "snd-hit-flesh-1": [82.0562, 0.2795],
    "snd-hit-flesh-2": [82.4257, 0.2698],
    "snd-hit-flesh-3": [82.7856, 0.2666],
    "snd-hit-flesh-4": [83.1421, 0.2403],
    "snd-hit-bone-1": [83.4724, 0.2033],
    "snd-hit-bone-2": [83.7657, 0.2422],
    "snd-hit-bone-3": [84.0979, 0.2447],
    "snd-hit-bone-4": [84.4326, 0.242],
    "snd-hit-metal-1": [84.7646, 0.4211],
    "snd-hit-metal-2": [85.2757, 0.4086],
    "snd-hit-metal-3": [85.7743, 0.4179],
    "snd-hit-heavy-1": [86.2822, 0.4685],
    "snd-hit-heavy-2": [86.8407, 0.3959],
    "snd-hit-heavy-3": [87.3266, 0.435],
    "snd-death-flesh-1": [87.8516, 0.457],
    "snd-death-flesh-2": [88.3986, 0.4593],
    "snd-death-fire-1": [88.948, 0.8644],
    "snd-death-fire-2": [89.9024, 0.8595],
    "snd-death-ice-1": [90.8519, 0.8389],
    "snd-death-ice-2": [91.7808, 0.8534],
    "snd-dodge-1": [92.7241, 0.3993],
    "snd-dodge-2": [93.2134, 0.3979],
    "snd-dodge-3": [93.7013, 0.4032],
    "snd-miss-1": [94.1945, 0.2607],
    "snd-miss-2": [94.5452, 0.2615],
    "snd-miss-3": [94.8966, 0.2547],
    "snd-teleport-1": [95.2414, 1.0601],
    "snd-teleport-2": [96.3915, 1.0933],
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
const CAST_AS = {siphon: ['siphon', 1], chain: ['chain', 1], root: ['summon', 1.3], rally: ['summon', 1.15], mend: ['heal', 0.9], meteor: ['fire', 0.72], blaze: ['fire', 0.88], frost: ['ice', 0.85], aegis: ['aegis', 1], venom: ['siphon', 0.75], nova: ['ice', 0.74]};
// How each kind of magic gathers before it is let go.
const CHARGE_AS = {fire: 'charge.fire', blaze: 'charge.fire', ice: 'charge.ice', frost: 'charge.ice', nova: 'charge.ice', chain: 'charge.spark', meteor: 'charge.storm', summon: 'charge.spark'};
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
  const { type, kind, elite, by, item, lethal, count, sweep, skill, surface, look, big, heavy, hop } = event;
  const mat = material(kind, elite);

  switch (type) {
    case 'attack': {
      const list = [cue('hit.' + mat, 0.92, 0, [0.94, 1.07])];
      if (heavy) list.push(cue('hit.heavy', 0.8, 0, [0.95, 1.05]));
      if (lethal) list.push(...deathCues(mat, 'attack', 45, 0.92));
      return list;
    }
    case 'light': {
      const list = [
        cue('impact.light', 0.82, 0, [0.9, 1.1]),
        cue('hit.' + mat, 0.5, 14, [0.94, 1.08]),
      ];
      if (lethal) list.push(...deathCues(mat, 'light', 55, 0.90));
      return list;
    }
    case 'fire': {
      const list = [
        cue('impact.fire', 0.96, 0, [0.93, 1.05]),
        cue('hit.' + mat, 0.45, 18, [0.92, 1.06]),
      ];
      if (lethal) list.push(...deathCues(mat, 'fire', 65, 0.90));
      return list;
    }
    case 'ice': {
      const list = [
        cue('impact.ice', 0.92, 0, [0.95, 1.07]),
        cue('hit.' + mat, 0.4, 16, [0.94, 1.06]),
      ];
      if (lethal) list.push(...deathCues(mat, 'ice', 55, 0.92));
      return list;
    }
    case 'turn': {
      const list = [
        cue('impact.turn', 1.0, 0, [0.97, 1.03]),
        cue('hit.' + mat, 0.4, 20, [0.93, 1.05]),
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
      return [cue('cast.' + k, gain, 0, k === 'light' ? [0.88, 1.14] : [0.96, 1.05])];
    }
    case 'hurt':
      // Cloth and a dull blow. Only a hard one stands out.
      return big ? [cue('hurt.big', 0.8, 0, [0.94, 1.05])] : [cue('hurt', 0.42, 0, [0.92, 1.1])];
    case 'poison':
      return [cue('poison', 0.3, 0, [0.92, 1.1])];
    case 'charge':
      return [cue(CHARGE_AS[skill] || 'charge', skill === 'light' ? 0.2 : 0.36, 0, [0.96, 1.05])];
    case 'drain':
      return [cue('cast.siphon', 0.45, 0, [1.1, 1.2])];
    case 'rare':
      return [cue('rare', 1, 0, [0.99, 1.01])];
    case 'enhance':
    case 'break':
      return [cue(type, 0.95, 0, [0.99, 1.01])];
    case 'teleport':
      return [cue('teleport', 0.8, 0, [0.98, 1.02])];
    case 'siphon':
      return [cue('cast.siphon', 0.8, 0, [0.95, 1.05]), cue('hit.' + mat, 0.45, 10, [0.8, 0.9])];
    case 'chain':
      return hop ? [cue('impact.arc', 0.7, 0, [0.9 + 0.12 * hop, 0.96 + 0.12 * hop])] : [cue('impact.chain', 0.92, 0, [0.96, 1.05])];
    case 'root':
      return [cue('impact.root', 0.88, 0, [0.95, 1.05])];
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
      if (skill === 'nova') return [cue('land.nova', 1, 0, [0.97, 1.03])];
      if (skill === 'meteor') return [cue('impact.meteor', 1, 0, [0.96, 1.02])];
      return [cue(skill === 'frost' ? 'impact.frost' : 'impact.blaze', 1, 0, [0.96, 1.04])];
    case 'aegis':
      return [cue('cast.aegis', 0.85, 0, [0.98, 1.03])];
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

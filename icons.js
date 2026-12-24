// Original miniature illustrations. The shared 96-unit grid is rendered at device scale.
const cache = new Map();
const ink = '#150e10', gold = 'url(#gold)', gem = 'url(#gem)', white = '#ffffec',
  iron = 'url(#iron)', silver = 'url(#silver)', leather = 'url(#leather)';
const palettes = {
  light: ['#4aa0ff','#0b2f86'], turn: ['#ffe86b','#994208'],
  fire: ['#ff5909','#8a0c09'], ice: ['#00dcff','#083eaf'],
  heal: ['#43ea76','#025730'], summon: ['#1fead7','#00606f'],
  attack: ['#c267ff','#50228a'], mana: ['#76bfff','#293f9e'],
  power: ['#ff8845','#982217'], red: ['#ff2830','#840417'],
  orange: ['#ff9711','#a13106'], blue: ['#2688ff','#0813a1'],
  green: ['#69eb18','#07561e'], antidote: ['#d566ff','#5e2083'],
  blink: ['#ad7bff','#582597'], home: ['#68ccfa','#204787'],
  pet: ['#77ddd2','#147688'], lock: ['#ffa454','#b42913'],
  book: ['#e67751','#8a2816'], robe: ['#6981e9','#252965'],
  cape: ['#ed4461','#761126'], hat: ['#a375ff','#382a70'],
  crown: ['#7aeaff','#1d4f9c'], gloves: ['#4ee0cc','#145463'],
  boots: ['#e0a154','#5c3112'], ring: ['#8ed8ff','#2744a6'],
  amulet: ['#68f0ff','#16528f'], belt: ['#de9e52','#5e3616'],
  shield: ['#5cc0ff','#193b80'],
};
function path(d, fill = gold, stroke = 'none', width = 2) {
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
}
function line(d, stroke = gold, width = 3) {
  return path(d, 'none', stroke, width);
}
function dot(x, y, r, fill = white, stroke = 'none', width = 1) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
}
function ellipse(cx, cy, rx, ry, fill = gold, stroke = 'none', width = 2) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
}
function group(transform, content) {
  return `<g transform="${transform}">${content}</g>`;
}
function star(x, y, size) {
  return group(`translate(${x} ${y}) scale(${size / 10})`, path('M0 -14L2 -2 11 0 2 2 0 14 -2 2 -11 0 -2 -2Z', white));
}
const skull =
  path('M30 57C15 9 81 9 66 57L68 63 60 67 58 76 38 76 36 67 28 63Z', 'url(#bone)', ink, 3) +
  path('M28 45Q32 21 56 27L50 32Q32 32 28 45', white) +
  path('M31 46Q45 48 45 55C32 64 29 55 31 46M65 46Q51 48 51 55C64 64 67 55 65 46M48 56L43 64 53 64Z', '#14121d') +
  line('M42 70V76M48 69V76M54 70V76', ink, 2) +
  dot(38,53,3,gem) + dot(58,53,3,gem);
const cross = 'M40 14H56V36H77V52H56V79H40V52H19V36H40Z';
const crystal =
  path('M48 9L65 39 48 83 31 39Z', gem, '#affbff', 2) +
  path('M48 9V44L31 39Z', '#edffff') + path('M48 44L65 39 48 83Z', '#1640a8') +
  line('M48 9V83M31 39L48 44 65 39', '#b3faff', 2);
const staff = group('rotate(39 48 48)',
  path('M43 32H53L51 89 48 95 45 89Z','#6b2b11',ink,3) +
  line('M46 34L47 87', '#ffc770', 2) +
  path('M32 10Q24 36 42 39L38 47 48 43 58 47 54 39Q72 36 64 10L59 24 48 30 37 24Z', gold, ink) +
  path('M48 0L60 15 48 34 36 15Z', gem,'#ffebac',2) +
  path('M48 1L48 18 38 15Z',white) + star(44,12,5));
const flask =
  path('M39 12H57L55 31Q55 36 66 41C86 53 79 84 56 85H40C17 84 10 53 30 41Q41 36 41 31Z','#172436','#faecd0',2) +
  path('M23 51Q38 44 49 49T73 49C85 91 10 97 23 51Z',gem) +
  path('M24 52Q37 45 48 50T72 50Q58 57 48 53T24 52','#ffe9cd') +
  path('M35 11L38 25H58L61 11Z','#bc7030',ink) +
  path('M34 19H62V28H34Z',gold,ink) +
  line('M42 30Q44 36 32 42Q17 54 27 70','#fffbde',3) +
  line('M55 32Q56 37 62 39M67 69L64 73','#fff5da',2) +
  dot(37,61,4) + dot(47,71,2) + star(65,47,7);
const scroll = group('rotate(29 48 48)',
  path('M17 19Q20 12 29 15H69Q80 15 77 28H69V74Q69 82 61 82H21Q13 80 15 69H24V28Q14 29 17 19Z','url(#bone)',ink,3) +
  path('M21 18H66L61 27H20Z',gold) +
  line('M25 28H63M24 69H57Q54 79 62 81','#653411',3) +
  line('M31 35H57M31 41H52M31 47H59M31 53H45','#805023',2) +
  path('M50 59L46 81 55 75 62 87 65 58Z','#850d1c',ink) +
  dot(57,56,12,'#a92415',gold,3));
const artwork = {
  shop:'<path fill="url(#gold)" d="M16 23H80L88 45Q80 58 70 46Q60 59 49 46Q38 59 27 46Q18 58 8 45ZM17 55H25V73H70V55H79V81H17ZM33 60H63V68H33Z"/>',
  menu:'<path fill="url(#gold)" d="M18 23H78V31H18ZM18 44H78V52H18ZM18 65H78V73H18Z"/>',
  light: path('M2 90L46 48 17 44 82 4 61 36 80 36Z','#2f86ff','#0c2f78',3) +
    path('M12 80L53 45 31 42 77 9 54 39 72 38Z',white) +
    line('M14 60L29 50M44 74L78 47M15 34L50 16','#ffd559',2) + star(53,43,12),
  fire: path('M17 82Q2 53 43 35L31 35Q46 22 64 21L88 2 74 30 93 19Q89 46 69 53L82 51Q60 98 17 82Z','#df2703') +
    path('M17 78Q4 54 56 34L48 45 78 26Q50 67 73 54Q50 89 17 78Z','#ff9a0a') +
    dot(34,62,21,'url(#ember)') + path('M20 74Q14 56 38 48L32 56 51 51Q43 55 42 66L47 63Q33 82 20 74Z',white) +
    line('M12 48L31 29M34 22L50 12M65 75L82 62','#ffbb39',2),
  ice: group('translate(-16 17) rotate(-40 48 48) scale(.82)',crystal) +
    group('translate(32 15) rotate(40 48 48) scale(.82)',crystal) + crystal + star(39,31,10) + star(62,51,7),
  turn: path('M33 0H63L58 49 85 82 49 74 8 84 37 49Z',gem) +
    group('translate(12 27) scale(.75)',skull) +
    path('M45 0H51L53 34 83 40 53 45 48 79 43 45 13 40 43 34Z',white) +
    line('M15 58L24 64M76 59L69 67M24 17L31 31M72 16L65 31','#ffe794',3),
  heal: dot(48,45,34,'none','#95ffac',2) + path(cross,gem,'#f3ffd7',3) +
    line('M48 20V70M26 44H69',white,5) + star(52,41,10) + star(23,65,7),
  summon: path('M20 79Q4 43 27 19L32 30 48 8 64 30 69 19Q92 43 76 79L48 87Z',gem,ink) +
    path('M19 77L26 44 48 22 70 44 77 77 48 86Z','#062634') + skull + star(38,52,5),
  attack: staff,
  mana: group('translate(-1 2) rotate(38 48 48)',
    path('M45 36H51L50 85L48 91L46 85Z', '#3d2218', ink, 2.6) +
    line('M47 38V83', '#c9a476', 1.6) +
    path('M44 43H52V47H44ZM45 55H51V59H45ZM45 77H51L48 90Z', silver, ink, 1.5) +
    path('M31 16Q25 36 44 42L48 46L52 42Q71 36 65 16Q63 29 53 34L48 37L43 34Q33 29 31 16Z', gold, ink, 2.4) +
    line('M32 19Q29 33 45 39', '#fff6cc', 1.6) +
    path('M37 23Q36 33 48 36Q60 33 59 23Q56 30 48 31Q40 30 37 23Z', silver, ink, 1.4) +
    path('M48 4L59 18L48 32L37 18Z', gem, '#c4f2ff', 2) +
    path('M48 6V18L39 18Z', '#f2ffff') +
    path('M48 18L57 18L48 30Z', '#1b388f') +
    line('M48 6V30M39 18H57', '#c4f2ff', 1.2) +
    star(43, 13, 5) + dot(33, 11, 2.2, '#b5ecff') + dot(63, 13, 1.8, '#b5ecff')),
  power: group('translate(-2 3) rotate(38 48 48) scale(.94)',
    path('M43 38H53L52 84H44Z', '#2d1c19', ink, 2.8) +
    line('M46 40V82', '#9e6b4a', 2) +
    path('M41 44H55V49H41ZM42 61H54V66H42ZM40 82H56L52 92H44Z', gold, ink, 2) +
    path('M22 26L33 18L40 31L48 35L56 31L63 18L74 26L63 40L54 44H42L33 40Z', gold, ink, 2.6) +
    line('M25 26L34 21L41 34', '#fff2b5', 1.8) +
    path('M48 3L54 15L48 19L42 15Z', gold, ink, 2.2) +
    line('M48 5V16', '#fff8d4', 1.6) +
    dot(48, 25, 11.5, gem, ink, 2.4) +
    dot(46, 23, 6.5, 'url(#ember)') +
    dot(44, 20, 3, '#fff9d6') +
    path('M35 29L41 25L39 35Z', gold, ink, 1.8) +
    path('M61 29L55 25L57 35Z', gold, ink, 1.8) +
    path('M44 36H52L48 29Z', gold, ink, 1.8) +
    star(43, 20, 5)),
  lock: dot(48,48,27,'none',gold,6) + line('M48 10V32M48 64V86M10 48H32M64 48H86',white,5) + dot(48,48,7,gem),
  pet: path('M21 69Q20 61 38 44Q48 35 58 44Q76 61 75 69C72 83 55 72 48 72S25 83 21 69Z',gold,ink) +
    [[18,40],[36,25],[60,25],[78,40]].map(([x,y])=>dot(x,y,9,gem,white,2)).join(''),
  weaponScroll: scroll + line('M51 64L63 48M51 55L59 61',white,3),
  armorScroll: scroll + path('M49 49L57 46 65 49Q66 59 57 65Q48 59 49 49',gold),
  blink: dot(48,48,32,'none',gold,3) + line('M23 46Q28 19 55 28T69 62Q48 82 34 58T54 42',white,5) + star(56,46,9),
  home: path('M12 44L48 13 84 44H72V78H24V44Z',gold,ink,3) + path('M39 78V52Q48 42 57 52V78Z',ink),
  hat: path('M11 65Q48 84 85 65Q74 79 48 81Q22 79 11 65Z', '#1e123b', ink, 2.5) +
    path('M11 64Q28 50 48 51Q68 50 85 64Q68 77 48 77Q28 77 11 64Z', gem, ink, 3) +
    line('M13 64Q30 75 48 75Q66 75 83 64', gold, 2.6) +
    path('M25 58Q30 33 44 18Q56 8 74 22Q62 21 57 30Q63 42 71 58Q48 66 25 58Z', gem, ink, 3) +
    path('M56 28Q50 38 56 57L70 57Q63 42 56 28Z', '#281854') +
    path('M35 55Q38 35 48 21Q41 34 42 55Z', '#c9adff') +
    line('M44 19Q56 10 72 21', '#ffe8a3', 1.8) +
    path('M25 54Q48 63 71 54L72 62Q48 71 24 62Z', gold, ink, 2.5) +
    line('M27 57Q48 65 69 57', '#fff4c4', 1.6) +
    path('M41 55H55V68H41Z', gold, ink, 2.2) +
    path('M48 57L52 61.5 48 66 44 61.5Z', '#d6b3ff', '#1e123b', 1.4) +
    star(46, 59, 4.5),
  robe: path('M32 19L13 55L27 60L32 47L31 53L22 83Q48 86 74 83L65 53L64 47L69 60L83 55L64 19Q48 27 32 19Z', gem, ink, 3) +
    path('M35 19Q48 31 61 19Q48 14 35 19Z', '#16173d', ink, 2.2) +
    path('M17 53L31 24L33 45L26 57Z', '#1f235c') +
    path('M79 53L65 24L63 45L70 57Z', '#1b1f52') +
    path('M32 56L26 81H36L39 56Z', '#222866') +
    path('M64 56L70 81H60L57 56Z', '#1d2259') +
    line('M42 57L39 81M54 57L57 81', '#8ea8ff', 1.8) +
    path('M33 20L48 41L63 20L57 18L48 33L39 18Z', gold, ink, 2) +
    line('M15 53L27 58M81 53L69 58', gold, 3.2) +
    line('M24 81Q48 84 72 81', gold, 3.2) +
    path('M45 39H51V83H45Z', gold, ink, 1.8) +
    path('M30 49Q48 54 66 49L65 55Q48 60 31 55Z', gold, ink, 2.2) +
    line('M44 56L40 70M52 56L56 70', gold, 2.6) +
    dot(40, 71, 2.3, gold, ink, 1) + dot(56, 71, 2.3, gold, ink, 1) +
    dot(48, 53, 4.2, '#92d2ff', ink, 1.8) + dot(47, 52, 1.5, white),
  cape: path('M25 24Q34 15 48 18Q62 15 71 24L66 34Q48 30 30 34Z', '#3a0714', ink, 2.6) +
    path('M27 29L15 72Q29 83 45 78L75 73L66 28Z', '#4d0a1a', ink, 2.8) +
    path('M26 24Q36 22 48 26Q60 22 70 24Q75 45 84 69Q69 83 51 77Q34 86 15 75Q23 52 26 24Z', gem, ink, 3) +
    path('M37 32L25 75Q32 79 39 76L44 33Z', '#6e0d24') +
    path('M54 31L60 75Q68 78 74 74L61 30Z', '#5e0a1e') +
    line('M48 33L47 75M32 35L21 71M64 34L77 67', '#ff92a8', 2) +
    line('M16 74Q34 84 51 76Q68 81 83 68', gold, 3) +
    line('M26 26Q22 50 16 73M70 26Q75 46 83 67', gold, 2.2) +
    path('M20 26Q26 14 48 16Q70 14 76 26Q69 36 58 31Q48 27 38 31Q27 36 20 26Z', '#a81837', ink, 2.8) +
    path('M35 20Q48 15 61 20Q55 28 48 28Q41 28 35 20Z', '#22060d', ink, 2) +
    line('M21 25Q28 15 48 16Q68 15 75 25', gold, 2.4) +
    line('M31 30Q48 41 65 30', gold, 3) +
    line('M33 31Q48 40 63 31', '#fff5c8', 1.2) +
    dot(31, 29, 5.5, gold, ink, 2) + dot(65, 29, 5.5, gold, ink, 2) +
    dot(31, 29, 2.2, '#ff9aa8') + dot(65, 29, 2.2, '#ff9aa8') + star(31, 28, 4.5),
  book: group('rotate(19 48 48)',path('M18 17Q18 11 27 11H72V83H27Q18 83 18 77Z',gem,gold,3) +
    path('M27 70H72V80H27Q18 75 27 70Z','url(#bone)') + line('M30 12V69',gold,3) + star(51,41,15)),
  bag: path('M17 38L32 25H64L79 38 83 75 72 82H24L13 75Z','#7e421d',gold,3) +
    line('M35 26V21Q48 4 61 21V26',gold,6) + path('M18 36H78L70 51 48 59 26 51Z',gold,ink) +
    path('M40 50H56V66H40Z',ink,gold,3),
  pick: path('M32 35L24 13Q43 24 69 13L61 35C94 70 75 83 48 83S2 70 32 35Z','#aa5d26',gold,3) +
    line('M30 33H65M34 40Q22 51 24 62',gold,5) + dot(52,60,15,gold,ink,2) + star(52,60,8),
  minimap: path('M12 22L36 13 60 22 84 13V73L60 82 36 73 12 82Z','url(#bone)',ink,3) +
    line('M36 14V72M60 22V82','#8c5422',3) + path('M32 64L50 23 67 64 50 54Z','#972b13',ink),
  save: path('M15 15H68L81 28V81H15Z',gold,ink,3) + path('M27 15V39H63V15M27 80V51H69V80',ink) +
    line('M51 19V33M35 60H61M35 70H61',gold,4),
  settings: Array.from({length:8},(_,i)=>group('rotate('+45*i+' 48 48)',path('M42 10H54L57 29H39Z'))).join('') +
    dot(48,48,26,gold) + dot(48,48,13,ink),
};
const speaker = path('M12 36H25L46 16V80L25 60H12Z',gold,ink,2);
artwork.sound = speaker + line('M56 32Q70 48 56 64M66 20Q90 48 66 76','#ffdf94',5);
artwork.mute = speaker + line('M57 36L79 60M57 60L79 36','#ff795b',6);
for (const key of ['red','orange','blue','green','antidote']) artwork[key] = flask;

const corners = Array.from({length:4},(_,i) => group('rotate('+90*i+' 48 48)',
  path('M3 3H25L17 6H11L6 11V17L3 25Z') + dot(8,8,2,white))).join('');
const motes = Array.from({length:24},(_,i) =>
  dot(9 + i*43%78,10 + i*i*11%77,i%4===0 ? 1.8 : 1)).join('');
function gradient(id, colors, radial=false) {
  const tag = radial ? 'radialGradient' : 'linearGradient';
  const coords = radial ? 'fx="39%" fy="35%"' : 'x2="35%" y2="100%"';
  const stops = colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('');
  return `<${tag} id="${id}" ${coords}>${stops}</${tag}>`;
}
const metals = gradient('gold',['#fff6c5','#c28236','#ffdc86','#7e491d','#d89e4a']) +
  gradient('bone',['#fffdee','#efdaac','#795840','#c8ac72']) +
  gradient('ember',['#fff','#fff876','#ff8c00','#f32900'],true) +
  gradient('iron',['#9aa4bc','#474f66','#1a1e2b','#59627d']) +
  gradient('silver',['#ffffff','#cad8ec','#6c7c96','#e3edf9']) +
  gradient('leather',['#cb8545','#854a21','#3e1e0c','#6e3a18']);

/** Returns a standalone URL suitable for an image source or quoted CSS url(). */
const sigils={
  warden:'M48 12 79 23Q82 65 48 84Q14 65 17 23ZM48 26V71Q67 55 67 31Z',
  owl:'M16 16 48 31 80 16 72 65 48 83 24 65ZM25 41 39 38 43 52 29 54ZM71 41 57 38 53 52 67 54ZM43 57 53 57 48 67Z',
  raven:'M11 10 37 32 48 42 59 32 85 10 76 44 56 58 60 83 48 73 36 83 40 58 20 44Z',
  knight:'M18 73 25 27 48 11 71 27 78 73 57 82 53 54 68 44 28 44 43 54 39 82Z'
};
for(const [k,d] of Object.entries(sigils))artwork[k]=path(d,gold,white)+'';
artwork.crown =
  path('M22 66Q48 56 74 66L70 53Q48 45 26 53Z', '#4d2b10', ink, 2.5) +
  path('M27 57Q48 39 69 57Q48 64 27 57Z', '#172c59', ink, 2) +
  path('M22 71L15 29L30 48L33 24L42 46L48 15L54 46L63 24L66 48L81 29L74 71Q48 80 22 71Z', gold, ink, 3) +
  path('M24 67Q48 75 72 67L74 60Q48 68 22 60Z', '#9a6124', ink, 1.8) +
  line('M24 61Q48 69 72 61', '#fff5c2', 2) +
  line('M24 70Q48 78 72 70', '#fff2b0', 1.8) +
  line('M48 18V54M33 28L35 55M63 28L61 55', '#fff6cc', 1.7) +
  dot(15, 28, 3.2, silver, ink, 1.6) + dot(33, 23, 3.2, silver, ink, 1.6) +
  dot(63, 23, 3.2, silver, ink, 1.6) + dot(81, 28, 3.2, silver, ink, 1.6) +
  path('M48 10L52 16 48 22 44 16Z', gem, white, 1.4) +
  path('M48 48L56 59 48 70 40 59Z', gem, ink, 2.2) +
  path('M48 49L48 59 41 59Z', '#e8ffff') +
  dot(30, 62, 4.2, gem, ink, 1.8) + dot(66, 62, 4.2, gem, ink, 1.8) +
  star(48, 16, 6) + star(46, 56, 5);
artwork.gloves = group('translate(0 2) rotate(-14 48 48) scale(.95)',
  path('M26 64L30 52H66L70 64L66 80Q48 85 30 80Z', leather, ink, 3) +
  path('M26 63Q48 68 70 63L68 55Q48 60 28 55Z', gold, ink, 2.2) +
  line('M31 78Q48 83 65 78', gold, 2.5) +
  path('M31 53Q18 48 17 36Q17 29 24 31Q31 33 35 42Z', leather, ink, 2.8) +
  line('M21 35Q24 34 29 41', '#e0a064', 1.6) +
  path('M58 42L64 24Q67 19 71 22Q73 25 67 45Z', leather, ink, 2.6) +
  path('M50 38L54 16Q57 12 61 15Q63 18 59 41Z', leather, ink, 2.6) +
  path('M41 37L43 13Q46 9 50 13Q52 16 51 39Z', leather, ink, 2.6) +
  path('M32 41L31 19Q33 14 38 17Q41 20 42 40Z', leather, ink, 2.6) +
  line('M36 20L37 35M46 15L46 34M56 18L55 35M66 25L63 39', '#dfa166', 1.4) +
  path('M30 55L31 39Q48 34 65 40L64 55Q48 60 30 55Z', leather, ink, 2.8) +
  path('M31 39Q48 34 65 40L64 45Q48 39 32 44Z', gold, ink, 2) +
  path('M48 40L58 49 48 58 38 49Z', gold, ink, 2) +
  path('M48 43L54 49 48 55 42 49Z', gem, '#affff5', 1.4) +
  dot(37, 62, 2.2, '#fff2bc') + dot(59, 62, 2.2, '#fff2bc') + star(48, 48, 5.5));
artwork.boots =
  path('M24 18Q42 13 58 18L56 26H26Z', '#291308', ink, 2.4) +
  path('M26 22H56L54 53Q64 58 76 62Q84 65 82 74L79 78H21L23 58Q25 40 26 22Z', leather, ink, 3) +
  path('M20 74H43L48 77H81V81Q64 83 47 81L42 79V82H20Z', '#26130a', ink, 2.4) +
  line('M22 75H43L48 78H80', gold, 1.8) +
  path('M29 38L28 69Q34 62 36 39Z', '#d69554') +
  path('M52 38L50 56Q57 60 66 63Q57 57 54 53L55 38Z', '#3b1c0b') +
  line('M43 56Q51 58 55 52', '#261207', 2) +
  path('M23 32Q41 37 59 32L58 37Q41 42 24 37Z', '#30160a') +
  path('M20 19Q41 25 62 19L60 33Q41 39 22 33Z', leather, ink, 2.8) +
  line('M21 20Q41 26 61 20M23 32Q41 38 59 32', gold, 2.6) +
  path('M67 60Q83 64 82 74H65Q63 66 67 60Z', gold, ink, 2.2) +
  line('M69 63Q78 66 79 71', '#fff5c8', 1.6) +
  path('M23 54Q39 59 55 53L56 59Q39 65 22 60Z', '#4d2610', ink, 2) +
  path('M35 53H48V64H35Z', gold, ink, 2) +
  path('M39 56H44V61H39Z', '#2d1509') +
  line('M41 58H47', '#fff5c8', 1.8);
artwork.ring =
  ellipse(48, 57, 26, 23, 'none', ink, 15) +
  ellipse(48, 57, 26, 23, 'none', gold, 10) +
  line('M27 52A22 19 0 0 1 69 52', '#5c3111', 4.5) +
  line('M22 57A26 23 0 0 0 43 79', '#fff6c8', 2.4) +
  line('M69 68A26 23 0 0 0 74 55', '#ffe79e', 1.8) +
  path('M23 41Q27 29 38 27L39 39Q30 43 26 50Z', gold, ink, 2.4) +
  path('M73 41Q69 29 58 27L57 39Q66 43 70 50Z', gold, ink, 2.4) +
  dot(31, 37, 2.4, '#b8ecff', ink, 1.2) + dot(65, 37, 2.4, '#b8ecff', ink, 1.2) +
  path('M34 31L48 16L62 31L56 45H40Z', gold, ink, 2.6) +
  path('M48 14L61 25L56 39H40L35 25Z', gem, ink, 2.4) +
  path('M48 16L48 28L37 25Z', '#e8ffff') +
  path('M48 28L60 25L55 38H48Z', '#17307d') +
  line('M41 25H55M48 16V37', '#b5ecff', 1.3) +
  line('M37 21L41 25M59 21L55 25M38 38L42 34M58 38L54 34', gold, 3) +
  dot(45, 29, 1.2, white) + dot(52, 24, 1.1, white) + star(44, 21, 6.5);
artwork.amulet =
  line('M18 11Q25 29 48 35Q71 29 78 11', ink, 7.5) +
  line('M18 11Q25 29 48 35Q71 29 78 11', gold, 4.2) +
  line('M20 12Q27 27 46 33', '#fff6cc', 1.4) +
  dot(24, 20, 2.5, gold, ink, 1.2) + dot(33, 28, 2.5, gold, ink, 1.2) +
  dot(63, 28, 2.5, gold, ink, 1.2) + dot(72, 20, 2.5, gold, ink, 1.2) +
  path('M43 30H53L56 40H40Z', gold, ink, 2.2) +
  dot(48, 34, 3.2, '#1d2438', gold, 2) +
  path('M33 42Q23 57 33 72Q48 84 64 71Q73 57 63 42Q67 58 56 67Q48 73 40 67Q29 58 33 42Z', gold, ink, 2.6) +
  line('M31 51Q28 63 40 73', '#fff6cc', 1.8) +
  path('M48 75L52 81 48 85 44 81Z', gold, ink, 1.8) +
  path('M48 37Q61 50 59 62Q57 72 48 73Q39 72 37 62Q35 50 48 37Z', gem, ink, 2.4) +
  path('M48 39Q41 50 40 61L48 57Z', '#ebffff') +
  path('M48 57L58 61Q56 70 48 71Z', '#103c73') +
  line('M48 39V71', '#bafaff', 1.3) +
  star(45, 49, 6.5) + dot(53, 60, 1.8, white);
artwork.belt =
  path('M13 43Q48 25 83 43L81 56Q48 39 15 56Z', '#3b1c0b', ink, 2.8) +
  line('M18 43Q48 29 78 43', '#6e3b19', 2) +
  path('M11 42Q48 57 85 42L84 64Q48 79 12 64Z', leather, ink, 3) +
  line('M13 45Q48 59 83 45', gold, 2.3) +
  line('M14 61Q48 75 82 61', gold, 2.3) +
  path('M16 48L29 52V64L16 60Z', iron, gold, 1.8) + dot(22, 56, 2, gold) +
  path('M80 48L67 52V64L80 60Z', iron, gold, 1.8) + dot(74, 56, 2, gold) +
  path('M34 45L48 41L62 45L65 59L61 72L48 76L35 72L31 59Z', gold, ink, 3) +
  path('M38 49L48 46L58 49L60 59L57 68L48 71L39 68L36 59Z', iron, ink, 2) +
  path('M48 49L55 59L48 68L41 59Z', gem, '#ffe9a8', 1.6) +
  line('M36 47L48 43L60 47', '#fff6cc', 2) +
  dot(36, 51, 1.8, white) + dot(60, 51, 1.8, white) +
  dot(37, 67, 1.8, white) + dot(59, 67, 1.8, white);
artwork.shield =
  path('M48 12Q65 13 80 21Q81 62 48 86Q15 62 16 21Q31 13 48 12Z', gold, ink, 3.2) +
  path('M48 19Q34 20 23 26Q22 57 48 77Z', '#264b8c', ink, 1.8) +
  path('M48 19Q62 20 73 26Q74 57 48 77Z', '#152954', ink, 1.8) +
  line('M19 48Q18 32 19 23Q32 16 48 15', '#fff6cc', 2.4) +
  line('M48 21V75M25 43H71', gold, 3.4) +
  line('M32 30L48 43L64 30M34 57L48 47L62 57', '#ffdf85', 2) +
  dot(22, 25, 2.2, '#fff5c8', ink, 1) + dot(74, 25, 2.2, '#fff5c8', ink, 1) +
  dot(25, 52, 2, '#fff5c8', ink, 1) + dot(71, 52, 2, '#fff5c8', ink, 1) +
  dot(48, 81, 2.2, '#fff5c8', ink, 1) +
  path('M48 30L61 44L48 58L35 44Z', gold, ink, 2.2) +
  path('M48 34L57 44L48 54L39 44Z', gem, '#d6f7ff', 1.5) +
  path('M48 35V44L40 44Z', '#f0ffff') +
  star(45, 41, 6);
artwork.oracle=artwork.ice; artwork.ember=artwork.fire;
artwork.royal =
  path('M30 28L25 13L48 21L71 13L66 28Z', '#261448', gold, 2.5) +
  path('M31 27L27 15L48 22L69 15L65 27Z', '#3b1e6e', ink, 1.8) +
  path('M28 45H68L73 83H23Z', '#2e1a59', ink, 2.5) +
  path('M41 58H55L58 83H38Z', gem) +
  path('M26 30H70L65 55L77 82L57 84L48 63L39 84L19 82L31 55Z', iron, ink, 3) +
  line('M31 55L21 81L38 83L48 62L58 83L75 81L65 55', gold, 2.4) +
  path('M30 28Q48 36 66 28L61 52L48 58L35 52Z', iron, ink, 2.4) +
  line('M36 33L48 41L60 33M37 44L48 50L59 44', gold, 2) +
  path('M11 38Q14 23 32 23L35 37Q24 44 13 44Z', iron, ink, 2.8) +
  line('M13 38Q17 25 31 25', gold, 2.5) + line('M16 42Q24 41 33 36', gold, 2) + line('M17 31Q22 28 30 29', '#cfd9ee', 1.3) +
  path('M85 38Q82 23 64 23L61 37Q72 44 83 44Z', iron, ink, 2.8) +
  line('M83 38Q79 25 65 25', gold, 2.5) + line('M80 42Q72 41 63 36', gold, 2) + line('M79 31Q74 28 66 29', '#cfd9ee', 1.3) +
  path('M31 51L48 56L65 51L64 57L48 62L32 57Z', gold, ink, 2) +
  path('M48 33L55 41 48 49 41 41Z', gem, gold, 2) + star(48, 39, 5);
artwork.eclipse = group('translate(-1 4) rotate(36 48 48) scale(.92)',
  path('M44 45H52L50 86L48 93L46 86Z', iron, ink, 2.8) +
  line('M47 47V85', gold, 2.2) +
  path('M43 84L48 93L53 84L48 80Z', gold, ink, 1.8) +
  path('M28 45L41 41H55L68 45L56 51H40Z', gold, ink, 2.4) +
  path('M48 42L53 46L48 50L43 46Z', '#d91c3e', '#fff0a6', 1.4) +
  path('M48 3L52 15L65 7L59 19L75 20L61 27L71 36L55 33L48 41L41 33L25 36L35 27L21 20L37 19L31 7L44 15Z', gold, ink, 2.4) +
  dot(48, 23, 13.5, gem, '#fff7c4', 2) +
  dot(48, 23, 9.5, '#140914', '#ffe994', 2) +
  line('M42 16A9.5 9.5 0 0 1 56 18', '#fffce0', 2.4) +
  path('M34 12Q22 25 34 37Q45 43 58 37Q44 38 38 30Q31 22 34 12Z', gold, ink, 2) +
  line('M32 18Q28 26 36 34', '#fff7cc', 1.6) +
  star(55, 16, 7) + star(40, 30, 4));
palettes.royal=['#b994ff','#2c1954'];palettes.eclipse=['#ffd761','#84152d'];
for(const [k,base] of [['blessedWeapon','weaponScroll'],['blessedArmor','armorScroll']]){
 artwork[k]=artwork[base]+path('M71 5 75 23 91 27 75 31 71 48 67 31 51 27 67 23Z',white,gold);
 palettes[k]=['#fff49a','#94440d'];
}
artwork.blaze=artwork.fire;artwork.frost=artwork.ice;artwork.aegis=artwork.shield;
export function icon(key) {
  if (!Object.hasOwn(artwork,key)) key = 'light';
  if (cache.has(key)) return cache.get(key);
  const ivory=['light','fire','ice','turn','heal','summon','blaze','frost','aegis','attack','lock','pet'].includes(key);
  const [hue, shade] = ivory?['#fffde0','#ccaf75']:palettes[key] || ['#cf9346','#593518'];
  const silhouettes={
    light:'M59 11 22 55 43 52 31 86 76 35 53 40Z',
    heal:'M39 14H57V38H81V56H57V80H39V56H15V38H39Z',
    fire:'M44 84Q3 74 30 30Q28 48 39 47Q51 36 44 10Q69 21 62 49Q72 44 73 31Q93 73 55 84Q67 65 50 51Q32 70 44 84Z',
    ice:'M48 9 62 33 48 77 34 33ZM13 34 30 41 43 82 19 61ZM83 34 66 41 53 82 77 61Z',
    turn:'M48 6 53 25 75 29 53 33 48 72 43 33 21 29 43 25ZM35 48 16 75 37 61ZM61 48 80 75 59 61ZM23 84Q48 71 73 84Q48 79 23 84Z',
    blaze:'M48 6Q68 24 61 42Q71 37 70 25Q88 48 67 62H29Q8 48 26 25Q25 37 35 42Q30 22 48 6ZM8 74A40 13 0 1 0 88 74A40 13 0 1 0 8 74ZM19 74A29 7 0 1 0 77 74A29 7 0 1 0 19 74Z',
    frost:'M48 6 59 32 48 64 37 32ZM22 24 34 40 37 63 25 48ZM74 24 62 40 59 63 71 48ZM8 74A40 13 0 1 0 88 74A40 13 0 1 0 8 74ZM19 74A29 7 0 1 0 77 74A29 7 0 1 0 19 74Z',
    aegis:'M48 8 80 19Q82 64 48 88Q14 64 16 19ZM48 18 26 26Q26 58 48 76Q70 58 70 26ZM48 30 53 43 65 47 53 51 48 65 43 51 31 47 43 43Z',
    attack:'M16 76 58 33 54 19 72 12 84 26 77 43 64 39 22 83ZM64 24 70 33 77 26 71 19Z'
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 96 96" stroke-linejoin="round" stroke-linecap="round">
    <defs>${metals}
      ${gradient('gem',[white,hue,hue,shade],true)}
      ${gradient('aura',ivory?['#3e3b32','#211f19','#0c0d0c','#040504']:[hue,shade,'#10101a','#060508'],true)}
    </defs>
    <rect width="96" height="96" fill="url(#aura)"/>
    <g opacity=".16">${motes}</g>
    ${silhouettes[key]?'<path d="'+silhouettes[key]+'" fill="url(#gem)" fill-rule="evenodd" stroke="#ffedbf" stroke-width="1.5"/>':artwork[key]}
    <rect x="2" y="2" width="92" height="92" fill="none" stroke="#150e10" stroke-width="6"/>
    <rect x="2" y="2" width="92" height="92" fill="none" stroke="url(#gold)" stroke-width="2"/>
    ${corners}
  </svg>`;
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg).replaceAll("'",'%27').replaceAll('(','%28').replaceAll(')','%29');
  cache.set(key,url);
  return url;
}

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
const silhouettes={
  light:'M59 11 22 55 43 52 31 86 76 35 53 40Z',
  heal:'M39 14H57V38H81V56H57V80H39V56H15V38H39Z',
  fire:'M44 84Q3 74 30 30Q28 48 39 47Q51 36 44 10Q69 21 62 49Q72 44 73 31Q93 73 55 84Q67 65 50 51Q32 70 44 84Z',
  ice:'M48 9 62 33 48 77 34 33ZM13 34 30 41 43 82 19 61ZM83 34 66 41 53 82 77 61Z',
  turn:'M48 6 53 25 75 29 53 33 48 72 43 33 21 29 43 25ZM35 48 16 75 37 61ZM61 48 80 75 59 61ZM23 84Q48 71 73 84Q48 79 23 84Z',
  blaze:'M48 6Q68 24 61 42Q71 37 70 25Q88 48 67 62H29Q8 48 26 25Q25 37 35 42Q30 22 48 6ZM8 74A40 13 0 1 0 88 74A40 13 0 1 0 8 74ZM19 74A29 7 0 1 0 77 74A29 7 0 1 0 19 74Z',
  frost:'M48 6 59 32 48 64 37 32ZM22 24 34 40 37 63 25 48ZM74 24 62 40 59 63 71 48ZM8 74A40 13 0 1 0 88 74A40 13 0 1 0 8 74ZM19 74A29 7 0 1 0 77 74A29 7 0 1 0 19 74Z',
  aegis:'M48 8 80 19Q82 64 48 88Q14 64 16 19ZM48 18 26 26Q26 58 48 76Q70 58 70 26ZM48 30 53 43 65 47 53 51 48 65 43 51 31 47 43 43Z',
  attack:'M16 76 58 33 54 19 72 12 84 26 77 43 64 39 22 83ZM64 24 70 33 77 26 71 19Z',
  // New spell silhouettes (ivory on dark)
  siphon:'M27 42C12 31 11 16 20 14C24 13 27 17 27 20C27 17 30 13 34 14C43 16 42 31 27 42ZM43 24Q57 25 65 40Q56 32 41 29ZM37 36Q50 40 56 52Q47 46 34 41ZM29 46Q39 54 47 63Q36 59 25 50ZM57 59L43 57Q39 60 44 65L55 68L67 84L84 74L75 61L77 45Q74 41 71 46L69 57L67 42Q63 39 61 45L62 56L56 47Q52 46 53 52Z',
  root:'M19 84L10 64L16 56L15 42L9 32L21 30Q30 16 40 11L42 18L52 16L48 24Q34 25 25 39L24 55L29 82ZM77 84L86 66L79 57L81 41L87 30L75 29Q67 20 57 20L54 27Q67 30 71 45L70 61L66 82ZM30 46L44 41L46 31L51 40L65 37L65 43L54 46L52 53L46 47L30 52ZM31 66L50 61L54 54L57 60L65 58L65 64L49 69L44 77L41 70L31 72Z',
  rally:'M13 72L21 64L25 68L17 76ZM23 62Q44 45 55 17Q67 27 77 44Q49 52 28 67ZM58 25Q64 31 70 40Q61 39 58 25ZM71 15Q83 20 86 32L81 33Q78 24 68 20ZM76 28Q85 35 84 47L79 46Q80 37 73 32ZM43 60L57 55L55 82L47 74L41 82Z',
  chain:'M43 9H55L47 29L60 29L48 45L37 41L44 32L35 32ZM37 44L23 57L30 60L21 69L30 62L21 57L32 41ZM59 44L73 57L66 60L75 69L66 62L75 57L64 41ZM48 47L54 58L47 60L52 71L43 62L49 59L43 48ZM11 71A9 9 0 1 0 29 71A9 9 0 1 0 11 71ZM16 71A4 4 0 1 0 24 71A4 4 0 1 0 16 71ZM67 71A9 9 0 1 0 85 71A9 9 0 1 0 67 71ZM72 71A4 4 0 1 0 80 71A4 4 0 1 0 72 71ZM39 78A9 9 0 1 0 57 78A9 9 0 1 0 39 78ZM44 78A4 4 0 1 0 52 78A4 4 0 1 0 44 78Z',
  mend:'M44 37H52V44H59V52H52V59H44V52H37V44H44ZM43 15A5 5 0 1 0 53 15A5 5 0 1 0 43 15ZM36 28Q48 19 60 28Q48 31 36 28ZM15 61A5 5 0 1 0 25 61A5 5 0 1 0 15 61ZM9 74Q20 65 31 74Q20 77 9 74ZM71 61A5 5 0 1 0 81 61A5 5 0 1 0 71 61ZM65 74Q76 65 87 74Q76 77 65 74ZM28 24A30 30 0 0 0 18 49L23 50A25 25 0 0 1 32 28ZM68 24A30 30 0 0 1 78 49L73 50A25 25 0 0 0 64 28ZM34 76A30 30 0 0 0 62 76L60 71A25 25 0 0 1 36 71Z',
  meteor:'M30 47L42 36L56 41L58 55L45 64L31 59ZM53 33L79 11L63 36ZM46 28L67 11L53 31ZM62 42L84 22L66 47ZM16 58L26 63L20 68ZM78 58L68 63L74 68ZM11 75A37 12 0 1 0 85 75A37 12 0 1 0 11 75ZM22 75A26 6 0 1 0 74 75A26 6 0 1 0 22 75Z',
};
const newSpells = ['siphon','root','rally','chain','mend','meteor'];
for (const k of newSpells) artwork[k] = '';

// Spell books: closed upright ornate grimoire with embossed spell silhouette.
const tomePalettes = {
  siphon: ['#df4b96','#540e38'], root: ['#56d968','#114d22'], rally: ['#ff9e36','#82220d'],
  chain: ['#54d8ff','#163c9c'], mend: ['#68f0b8','#0d614a'], meteor: ['#ff5e2b','#6e1008'],
};
function makeTome(spell) {
  return path('M22 14H76Q80 14 80 19V78Q80 83 76 83H22Z', 'url(#bone)', ink, 2.5) +
    line('M76 19V78M74 20V77', '#8f6b48', 1.4) +
    path('M17 15Q17 11 24 11H73V83H24Q17 83 17 79Z', gem, ink, 3) +
    path('M17 14Q21 11 26 11V83Q21 83 17 80Z', '#1b1117', ink, 2) +
    line('M18 24H26M18 39H26M18 55H26M18 70H26', gold, 3.2) +
    path('M30 18H68V76H30Z', 'none', gold, 2) +
    path('M27 11H39L27 23ZM73 11H61L73 23ZM27 83H39L27 71ZM73 83H61L73 71Z', gold, ink, 1.8) +
    path('M70 30H82V38H70ZM70 57H82V65H70Z', gold, ink, 2) +
    group('translate(30.5 28.5) scale(.42)', `<path d="${silhouettes[spell]}" fill="${ink}" fill-rule="evenodd" stroke="${ink}" stroke-width="5"/>`) +
    group('translate(29 27) scale(.42)', `<path d="${silhouettes[spell]}" fill="${white}" fill-rule="evenodd" stroke="url(#gold)" stroke-width="2.4"/>`);
}
for (const [k, pal] of Object.entries(tomePalettes)) {
  artwork['tome.' + k] = makeTome(k);
  palettes['tome.' + k] = pal;
}

// Creature contracts: horizontal rolled parchment tied with a large creature-emblem wax seal.
function makePact(emblem, ribbon) {
  return path('M38 56L31 84L42 77L47 86L49 58ZM58 56L65 84L54 77L49 86L47 58Z', ribbon, ink, 2.4) +
    path('M14 29H82Q87 47 82 65H14Q9 47 14 29Z', 'url(#bone)', ink, 3) +
    ellipse(14, 47, 6, 18, '#cbb082', ink, 2.5) +
    ellipse(14, 47, 2.6, 9, '#5e4028', ink, 1.4) +
    ellipse(82, 47, 6, 18, '#e8d4ad', ink, 2.5) +
    ellipse(82, 47, 2.6, 9, '#69492e', ink, 1.4) +
    line('M22 36H74M22 58H74', '#a88459', 1.6) +
    path('M39 28H57V66H39Z', ribbon, ink, 2.2) +
    dot(48, 48, 22.5, ribbon, ink, 2.8) +
    dot(48, 48, 19.5, gem, '#fff3c4', 1.6) +
    dot(48, 48, 16, 'none', ribbon, 1.6) +
    group('translate(48 48)', emblem);
}
const pactDefs = {
  archer: [['#4cd6c4','#144d54'], '#103c42',
    path('M-7 -12Q8 0 -7 12L-10 10Q3 0 -10 -10Z', white) +
    line('M-8 -11V11', '#ffefc4', 1.8) +
    path('M-13 0H11M6 -5L12 0L6 5', 'none', white, 2.6)],
  hound: [['#f04a2b','#660f0d'], '#4f0a0a',
    path('M-11 -13L-4 -5H4L11 -13L10 2L4 12H-4L-10 2Z', white) +
    path('M-7 -2L-2 0L-6 2ZM7 -2L2 0L6 2ZM-3 7H3L0 10Z', ink)],
  knight: [['#5688f2','#13275e'], '#132559',
    path('M-10 -6Q0 -15 10 -6L11 8L0 13L-11 8Z', white) +
    path('M-8 -1H8V2H2V9H-2V2H-8Z', ink)],
  rime: [['#7be8ff','#165a8f'], '#12426e',
    path('M0 -14L5 -4L13 -8L9 4L0 13L-9 4L-13 -8L-5 -4Z', white) +
    path('M0 -7L4 1L0 7L-4 1Z', '#134c7d')],
  drake: [['#ff8833','#5c1f14'], '#4d180f',
    path('M-13 -4L-3 -12L2 -7L-4 -4L12 -2L7 4L1 3L11 9L-4 11L-11 5Z', white) +
    dot(-1, -1, 2, ink)],
};
for (const [k, [pal, rib, emb]] of Object.entries(pactDefs)) {
  artwork['pact.' + k] = makePact(emb, rib);
  palettes['pact.' + k] = pal;
}

// Summon portraits: head-and-shoulders busts kept strictly inside circle r=40 around (48,48).
function portrait(shoulders, head) {
  return shoulders + head;
}
function boneHead(eyeFill, crack = true) {
  return path('M31 48Q29 22 48 21Q67 22 65 48L60 55L57 62H39L36 55Z', 'url(#bone)', ink, 2.8) +
    path('M35 35Q39 24 54 27Q43 29 35 35Z', white) +
    path('M35 42Q43 41 44 47Q37 51 35 42ZM61 42Q53 41 52 47Q59 51 61 42ZM48 48L45 54H51Z', '#141018') +
    dot(39.5, 45.5, 2.4, eyeFill) + dot(56.5, 45.5, 2.4, eyeFill) +
    line('M43 57V62M48 56V62M53 57V62', ink, 1.8) +
    (crack ? line('M54 24L51 31L55 34', '#6b5340', 1.6) : '');
}
function canineBust(fur, dark, muzzle, eye, fiery = false) {
  const ears = fiery
    ? path('M21 18L39 26L27 39ZM75 18L57 26L69 39Z', fur, ink, 2.6) +
      path('M24 22L35 28L28 35ZM72 22L61 28L68 35Z', '#ff7b1c') +
      path('M22 57L14 45L26 48ZM74 57L82 45L70 48Z', '#ff7b1c', ink, 1.8)
    : path('M27 17L39 28L28 38ZM69 17L57 28L68 38Z', fur, ink, 2.6) +
      path('M30 22L36 29L30 34ZM66 22L60 29L66 34Z', muzzle);
  return portrait(
    path('M20 72Q28 57 48 56Q68 57 76 72Q64 84 48 85Q32 84 20 72Z', dark, ink, 2.8) +
    path('M35 61L48 79L61 61Q48 66 35 61Z', fiery ? '#ff6a18' : muzzle, ink, 2),
    ears +
    path('M28 40Q28 24 48 24Q68 24 68 40L62 56L48 67L34 56Z', fur, ink, 2.8) +
    path('M37 47Q48 43 59 47L55 62L48 67L41 62Z', muzzle, ink, 2) +
    path('M44 53H52L48 58Z', ink) +
    path('M34 38L44 42L36 45ZM62 38L52 42L60 45Z', eye, ink, 1.4) +
    (fiery ? path('M40 60L43 65L46 61ZM56 60L53 65L50 61Z', '#ffe885') +
      dot(25, 30, 2.4, '#ffd959') + dot(72, 31, 2.2, '#ff8e2b') + dot(48, 17, 2.2, '#ff9c38')
      : line('M42 60Q48 63 54 60', ink, 1.8))
  );
}
function golemBust(body, hi, shade, glow, icy = false) {
  const crown = icy
    ? path('M33 27L38 14L44 25L48 11L52 25L58 14L63 27Z', hi, ink, 2.4) +
      path('M17 55L14 40L27 48ZM79 55L82 40L69 48Z', hi, ink, 2.2)
    : path('M22 50L31 44L34 55ZM74 50L65 44L62 55Z', hi, ink, 2);
  return portrait(
    path('M16 69L22 52L35 49H61L74 52L80 69Q66 84 48 85Q30 84 16 69Z', body, ink, 3) +
    path('M22 54L36 52L33 73L20 68ZM74 54L60 52L63 73L76 68Z', shade) +
    line('M37 58L44 69L40 78M59 58L52 68L57 78M44 69H52', glow, 2.6),
    crown +
    path('M32 25L48 21L64 25L66 47L56 56H40L30 47Z', body, ink, 2.8) +
    path('M34 27L48 23L46 39L32 37Z', hi) +
    path('M35 37H45L44 43H36ZM51 37H61L60 43H52Z', glow, ink, 1.4) +
    line('M48 24L45 33L51 38L47 52', glow, 2.2)
  );
}
artwork['pet.guard'] = portrait(
  path('M18 71Q28 56 48 56Q68 56 78 71Q66 84 48 85Q30 84 18 71Z', '#1d827e', ink, 3) +
  path('M24 66Q48 58 72 66L66 78Q48 84 30 78Z', '#35b5aa', ink, 2) +
  dot(48, 67, 4.5, gold, ink, 1.8),
  boneHead('#54ffe8')
);
artwork['pet.wolf'] = canineBust('#7b8796', '#4c5563', '#d9e2ec', '#ffd04d', false);
artwork['pet.spider'] = portrait(
  line('M32 48L17 34L13 52M33 56L16 54L18 70M37 64L25 71L30 81M64 48L79 34L83 52M63 56L80 54L78 70M59 64L71 71L66 81', '#143d1f', 6) +
  line('M32 48L17 34L13 52M33 56L16 54L18 70M37 64L25 71L30 81M64 48L79 34L83 52M63 56L80 54L78 70M59 64L71 71L66 81', '#3aa352', 2.8),
  ellipse(48, 35, 20, 17, '#194d26', ink, 2.8) +
  ellipse(48, 53, 18, 16, '#267038', ink, 2.8) +
  path('M37 46Q48 39 59 46Q48 44 37 46Z', '#62d97b') +
  dot(42, 53, 3.8, '#c8ff4a', ink, 1.4) + dot(54, 53, 3.8, '#c8ff4a', ink, 1.4) +
  dot(35, 50, 2.4, '#ff4d4d', ink, 1) + dot(61, 50, 2.4, '#ff4d4d', ink, 1) +
  dot(45, 46, 2, '#c8ff4a', ink, 1) + dot(51, 46, 2, '#c8ff4a', ink, 1) +
  path('M39 65L44 77L47 67ZM57 65L52 77L49 67Z', '#e4ffe8', ink, 2)
);
artwork['pet.wraith'] = portrait(
  path('M19 73Q26 55 48 54Q70 55 77 73L66 82L57 76L48 84L39 76L30 82Z', '#3b196e', ink, 2.8) +
  line('M25 70Q34 62 42 74M71 70Q62 62 54 74', '#8e5ce6', 2),
  path('M24 58Q24 23 48 13Q72 23 72 58Q60 66 48 65Q36 66 24 58Z', '#5a2ba3', ink, 3) +
  line('M27 54Q28 27 48 17Q68 27 69 54', '#b48cff', 2) +
  path('M32 54Q32 29 48 25Q64 29 64 54Q48 61 32 54Z', '#0c0517', ink, 2.2) +
  path('M36 43Q41 39 45 43Q41 47 36 43ZM51 43Q55 39 60 43Q55 47 51 43Z', '#e8ffff')
);
artwork['pet.golem'] = golemBust('#6c645d', '#9c9288', '#423c38', '#ffad29', false);
artwork['pet.archer'] = portrait(
  path('M68 20Q84 48 68 76', 'none', '#d48d46', 5) +
  line('M68 22V74', '#fff2cf', 1.8) +
  line('M19 31L30 48', '#d48d46', 3) +
  path('M16 27L24 27L20 35Z', '#d8f5e8', ink, 1.2) +
  path('M18 71Q28 57 48 56Q67 57 74 71Q62 83 48 84Q32 83 18 71Z', '#2d4537', ink, 2.8) +
  path('M25 56Q24 22 48 14Q72 22 71 56Q59 64 48 63Q37 64 25 56Z', '#3b5c48', ink, 2.8),
  group('translate(0 3) scale(.88) translate(6.5 4)', boneHead('#8cffc6', false))
);
artwork['pet.hound'] = canineBust('#9c1b1e', '#4d0b0e', '#541013', '#fff066', true);
artwork['pet.knight'] = portrait(
  path('M16 70Q20 53 36 53H60Q76 53 80 70Q66 84 48 85Q30 84 16 70Z', '#1b346e', ink, 3) +
  line('M19 67Q24 55 36 55M77 67Q72 55 60 55', gold, 2.6) +
  path('M37 56H59L55 69H41Z', '#2d54a8', gold, 2),
  path('M30 48Q29 20 48 16Q67 20 66 48L59 60H37Z', '#24458f', ink, 3) +
  path('M34 25Q41 20 48 20V56L36 50Z', '#3e6bd1') +
  line('M48 16V33', gold, 3.2) +
  path('M34 38H62V43H51V55H45V43H34Z', '#0b0e1a', gold, 1.4) +
  dot(41, 40.5, 1.8, '#8ce8ff') + dot(55, 40.5, 1.8, '#8ce8ff')
);
artwork['pet.rime'] = golemBust('#2e96cf', '#a6f4ff', '#165285', '#e8ffff', true);
artwork['pet.drake'] = portrait(
  path('M16 69L24 50L37 57H59L72 50L80 69Q66 84 48 85Q30 84 16 69Z', '#453e45', ink, 3) +
  line('M19 67L25 53M77 67L71 53', '#8c808c', 2) +
  path('M40 58H56L52 82H44Z', '#ff6d1f', ink, 2) +
  line('M42 65H54M44 73H52', '#ffe67d', 2.4),
  path('M31 32L20 13L42 25ZM65 32L76 13L54 25Z', '#9e9299', ink, 2.5) +
  path('M27 40Q30 24 48 24Q66 24 69 40L60 58L48 65L36 58Z', '#574e57', ink, 2.8) +
  path('M37 46L48 43L59 46L54 61L48 65L42 61Z', '#786c78', ink, 1.8) +
  path('M33 38L44 41L36 46ZM63 38L52 41L60 46Z', '#ffbb2e', ink, 1.4) +
  dot(44, 54, 2, '#ff7b1c') + dot(52, 54, 2, '#ff7b1c')
);
Object.assign(palettes, {
  'pet.guard': ['#4cdbc9','#0e4f59'], 'pet.wolf': ['#a4b2c2','#2f3845'],
  'pet.spider': ['#46bd5e','#0d3b1b'], 'pet.wraith': ['#a66bff','#2d1259'],
  'pet.golem': ['#f5a438','#4a301a'], 'pet.archer': ['#7ec8a8','#1e4238'],
  'pet.hound': ['#ff5424','#590d0b'], 'pet.knight': ['#4f88ff','#102154'],
  'pet.rime': ['#6be8ff','#104e85'], 'pet.drake': ['#ff7426','#332426'],
});

// New equipment (13 items), each with a distinct silhouette from existing same-slot items.
artwork.herald =
  path('M24 20H30V87H24Z', '#5c2c16', ink, 2.6) +
  path('M27 8L33 20L27 25L21 20Z', gold, ink, 2) +
  path('M17 24H82V29H17Z', gold, ink, 2.2) +
  path('M31 29H79Q74 49 81 69L56 59L33 70Q30 50 31 29Z', gem, ink, 3) +
  line('M33 31H77M35 66L56 56L78 65', gold, 2.4) +
  path('M45 48Q55 43 62 35Q66 41 67 49Q56 49 45 52Z', gold, ink, 1.8) +
  dot(18, 26.5, 3, gold, ink, 1.4) + dot(82, 26.5, 3, gold, ink, 1.4);

artwork.stormrod = group('rotate(-34 48 48)',
  path('M44 38H52L50 88L48 93L46 88Z', iron, ink, 2.8) +
  line('M48 40V86', '#9cd8ff', 2) +
  path('M41 44H55V49H41ZM42 64H54V69H42Z', silver, ink, 1.8) +
  path('M44 40L26 28L33 16L25 8L39 14L35 25L46 33ZM52 40L70 28L63 16L71 8L57 14L61 25L50 33Z', silver, ink, 2.4) +
  path('M34 19L45 13L42 21L55 15L49 25L61 19', 'none', '#fff8a8', 3.4) +
  dot(48, 22, 6, gem, white, 1.8) + star(48, 20, 7));

artwork.wolfhood =
  path('M14 75L20 50Q22 25 48 23Q74 25 76 50L82 75L68 81L60 72L48 80L36 72L28 81Z', '#78828f', ink, 3) +
  path('M23 34L22 13L39 25ZM73 34L74 13L57 25Z', '#94a0b0', ink, 2.6) +
  path('M26 29L26 18L35 25ZM70 29L70 18L61 25Z', '#dce5f0') +
  path('M23 56Q28 32 48 31Q68 32 73 56Q62 67 48 67Q34 67 23 56Z', '#cfd8e3', ink, 2.4) +
  path('M32 58Q32 38 48 39Q64 38 64 58Q48 66 32 58Z', '#17151f', ink, 2.4) +
  path('M42 35H54L48 42Z', '#17151f') +
  dot(37, 32, 2.2, '#ffd04d', ink, 1) + dot(59, 32, 2.2, '#ffd04d', ink, 1) +
  line('M40 66L36 78M56 66L60 78', leather, 3) +
  dot(36, 79, 2.4, 'url(#bone)', ink, 1) + dot(60, 79, 2.4, 'url(#bone)', ink, 1);

artwork.veil =
  `<g opacity=".62">` +
  path('M20 40Q13 62 18 84L31 76Q29 58 31 44ZM76 40Q83 62 78 84L65 76Q67 58 65 44Z', gem, '#e8d0ff', 2) +
  line('M21 47L21 75M75 47L75 75', '#f5e8ff', 1.6) + `</g>` +
  path('M16 44Q48 21 80 44L75 51Q48 32 21 51Z', silver, ink, 2.8) +
  path('M24 38L20 26L33 34ZM72 38L76 26L63 34Z', silver, ink, 2.2) +
  path('M48 11Q36 16 40 29Q48 24 56 29Q60 16 48 11Z', silver, ink, 2.4) +
  path('M48 23L56 34L48 45L40 34Z', gem, white, 2) +
  star(48, 32, 7);

artwork.silkrobe =
  path('M28 16L38 30H58L68 16L62 35H34Z', '#1d5259', ink, 2.6) +
  line('M33 21L41 31M63 21L55 31M48 19V31', silver, 1.6) +
  path('M32 31L18 65L29 68L34 49L28 84L44 82L48 62L52 82L68 84L62 49L67 68L78 65L64 31Z', gem, ink, 3) +
  path('M38 31L48 53L58 31L53 31L48 43L43 31Z', silver, ink, 1.8) +
  line('M34 56H62M32 76L44 74M64 76L52 74', silver, 2.2) +
  dot(48, 55, 3.8, silver, ink, 1.6);

artwork.emberrobe =
  path('M30 28H66L72 82L59 76L48 85L37 76L24 82Z', '#2d1c20', ink, 3) +
  path('M11 33L28 18L39 33L25 44ZM85 33L68 18L57 33L71 44Z', gem, ink, 2.6) +
  path('M38 31H58L55 55H41Z', '#4d1917', ink, 2) +
  line('M48 34V74M41 44L48 50L55 44M40 61L48 66L56 61', '#ffae33', 2.8) +
  path('M30 52H66V59H30Z', gold, ink, 2.2) +
  dot(48, 55.5, 4, gem, '#fff0a6', 1.5);

artwork.shadecape =
  path('M44 12Q61 18 65 36L85 69L70 67L66 84L49 72L34 83L28 67L12 73L29 36Q31 18 44 12Z', '#241047', ink, 3) +
  path('M44 15Q57 21 60 36L77 65L64 62L60 75L49 66L38 75L34 62L20 67L34 36Q35 21 44 15Z', gem, ink, 2) +
  path('M37 35Q38 22 45 19Q53 22 54 35Q46 40 37 35Z', '#0e071c', ink, 2) +
  dot(46, 39, 4.2, silver, ink, 1.8) +
  line('M48 44L52 65M36 44L23 64M59 43L73 62', '#d2b8ff', 2);

artwork.tamer = group('rotate(12 48 48)',
  path('M27 64L21 83Q48 89 75 83L69 64Z', '#ded2bc', ink, 2.8) +
  path('M30 43H66L68 65H28Z', leather, ink, 2.8) +
  path('M29 53H67V59H29Z', iron, gold, 1.8) +
  path('M31 55L15 44Q13 37 21 37L34 45Z', leather, ink, 2.6) +
  path('M16 40L10 30L21 36Z', silver, ink, 1.8) +
  path('M32 43L29 24L38 23L40 43ZM42 43L43 19L52 20L51 43ZM53 43L56 22L64 25L61 43ZM62 44L68 29L75 33L67 49Z', leather, ink, 2.4) +
  path('M29 24L31 12L38 23ZM43 19L48 8L52 20ZM56 22L63 11L64 25ZM68 29L77 20L75 33Z', silver, ink, 2) +
  dot(39, 56, 2.2, gold) + dot(57, 56, 2.2, gold));

artwork.stoneboots =
  path('M52 13L66 25L64 56L72 78H16Q14 66 26 60L39 54L38 25Z', '#6e665f', ink, 3) +
  path('M36 27L52 13L68 27L65 40L52 34L39 40Z', '#948a80', ink, 2.5) +
  path('M15 74H73V83H53L48 80H35L31 83H15Z', '#302b28', ink, 2.4) +
  line('M41 44H63M39 54H65M24 64L40 61', '#ffad29', 2.8) +
  path('M52 21L57 27L52 32L47 27Z', gem, ink, 1.6);

artwork.callring =
  ellipse(48, 60, 26, 19, 'none', ink, 13) +
  ellipse(48, 60, 26, 19, 'none', silver, 8.5) +
  path('M21 53Q15 31 35 23Q28 34 36 44ZM75 53Q81 31 61 23Q68 34 60 44Z', silver, ink, 2.5) +
  dot(48, 34, 15, gem, '#d8ffff', 2.4) +
  path('M41 37Q40 26 48 25Q56 26 55 37L52 41H44Z', white, ink, 1.6) +
  dot(45, 33, 2, ink) + dot(51, 33, 2, ink) + star(42, 23, 6);

artwork.command =
  line('M18 11L48 31L78 11', ink, 7) +
  line('M18 11L48 31L78 11', gold, 3.8) +
  path('M48 24L67 34L76 52L64 69L48 73L32 69L20 52L29 34Z', gold, ink, 3) +
  path('M35 70L31 84L40 73ZM48 72L44 86L52 86ZM61 70L65 84L56 73Z', gold, ink, 2) +
  path('M48 32L61 42L57 59H39L35 42Z', gem, '#ffe8a8', 2) +
  path('M48 36L51 45L59 47L51 50L48 58L45 50L37 47L45 45Z', white);

artwork.scalebelt =
  path('M13 38Q48 18 83 38L80 51Q48 33 16 51Z', '#143820', ink, 2.8) +
  line('M18 38Q48 23 78 38', '#387d4e', 2) +
  path('M11 36L28 44L48 59L68 44L85 36L82 56L48 81L14 56Z', '#1f5932', ink, 3) +
  path('M14 42L29 49L24 63L13 54ZM82 42L67 49L72 63L83 54ZM27 51L42 59L37 73L24 64ZM69 51L54 59L59 73L72 64Z', gem, gold, 2) +
  path('M37 47L32 36L43 43H53L64 36L59 47L57 65L48 75L39 65Z', gold, ink, 2.6) +
  dot(43, 54, 2.4, '#ff4d24', ink, 1) + dot(53, 54, 2.4, '#ff4d24', ink, 1) +
  path('M43 65L45 72L48 67L51 72L53 65Z', white, ink, 1.4);

artwork.deadtome =
  path('M44 68H52L54 87L48 81L42 87Z', '#9c1b2c', ink, 2) +
  path('M11 26Q29 19 48 28Q67 19 85 26L82 72Q65 65 48 73Q31 65 14 72Z', '#262129', ink, 3) +
  path('M15 29Q31 23 47 31V69Q31 62 17 68ZM81 29Q65 23 49 31V69Q65 62 79 68Z', 'url(#bone)', ink, 2.2) +
  line('M22 38L41 40M22 46L41 48M22 54L38 56M55 40L74 38M55 48L74 46M58 56L74 54', '#26a856', 2.4) +
  dot(48, 25, 8.5, 'url(#bone)', ink, 2.2) +
  dot(45, 25, 2, ink) + dot(51, 25, 2, ink);

Object.assign(palettes, {
  herald: ['#ffb84d','#8c2416'], stormrod: ['#5ee8ff','#163c9e'],
  wolfhood: ['#b8c2cf','#39424f'], veil: ['#c78cff','#3d196e'],
  silkrobe: ['#75d6c6','#1b4a4f'], emberrobe: ['#ff6d24','#6b120b'],
  shadecape: ['#946bff','#221045'], tamer: ['#e09948','#5c2c12'],
  stoneboots: ['#f0a442','#4a3d36'], callring: ['#3ef0d8','#0d5466'],
  command: ['#ff5e3a','#7a1216'], scalebelt: ['#56c970','#164d2b'],
  deadtome: ['#6be88a','#164530'],
});

// v16: new lands icons (2 spells, 2 tomes, 2 pacts, 2 portraits, 8 gear, 3 UI)
Object.assign(silhouettes, {
  venom: 'M30 43C21 25 30 11 48 11C66 11 75 25 66 43Q72 51 62 55L58 65L53 58L48 67L43 58L38 65L34 55Q24 51 30 43Z' +
    'M33 34Q40 31 44 38Q37 44 33 34ZM63 34Q56 31 52 38Q59 44 63 34ZM48 41L44 49H52Z' +
    'M18 45Q11 36 18 29Q14 23 20 18Q18 24 22 29Q17 35 22 43ZM78 45Q85 36 78 29Q82 23 76 18Q78 24 74 29Q79 35 74 43Z' +
    'M10 77A38 10 0 1 0 86 77A38 10 0 1 0 10 77ZM22 77A26 4.2 0 1 0 74 77A26 4.2 0 1 0 22 77Z' +
    'M13 61A6.5 6.5 0 1 0 26 61A6.5 6.5 0 1 0 13 61ZM16 59A2 2 0 1 0 20 59A2 2 0 1 0 16 59Z' +
    'M70 59A5.8 5.8 0 1 0 81.6 59A5.8 5.8 0 1 0 70 59ZM72.8 57.2A1.8 1.8 0 1 0 76.4 57.2A1.8 1.8 0 1 0 72.8 57.2Z' +
    'M27 70A3.8 3.8 0 1 0 34.6 70A3.8 3.8 0 1 0 27 70ZM62 70A4.2 4.2 0 1 0 70.4 70A4.2 4.2 0 1 0 62 70Z' +
    'M12 49A2.6 2.6 0 1 0 17.2 49A2.6 2.6 0 1 0 12 49ZM79 47A2.8 2.8 0 1 0 84.6 47A2.8 2.8 0 1 0 79 47Z',
  nova: 'M43.3 24L45.4 18.6L48 8.5L50.6 18.6L52.7 24L66.5 31.9L72.2 31.1L82.2 28.3L74.7 35.5L71.2 40L71.2 56L74.7 60.5L82.2 67.8L72.2 64.9L66.5 64.1L52.7 72L50.6 77.4L48 87.5L45.4 77.4L43.3 72L29.5 64.1L23.8 64.9L13.8 67.8L21.3 60.5L24.8 56L24.8 40L21.3 35.5L13.8 28.2L23.8 31.1L29.5 31.9Z' +
    'M48 28.5L64.9 38.3L64.9 57.8L48 67.5L31.1 57.8L31.1 38.3Z' +
    'M48 33L50.3 44L61 40.5L52.6 48L61 55.5L50.3 52L48 63L45.7 52L35 55.5L43.4 48L35 40.5L45.7 44Z' +
    'M61.5 24.6L61.7 18L67.5 14.2L67.2 21.1ZM75 48L80.8 44.8L87 48L80.8 51.2ZM61.5 71.4L67.2 74.9L67.5 81.8L61.7 78Z' +
    'M34.5 71.4L34.3 78L28.5 81.8L28.8 74.9ZM21 48L15.2 51.2L9 48L15.2 44.8ZM34.5 24.6L28.8 21.1L28.5 14.2L34.3 18Z',
});
for (const k of ['venom', 'nova']) {
  newSpells.push(k);
  artwork[k] = '';
}
for (const [k, pal] of [['venom', ['#8ff23d','#165218']], ['nova', ['#8ef4ff','#124694']]]) {
  artwork['tome.' + k] = makeTome(k);
  palettes['tome.' + k] = pal;
}
for (const [k, [pal, rib, emb]] of [
  ['sporeling', [['#68f092','#135438'], '#0f3b28',
    path('M-12 0Q-12 -11 0 -11Q12 -11 12 0Q6 2 0 1.5Q-6 2 -12 0ZM-4.5 3.2H4.5L5.5 10.5Q0 12 -5.5 10.5Z', white) +
    dot(-5,-5.5,1.8,ink) + dot(4.5,-6,2,ink) + dot(0,-2.8,1.5,ink)]],
  ['yeti', [['#9ce8ff','#1b497a'], '#133459',
    path('M-7.5 -5Q-12.5 -8.5 -10 -13Q-6.5 -9.5 -3.5 -8Q0 -9.5 3.5 -8Q6.5 -9.5 10 -13Q12.5 -8.5 7.5 -5L11 2L7.5 9.5Q0 12 -7.5 9.5L-11 2Z', white) +
    path('M-5.8 -1.5L-1.2 0.5L-5 2.2ZM5.8 -1.5L1.2 0.5L5 2.2ZM-4.5 6Q0 3 4.5 6L3.2 8.2H-3.2Z', ink)]],
]) {
  artwork['pact.' + k] = makePact(emb, rib);
  palettes['pact.' + k] = pal;
}

artwork['pet.sporeling'] = portrait(
  path('M24 73Q28 57 48 57Q68 57 72 73Q61 84 48 84Q35 84 24 73Z', '#b8a888', ink, 2.8) +
  path('M28 71Q31 60 42 59L40 81Q32 79 28 71Z', '#e3d8bc') +
  path('M23 71Q29 64 36 70Q30 76 23 71ZM73 71Q67 64 60 70Q66 76 73 71Z', '#3b8c58', ink, 1.6),
  path('M15 44Q48 54 81 44Q74 56 48 56Q22 56 15 44Z', '#4d6b56', ink, 2.2) +
  line('M21 47L32 52M29 49L37 53M75 47L64 52M67 49L59 53', '#1c3326', 1.5) +
  path('M32 45Q48 42 64 45Q65 62 48 64Q31 62 32 45Z', '#1b2b26', ink, 2.4) +
  dot(40.5, 53.5, 4, '#d8ff59', ink, 1.6) + dot(55.5, 53.5, 4, '#d8ff59', ink, 1.6) +
  dot(39.3, 52.2, 1.4, white) + dot(54.3, 52.2, 1.4, white) +
  line('M44 60Q48 62.5 52 60', '#8cd96c', 1.6) +
  path('M13 44Q15 14 48 13Q81 14 83 44Q66 49 48 48Q30 49 13 44Z', '#1b6b4c', ink, 3) +
  path('M18 40Q21 19 46 16Q34 24 27 42Z', '#38ab7b') +
  path('M60 18Q78 23 80 42L68 44Q70 28 60 18Z', '#0f3f2d') +
  ellipse(32, 29, 5.4, 4.1, '#7aff95', '#0f3f2d', 1.4) + dot(31, 28, 2.1, '#f4ffbd') +
  ellipse(54, 23, 5.8, 4.3, '#7aff95', '#0f3f2d', 1.4) + dot(53, 22, 2.3, '#f4ffbd') +
  ellipse(69, 35, 4.5, 3.4, '#66f08a', '#0f3f2d', 1.4) + dot(68, 34, 1.7, '#f4ffbd') +
  dot(23, 39, 2.8, '#7aff95', '#0f3f2d', 1.2) + dot(46, 36, 3.4, '#7aff95', '#0f3f2d', 1.2) +
  dot(24, 21, 1.8, '#baff8a') + dot(73, 21, 1.6, '#baff8a')
);

artwork['pet.yeti'] = portrait(
  path('M15 68L19 52L27 47L36 46H60L69 47L77 52L81 68L72 76L63 81L48 84L33 81L24 76Z', '#cfe0f2', ink, 3) +
  path('M18 66L22 54L36 49L34 74L23 73Z', '#f7fbff') +
  path('M60 49L74 54L78 66L70 76L59 79Z', '#849dba') +
  path('M33 58L40 74L48 64L56 74L63 58Q48 64 33 58Z', '#748ead', ink, 1.8) +
  line('M25 57L22 69M31 61L33 75M65 61L63 75M71 57L74 69', '#ffffff', 2),
  path('M30 27Q21 21 27 15Q33 17 38 24ZM66 27Q75 21 69 15Q63 17 58 24Z', '#445770', ink, 2.5) +
  line('M28 17Q30 21 34 24M68 17Q66 21 62 24', '#bfd4eb', 1.5) +
  path('M22 46L26 37L24 27L35 24L42 17L48 21L54 17L61 24L72 27L70 37L74 46L67 54L69 61L57 62L48 67L39 62L27 61L29 54Z', '#e8f3ff', ink, 2.8) +
  path('M27 41L29 29L42 20L46 24L35 32L32 45Z', '#ffffff') +
  path('M33 41Q34 29 48 30Q62 29 63 41Q61 56 48 60Q35 56 33 41Z', '#58708d', ink, 2.4) +
  path('M33 36Q48 42 63 36Q56 45 48 43Q40 45 33 36Z', '#27354a') +
  path('M38 46Q48 43 58 46Q56 55 48 58Q40 55 38 46Z', '#7a94b3') +
  path('M36 40L44 42.5L38 45.5ZM60 40L52 42.5L58 45.5Z', '#82f5ff', ink, 1.3) +
  dot(45.5, 48.5, 1.5, ink) + dot(50.5, 48.5, 1.5, ink) +
  path('M40 53.5Q48 51 56 53.5Q48 59 40 53.5Z', '#17131e', ink, 1.4) +
  path('M42 54.5L44 51L46 54.5ZM54 54.5L52 51L50 54.5Z', white)
);

artwork.mirestaff =
  path('M17 84Q24 68 35 58L30 51L37 49Q46 43 52 34L59 38Q52 51 42 62Q32 74 23 87Z', '#4d321e', ink, 2.8) +
  line('M21 82Q29 68 40 57Q48 48 54 38', '#9c754a', 2) +
  path('M36 53L43 60L39 64L32 57ZM26 67L33 74L29 78L22 71Z', gold, ink, 1.6) +
  path('M50 37Q38 27 47 15Q58 8 73 16Q84 25 76 38Q67 48 55 41Q66 42 71 33Q75 23 66 19Q56 15 51 23Q47 30 55 34Z', '#593b22', ink, 2.6) +
  path('M43 26Q40 17 52 14Q48 22 50 28ZM69 16Q79 18 80 29Q75 26 71 22ZM31 53Q26 48 34 46Q36 50 35 54Z', '#348c44', ink, 1.8) +
  line('M46 31Q43 43 46 51M75 37Q78 49 74 59M66 43Q67 52 64 58', '#42b354', 2.6) +
  dot(61, 29, 11, gem, '#c8ffb0', 2.2) +
  line('M56 32Q61 24 67 28', '#d8ffc4', 1.8) +
  dot(58, 26, 4.4, '#f2ffd9') +
  star(57, 23, 6.5) + dot(40, 17, 2.2, '#9cff70') + dot(81, 18, 2, '#9cff70');

artwork.glowrobe =
  path('M32 23L13 56L26 62L33 48L23 83Q48 86 73 83L63 48L70 62L83 56L64 23Q48 29 32 23Z', '#1c4d52', ink, 3) +
  path('M17 55L31 28L33 46L26 59ZM79 55L65 28L63 46L70 59Z', '#103036') +
  path('M33 54L27 81H39L42 54Z', '#2d7573') +
  path('M63 54L69 81H57L54 54Z', '#113036') +
  line('M15 54L26 60M81 54L70 60M25 81Q48 84 71 81', '#5cf2a8', 2.8) +
  path('M35 23Q48 11 61 23Q54 30 48 30Q42 30 35 23Z', '#0e2629', ink, 2.4) +
  path('M20 33Q33 19 48 23Q63 19 76 33Q72 44 61 40Q55 48 48 42Q41 48 35 40Q24 44 20 33Z', '#1c6b58', ink, 2.8) +
  path('M24 32Q34 22 47 25Q36 29 30 38Z', '#3eb890') +
  line('M22 35Q28 42 35 38Q41 45 48 40Q55 45 61 38Q68 42 74 35', '#82ffc4', 2) +
  path('M45 42H51V83H45Z', '#15423d', '#68f0b0', 1.4) +
  path('M31 50Q48 55 65 50L64 56Q48 61 32 56Z', gold, ink, 2) +
  dot(48, 54, 4.2, gem, ink, 1.8) +
  dot(32, 31, 2.8, '#b8ffcf', '#0f3d2e', 1) + dot(64, 31, 2.8, '#b8ffcf', '#0f3d2e', 1) + dot(48, 32, 3.2, '#e8ffba', '#0f3d2e', 1) +
  dot(32, 71, 2.4, '#8cffbf') + dot(64, 71, 2.4, '#8cffbf') + star(48, 53, 5);

artwork.mossring =
  ellipse(48, 58, 25, 22, 'none', ink, 14) +
  ellipse(48, 58, 25, 22, 'none', gold, 9) +
  line('M28 53A21 18 0 0 1 68 53', '#5c3614', 4) +
  line('M23 58A25 22 0 0 0 43 79', '#fff4c4', 2.2) +
  line('M25 66L32 61M36 78L43 72M54 79L60 72M65 68L72 62', '#5c3614', 2.2) +
  path('M20 45Q17 28 36 26Q31 38 35 47Q25 49 20 45ZM76 45Q79 28 60 26Q65 38 61 47Q71 49 76 45Z', '#2d8c42', ink, 2.4) +
  path('M23 41Q23 32 34 29Q29 37 31 43ZM73 41Q73 32 62 29Q67 37 65 43Z', '#70e87b') +
  path('M48 45C31 35 30 18 41 15C45 14 48 18 48 21C48 18 51 14 55 15C66 18 65 35 48 45Z', gem, ink, 2.6) +
  path('M37 28C36 21 41 18 46 21C42 23 40 28 42 35C39 33 37 31 37 28Z', '#ecffd6') +
  path('M59 27C60 33 55 39 48 43C53 38 56 32 56 25Z', '#124a20') +
  line('M36 33L42 39M60 33L54 39', gold, 3.2) +
  dot(41, 23, 2.2, white) + star(42, 21, 6.5);

artwork.wadeboots =
  path('M24 17Q42 12 60 20L57 29H25Z', '#182b1d', ink, 2.4) +
  path('M25 22H56L54 53Q66 57 79 62Q86 65 83 75L79 79H19L22 54Q24 38 25 22Z', '#2c5c39', ink, 3) +
  path('M28 34L26 70Q35 61 37 35Z', '#5ca668') +
  path('M52 35L50 56Q59 60 72 64Q59 57 54 53L55 35Z', '#163320') +
  path('M17 16L43 13L62 22L58 37L40 31L20 36Z', '#3d784a', ink, 2.8) +
  path('M40 16L58 23L55 34L40 28Z', '#244d30') +
  line('M19 18L42 15L60 23M21 34L40 29L57 35', '#7be388', 2.2) +
  path('M22 44Q39 48 55 44L55 50Q39 54 21 50Z', leather, ink, 2) +
  path('M20 57Q39 62 56 56L57 62Q39 68 19 63Z', leather, ink, 2) +
  path('M37 43H47V52H37ZM36 56H46V65H36Z', gold, ink, 1.8) +
  path('M18 74H43L48 77H83V83H74L71 80H62L59 83H48L44 80H35L32 83H18Z', '#1c1915', ink, 2.4) +
  line('M20 75H43L48 78H81', '#78f582', 2.6) +
  dot(26, 25, 2, gold, ink, 1) + dot(70, 69, 2.4, '#9cff94') + dot(77, 72, 1.8, '#9cff94');

artwork.froststaff = group('translate(-1 2) rotate(36 48 48)',
  path('M45 38H51L50 86L48 92L46 86Z', '#3b526b', ink, 2.8) +
  line('M47 40V84', '#c7e8ff', 2) +
  path('M43 45H53V50H43ZM44 63H52V68H44ZM45 81H51L48 91Z', silver, ink, 1.6) +
  path('M45 41Q27 36 22 18L29 22L28 11L35 21L38 15L41 29L46 35ZM51 41Q69 36 74 18L67 22L68 11L61 21L58 15L55 29L50 35Z', silver, ink, 2.4) +
  path('M33 41L29 53L38 44ZM63 41L67 53L58 44Z', '#9ce8ff', ink, 1.8) +
  path('M48 2L57 18L54 34L48 40L42 34L39 18Z', gem, '#e0ffff', 2.2) +
  path('M48 4V21L41 19Z', '#f5ffff') +
  path('M48 21L55 19L48 38Z', '#14428c') +
  line('M48 4V38M41 19L48 21L55 19', '#d4faff', 1.3) +
  star(44, 14, 6.5) + dot(26, 13, 2, white) + dot(70, 13, 2, white));

artwork.furcape =
  path('M20 33H76L85 75Q68 85 48 79Q28 85 11 75Z', gem, ink, 3) +
  path('M35 38L23 76Q31 80 40 77L44 38ZM55 38L60 77Q69 80 76 75L62 38Z', '#102e59') +
  line('M48 41V77M31 41L18 73M65 41L78 73', '#a8e8ff', 2) +
  line('M13 74Q29 83 48 77Q67 83 83 74', '#dff8ff', 3) +
  path('M11 37L17 24L32 16Q48 21 64 16L79 24L85 37L77 48L71 42L64 50L57 42L48 51L39 42L32 50L25 42L19 48Z', '#ebf6ff', ink, 3) +
  path('M15 35L21 25L35 19L32 30L23 39Z', '#ffffff') +
  path('M19 46L25 40L32 48L39 40L48 49L57 40L64 48L71 40L77 46L81 38Q65 34 48 36Q31 34 15 38Z', '#9ab8d6') +
  line('M22 29L20 39M33 27L31 38M63 27L65 38M74 29L76 39', '#b8d0e8', 1.6) +
  path('M35 20Q48 15 61 20Q54 29 48 29Q42 29 35 20Z', '#15253d', ink, 2) +
  line('M29 33L48 41L67 33', leather, 3.8) +
  dot(48, 39, 5.8, silver, ink, 2) + dot(48, 39, 2.8, gem) + star(46, 37, 4.5);

artwork.antlercrown =
  path('M22 60Q48 50 74 60L71 68Q48 59 25 68Z', '#223654', ink, 2.4) +
  path('M30 62Q15 52 12 33L16 14L20 27L28 11L27 29L36 20L32 38L39 34L35 50L38 61Z', 'url(#bone)', ink, 2.5) +
  path('M66 62Q81 52 84 33L80 14L76 27L68 11L69 29L60 20L64 38L57 34L61 50L58 61Z', 'url(#bone)', ink, 2.5) +
  line('M16 18L17 34Q19 46 29 56M80 18L79 34Q77 46 67 56', '#ffffff', 1.6) +
  path('M19 58Q48 71 77 58L75 70Q48 83 21 70Z', silver, ink, 2.8) +
  line('M21 61Q48 73 75 61', '#ffffff', 2) +
  path('M30 72L33 82L36 74ZM66 72L63 82L60 74Z', '#a8f2ff', ink, 1.8) +
  path('M48 31L57 54L48 77L39 54Z', gem, ink, 2.4) +
  path('M48 33V54L41 54Z', '#f2ffff') +
  path('M48 54L55 54L48 75Z', '#15448a') +
  dot(31, 66, 3.2, gem, ink, 1.4) + dot(65, 66, 3.2, gem, ink, 1.4) + star(46, 45, 6.5);

artwork.rimeamulet =
  line('M18 10Q28 26 48 32Q68 26 78 10', ink, 7) +
  line('M18 10Q28 26 48 32Q68 26 78 10', silver, 3.8) +
  line('M20 11Q29 25 46 30', '#ffffff', 1.5) +
  dot(26, 20, 2.2, '#d8fbff', ink, 1) + dot(70, 20, 2.2, '#d8fbff', ink, 1) +
  path('M48 25L53 37L67 35L60 47L71 55L58 60L63 73L48 67L33 73L38 60L25 55L36 47L29 35L43 37Z', silver, ink, 2.6) +
  path('M48 72L52 84L48 88L44 84ZM34 70L31 80L38 75ZM62 70L65 80L58 75Z', '#a8f2ff', ink, 2) +
  path('M48 37L60 44V58L48 65L36 58V44Z', gem, '#e0ffff', 2) +
  path('M48 39V51L38 45Z', '#f5ffff') +
  path('M48 51L58 57L48 63Z', '#123e7d') +
  line('M48 39V63M38 45L58 57M58 45L38 57', '#d8fbff', 1.3) +
  star(45, 46, 6.5);

artwork.quest = path('M24 14H74Q84 14 84 26V68Q84 82 70 82H22Q34 82 34 70V26Q34 14 24 14Z','url(#bone)',ink,3)+path('M46 32H72M46 45H72M46 58H62','none',ink,5);
artwork.atlas =
  path('M18 22Q48 17 78 22V74Q48 79 18 74Z', 'url(#bone)', ink, 2.8) +
  path('M18 22H25V74H18ZM71 22H78V74H71Z', '#b8945e') +
  path('M26 34Q38 26 48 36Q58 29 69 36Q72 54 60 63Q46 68 33 60Q23 53 26 34Z', '#d4b378', '#78481c', 2) +
  line('M31 43L37 33L43 43M40 43L46 35L52 43', '#6b3b14', 2.2) +
  line('M32 57Q44 49 55 54', '#8c3018', 2.4) +
  line('M55 46L65 56M65 46L55 56', '#cc2416', 3.4) +
  path('M11 18H19V78H11ZM77 18H85V78H77Z', leather, ink, 2.6) +
  path('M10 15H20V21H10ZM10 75H20V81H10ZM76 15H86V21H76ZM76 75H86V81H76Z', gold, ink, 2) +
  line('M14 22V74M80 22V74', '#e0a064', 1.6) +
  star(32, 57, 5.5);

const musicNote = (fill, hi) =>
  path('M32 22L73 14V25L32 33Z', fill, ink, 3) +
  path('M32 33L73 25V32L32 40Z', fill, ink, 2.2) +
  path('M32 24H39V69H32ZM66 17H73V62H66Z', fill, ink, 2.8) +
  line('M34 24L71 17', hi, 2) +
  group('rotate(-18 27 69)', ellipse(27, 69, 12.5, 9, fill, ink, 3) + ellipse(24, 66, 5, 2.4, hi)) +
  group('rotate(-18 61 61)', ellipse(61, 61, 12.5, 9, fill, ink, 3) + ellipse(58, 58, 5, 2.4, hi));
artwork.music = musicNote(gold, '#fff6cc') + star(78, 36, 7.5) + star(20, 41, 5.5);
artwork.musicoff = musicNote(silver, '#eef5ff') +
  line('M15 16L81 80', ink, 11.5) +
  line('M15 16L81 80', '#ff5a42', 6.5) +
  line('M16 15L80 78', '#ffc2a6', 2);

Object.assign(palettes, {
  'pet.sporeling': ['#68f08a','#134a34'], 'pet.yeti': ['#a8e8ff','#1e426e'],
  mirestaff: ['#75f558','#15542b'], glowrobe: ['#5cf5ab','#104a42'],
  mossring: ['#7af25a','#165724'], wadeboots: ['#68db7a','#1a4d2c'],
  froststaff: ['#8cf2ff','#164b94'], furcape: ['#a6ecff','#1b4778'],
  antlercrown: ['#9cf2ff','#1c4d8a'], rimeamulet: ['#8ef2ff','#144c8f'],
  atlas: ['#e8b35e','#593212'], quest: ['#e6c98a','#4a3420'], music: ['#ffd266','#6b3812'], musicoff: ['#d97a5e','#4d1e20'],
});

// v24: new ways icons (5 UI, 8 runes, 3 tier gear)
{
const P=path,L=line,D=dot,E=ellipse,G=group,S=star,B='url(#bone)',R=(d,c,w=7)=>L(d,c,w)+L(d,white,+(w*.38).toFixed(1));
// A boot in the wind, in the ivory of the buttons beside it.
artwork.dodge='';silhouettes.dodge='M46 18H68V48Q70 56 80 58 87 60 87 70V78H42V56ZM12 28H36V35H12ZM20 45H37V52H20ZM10 62H34V69H10Z';
artwork.trial=P('M28 77V44Q28 24 48 24Q68 24 68 44V77Z','#140c24',ink,2.5)+P('M33 75V46Q33 31 48 31Q63 31 63 46V75Z','#3b1536')+
 P('M17 77V43Q17 13 48 13Q79 13 79 43V77H66V44Q66 26 48 26Q30 26 30 44V77Z',iron,ink,3)+
 L('M22 75V43Q22 18 48 18Q74 18 74 43V75',gold,2.8)+L('M30 75V44Q30 26 48 26Q66 26 66 44V75','#ffe89e',1.8)+
 P('M12 75H84V82H12Z',gold,ink,2.6)+P('M17 70H32V76H17ZM64 70H79V76H64Z',gold,ink,2)+
 P('M48 33L53 42L48 51L43 42ZM37 48L42 56L37 64L32 56ZM59 48L64 56L59 64L54 56Z',gem,'#fff4c2',1.8)+
 D(48,42,2.2,white)+D(37,56,1.9,white)+D(59,56,1.9,white)+
 D(48,18,3.2,'#fff0a8',ink,1.4)+D(26,29,2.6,'#fff0a8',ink,1.4)+D(70,29,2.6,'#fff0a8',ink,1.4);
artwork.guide=P('M11 26Q30 18 48 27Q66 18 85 26L83 76Q65 69 48 77Q31 69 13 76Z',leather,ink,3)+
 L('M13 74Q31 67 48 75Q65 67 83 74',gold,2.6)+
 P('M16 24Q32 17 47 26V71Q32 63 17 70ZM80 24Q64 17 49 26V71Q64 63 79 70Z',B,ink,2.4)+
 P('M44 26L48 28L52 26V71L48 73L44 71Z','#8a6842')+
 D(31,36,4.5,'#784824')+D(26,30,1.8,'#784824')+D(31,28,1.8,'#784824')+D(36,30,1.8,'#784824')+
 L('M22 48L41 50M22 55L40 57M23 62L36 63','#8c6138',2)+L('M55 34L73 32M55 41L74 39M55 56L72 54','#a88055',1.8)+
 P('M67 19Q57 38 41 62Q54 44 72 23ZM76 28Q64 47 47 70Q61 52 80 33ZM82 40Q71 57 57 76Q69 61 85 45Z','#c91c22',ink,2.2)+
 L('M69 22Q58 39 45 58M77 31Q65 48 51 66M83 43Q73 57 61 72','#ffad75',1.5);
artwork.tier=P('M24 76Q13 61 23 39Q26 51 33 49L48 29L63 49Q70 51 73 39Q83 61 72 76Q60 85 48 85Q36 85 24 76Z','#e03314',ink,2.8)+
 P('M28 74Q21 62 28 49Q33 56 38 55L48 40L58 55Q63 56 68 49Q75 62 68 74Q58 81 48 81Q38 81 28 74Z','#ff9d24')+
 P('M48 33L63 52L48 81L33 52Z',gem,ink,2.8)+P('M48 35V53L35 52Z','#fff6dc')+P('M48 53L61 52L48 79Z','#5e0b2b')+
 L('M48 35V79M35 52L48 53L61 52','#ffe0a8',1.5)+P('M33 34L29 18L40 26L48 12L56 26L67 18L63 34Q48 37 33 34Z',gold,ink,2.6)+
 L('M34 31Q48 34 62 31','#fff6cc',1.8)+D(29,17,2.4,white,ink,1.2)+D(48,12,2.8,white,ink,1.2)+D(67,17,2.4,white,ink,1.2)+S(44,46,6);
artwork.foe=P('M23 24Q48 12 73 24Q76 53 66 72Q57 83 48 84Q39 83 30 72Q20 53 23 24Z',B,ink,3)+
 P('M48 15Q60 16 71 25Q74 52 65 71Q57 81 48 82Z','#b59d82')+P('M27 27Q36 18 47 18Q35 23 30 39Z',white)+
 L('M28 28Q48 21 68 28',gold,2.4)+P('M29 41Q38 38 44 45Q36 49 29 41ZM67 41Q58 38 52 45Q60 49 67 41Z',ink)+
 L('M39 67Q48 64 57 67','#3d2c28',2.6)+D(59,43.5,2.5,'#ff3b4a')+D(37,43.5,1.8,'#ff8a7a')+
 L('M60 17L55 29L62 38L51 50L55 60L42 71L38 80',ink,4.8)+L('M60 17L55 29L62 38L51 50L55 60L42 71L38 80','#ff3b4e',2.2)+
 P('M65 15L75 20L71 28L63 23Z',B,ink,2.2);
// One carved basalt tablet, eight distinct glowing glyphs and colours.
const stone=(g,c)=>P('M32 12H64L76 25V71L64 84H32L20 71V25Z','#2a2e3f',ink,3)+P('M33 14H63L73 25L66 29H30L23 25Z','#6a738c')+
 P('M22 27L29 30V66L22 69Z','#4d556b')+P('M74 27L67 30V66L74 69ZM33 82H63L72 71L66 67H30L24 71Z','#161824')+
 P('M31 24H65L68 28V68L65 72H31L28 68V28Z','#131520',c,1.8)+L('M24 44L30 47M72 54L66 51','#5a6278',1.6)+g;
for(const [k,pal,c,g] of [
 ['split',['#ffe042','#8c5208'],'#ffcf33',R('M48 67V49M48 49L35 32M48 49L61 32M34 40L35 32L43 34M53 34L61 32L62 40','#ffcf33')],
 ['burst',['#ff6e1f','#8c1e08'],'#ff6a1a',P('M48 27L52 40L63 33L56 44L66 48L56 52L63 63L52 56L48 69L44 56L33 63L40 52L30 48L40 44L33 33L44 40Z',gem,'#ff6a1a',2)+D(48,48,4.5,white)],
 ['frost',['#75f0ff','#12598c'],'#5ce6ff',R('M48 29V67M33 39L63 57M63 39L33 57M43 33L48 37L53 33M43 63L48 59L53 63','#5ce6ff',6.2)+D(48,48,3.2,'#131520',white,2)],
 ['leech',['#ff2442','#6e081c'],'#ff2b4a',P('M48 27Q62 46 61 55A13 13 0 1 1 35 55Q34 46 48 27Z',gem,'#ff2b4a',2.4)+P('M43 45Q39 54 44 61Q40 53 45 48Z',white)+D(44,42,2.2,white)],
 ['swift',['#42eb6e','#0d5e34'],'#36e068',R('M33 34L46 48L33 62M48 34L61 48L48 62','#36e068')],
 ['thrift',['#4d88ff','#122882'],'#4782ff',P('M57 33A17 17 0 1 0 57 63A15 15 0 0 1 57 33Z',gem,'#4782ff',2.2)+P('M58 41L63 48L58 55L53 48Z',white,'#4782ff',1.4)],
 ['echo',['#b86bff','#461482'],'#b05cff',R('M42 40A10 10 0 0 0 42 56M54 40A10 10 0 0 1 54 56M38 35A17 17 0 0 0 38 61M58 35A17 17 0 0 1 58 61','#b05cff',5.2)+D(48,48,3.8,white,'#b05cff',1.6)],
 ['hunter',['#ff5cc4','#75104b'],'#ff54bd',D(48,48,12,'none','#ff54bd',6.5)+D(48,48,12,'none',white,2.4)+R('M48 28V39M48 57V68M30 48H39M57 48H66','#ff54bd',6.2)+D(48,48,3.6,white)],
]){artwork['rune.'+k]=stone(g,c);palettes['rune.'+k]=pal;}
artwork.starcleaver=G('rotate(-34 48 48)',P('M45 43H51L50 86L48 93L46 86Z','#22184a',ink,2.8)+L('M47 45V85','#b89eff',1.8)+
 P('M42 46H54V51H42ZM43 65H53V70H43ZM44 84H52L48 93Z',gold,ink,1.8)+
 P('M45 45Q22 40 20 20Q28 9 39 11Q31 20 34 31Q37 38 46 39Z',silver,ink,2.6)+
 P('M51 45Q74 40 76 20Q68 9 57 11Q65 20 62 31Q59 38 50 39Z',silver,ink,2.6)+
 L('M22 21Q28 12 37 12M74 21Q68 12 59 12',white,1.6)+L('M34 32Q39 39 46 40M62 32Q57 39 50 40',gold,2.2)+
 P('M46 5L42 18L32 22L42 26L46 36ZM50 5L54 18L64 22L54 26L50 36Z',gem,'#fff3b8',1.8)+
 L('M48 3V38',white,2.4)+S(48,22,7.5)+D(27,10,2.2,'#ffe899')+D(69,10,2,'#ffe899'));
artwork.voidrobe=P('M34 34Q34 15 48 11Q62 15 62 34Q48 39 34 34Z','#1b1433',ink,2.8)+
 P('M39 32Q40 19 48 17Q56 19 57 32Q48 36 39 32Z','#06040a','#7c61c4',1.4)+
 P('M33 32L12 58L24 64L32 51L21 82L36 78L48 85L60 78L75 82L64 51L72 64L84 58L63 32Q48 38 33 32Z','#151026',ink,3)+
 P('M17 57L32 36L34 49L25 61ZM79 57L64 36L62 49L71 61ZM34 55L26 79L38 76L42 56ZM62 55L70 79L58 76L54 56Z','#090612')+
 L('M37 22Q42 14 48 13Q54 14 59 22M14 57L24 62M82 57L72 62M23 80L36 76L48 83L60 76L73 80','#c7b3ff',2.4)+
 P('M27 33Q48 45 69 33L65 41Q48 51 31 41Z','#2d2152',silver,1.8)+
 D(48,55,9,gem,'#e8dbff',1.8)+D(48,55,6.2,'#06040a','#c9b3ff',1.4)+L('M48 65V81','#a68cff',2)+S(43,49,5)+D(34,67,1.6,'#d9ccff')+D(62,67,1.6,'#d9ccff');
artwork.knell=E(48,61,25,20,'none',ink,14)+E(48,61,25,20,'none',iron,9.5)+L('M23 61A25 20 0 0 0 73 61',gold,3)+L('M27 56A21 16 0 0 1 69 56','#16131f',4)+
 P('M22 49Q26 37 36 35L38 45Q29 48 25 56ZM74 49Q70 37 60 35L58 45Q67 48 71 56Z',gold,ink,2.4)+D(48,16,4.2,gold,ink,2)+
 P('M48 18Q59 19 60 32L66 43Q48 48 30 43L36 32Q37 19 48 18Z',gold,ink,2.8)+
 P('M41 23Q38 31 34 40L41 41Q43 32 45 22Z','#fff6cc')+P('M54 23Q57 31 62 40L56 41Q54 32 52 22Z','#7d4b1b')+
 E(48,43,15,3.6,'#1a111c',ink,1.6)+D(48,45,4.2,gem,'#fff3bf',1.6)+
 L('M21 24Q16 32 21 40M75 24Q80 32 75 40M15 28Q12 32 15 36M81 28Q84 32 81 36','#ffd980',2.2)+S(42,24,5.5);
Object.assign(palettes,{dodge:['#58f0e8','#144c6e'],trial:['#ffb845','#6e2238'],guide:['#e89648','#5e2318'],
 tier:['#ff7a33','#7a1238'],foe:['#ff4757','#540d22'],starcleaver:['#ffd466','#3d1975'],voidrobe:['#a68cff','#1a0e38'],knell:['#f2c265','#4a1830']});
}

export function icon(key) {
  if (!Object.hasOwn(artwork,key)) key = 'light';
  if (cache.has(key)) return cache.get(key);
  const ivory=['light','fire','ice','turn','heal','summon','blaze','frost','aegis','attack','lock','pet','dodge',...newSpells].includes(key);
  const [hue, shade] = ivory?['#fffde0','#ccaf75']:palettes[key] || ['#cf9346','#593518'];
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

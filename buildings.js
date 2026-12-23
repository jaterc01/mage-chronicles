// All painters run inside scenery.js's one-time sprite bake, in local surface coordinates.
import atlasURL from './building-atlas.js';

async function loadAtlas() {
  if (typeof Image === 'undefined') return null;
  const image = new Image();
  image.src = atlasURL;
  try {
    await image.decode();
    return image;
  } catch (error) {
    console.warn('Building textures unavailable, using timber shingles.', error);
    return null;
  }
}
const atlas = await loadAtlas();

// Each house has its own masonry, exposed oak, roof, trade plaque and hearth colour.
export const houses = [
  { stone:[114,109,106], oak:[76,54,41], tile:[81,86,95], roof:1, sign:1, light:'#ff913b' }, // smithy
  { stone:[125,120,100], oak:[74,64,43], tile:[86,108,88], roof:2, sign:2, light:'#aae4b3' }, // herbalist
  { stone:[120,108,97], oak:[82,60,43], tile:[110,88,72], roof:null, sign:null, light:'#e7b573' }, // cottage
  { stone:[137,118,97], oak:[94,65,43], tile:[136,79,57], roof:0, sign:0, light:'#ffcb63' }, // bakery
];

export function roofSurface(c, roof, w, h) {
  if (!atlas || roof === null) return;
  c.save();
  c.globalAlpha = 0.8;
  const span = w / 2;
  const rows = h < 30 ? 48 : 96;
  for (let i = 0; i < 2; i++) c.drawImage(atlas, roof*96, 0, 96, rows, i*span, 0, span, h);
  const weather = c.createLinearGradient(0, 0, w, h);
  weather.addColorStop(0, '#ffdd9a20');
  weather.addColorStop(0.5, '#34271f20');
  weather.addColorStop(1, '#17142180');
  c.fillStyle = weather;
  c.fillRect(0, 0, w, h);
  c.restore();
}

function glow(c, x, y, r, colour) {
  const halo = c.createRadialGradient(x, y, 0, x, y, r);
  halo.addColorStop(0, colour + '96');
  halo.addColorStop(1, colour + '00');
  c.fillStyle = halo;
  c.fillRect(x-r, y-r, 2*r, 2*r);
}

export function lantern(c, x, y, scale = 1) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  glow(c, 0, 2, 16, '#ffae47');
  c.fillStyle = '#281f18';
  c.fillRect(-1,-11,2,7);
  c.fillRect(-4,-5,8,11);
  c.fillStyle = '#c18a47';
  c.fillRect(-5,-6,10,2);
  c.fillRect(-4,5,8,1);
  c.fillStyle = '#ffad3b';
  c.fillRect(-3,-3,6,7);
  c.fillStyle = '#fff2ba';
  c.fillRect(-2,-3,3,6);
  c.restore();
}

export function signboard(c, sign, x, y, size) {
  if (!atlas || sign === null) return;
  c.save();
  c.translate(x,y);
  c.fillStyle = '#180f0ac0';
  c.fillRect(2,3,size+1,size+1);
  c.fillStyle = '#30231a';
  c.fillRect(-2,-6,size+4,3);
  c.fillStyle = '#aa8152';
  c.fillRect(-2,-6,size+4,1);
  for (const u of [3,size-4]) c.fillRect(u,-4,1.5,5);
  c.drawImage(atlas,sign*48,96,48,48,0,0,size,size);
  c.strokeStyle = '#251c13';
  c.strokeRect(-0.5,-0.5,size+1,size+1);
  c.restore();
}

export function windowLight(c, x, y, w, h, colour) {
  glow(c, x+w/2, y+h/2, w*1.18, colour);
  const glass = c.createLinearGradient(x,y,x,y+h);
  glass.addColorStop(0,'#36271e');
  glass.addColorStop(0.65,colour);
  glass.addColorStop(1,'#ac683c');
  c.fillStyle = glass;
  c.fillRect(x,y,w,h);
}

export function doorstep(c, house) {
  // Front wall basis is (1,.5), (0,1). A step towards the street is (-1,1).
  c.save();
  c.translate(38,63);
  c.fillStyle = '#1e170f80';
  c.beginPath();
  c.ellipse(-5,9,23,4,0,0,Math.PI*2);
  c.fill();
  for (let i=1;i>=0;i--) {
    c.save();
    c.translate(-i*5,i*7);
    c.fillStyle = '#4d4032';
    c.fillRect(-21,1,33,3);
    c.fillStyle = '#362e25';
    c.beginPath();
    c.moveTo(12,1);
    c.lineTo(17,-4);
    c.lineTo(17,-1);
    c.lineTo(12,4);
    c.fill();
    c.transform(1,0,-1,1,0,-4);
    c.fillStyle = i ? '#90836d' : '#a2927d';
    c.fillRect(-16,0,33,5);
    c.fillStyle = '#c8b699';
    c.fillRect(-16,4,33,1);
    c.fillStyle = '#554b3f';
    for (const x of [-7+i*3,5+i*3]) c.fillRect(x,0,1,5);
    c.restore();
  }
  c.translate(0,-63);
  // Brass studs and diamond-shaped glazed wicket in the oak door.
  c.fillStyle = '#dfb45d';
  for (const v of [34,51]) for (const u of [-10,1]) c.fillRect(u,v,1.8,1.5);
  c.translate(0,25);
  c.rotate(Math.PI/4);
  c.fillStyle = '#241b15';
  c.fillRect(-5,-5,10,10);
  c.fillStyle = house.light;
  c.fillRect(-3,-3,6,6);
  c.fillStyle = '#5c4024';
  c.fillRect(-0.5,-3,1,6);
  c.fillRect(-3,-0.5,6,1);
  c.restore();
  lantern(c, 64, 24);
  if (house.sign === 1) {
    // Project the smith's mark from the square-facing corner under the eave.
    c.save();
    c.transform(1, -0.75, 0, 1, -23, 37);
    c.fillStyle = '#30231a';
    c.fillRect(15, -17, 3, 12);
    signboard(c, house.sign, 0, 0, 26);
    c.restore();
  }
}

export function marketTrim(c, variant, left, right, back) {
  c.save();
  c.translate(...left);
  const width = right[0]-left[0];
  c.save();
  c.transform(width/7,width/14,back[0]-left[0],back[1]-left[1],0,0);
  const fold = c.createLinearGradient(0,0,1,0);
  fold.addColorStop(0,'#22150e55');
  fold.addColorStop(0.17,'#ffdfa22d');
  fold.addColorStop(0.56,'#fff1c705');
  fold.addColorStop(1,'#27191845');
  c.fillStyle = fold;
  for (let i=0;i<7;i++) {
    c.fillRect(0,0,1,1);
    c.translate(1,0);
  }
  c.restore();
  c.transform(1,0.5,0,1,0,0);
  c.fillStyle = '#422b1d';
  c.fillRect(0,-2,width,2);
  c.fillStyle = '#e2b772';
  c.fillRect(0,-2,width,1);
  for (let i=0;i<7;i+=2) {
    c.save();
    c.translate(width*(i+0.5)/7,3);
    c.rotate(Math.PI/4);
    c.fillRect(-1.45,-1.45,2.9,2.9);
    c.restore();
  }
  signboard(c, variant % 2 ? 0 : 2, width-30, 9, 20);
  c.restore();
  lantern(c, left[0]+13, left[1]+20, 0.82);
}

export function wellTrim(c, variant) {
  c.save();
  // Braced ends and iron collars carry the weight of the projecting eaves.
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    c.strokeStyle = '#443221';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(25,-25);
    c.lineTo(36,-38);
    c.stroke();
    c.fillStyle='#302926';
    c.fillRect(21,-24,8,4);
    c.fillStyle='#c09961';
    c.fillRect(21,-24,8,1);
    c.restore();
  }
  lantern(c,-35,-25,0.78);
  c.strokeStyle = variant % 2 ? '#8598aa' : '#77bcac';
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(0,-17,14,3,0,0.15,1.25);
  c.moveTo(-5,-15);
  c.quadraticCurveTo(-13,-15,-16,-17);
  c.stroke();
  c.restore();
}

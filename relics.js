// Original isometric low-saturation fantasy sprite overlays and fortress banner.
// Coordinates are in local CSS/world pixels with origin (0, 0) at feet / base center.

const TAU = Math.PI * 2;
const INK = '#120f14';
const INK_SOFT = 'rgba(18, 15, 20, 0.72)';
const phaseTrack = new Map();

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smooth(v) {
  const t = clamp(v, 0, 1);
  return t * t * (3 - 2 * t);
}

function hashId(id) {
  let h = 0;
  const s = String(id ?? '0');
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

function linearGrad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  const last = Math.max(1, stops.length - 1);
  for (let i = 0; i < stops.length; i++) {
    g.addColorStop(i / last, stops[i]);
  }
  return g;
}

function drawGroundShadow(ctx, x, y, rx, ry, alpha = 0.42) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / Math.max(0.01, rx));
  const g = ctx.createRadialGradient(0, 0, 0.5, 0, 0, rx);
  g.addColorStop(0, `rgba(9, 7, 10, ${alpha.toFixed(3)})`);
  g.addColorStop(0.55, `rgba(9, 7, 10, ${(alpha * 0.58).toFixed(3)})`);
  g.addColorStop(1, 'rgba(9, 7, 10, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawAdditiveGlow(ctx, x, y, r, inner, outer, alpha = 1) {
  if (r <= 0.5 || alpha <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(0.42, outer);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawStarSparkle(ctx, x, y, r, color, alpha = 0.8) {
  if (r <= 0.4 || alpha <= 0.01) return;
  const w = r * 0.22;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + w, y - w);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x + w, y + w);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - w, y + w);
  ctx.lineTo(x - r, y);
  ctx.lineTo(x - w, y - w);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function computePose(actor, ms, angle, pose) {
  const idKey = String(actor?.id ?? '0');
  const hash = hashId(idKey);
  const safeMs = Number.isFinite(ms) ? ms : 0;
  const safeAngle = Number.isFinite(angle) ? angle : Math.PI / 2;
  const p = pose && typeof pose === 'object' ? pose : {};

  // Match actors.js 8-direction quantization so armor/mantle locks to body pixels.
  const dir = (Math.round((safeAngle * 4) / Math.PI) + 8) % 8;
  const dirAngle = (dir * Math.PI) / 4;
  const dx = Math.cos(dirAngle);
  const front = Math.sin(dirAngle);
  const side = Math.abs(dx);
  const back = front < -0.35;
  const flip = dx < -0.01 ? -1 : 1;
  const turn = 1 - 0.4 * side;

  const attack = Number.isFinite(p.attack) && p.attack > 0 ? clamp(p.attack, 0, 1) : 0;
  const hurt = Number.isFinite(p.hurt) && p.hurt > 0 ? clamp(p.hurt, 0, 1) : 0;

  // Detect movement from explicit pose.moving or advancing pose.phase (render.js convention)
  const hasPhase = Number.isFinite(p.phase);
  const prev = phaseTrack.get(idKey);
  const phaseChanged = hasPhase && prev !== undefined && Math.abs(p.phase - prev) > 1e-4;
  if (hasPhase) {
    if (phaseTrack.size >= 64 && !phaseTrack.has(idKey)) {
      phaseTrack.delete(phaseTrack.keys().next().value);
    }
    phaseTrack.set(idKey, p.phase);
  }
  const moving =
    typeof p.moving === 'boolean'
      ? p.moving
      : phaseChanged && !attack && !hurt;

  const rawCast = Number.isFinite(p.casting)
    ? p.casting
    : Number.isFinite(p.cast)
      ? p.cast
      : actor?.casting && actor.casting.skill !== 'attack'
        ? 1
        : 0;
  const cast = clamp(rawCast, 0, 1);

  const walkPhase = moving
    ? hasPhase
      ? p.phase
      : ((safeMs + (hash % 500)) * Math.PI) / 288
    : null;
  const idle = moving ? 0 : Math.round(Math.sin((safeMs + (hash % 1100)) * 0.003) * 2) * 0.36;
  const step = Number.isFinite(p.step) ? p.step : walkPhase !== null ? Math.cos(walkPhase) : 0;
  const pass = walkPhase !== null ? Math.sin(walkPhase) : 0;

  const recoil = smooth(hurt / 0.12) * (1 - smooth((hurt - 0.34) / 0.66));
  const wind = smooth(attack / 0.26) * (1 - smooth((attack - 0.26) / 0.16)) * (1 - recoil);
  const strike = smooth((attack - 0.26) / 0.16) * (1 - smooth((attack - 0.42) / 0.58)) * (1 - recoil);
  const reach = strike * 7 - wind * 4 - recoil * 10;

  const sway = Number.isFinite(p.sway)
    ? p.sway
    : pass * 1.65 * Math.abs(front) + side * strike * 2;
  const lean =
    side * (1.2 + (walkPhase !== null ? 2 : 0) + reach) +
    front * (step * 1.7 + wind * 3 - strike * 3 + recoil * 3);
  const rise = Number.isFinite(p.rise)
    ? p.rise
    : (walkPhase !== null ? pass * pass * 2.3 - 0.6 : idle) -
      wind * 2 -
      strike * 1.5 -
      recoil * 2.5 +
      cast;
  const tilt = step * 1.65 + wind * 3 - strike * 2 + recoil * 2.5;
  const headX = lean + side * (strike - recoil * 3);
  const headRot = side * (wind * 0.14 + strike * 0.15 - recoil * 0.52) + tilt * 0.035;
  const t = safeMs * 0.001 + (hash % 997) * 0.013;

  return {
    hash,
    ms: safeMs,
    t,
    angle: safeAngle,
    dir,
    dx,
    front,
    side,
    back,
    flip,
    turn,
    moving,
    step,
    pass,
    rise,
    sway,
    lean,
    tilt,
    headX,
    headRot,
    cast,
    attack,
    hurt,
    wind,
    strike,
    recoil,
  };
}

// ---------------------------------------------------------------------------
// FORM 1: RAVEN — Black winged mantle & swept feather crest
// ---------------------------------------------------------------------------

function drawRavenWing(ctx, sideSign, spanScale, flap, back, moving) {
  ctx.save();
  ctx.scale(sideSign * spanScale, 1);

  const lift = flap * (moving ? 5.2 : 3.2);
  const spread = 1 + flap * 0.07;

  // Primary flight feathers (back-to-front layered fan)
  const primaries = [
    { x0: 2, y0: 4, cx: 17, cy: 10 - lift * 0.4, x1: 26, y1: 28 - lift * 0.3, w: 3.1 },
    { x0: 3, y0: 2, cx: 20, cy: 4 - lift * 0.65, x1: 31, y1: 20 - lift * 0.55, w: 3.3 },
    { x0: 4, y0: -1, cx: 22, cy: -3 - lift * 0.85, x1: 34, y1: 11 - lift * 0.8, w: 3.4 },
    { x0: 4, y0: -4, cx: 21, cy: -9 - lift, x1: 33, y1: 1 - lift * 1.05, w: 3.2 },
    { x0: 3, y0: -6, cx: 18, cy: -14 - lift * 1.1, x1: 28, y1: -9 - lift * 1.25, w: 2.8 },
  ];

  const featherGrad = linearGrad(ctx, 2, -16, 34, 24, [
    '#2f3747',
    '#1f2430',
    '#13151d',
  ]);

  for (let i = 0; i < primaries.length; i++) {
    const f = primaries[i];
    const x1 = f.x1 * spread;
    const y1 = f.y1;
    const nx = -(y1 - f.y0);
    const ny = x1 - f.x0;
    const len = Math.hypot(nx, ny) || 1;
    const ux = (nx / len) * f.w;
    const uy = (ny / len) * f.w;

    ctx.beginPath();
    ctx.moveTo(f.x0, f.y0 - f.w * 0.4);
    ctx.quadraticCurveTo(f.cx + ux * 0.5, f.cy + uy * 0.5, x1, y1);
    ctx.quadraticCurveTo(f.cx - ux * 0.9, f.cy - uy * 0.9, f.x0, f.y0 + f.w * 0.65);
    ctx.closePath();
    ctx.fillStyle = featherGrad;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.65;
    ctx.stroke();

    // Quill shaft + muted iridescent slate-blue upper sheen
    ctx.beginPath();
    ctx.moveTo(f.x0 + 2, f.y0);
    ctx.quadraticCurveTo(f.cx * 0.96, f.cy * 0.96, x1 * 0.92, y1 * 0.94);
    ctx.strokeStyle = i >= 3 ? 'rgba(128, 152, 182, 0.42)' : 'rgba(92, 110, 136, 0.30)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }

  // Secondary covert layer (richer hand-painted scalloped plumage)
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.quadraticCurveTo(12, -14 - lift * 0.9, 23 * spread, -7 - lift * 0.95);
  ctx.quadraticCurveTo(21 * spread, 4 - lift * 0.5, 16 * spread, 12 - lift * 0.3);
  ctx.quadraticCurveTo(9, 13 - lift * 0.15, 1, 7);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, 0, -14, 22, 12, [
    '#434f64',
    '#252a38',
    '#14161e',
  ]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // Scalloped covert feather barbs
  ctx.strokeStyle = 'rgba(138, 164, 194, 0.36)';
  ctx.lineWidth = 0.65;
  for (let i = 0; i < 4; i++) {
    const u = 0.22 + i * 0.2;
    const bx = 4 + i * 4.2;
    const by = -6 + i * 2.1 - lift * (0.7 - u * 0.4);
    ctx.beginPath();
    ctx.moveTo(bx - 1.5, by);
    ctx.quadraticCurveTo(bx + 3.5, by + 2.4, bx + 5.8, by + 6.5);
    ctx.stroke();
  }

  // Upper wing ridge rim highlight (top-left light source)
  ctx.beginPath();
  ctx.moveTo(1, -5.5);
  ctx.quadraticCurveTo(11, -12.5 - lift * 0.85, 22 * spread, -7 - lift * 0.92);
  ctx.strokeStyle = back ? 'rgba(156, 178, 204, 0.48)' : 'rgba(176, 198, 222, 0.52)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  ctx.restore();
}

function drawRavenForm(ctx, p) {
  const { t, side, back, flip, turn, moving, step, rise, sway, lean, cast } = p;
  const flap = Math.sin(t * (moving ? 4.8 : 2.2)) + cast * 0.35 + step * 0.18;

  // Ground wing-tip shadow extension
  drawGroundShadow(ctx, flip * (-20 - side * 5), 1, 14 + flap * 1.4, 4.5, 0.24);
  if (side < 0.7) {
    drawGroundShadow(ctx, flip * 19, 1, 12 + flap * 1.1, 4.2, 0.2);
  }

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (flip < 0) ctx.scale(-1, 1);
  ctx.translate(sway, -rise);

  const shoulderY = -60;
  const anchorX = (back ? 6.5 : 9.2) * turn;
  const nearScale = 1 + side * 0.14;
  const farScale = Math.max(0.42, 1 - side * 0.56);

  // Wings (near wing sweeps back on -x, far wing foreshortens on +x)
  ctx.save();
  ctx.translate(lean - anchorX, shoulderY);
  drawRavenWing(ctx, -1, nearScale, flap, back, moving);
  ctx.restore();

  ctx.save();
  ctx.translate(lean + anchorX, shoulderY);
  drawRavenWing(ctx, 1, farScale, flap * 0.92 + 0.12, back, moving);
  ctx.restore();

  // Feathered Raven Mantle
  if (back) {
    const hemShift = step * 1.8 - side * 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lean - 10 * turn, -66);
    ctx.quadraticCurveTo(lean - 14 * turn, -42, hemShift - 16 * turn, -16);
    ctx.lineTo(hemShift - 9 * turn, -21);
    ctx.lineTo(hemShift - 4 * turn, -13);
    ctx.lineTo(hemShift + 2 * turn, -19);
    ctx.lineTo(hemShift + 8 * turn, -13);
    ctx.lineTo(hemShift + 14 * turn, -19);
    ctx.quadraticCurveTo(lean + 13 * turn, -42, lean + 10 * turn, -66);
    ctx.closePath();
    ctx.fillStyle = linearGrad(ctx, -14, -66, 14, -14, [
      '#343c4d',
      '#1d212c',
      '#11131a',
    ]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.75;
    ctx.stroke();

    // Layered back mantle plume tiers
    for (let row = 0; row < 3; row++) {
      const y = -58 + row * 9;
      const w = (9 + row * 2) * turn;
      ctx.beginPath();
      ctx.moveTo(lean - w, y);
      for (let i = -2; i <= 2; i++) {
        const px = lean + (i / 2.2) * w;
        ctx.quadraticCurveTo(px, y + 5.5, px + w * 0.22, y + 1);
      }
      ctx.strokeStyle = row === 0 ? 'rgba(148, 170, 198, 0.36)' : 'rgba(90, 106, 128, 0.28)';
      ctx.lineWidth = 0.75;
      ctx.stroke();
    }

    // Antique silver spine clasp
    ctx.beginPath();
    ctx.moveTo(lean, -64);
    ctx.lineTo(lean + 2.4, -58);
    ctx.lineTo(lean, -51);
    ctx.lineTo(lean - 2.4, -58);
    ctx.closePath();
    ctx.fillStyle = '#a5b0bc';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.55;
    ctx.stroke();
    ctx.restore();
  } else {
    // Front/side draped feather shoulder mantle (leaves face & chest jewel clear)
    for (const s of [-1, 1]) {
      const sx = lean + s * 8.6 * turn;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(lean + s * 4.5 * turn, -67.5);
      ctx.quadraticCurveTo(sx + s * 5.2, -66.5, sx + s * 5.5, -56);
      ctx.lineTo(sx + s * 2.5, -58.5);
      ctx.lineTo(sx + s * 0.8, -53.5);
      ctx.quadraticCurveTo(lean + s * 5.2 * turn, -58, lean + s * 4.5 * turn, -67.5);
      ctx.closePath();
      ctx.fillStyle = linearGrad(ctx, sx - 5, -67, sx + 5, -54, [
        '#3b4457',
        '#1d212b',
        '#111319',
      ]);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.65;
      ctx.stroke();

      // Feather sheen strokes
      ctx.beginPath();
      ctx.moveTo(sx + s * 0.5, -65.5);
      ctx.quadraticCurveTo(sx + s * 3.8, -63, sx + s * 4.2, -57.5);
      ctx.strokeStyle = s < 0 ? 'rgba(166, 190, 216, 0.45)' : 'rgba(120, 142, 168, 0.32)';
      ctx.lineWidth = 0.75;
      ctx.stroke();
      ctx.restore();
    }

    // Small oxidized silver raven-claw collar clasp (at throat base, below face)
    ctx.beginPath();
    ctx.moveTo(lean - 4.2 * turn, -65);
    ctx.quadraticCurveTo(lean, -62.2, lean + 4.2 * turn, -65);
    ctx.strokeStyle = '#9ea6b2';
    ctx.lineWidth = 1.05;
    ctx.stroke();
    ctx.fillStyle = '#c8c0a8';
    ctx.beginPath();
    ctx.arc(lean, -63.4, 1.35, 0, TAU);
    ctx.fill();
  }

  // Swept Feather Crest (open temple band, preserves face & stays below HP bar)
  ctx.save();
  ctx.translate(p.headX, -75);
  ctx.rotate(p.headRot);
  const browShift = back ? 0 : side * 2.1;

  // Slim dark-silver temple band
  ctx.beginPath();
  ctx.moveTo(-5.2 + browShift * 0.4, -4.4);
  ctx.quadraticCurveTo(browShift * 0.7, back ? -6.4 : -7.1, 5.2 + browShift * 0.3, -4.4);
  ctx.strokeStyle = '#9aa6b5';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Twin swept-back raven temple plumes (keep y >= -9.5 local => -84.5 world)
  for (const s of [-1, 1]) {
    if (!back && side > 0.85 && s === 1) continue;
    const sx = s * 4.9 + browShift * 0.35;
    ctx.beginPath();
    ctx.moveTo(sx, -4.6);
    ctx.quadraticCurveTo(sx + s * 4.8, -9.2, sx + s * 7.8, -8.3);
    ctx.quadraticCurveTo(sx + s * 4.4, -4.2, sx, -2.5);
    ctx.closePath();
    ctx.fillStyle = linearGrad(ctx, sx, -9, sx + s * 7, -3, ['#48566d', '#1c202a']);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.55;
    ctx.stroke();

    // Secondary lower crest feather
    ctx.beginPath();
    ctx.moveTo(sx, -2.8);
    ctx.quadraticCurveTo(sx + s * 4.5, -5.0, sx + s * 6.8, -3.5);
    ctx.quadraticCurveTo(sx + s * 3.8, -1.6, sx, -1.4);
    ctx.closePath();
    ctx.fillStyle = '#252b38';
    ctx.fill();

    // Subtle sheen
    ctx.beginPath();
    ctx.moveTo(sx + s * 1, -4.5);
    ctx.quadraticCurveTo(sx + s * 4.2, -7.8, sx + s * 6.9, -7.8);
    ctx.strokeStyle = 'rgba(176, 202, 228, 0.55)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }

  // Tiny forehead/back silver crest diamond
  ctx.fillStyle = '#c5d4e6';
  ctx.beginPath();
  ctx.moveTo(browShift * 0.65, -8.3);
  ctx.lineTo(browShift * 0.65 + 1.3, -6.7);
  ctx.lineTo(browShift * 0.65, -5.2);
  ctx.lineTo(browShift * 0.65 - 1.3, -6.7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle additive moonlit glint on leading wing ridge & drifting shadow motes
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.9);
  drawAdditiveGlow(ctx, lean - anchorX - 15 * nearScale, shoulderY - 9 - flap * 2.8, 7.5, 'rgba(186, 212, 240, 0.34)', 'rgba(110, 146, 186, 0.12)', 0.55 + pulse * 0.3);
  for (let i = 0; i < 2; i++) {
    const f = (t * 0.45 + i * 0.52) % 1;
    const mx = lean - (18 + i * 9) + Math.sin(t * 2 + i * 3) * 3;
    const my = -52 + f * 26;
    ctx.save();
    ctx.globalAlpha = Math.sin(f * Math.PI) * 0.55;
    ctx.fillStyle = '#2b3446';
    ctx.beginPath();
    ctx.ellipse(mx, my, 2.2, 0.85, 0.5 + f * 0.9, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// FORM 2: WARDEN — Bronze armored pauldrons, open-face helm & fortress shield
// ---------------------------------------------------------------------------

function drawBronzePauldron(ctx, x, y, sideSign, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(sideSign, 1);

  // Lower articulated lame
  ctx.beginPath();
  ctx.moveTo(-2.5, 4.5);
  ctx.quadraticCurveTo(3.5, 3.5, 7.8, 7.2);
  ctx.lineTo(5.8, 11.4);
  ctx.quadraticCurveTo(1.5, 9.6, -2.5, 8.8);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, -2, 4, 8, 11, ['#8a653e', '#563c24', '#2e2016']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.65;
  ctx.stroke();

  // Middle lame
  ctx.beginPath();
  ctx.moveTo(-3.2, 0.5);
  ctx.quadraticCurveTo(4.2, -0.5, 9.2, 4.2);
  ctx.lineTo(7.4, 8.0);
  ctx.quadraticCurveTo(2.0, 5.8, -2.8, 5.4);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, -3, 0, 9, 8, ['#b28856', '#725132', '#3a281a']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.65;
  ctx.stroke();

  // Main domed bronze pauldron bell
  ctx.beginPath();
  ctx.moveTo(-4.2, -4.5);
  ctx.quadraticCurveTo(2.8, -6.5, 8.2, -1.6);
  ctx.quadraticCurveTo(10.5, 1.5, 8.8, 4.6);
  ctx.quadraticCurveTo(2.5, 2.2, -3.4, 2.4);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, -4, -6, 9, 5, [
    '#e0c28b',
    '#9d7446',
    '#5e4228',
    '#2e1f15',
  ]);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.72;
  ctx.stroke();

  // Subtle verdigris patina shadow under upper rim
  ctx.beginPath();
  ctx.moveTo(-2.5, 2.5);
  ctx.quadraticCurveTo(3.2, 2.5, 8.2, 4.8);
  ctx.strokeStyle = 'rgba(72, 102, 92, 0.45)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Raised bronze ridge & specular edge
  ctx.beginPath();
  ctx.moveTo(-2.8, -3.5);
  ctx.quadraticCurveTo(2.5, -4.6, 7.6, -0.4);
  ctx.strokeStyle = 'rgba(246, 228, 184, 0.75)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Rivets
  ctx.fillStyle = '#e5cb98';
  for (const [rx, ry] of [[0.6, 0.8], [4.2, 1.5], [6.6, 2.9]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 0.65, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
}

function drawWardenShield(ctx, x, y, side, back, pulse) {
  ctx.save();
  ctx.translate(x, y);

  // Isometric perspective tilt & width foreshortening
  const rot = back ? 0.14 : -0.08 + side * 0.12;
  const sx = back ? 0.76 : 0.86 + side * 0.16;
  ctx.rotate(rot);
  ctx.scale(sx, 1);

  // Outer forged-iron & bronze heater silhouette
  ctx.beginPath();
  ctx.moveTo(-7.8, -10.5);
  ctx.quadraticCurveTo(0, -12.4, 7.8, -10.5);
  ctx.lineTo(7.4, -0.5);
  ctx.quadraticCurveTo(6.4, 7.6, 0, 12.2);
  ctx.quadraticCurveTo(-6.4, 7.6, -7.4, -0.5);
  ctx.closePath();

  const fieldGrad = linearGrad(ctx, -8, -11, 8, 12, back
    ? ['#5c442c', '#3c2b1d', '#221811']
    : ['#9e7648', '#684a2d', '#3e2c1c', '#261b12']);
  ctx.fillStyle = fieldGrad;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Recessed inner panel (darkened iron-bronze)
  ctx.beginPath();
  ctx.moveTo(-5.8, -8.5);
  ctx.quadraticCurveTo(0, -10.1, 5.8, -8.5);
  ctx.lineTo(5.5, -0.8);
  ctx.quadraticCurveTo(4.7, 5.6, 0, 9.4);
  ctx.quadraticCurveTo(-4.7, 5.6, -5.5, -0.8);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, -6, -9, 6, 9, [
    '#523d2a',
    '#342821',
    '#1f1918',
  ]);
  ctx.fill();
  ctx.strokeStyle = '#c49d62';
  ctx.lineWidth = 0.85;
  ctx.stroke();

  if (!back) {
    // Fortress vertical steel fuller & chevron relief
    ctx.beginPath();
    ctx.moveTo(0, -8.6);
    ctx.lineTo(0, 8.6);
    ctx.moveTo(-4.6, -2.5);
    ctx.lineTo(0, 1.8);
    ctx.lineTo(4.6, -2.5);
    ctx.strokeStyle = '#b9935a';
    ctx.lineWidth = 1.05;
    ctx.stroke();

    // Raised bronze boss diamond
    ctx.beginPath();
    ctx.moveTo(0, -5.2);
    ctx.lineTo(3.1, -1.6);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-3.1, -1.6);
    ctx.closePath();
    ctx.fillStyle = linearGrad(ctx, -3, -5, 3, 2, ['#eed49e', '#9c7344', '#4d351e']);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.55;
    ctx.stroke();

    // Rim rivets
    ctx.fillStyle = '#e7cf9e';
    for (const [rx, ry] of [[-6.5, -9.1], [6.5, -9.1], [-6.2, -1], [6.2, -1], [0, 10.6]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 0.58, 0, TAU);
      ctx.fill();
    }

    // Top-left bevel highlight
    ctx.beginPath();
    ctx.moveTo(-7.2, -1.5);
    ctx.lineTo(-7.3, -10.0);
    ctx.quadraticCurveTo(-2, -11.4, 4.5, -10.5);
    ctx.strokeStyle = 'rgba(247, 231, 188, 0.72)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Subtle metallic sheen glint
    drawStarSparkle(ctx, -4.6, -8.2, 2.8 + pulse * 1.1, '#ffe9b5', 0.45 + pulse * 0.22);
  }

  ctx.restore();
}

function drawWardenForm(ctx, p) {
  const { t, side, back, flip, turn, step, rise, sway, lean, cast } = p;
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);

  // Subtle grounded shadow extension on shield side
  drawGroundShadow(ctx, flip * (-12 + side * 6), 1.5, 11, 4.2, 0.22);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (flip < 0) ctx.scale(-1, 1);
  ctx.translate(sway, -rise);

  // Bronze gorget collar framing the neckline
  if (!back) {
    ctx.beginPath();
    ctx.moveTo(lean - 7.5 * turn, -65.5);
    ctx.quadraticCurveTo(lean, -60.5, lean + 7.5 * turn, -65.5);
    ctx.lineTo(lean + 5.8 * turn, -61.8);
    ctx.quadraticCurveTo(lean, -58.2, lean - 5.8 * turn, -61.8);
    ctx.closePath();
    ctx.fillStyle = linearGrad(ctx, lean - 7, -65, lean + 7, -59, [
      '#c8a268',
      '#7b5937',
      '#3c2a1b',
    ]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.65;
    ctx.stroke();
  }

  // Far pauldron then near pauldron
  const pTilt = step * 0.05;
  drawBronzePauldron(ctx, lean + 8.6 * turn, -62.5, 1, pTilt);
  drawBronzePauldron(ctx, lean - 8.6 * turn, -62.5, -1, -pTilt);

  // Subtle belt tasset / armored hip plate accent (below waist, clear of staff)
  if (!back) {
    ctx.save();
    ctx.translate(lean * 0.4, -40);
    ctx.scale(turn, 1);
    ctx.beginPath();
    ctx.moveTo(-7.2, -1);
    ctx.lineTo(7.2, -1);
    ctx.lineTo(6.2, 4.5);
    ctx.lineTo(0, 6.2);
    ctx.lineTo(-6.2, 4.5);
    ctx.closePath();
    ctx.fillStyle = linearGrad(ctx, -7, -1, 7, 6, ['#b48a55', '#6b4c2e', '#352417']);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5.8, 0.2);
    ctx.lineTo(5.8, 0.2);
    ctx.strokeStyle = 'rgba(244, 224, 178, 0.55)';
    ctx.lineWidth = 0.65;
    ctx.stroke();
    ctx.restore();
  }

  // Open-Face Bronze War-Helm (preserves face & stays below HP bar at y = -86)
  ctx.save();
  ctx.translate(p.headX, -75);
  ctx.rotate(p.headRot);
  const browShift = back ? 0 : side * 2.2;

  if (back) {
    // Full sculpted rear bronze sallet + articulated neck guard
    ctx.beginPath();
    ctx.moveTo(-6.2, 2.2);
    ctx.quadraticCurveTo(-7.4, -8.4, 0, -9.0);
    ctx.quadraticCurveTo(7.4, -8.4, 6.2, 2.2);
    ctx.lineTo(7.6, 7.2);
    ctx.quadraticCurveTo(0, 9.6, -7.6, 7.2);
    ctx.closePath();
    ctx.fillStyle = linearGrad(ctx, -7, -9, 7, 8, [
      '#d5b37a',
      '#8d673f',
      '#4f3722',
      '#2a1d14',
    ]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.72;
    ctx.stroke();

    // Neck lame seams & central crest ridge
    ctx.beginPath();
    ctx.moveTo(-6.6, 3.6);
    ctx.quadraticCurveTo(0, 5.4, 6.6, 3.6);
    ctx.moveTo(0, -9.2);
    ctx.lineTo(0, 7.5);
    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = 0.75;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-0.8, -8.6);
    ctx.lineTo(-0.8, 5.5);
    ctx.strokeStyle = 'rgba(248, 232, 192, 0.55)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
  } else {
    // Crown dome (strictly above eye line y = -2.2 local => -77.2 world)
    ctx.beginPath();
    ctx.moveTo(-6.2, -1.8);
    ctx.quadraticCurveTo(-6.6, -8.6, 0, -9.1);
    ctx.quadraticCurveTo(6.6, -8.6, 6.2, -1.8);
    ctx.quadraticCurveTo(browShift * 0.7, -3.8, browShift * 0.85, -1.4);
    ctx.quadraticCurveTo(-2.5, -3.8, -6.2, -1.8);
    ctx.closePath();
    ctx.fillStyle = linearGrad(ctx, -6, -9, 6, -1, [
      '#e3c68e',
      '#9d7547',
      '#583d25',
      '#2d1f15',
    ]);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // Flared bronze cheek-guards framing the outer face (never covering eyes/mouth)
    for (const s of [-1, 1]) {
      if (side > 0.85 && s === 1) continue;
      const cx = s * 5.2 + browShift * 0.2;
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.8, -2.5);
      ctx.lineTo(cx + s * 1.1, -1.8);
      ctx.lineTo(cx + s * 0.6, 4.4);
      ctx.lineTo(cx - s * 1.4, 5.4);
      ctx.lineTo(cx - s * 1.2, 1.0);
      ctx.closePath();
      ctx.fillStyle = linearGrad(ctx, cx - 2, -2, cx + 2, 5, ['#b58c59', '#61442a', '#2e2016']);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.55;
      ctx.stroke();
    }

    // Reinforced brow trim + crisp highlight
    ctx.beginPath();
    ctx.moveTo(-5.8, -2.4);
    ctx.quadraticCurveTo(browShift * 0.7, -4.4, 5.8, -2.4);
    ctx.strokeStyle = '#ecd39d';
    ctx.lineWidth = 0.95;
    ctx.stroke();

    // Low forged crest keel (peaks at -9.6 local => -84.6 world)
    ctx.beginPath();
    ctx.moveTo(browShift * 0.55 - 1.1, -7.8);
    ctx.quadraticCurveTo(browShift * 0.4, -9.8, browShift * 0.25 + 1.1, -7.8);
    ctx.lineTo(browShift * 0.55, -3.5);
    ctx.closePath();
    ctx.fillStyle = '#d9b980';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }
  ctx.restore();

  // Fortress Shield anchored to off-hand (k = -1 in actors.js)
  const hx = -9 * turn + lean - 3 + side * 9 + step * 4 - cast * 9;
  const hy = -34 - cast * 27 + step * 3;
  const shieldX = back ? hx - 2.8 : hx - (1 - side * 0.75) * 2.4;
  const shieldY = hy - 2.2;
  drawWardenShield(ctx, shieldX, shieldY, side, back, pulse);

  // Subtle warm bronze highlight gleam on left pauldron ridge
  drawStarSparkle(ctx, lean - 9.5 * turn, -65.5, 2.5 + pulse * 0.9, '#fff0c4', 0.42 + pulse * 0.2);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// FORM 3: ORACLE — Star halo & pale ice-blue ceremonial robes
// ---------------------------------------------------------------------------

function drawOracleForm(ctx, p) {
  const { t, side, back, flip, turn, step, rise, sway, lean, cast } = p;
  const shimmer = 0.5 + 0.5 * Math.sin(t * 2.7);
  const breeze = Math.sin(t * 2.1 + step * 1.4) * 1.6;

  // Soft glacial frost ground ring
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const frost = ctx.createRadialGradient(0, -1, 4, 0, -1, 24);
  frost.addColorStop(0, 'rgba(130, 186, 224, 0)');
  frost.addColorStop(0.65, `rgba(142, 198, 236, ${(0.14 + shimmer * 0.06).toFixed(3)})`);
  frost.addColorStop(1, 'rgba(120, 175, 220, 0)');
  ctx.scale(1, 0.39);
  ctx.fillStyle = frost;
  ctx.beginPath();
  ctx.arc(0, -2, 24, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (flip < 0) ctx.scale(-1, 1);
  ctx.translate(sway, -rise);

  // Ice-Blue Ceremonial Over-Robes
  if (back) {
    // Full flowing back celestial-ice cloak with silver star-chart embroidery
    const hem = step * 1.7 + breeze * 0.7 - side * 2;
    ctx.beginPath();
    ctx.moveTo(lean - 9.5 * turn, -66);
    ctx.quadraticCurveTo(lean - 13 * turn, -38, hem - 15 * turn, -10);
    ctx.quadraticCurveTo(hem, -6, hem + 15 * turn, -10);
    ctx.quadraticCurveTo(lean + 13 * turn, -38, lean + 9.5 * turn, -66);
    ctx.closePath();
    ctx.fillStyle = linearGrad(ctx, -14, -66, 14, -8, [
      '#99bad6',
      '#5c82a6',
      '#324e6e',
      '#1e324a',
    ]);
    ctx.fill();
    ctx.strokeStyle = '#182433';
    ctx.lineWidth = 0.75;
    ctx.stroke();

    // Frosted pale-ice lower hem & silver trim
    ctx.beginPath();
    ctx.moveTo(hem - 14.5 * turn, -12.5);
    ctx.quadraticCurveTo(hem, -8.8, hem + 14.5 * turn, -12.5);
    ctx.strokeStyle = '#d8eaf7';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Constellation star-chart embroidery on back
    ctx.strokeStyle = 'rgba(218, 236, 250, 0.58)';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(lean - 5 * turn, -52);
    ctx.lineTo(lean, -43);
    ctx.lineTo(lean + 5 * turn, -50);
    ctx.moveTo(lean, -43);
    ctx.lineTo(lean - 2 * turn, -30);
    ctx.lineTo(lean + 4 * turn, -24);
    ctx.stroke();
    for (const [cx, cy] of [[-5, -52], [0, -43], [5, -50], [-2, -30], [4, -24]]) {
      ctx.fillStyle = '#eaf6ff';
      ctx.beginPath();
      ctx.arc(lean + cx * turn, cy, 1.05, 0, TAU);
      ctx.fill();
    }
  } else {
    // Subtle translucent pale ice-blue robe glaze over skirt (preserves folds & shading)
    ctx.save();
    ctx.scale(turn, 1);
    ctx.beginPath();
    ctx.moveTo(-7.8, -42);
    ctx.lineTo(-14.2, -7.5);
    ctx.quadraticCurveTo(0, -4.5, 14.2, -7.5);
    ctx.lineTo(7.8, -42);
    ctx.closePath();
    ctx.fillStyle = linearGrad(ctx, -14, -42, 14, -6, [
      'rgba(164, 202, 232, 0.52)',
      'rgba(92, 134, 174, 0.58)',
      'rgba(44, 72, 104, 0.62)',
    ]);
    ctx.fill();

    // Frosted crystalline hem band
    ctx.beginPath();
    ctx.moveTo(-13.8, -9.2);
    ctx.quadraticCurveTo(0, -6.2, 13.8, -9.2);
    ctx.strokeStyle = '#cde2f2';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();

    // Twin flowing ceremonial ice-blue stole ribbons framing torso & skirt
    for (const s of [-1, 1]) {
      const topX = lean + s * 6.2 * turn;
      const botX = s * 8.4 * turn + breeze * 0.55;
      ctx.beginPath();
      ctx.moveTo(topX - s * 2.2, -62);
      ctx.quadraticCurveTo(topX + s * 1.4, -38, botX + s * 2.5, -10.5);
      ctx.lineTo(botX, -7.2);
      ctx.lineTo(botX - s * 2.6, -11.2);
      ctx.quadraticCurveTo(topX - s * 2.8, -38, topX - s * 2.2, -62);
      ctx.closePath();
      ctx.fillStyle = linearGrad(ctx, topX - 3, -62, botX + 3, -8, [
        '#bdd7ec',
        '#7399bc',
        '#3a587a',
      ]);
      ctx.fill();
      ctx.strokeStyle = '#1b2b3d';
      ctx.lineWidth = 0.6;
      ctx.stroke();

      // Tarnished silver embroidered diamond runes down stole
      ctx.fillStyle = '#e5f2fc';
      for (let i = 0; i < 3; i++) {
        const u = 0.25 + i * 0.25;
        const rx = topX + (botX - topX) * u;
        const ry = -60 + u * 48;
        ctx.beginPath();
        ctx.moveTo(rx, ry - 1.7);
        ctx.lineTo(rx + 1.2, ry);
        ctx.lineTo(rx, ry + 1.7);
        ctx.lineTo(rx - 1.2, ry);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Sculpted Ice-Blue Mantle Collar & Frosted Shoulder Shawl
  ctx.beginPath();
  ctx.moveTo(lean - 11.2 * turn, -58.5);
  ctx.quadraticCurveTo(lean - 10.5 * turn, -67.5, lean - 4.2 * turn, -68.2);
  ctx.quadraticCurveTo(lean, back ? -66.2 : -63.4, lean + 4.2 * turn, -68.2);
  ctx.quadraticCurveTo(lean + 10.5 * turn, -67.5, lean + 11.2 * turn, -58.5);
  ctx.quadraticCurveTo(lean + 6 * turn, -55.8, lean, back ? -55 : -59.2);
  ctx.quadraticCurveTo(lean - 6 * turn, -55.8, lean - 11.2 * turn, -58.5);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, lean - 11, -68, lean + 11, -56, [
    '#cfe4f5',
    '#7fa5c7',
    '#416284',
    '#273d57',
  ]);
  ctx.fill();
  ctx.strokeStyle = '#1a2736';
  ctx.lineWidth = 0.68;
  ctx.stroke();

  // Silver scalloped border along mantle edge
  ctx.beginPath();
  ctx.moveTo(lean - 10.4 * turn, -59.2);
  ctx.quadraticCurveTo(lean, back ? -56 : -60, lean + 10.4 * turn, -59.2);
  ctx.strokeStyle = '#dfeffa';
  ctx.lineWidth = 0.85;
  ctx.stroke();

  // Astronomical Star Halo (flanking sides & upper rear; preserves face & stays below HP bar)
  ctx.save();
  ctx.translate(p.headX, -75.2);
  ctx.rotate(p.headRot * 0.5);

  const haloRx = 16.2;
  const haloRy = 8.4; // Top apex reaches -75.2 - 8.4 = -83.6 (cleanly clear of HP bar at -86..-81)
  const haloGlowAlpha = 0.34 + shimmer * 0.22 + cast * 0.22;

  // Soft outer starlight nimbus (left and right flanks, keeping face crisp)
  drawAdditiveGlow(ctx, -12, -1, 10, 'rgba(186, 228, 255, 0.32)', 'rgba(104, 168, 224, 0.08)', haloGlowAlpha);
  drawAdditiveGlow(ctx, 12, -1, 10, 'rgba(186, 228, 255, 0.32)', 'rgba(104, 168, 224, 0.08)', haloGlowAlpha);

  // Open twin crescent astrolabe arcs flanking the head
  ctx.save();
  ctx.rotate(-0.08);
  const drawArcSpan = (a0, a1, width, style) => {
    ctx.beginPath();
    ctx.ellipse(0, 0, haloRx, haloRy, 0, a0, a1);
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.stroke();
  };

  if (back) {
    drawArcSpan(0, TAU, 1.35, 'rgba(182, 214, 240, 0.72)');
    drawArcSpan(0, TAU, 0.65, 'rgba(238, 248, 255, 0.85)');
  } else {
    // Left flank arc & right flank arc + delicate crown hairline rim (leaves face open)
    drawArcSpan(Math.PI * 0.68, Math.PI * 1.44, 1.35, 'rgba(166, 206, 238, 0.76)');
    drawArcSpan(-Math.PI * 0.44, Math.PI * 0.32, 1.35, 'rgba(166, 206, 238, 0.76)');
    // Delicate inner dashed hairline along upper crown
    ctx.beginPath();
    ctx.ellipse(0, 0, haloRx - 2.6, haloRy - 1.6, 0, Math.PI * 1.12, Math.PI * 1.88);
    ctx.strokeStyle = 'rgba(220, 240, 255, 0.55)';
    ctx.lineWidth = 0.65;
    ctx.stroke();
  }

  // Orbiting starlight nodes around the halo ring
  const nodeCount = 5;
  for (let i = 0; i < nodeCount; i++) {
    const baseA = (i / nodeCount) * TAU + t * 0.52;
    const nx = Math.cos(baseA) * haloRx;
    const ny = Math.sin(baseA) * haloRy;
    // Skip nodes passing directly across the face oval when facing front
    if (!back && ny > -3.5 && ny < 5.5 && Math.abs(nx) < 6.8) continue;

    const tw = 0.55 + 0.45 * Math.sin(t * 3.8 + i * 1.7);
    ctx.fillStyle = '#dff2ff';
    ctx.beginPath();
    ctx.arc(nx, ny, 1.0 + tw * 0.5, 0, TAU);
    ctx.fill();
    drawStarSparkle(ctx, nx, ny, 3.0 + tw * 2.1 + cast * 1.4, '#e6f6ff', 0.48 + tw * 0.35);
  }
  ctx.restore();

  // Delicate forehead star-diadem spark (high on hairline, clear of eyes & HP bar)
  if (!back) {
    const dxCrown = side * 1.9;
    drawStarSparkle(ctx, dxCrown, -7.8, 2.7 + shimmer * 0.9, '#eff9ff', 0.65);
  }
  ctx.restore();

  // Rising frost-star motes drifting softly along the robe
  for (let i = 0; i < 3; i++) {
    const f = (t * 0.42 + i * 0.33) % 1;
    const mx = Math.sin(t * 1.7 + i * 2.4) * 14 * turn;
    const my = -10 - f * 48;
    const alpha = Math.sin(f * Math.PI) * 0.52;
    drawStarSparkle(ctx, mx, my, 1.9 + (i % 2) * 0.7, '#d8f1ff', alpha);
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// DOLLS — Floating companions tracking angle & walk with isometric ground shadow
// ---------------------------------------------------------------------------

function computeDollAnchor(p) {
  const { angle, t, moving, step } = p;
  const behindX = -Math.cos(angle);
  const behindY = -Math.sin(angle);
  // Rear-left flank relative to facing direction (keeps clear of mage's right-hand staff)
  const perpX = behindY;
  const perpY = -behindX;

  let gx = (behindX * 0.55 + perpX * 0.85) * 30;
  let gy = (behindY * 0.55 + perpY * 0.85) * 14;
  if (Math.abs(gx) < 20) gx = (gx < 0 ? -1 : 1) * 20;

  // Subtle trailing lag during walk
  const walkLag = moving ? Math.sin(t * 6.5) * 1.2 + step * 1.4 : Math.sin(t * 1.4) * 1.1;
  gx += behindX * walkLag;
  gy += behindY * walkLag * 0.5;

  const hover = 46 + Math.sin(t * 2.5) * 3.4 + (moving ? Math.abs(step) * 1.6 : 0);
  const faceFlip = Math.cos(angle) < -0.01 ? -1 : 1;
  return { gx, gy, hover, faceFlip };
}

// DOLL 1: OWL — Little flying owl
function drawOwlDoll(ctx, p) {
  const { t, moving, cast } = p;
  const { gx, gy, hover, faceFlip } = computeDollAnchor(p);
  const flap = Math.sin(t * (moving ? 6.8 : 4.8));
  const bodyY = gy - hover - flap * 2.1;

  // Ground shadow
  const shScale = clamp(1 - (hover - 46) * 0.025, 0.82, 1.16);
  drawGroundShadow(ctx, gx, gy, 10.5 * shScale, 4.0 * shScale, 0.36);

  ctx.save();
  ctx.translate(gx, bodyY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (faceFlip < 0) ctx.scale(-1, 1);

  const wingLift = flap * 6.2;

  // Far wing
  ctx.beginPath();
  ctx.moveTo(2, -1);
  ctx.quadraticCurveTo(9, -6 - wingLift * 0.85, 14.5, -2.5 - wingLift);
  ctx.quadraticCurveTo(11, 3 - wingLift * 0.4, 3, 2.5);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, 2, -8, 15, 3, ['#6f5d4e', '#46382f', '#2a211c']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.65;
  ctx.stroke();

  // Fanned barred tail feathers
  ctx.beginPath();
  ctx.moveTo(-4, 5);
  ctx.lineTo(-9.5, 10.5);
  ctx.lineTo(-5.8, 11.4);
  ctx.lineTo(-3.2, 10.6);
  ctx.lineTo(-1, 6.2);
  ctx.closePath();
  ctx.fillStyle = '#5c4b3f';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.6;
  ctx.stroke();

  // Plump teardrop owl body
  ctx.beginPath();
  ctx.ellipse(0, 1.2, 6.4, 7.6, -0.1, 0, TAU);
  ctx.fillStyle = linearGrad(ctx, -6, -6, 6, 8, ['#b5a58d', '#867360', '#4f4036']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.72;
  ctx.stroke();

  // Soft ivory-cream speckled belly
  ctx.beginPath();
  ctx.ellipse(1.4, 2.4, 4.1, 5.2, -0.05, 0, TAU);
  ctx.fillStyle = linearGrad(ctx, -2, -2, 5, 7, ['#e6ddca', '#c5b79f', '#8e7d68']);
  ctx.fill();

  // Hand-painted belly chevron flecks
  ctx.strokeStyle = 'rgba(78, 62, 50, 0.55)';
  ctx.lineWidth = 0.6;
  for (const [fx, fy] of [[0.2, 1.2], [2.4, 2.0], [0.8, 4.1], [2.8, 4.6]]) {
    ctx.beginPath();
    ctx.moveTo(fx - 1, fy);
    ctx.lineTo(fx, fy + 0.9);
    ctx.lineTo(fx + 1, fy);
    ctx.stroke();
  }

  // Round head + ear tufts
  ctx.beginPath();
  ctx.ellipse(0.6, -5.8, 5.4, 4.8, 0, 0, TAU);
  ctx.fillStyle = linearGrad(ctx, -4, -10, 5, -2, ['#aa9780', '#73604f', '#46392f']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // Ear tufts
  for (const [ex, dir] of [[-2.6, -1], [3.6, 1]]) {
    ctx.beginPath();
    ctx.moveTo(ex, -8.8);
    ctx.lineTo(ex + dir * 2.4, -12.2);
    ctx.lineTo(ex + dir * 2.1, -7.8);
    ctx.closePath();
    ctx.fillStyle = '#5a4a3d';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.55;
    ctx.stroke();
  }

  // Heart-shaped pale facial disc
  ctx.beginPath();
  ctx.moveTo(1.6, -3.0);
  ctx.quadraticCurveTo(-2.6, -3.2, -2.2, -6.2);
  ctx.quadraticCurveTo(-0.8, -8.4, 1.6, -6.9);
  ctx.quadraticCurveTo(4.4, -8.4, 5.2, -6.0);
  ctx.quadraticCurveTo(5.2, -3.2, 1.6, -3.0);
  ctx.closePath();
  ctx.fillStyle = '#e5dcc9';
  ctx.fill();
  ctx.strokeStyle = 'rgba(72, 58, 48, 0.55)';
  ctx.lineWidth = 0.55;
  ctx.stroke();

  // Deterministic occasional blink
  const blink = (t * 0.22) % 1 > 0.955;
  for (const ex of [-0.3, 3.4]) {
    if (blink) {
      ctx.beginPath();
      ctx.moveTo(ex - 1.1, -5.9);
      ctx.lineTo(ex + 1.1, -5.9);
      ctx.strokeStyle = '#2c221b';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#241b16';
      ctx.beginPath();
      ctx.arc(ex, -5.9, 1.45, 0, TAU);
      ctx.fill();
      ctx.fillStyle = cast > 0 ? '#ffe082' : '#d8a44a';
      ctx.beginPath();
      ctx.arc(ex, -5.9, 1.05, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#18120e';
      ctx.beginPath();
      ctx.arc(ex + 0.15, -5.9, 0.52, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.arc(ex - 0.35, -6.35, 0.35, 0, TAU);
      ctx.fill();
    }
  }

  // Curved beak
  ctx.beginPath();
  ctx.moveTo(1.0, -5.1);
  ctx.lineTo(2.4, -5.1);
  ctx.lineTo(1.8, -3.4);
  ctx.closePath();
  ctx.fillStyle = '#473c33';
  ctx.fill();

  // Tucked talons
  ctx.strokeStyle = '#5c4d3e';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-1.2, 8.2);
  ctx.lineTo(-1.8, 10.2);
  ctx.moveTo(1.6, 8.2);
  ctx.lineTo(1.4, 10.2);
  ctx.stroke();

  // Near articulated flapping wing
  ctx.beginPath();
  ctx.moveTo(-2.6, -1.5);
  ctx.quadraticCurveTo(-10.5, -6.5 - wingLift * 0.9, -16.2, -1.8 - wingLift);
  ctx.lineTo(-13.8, 1.6 - wingLift * 0.72);
  ctx.lineTo(-11.4, 3.6 - wingLift * 0.48);
  ctx.quadraticCurveTo(-6.2, 5.2 - wingLift * 0.2, -2.0, 3.6);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, -16, -7, -2, 5, ['#9b8872', '#695748', '#3c3028']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // Wing feather bars & top highlight
  ctx.strokeStyle = 'rgba(232, 222, 200, 0.48)';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-3.8, -1.6);
  ctx.quadraticCurveTo(-9.8, -5.2 - wingLift * 0.82, -14.8, -1.8 - wingLift * 0.95);
  ctx.stroke();

  if (cast > 0) {
    drawAdditiveGlow(ctx, 1.5, -5.8, 7, 'rgba(255, 226, 150, 0.35)', 'rgba(220, 168, 76, 0.08)', 0.65);
  }

  ctx.restore();
}

// DOLL 2: EMBER — Tiny floating fire drake
function drawEmberDoll(ctx, p) {
  const { t, moving, cast } = p;
  const { gx, gy, hover, faceFlip } = computeDollAnchor(p);
  const flap = Math.sin(t * (moving ? 7.6 : 5.8));
  const tailWave = Math.sin(t * 4.2);
  const bodyY = gy - hover - Math.sin(t * 2.9) * 2.2;

  const shScale = clamp(1 - (hover - 46) * 0.025, 0.82, 1.16);
  drawGroundShadow(ctx, gx, gy, 11 * shScale, 4.2 * shScale, 0.36);
  drawAdditiveGlow(ctx, gx, gy, 7.5, 'rgba(255, 148, 66, 0.22)', 'rgba(180, 68, 28, 0.04)', 0.7);

  ctx.save();
  ctx.translate(gx, bodyY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (faceFlip < 0) ctx.scale(-1, 1);

  const wingLift = flap * 5.8;

  // Far leathery bat-wing
  ctx.beginPath();
  ctx.moveTo(0.5, -2.5);
  ctx.quadraticCurveTo(6.5, -10.5 - wingLift * 0.9, 13.5, -8.5 - wingLift);
  ctx.quadraticCurveTo(10.5, -3.5 - wingLift * 0.5, 9.2, -0.5 - wingLift * 0.3);
  ctx.quadraticCurveTo(5.8, -1.5, 1.5, 1.0);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, 1, -11, 13, 0, ['#7f412a', '#4d231b', '#2b1615']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.6;
  ctx.stroke();

  // Curled serpentine tail with flame-tuft tip
  const tx = -12.5 + tailWave * 1.6;
  const ty = 7.8 + Math.cos(t * 4.2) * 1.8;
  ctx.beginPath();
  ctx.moveTo(-2.5, 4.2);
  ctx.bezierCurveTo(-7.5, 6.2, -7.2, 12.2, tx, ty);
  ctx.strokeStyle = '#5c2b24';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-2.5, 4.0);
  ctx.bezierCurveTo(-7.2, 5.8, -6.9, 11.4, tx, ty);
  ctx.strokeStyle = '#a4543a';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Flame spade tip on tail
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.quadraticCurveTo(tx - 3.6, ty - 2.2, tx - 4.4, ty - 5.2 + tailWave * 0.9);
  ctx.quadraticCurveTo(tx - 0.5, ty - 3.6, tx + 1.2, ty - 0.8);
  ctx.closePath();
  ctx.fillStyle = '#e88b3a';
  ctx.fill();
  drawAdditiveGlow(ctx, tx - 2.2, ty - 2.8, 5.5, 'rgba(255, 224, 152, 0.55)', 'rgba(255, 118, 42, 0.14)', 0.78);

  // Armored drake torso & curved neck
  ctx.beginPath();
  ctx.moveTo(-4.5, 2.5);
  ctx.quadraticCurveTo(-5.8, -3.5, -1.2, -6.8);
  ctx.quadraticCurveTo(3.2, -9.8, 5.4, -7.2);
  ctx.quadraticCurveTo(6.2, -2.5, 3.6, 3.2);
  ctx.quadraticCurveTo(0.2, 7.6, -4.5, 2.5);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, -5, -9, 5, 7, ['#944736', '#5e2a23', '#2e1819']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.72;
  ctx.stroke();

  // Warm glowing ember belly scales
  ctx.beginPath();
  ctx.moveTo(2.4, -3.4);
  ctx.quadraticCurveTo(4.8, 0.5, 2.6, 4.4);
  ctx.quadraticCurveTo(-0.5, 5.2, -1.6, 2.8);
  ctx.quadraticCurveTo(0.6, 0.2, 2.4, -3.4);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, -1, -3, 4, 5, ['#f2c06e', '#d67c35', '#7e3522']);
  ctx.fill();

  // Tiny tucked claws
  ctx.strokeStyle = '#3b201c';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(1.6, 4.8);
  ctx.lineTo(3.2, 6.8);
  ctx.moveTo(-1.2, 5.2);
  ctx.lineTo(-0.2, 7.2);
  ctx.stroke();

  // Horned drake head & snout
  ctx.beginPath();
  ctx.moveTo(0.6, -7.6);
  ctx.quadraticCurveTo(3.8, -11.4, 7.8, -9.2);
  ctx.lineTo(10.2, -7.2);
  ctx.lineTo(8.6, -5.3);
  ctx.quadraticCurveTo(4.8, -4.8, 1.4, -5.6);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, 1, -11, 10, -5, ['#ab563e', '#6c3128', '#331b1b']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.68;
  ctx.stroke();

  // Swept horns
  ctx.strokeStyle = '#c8b391';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(3.4, -9.6);
  ctx.quadraticCurveTo(1.2, -12.8, -1.4, -12.4);
  ctx.moveTo(5.0, -9.5);
  ctx.quadraticCurveTo(3.8, -12.2, 1.8, -12.2);
  ctx.stroke();

  // Glowing golden-amber eye
  ctx.fillStyle = '#ffe299';
  ctx.beginPath();
  ctx.ellipse(6.0, -7.8, 1.25, 0.85, -0.15, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#38120c';
  ctx.fillRect(5.9, -8.4, 0.45, 1.2);

  // Near leathery wing with wing-bone highlight
  ctx.beginPath();
  ctx.moveTo(-1.8, -2.4);
  ctx.quadraticCurveTo(-8.8, -10.8 - wingLift * 0.95, -16.4, -7.2 - wingLift);
  ctx.quadraticCurveTo(-12.5, -2.5 - wingLift * 0.6, -12.6, 1.2 - wingLift * 0.45);
  ctx.quadraticCurveTo(-8.4, -0.4 - wingLift * 0.25, -7.8, 2.8 - wingLift * 0.18);
  ctx.quadraticCurveTo(-4.8, 1.2, -1.6, 1.8);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, -16, -10, -2, 3, ['#9b5234', '#632e23', '#311919']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // Wing bone struts & top-left rim light
  ctx.strokeStyle = 'rgba(236, 178, 120, 0.56)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-2.2, -2.6);
  ctx.quadraticCurveTo(-8.6, -9.6 - wingLift * 0.9, -15.6, -7.2 - wingLift * 0.98);
  ctx.stroke();

  // Subtle molten belly glow + floating ember sparks
  const emberPulse = 0.55 + 0.45 * Math.sin(t * 4.5);
  drawAdditiveGlow(ctx, 2.2, 0.8, 7.5 + cast * 3, 'rgba(255, 206, 128, 0.36)', 'rgba(235, 108, 42, 0.10)', 0.55 + emberPulse * 0.3);
  for (let i = 0; i < 3; i++) {
    const f = (t * 0.65 + i * 0.33) % 1;
    const sx = -2 + Math.sin(t * 3 + i * 2.3) * 6;
    const sy = 3 - f * 17;
    drawAdditiveGlow(ctx, sx, sy, 2.2 * (1 - f * 0.5), 'rgba(255, 232, 168, 0.75)', 'rgba(255, 118, 42, 0.18)', Math.sin(f * Math.PI) * 0.85);
  }

  ctx.restore();
}

// DOLL 3: KNIGHT — Mini iron guardian construct
function drawKnightDoll(ctx, p) {
  const { t, moving, cast } = p;
  const { gx, gy, hover, faceFlip } = computeDollAnchor(p);
  const floatWave = Math.sin(t * 2.4);
  const plateBob = Math.sin(t * 3.1 + 1.1) * 0.85;
  const bodyY = gy - hover - floatWave * 1.8;

  const shScale = clamp(1 - (hover - 46) * 0.025, 0.82, 1.16);
  drawGroundShadow(ctx, gx, gy, 10.5 * shScale, 4.0 * shScale, 0.38);
  drawAdditiveGlow(ctx, gx, gy, 6.5, 'rgba(138, 206, 202, 0.18)', 'rgba(72, 134, 144, 0.04)', 0.75);

  ctx.save();
  ctx.translate(gx, bodyY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (faceFlip < 0) ctx.scale(-1, 1);

  // Tapered spectral-steel lower aura/tasset tail
  ctx.beginPath();
  ctx.moveTo(-4.8, 4.5);
  ctx.quadraticCurveTo(-3.2, 11.5, 0, 14.5 + floatWave * 1.1);
  ctx.quadraticCurveTo(3.2, 11.5, 4.8, 4.5);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, 0, 4, 0, 15, [
    'rgba(58, 72, 88, 0.88)',
    'rgba(48, 86, 98, 0.45)',
    'rgba(108, 186, 190, 0)',
  ]);
  ctx.fill();

  // Miniature broadsword held ready on right (+x)
  ctx.save();
  ctx.translate(7.4, 0.5 + plateBob);
  ctx.rotate(0.18 - (moving ? 0.12 : 0) - cast * 0.32);
  // Blade
  ctx.beginPath();
  ctx.moveTo(-1.3, 1);
  ctx.lineTo(-1.2, -11.5);
  ctx.lineTo(0, -14.8);
  ctx.lineTo(1.2, -11.5);
  ctx.lineTo(1.3, 1);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, -1.5, -14, 1.5, 1, ['#e6edf2', '#8f9aa8', '#3c4352']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.55;
  ctx.stroke();
  // Brass crossguard & pommel
  ctx.fillStyle = '#c4a162';
  ctx.fillRect(-3.4, 0.4, 6.8, 1.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.45;
  ctx.strokeRect(-3.4, 0.4, 6.8, 1.5);
  ctx.fillStyle = '#573d29';
  ctx.fillRect(-0.8, 1.9, 1.6, 2.8);
  ctx.fillStyle = '#c4a162';
  ctx.beginPath();
  ctx.arc(0, 5.2, 1.15, 0, TAU);
  ctx.fill();
  drawStarSparkle(ctx, 0, -13.5, 2.2 + (0.5 + 0.5 * floatWave) * 0.8, '#e8f7ff', 0.45);
  ctx.restore();

  // Forged iron breastplate
  ctx.beginPath();
  ctx.moveTo(-5.8, -4.5);
  ctx.lineTo(5.8, -4.5);
  ctx.lineTo(4.6, 4.8);
  ctx.lineTo(0, 6.6);
  ctx.lineTo(-4.6, 4.8);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, -6, -4, 6, 6, ['#a3aebc', '#60697a', '#2c323e', '#1a1e26']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.72;
  ctx.stroke();

  // Brass chest chevron & faint arcane core dot
  ctx.strokeStyle = '#c8a567';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-3.8, -1.6);
  ctx.lineTo(0, 1.6);
  ctx.lineTo(3.8, -1.6);
  ctx.stroke();
  ctx.fillStyle = '#a4e6e0';
  ctx.beginPath();
  ctx.arc(0, -1.4, 1.0, 0, TAU);
  ctx.fill();

  // Floating miniature steel pauldrons
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 3.8, -5.2 + plateBob * 0.6);
    ctx.quadraticCurveTo(s * 8.6, -6.2 + plateBob * 0.6, s * 8.4, -1.0 + plateBob * 0.6);
    ctx.quadraticCurveTo(s * 5.8, -0.8 + plateBob * 0.6, s * 4.2, -1.6 + plateBob * 0.6);
    ctx.closePath();
    ctx.fillStyle = linearGrad(ctx, s * 4, -6, s * 8, -1, ['#ccd4de', '#6e7788', '#303642']);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }

  // Iron Knight Helm + tiny crest plume + pale cyan visor glow
  ctx.beginPath();
  ctx.moveTo(-4.6, -5.2);
  ctx.quadraticCurveTo(-5.2, -12.4, 0, -13.0);
  ctx.quadraticCurveTo(5.2, -12.4, 4.6, -5.2);
  ctx.lineTo(0, -3.5);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, -5, -13, 5, -4, ['#d4dce5', '#7e8798', '#3d4452', '#20242d']);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.72;
  ctx.stroke();

  // Tiny muted-slate helm crest
  ctx.beginPath();
  ctx.moveTo(-0.8, -12.8);
  ctx.quadraticCurveTo(-2.8, -16.2, -5.4, -14.4);
  ctx.quadraticCurveTo(-2.4, -13.5, 1.2, -12.6);
  ctx.closePath();
  ctx.fillStyle = '#536275';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.5;
  ctx.stroke();

  // Visor slit with subtle cyan-silver spirit glow
  ctx.fillStyle = '#151920';
  ctx.fillRect(-3.1, -9.2, 6.2, 1.8);
  ctx.fillStyle = '#9ee8e2';
  ctx.fillRect(-2.4, -8.8, 4.8, 0.95);
  drawAdditiveGlow(ctx, 0.3, -8.3, 5.2, 'rgba(176, 245, 240, 0.35)', 'rgba(84, 174, 182, 0.08)', 0.65);

  // Miniature heater shield on left (-x)
  ctx.save();
  ctx.translate(-7.2, 1.4 - plateBob * 0.7);
  ctx.beginPath();
  ctx.moveTo(-4.0, -4.8);
  ctx.quadraticCurveTo(0, -5.6, 4.0, -4.8);
  ctx.lineTo(3.6, 0.6);
  ctx.quadraticCurveTo(2.8, 4.6, 0, 6.6);
  ctx.quadraticCurveTo(-2.8, 4.6, -3.6, 0.6);
  ctx.closePath();
  ctx.fillStyle = linearGrad(ctx, -4, -5, 4, 6, ['#b4bec9', '#5a6372', '#262b35']);
  ctx.fill();
  ctx.strokeStyle = '#c4a162';
  ctx.lineWidth = 0.85;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -3.6);
  ctx.lineTo(0, 4.6);
  ctx.strokeStyle = '#d9bc82';
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// EXPORT 1: drawRelics(ctx, actor, ms, angle, pose)
// ---------------------------------------------------------------------------

export function drawRelics(ctx, actor, ms = 0, angle = Math.PI / 2, pose = {}) {
  if (!ctx || !actor) return;
  const form = actor.form || null;
  const doll = actor.doll || null;
  if (!form && !doll) return;

  const p = computePose(actor, ms, angle, pose);

  // When doll is behind the player (gy < -3), draw doll before form so depth feels natural;
  // otherwise draw form first then doll in foreground.
  const dollBehind = Boolean(doll) && computeDollAnchor(p).gy < -3;

  const renderDoll = () => {
    if (doll === 'owl') drawOwlDoll(ctx, p);
    else if (doll === 'ember') drawEmberDoll(ctx, p);
    else if (doll === 'knight') drawKnightDoll(ctx, p);
  };

  const renderForm = () => {
    if (form === 'raven') drawRavenForm(ctx, p);
    else if (form === 'warden') drawWardenForm(ctx, p);
    else if (form === 'oracle') drawOracleForm(ctx, p);
  };

  ctx.save();
  try {
    if (dollBehind) {
      renderDoll();
      renderForm();
    } else {
      renderForm();
      renderDoll();
    }
  } finally {
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// EXPORT 2: drawBanner(ctx, ms, owned) — Bronze fortress flag by claimed castle
// ---------------------------------------------------------------------------

export function drawBanner(ctx, ms = 0, owned = false) {
  if (!ctx) return;
  const isOwned = Boolean(owned);
  const safeMs = Number.isFinite(ms) ? ms : 0;
  const t = safeMs * 0.001;

  ctx.save();
  try {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const waveSpeed = isOwned ? 3.4 : 2.0;
    const waveAmp = isOwned ? 4.4 : 2.3;
    const flutter = Math.sin(t * waveSpeed);

    // 1. Isometric ground shadow (plinth + pole + softly swaying flag cast shadow)
    drawGroundShadow(ctx, 2, 1.5, 16, 6.2, 0.44);
    ctx.save();
    ctx.fillStyle = 'rgba(8, 7, 10, 0.24)';
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(36, 11);
    ctx.lineTo(44, 2 + flutter * 1.4);
    ctx.lineTo(26, -3 + flutter * 0.9);
    ctx.lineTo(2, -3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Carved octagonal stone & bronze pedestal base at (0, 0)
    // Lower stone plinth
    ctx.beginPath();
    ctx.moveTo(-11.5, -1);
    ctx.lineTo(-7.5, -6.5);
    ctx.lineTo(7.5, -6.5);
    ctx.lineTo(11.5, -1);
    ctx.lineTo(7.2, 3.2);
    ctx.lineTo(-7.2, 3.2);
    ctx.closePath();
    ctx.fillStyle = linearGrad(ctx, -11, -6, 11, 3, ['#6d747b', '#474d54', '#282c32']);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Top stone bevel highlight
    ctx.beginPath();
    ctx.moveTo(-10.5, -1.2);
    ctx.lineTo(-7.1, -6.0);
    ctx.lineTo(6.8, -6.0);
    ctx.strokeStyle = 'rgba(204, 212, 220, 0.48)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Bronze socket collar gripping the pole
    ctx.beginPath();
    ctx.moveTo(-5.8, -5.5);
    ctx.lineTo(-4.4, -12.2);
    ctx.lineTo(4.4, -12.2);
    ctx.lineTo(5.8, -5.5);
    ctx.quadraticCurveTo(0, -3.5, -5.8, -5.5);
    ctx.closePath();
    ctx.fillStyle = linearGrad(
      ctx,
      -5.5,
      -12,
      5.5,
      -5,
      isOwned
        ? ['#e0c084', '#9c7344', '#533920', '#2b1d12']
        : ['#948269', '#615342', '#3a3128', '#211c18']
    );
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.75;
    ctx.stroke();

    // 3. Tall tapered bronze fortress pole (y = -11 .. -98)
    ctx.beginPath();
    ctx.moveTo(-2.4, -11);
    ctx.lineTo(-1.8, -98);
    ctx.lineTo(1.8, -98);
    ctx.lineTo(2.4, -11);
    ctx.closePath();
    ctx.fillStyle = linearGrad(
      ctx,
      -2.4,
      0,
      2.4,
      0,
      isOwned
        ? ['#543a21', '#d7b67c', '#9c7243', '#362415']
        : ['#362d26', '#8d7d69', '#5a4e41', '#211c18']
    );
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.72;
    ctx.stroke();

    // Decorative bronze knuckle rings along pole
    for (const ry of [-28, -54, -84, -95]) {
      ctx.fillStyle = isOwned ? '#caa464' : '#7d6f5d';
      ctx.fillRect(-3.0, ry, 6.0, 2.6);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.55;
      ctx.strokeRect(-3.0, ry, 6.0, 2.6);
    }

    // 4. Horizontal bronze banner crossbar arm (x = 1 .. 42, y = -91)
    ctx.beginPath();
    ctx.moveTo(1.5, -92.4);
    ctx.lineTo(42.5, -91.4);
    ctx.lineTo(42.5, -89.4);
    ctx.lineTo(1.5, -89.6);
    ctx.closePath();
    ctx.fillStyle = linearGrad(
      ctx,
      0,
      -93,
      0,
      -89,
      isOwned ? ['#e8ca91', '#946b3d', '#3e2917'] : ['#9a8a74', '#5c5042', '#29231e']
    );
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.65;
    ctx.stroke();

    // Crossbar bronze acorn cap
    ctx.beginPath();
    ctx.ellipse(44.2, -90.4, 2.8, 1.9, 0, 0, TAU);
    ctx.fillStyle = isOwned ? '#d7b476' : '#7f7160';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.55;
    ctx.stroke();

    // 5. Waving Fortress Flag Cloth (multi-strip 3D fold lighting + swallowtail fly)
    const flagStart = 3.5;
    const flagLen = 40.5;
    const topBase = -88.2;
    const flagHeight = 36.5;
    const steps = 15;
    const notchStart = 0.8; // Exact boundary at strip 12/15 so fill & outline align cleanly

    const waveAt = (u, v = 0) => {
      const env = Math.pow(u, 1.25);
      const phase1 = u * 4.5 - t * waveSpeed + v * 0.55;
      const phase2 = u * 8.4 - t * (waveSpeed * 1.48) + 0.9;
      const dy = (Math.sin(phase1) * waveAmp + Math.sin(phase2) * (waveAmp * 0.24)) * env;
      const dx = -Math.pow(env, 1.4) * (1.8 + 1.2 * Math.sin(phase1 * 0.7));
      // Analytical wave slope for 3D cloth fold shading
      const slope = Math.cos(phase1) * env;
      return {
        x: flagStart + u * flagLen + dx,
        y: topBase + v * flagHeight + dy + u * (isOwned ? 2.6 : 4.8),
        slope,
      };
    };

    // Draw cloth in overlapping vertical strips for smooth 3D wave shading
    for (let i = 0; i < steps; i++) {
      const u0 = i / steps;
      const u1 = (i + 1) / steps;
      const um = (u0 + u1) * 0.5;

      // Swallowtail notch at the fly edge (last 3 strips, starting cleanly at notchStart)
      const notchFactor0 = u0 > notchStart ? (u0 - notchStart) / (1 - notchStart) : 0;
      const notchFactor1 = u1 > notchStart ? (u1 - notchStart) / (1 - notchStart) : 0;

      const t0 = waveAt(u0, 0);
      const t1 = waveAt(u1, 0);
      const b0 = waveAt(u0, 1);
      const b1 = waveAt(u1, 1);
      const shade = clamp(waveAt(um, 0.5).slope, -1, 1);

      // Low-saturation royal crimson (owned) vs weathered ash-slate (neutral)
      let r, g, b;
      if (isOwned) {
        r = Math.round(118 + shade * 30 - um * 12);
        g = Math.round(37 + shade * 14 - um * 4);
        b = Math.round(41 + shade * 13 - um * 4);
      } else {
        r = Math.round(62 + shade * 16 - um * 6);
        g = Math.round(68 + shade * 17 - um * 6);
        b = Math.round(77 + shade * 18 - um * 6);
      }
      const stripCol = `rgb(${r},${g},${b})`;

      if (notchFactor1 > 0) {
        // Upper and lower swallowtail tongues with clean V-notch
        const midTop0 = waveAt(u0, 0.5 - notchFactor0 * 0.26);
        const midTop1 = waveAt(u1, 0.5 - notchFactor1 * 0.26);
        const midBot0 = waveAt(u0, 0.5 + notchFactor0 * 0.26);
        const midBot1 = waveAt(u1, 0.5 + notchFactor1 * 0.26);

        ctx.fillStyle = stripCol;
        ctx.beginPath();
        ctx.moveTo(t0.x, t0.y);
        ctx.lineTo(t1.x + 0.35, t1.y);
        ctx.lineTo(midTop1.x + 0.35, midTop1.y);
        ctx.lineTo(midTop0.x, midTop0.y);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(midBot0.x, midBot0.y);
        ctx.lineTo(midBot1.x + 0.35, midBot1.y);
        ctx.lineTo(b1.x + 0.35, b1.y);
        ctx.lineTo(b0.x, b0.y);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = stripCol;
        ctx.beginPath();
        ctx.moveTo(t0.x, t0.y);
        ctx.lineTo(t1.x + 0.4, t1.y);
        ctx.lineTo(b1.x + 0.4, b1.y);
        ctx.lineTo(b0.x, b0.y);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Woven double gold/tarnished border tracing the top, bottom, and hoist edges
    const borderCol = isOwned ? '#cca45e' : '#7b756a';
    const drawFlagCurve = (v, stroke, width) => {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const pt = waveAt(i / steps, v);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    };

    drawFlagCurve(0.08, borderCol, isOwned ? 1.15 : 0.75);
    drawFlagCurve(0.92, borderCol, isOwned ? 1.15 : 0.75);

    // Crisp outer cloth ink silhouette
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const pt = waveAt(i / steps, 0);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    const flyTop = waveAt(1, 0.24);
    const flyV = waveAt(notchStart, 0.5);
    const flyBot = waveAt(1, 0.76);
    ctx.lineTo(flyTop.x, flyTop.y);
    ctx.lineTo(flyV.x, flyV.y);
    ctx.lineTo(flyBot.x, flyBot.y);
    for (let i = steps; i >= 0; i--) {
      const pt = waveAt(i / steps, 1);
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Hanging bronze rings attaching cloth to crossbar
    for (let i = 0; i < 4; i++) {
      const u = 0.08 + i * 0.28;
      const pt = waveAt(u, 0);
      ctx.strokeStyle = isOwned ? '#d8b674' : '#857766';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(pt.x, -90.4);
      ctx.lineTo(pt.x, pt.y + 1.2);
      ctx.stroke();
    }

    // Embossed Fortress Tower & Crown Emblem warped with cloth wave
    const em = waveAt(0.42, 0.5);
    ctx.save();
    ctx.translate(em.x, em.y);
    ctx.rotate(em.slope * 0.14);
    ctx.globalAlpha = isOwned ? 0.94 : 0.42;

    // Emblem outer shield-lozenge
    ctx.beginPath();
    ctx.moveTo(0, -10.2);
    ctx.lineTo(7.4, -5.2);
    ctx.lineTo(6.2, 4.4);
    ctx.lineTo(0, 9.6);
    ctx.lineTo(-6.2, 4.4);
    ctx.lineTo(-7.4, -5.2);
    ctx.closePath();
    ctx.fillStyle = isOwned ? 'rgba(46, 17, 20, 0.72)' : 'rgba(32, 36, 42, 0.55)';
    ctx.fill();
    ctx.strokeStyle = isOwned ? '#e0bc76' : '#8c8982';
    ctx.lineWidth = 0.95;
    ctx.stroke();

    // Stylized fortress keep battlements inside emblem
    ctx.fillStyle = isOwned ? '#e5c480' : '#96938c';
    ctx.beginPath();
    ctx.moveTo(-4.2, 4.6);
    ctx.lineTo(-4.2, -2.6);
    ctx.lineTo(-2.5, -2.6);
    ctx.lineTo(-2.5, -0.8);
    ctx.lineTo(-1.0, -0.8);
    ctx.lineTo(-1.0, -3.4);
    ctx.lineTo(1.0, -3.4);
    ctx.lineTo(1.0, -0.8);
    ctx.lineTo(2.5, -0.8);
    ctx.lineTo(2.5, -2.6);
    ctx.lineTo(4.2, -2.6);
    ctx.lineTo(4.2, 4.6);
    ctx.closePath();
    ctx.fill();

    // Gate arch cutout
    ctx.fillStyle = isOwned ? '#4a181c' : '#2c3138';
    ctx.beginPath();
    ctx.arc(0, 4.4, 1.5, Math.PI, 0);
    ctx.fill();

    // Crown star above keep (claimed banner only)
    if (isOwned) {
      ctx.fillStyle = '#fff0be';
      ctx.beginPath();
      ctx.moveTo(0, -7.8);
      ctx.lineTo(1.3, -5.6);
      ctx.lineTo(0, -4.4);
      ctx.lineTo(-1.3, -5.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Fluttering gilded tassels on swallowtail tips (claimed castle)
    if (isOwned) {
      const tipA = waveAt(1, 0.04);
      const tipB = waveAt(1, 0.96);
      ctx.strokeStyle = '#d9b56e';
      ctx.lineWidth = 1.1;
      for (const tip of [tipA, tipB]) {
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.lineTo(tip.x + 3.2, tip.y + 3.4 + flutter * 1.1);
        ctx.stroke();
      }
    }

    // 6. Ornate Bronze Fortress Spear-Finial at pole apex (y = -96 .. -112)
    ctx.beginPath();
    ctx.moveTo(-5.2, -97.5);
    ctx.quadraticCurveTo(0, -94.2, 5.2, -97.5);
    ctx.quadraticCurveTo(2.4, -100.2, 0, -112.0);
    ctx.quadraticCurveTo(-2.4, -100.2, -5.2, -97.5);
    ctx.closePath();
    ctx.fillStyle = linearGrad(
      ctx,
      -4,
      -112,
      4,
      -96,
      isOwned
        ? ['#f3dca6', '#c29858', '#6b4a27', '#332213']
        : ['#a89a84', '#6d6152', '#3c342c', '#201c18']
    );
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.75;
    ctx.stroke();

    // Finial ridge highlight
    ctx.beginPath();
    ctx.moveTo(-0.5, -110.2);
    ctx.lineTo(-0.5, -97.8);
    ctx.strokeStyle = isOwned ? 'rgba(255, 244, 206, 0.78)' : 'rgba(216, 208, 194, 0.42)';
    ctx.lineWidth = 0.75;
    ctx.stroke();

    // Subtle additive radiance & floating golden motes when castle is claimed
    if (isOwned) {
      const glowPulse = 0.55 + 0.45 * Math.sin(t * 2.6);
      drawAdditiveGlow(ctx, 0, -105.5, 9.5, 'rgba(255, 232, 174, 0.42)', 'rgba(216, 152, 68, 0.10)', 0.6 + glowPulse * 0.25);
      drawStarSparkle(ctx, 0, -108.5, 3.2 + glowPulse * 1.2, '#fff5cf', 0.55 + glowPulse * 0.25);
      drawAdditiveGlow(ctx, em.x, em.y, 12, 'rgba(255, 214, 134, 0.20)', 'rgba(184, 72, 48, 0.05)', 0.55);

      for (let i = 0; i < 3; i++) {
        const f = (t * 0.36 + i * 0.34) % 1;
        const mx = 10 + i * 11 + Math.sin(t * 1.9 + i * 2.1) * 4;
        const my = -54 - f * 44;
        drawStarSparkle(ctx, mx, my, 1.8 + (i % 2) * 0.7, '#ffe7a8', Math.sin(f * Math.PI) * 0.55);
      }
    }
  } finally {
    ctx.restore();
  }
}

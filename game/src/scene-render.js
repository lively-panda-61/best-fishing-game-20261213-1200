// Painting the harbour: sky and water moods for each phase of the day,
// the pier and its lanterns, spot dressing (reeds, pilings, reef), the
// fisher, the line, and every fish the player can see. All canvas, no
// image assets.

import { drawFish } from './fish-art.js';

export const WATER_LINE = 0.46; // fraction of canvas height where water starts
export const PIER_X = 150; // pier edge, logical pixels from the left

const PHASE_MOODS = {
  dawn: {
    skyTop: '#7d9cc4', skyMid: '#e8b48a', skyLow: '#f7d9a8',
    waterTop: '#4e7d96', waterDeep: '#1d4258', sun: '#ffdf9e', sunY: 0.34,
    hill: '#5d7488', glow: 0.35,
  },
  day: {
    skyTop: '#5ea8d8', skyMid: '#9fd0ec', skyLow: '#dff2f7',
    waterTop: '#3d8fae', waterDeep: '#17506e', sun: '#fff3c4', sunY: 0.14,
    hill: '#6d93a8', glow: 0,
  },
  dusk: {
    skyTop: '#4a4a7d', skyMid: '#c96a5e', skyLow: '#f2a65e',
    waterTop: '#3a5f7d', waterDeep: '#142c44', sun: '#ffb36b', sunY: 0.4,
    hill: '#3d405e', glow: 0.85,
  },
  night: {
    skyTop: '#101a33', skyMid: '#1d2c4d', skyLow: '#2c4266',
    waterTop: '#1d3d5c', waterDeep: '#0a1e33', sun: '#e8eef7', sunY: 0.16,
    hill: '#16233d', glow: 1,
  },
};

function skyAndSea(ctx, w, h, mood, phase, t) {
  const waterY = h * WATER_LINE;
  const sky = ctx.createLinearGradient(0, 0, 0, waterY);
  sky.addColorStop(0, mood.skyTop);
  sky.addColorStop(0.62, mood.skyMid);
  sky.addColorStop(1, mood.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, waterY + 1);

  // Sun or moon, with a soft halo.
  const sunX = w * 0.78;
  const sunY = h * mood.sunY;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 110);
  halo.addColorStop(0, mood.sun + 'cc');
  halo.addColorStop(1, mood.sun + '00');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 110, sunY - 110, 220, 220);
  ctx.fillStyle = mood.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, phase === 'night' ? 20 : 26, 0, Math.PI * 2);
  ctx.fill();
  if (phase === 'night') {
    ctx.fillStyle = mood.skyTop;
    ctx.beginPath();
    ctx.arc(sunX + 9, sunY - 5, 17, 0, Math.PI * 2);
    ctx.fill();
    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173.3) % w;
      const sy = (i * 97.7) % (waterY * 0.8);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + i));
      ctx.globalAlpha = tw * 0.85;
      ctx.fillRect(sx, sy, 1.8, 1.8);
    }
    ctx.globalAlpha = 1;
  }

  // Distant headland, two ridges.
  ctx.fillStyle = mood.hill;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  for (let x = 0; x <= w; x += 40) {
    ctx.lineTo(x, waterY - 26 - 34 * Math.abs(Math.sin(x * 0.004 + 1.2)));
  }
  ctx.lineTo(w, waterY);
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  for (let x = 0; x <= w; x += 40) {
    ctx.lineTo(x, waterY - 8 - 18 * Math.abs(Math.sin(x * 0.006 + 4)));
  }
  ctx.lineTo(w, waterY);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Water body.
  const sea = ctx.createLinearGradient(0, waterY, 0, h);
  sea.addColorStop(0, mood.waterTop);
  sea.addColorStop(1, mood.waterDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, waterY, w, h - waterY);

  // Sun glitter path on the surface.
  ctx.save();
  ctx.fillStyle = mood.sun;
  for (let i = 0; i < 90; i++) {
    const row = (i * 37.7) % 1;
    const gy = waterY + 5 + row * (h - waterY - 14);
    const spread = 26 + row * 150;
    const gx = sunX + Math.sin(i * 12.9898) * spread + Math.sin(t * 1.4 + i) * 5;
    const len = 7 + ((i * 53.3) % 1) * 20;
    ctx.globalAlpha = (phase === 'night' ? 0.16 : 0.26) * (1 - row * 0.75);
    ctx.fillRect(gx - len / 2, gy, len, 1.8);
  }
  ctx.restore();

  // Surface line with a gentle wave.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 8) {
    const y = waterY + Math.sin(x * 0.03 + t * 2) * 1.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  return waterY;
}

function spotDressing(ctx, w, h, waterY, spotId, mood, t) {
  if (spotId === 'reed-shallows') {
    // Reed beds left and right, swaying; sandy bottom visible.
    ctx.fillStyle = 'rgba(214,192,140,0.35)';
    ctx.beginPath();
    ctx.ellipse(w * 0.55, h + 30, w * 0.62, 90, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    for (const baseX of [w * 0.2, w * 0.86, w * 0.95]) {
      for (let i = 0; i < 9; i++) {
        const x = baseX + (i - 4) * 7;
        const sway = Math.sin(t * 1.3 + i * 1.7 + baseX) * 5;
        ctx.strokeStyle = i % 2 ? '#4c7a4a' : '#5d8f57';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, waterY + 26);
        ctx.quadraticCurveTo(x + sway * 0.4, waterY - 30, x + sway, waterY - 62 - (i % 3) * 14);
        ctx.stroke();
        ctx.fillStyle = '#7a5a38';
        ctx.fillRect(x + sway - 2, waterY - 78 - (i % 3) * 14, 4, 16);
      }
    }
  } else if (spotId === 'moon-reef') {
    // Reef rocks and kelp in the deep.
    ctx.fillStyle = 'rgba(16,34,48,0.85)';
    for (const [fx, s] of [[0.3, 90], [0.55, 130], [0.82, 100]]) {
      ctx.beginPath();
      ctx.ellipse(w * fx, h + 18, s, s * 0.55, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 14; i++) {
      const x = w * (0.24 + i * 0.052);
      const sway = Math.sin(t * 0.9 + i * 2.1) * 12;
      ctx.strokeStyle = 'rgba(46,120,96,0.8)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.quadraticCurveTo(x - sway, h - 70, x + sway, h - 130 - (i % 4) * 22);
      ctx.stroke();
    }
  } else {
    // Lantern pier: extra pilings marching into the water.
    ctx.fillStyle = 'rgba(40,30,24,0.55)';
    for (let i = 0; i < 5; i++) {
      const x = w * (0.34 + i * 0.15);
      ctx.fillRect(x, waterY + 4, 9, h - waterY - 30 - i * 8);
    }
  }
  void mood;
}

function pierAndLanterns(ctx, h, waterY, mood, t) {
  const deckY = waterY - 34;
  // Pilings.
  ctx.fillStyle = '#3d2c20';
  for (const x of [18, 74, 128]) ctx.fillRect(x, deckY, 12, h - deckY);
  // Deck planks.
  ctx.fillStyle = '#6e4f33';
  ctx.fillRect(0, deckY, PIER_X + 26, 12);
  ctx.fillStyle = '#7d5b3b';
  for (let x = 0; x < PIER_X + 26; x += 22) ctx.fillRect(x, deckY, 19, 4);
  ctx.fillStyle = '#54391f';
  ctx.fillRect(0, deckY + 12, PIER_X + 26, 5);

  // Two lantern posts; their glow grows as the light fails.
  for (const x of [34, PIER_X - 6]) {
    ctx.fillStyle = '#2e2118';
    ctx.fillRect(x, deckY - 74, 5, 74);
    ctx.fillRect(x - 3, deckY - 84, 11, 4);
    const lampY = deckY - 72;
    if (mood.glow > 0.02) {
      const halo = ctx.createRadialGradient(x + 2, lampY, 2, x + 2, lampY, 64);
      halo.addColorStop(0, `rgba(255,190,90,${0.75 * mood.glow})`);
      halo.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(x - 62, lampY - 64, 128, 128);
      // Lantern light spilling on the water.
      ctx.fillStyle = `rgba(255,190,90,${0.13 * mood.glow})`;
      ctx.beginPath();
      ctx.ellipse(x + 26, waterY + 16, 54, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const flicker = 0.9 + 0.1 * Math.sin(t * 9 + x);
    ctx.fillStyle = `rgba(255,${Math.round(205 * flicker)},120,1)`;
    ctx.fillRect(x - 1, lampY - 6, 7, 11);
    ctx.strokeStyle = '#2e2118';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 1, lampY - 6, 7, 11);
  }
  return deckY;
}

// The fisher: a small cloaked figure with a hat, rod bending under load.
// rodAngle in radians from horizontal; bend 0..1 from line tension.
function fisher(ctx, deckY, rodAngle, bend, t) {
  const x = PIER_X - 26;
  const feetY = deckY;
  const bob = Math.sin(t * 1.8) * 1.2;
  // Cloak.
  ctx.fillStyle = '#31465e';
  ctx.beginPath();
  ctx.moveTo(x - 13, feetY);
  ctx.quadraticCurveTo(x - 15, feetY - 44 + bob, x - 2, feetY - 58 + bob);
  ctx.quadraticCurveTo(x + 12, feetY - 56 + bob, x + 13, feetY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#26374a';
  ctx.beginPath();
  ctx.moveTo(x - 13, feetY);
  ctx.quadraticCurveTo(x, feetY - 26, x + 13, feetY);
  ctx.closePath();
  ctx.fill();
  // Scarf.
  ctx.fillStyle = '#c96a5e';
  ctx.fillRect(x - 6, feetY - 56 + bob, 13, 6);
  // Head and hat.
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(x + 1, feetY - 64 + bob, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6a3c';
  ctx.beginPath();
  ctx.ellipse(x + 1, feetY - 69 + bob, 15, 4, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 6, feetY - 79 + bob, 14, 10);

  // Rod: quadratic curve from hands to tip, sagging with bend.
  const handX = x + 12;
  const handY = feetY - 42 + bob;
  const rodLen = 118;
  const tipX = handX + Math.cos(rodAngle) * rodLen;
  const tipY = handY - Math.sin(rodAngle) * rodLen + bend * 34;
  const midX = handX + Math.cos(rodAngle) * rodLen * 0.55;
  const midY = handY - Math.sin(rodAngle) * rodLen * 0.55 + bend * 10;
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(handX - 14, handY + 7);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a24e';
  ctx.beginPath();
  ctx.arc(handX + 3, handY + 6, 5, 0, Math.PI * 2);
  ctx.fill();
  return { tipX, tipY, handX, handY };
}

function drawLine(ctx, tip, target, tension, t) {
  const sag = Math.max(2, 46 * (1 - tension));
  const midX = (tip.tipX + target.x) / 2;
  const midY = Math.max(tip.tipY, target.y) + sag * 0.4;
  const danger = tension > 0.78;
  const shake = danger ? Math.sin(t * 70) * 1.6 : 0;
  ctx.strokeStyle = danger ? 'rgba(255,120,90,0.95)' : 'rgba(240,246,250,0.85)';
  ctx.lineWidth = danger ? 2 : 1.4;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo(midX + shake, midY, target.x, target.y);
  ctx.stroke();
}

function bobber(ctx, x, y, t, plunged) {
  ctx.save();
  ctx.translate(x, y + (plunged ? 5 : Math.sin(t * 2.6) * 1.8));
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.arc(0, 2, 6, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#d84a3a';
  ctx.beginPath();
  ctx.arc(0, 2, 6, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-1, -11, 2, 8);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(0, -12, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// view: { phase, spotId, ambient: [{species,x,y,size,dir,alpha}],
//   rodAngle, bend, lineTarget: {x,y}|null, tension, bobberAt: {x,y,plunged}|null,
//   hooked: {species,x,y,size,dir,tilt}|null, ripples: [{x,y,r,alpha}],
//   particles: [{x,y,vx,vy,life}], aimGuide: {points:[{x,y}]}|null,
//   biteMark: {x,y,scale}|null }
export function drawHarbour(ctx, w, h, view, t) {
  const mood = PHASE_MOODS[view.phase] ?? PHASE_MOODS.day;
  const waterY = skyAndSea(ctx, w, h, mood, view.phase, t);
  spotDressing(ctx, w, h, waterY, view.spotId, mood, t);

  // Fish swimming under the surface, visible through the water.
  for (const f of view.ambient) {
    drawFish(ctx, f.species, f.x, f.y, f.size, f.dir, t + f.phase, {
      alpha: f.alpha,
      glow: f.species.pattern === 'glow' && view.phase === 'night',
    });
  }

  // A soft depth veil so underwater fish read as submerged, not pasted on.
  const veil = ctx.createLinearGradient(0, waterY, 0, h);
  veil.addColorStop(0, 'rgba(20,60,90,0.05)');
  veil.addColorStop(1, 'rgba(8,30,52,0.34)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, waterY, w, h - waterY);

  const deckY = pierAndLanterns(ctx, h, waterY, mood, t);
  const tip = fisher(ctx, deckY, view.rodAngle, view.bend, t);

  if (view.aimGuide) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    view.aimGuide.points.forEach((p, i) => {
      ctx.globalAlpha = 0.85 - i * 0.07;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  for (const r of view.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${r.alpha})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (view.lineTarget) drawLine(ctx, tip, view.lineTarget, view.tension, t);
  if (view.bobberAt) bobber(ctx, view.bobberAt.x, view.bobberAt.y, t, view.bobberAt.plunged);

  if (view.hooked) {
    const f = view.hooked;
    drawFish(ctx, f.species, f.x, f.y, f.size, f.dir, t * 2.2, {
      tilt: f.tilt ?? 0,
      glow: f.species.pattern === 'glow',
    });
  }

  // Splash particles.
  ctx.fillStyle = 'rgba(235,248,255,0.9)';
  for (const p of view.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (view.biteMark) {
    const { x, y, scale } = view.biteMark;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#7a2415';
    ctx.strokeText('!', 0, 0);
    ctx.fillStyle = '#ffd23c';
    ctx.fillText('!', 0, 0);
    ctx.restore();
  }

  return { waterY, deckY, tip };
}

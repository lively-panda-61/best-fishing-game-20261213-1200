// Procedural fish portraits: each species is drawn from its silhouette
// shape, colours and pattern in species-data.js, with a swimming tail-beat
// driven by `t`. No images anywhere — the whole harbour is painted code.

// Body outline for each silhouette, drawn facing right, centred on origin,
// roughly `size` long and `size * heightRatio` tall.
const SILHOUETTES = {
  round: { heightRatio: 0.52, nose: 0.5, tailBase: -0.34 },
  long: { heightRatio: 0.34, nose: 0.52, tailBase: -0.38 },
  flat: { heightRatio: 0.56, nose: 0.44, tailBase: -0.32 },
  eel: { heightRatio: 0.2, nose: 0.55, tailBase: -0.44 },
};

function bodyPath(ctx, shape, size, wag) {
  const s = SILHOUETTES[shape] ?? SILHOUETTES.long;
  const h = size * s.heightRatio;
  const noseX = size * s.nose;
  const tailX = size * s.tailBase;
  ctx.beginPath();
  ctx.moveTo(noseX, 0);
  ctx.bezierCurveTo(noseX * 0.55, -h * 0.62, tailX * 0.4, -h * 0.58, tailX, -h * 0.16 + wag);
  ctx.lineTo(tailX, h * 0.16 + wag);
  ctx.bezierCurveTo(tailX * 0.4, h * 0.58, noseX * 0.55, h * 0.62, noseX, 0);
  ctx.closePath();
  return { h, noseX, tailX };
}

function tailFin(ctx, species, size, wag) {
  const s = SILHOUETTES[species.shape] ?? SILHOUETTES.long;
  const tailX = size * s.tailBase;
  const spread = size * (species.shape === 'flat' ? 0.3 : 0.24);
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(tailX + 2, wag * 0.6);
  ctx.lineTo(tailX - size * 0.22, -spread + wag);
  ctx.quadraticCurveTo(tailX - size * 0.12, wag, tailX - size * 0.22, spread + wag);
  ctx.closePath();
  ctx.fill();
}

function dorsalAndPectoral(ctx, species, size, wag) {
  const s = SILHOUETTES[species.shape] ?? SILHOUETTES.long;
  const h = size * s.heightRatio;
  ctx.fillStyle = species.fin;
  // Dorsal fin along the back.
  ctx.beginPath();
  ctx.moveTo(size * 0.16, -h * 0.42);
  ctx.quadraticCurveTo(-size * 0.02, -h * 0.85, -size * 0.2, -h * 0.4 + wag * 0.4);
  ctx.quadraticCurveTo(-size * 0.02, -h * 0.3, size * 0.16, -h * 0.42);
  ctx.fill();
  // Pectoral fin, fluttering.
  const flutter = Math.sin(wag * 2.2) * size * 0.03;
  ctx.beginPath();
  ctx.moveTo(size * 0.14, h * 0.12);
  ctx.quadraticCurveTo(size * 0.02, h * 0.42 + flutter, -size * 0.1, h * 0.3);
  ctx.quadraticCurveTo(size * 0.02, h * 0.1, size * 0.14, h * 0.12);
  ctx.fill();
}

function patternMarks(ctx, species, size, h, wag) {
  ctx.save();
  bodyPath(ctx, species.shape, size, wag);
  ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = species.accent;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 4; i++) {
      const x = size * (0.22 - i * 0.17);
      ctx.beginPath();
      ctx.ellipse(x, 0, size * 0.045, h * 0.55, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = species.accent;
    ctx.globalAlpha = 0.8;
    const spots = [[0.24, -0.14], [0.05, 0.1], [-0.12, -0.1], [-0.26, 0.06], [0.14, 0.16]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(size * fx, h * fy, size * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'band') {
    ctx.fillStyle = species.accent;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(size * 0.02, 0, size * 0.09, h * 0.6, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(-size * 0.24, 0, size * 0.05, h * 0.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (species.pattern === 'glow') {
    ctx.fillStyle = species.accent;
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < 6; i++) {
      const x = size * (0.34 - i * 0.13);
      const y = Math.sin(i * 1.4) * h * 0.16 + wag * (i / 6);
      ctx.beginPath();
      ctx.arc(x, y, size * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// Draw one fish. `dir` is 1 facing right, -1 facing left. `alpha` lets
// deep fish fade into the water; `glow` adds a halo for luminous species.
export function drawFish(ctx, species, x, y, size, dir, t, options = {}) {
  const { alpha = 1, glow = false, tilt = 0 } = options;
  const wag = Math.sin(t * 7 + x * 0.02) * size * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * dir);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;

  if (glow) {
    const halo = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 0.85);
    halo.addColorStop(0, species.accent + '55');
    halo.addColorStop(1, species.accent + '00');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  tailFin(ctx, species, size, wag);

  const { h } = bodyPath(ctx, species.shape, size, wag);
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.72, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.fill();

  patternMarks(ctx, species, size, h, wag);
  dorsalAndPectoral(ctx, species, size, wag);

  // Gill curve and eye.
  ctx.strokeStyle = species.accent;
  ctx.globalAlpha = alpha * 0.6;
  ctx.lineWidth = Math.max(1, size * 0.016);
  ctx.beginPath();
  ctx.arc(size * 0.26, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#17202a';
  ctx.beginPath();
  ctx.arc(size * 0.36, -h * 0.12, Math.max(1.6, size * 0.032), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(size * 0.37, -h * 0.15, Math.max(0.7, size * 0.012), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

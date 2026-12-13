// Lantern Tide — the game loop. Cast, wait, read the bite, hook, then
// fight the tension home; every landed fish is weighed, priced and
// written into the day ledger. Keyboard and mouse both play the whole
// game: aim, hold to charge, release to cast, tap to hook, hold to reel.

import { SPECIES, speciesById, rollWeightKg } from './species-data.js';
import { catchValue, applyPurchase, equippedPower } from './economy.js';
import { createFight, stepFight, tensionZone } from './tension-model.js';
import {
  SPOTS, phaseForClock, weightedSpeciesPool, pickSpecies, biteWaitSeconds, spotById,
} from './spot-and-time.js';
import { createSession, recordCatch, advanceClock } from './game-state.js';
import { drawHarbour, WATER_LINE, PIER_X } from './scene-render.js';
import { drawFish } from './fish-art.js';
import { renderTopBar, renderSpotPicker, renderLedger, renderShop, showTab } from './hud-panels.js';
import { ensureAudio, toggleMute, isMuted, sounds } from './audio-synth.js';

const canvas = document.getElementById('harbour');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;
const WATER_Y = H * WATER_LINE;

// Deterministic rng when ?seed= is present (screenshots, replays).
const params = new URLSearchParams(location.search);
let seedState = Number(params.get('seed') ?? (Date.now() % 2147483647)) || 1;
function rng() {
  seedState |= 0;
  seedState = (seedState + 0x6d2b79f5) | 0;
  let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

let session = createSession();
const game = {
  mode: 'idle', // idle | charging | casting | waiting | bite | fighting | landed | lost
  aimAngle: 0.72,
  power: 0,
  powerDir: 1,
  bobber: null, // {x, y, vx, vy}
  castX: 0,
  waitFor: 0,
  nibbleAt: [],
  biter: null, // species on its way to the bobber
  approach: null, // ambient-style fish swimming to the bobber
  biteWindow: 0,
  biteElapsed: 0,
  fight: null,
  hookedSpecies: null,
  hookedKg: 0,
  runTimer: 0,
  fishRunning: false,
  runWarned: false,
  reeling: false,
  reelClickAt: 0,
  strainAt: 0,
  messageUntil: 0,
  landedEntry: null,
  ambient: [],
  ripples: [],
  particles: [],
  frozen: false, // screenshot staging holds the moment still
};

const $ = (id) => document.getElementById(id);
const promptEl = $('prompt');

function setPrompt(html) {
  promptEl.innerHTML = html;
}

function phase() {
  return phaseForClock(session.clock);
}

function power() {
  return equippedPower(session.wallet);
}

function refreshPanels() {
  renderTopBar(session);
  renderSpotPicker(session, pickSpot);
  renderLedger(session);
  renderShop(session, buyItem);
}

// ---------- ambient fish ----------

function spawnAmbient() {
  const pool = weightedSpeciesPool(session.spotId, phase(), power().bait);
  game.ambient = [];
  for (let i = 0; i < 7; i++) {
    const species = pool.length ? pickSpecies(pool, rng) : SPECIES[i % SPECIES.length];
    game.ambient.push({
      species,
      x: 220 + rng() * (W - 280),
      y: WATER_Y + 46 + rng() * (H - WATER_Y - 120),
      size: 44 + rng() * 52,
      dir: rng() < 0.5 ? 1 : -1,
      speed: 9 + rng() * 17,
      alpha: 0.55 + rng() * 0.35,
      phase: rng() * 10,
    });
  }
}

function stepAmbient(dt, t) {
  for (const f of game.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(t * 0.9 + f.phase) * 4 * dt;
    if (f.x > W + 70) { f.x = W + 60; f.dir = -1; }
    if (f.x < PIER_X + 40) { f.x = PIER_X + 50; f.dir = 1; }
  }
}

// ---------- effects ----------

function splash(x, y, strength = 1) {
  const count = Math.round(14 * strength);
  for (let i = 0; i < count; i++) {
    game.particles.push({
      x, y,
      vx: (rng() - 0.5) * 130 * strength,
      vy: -(50 + rng() * 130) * strength,
      r: 1.4 + rng() * 2.6,
      life: 0.7 + rng() * 0.5,
    });
  }
  game.ripples.push({ x, y: WATER_Y + 3, r: 8, alpha: 0.75 });
}

function stepEffects(dt) {
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
    p.life -= dt * 1.5;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const r of game.ripples) {
    r.r += 46 * dt;
    r.alpha -= dt * 0.55;
  }
  game.ripples = game.ripples.filter((r) => r.alpha > 0);
}

// ---------- flow ----------

function pickSpot(spotId) {
  if (game.mode !== 'idle' && game.mode !== 'landed') return;
  if (session.spotId === spotId) return;
  session = advanceClock({ ...session, spotId }, 0.25);
  spawnAmbient();
  refreshPanels();
  setPrompt(`${spotById(spotId).name} — ${spotById(spotId).blurb}`);
}

function buyItem(item) {
  ensureAudio();
  const next = applyPurchase(session.wallet, item);
  if (!next) {
    sounds.denied();
    return;
  }
  session = { ...session, wallet: next };
  sounds.buy();
  spawnAmbient();
  refreshPanels();
  setPrompt(`The ${item.name} is yours. ${item.blurb}`);
}

function startCharge() {
  if (game.mode !== 'idle') return;
  game.mode = 'charging';
  game.power = 0;
  game.powerDir = 1;
  $('power-meter').hidden = false;
  setPrompt('Charging… release to cast. Farther water, deeper fish.');
}

function releaseCast() {
  if (game.mode !== 'charging') return;
  $('power-meter').hidden = true;
  const p = power();
  const speed = 330 + game.power * 430 * Math.min(1.45, p.rod);
  const tipX = PIER_X + 70;
  const tipY = WATER_Y - 150;
  game.bobber = {
    x: tipX, y: tipY,
    vx: Math.cos(game.aimAngle) * speed,
    vy: -Math.sin(game.aimAngle) * speed,
  };
  game.mode = 'casting';
  session = { ...session, casts: session.casts + 1 };
  sounds.cast();
  setPrompt('Away it goes…');
}

function bobberLands() {
  game.castX = Math.max(PIER_X + 90, Math.min(W - 36, game.bobber.x));
  game.bobber = { x: game.castX, y: WATER_Y + 2, vx: 0, vy: 0 };
  splash(game.castX, WATER_Y, 0.8);
  sounds.splash(false);
  session = advanceClock(session, 0.32);
  const pool = weightedSpeciesPool(session.spotId, phase(), power().bait);
  game.biter = pickSpecies(pool, rng);
  game.waitFor = biteWaitSeconds(session.spotId, phase(), power().bait, rng);
  game.nibbleAt = [game.waitFor * 0.45, game.waitFor * 0.78];
  game.approach = {
    species: game.biter,
    x: game.castX + 190, y: WATER_Y + 74,
    size: 58 + rng() * 34, dir: -1, alpha: 0.85, phase: rng() * 10,
  };
  game.mode = 'waiting';
  refreshPanels();
  setPrompt('The bobber settles. Watch it — a nibble is not a bite.');
}

function startBite() {
  game.mode = 'bite';
  game.biteElapsed = 0;
  game.biteWindow = 0.95 * Math.sqrt(power().rod);
  splash(game.castX, WATER_Y, 1.15);
  sounds.bite();
  setPrompt('<b>BITE!</b> Press <b>Space</b> to hook it — now!');
}

function hookFish() {
  if (game.mode !== 'bite') return;
  const perfect = game.biteElapsed < 0.28;
  game.hookedSpecies = game.biter;
  game.hookedKg = rollWeightKg(game.hookedSpecies, rng);
  const distance = Math.max(6, (game.castX - PIER_X) / 21);
  game.fight = createFight({
    strength: game.hookedSpecies.strength * (perfect ? 0.82 : 1),
    distance,
    linePower: power().line,
  });
  game.fishRunning = false;
  game.runTimer = 1.1 + rng() * 1.2;
  game.runWarned = false;
  game.mode = 'fighting';
  $('fight-meter').hidden = false;
  $('fight-fish').textContent = perfect
    ? `Perfect hook! A ${game.hookedSpecies.name} is on!`
    : `Hooked! A ${game.hookedSpecies.name} is on the line!`;
  sounds.hook(perfect);
  splash(game.castX, WATER_Y, 1.5);
  setPrompt('Hold <b>Space</b> to reel. When it runs, <b>ease off</b> or the line snaps.');
}

function endFight(outcome) {
  $('fight-meter').hidden = true;
  game.reeling = false;
  if (outcome === 'landed') {
    const entry = {
      species: game.hookedSpecies,
      kg: game.hookedKg,
      value: catchValue(game.hookedSpecies, game.hookedKg),
      spot: session.spotId,
      phase: phase(),
    };
    session = recordCatch(advanceClock(session, 0.14), entry);
    game.landedEntry = { ...entry, day: session.day, clock: session.clock };
    game.mode = 'landed';
    sounds.landed();
    sounds.coins();
    splash(PIER_X + 52, WATER_Y, 1.6);
    showCatchCard(game.landedEntry);
    setPrompt('Written in the ledger. Press <b>Space</b> to cast again.');
  } else {
    session = outcome === 'snapped'
      ? { ...session, snapped: session.snapped + 1 }
      : { ...session, escaped: session.escaped + 1 };
    game.mode = 'lost';
    game.messageUntil = performance.now() + 2100;
    if (outcome === 'snapped') {
      sounds.snap();
      setPrompt('The line <b>snapped</b>! Ease off while it runs — or buy a stronger line.');
    } else {
      sounds.splash(true);
      setPrompt('It shook the hook on slack line. Keep gentle tension on it.');
    }
  }
  game.fight = null;
  game.bobber = null;
  game.approach = null;
  refreshPanels();
}

function showCatchCard(entry) {
  const card = $('catch-card');
  card.innerHTML = `
    <div class="rarity rarity-${entry.species.rarity}">${entry.species.rarity} catch</div>
    <h2>${entry.species.name}</h2>
    <canvas width="300" height="104"></canvas>
    <div class="figures">
      <div><span>Weight</span><strong>${entry.kg.toFixed(2)} kg</strong></div>
      <div class="value"><span>Fishmonger pays</span><strong>+${entry.value} coins</strong></div>
      <div><span>Caught</span><strong>${spotById(entry.spot).name}</strong></div>
    </div>
    <p class="note">${entry.species.note}</p>`;
  card.hidden = false;
  const portrait = card.querySelector('canvas').getContext('2d');
  drawFish(portrait, entry.species, 150, 54, 210, 1, 1.2, { glow: entry.species.pattern === 'glow' });
}

function dismissCard() {
  $('catch-card').hidden = true;
  if (game.mode === 'landed') game.mode = 'idle';
  setPrompt('Move the mouse to aim · hold <b>Space</b> or mouse to charge the cast, release to throw');
}

// ---------- per-frame updates ----------

function update(dt, t) {
  stepAmbient(dt, t);
  stepEffects(dt);
  if (game.frozen) return;

  if (game.mode === 'charging') {
    game.power += game.powerDir * dt * 0.85;
    if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
    if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
    $('power-fill').style.width = `${Math.round(game.power * 100)}%`;
  }

  if (game.mode === 'casting' && game.bobber) {
    const b = game.bobber;
    b.vy += 640 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= WATER_Y && b.vy > 0) bobberLands();
  }

  if (game.mode === 'waiting') {
    game.waitFor -= dt;
    // The biter drifts in under the bobber.
    if (game.approach) {
      const a = game.approach;
      a.x += (game.castX - 26 - a.x) * Math.min(1, dt * 0.55);
      a.y += (WATER_Y + 34 - a.y) * Math.min(1, dt * 0.55);
    }
    if (game.nibbleAt.length && game.waitFor <= game.nibbleAt[0]) {
      game.nibbleAt.shift();
      game.ripples.push({ x: game.castX, y: WATER_Y + 3, r: 6, alpha: 0.8 });
      sounds.nibble();
      setPrompt('A nibble… wait for the plunge.');
    }
    if (game.waitFor <= 0) startBite();
  }

  if (game.mode === 'bite') {
    game.biteElapsed += dt;
    if (game.biteElapsed > game.biteWindow) {
      game.mode = 'lost';
      game.messageUntil = performance.now() + 1900;
      game.bobber = null;
      game.approach = null;
      setPrompt('Too slow — it spat the hook and is gone. Strike on the plunge.');
    }
  }

  if (game.mode === 'fighting' && game.fight) {
    // Run / lull rhythm, faster and longer for stronger fish.
    game.runTimer -= dt;
    if (game.runTimer <= 0.45 && !game.fishRunning && !game.runWarned) {
      game.runWarned = true;
      $('fight-run').hidden = false;
      $('fight-run').textContent = 'It gathers itself…';
    }
    if (game.runTimer <= 0) {
      game.fishRunning = !game.fishRunning;
      game.runWarned = false;
      const strength = game.hookedSpecies.strength;
      game.runTimer = game.fishRunning
        ? 0.9 + rng() * (0.5 + strength * 0.14)
        : 1.15 + rng() * 1.25;
      $('fight-run').hidden = !game.fishRunning;
      $('fight-run').textContent = 'IT RUNS — ease off!';
      if (game.fishRunning) splash(fightFishX(), WATER_Y, 1.1);
    }

    game.fight = stepFight(game.fight, { reeling: game.reeling, fishRunning: game.fishRunning }, dt);
    const f = game.fight;
    $('tension-needle').style.left = `calc(${Math.min(100, f.tension * 100)}% - 2px)`;
    $('tension-label').textContent = `Tension: ${tensionZone(f.tension)}${f.tension > 0.9 ? ' — about to snap!' : ''}`;
    $('fight-distance').textContent = `${f.distance.toFixed(1)} m of line out`;

    if (game.reeling && t - game.reelClickAt > 0.09) {
      game.reelClickAt = t;
      sounds.reelClick();
    }
    if (f.tension > 0.82 && t - game.strainAt > 0.3) {
      game.strainAt = t;
      sounds.strain();
    }
    if (rng() < dt * 2.4) splash(fightFishX(), WATER_Y, 0.7);
    if (f.outcome !== 'fighting') endFight(f.outcome);
  }

  if (game.mode === 'lost' && performance.now() > game.messageUntil) {
    game.mode = 'idle';
    setPrompt('Move the mouse to aim · hold <b>Space</b> or mouse to charge the cast, release to throw');
  }
}

function fightFishX() {
  if (!game.fight) return game.castX;
  return Math.min(W - 60, PIER_X + 66 + game.fight.distance * 21);
}

// ---------- drawing ----------

function draw(t) {
  const fighting = game.mode === 'fighting' && game.fight;
  const tension = fighting ? game.fight.tension : game.mode === 'bite' ? 0.55 : 0.12;
  const bend = fighting ? Math.min(1, tension) : game.mode === 'charging' ? 0.35 : 0.08;

  let rodAngle = game.aimAngle;
  if (game.mode === 'waiting' || game.mode === 'bite') rodAngle = 0.5;
  if (fighting) rodAngle = 0.62;

  const view = {
    phase: phase(),
    spotId: session.spotId,
    ambient: game.approach ? [...game.ambient, game.approach] : game.ambient,
    rodAngle,
    bend,
    tension,
    lineTarget: null,
    bobberAt: null,
    hooked: null,
    ripples: game.ripples,
    particles: game.particles,
    aimGuide: null,
    biteMark: null,
  };

  if (game.mode === 'idle' || game.mode === 'charging') {
    const p = game.mode === 'charging' ? game.power : 0.55;
    const speed = 330 + p * 430 * Math.min(1.45, power().rod);
    const points = [];
    let x = PIER_X + 70;
    let y = WATER_Y - 150;
    let vx = Math.cos(game.aimAngle) * speed;
    let vy = -Math.sin(game.aimAngle) * speed;
    for (let i = 0; i < 11; i++) {
      const step = 0.11;
      vy += 640 * step;
      x += vx * step;
      y += vy * step;
      if (y > WATER_Y) break;
      points.push({ x, y });
    }
    view.aimGuide = { points };
  }

  if (game.bobber && (game.mode === 'casting' || game.mode === 'waiting' || game.mode === 'bite')) {
    view.lineTarget = { x: game.bobber.x, y: game.bobber.y };
    view.bobberAt = { x: game.bobber.x, y: game.bobber.y, plunged: game.mode === 'bite' };
  }

  if (fighting) {
    const fx = fightFishX();
    const thrash = game.fishRunning ? 7 : 3.5;
    const fy = WATER_Y + 16 + Math.sin(t * 9) * thrash;
    view.lineTarget = { x: fx - 30, y: fy - 8 };
    view.hooked = {
      species: game.hookedSpecies,
      x: fx, y: fy,
      size: 74 + Math.min(70, game.hookedKg * 11),
      dir: -1,
      tilt: Math.sin(t * 7) * 0.16,
    };
  }

  if (game.mode === 'landed' && game.landedEntry) {
    view.hooked = {
      species: game.landedEntry.species,
      x: PIER_X + 74, y: WATER_Y - 96,
      size: 96 + Math.min(56, game.landedEntry.kg * 9),
      dir: 1,
      tilt: 0.5,
    };
    view.lineTarget = { x: PIER_X + 74, y: WATER_Y - 112 };
  }

  if (game.mode === 'bite') {
    view.biteMark = { x: game.castX, y: WATER_Y - 44, scale: 1 + Math.sin(t * 16) * 0.14 };
  }

  drawHarbour(ctx, W, H, view, t);
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  update(dt, now / 1000);
  draw(now / 1000);
  requestAnimationFrame(frame);
}

// ---------- input ----------

function pressAction() {
  ensureAudio();
  if (game.mode === 'idle') startCharge();
  else if (game.mode === 'bite') hookFish();
  else if (game.mode === 'fighting') game.reeling = true;
  else if (game.mode === 'landed') dismissCard();
}

function releaseAction() {
  if (game.mode === 'charging') releaseCast();
  if (game.mode === 'fighting') game.reeling = false;
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    if (!event.repeat) pressAction();
  } else if (event.key === 'ArrowLeft') {
    game.aimAngle = Math.min(1.25, game.aimAngle + 0.045);
  } else if (event.key === 'ArrowRight') {
    game.aimAngle = Math.max(0.3, game.aimAngle - 0.045);
  } else if (['1', '2', '3'].includes(event.key)) {
    pickSpot(SPOTS[Number(event.key) - 1].id);
  } else if (event.key.toLowerCase() === 'm') {
    ensureAudio();
    $('sound-toggle').textContent = toggleMute() ? 'Sound off' : 'Sound on';
  } else if (event.key.toLowerCase() === 'b') {
    showTab($('panel-shop').hidden ? 'shop' : 'ledger');
  }
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'Space') releaseAction();
});
canvas.addEventListener('mousedown', (event) => {
  event.preventDefault();
  pressAction();
});
window.addEventListener('mouseup', releaseAction);
canvas.addEventListener('mousemove', (event) => {
  if (game.mode !== 'idle' && game.mode !== 'charging') return;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (W / rect.width);
  const y = (event.clientY - rect.top) * (H / rect.height);
  const angle = Math.atan2((WATER_Y - 150) - y, Math.max(60, x - (PIER_X + 70)));
  game.aimAngle = Math.max(0.3, Math.min(1.25, angle));
});
$('sound-toggle').addEventListener('click', () => {
  ensureAudio();
  $('sound-toggle').textContent = toggleMute() ? 'Sound off' : 'Sound on';
});
$('tab-ledger').addEventListener('click', () => showTab('ledger'));
$('tab-shop').addEventListener('click', () => showTab('shop'));

// ---------- screenshot staging ----------
// ?shot=cover|bite|shop|landed poses a real moment of the game — same
// state, same renderer — so the entry screenshots are honest renders.

function seedLedger(entries, coins, gear) {
  for (const [id, kg, clock] of entries) {
    const species = speciesById(id);
    session.log.push({
      species, kg, value: catchValue(species, kg),
      spot: session.spotId, phase: phase(), day: session.day, clock,
    });
  }
  session.wallet = { coins, gear };
}

function stageShot(name) {
  game.frozen = true;
  if (name === 'cover') {
    session = { ...createSession(), clock: 18.67, spotId: 'lantern-pier' };
    seedLedger(
      [['reed-perch', 0.94, 17.4], ['harbour-mullet', 1.62, 17.9], ['dusk-bream', 2.05, 18.3], ['lantern-koi', 2.41, 18.55]],
      486,
      { rod: 'rod-willow', line: 'line-braided', bait: 'bait-shrimp' },
    );
    spawnAmbient();
    game.hookedSpecies = speciesById('lantern-koi');
    game.hookedKg = 3.24;
    game.fight = { ...createFight({ strength: 4, distance: 12.5, linePower: 1.5 }), tension: 0.66 };
    game.mode = 'fighting';
    game.fishRunning = false;
    $('fight-meter').hidden = false;
    $('fight-fish').textContent = 'Hooked! A Lantern Koi is on the line!';
    $('tension-needle').style.left = 'calc(66% - 2px)';
    $('tension-label').textContent = 'Tension: safe';
    $('fight-distance').textContent = '12.5 m of line out';
    splash(fightFishX(), WATER_Y, 1.7);
    setPrompt('Hold <b>Space</b> to reel. When it runs, <b>ease off</b> or the line snaps.');
  } else if (name === 'bite') {
    session = { ...createSession(), clock: 6.55, spotId: 'reed-shallows' };
    seedLedger([['reed-perch', 0.71, 6.3], ['mud-minnow', 0.22, 6.45]], 118,
      { rod: 'rod-bamboo', line: 'line-twine', bait: 'bait-worm' });
    spawnAmbient();
    game.castX = 560;
    game.bobber = { x: 560, y: WATER_Y + 2, vx: 0, vy: 0 };
    game.biter = speciesById('ember-trout');
    game.approach = {
      species: game.biter, x: 534, y: WATER_Y + 36, size: 84, dir: -1, alpha: 0.92, phase: 2,
    };
    game.mode = 'bite';
    splash(560, WATER_Y, 1.2);
    setPrompt('<b>BITE!</b> Press <b>Space</b> to hook it — now!');
  } else if (name === 'shop') {
    session = { ...createSession(), clock: 22.35, spotId: 'moon-reef' };
    seedLedger(
      [['dusk-bream', 1.88, 18.6], ['storm-jack', 3.1, 20.2], ['glass-eel', 0.64, 21.5], ['moon-moth-fish', 1.27, 22.1]],
      1240,
      { rod: 'rod-willow', line: 'line-braided', bait: 'bait-lure' },
    );
    spawnAmbient();
    game.ambient.push({
      species: speciesById('tidewyrm'), x: 640, y: WATER_Y + 190, size: 190,
      dir: -1, speed: 0, alpha: 0.8, phase: 1,
    });
    game.mode = 'idle';
    showTab('shop');
    setPrompt('Moon Reef at night — something vast and green-lit moves below.');
  } else if (name === 'landed') {
    session = { ...createSession(), clock: 18.2, spotId: 'reed-shallows' };
    seedLedger(
      [['reed-perch', 1.05, 17.2], ['kelp-darter', 1.18, 17.8], ['ember-trout', 2.36, 18.2]],
      612,
      { rod: 'rod-willow', line: 'line-braided', bait: 'bait-shrimp' },
    );
    spawnAmbient();
    const species = speciesById('ember-trout');
    game.landedEntry = {
      species, kg: 2.36, value: catchValue(species, 2.36),
      spot: 'reed-shallows', phase: 'dusk', day: 1, clock: 18.2,
    };
    game.mode = 'landed';
    showCatchCard(game.landedEntry);
    setPrompt('Written in the ledger. Press <b>Space</b> to cast again.');
  }
  refreshPanels();
}

// ---------- boot ----------

spawnAmbient();
refreshPanels();
const shot = params.get('shot');
if (shot) stageShot(shot);
requestAnimationFrame(frame);

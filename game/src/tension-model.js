// The fight: a fish on the line, a reel in your hand, and tension between
// them. Pure step function — the renderer reads the state, the tests drive
// whole fights headlessly.
//
// Reading the fight is the skill: when the fish runs, ease off or the line
// snaps; when it sulks, reel to gain line before it recovers. Slack line
// for too long lets the hook fall out.

export const TENSION_BREAK = 1; // normalised tension at which the line snaps
export const SLACK_ESCAPE_SECONDS = 2.6; // slack this long and the fish is gone

const REEL_PULL = 0.55; // tension gained per second while reeling
const RUN_PULL = 0.5; // extra tension per second while the fish runs
const TENSION_DECAY = 0.85; // tension shed per second when you ease off
const REEL_SPEED = 3.4; // metres of line gained per second, unopposed
const RUN_SPEED = 2.6; // metres the fish takes back while running

export function createFight({ strength, distance, linePower }) {
  return {
    strength,
    distance,
    startDistance: distance,
    linePower,
    tension: 0.25,
    slackFor: 0,
    strainFor: 0,
    outcome: 'fighting', // 'fighting' | 'landed' | 'snapped' | 'escaped'
    elapsed: 0,
  };
}

// input: { reeling: boolean, fishRunning: boolean }
export function stepFight(state, input, dt) {
  if (state.outcome !== 'fighting') return state;
  const strengthFactor = 0.55 + state.strength * 0.09; // 0.64 .. 1.45

  let tension = state.tension;
  if (input.reeling) tension += (REEL_PULL * strengthFactor) / state.linePower * dt;
  if (input.fishRunning && input.reeling) {
    tension += (RUN_PULL * strengthFactor) / state.linePower * dt;
  }
  if (!input.reeling) tension -= TENSION_DECAY * dt;
  if (input.fishRunning && !input.reeling) tension += 0.12 * strengthFactor * dt;
  tension = Math.max(0, tension);

  let distance = state.distance;
  if (input.reeling && !input.fishRunning) {
    distance -= (REEL_SPEED / strengthFactor) * dt;
  } else if (input.reeling && input.fishRunning) {
    distance -= (REEL_SPEED * 0.18) * dt; // you gain a little, at a price
  }
  if (input.fishRunning && !input.reeling) {
    distance += RUN_SPEED * strengthFactor * dt;
  }
  distance = Math.min(distance, state.startDistance + 14);

  const slackFor = tension < 0.06 && !input.reeling ? state.slackFor + dt : 0;
  // A brief kiss of the red is survivable; living there is not.
  const strainFor = tension >= TENSION_BREAK ? state.strainFor + dt : 0;

  let outcome = 'fighting';
  if (distance <= 0) outcome = 'landed';
  else if (strainFor > 0.22) outcome = 'snapped';
  else if (slackFor > SLACK_ESCAPE_SECONDS) outcome = 'escaped';

  return {
    ...state,
    tension: Math.min(tension, 1.15),
    distance: Math.max(0, distance),
    slackFor,
    strainFor,
    outcome,
    elapsed: state.elapsed + dt,
  };
}

// For the meter: where the needle sits, in words a player can read.
export function tensionZone(tension) {
  if (tension < 0.18) return 'slack';
  if (tension < 0.78) return 'safe';
  return 'danger';
}

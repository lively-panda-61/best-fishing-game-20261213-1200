// The session ledger: what was caught, when, and what the day was worth.
// Immutable updates throughout — the UI re-renders from the new object.

import { startingWallet } from './economy.js';

export function createSession() {
  return {
    day: 1,
    clock: 6.2, // decimal hours; the harbour wakes just after six
    spotId: 'lantern-pier',
    wallet: startingWallet(),
    log: [], // { species, kg, value, spot, phase, day, clock }
    casts: 0,
    snapped: 0,
    escaped: 0,
  };
}

// A landed catch: appended to the log, paid into the wallet.
export function recordCatch(session, entry) {
  const stamped = { ...entry, day: session.day, clock: session.clock };
  return {
    ...session,
    log: [...session.log, stamped],
    wallet: { ...session.wallet, coins: session.wallet.coins + entry.value },
  };
}

// Time passes with every cast. Past midnight the ledger turns a page:
// a new day, yesterday's catches kept in the log for the record.
export function advanceClock(session, hours) {
  let clock = session.clock + hours;
  let day = session.day;
  while (clock >= 24) {
    clock -= 24;
    day += 1;
  }
  return { ...session, clock, day };
}

// The numbers the Day Ledger panel shows, for today only.
export function daySummary(session) {
  const todays = session.log.filter((c) => c.day === session.day);
  const totalKg = todays.reduce((sum, c) => sum + c.kg, 0);
  const totalValue = todays.reduce((sum, c) => sum + c.value, 0);
  const best = todays.reduce(
    (champion, c) => (champion === null || c.kg > champion.kg ? c : champion),
    null,
  );
  const speciesSeen = new Set(todays.map((c) => c.species.id)).size;
  return {
    count: todays.length,
    totalKg: Math.round(totalKg * 100) / 100,
    totalValue,
    best,
    speciesSeen,
  };
}

export function formatClock(clock) {
  const h = Math.floor(clock);
  const m = Math.floor((clock - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// The sidebar and top bar: day clock, coin count, spot picker, the day
// ledger with its catch log, and the harbour shop. Pure rendering from
// session state; every interaction calls back into main.js.

import { SPOTS, phaseForClock, phaseName } from './spot-and-time.js';
import { daySummary, formatClock } from './game-state.js';
import { shopCatalog, canAfford, gearById } from './economy.js';

const $ = (id) => document.getElementById(id);

const RARITY_DOT = {
  common: '#b8c9d4',
  uncommon: '#6fd598',
  rare: '#7ab8ff',
  legendary: '#ffc44d',
};

const GROUP_TITLES = {
  rod: 'Rods — cast farther, hook kinder',
  line: 'Lines — hold more tension',
  bait: 'Bait — draw rarer fish',
};

export function renderTopBar(session) {
  const summary = daySummary(session);
  $('clock-day').textContent = `Day ${session.day}`;
  $('clock-time').textContent = formatClock(session.clock);
  $('clock-phase').textContent = phaseName(phaseForClock(session.clock));
  $('stat-coins').textContent = session.wallet.coins.toLocaleString('en-GB');
  $('stat-count').textContent = summary.count;
  $('stat-worth').textContent = `${summary.totalValue.toLocaleString('en-GB')} coins`;
}

export function renderSpotPicker(session, onPickSpot) {
  const nav = $('spot-picker');
  nav.replaceChildren();
  SPOTS.forEach((spot, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'spot-btn' + (spot.id === session.spotId ? ' active' : '');
    btn.title = spot.blurb;
    btn.innerHTML = `${spot.name}<small>${spot.depth} water · key ${i + 1}</small>`;
    btn.addEventListener('click', () => onPickSpot(spot.id));
    nav.append(btn);
  });
}

export function renderLedger(session) {
  const summary = daySummary(session);
  const gear = session.wallet.gear;
  const best = summary.best
    ? `${summary.best.species.name} · ${summary.best.kg.toFixed(2)} kg`
    : '— nothing yet —';
  $('ledger-summary').innerHTML = `
    <div class="ledger-cell"><span>Caught today</span><strong>${summary.count} fish</strong></div>
    <div class="ledger-cell"><span>Total weight</span><strong>${summary.totalKg.toFixed(2)} kg</strong></div>
    <div class="ledger-cell"><span>Day's worth</span><strong class="gold">${summary.totalValue.toLocaleString('en-GB')} coins</strong></div>
    <div class="ledger-cell"><span>Species today</span><strong>${summary.speciesSeen}</strong></div>
    <div class="ledger-cell wide"><span>Best of the day</span><strong>${best}</strong></div>
    <div class="ledger-cell wide"><span>Gear in hand</span><strong style="font-size:14.5px">${
      [gear.rod, gear.line, gear.bait].map((id) => gearById(id)?.name ?? id).join(' · ')
    }</strong></div>`;

  const log = $('catch-log');
  log.replaceChildren();
  const todays = session.log.filter((c) => c.day === session.day).slice(-9).reverse();
  $('log-empty').hidden = todays.length > 0;
  for (const entry of todays) {
    const li = document.createElement('li');
    li.innerHTML = `
      <span class="dot" style="background:${RARITY_DOT[entry.species.rarity]}"></span>
      <span class="name">${entry.species.name}</span>
      <span class="meta">${entry.kg.toFixed(2)} kg · ${formatClock(entry.clock)}</span>
      <span class="coins">+${entry.value}</span>`;
    log.append(li);
  }
}

export function renderShop(session, onBuy) {
  const list = $('shop-list');
  list.replaceChildren();
  const catalog = shopCatalog();
  for (const kind of ['rod', 'line', 'bait']) {
    const group = document.createElement('div');
    group.className = 'shop-group';
    const heading = document.createElement('h3');
    heading.textContent = GROUP_TITLES[kind];
    group.append(heading);
    for (const item of catalog.filter((i) => i.kind === kind)) {
      const equipped = session.wallet.gear[kind] === item.id;
      const affordable = canAfford(session.wallet, item);
      const row = document.createElement('div');
      row.className = 'shop-item' + (equipped ? ' equipped' : '');
      row.innerHTML = `
        <div class="info">
          <div class="name">${item.name}</div>
          <div class="blurb">${item.blurb}</div>
        </div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      if (equipped) {
        btn.textContent = 'In hand';
        btn.disabled = true;
      } else {
        btn.textContent = item.price === 0 ? 'Take' : `${item.price} coins`;
        btn.disabled = !affordable;
        btn.title = affordable ? `Buy the ${item.name}` : 'Not enough coins yet';
        btn.addEventListener('click', () => onBuy(item));
      }
      row.append(btn);
      group.append(row);
    }
    list.append(group);
  }
}

export function showTab(which) {
  const ledger = which === 'ledger';
  $('tab-ledger').setAttribute('aria-selected', String(ledger));
  $('tab-shop').setAttribute('aria-selected', String(!ledger));
  $('panel-ledger').hidden = !ledger;
  $('panel-shop').hidden = ledger;
}

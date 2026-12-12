// Emberledger — game flow: title → map → battle → reward → … → boss → victory/defeat.
// Keyboard and mouse both drive everything; ?seed=N replays a run, ?shot=NAME stages a
// deterministic screenshot scene (battle | map | reward | boss) from real game state.
import { CARD_IDS, CARDS, RELICS, RELIC_IDS, STARTER_DECK } from './cards.js';
import { makeRng, makeFloor, nodeById, pick, shuffle } from './map.js';
import { startBattle, playCard, endTurn, log } from './battle.js';
import { render } from './render.js';
import { sfx, toggleMute } from './audio.js';

const params = new URLSearchParams(location.search);
let G;

function newGame(seed) {
  const rng = makeRng(seed);
  G = {
    screen: 'title', seed, rng, floor: 1, map: null, pos: null,
    hp: 72, maxhp: 72, gold: 60,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [], battle: null, pending: null, overlay: null, toast: null,
    stats: { kills: 0, cards: 0, rooms: 0, turns: 0 },
  };
  G.map = makeFloor(rng, 1);
  return G;
}
function toast(msg) {
  G.toast = msg; render(G);
  clearTimeout(toast.t); toast.t = setTimeout(() => { G.toast = null; render(G); }, 2200);
}
const draw = () => render(G);

function startRun() {
  G.screen = 'map'; G.pos = null; sfx.turn(); draw();
}
function offerCards(n, minRarity) {
  const pool = CARD_IDS.filter((id) => CARDS[id].rarity !== 'starter' &&
    (!minRarity || CARDS[id].rarity === 'rare' || CARDS[id].rarity === 'uncommon'));
  const weighted = [];
  for (const id of pool) weighted.push(...Array(CARDS[id].rarity === 'rare' ? 1 : CARDS[id].rarity === 'uncommon' ? 3 : 5).fill(id));
  const out = [];
  while (out.length < n) { const id = pick(G.rng, weighted); if (!out.includes(id)) out.push(id); }
  return out;
}
function offerRelics(n) {
  const pool = RELIC_IDS.filter((id) => !G.relics.includes(id));
  return shuffle(G.rng, pool).slice(0, n);
}
function gainRelic(id) {
  G.relics.push(id);
  if (id === 'purse') G.gold += 40;
  if (id === 'key') { G.maxhp += 12; G.hp = Math.min(G.maxhp, G.hp + 12); }
  sfx.coin();
}
function afterNode() {
  // Returns to the map, or climbs to the next floor / ends the run after a boss.
  const node = nodeById(G.map, G.pos);
  G.pending = null;
  if (node && node.type === 'boss') {
    if (G.floor >= 3) { G.screen = 'victory'; sfx.win(); draw(); return; }
    G.floor++; G.map = makeFloor(G.rng, G.floor); G.pos = null;
    G.hp = Math.min(G.maxhp, G.hp + Math.round(G.maxhp * 0.25));
    G.screen = 'map'; toast(`Floor ${G.floor} — the stairwell exhales. Healed 25%.`); draw(); return;
  }
  G.screen = 'map'; draw();
}

function enterNode(id) {
  const node = nodeById(G.map, id);
  G.pos = id; node.done = true; G.stats.rooms++;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startBattle(G, node.type); G.screen = 'battle'; sfx.hit(); draw();
  } else if (node.type === 'rest') {
    G.pending = { kind: 'rest', heal: Math.round(G.maxhp * 0.3) }; G.screen = 'choice'; draw();
  } else if (node.type === 'treasure') {
    const relics = offerRelics(2);
    if (relics.length) {
      G.pending = { kind: 'relic', title: '✦ A gilded cache', sub: 'Something glitters between the pages. Take one relic:', relics, then: 'map' };
    } else { G.gold += 60; G.pending = { kind: 'event', title: '✦ A gilded cache', text: 'No relics left — but 60 Gold spills out.', options: [{ label: 'Pocket it', hint: '+60 Gold', act: 'leave' }] }; }
    G.screen = 'choice'; sfx.coin(); draw();
  } else if (node.type === 'shop') {
    const prices = { common: 45, uncommon: 70, rare: 110 };
    G.pending = { kind: 'shop', cards: offerCards(3).map((cid) => ({ id: cid, price: prices[CARDS[cid].rarity], sold: false })) };
    G.screen = 'choice'; draw();
  } else if (node.type === 'event') {
    G.pending = pick(G.rng, EVENTS)(); G.screen = 'choice'; draw();
  }
}

const EVENTS = [
  () => ({ kind: 'event', title: '? The Margin Oracle', text: 'A voice from between the pages offers a glimpse of your next chapter — for a price in blood or coin.',
    options: [ { label: 'Pay 8 HP', hint: 'Gain a random uncommon/rare card', act: 'oracle-hp' },
               { label: 'Pay 35 Gold', hint: 'Heal 14 HP', act: 'oracle-gold' },
               { label: 'Walk away', hint: 'Nothing happens', act: 'leave' } ] }),
  () => ({ kind: 'event', title: '? A Dry Fountain', text: 'The fountain is full of paper cranes. One of them is still warm.',
    options: [ { label: 'Unfold the warm crane', hint: 'Upgrade a random card ★', act: 'crane' },
               { label: 'Drink from the fountain', hint: 'Heal 10 HP', act: 'drink' },
               { label: 'Leave it be', hint: 'Nothing happens', act: 'leave' } ] }),
  () => ({ kind: 'event', title: '? The Index Golem’s Toll', text: '“A PAGE FOR A PAGE,” it grinds. It will trade one of your cards for treasure.',
    options: [ { label: 'Trade a random card', hint: 'Gain 55 Gold', act: 'toll' },
               { label: 'Refuse politely', hint: 'Nothing happens', act: 'leave' } ] }),
];
function runEvent(act) {
  if (act === 'oracle-hp') { G.hp = Math.max(1, G.hp - 8); const id = offerCards(1, true)[0]; G.deck.push({ id, up: false }); toast(`The Oracle writes: ${CARDS[id].name} joins your deck.`); }
  else if (act === 'oracle-gold') { if (G.gold < 35) return toast('Not enough Gold.'); G.gold -= 35; G.hp = Math.min(G.maxhp, G.hp + 14); toast('Warm light. +14 HP.'); }
  else if (act === 'crane') { const c = pick(G.rng, G.deck.filter((d) => !d.up)); if (c) { c.up = true; toast(`${CARDS[c.id].name} ★ upgraded.`); } else toast('Every card already shines.'); }
  else if (act === 'drink') { G.hp = Math.min(G.maxhp, G.hp + 10); toast('+10 HP. It tastes like rain.'); }
  else if (act === 'toll') {
    if (!G.deck.length) toast('Your deck is empty — the Golem waves you through.');
    else { const i = Math.floor(G.rng() * G.deck.length); const [gone] = G.deck.splice(i, 1); G.gold += 55; toast(`${CARDS[gone.id].name} traded for 55 Gold.`); }
  }
  afterNode();
}

function battleWon() {
  const B = G.battle;
  let gold = B.kind === 'boss' ? 70 : B.kind === 'elite' ? 34 : 14 + Math.floor(G.rng() * 9);
  if (G.relics.includes('purse')) gold = Math.round(gold * 1.5);
  G.gold += gold;
  if (G.relics.includes('scarf')) G.hp = Math.min(G.maxhp, G.hp + 4);
  sfx.win();
  if (B.kind === 'boss' && G.floor >= 3) { afterNode(); return; }
  if (B.kind === 'elite' || B.kind === 'boss') {
    const relics = offerRelics(2);
    if (relics.length) {
      G.pending = { kind: 'relic', title: B.kind === 'boss' ? '♛ Guardian defeated!' : '♞ Elite defeated!',
        sub: `+${gold} Gold. Choose a relic, then a card:`, relics, then: 'reward', gold };
      G.screen = 'choice'; draw(); return;
    }
  }
  G.pending = { kind: 'reward', title: '⚔ Victory!', sub: `+${gold} Gold. Add one card to your deck:`, cards: offerCards(3, B.kind !== 'battle') };
  G.screen = 'choice'; draw();
}
function checkBattleEnd() {
  const B = G.battle;
  if (!B || !B.over) return false;
  draw();
  setTimeout(() => {
    if (B.over === 'defeat') { G.screen = 'defeat'; sfx.lose(); draw(); }
    else battleWon();
  }, 900);
  return true;
}

function doPlay(index, targetUid) {
  const B = G.battle;
  const target = targetUid != null ? B.enemies.find((e) => e.uid === targetUid && !e.dead) : null;
  const before = G.hp;
  const err = playCard(G, index, target);
  if (err === 'choose-target') { sfx.card(); draw(); return; }
  if (err) { toast(err); return; }
  sfx.card(); setTimeout(() => sfx.hit(), 60);
  if (G.hp < before) sfx.hurt();
  draw();
  if (!checkBattleEnd()) setTimeout(() => { B.floaters = []; if (G.screen === 'battle') draw(); }, 1300);
}
function doEndTurn() {
  const B = G.battle;
  if (!B || B.over) return;
  const before = G.hp;
  endTurn(G);
  if (G.hp < before) sfx.hurt(); else sfx.turn();
  draw();
  if (!checkBattleEnd()) setTimeout(() => { B.floaters = []; if (G.screen === 'battle') draw(); }, 1300);
}

const actions = {
  start: startRun,
  restart: () => { newGame(Math.floor(Math.random() * 900000) + 1000); draw(); },
  node: (arg) => enterNode(arg),
  card: (arg) => doPlay(Number(arg)),
  target: (arg) => { if (G.battle && G.battle.selected >= 0) doPlay(G.battle.selected, Number(arg)); },
  end: doEndTurn,
  deck: () => { G.overlay = 'deck'; draw(); },
  help: () => { G.overlay = 'help'; draw(); },
  sound: () => { toast(`Sound ${toggleMute() ? 'off' : 'on'}.`); },
  'close-overlay': () => { G.overlay = null; draw(); },
  'reward-card': (arg) => { const id = G.pending.cards[Number(arg)]; G.deck.push({ id, up: false }); sfx.coin(); toast(`${CARDS[id].name} added to your deck (${G.deck.length} cards).`); afterNode(); },
  'reward-skip': () => afterNode(),
  relic: (arg) => {
    const id = G.pending.relics[Number(arg)]; const then = G.pending.then;
    gainRelic(id); toast(`${RELICS[id].name} claimed.`);
    if (then === 'reward') {
      G.pending = { kind: 'reward', title: '✦ And a card, too', sub: 'Add one card to your deck:', cards: offerCards(3, true) };
      draw();
    } else afterNode();
  },
  'rest-heal': () => { G.hp = Math.min(G.maxhp, G.hp + G.pending.heal); sfx.coin(); toast(`Rested. +${G.pending.heal} HP.`); afterNode(); },
  'rest-upgrade': () => { G.pending = { kind: 'upgrade' }; draw(); },
  'rest-back': () => { G.pending = { kind: 'rest', heal: Math.round(G.maxhp * 0.3) }; draw(); },
  upgrade: (arg) => { const c = G.deck[Number(arg)]; c.up = true; sfx.coin(); toast(`${CARDS[c.id].name} ★ upgraded.`); afterNode(); },
  event: (arg) => runEvent(G.pending.options[Number(arg)].act),
  buy: (arg) => {
    const s = G.pending.cards[Number(arg)];
    if (G.gold < s.price) return toast('Not enough Gold.');
    G.gold -= s.price; s.sold = true; G.deck.push({ id: s.id, up: false }); sfx.coin();
    toast(`${CARDS[s.id].name} bought.`); draw();
  },
  'shop-heal': () => { if (G.gold < 40) return toast('Not enough Gold.'); G.gold -= 40; G.hp = Math.min(G.maxhp, G.hp + 15); sfx.coin(); draw(); },
  'shop-remove': () => { G.pending = { kind: 'remove', shop: G.pending }; draw(); },
  remove: (arg) => {
    const [gone] = G.deck.splice(Number(arg), 1);
    if (!gone) { G.pending = G.pending.shop; draw(); return; }
    G.gold -= 50;
    G.pending = G.pending.shop; sfx.coin(); toast(`${CARDS[gone.id].name} removed from your deck.`); draw();
  },
  leave: () => { if (G.pending && G.pending.kind === 'remove') { G.pending = G.pending.shop; draw(); } else afterNode(); },
};

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el.dataset.arg);
});
function cycleTarget(dir) {
  const B = G.battle;
  const alive = B.enemies.filter((e) => !e.dead);
  if (!alive.length) return;
  const cur = alive.findIndex((e) => e.uid === B.targetUid);
  B.targetUid = alive[(cur + dir + alive.length) % alive.length].uid;
  sfx.card(); draw();
}
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    if (G.overlay) { G.overlay = null; draw(); }
    else if (G.screen === 'battle' && G.battle.selected >= 0) { G.battle.selected = -1; G.battle.targetUid = null; draw(); }
    return;
  }
  if (ev.key === 'd' || ev.key === 'D') return actions.deck();
  if (ev.key === 'h' || ev.key === 'H') return actions.help();
  if (G.overlay) return;
  if (G.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); startRun(); return; }
  if ((G.screen === 'victory' || G.screen === 'defeat') && ev.key === 'Enter') return actions.restart();
  if (G.screen === 'battle') {
    const B = G.battle;
    if (B.selected >= 0 && (ev.key === 'Tab' || ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) {
      ev.preventDefault(); cycleTarget(ev.key === 'ArrowLeft' || ev.shiftKey ? -1 : 1); return;
    }
    if (B.selected >= 0 && ev.key === 'Enter') {
      ev.preventDefault();
      const alive = B.enemies.filter((e) => !e.dead);
      const uid = alive.some((e) => e.uid === B.targetUid) ? B.targetUid : alive[0] && alive[0].uid;
      if (uid != null) doPlay(B.selected, uid);
      return;
    }
    if (/^[0-9]$/.test(ev.key)) { const i = ev.key === '0' ? 9 : Number(ev.key) - 1; if (i < B.hand.length) doPlay(i); }
    else if (B.selected < 0 && (ev.key === ' ' || ev.key === 'Enter')) { ev.preventDefault(); doEndTurn(); }
  }
});

// ---- deterministic screenshot scenes, built from real state (see shots.json) ----
function stageShot(name) {
  newGame(Number(params.get('seed')) || 7);
  G.deck = ['jab', 'guard', 'quills', 'annotate', 'arc', 'tome', 'tide', 'crossref', 'wall', 'kindle', 'frenzy', 'breath']
    .map((id, i) => ({ id, up: i === 4 || i === 5 }));
  G.relics = ['bookmark', 'lantern']; G.gold = 128;
  if (name === 'map') {
    G.floor = 2; G.map = makeFloor(G.rng, 2); G.hp = 54; G.maxhp = 72;
    let node = G.map.rows[0][1]; node.done = true; G.pos = node.id;
    for (let r = 0; r < 2; r++) { node = nodeById(G.map, node.next[0]); node.done = true; G.pos = node.id; }
    G.stats = { kills: 9, cards: 41, rooms: 8, turns: 22 };
    G.screen = 'map';
  } else if (name === 'reward') {
    G.floor = 1; G.hp = 47;
    G.pending = { kind: 'reward', title: '♞ Elite defeated!', sub: '+34 Gold. Add one card to your deck:',
      cards: ['arc', 'heart', 'verse'] };
    G.screen = 'choice';
  } else if (name === 'boss') {
    G.floor = 3; G.map = makeFloor(G.rng, 3); G.hp = 58; G.maxhp = 84;
    G.relics = ['core', 'bookmark', 'lantern', 'scarf'];
    G.deck.push({ id: 'verse', up: true }, { id: 'chapter', up: false }, { id: 'oath', up: false });
    const bossNode = G.map.boss; bossNode.done = true; G.pos = bossNode.id;
    startBattle(G, 'boss');
    const B = G.battle, boss = B.enemies[0];
    boss.hp = 96; boss.mark = 3; boss.burn = 4; boss.block = 0;
    boss.intent = { kind: 'attack', value: 24 };
    B.turn = 6; B.block = 11; B.might = 2; B.powers = ['oath', 'skin'];
    B.hand = ['verse', 'crossref', 'guard', 'kindle', 'frenzy'].map((id) => ({ id, up: id === 'verse' }));
    B.energy = 4; B.maxEnergy = 4;
    log(G, 'The Archivist is Cataloguing… a 24-damage blow is coming.');
    G.screen = 'battle';
  } else { // battle (cover)
    G.floor = 1; G.hp = 63;
    const start = G.map.rows[0][0]; start.done = true; G.pos = start.id;
    startBattle(G, 'elite');
    const B = G.battle;
    B.enemies[0].mark = 2; B.enemies[0].burn = 3;
    if (B.enemies[1]) B.enemies[1].hp = Math.max(6, B.enemies[1].hp - 11);
    B.turn = 3; B.block = 8;
    B.hand = ['arc', 'quills', 'annotate', 'tide', 'jab'].map((id) => ({ id, up: id === 'arc' }));
    B.energy = 3;
    log(G, 'Mark and Burn are stacked — Cinder Arc ★ will sing.');
    G.screen = 'battle';
  }
  draw();
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else { newGame(Number(params.get('seed')) || Math.floor(Math.random() * 900000) + 1000); draw(); }

// Battle rules: hand, energy, intents, statuses (Mark / Burn / Weak / Frail / Might / Block).
import { CARDS, effective, needsTarget } from './cards.js';
import { ENEMIES, encounterFor } from './enemies.js';
import { shuffle } from './map.js';

export function startBattle(G, kind) {
  const rng = G.rng;
  const types = encounterFor(rng, G.floor, kind);
  const scaleHp = kind === 'boss' && G.floor >= 3 ? 1 : 1 + (G.floor - 1) * 0.22 + (kind === 'elite' ? 0.35 : kind === 'boss' ? 0.3 : 0);
  const scaleDmg = (G.floor - 1) * 2 + (kind === 'elite' ? 2 : 0);
  const enemies = types.map((t, i) => {
    const d = ENEMIES[t];
    const hp = Math.round(d.hp * scaleHp * (0.92 + rng() * 0.16));
    return { uid: i, type: t, name: d.name, hp, maxhp: hp, block: 0, mark: 0, burn: 0, weak: 0,
             might: 0, step: Math.floor(rng() * d.pattern.length), intent: null, scaleDmg, dead: false };
  });
  const B = {
    kind, enemies, turn: 1, energy: 0, maxEnergy: 3 + (G.relics.includes('core') ? 1 : 0),
    hand: [], drawPile: shuffle(rng, G.deck.map((c) => ({ ...c }))), discard: [], exhaust: [],
    block: G.relics.includes('bookmark') ? 9 : 0, weak: 0, frail: 0, burn: 0,
    might: G.relics.includes('ink') ? 1 : 0, powers: [], played: 0, nextDraw: 0,
    riposteDmg: 3, skinBlock: 5,
    selected: -1, targetUid: null, log: [], floaters: [], over: null,
  };
  G.battle = B;
  for (const e of enemies) rollIntent(G, e);
  log(G, kind === 'boss' ? 'The room holds its breath.' : 'Ink rises. Steel answers.');
  beginTurn(G, true);
  return B;
}
export function log(G, msg) { G.battle.log.push(msg); if (G.battle.log.length > 6) G.battle.log.shift(); }
function float(G, who, text, cls) { G.battle.floaters.push({ who, text, cls, id: Math.random() }); }

export function rollIntent(G, e) {
  const d = ENEMIES[e.type];
  const p = d.pattern[e.step % d.pattern.length];
  e.step++;
  e.intent = { ...p };
  if (p.kind === 'attack') e.intent.value = p.value + e.scaleDmg;
  if (e.type === 'archivist' && e.hp < e.maxhp / 2 && !e.enraged) {
    e.enraged = true; e.might += 2; log(G, 'The Archivist tears out its own index. Might +2!');
  }
}
export function intentText(e) {
  const i = e.intent; if (!i) return '';
  const dmg = Math.max(0, Math.floor(((i.value || 0) + e.might) * (e.weak > 0 ? 0.75 : 1)));
  switch (i.kind) {
    case 'attack': return `⚔ ${dmg}${i.hits > 1 ? '×' + i.hits : ''}${i.burn ? ' +Burn' : ''}${i.heal ? ' +heal' : ''}`;
    case 'block': return `▣ Block ${i.value}${i.might ? ' +Might' : ''}`;
    case 'buff': return `▲ ${i.label || 'Buff'} +${i.might} Might`;
    case 'debuff': return `▼ ${i.label || 'Debuff'}`;
    case 'heal': return `✚ ${i.label || 'Heal'} ${i.value}`;
    case 'charge': return `… ${i.label || 'Charging'}`;
    default: return i.kind;
  }
}

function drawCards(G, n) {
  const B = G.battle;
  for (let i = 0; i < n; i++) {
    if (B.hand.length >= 10) return;
    if (!B.drawPile.length) {
      if (!B.discard.length) return;
      B.drawPile = shuffle(G.rng, B.discard); B.discard = [];
      log(G, 'The discard pile is shuffled back in.');
    }
    B.hand.push(B.drawPile.pop());
  }
}
function beginTurn(G, first = false) {
  const B = G.battle;
  B.energy = B.maxEnergy + (B.powers.includes('heart') && !first ? 1 : 0);
  if (!first) B.block = 0;
  if (B.powers.includes('skin')) gainBlock(G, B.skinBlock || 5, false);
  if (B.burn > 0) { hurtPlayer(G, B.burn, true); log(G, `Burn singes you for ${B.burn}.`); B.burn--; }
  B.played = 0; B.selected = -1; B.targetUid = null;
  drawCards(G, 5 + B.nextDraw + (first && G.relics.includes('pearl') ? 2 : 0));
  B.nextDraw = 0;
}
export function gainBlock(G, n, fromCard = true) {
  const B = G.battle;
  const amt = Math.floor(n * (B.frail > 0 ? 0.75 : 1));
  B.block += amt; float(G, 'player', `+${amt} ▣`, 'block');
  if (fromCard && B.powers.includes('riposte')) {
    const alive = B.enemies.filter((e) => !e.dead);
    if (alive.length) damageEnemy(G, alive[Math.floor(G.rng() * alive.length)], B.riposteDmg || 3, true);
  }
}
export function damageEnemy(G, e, raw, piercing = false) {
  if (e.dead) return 0;
  let dmg = raw;
  if (!piercing && e.mark > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp -= dmg;
  float(G, 'e' + e.uid, blocked && !dmg ? 'Blocked' : `-${dmg}`, dmg ? 'dmg' : 'block');
  if (e.hp <= 0) { e.hp = 0; e.dead = true; G.stats.kills++; log(G, `${e.name} dissolves into loose pages.`); }
  checkEnd(G);
  return dmg;
}
export function hurtPlayer(G, raw, piercing = false) {
  const B = G.battle;
  let dmg = raw;
  if (!piercing) { const blocked = Math.min(B.block, dmg); B.block -= blocked; dmg -= blocked; }
  G.hp -= dmg;
  float(G, 'player', dmg ? `-${dmg}` : 'Blocked', dmg ? 'hurt' : 'block');
  if (G.hp <= 0) { G.hp = 0; B.over = 'defeat'; }
  return dmg;
}
function checkEnd(G) {
  const B = G.battle;
  if (!B.over && B.enemies.every((e) => e.dead)) B.over = 'victory';
}

// Play hand[index] at target enemy (or null). Returns an error string, or null on success.
export function playCard(G, index, target) {
  const B = G.battle;
  const entry = B.hand[index];
  if (!entry || B.over) return 'No card there.';
  const card = effective(entry);
  if (card.cost > B.energy) return 'Not enough Energy.';
  const alive = B.enemies.filter((e) => !e.dead);
  if (needsTarget(card) && !target) {
    if (alive.length === 1) target = alive[0];
    else { B.selected = index; B.targetUid = alive[0].uid; return 'choose-target'; }
  }
  B.energy -= card.cost;
  B.hand.splice(index, 1);
  B.selected = -1; B.targetUid = null;
  const playedBefore = B.played;
  B.played++; G.stats.cards++;
  const burnBonus = G.relics.includes('lantern') ? 1 : 0;
  const targets = card.all ? alive : target ? [target] : [];
  let killedByThis = false;
  const wasAlive = new Set(alive.map((e) => e.uid));

  if (card.power) {
    B.powers.push(card.power);
    if (card.power === 'oath') B.might += entry.up ? 3 : 2;
    if (card.power === 'riposte' && entry.up) B.riposteDmg = 6;
    if (card.power === 'skin' && entry.up) B.skinBlock = 8;
    log(G, `${card.name} takes hold.`);
  }
  if (card.block) gainBlock(G, card.block);
  if (card.heal) { G.hp = Math.min(G.maxhp, G.hp + card.heal); float(G, 'player', `+${card.heal} ♥`, 'heal'); }
  if (card.energy) B.energy += card.energy;
  for (const t of targets) {
    if (card.mark) { t.mark += card.mark; float(G, 'e' + t.uid, `Mark ${t.mark}`, 'mark'); }
    if (card.weak) { t.weak += card.weak; float(G, 'e' + t.uid, 'Weak', 'mark'); }
    if (card.burn) { t.burn += card.burn + burnBonus; float(G, 'e' + t.uid, `Burn ${t.burn}`, 'burn'); }
  }
  let dmg = card.dmg || 0, hits = card.hits || 1;
  if (card.special === 'crossref') dmg = 4 + 3 * playedBefore + (entry.up ? 3 : 0);
  if (card.special === 'verse' && target) {
    dmg = 8 + 4 * (target.mark + target.burn) + (entry.up ? 4 : 0);
    target.mark = 0;
  }
  const perHit = Math.floor((dmg + B.might) * (B.weak > 0 ? 0.75 : 1));
  if (dmg) for (const t of targets) for (let h = 0; h < hits && !t.dead; h++) damageEnemy(G, t, perHit);
  if (card.special === 'tide' && playedBefore > 0) drawCards(G, 1);
  if (card.special === 'draft' && B.exhaust.length) B.energy += 1;
  if (card.special === 'crane') B.nextDraw += 2;
  killedByThis = alive.some((e) => wasAlive.has(e.uid) && e.dead);
  if (card.special === 'chapter' && killedByThis) { B.energy += 2; drawCards(G, 2); log(G, 'A new chapter: +2 Energy, draw 2.'); }
  if (card.draw) drawCards(G, card.draw);
  (card.exhaust || card.power ? B.exhaust : B.discard).push(entry);
  checkEnd(G);
  return null;
}

export function endTurn(G) {
  const B = G.battle;
  if (B.over) return;
  // Weak/Frail that were active during the player turn just ended tick down at the
  // end of this enemy phase; ones the enemies apply during it must survive into
  // (and through) the next player turn, so snapshot before they act.
  const weakBefore = B.weak, frailBefore = B.frail;
  B.discard.push(...B.hand); B.hand = []; B.selected = -1; B.targetUid = null;
  for (const e of B.enemies) {
    if (e.dead || B.over) continue;
    if (e.burn > 0) { log(G, `${e.name} burns for ${e.burn}.`); damageEnemy(G, e, e.burn, true); e.burn--; if (e.dead) continue; }
    const i = e.intent;
    e.block = 0;
    if (i.kind === 'attack') {
      const per = Math.max(0, Math.floor(((i.value || 0) + e.might) * (e.weak > 0 ? 0.75 : 1)));
      for (let h = 0; h < (i.hits || 1); h++) hurtPlayer(G, per);
      log(G, `${e.name} hits you for ${per}${i.hits > 1 ? '×' + i.hits : ''}.`);
      if (i.burn) { B.burn += i.burn; log(G, `You catch Burn ${B.burn}.`); }
      if (i.heal) { e.hp = Math.min(e.maxhp, e.hp + i.heal); float(G, 'e' + e.uid, `+${i.heal} ♥`, 'heal'); }
    } else if (i.kind === 'block') {
      e.block += i.value; if (i.might) e.might += i.might;
      log(G, `${e.name} braces behind ${i.value} Block.`);
    } else if (i.kind === 'buff') { e.might += i.might; log(G, `${e.name}: ${i.label}. Might ${e.might}.`); }
    else if (i.kind === 'debuff') {
      if (i.weak) B.weak += i.weak;
      if (i.frail) B.frail += i.frail;
      log(G, `${e.name}: ${i.label} — you are ${i.weak ? 'Weak' : 'Frail'}.`);
    } else if (i.kind === 'heal') { e.hp = Math.min(e.maxhp, e.hp + i.value); log(G, `${e.name} recovers ${i.value} HP.`); }
    else if (i.kind === 'charge') log(G, `${e.name} is ${i.label} Brace yourself.`);
    if (e.mark > 0) e.mark--;
    if (e.weak > 0) e.weak--;
    rollIntent(G, e);
  }
  if (weakBefore > 0 && B.weak > 0) B.weak--;
  if (frailBefore > 0 && B.frail > 0) B.frail--;
  B.turn++; G.stats.turns++;
  if (!B.over) beginTurn(G);
}
export { CARDS };

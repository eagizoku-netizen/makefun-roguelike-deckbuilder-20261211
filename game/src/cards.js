// Card and relic definitions for Emberledger. Data only; battle.js interprets the fields.
// Fields: cost, type, rarity, and any of dmg/hits/block/draw/energy/mark/burn/weak/heal,
// all (hits every enemy), exhaust, power (a lasting effect), special (named combo rule).
export const CARDS = {
  jab:      { name: 'Ember Jab', cost: 1, type: 'Attack', rarity: 'starter', icon: '◆', dmg: 6,
              text: 'Deal 6 damage.' },
  guard:    { name: 'Guard Page', cost: 1, type: 'Skill', rarity: 'starter', icon: '▣', block: 5,
              text: 'Gain 5 Block.' },
  dart:     { name: 'Ink Dart', cost: 0, type: 'Attack', rarity: 'common', icon: '➤', dmg: 3, mark: 1,
              text: 'Deal 3 damage. Apply 1 Mark.' },
  quills:   { name: 'Twin Quills', cost: 1, type: 'Attack', rarity: 'common', icon: '✒', dmg: 4, hits: 2,
              text: 'Deal 4 damage twice.' },
  arc:      { name: 'Cinder Arc', cost: 2, type: 'Attack', rarity: 'uncommon', icon: '☄', dmg: 8, burn: 2, all: true,
              text: 'Deal 8 damage to ALL enemies. Apply 2 Burn to all.' },
  wall:     { name: 'Paper Wall', cost: 2, type: 'Skill', rarity: 'common', icon: '▦', block: 11,
              text: 'Gain 11 Block.' },
  annotate: { name: 'Annotate', cost: 1, type: 'Skill', rarity: 'common', icon: '✎', mark: 2, draw: 1,
              text: 'Apply 2 Mark. Draw 1 card.' },
  kindle:   { name: 'Kindle', cost: 0, type: 'Skill', rarity: 'uncommon', icon: '✦', energy: 1, exhaust: true,
              text: 'Gain 1 Energy. Exhaust.' },
  breath:   { name: 'Deep Breath', cost: 1, type: 'Skill', rarity: 'common', icon: '≈', draw: 2,
              text: 'Draw 2 cards.' },
  margin:   { name: 'Margin Note', cost: 0, type: 'Skill', rarity: 'common', icon: '☰', block: 3, draw: 1, exhaust: true,
              text: 'Gain 3 Block. Draw 1 card. Exhaust.' },
  tome:     { name: 'Heavy Tome', cost: 2, type: 'Attack', rarity: 'common', icon: '▤', dmg: 14,
              text: 'Deal 14 damage.' },
  riposte:  { name: 'Riposte Stance', cost: 1, type: 'Power', rarity: 'uncommon', icon: '↩', power: 'riposte',
              text: 'Whenever you gain Block from a card, deal 3 damage to a random enemy.' },
  heart:    { name: 'Ember Heart', cost: 2, type: 'Power', rarity: 'rare', icon: '♥', power: 'heart',
              text: 'At the start of your turn, gain 1 Energy.' },
  tide:     { name: 'Tide Step', cost: 1, type: 'Skill', rarity: 'common', icon: '〜', block: 6, special: 'tide',
              text: 'Gain 6 Block. If you played another card this turn, draw 1 card.' },
  crossref: { name: 'Cross-Reference', cost: 1, type: 'Attack', rarity: 'uncommon', icon: '§', special: 'crossref',
              text: 'Deal 4 damage, plus 3 for each other card played this turn.' },
  wax:      { name: 'Sealing Wax', cost: 1, type: 'Skill', rarity: 'common', icon: '●', block: 4, weak: 2,
              text: 'Gain 4 Block. Apply 2 Weak.' },
  shard:    { name: 'Shard Bookmark', cost: 1, type: 'Attack', rarity: 'uncommon', icon: '◇', dmg: 9, exhaust: true,
              text: 'Deal 9 damage. Exhaust.' },
  frenzy:   { name: 'Footnote Frenzy', cost: 2, type: 'Attack', rarity: 'uncommon', icon: '✳', dmg: 4, hits: 3,
              text: 'Deal 4 damage 3 times.' },
  oath:     { name: 'Binding Oath', cost: 1, type: 'Power', rarity: 'uncommon', icon: '⚖', power: 'oath',
              text: 'Gain 2 Might. Attacks deal +2 damage per hit.' },
  oil:      { name: 'Lantern Oil', cost: 1, type: 'Skill', rarity: 'common', icon: '♨', burn: 3, all: true,
              text: 'Apply 3 Burn to ALL enemies.' },
  draft:    { name: 'Second Draft', cost: 1, type: 'Skill', rarity: 'uncommon', icon: '↻', draw: 2, special: 'draft',
              text: 'Draw 2 cards. If your Exhaust pile is not empty, gain 1 Energy.' },
  chapter:  { name: 'Chapter Break', cost: 3, type: 'Attack', rarity: 'rare', icon: '✚', dmg: 21, special: 'chapter',
              text: 'Deal 21 damage. If this kills, gain 2 Energy and draw 2 cards.' },
  crane:    { name: 'Folded Crane', cost: 1, type: 'Skill', rarity: 'uncommon', icon: '✈', block: 5, special: 'crane',
              text: 'Gain 5 Block. Draw 2 extra cards next turn.' },
  verse:    { name: 'Final Verse', cost: 3, type: 'Attack', rarity: 'rare', icon: '♛', special: 'verse',
              text: 'Deal 8 damage, plus 4 per Mark and Burn on the target. Remove its Mark.' },
  tea:      { name: 'Warm Tea', cost: 1, type: 'Skill', rarity: 'uncommon', icon: '♡', heal: 5, block: 4, exhaust: true,
              text: 'Heal 5 HP. Gain 4 Block. Exhaust.' },
  skin:     { name: 'Paper Skin', cost: 1, type: 'Power', rarity: 'uncommon', icon: '▧', power: 'skin',
              text: 'At the start of your turn, gain 5 Block.' },
};
export const CARD_IDS = Object.keys(CARDS);
export const STARTER_DECK = ['jab', 'jab', 'jab', 'jab', 'guard', 'guard', 'guard', 'dart', 'annotate', 'tide'];
export const RARITY_COLOR = { starter: '#9db4c0', common: '#cfe3ec', uncommon: '#7fd4c1', rare: '#ffb454' };
export const TYPE_COLOR = { Attack: '#e4572e', Skill: '#2a9d8f', Power: '#9b5de5' };

// An upgraded (★) copy: +3 damage per hit, +3 Block, +2 heal, +1 Mark, +1 Burn;
// combo bases grow too (Final Verse base 8→12, Cross-Reference base 4→7). The text
// rewrites below mirror exactly those deltas, so the printed numbers always match
// what battle.js applies (Riposte Stance ★ deals 6, Paper Skin ★ grants 8 Block).
export function effective(entry) {
  const base = CARDS[entry.id];
  if (!entry.up) return { ...base, id: entry.id, up: false };
  const c = { ...base, id: entry.id, up: true, name: base.name + ' ★' };
  if (c.dmg) c.dmg += 3;
  if (c.block) c.block += 3;
  if (c.heal) c.heal += 2;
  if (c.mark) c.mark += 1;
  if (c.burn) c.burn += 1;
  c.text = base.text
    .replace(/\d+ damage/g, (m) => `${parseInt(m) + 3} damage`)
    .replace(/\d+ Block/g, (m) => `${parseInt(m) + 3} Block`)
    .replace(/Heal \d+/, (m) => `Heal ${parseInt(m.slice(5)) + 2}`);
  if (base.mark) c.text = c.text.replace(/\d+ Mark/g, (m) => `${parseInt(m) + 1} Mark`);
  if (base.burn) c.text = c.text.replace(/\d+ Burn/g, (m) => `${parseInt(m) + 1} Burn`);
  // Final Verse's base grows by 4 when upgraded (battle.js), not the usual 3.
  if (entry.id === 'verse') c.text = c.text.replace('Deal 11 damage', 'Deal 12 damage');
  // Binding Oath ★ grants 3 Might (battle.js); the generic +3-damage rewrite overshoots.
  if (entry.id === 'oath') c.text = 'Gain 3 Might. Attacks deal +3 damage per hit.';
  return c;
}
export function needsTarget(card) {
  return !card.all && (card.dmg || card.mark || card.weak || card.special === 'crossref' || card.special === 'verse');
}

export const RELICS = {
  core:    { name: 'Ember Core', icon: '✦', text: '+1 Energy every turn.' },
  pearl:   { name: 'Tide Pearl', icon: '◯', text: 'Draw 2 extra cards on turn 1 of each battle.' },
  bookmark:{ name: 'Iron Bookmark', icon: '▤', text: 'Start each battle with 9 Block.' },
  ink:     { name: 'Red Inkwell', icon: '✒', text: 'Start each battle with 1 Might.' },
  lantern: { name: 'Moth Lantern', icon: '♨', text: 'Burn you apply is increased by 1.' },
  purse:   { name: 'Coin Purse', icon: '◎', text: 'Gain 40 Gold now, and +50% Gold from battles.' },
  scarf:   { name: 'Warm Scarf', icon: '≈', text: 'Heal 4 HP after each battle.' },
  key:     { name: 'Tower Key', icon: '⚿', text: '+12 Max HP and heal 12 HP now.' },
};
export const RELIC_IDS = Object.keys(RELICS);

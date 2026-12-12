// Enemy definitions: 7 regular foes plus the final boss. Each has an intent pattern the
// player can read and plan around. Intent kinds: attack (value x hits), block, buff,
// debuff (weak/frail on the player), heal, summon (boss only, capped), charge (telegraph).
export const ENEMIES = {
  moth: { name: 'Dust Moth', hp: 26, hue: '#c9b458', shape: 'moth', desc: 'It eats the light first, then you.',
    pattern: [ { kind: 'attack', value: 6 }, { kind: 'debuff', weak: 1, label: 'Dust Cloud' }, { kind: 'attack', value: 8 } ] },
  leech: { name: 'Ink Leech', hp: 32, hue: '#5e60ce', shape: 'leech', desc: 'It drinks sentences and leaves blanks.',
    pattern: [ { kind: 'attack', value: 7, heal: 4 }, { kind: 'attack', value: 5, hits: 2 }, { kind: 'buff', might: 1, label: 'Gorge' } ] },
  golem: { name: 'Paper Golem', hp: 48, hue: '#d8cfb8', shape: 'golem', desc: 'Folded from a thousand overdue notices.',
    pattern: [ { kind: 'block', value: 10 }, { kind: 'attack', value: 12 }, { kind: 'charge', label: 'Creasing…' }, { kind: 'attack', value: 18 } ] },
  crab: { name: 'Clockwork Crab', hp: 38, hue: '#e07a5f', shape: 'crab', desc: 'It winds itself up. It never winds down.',
    pattern: [ { kind: 'attack', value: 4, hits: 3 }, { kind: 'block', value: 8, might: 1 }, { kind: 'attack', value: 10 } ] },
  scribe: { name: 'Drowned Scribe', hp: 34, hue: '#4cc9f0', shape: 'scribe', desc: 'Still copying the flood, page by page.',
    pattern: [ { kind: 'debuff', weak: 2, label: 'Smudged Script' }, { kind: 'attack', value: 9 }, { kind: 'debuff', frail: 2, label: 'Waterlogged' }, { kind: 'attack', value: 11 } ] },
  wraith: { name: 'Lantern Wraith', hp: 30, hue: '#f2c14e', shape: 'wraith', desc: 'A flame that learned to hold a grudge.',
    pattern: [ { kind: 'attack', value: 8, burn: 2 }, { kind: 'buff', might: 2, label: 'Flare Up' }, { kind: 'attack', value: 6, hits: 2 } ] },
  serpent: { name: 'Shelf Serpent', hp: 44, hue: '#81b29a', shape: 'serpent', desc: 'It lives between the atlases. It is the atlas now.',
    pattern: [ { kind: 'attack', value: 7, burn: 1 }, { kind: 'block', value: 7 }, { kind: 'attack', value: 13 }, { kind: 'heal', value: 8, label: 'Shed Skin' } ] },
  archivist: { name: 'The Drowned Archivist', hp: 150, hue: '#b388eb', shape: 'boss', boss: true,
    desc: 'Keeper of every run that ever ended. Yours is being filed.',
    pattern: [ { kind: 'attack', value: 11 }, { kind: 'debuff', weak: 1, frail: 1, label: 'Redaction' },
               { kind: 'attack', value: 6, hits: 3 }, { kind: 'block', value: 14, might: 1 },
               { kind: 'charge', label: 'Cataloguing…' }, { kind: 'attack', value: 24 } ] },
};
export const REGULAR = ['moth', 'leech', 'scribe', 'wraith', 'crab', 'serpent', 'golem'];

// Which foes show up where. Floor and room kind scale HP and damage in battle.js.
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return floor >= 3 ? ['archivist'] : [floor === 1 ? 'golem' : 'serpent', floor === 1 ? 'moth' : 'wraith'];
  if (kind === 'elite') {
    const pool = floor === 1 ? ['crab', 'golem'] : floor === 2 ? ['serpent', 'crab'] : ['golem', 'serpent'];
    return [pool[Math.floor(rng() * pool.length)], REGULAR[Math.floor(rng() * 4)]];
  }
  const n = rng() < 0.45 ? 2 : 1;
  const pool = REGULAR.slice(0, 3 + floor * 2);
  const out = [];
  for (let i = 0; i < n; i++) out.push(pool[Math.floor(rng() * pool.length)]);
  if (floor >= 3 && rng() < 0.35) out.push(pool[Math.floor(rng() * pool.length)]);
  return out;
}

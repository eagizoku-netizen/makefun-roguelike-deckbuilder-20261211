// Seeded RNG and the branching room map: 3 floors, 6 rows each, ending in a boss room.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const shuffle = (rng, arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

export const NODE_META = {
  battle:   { icon: '⚔', label: 'Battle', color: '#e4572e' },
  elite:    { icon: '♞', label: 'Elite', color: '#f2c14e' },
  rest:     { icon: '♨', label: 'Rest', color: '#81b29a' },
  treasure: { icon: '✦', label: 'Treasure', color: '#ffb454' },
  event:    { icon: '?', label: 'Event', color: '#4cc9f0' },
  shop:     { icon: '◎', label: 'Shop', color: '#b388eb' },
  boss:     { icon: '♛', label: 'Boss', color: '#ef476f' },
};
export const FLOOR_NAMES = ['The Flooded Stacks', 'The Clockwork Gallery', 'The Drowned Archive'];
export const ROWS = 6;

// One floor: rows 0..5 of rooms, then a single boss room (row 6). Edges only go upward
// to the nearest one or two rooms, so every path is a real choice with a real cost.
export function makeFloor(rng, floor) {
  const rows = [];
  for (let r = 0; r < ROWS; r++) {
    const count = r === 0 ? 3 : 3 + (rng() < 0.5 ? 1 : 0);
    const row = [];
    for (let i = 0; i < count; i++) {
      let type = 'battle';
      if (r === ROWS - 1) type = pick(rng, ['rest', 'rest', 'elite', 'shop']);
      else if (r > 0) {
        const roll = rng();
        type = roll < 0.42 ? 'battle' : roll < 0.55 ? 'elite' : roll < 0.68 ? 'event'
             : roll < 0.79 ? 'rest' : roll < 0.90 ? 'treasure' : 'shop';
      }
      row.push({ id: `${floor}-${r}-${i}`, row: r, col: i, type, x: (i + 1) / (count + 1), next: [], done: false });
    }
    rows.push(row);
  }
  // Guarantee each floor offers at least one rest and one treasure before the boss.
  const flat = rows.slice(1, ROWS - 1).flat();
  if (!flat.some((n) => n.type === 'rest')) pick(rng, flat).type = 'rest';
  if (!flat.some((n) => n.type === 'treasure')) pick(rng, flat.filter((n) => n.type !== 'rest')).type = 'treasure';
  const boss = { id: `${floor}-boss`, row: ROWS, col: 0, type: 'boss', x: 0.5, next: [], done: false };
  for (let r = 0; r < ROWS; r++) {
    const targets = r === ROWS - 1 ? [boss] : rows[r + 1];
    for (const node of rows[r]) {
      const sorted = [...targets].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next = [sorted[0].id];
      if (sorted[1] && rng() < 0.65) node.next.push(sorted[1].id);
    }
    // No orphan rooms: every room above must be reachable from below.
    for (const t of targets) {
      if (!rows[r].some((n) => n.next.includes(t.id))) {
        const nearest = [...rows[r]].sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x))[0];
        nearest.next.push(t.id);
      }
    }
  }
  return { floor, rows, boss, nodes: [...rows.flat(), boss] };
}
export const nodeById = (map, id) => map.nodes.find((n) => n.id === id);

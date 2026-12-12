// All DOM rendering. Screens: title, map, battle, reward, rest, treasure, event, shop, end.
// Clicks are reported to main.js through data-action / data-arg attributes.
import { CARDS, RELICS, RARITY_COLOR, TYPE_COLOR, effective } from './cards.js';
import { ENEMIES } from './enemies.js';
import { NODE_META, FLOOR_NAMES, ROWS, nodeById } from './map.js';
import { intentText } from './battle.js';
import { isMuted } from './audio.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const hpBar = (hp, max, cls = '') =>
  `<div class="hpbar ${cls}"><div class="hpfill" style="width:${Math.max(0, (hp / max) * 100)}%"></div><span>${hp} / ${max}</span></div>`;

export function cardHtml(entry, opts = {}) {
  const c = effective(entry);
  const playable = opts.playable !== false;
  return `<button class="card ${opts.cls || ''} ${playable ? '' : 'unplayable'} ${opts.selected ? 'selected' : ''}"
    ${opts.action ? `data-action="${opts.action}" data-arg="${opts.arg ?? ''}"` : ''}
    style="--type:${TYPE_COLOR[c.type]};--rarity:${RARITY_COLOR[c.rarity]};${opts.style || ''}"
    title="${esc(c.name)} — ${esc(c.text)}">
    <span class="cost">${c.cost}</span>
    <span class="card-name">${esc(c.name)}</span>
    <span class="card-art">${c.icon}</span>
    <span class="card-type">${c.type} · ${c.rarity}${c.exhaust ? ' · Exhaust' : ''}</span>
    <span class="card-text">${esc(c.text)}</span>
    ${opts.key ? `<span class="card-key">${opts.key}</span>` : ''}
    ${opts.price ? `<span class="card-price">◎ ${opts.price} Gold</span>` : ''}
  </button>`;
}
const relicHtml = (id) => `<span class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].icon}<b>${esc(RELICS[id].name)}</b></span>`;

// Original inline-SVG creature art, one silhouette family per foe.
export function enemyArt(type) {
  const hue = ENEMIES[type].hue, shape = ENEMIES[type].shape;
  const eye = '<circle cx="42" cy="46" r="4" fill="#101820"/><circle cx="58" cy="46" r="4" fill="#101820"/>';
  const bodies = {
    moth: `<ellipse cx="24" cy="42" rx="22" ry="13" fill="${hue}" opacity=".75" transform="rotate(-24 24 42)"/><ellipse cx="76" cy="42" rx="22" ry="13" fill="${hue}" opacity=".75" transform="rotate(24 76 42)"/><ellipse cx="50" cy="52" rx="13" ry="20" fill="${hue}"/>${eye}<path d="M44 34 Q36 20 28 18 M56 34 Q64 20 72 18" stroke="${hue}" stroke-width="3" fill="none"/>`,
    leech: `<path d="M20 78 Q14 40 44 30 Q78 20 80 48 Q82 74 52 80 Q30 84 20 78Z" fill="${hue}"/><circle cx="62" cy="46" r="10" fill="#101820"/><circle cx="62" cy="46" r="5" fill="#ef476f"/><path d="M30 62 Q48 54 66 62" stroke="#101820" stroke-width="3" fill="none" opacity=".5"/>`,
    golem: `<rect x="26" y="26" width="48" height="52" rx="6" fill="${hue}"/><rect x="34" y="12" width="32" height="20" rx="4" fill="${hue}"/><rect x="12" y="34" width="14" height="34" rx="6" fill="${hue}"/><rect x="74" y="34" width="14" height="34" rx="6" fill="${hue}"/>${eye}<path d="M34 44 H66 M34 56 H58 M34 68 H62" stroke="#8a7f63" stroke-width="3"/>`,
    crab: `<ellipse cx="50" cy="58" rx="30" ry="20" fill="${hue}"/><circle cx="14" cy="34" r="13" fill="${hue}"/><circle cx="86" cy="34" r="13" fill="${hue}"/><path d="M24 72 L10 86 M38 76 L30 90 M62 76 L70 90 M76 72 L90 86" stroke="${hue}" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="58" r="11" fill="#f4f1de"/><path d="M50 50 V58 L57 62" stroke="#101820" stroke-width="3" fill="none"/>${eye}`,
    scribe: `<path d="M50 12 Q72 30 68 58 L76 88 H24 L32 58 Q28 30 50 12Z" fill="${hue}" opacity=".9"/><circle cx="50" cy="38" r="13" fill="#dceef5"/>${eye}<path d="M38 66 H62 M38 74 H56" stroke="#101820" stroke-width="3" opacity=".55"/>`,
    wraith: `<path d="M50 8 Q74 34 70 60 Q66 78 58 70 Q52 84 46 70 Q36 80 32 60 Q28 32 50 8Z" fill="${hue}"/><circle cx="50" cy="48" r="12" fill="#fff3d6"/>${eye}<path d="M42 62 Q50 56 58 62" stroke="#101820" stroke-width="3" fill="none"/>`,
    serpent: `<path d="M22 84 Q10 52 40 48 Q74 44 66 26 Q60 12 76 14" stroke="${hue}" stroke-width="17" fill="none" stroke-linecap="round"/><circle cx="78" cy="15" r="11" fill="${hue}"/><circle cx="81" cy="13" r="3" fill="#101820"/><path d="M88 18 L98 14 M88 18 L97 23" stroke="#ef476f" stroke-width="3"/>`,
    boss: `<path d="M50 4 L66 26 L82 18 L76 88 H24 L18 18 L34 26Z" fill="${hue}"/><circle cx="50" cy="42" r="17" fill="#efe6ff"/><circle cx="43" cy="40" r="4" fill="#ef476f"/><circle cx="57" cy="40" r="4" fill="#ef476f"/><path d="M38 58 H62 M34 70 H66 M38 80 H58" stroke="#101820" stroke-width="3" opacity=".6"/><path d="M50 4 L44 20 H56Z" fill="#f2c14e"/>`,
  };
  return `<svg viewBox="0 0 100 100" class="enemy-svg" aria-hidden="true">${bodies[shape] || bodies.moth}</svg>`;
}
const keeperArt = `<svg viewBox="0 0 100 100" class="enemy-svg" aria-hidden="true">
  <path d="M50 14 Q68 30 64 58 L72 90 H28 L36 58 Q32 30 50 14Z" fill="#2a9d8f"/>
  <circle cx="50" cy="34" r="12" fill="#f2d5b8"/><path d="M38 30 Q50 16 62 30 L62 24 Q50 12 38 24Z" fill="#e4572e"/>
  <circle cx="45" cy="34" r="2.6" fill="#101820"/><circle cx="55" cy="34" r="2.6" fill="#101820"/>
  <path d="M64 52 L82 40" stroke="#f2d5b8" stroke-width="6" stroke-linecap="round"/>
  <rect x="76" y="26" width="15" height="19" rx="3" fill="#f2c14e"/><circle cx="83" cy="35" r="5" fill="#fff3d6"/>
  <rect x="24" y="52" width="17" height="22" rx="2" fill="#f4f1de" transform="rotate(-8 32 63)"/></svg>`;

function topbar(G) {
  return `<header class="topbar">
    <span class="brand">✦ EMBERLEDGER</span>
    <span class="stat" title="Health">♥ ${G.hp}/${G.maxhp}</span>
    <span class="stat gold" title="Gold">◎ ${G.gold}</span>
    <span class="stat" title="Floor">Floor ${G.floor}/3 · ${FLOOR_NAMES[G.floor - 1]}</span>
    <span class="stat dim">Seed ${G.seed}</span>
    <span class="relics">${G.relics.map(relicHtml).join('') || '<span class="dim">No relics yet</span>'}</span>
    <button class="chip" data-action="deck">Deck (${G.deck.length}) [D]</button>
    <button class="chip" data-action="help">Help [H]</button>
    <button class="chip" data-action="sound">Sound ${isMuted() ? 'off' : 'on'}</button>
  </header>`;
}

function titleScreen(G) {
  return `<div class="title-wrap">
    <div class="title-art">${enemyArt('archivist')}${keeperArt}${enemyArt('wraith')}</div>
    <h1>EMBERLEDGER</h1>
    <p class="subtitle">A roguelike deckbuilder in a drowned clocktower library.<br>
    Build a deck from <b>26 cards</b>, out-read <b>7 foes + 1 boss</b>, climb <b>3 branching floors</b>, collect <b>8 relics</b> — then file the Archivist under <i>defeated</i>.</p>
    <div class="title-chips"><span>⚔ Hand · Energy · Intents</span><span>♛ Boss on every floor</span><span>✦ Every run re-seeded</span><span>⌨ Keyboard + mouse</span></div>
    <button class="big-btn" data-action="start">▶ Begin the climb &nbsp;<small>(Enter)</small></button>
    <p class="howto"><b>How to play:</b> pick a room on the map → play cards with mouse or keys <b>1–0</b> (aim with <b>←/→</b> or <b>Tab</b>, confirm with <b>Enter</b>, or click a foe) →
    spend <b>Energy</b> wisely, watch enemy <b>intents</b> above their heads, end turn with <b>Space</b> →
    win a <b>new card</b> after every battle and grow your deck. <b>Mark</b> = +50% damage taken · <b>Burn</b> ticks each turn · <b>Weak/Frail</b> blunt attacks/Block.
    Rest to heal or upgrade a card ★. Seed for this run: <b>${G.seed}</b> (add <code>?seed=123</code> to replay one).</p>
  </div>`;
}

function mapScreen(G) {
  const map = G.map;
  const reachable = G.pos ? nodeById(map, G.pos).next : map.rows[0].map((n) => n.id);
  const y = (row) => 93 - row * 13.2;
  let lines = '';
  for (const n of map.nodes) for (const id of n.next) {
    const t = nodeById(map, id);
    const hot = reachable.includes(id) && (!G.pos || G.pos === n.id);
    lines += `<line x1="${n.x * 100}" y1="${y(n.row)}" x2="${t.x * 100}" y2="${y(t.row)}" class="${hot ? 'edge hot' : 'edge'}"/>`;
  }
  const nodes = map.nodes.map((n) => {
    const m = NODE_META[n.type];
    const can = reachable.includes(n.id);
    return `<button class="node ${can ? 'can' : ''} ${n.done ? 'done' : ''} ${G.pos === n.id ? 'here' : ''}"
      style="left:${n.x * 100}%;top:${y(n.row)}%;--c:${m.color}" ${can ? `data-action="node" data-arg="${n.id}"` : 'disabled'}
      title="${m.label}${n.type === 'boss' ? (G.floor >= 3 ? ' — The Drowned Archivist' : ' — Floor guardian') : ''}">
      <span class="node-icon">${n.done ? '✓' : m.icon}</span><span class="node-label">${m.label}</span></button>`;
  }).join('');
  const counts = {};
  for (const c of G.deck) counts[c.id] = (counts[c.id] || 0) + 1;
  const deckList = Object.entries(counts).sort((a, b) => CARDS[a[0]].name.localeCompare(CARDS[b[0]].name))
    .map(([id, n]) => `<li><span style="color:${TYPE_COLOR[CARDS[id].type]}">●</span> ${CARDS[id].name} ×${n}</li>`).join('');
  return `${topbar(G)}<main class="map-layout">
    <section class="map-panel"><h2>Floor ${G.floor} — ${FLOOR_NAMES[G.floor - 1]}</h2>
      <p class="hint">${G.pos ? 'Choose your next room — the glowing paths are open.' : 'Choose a starting room at the bottom. Every path ends at the Boss ♛.'}</p>
      <div class="map"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${nodes}</div></section>
    <aside class="side-panel">
      <h3>Your deck (${G.deck.length})</h3><ul class="deck-list">${deckList}</ul>
      <h3>Relics (${G.relics.length})</h3>
      ${G.relics.length ? G.relics.map((r) => `<p class="relic-line">${RELICS[r].icon} <b>${RELICS[r].name}</b> — ${RELICS[r].text}</p>`).join('') : '<p class="dim">Win Elites and open Treasure to find relics.</p>'}
      <h3>Legend</h3><p class="legend">${Object.values(NODE_META).map((m) => `<span style="color:${m.color}">${m.icon} ${m.label}</span>`).join('')}</p>
      <p class="dim">Run so far: ${G.stats.kills} foes filed · ${G.stats.cards} cards played · ${G.stats.rooms} rooms cleared.</p>
    </aside></main>`;
}

function statusPips(list) {
  return list.filter(([, v]) => v > 0).map(([k, v]) => `<span class="pip ${k}">${k} ${v}</span>`).join('');
}
function battleScreen(G) {
  const B = G.battle;
  const floaters = (who) => B.floaters.filter((f) => f.who === who)
    .map((f, i) => `<span class="floater ${f.cls}" style="animation-delay:${i * 0.12}s">${f.text}</span>`).join('');
  const enemies = B.enemies.map((e) => `
    <div class="enemy ${e.dead ? 'dead' : ''} ${B.selected >= 0 && !e.dead ? 'targetable' : ''} ${B.selected >= 0 && B.targetUid === e.uid && !e.dead ? 'focused' : ''}" data-action="target" data-arg="${e.uid}"
         title="${esc(ENEMIES[e.type].desc)}">
      <div class="intent ${e.intent && e.intent.kind === 'attack' ? 'danger' : ''}">${e.dead ? '✕ filed' : intentText(e)}</div>
      <div class="enemy-art">${enemyArt(e.type)}${floaters('e' + e.uid)}</div>
      <div class="enemy-name">${esc(e.name)}</div>
      ${hpBar(e.hp, e.maxhp)}
      <div class="pips">${statusPips([['block', e.block], ['mark', e.mark], ['burn', e.burn], ['weak', e.weak], ['might', e.might]])}</div>
    </div>`).join('');
  const n = B.hand.length;
  const hand = B.hand.map((entry, i) => {
    const c = effective(entry);
    const rot = (i - (n - 1) / 2) * 3.2, lift = Math.abs(i - (n - 1) / 2) * 4;
    return cardHtml(entry, { action: 'card', arg: i, key: i < 9 ? i + 1 : 0, playable: c.cost <= B.energy && !B.over,
      selected: B.selected === i, style: `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}` });
  }).join('');
  const boss = B.kind === 'boss';
  return `${topbar(G)}<main class="battle ${boss ? 'boss-battle' : ''}">
    <div class="battle-head"><h2>${boss ? (G.floor >= 3 ? '♛ The Drowned Archivist' : '♛ Floor Guardian') : B.kind === 'elite' ? '♞ Elite battle' : '⚔ Battle'} · Turn ${B.turn}</h2>
      <div class="log">${B.log.slice(-3).map((l) => `<div>${esc(l)}</div>`).join('')}</div></div>
    <section class="field">
      <div class="player">
        <div class="intent you">You ${B.powers.length ? '· ' + B.powers.join(' + ') : ''}</div>
        <div class="enemy-art">${keeperArt}${floaters('player')}</div>
        <div class="enemy-name">The Lantern Keeper</div>
        ${hpBar(G.hp, G.maxhp, 'player-hp')}
        <div class="pips">${statusPips([['block', B.block], ['might', B.might], ['weak', B.weak], ['frail', B.frail], ['burn', B.burn]])}</div>
      </div>
      <div class="enemies">${enemies}</div>
    </section>
    <p class="battle-hint">${B.selected >= 0 ? '🎯 Choose a target — ←/→ or Tab switches foe, Enter confirms, or click a foe (Esc to cancel).' : 'Play cards with mouse or keys 1–0 · Space ends turn · D deck · H help'}</p>
    <section class="hand-row">
      <div class="energy" title="Energy: spend it on cards, it refills each turn"><span>${B.energy}</span><small>/ ${B.maxEnergy} Energy</small></div>
      <div class="piles"><div>Draw<br><b>${B.drawPile.length}</b></div><div>Discard<br><b>${B.discard.length}</b></div><div>Exhaust<br><b>${B.exhaust.length}</b></div></div>
      <div class="hand">${hand || '<p class="dim hand-empty">Hand empty — end your turn.</p>'}</div>
      <button class="end-turn" data-action="end" ${B.over ? 'disabled' : ''}>End Turn<br><small>Space ↵</small></button>
    </section>
  </main>`;
}

function choiceScreen(G) {
  const P = G.pending;
  let body = '';
  if (P.kind === 'reward') {
    body = `<h2>${P.title}</h2><p class="hint">${P.sub}</p>
      <div class="choice-cards">${P.cards.map((id, i) => cardHtml({ id }, { action: 'reward-card', arg: i, cls: 'big' })).join('')}</div>
      <button class="chip big-chip" data-action="reward-skip">Skip — keep the deck lean</button>`;
  } else if (P.kind === 'relic') {
    body = `<h2>${P.title}</h2><p class="hint">${P.sub}</p>
      <div class="choice-cards">${P.relics.map((id, i) => `<button class="relic-card" data-action="relic" data-arg="${i}">
        <span class="relic-icon">${RELICS[id].icon}</span><b>${RELICS[id].name}</b><span>${RELICS[id].text}</span></button>`).join('')}</div>`;
  } else if (P.kind === 'rest') {
    body = `<h2>♨ A quiet landing</h2><p class="hint">Candlelight, dry pages, a moment to breathe. Choose one:</p>
      <div class="choice-cards">
        <button class="relic-card" data-action="rest-heal"><span class="relic-icon">♥</span><b>Rest</b><span>Heal ${P.heal} HP (30% of max).</span></button>
        <button class="relic-card" data-action="rest-upgrade"><span class="relic-icon">★</span><b>Annotate</b><span>Upgrade a card in your deck (+3 damage / Block).</span></button>
      </div>`;
  } else if (P.kind === 'upgrade') {
    body = `<h2>★ Choose a card to upgrade</h2><p class="hint">Upgraded cards hit harder and guard better, forever.</p>
      <div class="deck-grid">${G.deck.map((entry, i) => cardHtml(entry, { action: entry.up ? '' : 'upgrade', arg: i, cls: 'small', playable: !entry.up })).join('')}</div>
      <button class="chip big-chip" data-action="rest-back">← Back</button>`;
  } else if (P.kind === 'event') {
    body = `<h2>${P.title}</h2><p class="event-text">${P.text}</p>
      <div class="choice-cards">${P.options.map((o, i) => `<button class="relic-card" data-action="event" data-arg="${i}"><b>${o.label}</b><span>${o.hint}</span></button>`).join('')}</div>`;
  } else if (P.kind === 'shop') {
    body = `<h2>◎ The Margin Merchant</h2><p class="hint">“Everything must go. The flood is coming.” You have ◎ ${G.gold} Gold.</p>
      <div class="choice-cards">${P.cards.map((s, i) => s.sold ? '<div class="sold">SOLD</div>'
        : cardHtml({ id: s.id }, { action: 'buy', arg: i, cls: 'big', price: s.price, playable: G.gold >= s.price })).join('')}</div>
      <div class="shop-row">
        <button class="chip big-chip" data-action="shop-heal" ${G.gold < 40 ? 'disabled' : ''}>♥ Heal 15 HP — ◎ 40</button>
        <button class="chip big-chip" data-action="shop-remove" ${G.gold < 50 ? 'disabled' : ''}>✕ Remove a card — ◎ 50</button>
        <button class="chip big-chip" data-action="leave">Leave →</button>
      </div>`;
  } else if (P.kind === 'remove') {
    body = `<h2>✕ Choose a card to remove</h2><p class="hint">A leaner deck draws its best cards more often.</p>
      <div class="deck-grid">${G.deck.map((entry, i) => cardHtml(entry, { action: 'remove', arg: i, cls: 'small' })).join('')}</div>
      <button class="chip big-chip" data-action="leave">← Back to shop</button>`;
  }
  return `${topbar(G)}<main class="choice">${body}</main>`;
}

function endScreen(G) {
  const win = G.screen === 'victory';
  return `<div class="title-wrap end">
    <div class="title-art">${win ? keeperArt : enemyArt('archivist')}</div>
    <h1>${win ? 'THE LEDGER CLOSES' : 'FILED UNDER: LOST'}</h1>
    <p class="subtitle">${win
      ? 'The Drowned Archivist dissolves into a thousand blank pages. Dawn comes up the stairwell, and every card in your deck glows a little.'
      : `The tower keeps your deck. Somewhere on floor ${G.floor}, a new page is being written about you.`}</p>
    <div class="title-chips"><span>Floor reached ${G.floor}/3</span><span>${G.stats.kills} foes filed</span>
      <span>${G.stats.cards} cards played</span><span>Deck of ${G.deck.length}</span><span>${G.relics.length} relics</span><span>Seed ${G.seed}</span></div>
    <button class="big-btn" data-action="restart">↻ New run, new seed &nbsp;<small>(Enter)</small></button>
  </div>`;
}

function overlay(G) {
  if (G.overlay === 'deck') {
    return `<div class="overlay" data-action="close-overlay"><div class="overlay-box">
      <h2>Your deck (${G.deck.length} cards)</h2>
      <div class="deck-grid">${[...G.deck].sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name))
        .map((e) => cardHtml(e, { cls: 'small' })).join('')}</div>
      <button class="chip big-chip" data-action="close-overlay">Close [Esc]</button></div></div>`;
  }
  if (G.overlay === 'help') {
    return `<div class="overlay" data-action="close-overlay"><div class="overlay-box help">
      <h2>How Emberledger works</h2>
      <ul>
        <li><b>Goal:</b> climb 3 floors of branching rooms and defeat The Drowned Archivist.</li>
        <li><b>Battle:</b> you have 3 Energy and draw 5 cards each turn. Cards cost Energy (top-left orb). Unplayed cards are discarded.</li>
        <li><b>Intents:</b> the badge above each foe is exactly what it will do next — plan Block around big hits.</li>
        <li><b>Mark</b> +50% damage taken (fades 1/turn) · <b>Burn</b> damage each turn · <b>Weak</b> −25% attack · <b>Frail</b> −25% Block · <b>Might</b> +damage per hit · <b>Block</b> absorbs damage, resets each turn.</li>
        <li><b>Combos:</b> Annotate → Final Verse, play cheap cards before Cross-Reference, gain Block with Riposte Stance up.</li>
        <li><b>Grow:</b> take a card after every battle, relics from Elites/Treasure, upgrade ★ at Rest, spend Gold at the Shop.</li>
        <li><b>Keys:</b> 1–0 play card (0 = tenth card) · ←/→ or Tab switch target, Enter confirm target · Space/Enter end turn · D deck · H help · Esc cancel/close. Mouse works everywhere.</li>
      </ul><button class="chip big-chip" data-action="close-overlay">Close [Esc]</button></div></div>`;
  }
  return '';
}

export function render(G) {
  const app = document.getElementById('app');
  let html = '';
  if (G.screen === 'title') html = titleScreen(G);
  else if (G.screen === 'map') html = mapScreen(G);
  else if (G.screen === 'battle') html = battleScreen(G);
  else if (G.screen === 'choice') html = choiceScreen(G);
  else html = endScreen(G);
  app.innerHTML = html + overlay(G) + (G.toast ? `<div class="toast">${esc(G.toast)}</div>` : '');
  const status = document.getElementById('status');
  if (status) status.textContent = G.toast || `${G.screen}. HP ${G.hp} of ${G.maxhp}. Floor ${G.floor}.`;
}

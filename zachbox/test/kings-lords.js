// Plays whole games of Kings & Lords against a real server with bot phones.
// Bots play random legal cards, answer every prompt at random, and trade
// during Negotiation. Checks that games finish, gold stays in bounds, the King
// is never poorer than a Lord between cards, and no hand leaks.
//
//   node test/kings-lords.js [games=3] [players=5]

process.env.KL_TIME_SCALE = process.env.KL_TIME_SCALE || '0.02';
const assert = require('assert/strict');
const { io: connect } = require('socket.io-client');
const { server } = require('../server/index');
const { klBot } = require('../tools/kl-bot');

const GAMES = Number(process.argv[2]) || 3;
const PLAYERS = Number(process.argv[3]) || 5;
const CARD_IDS = ['zach', 'nikki', 'samantha', 'brandon', 'catherine', 'nicole', 'skot', 'steve'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let base;

function client() {
  const s = connect(base, { transports: ['websocket'], forceNew: true });
  s.states = 0;
  s.on('state:update', (st) => { s.state = st; s.states++; });
  return s;
}
const emit = (s, ev, data) => new Promise((r) => s.emit(ev, data, r));
async function until(fn, label, ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (fn()) return; await wait(10); }
  throw new Error('Timed out waiting for ' + label);
}

const seenKeys = new Set();
const counts = { plays: 0, bluffs: 0, prompts: 0, gives: 0, swaps: 0, crowns: 0 };

function checkState(st, hostState) {
  for (const seat of st.seats) {
    assert.ok(seat.gold >= 0 && seat.gold <= 2000, 'gold in bounds');
  }
  assert.equal(st.seats.filter((x) => x.isKing).length, 1, 'one King');
}

async function playOne(n) {
  const host = client();
  await until(() => host.connected, 'host connect');
  const created = await emit(host, 'room:create', { gameId: 'kings-and-lords' });
  assert.ok(created.ok);
  const phones = [];
  for (let i = 0; i < n; i++) {
    const s = client();
    await until(() => s.connected, 'phone connect');
    const j = await emit(s, 'room:join', { code: created.code });
    assert.ok(j.ok, j.error);
    s.myId = j.playerId;
    assert.ok((await emit(s, 'card:pick', { cardId: CARD_IDS[i] })).ok);
    phones.push(s);
  }
  assert.ok((await emit(host, 'game:start')).ok);
  await until(() => host.state && host.state.phase === 'INTRO', 'intro');
  const stops = phones.map((s) => klBot(s, s.myId, { counts, onError: (e) => { console.error(e); process.exitCode = 1; } }));
  let lastKing = host.state.kingId;
  const watcher = setInterval(() => {
    const st = host.state;
    if (!st || !st.seats) return;
    checkState(st);
    if (st.stage && st.stage.key) seenKeys.add(st.stage.key);
    assert.equal(JSON.stringify(st).includes('"hand":['), false, 'host never sees a hand');
    assert.equal(st.me, null, 'host has no me');
    if (st.kingId !== lastKing) { counts.crowns++; lastKing = st.kingId; }
    if (!st.resolving && st.phase === 'PLAY' && !st.waiting.length) {
      const k = st.seats.find((x) => x.isKing).gold;
      const richer = st.seats.filter((x) => !x.isKing && x.gold > k);
      // A crown check may be about to run; only flag it if it lasts.
      if (richer.length) setTimeout(() => {
        const s2 = host.state;
        if (s2.phase === 'PLAY' && !s2.resolving && !s2.waiting.length && s2.kingId === st.kingId && s2.seats.find((x) => x.isKing).gold === k
          && s2.seats.some((x) => !x.isKing && x.gold > k)) {
          console.error('King poorer than a Lord:', JSON.stringify(s2.seats));
          process.exitCode = 1;
        }
      }, 300);
    }
    for (const p of phones) {
      if (!p.state || !p.state.me || !p.state.me.hand) continue;
      // Each phone sees only its own hand.
      const others = phones.filter((q) => q !== p && q.state && q.state.me && q.state.me.hand);
      for (const q of others) for (const c of q.state.me.hand) {
        const leaked = (p.state.me.hand || []).some((h) => h.uid === c.uid);
        if (leaked) throw new Error('hand leak');
      }
    }
  }, 50);
  await until(() => host.state.phase === 'END', 'end of game', 240000);
  clearInterval(watcher);
  stops.forEach((f) => f());
  const st = host.state;
  console.log(`  ${n} players: ${st.log.slice(-1)[0].text}  gold: ${st.seats.map((x) => x.gold + (x.isKing ? '👑' : '')).join(' ')}`);
  for (const s of [host, ...phones]) s.close();
}

(async () => {
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
  const t0 = Date.now();
  for (let g = 0; g < GAMES; g++) await playOne(g === 0 ? 4 : g === 1 ? 8 : PLAYERS);
  const { CARDS } = require('../games/kings-and-lords/cards/deck');
  const never = CARDS.filter((c) => !seenKeys.has(c.key) && c.key !== 'kingMaker').map((c) => c.key);
  console.log('  cards never played:', never.join(', ') || 'none');
  console.log('  ', counts, `${((Date.now() - t0) / 1000).toFixed(1)}s`);
  console.log(process.exitCode ? 'Kings & Lords: FAILED' : 'Kings & Lords: all games finished');
  process.exit(process.exitCode || 0);
})().catch((e) => { console.error(e); process.exit(1); });

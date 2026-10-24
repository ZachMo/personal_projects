// Play Kings & Lords alone: you take one phone, bots take the other seats.
//
//   npm run playtest:kl          3 bots, so 4 players with you
//   npm run playtest:kl -- 5     5 bots
//
// Bots play random cards and answer every question at random, a couple of
// seconds after it comes up, so you can follow along on the big screen.
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const { io } = require('socket.io-client');
const { klBot } = require('./kl-bot');

const count = Math.min(7, Math.max(3, Number(process.argv[2]) || 3));
const BOTS = ['steve', 'samantha', 'brandon', 'nicole', 'catherine', 'skot', 'nikki'].slice(0, count);
const PORT = Number(process.env.PORT) || 3000;
const BASE = `http://localhost:${PORT}`;
const lan = Object.values(os.networkInterfaces()).flat().find((a) => a && a.family === 'IPv4' && !a.internal);

const server = spawn('node', [path.join(__dirname, '..', 'server', 'index.js')], {
  stdio: ['inherit', 'pipe', 'inherit'],
  env: { ...process.env, ZB_PLAYTEST: '1', PORT: String(PORT) },
});
process.on('exit', () => server.kill());
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit());
server.on('exit', (c) => { if (c) { console.log(`\n  The server stopped. Is port ${PORT} already in use?`); process.exit(1); } });

function bot(code, cardId) {
  const s = io(BASE, { transports: ['websocket'] });
  s.on('state:update', (st) => { s.state = st; });
  s.on('connect', () => s.emit('room:join', { code }, (r) => {
    if (!r || r.ok === false) return console.log(`  bot ${cardId} could not join: ${r && r.error}`);
    s.emit('card:pick', { cardId }, () => {});
    klBot(s, r.playerId, { think: 2200, onError: (e) => console.log(`  bot ${cardId}: ${e.message}`) });
  }));
}

let buf = '';
server.stdout.on('data', (d) => {
  buf += d;
  let n;
  while ((n = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, n);
    buf = buf.slice(n + 1);
    const m = line.match(/^PLAYTEST_ROOM (\w+)/);
    if (!m) { console.log(line); continue; }
    BOTS.forEach((c) => bot(m[1], c));
    console.log(`  Room ${m[1]}: bots joined as ${BOTS.join(', ')}. Join on your phone, then press Begin the reign.`);
  }
});

console.log(`
  Kings & Lords playtest with ${count} bots.

  1. Big screen: open ${BASE}/host/kings-and-lords on this computer. The bots join by themselves.
  2. Your phone: join the same Wi-Fi and open ${lan ? `http://${lan.address}:${PORT}/join` : `${BASE}/join`}
     (or a second browser window at ${BASE}/join). Enter the room code and pick a character.
  3. Press Begin the reign on the big screen.

  Press Ctrl+C to stop.
`);

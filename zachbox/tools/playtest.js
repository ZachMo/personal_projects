// Play Murder Dinner Party alone: you take one phone, bots take the other seats.
//
//   npm run playtest                  you are a witness (you see the room and the weapon)
//   npm run playtest -- killer        you are the killer (you bluff)
//   npm run playtest -- detective     you are the Detective; the bots are suspects
//   npm run playtest -- witness nikki you play as Nikki instead of Zach
//
// Unless you ask to be the Detective, a bot is, so you play all three rounds.
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const { io } = require('socket.io-client');

const mode = ['killer', 'detective'].includes(process.argv[2]) ? process.argv[2] : 'witness';
const you = process.argv[3] || 'zach';
const BOTS = ['steve', 'samantha', 'brandon'].filter((c) => c !== you);
if (BOTS.length < 3) BOTS.push('nicole');
const [detective, otherBot] = BOTS;
const PORT = Number(process.env.PORT) || 3000;
const BASE = `http://localhost:${PORT}`;
const lan = Object.values(os.networkInterfaces()).flat().find((a) => a && a.family === 'IPv4' && !a.internal);

const server = spawn('node', [path.join(__dirname, '..', 'server', 'index.js')], {
  stdio: ['inherit', 'pipe', 'inherit'],
  env: { ...process.env, ZB_PLAYTEST: '1', PORT: String(PORT), MDP_DETECTIVE: mode === 'detective' ? you : detective, MDP_KILLER: mode === 'killer' ? you : otherBot },
});
process.on('exit', () => server.kill());
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit());
server.on('exit', (c) => { if (c) { console.log(`\n  The server stopped. Is port ${PORT} already in use?`); process.exit(1); } });

const BLANK = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
const BOT_LINES = { steve: 'Have you tried turning the victim off and on again?', samantha: 'I hexed him. Allegedly.' }; // brandon keeps his card's line
const WAIT = 8000; // how long the Detective bot "thinks", so you can read the big screen

function bot(code, cardId, i) {
  const s = io(BASE, { transports: ['websocket'] });
  const done = new Set();
  const once = (k, fn, ms) => { if (!done.has(k)) { done.add(k); setTimeout(fn, ms); } };
  s.on('connect', () => s.emit('room:join', { code }, (r) => {
    if (r && r.ok === false) return console.log(`  bot ${cardId} could not join: ${r.error}`);
    s.emit('card:pick', { cardId }, () => s.emit('player:catchphrase', { text: BOT_LINES[cardId] || '' }, () => {}));
  }));
  s.on('state:update', (st) => {
    if (!st.me || !st.me.role) return;
    const ph = st.phase;
    const key = `${ph}:${st.round || ''}`;
    if (st.me.role === 'detective') {
      if ((ph === 'R1_PICK' || ph === 'R2_PICK') && st.entries) once(key, () => s.emit('pick:submit', { entryLabel: pickOne(st.entries).label }, () => {}), WAIT);
      if ((ph === 'R1_ASK' || ph === 'R2_ASK') && !st.asked) once(key, () => s.emit('ask:submit', { suspectIds: [pickOne(st.suspectIds)] }, () => {}), WAIT);
      if ((ph === 'R1_ASK' || ph === 'R2_ASK') && st.asked) once(key + 'done', () => s.emit('ask:done', {}, () => {}), WAIT);
      if (ph === 'VERDICT' && st.dossier) once(key, () => s.emit('pick:submit', { suspectId: pickOne(st.dossier).playerId }, () => {}), WAIT * 2);
      return;
    }
    const t = 3000 + i * 1500;
    if (ph === 'R1_ANSWER' && st.palette && st.template) once(key, () => {
      const slots = [...st.template.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      s.emit('answer:submit', { words: slots.map((sl) => pickOne(st.palette[sl])) }, () => {});
    }, t);
    if (ph === 'R2_DRAW') once(key, () => s.emit('answer:submit', { png: BLANK }, () => {}), t);
    if (ph === 'R3_WORD') once(key, () => s.emit('answer:submit', { word: pickOne(['Fancy', 'Tall', 'Grumpy', 'Hat', 'Muscles']) }, () => {}), t);
  });
}

// Each time the big screen opens a room, the server prints its code and bots join it.
let buf = '';
server.stdout.on('data', (d) => {
  buf += d;
  let n;
  while ((n = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, n);
    buf = buf.slice(n + 1);
    const m = line.match(/^PLAYTEST_ROOM (\w+)/);
    if (!m) { console.log(line); continue; }
    BOTS.forEach((c, i) => bot(m[1], c, i));
    console.log(`  Room ${m[1]}: bots joined as ${BOTS.join(', ')}. Join on your phone, pick ${you}, then press Start.`);
  }
});

console.log(`
  Playtest: ${mode === 'detective' ? `you are ${you}, the DETECTIVE. The bots are suspects.` : `you are ${you}, a ${mode === 'killer' ? 'KILLER' : 'witness'}. ${detective} (a bot) is the Detective.`}

  1. Big screen: open ${BASE}/host/murder-dinner-party on this computer. The bots join by themselves.
  2. Your phone: join the same Wi-Fi and open ${lan ? `http://${lan.address}:${PORT}/join` : `${BASE}/join`}
     (or use a second browser window at ${BASE}/join). Enter the room code and pick ${you}.
  3. Press Start on the big screen.

  Press Ctrl+C to stop.
`);

// Plays whole games of Murder Dinner Party against a real server with fake
// phones, and checks the acceptance list: unique cards, one Detective and one
// killer, no secret on the wrong screen, anonymous entries, saved picks,
// reconnects, the reveal, and rematch rotation.
//
//   npm test

process.env.MDP_TIME_SCALE = '0.05';
const assert = require('assert/strict');
const { io: connect } = require('socket.io-client');
const { server } = require('../server/index');
const mdp = require('../games/murder-dinner-party/game');
const locations = require('../games/murder-dinner-party/content/locations.json');
const weapons = require('../games/murder-dinner-party/content/weapons.json');

const PNG_1x1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

let base;
let cardLine;
const sockets = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function client(name) {
  const s = connect(base, { transports: ['websocket'], forceNew: true });
  s.name = name;
  s.states = [];
  s.on('state:update', (st) => { s.state = st; s.states.push(st); });
  sockets.push(s);
  return s;
}
const emit = (s, ev, data) => new Promise((r) => s.emit(ev, data, r));
async function until(fn, label, ms = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (fn()) return;
    await wait(15);
  }
  throw new Error('Timed out waiting for ' + label);
}

const slotsOf = (t) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
const fillIn = (t, words) => { let i = 0; const x = t.replace(/\{(\w+)\}/g, () => words[i++]); return x.charAt(0).toUpperCase() + x.slice(1); };

// Every message a client received, as text, for secrecy checks.
const seen = (s) => JSON.stringify(s.states);

async function playGame(host, phones, { round = 1 } = {}) {
  await until(() => phones.every((p) => p.state && p.state.phase === 'ROLE_REVEAL'), 'role reveal');
  const detective = phones.filter((p) => p.state.me.role === 'detective');
  assert.equal(detective.length, 1, 'exactly one Detective');
  const det = detective[0];
  const suspects = phones.filter((p) => p !== det);
  assert.ok(suspects.every((p) => p.state.me.isKiller === false), 'killer is not told at role reveal');

  await until(() => phones.every((p) => p.state.phase === 'R1_ANSWER'), 'round 1');
  const killers = suspects.filter((p) => p.state.me.isKiller);
  assert.equal(killers.length, 1, 'exactly one killer');
  const killer = killers[0];
  assert.notEqual(killer, det, 'killer is never the Detective');
  const witness = suspects.find((p) => p !== killer);
  const location = witness.state.location;
  assert.ok(locations.some((l) => l.name === location), 'witness sees the true location');
  assert.equal(killer.state.location, undefined);
  assert.deepEqual(killer.state.palette, witness.state.palette, 'everyone gets the same words');
  assert.equal(det.state.palette, undefined, 'the Detective gets no words');
  const pal = witness.state.palette;

  // Round 1: each suspect fills the blanks of the sentence the game gave them.
  // One suspect stays silent to test the deadline fill.
  assert.ok(suspects.every((p) => typeof p.state.template === 'string'), 'every suspect gets a sentence');
  assert.equal(new Set(suspects.map((p) => p.state.template)).size, suspects.length, 'no two suspects share a sentence');
  assert.equal(det.state.template, undefined);
  const silent = suspects.find((p) => p !== killer);
  const words = (p, k = 0) => slotsOf(p.state.template).map((sl) => pal[sl][k % pal[sl].length]);
  for (const p of suspects) {
    if (p === silent) continue;
    assert.deepEqual(await emit(p, 'answer:submit', { words: words(p) }), { ok: true });
  }
  const killerText = fillIn(killer.state.template, words(killer));
  // Free text, a word not on the list, a missing blank, wrong role.
  assert.equal((await emit(silent, 'answer:submit', { text: 'the library' })).ok, false);
  assert.equal((await emit(silent, 'answer:submit', { words: words(silent).map(() => 'zzz') })).ok, false);
  assert.equal((await emit(silent, 'answer:submit', { words: [] })).ok, false);
  assert.equal((await emit(det, 'answer:submit', { words: words(silent) })).ok, false);
  assert.equal((await emit(det, 'pick:submit', { entryLabel: 'A' })).ok, false);

  // A suspect refreshes mid-round and gets their own answer back.
  const refresher = suspects.find((p) => p !== silent);
  const tok = refresher.token;
  refresher.disconnect();
  const back = client(refresher.name + "'");
  const rejoin = await emit(back, 'room:join', { code: host.code, token: tok });
  assert.equal(rejoin.ok, true);
  assert.equal(rejoin.playerId, refresher.playerId, 'token returns the same player');
  await until(() => back.state && back.state.phase === 'R1_ANSWER', 'state after rejoin');
  assert.ok(back.state.mine, 'answer survives a refresh');
  back.token = tok; back.playerId = refresher.playerId; back.line = refresher.line; back.cardId = refresher.cardId;
  phones[phones.indexOf(refresher)] = back;
  suspects[suspects.indexOf(refresher)] = back;
  const killerNow = refresher === killer ? back : killer;

  // Round 1 pick. The silent suspect is still connected, so we wait for the deadline.
  await until(() => det.state.phase === 'R1_PICK', 'R1 pick', 10000);
  assert.equal(det.state.entries.length, suspects.length);
  assert.ok(det.state.entries.some((e) => e.text === '(said nothing)'), 'missed answer becomes (said nothing)');
  assert.deepEqual(det.state.entries.map((e) => e.label), 'ABCDEFGH'.slice(0, suspects.length).split(''));
  assert.deepEqual(host.state.entries, det.state.entries, 'same order on every screen');
  const ids = phones.map((p) => p.playerId);
  for (const id of ids) assert.ok(!JSON.stringify(det.state.entries).includes(id), 'entries carry no ids');
  const killerLabel = det.state.entries.find((e) => e.text === killerText).label;
  assert.ok(det.state.entries.every((e) => /^[A-Z(]/.test(e.text)), 'sentences start with a capital');

  // While the Detective picks, innocent suspects see their alibi room. The killer doesn't.
  await until(() => killerNow.state.alibi && witness.state.alibi, 'alibi screens');
  const room1 = witness.state.alibi.mine;
  assert.ok(locations.some((l) => l.name === room1) && room1 !== location, 'an innocent alibi is another room');
  assert.equal(killerNow.state.alibi.mine, undefined, 'the killer is not told their alibi');
  assert.equal((await emit(killerNow, 'alibi:submit', { id: 'x' })).ok, false, 'nobody picks a bluff any more');

  assert.equal((await emit(det, 'pick:submit', { entryLabel: 'Z' })).ok, false);
  assert.deepEqual(await emit(det, 'pick:submit', { entryLabel: killerLabel }), { ok: true });
  assert.equal((await emit(det, 'pick:submit', { entryLabel: 'A' })).ok, false, 'one pick only');

  // Round 1 questioning: up to a third of the suspects.
  await until(() => det.state.phase === 'R1_ASK', 'R1 questions');
  const maxAsk = Math.max(1, Math.floor(suspects.length / 3));
  assert.equal(det.state.maxAsk, maxAsk);
  assert.equal((await emit(det, 'ask:submit', { suspectIds: suspects.map((p) => p.playerId) })).ok, false, 'too many');
  assert.equal((await emit(witness, 'ask:submit', { suspectIds: [killerNow.playerId] })).ok, false, 'only the Detective asks');
  const ask1 = round === 1 ? killerNow : witness;
  assert.deepEqual(await emit(det, 'ask:submit', { suspectIds: [ask1.playerId] }), { ok: true });
  await until(() => det.state.testimony, 'testimony');
  assert.equal(det.state.testimony[0].answer, round === 1 ? location : room1, "the killer's alibi is the murder room; a witness names their own");
  await until(() => host.state.asked && host.state.asked.length === 1, 'host sees who was asked');
  await until(() => host.state.testimony[ask1.playerId], 'answers show on the big screen');
  assert.equal(host.state.testimony[ask1.playerId].room, det.state.testimony[0].answer, "the questioned suspect's room is public");
  assert.deepEqual(await emit(det, 'ask:done'), { ok: true });

  // Talk it over. Only the host, the VIP or the Detective can end it.
  await until(() => det.state.phase === 'R1_RECAP', 'discussion');
  const nonVip = suspects.find((p) => p.playerId !== host.state.players.find((x) => x.isVip).id);
  assert.equal((await emit(nonVip, 'mdp:skip')).ok, false, 'a suspect cannot end the discussion');
  assert.deepEqual(await emit(det, 'mdp:skip'), { ok: true });

  // Round 2: drawings from a pixelated glimpse.
  await until(() => suspects.every((p) => p.state.phase === 'R2_DRAW'), 'round 2');
  assert.equal(killerNow.state.glimpse, undefined, 'the killer gets no glimpse');
  assert.ok(witness.state.glimpse.startsWith('data:image/png;base64,'), 'witnesses get the glimpse inline');
  assert.equal(det.state.glimpse, undefined);
  assert.equal((await emit(suspects[0], 'answer:submit', { png: 'data:image/png;base64,AAAA' })).ok, false, 'rejects a non-PNG');
  for (const p of suspects) assert.deepEqual(await emit(p, 'answer:submit', { png: PNG_1x1 }), { ok: true });
  await until(() => det.state.phase === 'R2_PICK', 'R2 pick');
  assert.equal(det.state.entries.length, suspects.length);
  assert.ok(det.state.entries.every((e) => e.png && e.png.startsWith('data:image/png')));
  await until(() => witness.state.alibi && witness.state.alibi.mine, 'R2 alibi');
  const weapon2 = witness.state.alibi.mine;
  assert.ok(weapons.some((w) => w.name === weapon2), 'innocent alibi is a weapon');
  await emit(det, 'pick:submit', { entryLabel: 'A' });

  // Round 2 questioning.
  await until(() => det.state.phase === 'R2_ASK', 'R2 questions');
  if (round === 1) {
    assert.deepEqual(await emit(det, 'ask:submit', { suspectIds: [] }), { ok: true }, 'asking nobody is allowed');
  } else {
    assert.deepEqual(await emit(det, 'ask:submit', { suspectIds: [witness.playerId] }), { ok: true });
    await until(() => det.state.testimony, 'testimony 2');
    assert.equal(det.state.testimony[0].answer, weapon2);
    await until(() => host.state.testimony[witness.playerId] && host.state.testimony[witness.playerId].weapon, 'weapon on the card');
    assert.equal(host.state.testimony[witness.playerId].weapon, weapon2);
    assert.ok(host.state.testimony[witness.playerId].weaponImage.startsWith('data:image/png'));
    await emit(det, 'ask:done');
  }

  // Round 3: words.
  await until(() => suspects.every((p) => p.state.phase === 'R3_WORD'), 'round 3');
  assert.ok(suspects.every((p) => p.state.silhouette && p.state.silhouette.startsWith('data:image/')), 'suspects see the silhouette');
  assert.equal(det.state.silhouette, undefined, 'Detective does not');
  assert.equal(host.state.silhouette, undefined, 'host does not');
  assert.equal((await emit(suspects[0], 'answer:submit', { word: 'two words' })).ok, false);
  for (const p of suspects) assert.deepEqual(await emit(p, 'answer:submit', { word: 'Hat' }), { ok: true });

  // Verdict.
  await until(() => det.state.phase === 'VERDICT', 'verdict');
  assert.equal(det.state.dossier.length, suspects.length);
  assert.equal(host.state.board.length, suspects.length, 'host shows every suspect at the verdict');
  assert.ok(host.state.board.every((e) => e.r1 && e.r3 === 'Hat'));
  assert.ok(host.states.filter((st) => st.phase !== 'VERDICT').every((st) => !st.board), 'no board before the verdict');
  assert.equal(suspects[0].state.dossier, undefined);
  const accuse = round === 1 ? killerNow.playerId : suspects.find((p) => p !== killerNow).playerId;
  assert.deepEqual(await emit(det, 'pick:submit', { suspectId: accuse }), { ok: true });

  // Secrecy: nothing secret reached the wrong screen before the reveal.
  await until(() => host.state.phase === 'REVEAL', 'reveal');
  const weapon = host.state.reveal.secret.weapon;
  assert.notEqual(weapon2, weapon, "an innocent's weapon is never the murder weapon");
  assert.ok(witness.states.filter((st) => st.phase === 'R2_DRAW').every((st) => !JSON.stringify(st).includes(weapon)), 'no weapon name while drawing');
  const thisGame = (c) => c.states.slice(c.states.map((st) => st.phase).lastIndexOf('ROLE_REVEAL'));
  const before = (c) => JSON.stringify(thisGame(c).filter((st) => !['REVEAL', 'END'].includes(st.phase)));
  // Answers from questioning are public, so game 1 (which questioned the killer) shows the room.
  assert.ok(!before(host).includes(weapon), 'host never sees the weapon before the reveal');
  if (round === 2) assert.ok(!before(host).includes(location), 'host never sees the room before the reveal');
  // Game 1 asked the killer about the room, and nobody about the weapon. Game 2 only asked a witness.
  assert.ok(!before(det).includes(weapon), 'Detective never hears the weapon from a witness');
  if (round === 2) assert.ok(!before(det).includes(location), 'Detective never hears the room from a witness');
  assert.ok(thisGame(killerNow).every((st) => st.location === undefined && !st.glimpse && !(st.alibi && st.alibi.mine)), 'killer is never told the truth');
  assert.ok(!before(host).includes('killerId'));
  assert.ok(!before(host).includes('-sil.'), 'no silhouette file names leak');

  // Reveal.
  const r = host.state.reveal;
  assert.equal(r.killerId, killerNow.playerId);
  assert.equal(r.r1.filter((e) => e.isKiller).length, 1);
  assert.equal(r.r1Pick, killerLabel);
  assert.equal(r.r1.find((e) => e.isKiller).said, location, "the killer's alibi room is the murder room");
  assert.equal(r.r2.find((e) => e.isKiller).said, weapon, "the killer's alibi weapon is the murder weapon");
  const innocent1 = r.r1.filter((e) => !e.isKiller).map((e) => e.said);
  const innocent2 = r.r2.filter((e) => !e.isKiller).map((e) => e.said);
  assert.ok(!innocent1.includes(location) && !innocent2.includes(weapon), 'innocent alibis never match the murder');
  assert.equal(new Set(innocent1).size, innocent1.length, 'innocent rooms are all different');
  assert.equal(new Set(innocent2).size, innocent2.length, 'innocent weapons are all different');
  const kp = phones.find((p) => p.playerId === r.killerId);
  assert.equal(r.killerCatchphrase, kp.line || cardLine(kp.cardId), "the killer's own catchphrase, or the card's");
  assert.ok(r.weaponImage.startsWith('data:image/png;base64,'));
  assert.equal(r.secret.weapon, weapon);
  assert.equal(r.score.r1, true);
  assert.equal(r.score.final, round === 1);
  assert.equal(r.winner, round === 1 ? 'detective' : 'killer');
  assert.equal(r.score.rank, ['Hopeless Clouseau', 'Lucky Guess Larry', 'Competent Inspector', 'Legendary Detective'][r.score.total]);

  // Host can hurry the reveal along.
  while (host.state.phase === 'REVEAL') {
    await emit(host, 'mdp:skip');
    await wait(30);
  }
  await until(() => phones.every((p) => p.state.phase === 'END'), 'end');
  return { det, killer: killerNow, phones };
}

// Detective drops: the pick phase pauses, resumes when they return, and after
// a while the host can deal a fresh game. Then the killer drops and flees.
async function disconnectRules() {
  const host = client('host-dc');
  const created = await emit(host, 'room:create', { gameId: 'murder-dinner-party' });
  let phones = [];
  for (let i = 0; i < 4; i++) {
    const p = client('dc' + i);
    const j = await emit(p, 'room:join', { code: created.code });
    p.token = j.token; p.playerId = j.playerId;
    await emit(p, 'card:pick', { cardId: created.cards[i].id });
    phones.push(p);
  }
  await emit(host, 'game:start');
  await until(() => phones.every((p) => p.state && p.state.phase === 'R1_ANSWER' && p.state.me.role), 'dc round 1');
  const det = phones.find((p) => p.state.me.role === 'detective');
  const suspects = phones.filter((p) => p !== det);
  det.disconnect();
  for (const p of suspects) {
    const pal = p.state.palette;
    await emit(p, 'answer:submit', { words: slotsOf(p.state.template).map((sl) => pal[sl][0]) });
  }
  await until(() => host.state.phase === 'R1_PICK' && host.state.paused, 'pause for the Detective');
  assert.equal(host.state.deadline, null);
  assert.equal(host.state.canReassign, false);
  assert.equal((await emit(host, 'mdp:reassign')).ok, false, 'too soon to reassign');

  // The Detective comes back: the phase resumes.
  const det2 = client('dc-det2');
  await emit(det2, 'room:join', { code: created.code, token: det.token });
  det2.playerId = det.playerId; det2.token = det.token;
  await until(() => host.state.paused === false && host.state.deadline, 'resume');
  assert.ok(det2.state.entries, 'Detective gets their pick screen back');

  // Gone again, long enough this time.
  det2.disconnect();
  await until(() => host.state.paused, 'pause again');
  await until(() => host.state.canReassign, 'reassign unlocks', 10000);
  assert.deepEqual(await emit(host, 'mdp:reassign'), { ok: true });
  await until(() => suspects.every((p) => p.state.phase === 'ROLE_REVEAL'), 'fresh game');
  const newDet = suspects.find((p) => p.state.me.role === 'detective');
  assert.ok(newDet, 'a connected player is the new Detective');

  // The killer flees.
  await until(() => suspects.every((p) => p.state.phase === 'R1_ANSWER'), 'round 1 again', 10000);
  const killer = suspects.find((p) => p.state.me.isKiller);
  killer.disconnect();
  await until(() => host.state.phase === 'END', 'killer fled', 10000);
  assert.equal(host.state.reveal.fled, true);
  assert.equal(host.state.reveal.winner, null);
}

(async () => {
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;

  // Unit: every room and weapon is complete, and every weapon has its images.
  const fs = require('fs');
  const path = require('path');
  const prompts = require('../games/murder-dinner-party/content/prompts.json');
  for (const l of locations) {
    for (const slot of Object.keys(prompts.r1.slots)) assert.ok(l.words[slot] && l.words[slot].length >= 3, `${l.id} has ${slot} words`);
  }
  for (const w of weapons) {
    for (const f of [`${w.id}.png`, `${w.id}-blur.png`]) {
      assert.ok(fs.existsSync(path.join(__dirname, '../games/murder-dinner-party/content/weapons', f)), `${f} is built`);
    }
  }
  const pal = mdp._internals.buildPalette(locations.slice(0, 4));
  for (const slot of Object.keys(prompts.r1.slots)) assert.ok(pal[slot].length >= 6, `palette has ${slot} words`);

  // Unit: PNG cleaning keeps the image and drops metadata.
  const clean = mdp._internals.cleanPng(PNG_1x1);
  assert.ok(clean && clean.startsWith('data:image/png;base64,'));
  assert.equal(mdp._internals.cleanPng('data:image/png;base64,' + 'A'.repeat(300000)), null);

  // Pages.
  for (const [p, want] of [['/', 200], ['/join?code=ABCD', 200], ['/host/murder-dinner-party', 200], ['/games/murder-dinner-party/cards/cards.json', 200],
    ['/games/murder-dinner-party/game.js', 404], ['/games/murder-dinner-party/content/locations.json', 404],
    ['/games/murder-dinner-party/content/weapons/knife.png', 404], ['/games/murder-dinner-party/cards/zach.webp', 200]]) {
    const res = await fetch(base + p, { redirect: 'manual' });
    assert.equal(res.status, want, `${p} → ${res.status}`);
  }

  // Host creates a room.
  const host = client('host');
  const created = await emit(host, 'room:create', { gameId: 'murder-dinner-party' });
  assert.equal(created.ok, true);
  assert.match(created.code, /^[A-HJ-NP-Z]{4}$/);
  assert.ok(created.qr.startsWith('data:image/png;base64,'));
  assert.ok(created.joinUrl.endsWith('/join?code=' + created.code));
  assert.ok(created.cards.every((c) => !c.silhouette), 'public card list has no silhouettes');
  host.code = created.code;
  assert.equal((await fetch(`${base}/play/${created.code}`)).status, 200);

  assert.equal((await emit(client('nobody'), 'room:join', { code: 'ZZZZ' })).ok, false);

  // Five phones join and pick cards.
  const cardIds = created.cards.map((c) => c.id);
  const phones = [];
  for (let i = 0; i < 5; i++) {
    const p = client('p' + i);
    const j = await emit(p, 'room:join', { code: created.code.toLowerCase() });
    assert.equal(j.ok, true);
    p.token = j.token; p.playerId = j.playerId;
    phones.push(p);
  }
  assert.equal((await emit(phones[0], 'game:start')).ok, false, 'start needs 4 carded players');
  assert.deepEqual(await emit(phones[0], 'card:pick', { cardId: cardIds[0] }), { ok: true, cardId: cardIds[0] });
  const clash = await emit(phones[1], 'card:pick', { cardId: cardIds[0] });
  assert.equal(clash.taken, true, 'second claim on a card is refused');
  for (let i = 1; i < 5; i++) assert.equal((await emit(phones[i], 'card:pick', { cardId: cardIds[i] })).ok, true);
  // Swap before start frees the old card.
  assert.equal((await emit(phones[4], 'card:pick', { cardId: cardIds[5] })).ok, true);
  await until(() => host.state && host.state.lobby && host.state.lobby.players.length === 5 && host.state.lobby.canStart && host.state.lobby.taken.includes(cardIds[5]), 'lobby fills');
  assert.ok(!host.state.lobby.taken.includes(cardIds[4]));
  assert.equal(host.state.lobby.vipPlayerId, phones[0].playerId, 'first to join is VIP');
  assert.equal((await emit(phones[1], 'game:start')).ok, false, 'only host or VIP can start');

  // Catchphrases: everyone but one writes their own. Blank means the card's.
  cardLine = (id) => created.cards.find((c) => c.id === id).catchphrase;
  phones.forEach((p, i) => { p.cardId = i === 4 ? cardIds[5] : cardIds[i]; });
  for (let i = 0; i < 4; i++) {
    phones[i].line = `Line number ${i}`;
    assert.deepEqual(await emit(phones[i], 'player:catchphrase', { text: `  Line   number ${i} ` }), { ok: true, catchphrase: phones[i].line });
  }
  await until(() => phones[0].state.me.catchphrase === 'Line number 0', 'catchphrase saved');
  assert.equal((await emit(phones[0], 'player:catchphrase', { text: 5 })).ok, false);

  assert.deepEqual(await emit(phones[0], 'game:start'), { ok: true });
  assert.equal((await emit(client('late'), 'room:join', { code: created.code })).ok, false, 'late join blocked');
  assert.equal((await emit(phones[0], 'player:catchphrase', { text: 'too late' })).ok, false, 'no catchphrase changes mid-game');

  const g1 = await playGame(host, phones, { round: 1 });
  assert.ok(host.state.reveal.winner === 'detective');

  // Rematch: same players and cards, new Detective.
  assert.equal((await emit(g1.phones[2], 'game:rematch')).ok, false);
  assert.deepEqual(await emit(host, 'game:rematch'), { ok: true });
  const g2 = await playGame(host, g1.phones, { round: 2 });
  assert.notEqual(g2.det.playerId, g1.det.playerId, 'Detective rotates');
  assert.equal(host.state.reveal.winner, 'killer');

  // Host screen refresh: rejoin by code and token.
  const host2 = client('host2');
  const hr = await emit(host2, 'host:rejoin', { code: created.code, hostToken: created.hostToken });
  assert.equal(hr.ok, true);
  await until(() => host2.state && host2.state.phase === 'END', 'host rejoin state');
  assert.equal((await emit(client('thief'), 'host:rejoin', { code: created.code, hostToken: 'nope' })).ok, false);

  // Back to the lobby keeps players and cards.
  assert.deepEqual(await emit(host, 'game:lobby'), { ok: true });
  await until(() => host.state.phase === 'LOBBY', 'lobby again');
  assert.equal(host.state.lobby.players.length, 5);

  // The host can quit to the lobby mid-game. A phone can't.
  assert.deepEqual(await emit(host, 'game:start'), { ok: true });
  await until(() => host.state.phase === 'ROLE_REVEAL', 'a third game');
  assert.equal((await emit(g1.phones[0], 'game:lobby')).ok, false, 'the VIP cannot quit mid-game');
  assert.deepEqual(await emit(host, 'game:lobby'), { ok: true });
  await until(() => host.state.phase === 'LOBBY' && g1.phones.every((p) => p.state.phase === 'LOBBY'), 'quit to lobby');

  await disconnectRules();

  console.log('All checks passed.');
  for (const s of sockets) s.disconnect();
  server.close();
  process.exit(0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

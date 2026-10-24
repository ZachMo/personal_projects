// Kings & Lords: the server-side game.
//
// Based on One King One Crown (onecrown.store), CC BY-NC-SA 4.0.
//
// One player is the King. Everyone else is a Lord. A Lord who has more gold
// than the King takes the crown at once. Four rounds. In each round the King
// plays 3 cards (2 with only 3 Lords), then each Lord plays 2, going around the
// table; the direction flips each round. Then everyone negotiates for two
// minutes. Whoever is King after round 4 wins.
//
// The server owns every card. A phone gets only its own hand; the host screen
// gets no hands at all. A card's effect runs as an async function, so it can
// stop and ask a player to choose, vote or roll, and pick up again with the
// answer, or with a default when the player runs out of time.

const crypto = require('crypto');
const { CARDS, BY_KEY, inputsFor } = require('./cards/deck');
const characterCards = require('../murder-dinner-party/cards/cards.json');

const SCALE = process.env.MDP_FAST === '1' ? 0.25 : Number(process.env.KL_TIME_SCALE) || 1;
const ms = (n) => Math.max(1, Math.round(n * SCALE));

const T = {
  INTRO: ms(40000),
  TURN: ms(90000), // per card
  AWAY_TURN: ms(10000), // a player who is offline
  PROMPT: ms(30000),
  VOTE: ms(25000),
  ROLL: ms(12000),
  PEEK: ms(15000),
  AWAY_PROMPT: ms(5000),
  NEGOTIATE: ms(120000),
  SHOW: ms(4500), // time to read a result on the big screen
  DICE: ms(1600),
};

const START_GOLD = { king: 1000, lord: 600 };
const MAX_GOLD = 2000;
const HAND = 8;
const ROUNDS = 4;
const NEG_CAP = 400; // most gold one player may receive in one Negotiation phase
const BANK = 'bank';
const DEAD = Symbol('disposed');

const pick = (list) => list[crypto.randomInt(list.length)];
const d6 = () => 1 + crypto.randomInt(6);
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const newId = () => crypto.randomBytes(4).toString('hex');

class KingsGame {
  constructor(room, ctx) {
    this.room = room;
    this.ctx = ctx;
    this.timers = new Set();
    this.dead = false;
    this.asks = new Map();
    this.log = [];
    this.crownChain = Promise.resolve();
  }

  // ---------- setup ----------

  start() {
    const ids = this.room.players.filter((p) => p.cardId).map((p) => p.id);
    this.seats = shuffle(ids);
    this.kingId = pick(ids);
    this.gold = new Map(ids.map((id) => [id, id === this.kingId ? START_GOLD.king : START_GOLD.lord]));
    let n = 0;
    const build = (deck) => shuffle(CARDS.filter((c) => c.deck === deck).flatMap((c) => Array.from({ length: c.count }, () => ({ uid: 'c' + (++n), key: c.key }))));
    this.decks = { lord: { draw: build('lord'), discard: [] }, king: { draw: build('king'), discard: [] } };
    this.hands = new Map(ids.map((id) => [id, []]));
    this.front = new Map(ids.map((id) => [id, []]));
    this.turnsTaken = new Map(ids.map((id) => [id, 0]));
    for (const id of ids) this.refill(id);

    this.badBlood = [];
    this.debts = [];
    this.bets = [];
    this.isolation = [];
    this.eyes = [];
    this.tides = null;

    this.round = 0;
    this.dir = 1;
    this.turn = null;
    this.stage = null;
    this.dice = [];
    this.crownFlash = null;
    this.neg = null;
    this.say(`${this.name(this.kingId)} starts as the King.`);
    this.setPhase('INTRO', T.INTRO);
    this.later(() => this.run(() => this.startRound(1)), T.INTRO, 'phase');
    this.broadcast();
  }

  // ---------- small helpers ----------

  broadcast() { if (!this.dead) this.ctx.broadcast(); }

  later(fn, delay, tag) {
    const t = setTimeout(() => { this.timers.delete(t); if (!this.dead) fn(); }, delay);
    t.tag = tag;
    this.timers.add(t);
    return t;
  }

  cancel(tag) {
    for (const t of [...this.timers]) if (t.tag === tag) { clearTimeout(t); this.timers.delete(t); }
  }

  sleep(delay) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => { this.timers.delete(t); this.dead ? reject(DEAD) : resolve(); }, delay);
      t.tag = 'sleep';
      t.reject = reject;
      this.timers.add(t);
    });
  }

  // Run an async job; a crash ends the job, not the server.
  run(fn) {
    return Promise.resolve().then(fn).catch((err) => {
      if (err !== DEAD) console.error('[kings-and-lords]', err);
    });
  }

  setPhase(phase, duration) {
    this.phase = phase;
    this.deadline = duration ? Date.now() + duration : null;
    this.deadlineTotal = duration || null;
  }

  player(id) { return this.room.players.find((p) => p.id === id); }
  connected(id) { const p = this.player(id); return !!(p && p.connected); }
  name(id) {
    if (id === BANK) return 'the bank';
    const p = this.player(id);
    const c = p && characterCards.find((x) => x.id === p.cardId);
    return c ? c.name : 'Someone';
  }
  cardName(key) { return (BY_KEY[key] || {}).name || key; }

  isKing(id) { return id === this.kingId; }
  lords() { return this.seats.filter((id) => id !== this.kingId); }
  everyone() { return this.seats.slice(); }

  say(text) {
    this.log.push({ id: newId(), text, at: Date.now() });
    if (this.log.length > 60) this.log.shift();
    if (this.stage) this.stage.lines.push(text);
  }

  announce(text) {
    if (this.stage) this.stage.announce = text;
    this.say(text);
  }

  // ---------- cards ----------

  deckOf(id) { return this.isKing(id) ? this.decks.king : this.decks.lord; }

  drawOne(deck) {
    if (!deck.draw.length) {
      if (!deck.discard.length) return null;
      deck.draw = shuffle(deck.discard);
      deck.discard = [];
    }
    return deck.draw.pop();
  }

  draw(id, count) {
    const hand = this.hands.get(id);
    for (let i = 0; i < count; i++) {
      const c = this.drawOne(this.deckOf(id));
      if (!c) break;
      hand.push(c);
    }
  }

  refill(id) {
    const hand = this.hands.get(id);
    if (hand.length < HAND) this.draw(id, HAND - hand.length);
  }

  discard(card) {
    const def = BY_KEY[card.key];
    this.decks[def.deck].discard.push(card);
  }

  takeFromHand(id, uid) {
    const hand = this.hands.get(id);
    const i = hand.findIndex((c) => c.uid === uid);
    return i < 0 ? null : hand.splice(i, 1)[0];
  }

  // ---------- gold ----------

  isolated(id, mode) { return this.isolation.some((x) => x.pid === id && x.mode === mode); }
  watched(id) { return this.eyes.some((x) => x.pid === id); }

  // Move gold. `from` or `to` may be the bank. cause.by is the player whose card
  // did it; cause.chosen means the payer chose to pay, so no protection applies.
  move(from, to, amount, cause = {}) {
    if (amount <= 0) return 0;
    const by = cause.by;
    const forced = from !== BANK && by && by !== from && !cause.chosen;
    if (forced && !cause.betrayal) {
      if (this.isolated(from, 'gold')) {
        this.say(`${this.name(from)} is in Isolation. No gold taken.`);
        return 0;
      }
      const t = this.tides;
      if (t && (by === t.a || by === t.b) && from !== (by === t.a ? t.b : t.a)) {
        this.say(`Shifting Tides: ${this.name(by)} can only take gold from ${this.name(by === t.a ? t.b : t.a)}.`);
        return 0;
      }
    }
    const have = from === BANK ? Infinity : this.gold.get(from);
    const moved = Math.min(amount, have);
    if (from !== BANK) this.gold.set(from, have - moved);
    if (to !== BANK) this.gold.set(to, Math.min(MAX_GOLD, this.gold.get(to) + moved));
    if (forced && moved > 0 && this.watched(from) && !this.isKing(by)) {
      this.say(`${this.name(from)} is under the King's Eye. ${this.name(by)} pays the bank 100.`);
      this.move(by, BANK, 100, { by, chosen: true });
    }
    return moved;
  }

  gain(id, amount) { this.move(BANK, id, amount); }

  // ---------- the crown ----------

  crownCheck() {
    this.crownChain = this.crownChain.then(() => this.checkCrown()).catch((err) => {
      if (err !== DEAD) console.error('[kings-and-lords]', err);
    });
    return this.crownChain;
  }

  async checkCrown() {
    for (let guard = 0; guard < 12 && !this.dead && this.phase !== 'END'; guard++) {
      const kg = this.gold.get(this.kingId);
      const over = this.lords().filter((id) => this.gold.get(id) > kg);
      if (!over.length) return;
      const top = Math.max(...over.map((id) => this.gold.get(id)));
      const tied = over.filter((id) => this.gold.get(id) === top);
      if (tied.length === 1) {
        this.crown(tied[0], `${this.name(tied[0])} has more gold than the King!`);
        continue;
      }
      this.say(`${tied.map((id) => this.name(id)).join(' and ')} are tied for the crown. Roll off! Lowest loses 100.`);
      const rolls = await this.rollMany(tied, 'Roll-off for the crown');
      const low = Math.min(...rolls);
      if (rolls.every((r) => r === low)) continue;
      tied.forEach((id, i) => { if (rolls[i] === low) this.move(id, BANK, 100); });
      this.broadcast();
    }
  }

  // A Lord takes the throne. They swap seats and hands with the old King.
  crown(newKing, reason, { swapGold = false } = {}) {
    const old = this.kingId;
    if (swapGold) {
      const g = this.gold.get(newKing);
      this.gold.set(newKing, this.gold.get(old));
      this.gold.set(old, g);
    }
    // A Royal Bomb is thrown out when its holder becomes King.
    const lordHand = this.hands.get(newKing).filter((c) => {
      if (c.key !== 'royalBomb') return true;
      this.discard(c);
      this.say('The Royal Bomb is thrown out.');
      return false;
    });
    this.hands.set(newKing, this.hands.get(old));
    this.hands.set(old, lordHand);
    const a = this.seats.indexOf(newKing);
    const b = this.seats.indexOf(old);
    this.seats[a] = old;
    this.seats[b] = newKing;
    this.kingId = newKing;
    this.refill(newKing);
    this.refill(old);
    this.debts = this.debts.filter((d) => {
      if (d.debtor !== newKing && d.creditor !== newKing) return true;
      this.say(`${this.name(newKing)}'s debts are gone.`);
      return false;
    });
    for (const bet of this.bets.filter((x) => x.kind === 'scout' && x.on === newKing)) {
      this.say(`${this.name(bet.by)} scouted it! +300.`);
      this.gain(bet.by, 300);
    }
    this.bets = this.bets.filter((x) => !(x.kind === 'scout' && x.on === newKing));
    if (this.neg) this.neg.offers = this.neg.offers.filter((o) => ![newKing, old].includes(o.from) && ![newKing, old].includes(o.to));
    if (this.turn && (this.turn.pid === newKing || this.turn.pid === old)) this.turn.broken = true;
    this.crownFlash = { id: newId(), king: newKing, old, at: Date.now() };
    this.say(`👑 ${reason ? reason + ' ' : ''}${this.name(newKing)} is the new King. ${this.name(old)} is now a Lord.`);
    this.broadcast();
  }

  // ---------- asking players ----------

  // Ask one player something and wait. Resolves with their answer, or the
  // default when time runs out.
  ask(pid, prompt, timeout, dflt) {
    if (this.dead) return Promise.reject(DEAD);
    return new Promise((resolve, reject) => {
      const id = newId();
      const wait = this.connected(pid) ? timeout : Math.min(timeout, T.AWAY_PROMPT);
      const entry = { id, pid, prompt: { ...prompt, id }, deadline: Date.now() + wait, dflt, resolve, reject };
      entry.timer = this.later(() => this.answer(id, dflt, true), wait, 'ask');
      this.asks.set(id, entry);
      this.broadcast();
    });
  }

  answer(id, value, timedOut) {
    const entry = this.asks.get(id);
    if (!entry) return;
    clearTimeout(entry.timer);
    this.timers.delete(entry.timer);
    this.asks.delete(id);
    entry.resolve(timedOut ? entry.dflt : value);
  }

  choice(pid, title, text, choices, dflt, timeout = T.PROMPT) {
    return this.ask(pid, { kind: 'choice', title, text, choices }, timeout, dflt);
  }

  vote(ids, title, text, yes = 'Yes', no = 'No') {
    return Promise.all(ids.map((id) => this.choice(id, title, text, [{ value: 'yes', label: yes }, { value: 'no', label: no }], 'no', T.VOTE)));
  }

  pickPlayer(pid, title, text, candidates, dflt) {
    return this.ask(pid, { kind: 'player', title, text, candidates }, T.PROMPT, dflt);
  }

  // One die per player. Everyone rolling taps at once; the dice show together.
  async rollMany(ids, label) {
    const slots = ids.map((pid) => {
      const slot = { id: newId(), pid, label, value: null };
      this.dice.push(slot);
      return slot;
    });
    if (this.dice.length > 12) this.dice.splice(0, this.dice.length - 12);
    await Promise.all(ids.map((pid) => this.ask(pid, { kind: 'roll', title: label, text: 'Tap to roll the die.' }, T.ROLL, 'auto')));
    for (const s of slots) s.value = d6();
    this.broadcast();
    await this.sleep(T.DICE);
    return slots.map((s) => s.value);
  }

  async roll(pid, label) {
    return (await this.rollMany([pid], label))[0];
  }

  // ---------- rounds and turns ----------

  async startRound(r) {
    this.cancel('phase');
    this.round = r;
    this.dir = r % 2 === 1 ? 1 : -1;
    this.neg = null;
    this.setPhase('PLAY');
    this.say(`Round ${r} begins, ${this.dir === 1 ? 'clockwise' : 'counterclockwise'}.`);
    if (r > 1) {
      for (const b of this.badBlood) {
        this.say(`Bad Blood between ${this.name(b.a)} and ${this.name(b.b)}: ${this.name(b.owner)} gains 200.`);
        this.gain(b.owner, 200);
      }
      for (const d of this.debts) {
        const paid = this.move(d.debtor, d.creditor, 100, { by: d.debtor, chosen: true });
        this.say(`${this.name(d.debtor)} pays ${this.name(d.creditor)} ${paid} on their debt.`);
      }
      for (const bet of this.bets.filter((x) => x.untilRound < r)) {
        this.say(`${this.name(bet.by)}'s ${bet.kind === 'scout' ? 'Scout' : 'Hindsight'} bet on ${this.name(bet.on)} failed. −100.`);
        this.move(bet.by, BANK, 100);
      }
      this.bets = this.bets.filter((x) => x.untilRound >= r);
    }
    this.broadcast();
    await this.crownCheck();
    const n = this.seats.length;
    const k = this.seats.indexOf(this.kingId);
    this.order = Array.from({ length: n }, (_, i) => (k + this.dir * i + n * 4) % n);
    this.oi = -1;
    this.nextTurn();
  }

  nextTurn() {
    if (this.dead) return;
    if (this.turn) this.endTurn();
    this.oi++;
    if (this.oi >= this.order.length) return this.startNegotiation();
    const pid = this.seats[this.order[this.oi]];
    this.turnsTaken.set(pid, this.turnsTaken.get(pid) + 1);
    const n = this.turnsTaken.get(pid);
    this.eyes = this.eyes.filter((e) => !(e.by === pid && n > e.n));
    if (this.tides && this.tides.by === pid && n > this.tides.n) { this.say('The Shifting Tides pass.'); this.tides = null; }
    const plays = this.isKing(pid) ? (this.lords().length <= 3 ? 2 : 3) : 2;
    this.turn = { pid, playsLeft: plays, broken: false };
    this.stage = null;
    this.armTurnTimer();
    this.broadcast();
  }

  armTurnTimer() {
    this.cancel('turn');
    const wait = this.connected(this.turn.pid) ? T.TURN : T.AWAY_TURN;
    this.turn.deadline = Date.now() + wait;
    this.turn.total = wait;
    this.later(() => {
      if (!this.turn || this.resolving) return;
      this.say(`${this.name(this.turn.pid)} ran out of time.`);
      this.nextTurn();
    }, wait, 'turn');
  }

  endTurn() {
    const pid = this.turn.pid;
    this.cancel('turn');
    this.refill(pid);
    const n = this.turnsTaken.get(pid);
    this.isolation = this.isolation.filter((x) => !(x.pid === pid && n > x.n));
    this.turn = null;
  }

  // ---------- negotiation ----------

  startNegotiation() {
    this.stage = null;
    this.setPhase('NEGOTIATE', T.NEGOTIATE);
    this.neg = { received: new Map(), ready: new Set(), offers: [] };
    this.say(`Negotiation! ${Math.round(T.NEGOTIATE / 1000)} seconds to make deals. Nothing is binding.`);
    this.later(() => this.endNegotiation(), T.NEGOTIATE, 'phase');
    this.broadcast();
  }

  endNegotiation() {
    if (this.phase !== 'NEGOTIATE') return;
    this.cancel('phase');
    this.neg = null;
    this.setPhase('ROUND_END');
    this.broadcast();
    this.run(async () => {
      await this.crownCheck();
      if (this.round >= ROUNDS) return this.end();
      return this.startRound(this.round + 1);
    });
  }

  end() {
    this.cancel('turn');
    this.cancel('phase');
    this.turn = null;
    this.stage = null;
    this.setPhase('END');
    this.say(`👑 ${this.name(this.kingId)} rules the kingdom. Long live the King!`);
    this.broadcast();
  }

  // ---------- can this card be played? ----------

  candidates(me, input) {
    let list;
    if (input.filter === 'otherLord') list = this.lords().filter((id) => id !== me);
    else if (input.filter === 'anyLord') list = this.lords();
    else list = this.everyone().filter((id) => id !== me);
    if (input.hasFront) list = list.filter((id) => this.front.get(id).length);
    return list;
  }

  optionOk(me, def, option) {
    const ins = inputsFor(def, option).filter((x) => x.kind === 'player');
    for (const inp of ins) {
      const c = this.candidates(me, inp);
      if (!c.length || (inp.distinct && c.length < 2)) return false;
    }
    return true;
  }

  // '' when playable, or the reason it isn't.
  whyNot(me, card, { onTurn = true } = {}) {
    const def = BY_KEY[card.key];
    if (onTurn) {
      if (this.phase !== 'PLAY' || !this.turn || this.turn.pid !== me) return 'Not your turn.';
      if (this.resolving) return 'Wait for the card in play.';
      if (this.turn.playsLeft <= 0) return 'No plays left.';
    }
    if (def.when === 'outOfTurn') return 'Played only when someone plays Betray the King.';
    if (def.when === 'r2' && this.round < 2) return 'Not in round 1.';
    if (def.when === 'late' && this.round < 3) return 'Only in rounds 3 and 4.';
    if (def.when === 'last' && this.round < ROUNDS) return 'Only in round 4.';
    if (def.key === 'divineRight' && this.gold.get(me) > 300) return 'Only with 300 gold or less.';
    if (def.key === 'icarus' && this.gold.get(me) < 100 * (this.lords().length - 1)) return 'You can\'t afford to lose.';
    const opts = def.options ? def.options.map((_, i) => i) : [0];
    if (!opts.some((o) => this.optionOk(me, def, o))) return 'No one to target.';
    return '';
  }

  // Check the choices a player sent with a card. Returns an error or ''.
  checkInputs(me, def, p) {
    const option = def.options ? Number(p.option) : 0;
    if (def.options && !(option === 0 || option === 1)) return 'Pick one side of the card.';
    if (!this.optionOk(me, def, option)) return 'No one to target with that side.';
    for (const inp of inputsFor(def, option)) {
      const v = p[inp.name];
      if (inp.kind === 'player') {
        if (!this.candidates(me, inp).includes(v)) return `${inp.label} Pick a player.`;
        if (inp.distinct && v === p.target) return 'Pick two different players.';
      } else if (inp.kind === 'amount') {
        if (!inp.choices.includes(Number(p.amount))) return 'Pick an amount.';
      } else if (inp.kind === 'text') {
        if (typeof v !== 'string') return 'Write a line.';
      }
    }
    return '';
  }

  // ---------- events ----------

  handle(event, actor, p) {
    if (this.dead) return { ok: false, error: 'The game is over.' };
    const me = actor.player && this.gold.has(actor.player.id) ? actor.player.id : null;
    const boss = actor.isHost || actor.isVip;
    switch (event) {
      case 'intro:skip':
        if (!boss || this.phase !== 'INTRO') return { ok: false };
        this.run(() => this.startRound(1));
        return { ok: true };
      case 'card:play': return me ? this.onPlay(me, p) : { ok: false };
      case 'turn:pass': {
        if (!me || !this.turn || this.turn.pid !== me || this.resolving) return { ok: false, error: 'Not your turn.' };
        if (this.hands.get(me).some((c) => !this.whyNot(me, c))) return { ok: false, error: 'You still have a card you can play.' };
        this.say(`${this.name(me)} has nothing to play.`);
        this.nextTurn();
        return { ok: true };
      }
      case 'prompt:answer': {
        const entry = this.asks.get(p.id);
        if (!me || !entry || entry.pid !== me) return { ok: false, error: 'That question has closed.' };
        const pr = entry.prompt;
        let v = p.value;
        if (pr.kind === 'choice' && !pr.choices.some((c) => c.value === v)) return { ok: false, error: 'Pick one.' };
        if (pr.kind === 'player' && !pr.candidates.includes(v)) return { ok: false, error: 'Pick a player.' };
        if (pr.kind === 'card' && !pr.cards.some((c) => c.uid === v)) return { ok: false, error: 'Pick a card.' };
        if (pr.kind === 'roll' || pr.kind === 'peek') v = 'ok';
        this.answer(p.id, v);
        return { ok: true };
      }
      case 'debt:free': return me ? this.onFreeDebt(me, p) : { ok: false };
      case 'blood:settle': return me ? this.onSettle(me, p) : { ok: false };
      case 'neg:give': return me ? this.onGive(me, p) : { ok: false };
      case 'neg:offer': return me ? this.onOffer(me, p) : { ok: false };
      case 'neg:respond': return me ? this.onRespond(me, p) : { ok: false };
      case 'neg:cancel': {
        if (!this.neg) return { ok: false };
        this.neg.offers = this.neg.offers.filter((o) => !(o.id === p.id && o.from === me));
        this.broadcast();
        return { ok: true };
      }
      case 'neg:bomb': return me ? this.onBomb(me, p) : { ok: false };
      case 'neg:ready': {
        if (!me || this.phase !== 'NEGOTIATE') return { ok: false };
        if (this.neg.ready.has(me)) this.neg.ready.delete(me); else this.neg.ready.add(me);
        if (this.seats.filter((id) => this.connected(id)).every((id) => this.neg.ready.has(id))) this.endNegotiation();
        this.broadcast();
        return { ok: true };
      }
      case 'neg:end':
        if (!boss || this.phase !== 'NEGOTIATE') return { ok: false };
        this.endNegotiation();
        return { ok: true };
      default:
        return { ok: false, error: 'Unknown action.' };
    }
  }

  onPlay(me, p) {
    const hand = this.hands.get(me);
    const card = hand.find((c) => c.uid === p.uid);
    if (!card) return { ok: false, error: 'That card is not in your hand.' };
    const def = BY_KEY[card.key];
    const asKnight = !!p.asKnight || !!def.knight;
    if (asKnight) {
      const why = this.whyNot(me, { key: 'knight' });
      if (why && why !== 'No one to target.') return { ok: false, error: why };
      if (this.isKing(me) && !this.lords().includes(p.target)) return { ok: false, error: 'Pick a Lord to protect.' };
    } else {
      const why = this.whyNot(me, card);
      if (why) return { ok: false, error: why };
      const bad = this.checkInputs(me, def, p);
      if (bad) return { ok: false, error: bad };
    }
    this.takeFromHand(me, card.uid);
    this.turn.playsLeft--;
    this.cancel('turn');
    const input = {
      option: def.options ? Number(p.option) : 0,
      target: p.target, target2: p.target2,
      amount: Number(p.amount) || 0,
      text: typeof p.text === 'string' ? p.text.replace(/\s+/g, ' ').trim().slice(0, 80) : '',
    };
    this.dice = [];
    this.stage = {
      id: newId(), key: asKnight ? null : card.key, by: me, faceDown: asKnight,
      option: input.option, target: input.target || null, target2: input.target2 || null,
      amount: input.amount || null, lines: [], announce: null, votes: null,
    };
    this.resolving = true;
    this.broadcast();
    this.run(async () => {
      try {
        if (asKnight) {
          const owner = this.isKing(me) ? p.target : me;
          this.front.get(owner).push({ ...card, real: !!def.knight, by: me, blind: this.isKing(me) });
          this.say(this.isKing(me)
            ? `${this.name(me)} places a card face down in front of ${this.name(owner)}. A Knight?`
            : `${this.name(me)} places a card face down. A Knight?`);
          this.broadcast();
          await this.sleep(T.SHOW);
        } else {
          await this.resolve(me, card, input);
          this.discard(card);
          this.broadcast();
          await this.sleep(T.SHOW);
        }
        await this.crownCheck();
      } finally {
        this.resolving = false;
        if (!this.dead) this.afterPlay();
      }
    });
    return { ok: true };
  }

  afterPlay() {
    if (this.phase !== 'PLAY' || !this.turn) return;
    if (this.turn.broken || this.turn.playsLeft <= 0) return this.nextTurn();
    if (!this.hands.get(this.turn.pid).length) return this.nextTurn();
    this.armTurnTimer();
    this.broadcast();
  }

  onFreeDebt(me, { id }) {
    const d = this.debts.find((x) => x.id === id);
    if (!d || d.creditor === me) return { ok: false, error: 'You can\'t pay that.' };
    if (this.gold.get(me) < 200) return { ok: false, error: 'You need 200 gold.' };
    this.move(me, d.creditor, 200, { by: me, chosen: true });
    this.debts = this.debts.filter((x) => x !== d);
    this.say(`${this.name(me)} pays ${this.name(d.creditor)} 200 and frees ${this.name(d.debtor)} from debt.`);
    this.crownCheck().then(() => this.broadcast());
    this.broadcast();
    return { ok: true };
  }

  onSettle(me, { id }) {
    const b = this.badBlood.find((x) => x.id === id);
    if (!b || (b.a !== me && b.b !== me)) return { ok: false, error: 'That isn\'t your feud.' };
    if (this.gold.get(me) < 200) return { ok: false, error: 'You need 200 gold.' };
    const other = b.a === me ? b.b : b.a;
    this.move(me, other, 200, { by: me, chosen: true });
    this.badBlood = this.badBlood.filter((x) => x !== b);
    this.say(`${this.name(me)} pays ${this.name(other)} 200. The Bad Blood is settled.`);
    this.crownCheck().then(() => this.broadcast());
    this.broadcast();
    return { ok: true };
  }

  onGive(me, { to, amount }) {
    if (this.phase !== 'NEGOTIATE') return { ok: false, error: 'Only during Negotiation.' };
    amount = Number(amount);
    if (![100, 200, 300, 400].includes(amount)) return { ok: false, error: 'Pick an amount.' };
    if (to === me || !this.gold.has(to)) return { ok: false, error: 'Pick a player.' };
    if (this.gold.get(me) < amount) return { ok: false, error: 'You don\'t have that much.' };
    const got = this.neg.received.get(to) || 0;
    if (got + amount > NEG_CAP) return { ok: false, error: `${this.name(to)} can receive only ${NEG_CAP - got} more this round.` };
    this.move(me, to, amount, { by: me, chosen: true });
    this.neg.received.set(to, got + amount);
    this.say(`${this.name(me)} gives ${this.name(to)} ${amount} gold.`);
    this.crownCheck().then(() => this.broadcast());
    this.broadcast();
    return { ok: true };
  }

  // Card swaps: one card for one card, Lord to Lord.
  onOffer(me, { to, uid }) {
    if (this.phase !== 'NEGOTIATE') return { ok: false, error: 'Only during Negotiation.' };
    if (this.isKing(me) || !this.lords().includes(to) || to === me) return { ok: false, error: 'Lords swap cards with Lords.' };
    const card = this.hands.get(me).find((c) => c.uid === uid);
    if (!card) return { ok: false, error: 'Pick one of your cards.' };
    if (card.key === 'royalBomb') return { ok: false, error: 'Give the Royal Bomb away with its own button.' };
    this.neg.offers = this.neg.offers.filter((o) => !(o.from === me && o.to === to));
    this.neg.offers.push({ id: newId(), from: me, to, uid, key: card.key });
    this.broadcast();
    return { ok: true };
  }

  onRespond(me, { id, uid }) {
    if (!this.neg) return { ok: false };
    const o = this.neg.offers.find((x) => x.id === id && x.to === me);
    if (!o) return { ok: false, error: 'That offer is gone.' };
    this.neg.offers = this.neg.offers.filter((x) => x !== o);
    if (!uid) {
      this.broadcast();
      return { ok: true };
    }
    const mine = this.hands.get(me).find((c) => c.uid === uid);
    const theirs = this.hands.get(o.from).find((c) => c.uid === o.uid);
    if (!mine || !theirs || mine.key === 'royalBomb') { this.broadcast(); return { ok: false, error: 'Those cards are no longer there.' }; }
    this.takeFromHand(me, mine.uid);
    this.takeFromHand(o.from, theirs.uid);
    this.hands.get(me).push(theirs);
    this.hands.get(o.from).push(mine);
    this.neg.offers = this.neg.offers.filter((x) => x.uid !== mine.uid && x.uid !== theirs.uid);
    this.say(`${this.name(o.from)} and ${this.name(me)} swap a card.`);
    this.broadcast();
    return { ok: true };
  }

  onBomb(me, { to }) {
    if (this.phase !== 'NEGOTIATE') return { ok: false, error: 'Only during Negotiation.' };
    const bomb = this.hands.get(me).find((c) => c.key === 'royalBomb');
    if (!bomb) return { ok: false, error: 'You have no Royal Bomb.' };
    if (to && (!this.lords().includes(to) || to === me)) return { ok: false, error: 'Give it to a Lord.' };
    this.takeFromHand(me, bomb.uid);
    if (to) {
      this.hands.get(to).push(bomb);
      this.say(`${this.name(me)} hands the Royal Bomb to ${this.name(to)}!`);
    } else {
      this.discard(bomb);
      this.say(`${this.name(me)} throws out the Royal Bomb.`);
    }
    this.refill(me);
    this.broadcast();
    return { ok: true };
  }

  // ---------- card effects ----------

  async resolve(me, card, x) {
    const N = (id) => this.name(id);
    const K = this.kingId;
    const t = x.target;
    const t2 = x.target2;
    const by = { by: me };
    const self = { by: me, chosen: true };
    this.say(`${N(me)} plays ${this.cardName(card.key)}.`);
    this.broadcast();

    switch (card.key) {
      case 'actors':
        this.announce(x.option === 0 ? `Everyone: thank ${N(K)} for their glorious rule!` : `Everyone: laugh at ${N(t)}!`);
        return;

      case 'allies': {
        const a = await this.choice(t, 'Allies', `${N(me)} played Allies on you. You choose.`,
          [{ value: 'give', label: `${N(me)} gains 100` }, { value: 'lose', label: 'I lose 200 to the bank' }], 'give');
        if (a === 'give') { this.gain(me, 100); this.say(`${N(t)} lets ${N(me)} gain 100.`); }
        else { this.move(t, BANK, 200, { by: t, chosen: true }); this.say(`${N(t)} would rather lose 200!`); }
        return;
      }

      case 'badBlood':
        this.badBlood.push({ id: newId(), owner: me, a: t, b: t2 });
        this.say(`Bad Blood between ${N(t)} and ${N(t2)}. ${N(me)} gains 200 every round until one pays the other 200.`);
        return;

      case 'beggars': {
        const poor = this.lords().filter((id) => this.gold.get(id) <= 300);
        poor.forEach((id) => this.gain(id, 200));
        this.say(poor.length ? `${poor.map(N).join(', ')} gain 200.` : 'No Lord is poor enough.');
        return;
      }

      case 'betrayal': {
        for (const bet of this.bets.filter((b) => b.kind === 'hindsight' && b.on === me)) {
          this.say(`${N(bet.by)} saw it coming! Hindsight pays 300.`);
          this.gain(bet.by, 300);
        }
        this.bets = this.bets.filter((b) => !(b.kind === 'hindsight' && b.on === me));
        this.announce(`${N(me)} betrays ${N(t)}! Will any Lord back them?`);
        const voters = this.lords().filter((id) => id !== me && id !== t);
        const votes = await this.vote(voters, 'Betrayal', `${N(me)} wants all of ${N(t)}'s gold. Back them? Say it out loud too.`, 'Back the betrayal', 'Stay out');
        this.stage.votes = voters.map((id, i) => ({ pid: id, yes: votes[i] === 'yes' }));
        this.stage.announce = null;
        if (!votes.includes('yes')) { this.say('No one backs the betrayal. It fails.'); return; }
        const f = this.front.get(t);
        const real = f.find((c) => c.real);
        if (real) {
          f.splice(f.indexOf(real), 1);
          this.discard(real);
          this.say(`A Knight protects ${N(t)}! The betrayal fails.`);
          return;
        }
        if (f.length) {
          const bluff = f.shift();
          this.discard(bluff);
          this.say(`${N(t)}'s Knight was a bluff (${this.cardName(bluff.key)}).`);
        }
        const took = this.move(t, me, this.gold.get(t), { by: me, betrayal: true });
        this.say(`${N(me)} takes all ${took} of ${N(t)}'s gold!`);
        return;
      }

      case 'betrayKing': {
        this.announce(`${N(me)} moves against the King! Two players must back them.`);
        const voters = this.everyone().filter((id) => id !== me && id !== K);
        const votes = await this.vote(voters, 'Betray the King', `${N(me)} wants the crown. Back them?`, 'Back the rebel', 'Stay out');
        this.stage.votes = voters.map((id, i) => ({ pid: id, yes: votes[i] === 'yes' }));
        this.stage.announce = null;
        if (votes.filter((v) => v === 'yes').length < 2) { this.say('Not enough support. The plot fails.'); return; }
        // King Maker, out of turn.
        const makers = this.lords().filter((id) => this.hands.get(id).some((c) => c.key === 'kingMaker'));
        const sides = await Promise.all(makers.map((id) => this.choice(id, 'King Maker', `${N(me)} is betraying the King. Play King Maker? If your side loses, you pay 300.`,
          [{ value: 'king', label: 'Back the King (+1)' }, { value: 'rebel', label: 'Back the rebel (−1)' }, { value: 'no', label: 'Keep it' }], 'no', T.VOTE)));
        let mod = 0;
        const backers = [];
        makers.forEach((id, i) => {
          if (sides[i] === 'no') return;
          const c = this.hands.get(id).find((h) => h.key === 'kingMaker');
          this.takeFromHand(id, c.uid);
          this.discard(c);
          this.refill(id);
          mod += sides[i] === 'king' ? 1 : -1;
          backers.push({ id, side: sides[i] });
          this.say(`${N(id)} plays King Maker for the ${sides[i] === 'king' ? 'King (+1)' : 'rebel (−1)'}.`);
        });
        this.broadcast();
        const r = await this.roll(K, 'The King rolls');
        const total = r + mod;
        if (mod) this.say(`The King rolls ${r}${mod > 0 ? '+' : '−'}${Math.abs(mod)} = ${total}.`);
        const rebelWins = total <= 3;
        for (const b of backers) {
          if ((b.side === 'king') === rebelWins) {
            this.say(`${N(b.id)} backed the losing side and pays 300.`);
            this.move(b.id, BANK, 300, { by: b.id, chosen: true });
          }
        }
        if (rebelWins) this.crown(me, 'The King falls!', { swapGold: true });
        else { this.gain(K, 200); this.say(`The King holds the throne and gains 200.`); }
        return;
      }

      case 'council':
        if (x.option === 0) {
          const voters = this.everyone().filter((id) => id !== me);
          const votes = await this.vote(voters, 'Council Meeting', `${N(me)} calls the council. If everyone says yes, they take 100 from the King.`, 'Yes', 'No');
          this.stage.votes = voters.map((id, i) => ({ pid: id, yes: votes[i] === 'yes' }));
          if (votes.every((v) => v === 'yes')) { const g = this.move(K, me, 100, by); this.say(`The council agrees. ${N(me)} takes ${g} from the King.`); }
          else { this.move(me, BANK, 100, self); this.say(`The council says no. ${N(me)} loses 100.`); }
        } else {
          this.draw(me, 2);
          this.announce(`${N(me)} draws two cards and must praise ${N(K)}!`);
        }
        return;

      case 'divineRight': {
        const r = await this.roll(me, 'Divine Right: 5 or 6 wins');
        if (r >= 5) { this.gain(me, 1200); this.say(`Heaven smiles on ${N(me)}! +1200.`); }
        else this.say('Heaven is silent.');
        return;
      }

      case 'grudge': {
        const whose = t2 === t ? 'you' : N(t2);
        const a = await this.choice(t, 'Grudge', `${N(me)} wants to take 200 from ${whose}. Do you agree? If not, ${N(me)} loses 100.`,
          [{ value: 'yes', label: 'Agree' }, { value: 'no', label: 'Refuse' }], 'no');
        if (a === 'yes') { const g = this.move(t2, me, 200, by); this.say(`${N(t)} agrees. ${N(me)} takes ${g} from ${N(t2)}.`); }
        else { this.move(me, BANK, 100, self); this.say(`${N(t)} refuses. ${N(me)} loses 100.`); }
        return;
      }

      case 'helpingHand':
      case 'kHelpingHand':
        this.draw(me, 2);
        this.turn.playsLeft += 1;
        this.say(`${N(me)} draws 2 and gets an extra play.`);
        return;

      case 'hindsight':
      case 'scout':
        this.bets.push({ id: newId(), kind: card.key, by: me, on: t, untilRound: this.round + 1 });
        this.say(card.key === 'scout'
          ? `${N(me)} bets ${N(t)} will be King by the end of next round.`
          : `${N(me)} bets ${N(t)} will play Betrayal by the end of next round.`);
        return;

      case 'icarus': {
        const r = await this.roll(me, 'Icarus: 4 or more flies');
        const others = this.lords().filter((id) => id !== me);
        if (r >= 4) { others.forEach((id) => this.move(id, me, 100, by)); this.say(`${N(me)} soars! Every other Lord pays 100.`); }
        else { others.forEach((id) => this.move(me, id, 100, self)); this.say(`${N(me)} falls and pays every Lord 100.`); }
        return;
      }

      case 'indebted': {
        const r = await this.roll(me, 'Indebted: 3 or more');
        if (r >= 3) { this.debts.push({ id: newId(), creditor: me, debtor: t }); this.say(`${N(t)} now owes ${N(me)} 100 every round.`); }
        else this.say(`${N(t)} slips the chains.`);
        return;
      }

      case 'isolation':
        this.isolation.push({ pid: me, mode: x.option === 0 ? 'look' : 'gold', n: this.turnsTaken.get(me) });
        this.say(x.option === 0 ? `No one can look at ${N(me)}'s cards until the end of their next turn.` : `No one can take ${N(me)}'s gold until the end of their next turn.`);
        return;

      case 'loyalty':
        if (x.option === 0) {
          if (t === K) { const g = this.move(K, me, 100, by); this.say(`The King pays ${N(me)} ${g}.`); return; }
          const a = await this.choice(t, 'Loyalty', `${N(me)} played Loyalty on you.`,
            [{ value: 'pay', label: `I pay ${N(me)} 100` }, { value: 'king', label: `The King pays ${N(me)} 100` }], 'king');
          if (a === 'pay') { this.move(t, me, 100, { by: t, chosen: true }); this.say(`${N(t)} pays ${N(me)} 100.`); }
          else { const g = this.move(K, me, 100, by); this.say(`${N(t)} makes the King pay ${N(me)} ${g}.`); }
        } else {
          const g = this.move(t, K, 100, by);
          if (g) this.announce(`${N(t)} pays the King ${g} and must pledge their loyalty!`);
        }
        return;

      case 'meat': {
        const [a, b] = await this.rollMany([me, t], 'Meat for Meat');
        if (a > b) { const g = this.move(t, me, 200, by); this.say(`${N(me)} wins and takes ${g} from ${N(t)}.`); }
        else this.say(`${N(me)} doesn't roll higher. Nothing happens.`);
        return;
      }

      case 'champion': {
        this.announce(`${N(me)} names ${N(t)} the People's Champion!`);
        const voters = this.lords().filter((id) => id !== t && id !== me);
        const votes = await this.vote(voters, "People's Champion", `Should ${N(t)} challenge the King? Every Lord must agree.`, 'Agree', 'Refuse');
        this.stage.votes = voters.map((id, i) => ({ pid: id, yes: votes[i] === 'yes' }));
        this.stage.announce = null;
        if (!votes.every((v) => v === 'yes')) { this.say('The Lords are not united. Nothing happens.'); return; }
        for (let i = 0; i < 6; i++) {
          const [c, k] = await this.rollMany([t, K], 'Champion against the King');
          if (c === k) { this.say('A tie. Roll again!'); continue; }
          if (c > k) this.crown(t, 'The people have spoken!', { swapGold: true });
          else this.say('The King beats the Champion.');
          return;
        }
        return;
      }

      case 'royalBomb':
        this.announce(`💥 ${N(me)} sets off the Royal Bomb!`);
        for (const id of this.lords()) this.move(id, BANK, 800, id === me ? self : by);
        this.say('Every Lord loses 800.');
        return;

      case 'shadowDeal':
        this.gain(t, x.amount);
        this.say(`${N(me)} gives ${N(t)} ${x.amount} from the bank.`);
        return;

      case 'subRosa':
      case 'kSubRosa': {
        const knightMode = card.key === 'subRosa' && x.option === 1;
        if (this.isolated(t, 'look')) { this.say(`${N(t)} is in Isolation. No one can look.`); return; }
        if (this.watched(t) && !this.isKing(me)) { this.say(`${N(t)} is under the King's Eye. ${N(me)} pays the bank 100.`); this.move(me, BANK, 100, self); }
        if (knightMode) {
          const f = pick(this.front.get(t));
          this.say(`${N(me)} peeks at a face-down card in front of ${N(t)}.`);
          this.broadcast();
          await this.ask(me, { kind: 'peek', title: `${N(t)}'s face-down card`, text: f.real ? 'It\'s a real Knight.' : `It's a bluff: ${this.cardName(f.key)}.`, cards: [{ uid: f.uid, key: f.key }] }, T.PEEK, 'ok');
          return;
        }
        this.say(`${N(me)} looks at ${N(t)}'s hand.`);
        this.broadcast();
        const look = () => this.hands.get(t).map((c) => ({ uid: c.uid, key: c.key }));
        await this.ask(me, { kind: 'peek', title: `${N(t)}'s hand`, text: 'Remember what you see.', cards: look() }, T.PEEK, 'ok');
        if (this.isKing(t)) return;
        const r = await this.roll(me, 'Sub Rosa: 4 or more');
        if (r < 4) { this.say('No luck.'); return; }
        const list = look().filter((c) => c.key !== 'royalBomb');
        if (!list.length) return;
        const steal = card.key === 'subRosa';
        const uid = await this.ask(me, { kind: 'card', title: steal ? 'Take a card' : 'Throw out a card', text: `From ${N(t)}'s hand.`, cards: list }, T.PROMPT, pick(list).uid);
        const c = this.takeFromHand(t, uid);
        if (c) {
          if (steal) { this.hands.get(me).push(c); this.say(`${N(me)} takes a card from ${N(t)}.`); }
          else { this.discard(c); this.say(`${N(me)} throws out ${N(t)}'s ${this.cardName(c.key)}.`); }
          this.refill(t);
        }
        return;
      }

      case 'subsidies': {
        for (const id of this.lords()) {
          const g = this.gold.get(id);
          const add = g === 0 ? 300 : g <= 300 ? 200 : g <= 500 ? 100 : 0;
          if (add) this.gain(id, add);
        }
        this.say('Subsidies paid to the poorer Lords.');
        return;
      }

      case 'suppress': {
        const r = await this.roll(K, 'The King rolls: 1–3 fails');
        if (r <= 3) {
          this.gain(me, 200);
          this.lords().filter((id) => id !== me).forEach((id) => this.gain(id, 100));
          this.say(`The King fails! ${N(me)} gains 200 and every other Lord 100.`);
        } else this.say('The King crushes the rebellion.');
        return;
      }

      case 'tithe': {
        const cands = this.lords().filter((id) => id !== me);
        const who = await this.pickPlayer(t, 'Tithe', `${N(me)} demands a tithe. Pick a Lord who pays them 100.`, cands, pick(cands));
        const g = this.move(who, me, 100, by);
        this.say(`${N(t)} picks ${N(who)}, who pays ${N(me)} ${g}.`);
        return;
      }

      case 'unprotected': {
        const r = await this.roll(me, 'Unprotected: 5 or 6');
        if (r < 5) { this.say('The Knights stand firm.'); return; }
        let n = 0;
        for (const id of this.everyone().filter((id) => id !== me)) {
          const f = this.front.get(id);
          n += f.length;
          f.forEach((c) => this.discard(c));
          f.length = 0;
        }
        this.say(`${n} face-down card${n === 1 ? '' : 's'} thrown out.`);
        return;
      }

      case 'wrath':
        if (x.option === 0) {
          this.move(me, BANK, 100, self);
          const g = this.move(t, BANK, 300, by);
          this.say(`${N(me)} loses 100. ${N(t)} loses ${g}.`);
        } else {
          const g = this.move(t, BANK, 100, by);
          this.say(`${N(t)} loses ${g}.`);
        }
        return;

      // ---------- King cards ----------

      case 'plague': {
        const lords = shuffle(this.lords());
        const rolls = await this.rollMany(lords, 'Black Plague: a 1 is deadly');
        const hit = [];
        for (let i = 0; i < lords.length; i += 2) {
          const pair = lords.slice(i, i + 2);
          const rs = rolls.slice(i, i + 2);
          if (rs.includes(1)) hit.push(...(pair.length === 2 ? pair : rs[0] === 1 ? pair : []));
        }
        hit.forEach((id) => this.move(id, BANK, 200, by));
        this.say(hit.length ? `The plague strikes ${hit.map(N).join(', ')}. −200 each.` : 'The plague passes everyone by.');
        return;
      }

      case 'eyeForEye': {
        this.move(me, BANK, 100, self);
        const g = this.move(t, BANK, 300, by);
        this.say(`The King loses 100. ${N(t)} loses ${g}.`);
        return;
      }

      case 'bendKnee': {
        if (this.gold.get(t) < 300) { this.announce(`${N(t)} can't pay, so must thank the King for everything!`); return; }
        const a = await this.choice(t, 'Bend the Knee', 'Thank the King out loud for everything they have done for you, or pay 300.',
          [{ value: 'thank', label: 'I\'ll thank them' }, { value: 'pay', label: 'Pay 300 instead' }], 'thank');
        if (a === 'pay') { this.move(t, BANK, 300, { by: t, chosen: true }); this.say(`${N(t)} refuses and pays 300.`); }
        else this.announce(`${N(t)} bends the knee and thanks the King!`);
        return;
      }

      case 'anchor': {
        const a = await this.choice(t, 'Anchor', `Lose 200 to the bank, or ${N(t2)} pays the King 100.`,
          [{ value: 'self', label: 'I lose 200' }, { value: 'other', label: `${N(t2)} pays 100` }], 'self');
        if (a === 'self') { this.move(t, BANK, 200, { by: t, chosen: true }); this.say(`${N(t)} takes the loss: −200.`); }
        else { const g = this.move(t2, K, 100, by); this.say(`${N(t)} sinks ${N(t2)}, who pays the King ${g}.`); }
        return;
      }

      case 'loyalDog':
        this.gain(t, x.amount);
        this.announce(`${N(t)} gets ${x.amount} and must say: "Thank you, my King. I pledge my loyalty to you, my King."`);
        return;

      case 'madKing': {
        const all = this.everyone();
        const rolls = await this.rollMany(all, 'Mad King: don\'t roll a 1');
        const hit = [];
        all.forEach((id, i) => {
          if (rolls[i] !== 1) return;
          hit.push(id);
          if (id === me) this.move(me, BANK, 500, self);
          else this.move(id, BANK, 300, by);
        });
        this.say(hit.length ? `${hit.map(N).join(', ')} rolled a 1.` : 'Nobody rolled a 1.');
        return;
      }

      case 'debtCollector': {
        const cands = this.everyone().filter((id) => id !== t);
        const dflt = pick(this.lords().filter((id) => id !== t)) || pick(cands);
        const who = await this.pickPlayer(t, 'Debt Collector', 'Pick someone who loses 200 to the bank.', cands, dflt);
        const g = this.move(who, BANK, 200, { by: t, chosen: who === t });
        this.say(`${N(t)} sends the collector to ${N(who)}: −${g}.`);
        return;
      }

      case 'parrot': {
        const line = x.text || 'Polly wants a cracker!';
        const a = await this.choice(t, 'Royal Parrot', `Pay 100 and repeat in a high voice: "${line}". Or refuse and pay 300.`,
          [{ value: 'comply', label: 'Squawk it (pay 100)' }, { value: 'refuse', label: 'Refuse (pay 300)' }], 'comply');
        if (a === 'comply') { this.move(t, BANK, 100, { by: t, chosen: true }); this.announce(`${N(t)}, in your highest voice: "${line}"`); }
        else { this.move(t, BANK, 300, { by: t, chosen: true }); this.say(`${N(t)} refuses to squawk and pays 300.`); }
        return;
      }

      case 'tides':
        this.tides = { a: t, b: t2, by: me, n: this.turnsTaken.get(me) };
        this.say(`Until the King's next turn, ${N(t)} and ${N(t2)} can only take gold from each other.`);
        return;

      case 'snakes': {
        this.announce(`${N(me)} puts ${N(t)} on trial. Lords, raise your hands?`);
        const voters = this.lords().filter((id) => id !== t);
        const votes = await this.vote(voters, 'Snakes', `Should ${N(t)} lose 300? If even one Lord says yes, they do.`, 'Raise my hand', 'Keep it down');
        this.stage.votes = voters.map((id, i) => ({ pid: id, yes: votes[i] === 'yes' }));
        this.stage.announce = null;
        if (votes.includes('yes')) { const g = this.move(t, BANK, 300, by); this.say(`A hand goes up. ${N(t)} loses ${g}.`); }
        else this.say(`No hands. ${N(t)} is spared.`);
        return;
      }

      case 'scapegoat': {
        const lords = this.lords();
        const picks = await Promise.all(lords.map((id) => {
          const cands = lords.filter((x2) => x2 !== id);
          return this.pickPlayer(id, 'Scapegoat', 'Vote for a Lord to lose 300.', cands, pick(cands));
        }));
        const tally = new Map();
        picks.forEach((id) => tally.set(id, (tally.get(id) || 0) + 1));
        this.stage.votes = lords.map((id, i) => ({ pid: id, on: picks[i] }));
        let top = Math.max(...tally.values());
        let goats = [...tally.keys()].filter((id) => tally.get(id) === top);
        while (goats.length > 1 && !this.dead) {
          this.say(`A tie between ${goats.map(N).join(' and ')}. Lowest roll is the scapegoat.`);
          const rs = await this.rollMany(goats, 'Scapegoat tie: lowest loses');
          const low = Math.min(...rs);
          goats = goats.filter((_, i) => rs[i] === low);
          top = low;
        }
        const g = this.move(goats[0], BANK, 300, by);
        this.say(`${N(goats[0])} is the scapegoat: −${g}.`);
        return;
      }

      case 'kingsEye':
        this.eyes.push({ pid: t, by: me, n: this.turnsTaken.get(me) });
        this.say(`${N(t)} is under the King's Eye until the King's next turn.`);
        return;

      case 'rideTogether': {
        let a = 0;
        let b = 0;
        for (let i = 0; i < 6 && a === b; i++) [a, b] = await this.rollMany([t, t2], 'We Ride Together: low roll loses');
        if (a === b) return;
        const loser = a < b ? t : t2;
        const split = await Promise.all([t, t2].map((id) => this.choice(id, 'We Ride Together',
          `${N(loser)} rolled lower and loses 200. Or you both lose 100 each, if you both agree.`,
          [{ value: 'yes', label: 'Split it: 100 each' }, { value: 'no', label: 'No split' }], 'no', T.VOTE)));
        if (split.every((s) => s === 'yes')) {
          this.move(t, BANK, 100, by);
          this.move(t2, BANK, 100, by);
          this.say(`${N(t)} and ${N(t2)} ride together and lose 100 each.`);
        } else {
          const g = this.move(loser, BANK, 200, by);
          this.say(`${N(loser)} loses ${g}.`);
        }
        return;
      }

      default:
        this.say('Nothing happens.');
    }
  }

  // ---------- views ----------

  publicView() {
    const waiting = [...this.asks.values()].map((a) => ({ pid: a.pid, kind: a.prompt.kind, title: a.prompt.title }));
    return {
      phase: this.phase,
      deadline: this.deadline,
      deadlineTotal: this.deadlineTotal,
      round: this.round,
      rounds: ROUNDS,
      dir: this.dir,
      kingId: this.kingId,
      seats: this.seats.map((id) => ({
        id,
        gold: this.gold.get(id),
        hand: this.hands.get(id).length,
        front: this.front.get(id).length,
        isKing: this.isKing(id),
      })),
      turn: this.turn && { pid: this.turn.pid, playsLeft: this.turn.playsLeft, deadline: this.turn.deadline, total: this.turn.total },
      stage: this.stage,
      dice: this.dice,
      waiting,
      log: this.log.slice(-16),
      effects: {
        badBlood: this.badBlood,
        debts: this.debts,
        bets: this.bets,
        isolation: this.isolation.map(({ pid, mode }) => ({ pid, mode })),
        eyes: this.eyes.map(({ pid }) => ({ pid })),
        tides: this.tides && { a: this.tides.a, b: this.tides.b },
      },
      negotiation: this.neg && {
        ready: [...this.neg.ready],
        received: Object.fromEntries(this.neg.received),
        cap: NEG_CAP,
      },
      decks: { lord: this.decks.lord.draw.length, king: this.decks.king.draw.length },
      crownFlash: this.crownFlash,
      resolving: !!this.resolving,
    };
  }

  viewFor(player) {
    const pub = this.publicView();
    if (!player || !this.gold.has(player.id)) return pub;
    const id = player.id;
    const mine = [...this.asks.values()].filter((a) => a.pid === id).map((a) => ({ ...a.prompt, deadline: a.deadline }));
    return {
      ...pub,
      me: {
        role: this.isKing(id) ? 'king' : 'lord',
        gold: this.gold.get(id),
        hand: this.hands.get(id).map((c) => ({ uid: c.uid, key: c.key, why: this.whyNot(id, c) })),
        front: this.front.get(id).map((c) => (c.blind ? { hidden: true } : { key: c.key, real: c.real })),
      },
      prompts: mine,
      offers: this.neg ? this.neg.offers.filter((o) => o.to === id || o.from === id) : [],
    };
  }

  onConnectionChange(player) {
    if (this.dead || !this.gold.has(player.id)) return;
    if (!player.connected) {
      if (this.turn && this.turn.pid === player.id && !this.resolving) this.armTurnTimer();
      for (const a of this.asks.values()) {
        if (a.pid !== player.id) continue;
        clearTimeout(a.timer);
        this.timers.delete(a.timer);
        a.deadline = Date.now() + T.AWAY_PROMPT;
        a.timer = this.later(() => this.answer(a.id, a.dflt, true), T.AWAY_PROMPT, 'ask');
      }
    }
    this.broadcast();
  }

  isOver() { return this.phase === 'END'; }

  dispose() {
    this.dead = true;
    for (const t of this.timers) { clearTimeout(t); if (t.reject) t.reject(DEAD); }
    this.timers.clear();
    for (const a of this.asks.values()) a.reject(DEAD);
    this.asks.clear();
  }
}

module.exports = {
  id: 'kings-and-lords',
  name: 'Kings & Lords',
  pitch: 'One crown. Many Lords. Bribe, betray and bluff your way to the throne.',
  minPlayers: 4,
  maxPlayers: 8,
  minutes: '40–60',
  cards: characterCards,
  createGame: (room, ctx) => new KingsGame(room, ctx),
  _internals: { KingsGame, T },
};

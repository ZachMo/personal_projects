// A Kings & Lords bot: plays random legal cards, answers every prompt at
// random, and trades a little during Negotiation. Used by the test and by
// `npm run playtest:kl`.
//
//   const stop = klBot(socket, playerId, { think: 2000, counts })

const { BY_KEY, inputsFor } = require('../games/kings-and-lords/cards/deck');

const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const emit = (s, ev, data) => new Promise((r) => s.emit(ev, data, r));

function candidates(st, me, inp) {
  const lords = st.seats.filter((s) => !s.isKing).map((s) => s.id);
  let list;
  if (inp.filter === 'otherLord') list = lords.filter((id) => id !== me);
  else if (inp.filter === 'anyLord') list = lords;
  else list = st.seats.map((s) => s.id).filter((id) => id !== me);
  if (inp.hasFront) list = list.filter((id) => st.seats.find((s) => s.id === id).front);
  return list;
}

function klBot(s, myId, { think = 0, counts = {}, onError = (e) => { throw e; } } = {}) {
  const bump = (k) => { counts[k] = (counts[k] || 0) + 1; };
  const check = (r, what) => { if (!r || !r.ok) onError(new Error(`${what}: ${r && r.error}`)); };
  let busy = false;
  let lastAct = 0;

  const act = async () => {
    const st = s.state;
    if (busy || !st || !st.me || !st.seats || !st.me.hand) return;
    if (think && Date.now() - lastAct < think) return;
    busy = true;
    try {
      const pr = (st.prompts || [])[0];
      if (pr) {
        bump('prompts');
        let value = 'ok';
        if (pr.kind === 'choice') value = rnd(pr.choices).value;
        if (pr.kind === 'player') value = rnd(pr.candidates);
        if (pr.kind === 'card') value = rnd(pr.cards).uid;
        await emit(s, 'prompt:answer', { id: pr.id, value });
        lastAct = Date.now();
        return;
      }
      if (st.phase === 'PLAY' && st.turn && st.turn.pid === myId && !st.resolving) {
        lastAct = Date.now();
        const ok = st.me.hand.filter((c) => !c.why);
        if (!ok.length) { await emit(s, 'turn:pass'); return; }
        const c = rnd(ok);
        const def = BY_KEY[c.key];
        const lords = st.seats.filter((x) => !x.isKing && x.id !== myId).map((x) => x.id);
        if (Math.random() < 0.08 && !def.knight) {
          bump('bluffs');
          check(await emit(s, 'card:play', { uid: c.uid, asKnight: true, target: rnd(lords) }), 'bluff');
          return;
        }
        const options = def.options ? [0, 1] : [0];
        const option = rnd(options.filter((o) => inputsFor(def, o).filter((i) => i.kind === 'player')
          .every((i) => candidates(st, myId, i).length >= (i.distinct ? 2 : 1))));
        const p = { uid: c.uid, option };
        for (const inp of inputsFor(def, option)) {
          if (inp.kind === 'player') p[inp.name] = rnd(candidates(st, myId, inp).filter((id) => !(inp.distinct && id === p.target)));
          else if (inp.kind === 'amount') p.amount = rnd(inp.choices);
          else p.text = 'I am a pretty bird';
        }
        if (def.knight && st.me.role === 'king') p.target = rnd(lords);
        check(await emit(s, 'card:play', p), `play ${c.key}`);
        bump('plays');
        return;
      }
      if (st.phase === 'NEGOTIATE' && st.negotiation) {
        lastAct = Date.now();
        const others = st.seats.map((x) => x.id).filter((id) => id !== myId);
        for (const o of st.offers.filter((x) => x.to === myId)) {
          const mine = st.me.hand.filter((h) => h.key !== 'royalBomb');
          const r = await emit(s, 'neg:respond', { id: o.id, uid: Math.random() < 0.5 && mine.length ? rnd(mine).uid : null });
          if (r.ok) bump('swaps');
        }
        const roll = Math.random();
        if (roll < 0.15 && st.me.gold >= 100) { const r = await emit(s, 'neg:give', { to: rnd(others), amount: 100 }); if (r.ok) bump('gives'); }
        else if (roll < 0.3 && st.me.role === 'lord') {
          const lords = st.seats.filter((x) => !x.isKing && x.id !== myId).map((x) => x.id);
          const mine = st.me.hand.filter((h) => h.key !== 'royalBomb');
          if (lords.length && mine.length) await emit(s, 'neg:offer', { to: rnd(lords), uid: rnd(mine).uid });
        } else if (roll < 0.33 && st.me.hand.some((h) => h.key === 'royalBomb')) await emit(s, 'neg:bomb', {});
        else if (!st.negotiation.ready.includes(myId) && roll > 0.85) await emit(s, 'neg:ready');
      }
      for (const d of st.effects.debts) if (d.debtor === myId && Math.random() < 0.05) await emit(s, 'debt:free', { id: d.id });
    } catch (e) {
      onError(e);
    } finally {
      busy = false;
    }
  };
  s.on('state:update', () => setTimeout(act, 1));
  const iv = setInterval(act, think ? 250 : 30);
  return () => clearInterval(iv);
}

module.exports = { klBot };

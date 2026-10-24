// Kings & Lords: the host screen. Shared on the call, so it shows only public
// things: gold, card counts, the card in play, dice and votes. Never a hand.

(function () {
  const GAME_ID = 'kings-and-lords';
  const stage = ZB.$('#stage');
  const timerEl = ZB.$('#timer');
  const params = new URLSearchParams(location.search);
  const esc = ZB.esc;

  let room = null;
  let state = null;
  let built = false;
  const last = {}; // the html last written to each section, so unchanged parts don't flicker
  const seen = { stage: null, announce: null, crown: null, round: 0, phase: null, dice: new Set(), log: null };

  const HOW_TO = [
    'One player is the <b>King</b>. Everyone else is a <b>Lord</b>.',
    'Have <b>more gold than the King</b> and the crown is yours, at once.',
    'Each round the King plays 3 cards, then each Lord plays 2. Then two minutes of <b>Negotiation</b>: trade gold, swap cards, make promises. Nothing is binding.',
    'Whoever is King after <b>round 4</b> wins.',
  ];

  // ---------- connecting ----------

  async function connectRoom() {
    const code = (params.get('code') || '').toUpperCase();
    if (code && ZB.getHostToken(code)) {
      const res = await ZB.emit('host:rejoin', { code, hostToken: ZB.getHostToken(code) });
      if (res.ok) return setRoom(res);
    }
    const res = await ZB.emit('room:create', { gameId: GAME_ID });
    if (!res.ok) {
      stage.innerHTML = `<div class="overlay"><h2>Could not open a room</h2><p>${esc(res.error || '')}</p><a class="btn" href="/">Back to Zachbox</a></div>`;
      return;
    }
    ZB.setHostToken(res.code, res.hostToken);
    params.set('code', res.code);
    history.replaceState(null, '', `${location.pathname}?${params}`);
    setRoom(res);
  }

  function setRoom(res) {
    room = res;
    ZB.setCards(res.cards);
    const host = res.joinUrl.replace(/^https?:\/\//, '').replace(/\?.*$/, '');
    ZB.$('#roomtag').innerHTML = `${esc(host)} · <b>${esc(res.code)}</b>`;
    if (state) render();
  }

  ZB.socket.on('connect', connectRoom);
  ZB.socket.on('room:closed', (m) => {
    stage.innerHTML = `<div class="overlay"><h2>The court is closed</h2><p>${esc(m.reason)}</p><a class="btn" href="/host/${GAME_ID}">Host a new game</a></div>`;
  });
  ZB.onState((s) => { state = s; render(); });

  ZB.$('#mute').addEventListener('click', () => { ZB.$('#mute').textContent = SFX.toggle() ? '🔇' : '🔊'; });
  ZB.$('#mute').textContent = SFX.muted ? '🔇' : '🔊';

  const quitBtn = ZB.$('#quit');
  let quitArmed = null;
  quitBtn.addEventListener('click', async () => {
    if (!quitArmed) {
      quitBtn.textContent = 'Tap again to quit';
      quitBtn.classList.add('armed');
      quitArmed = setTimeout(() => { quitArmed = null; quitBtn.textContent = 'Quit to lobby'; quitBtn.classList.remove('armed'); }, 3000);
      return;
    }
    clearTimeout(quitArmed);
    quitArmed = null;
    quitBtn.textContent = 'Quit to lobby';
    SFX.hush();
    const r = await ZB.emit('game:lobby');
    if (!r.ok) ZB.toast(r.error || 'Could not quit.');
  });

  const soundPill = document.createElement('button');
  soundPill.className = 'sound-pill';
  soundPill.textContent = '🔊 Click anywhere for sound and the narrator';
  document.body.appendChild(soundPill);
  document.addEventListener('pointerdown', () => { SFX.unlock(); soundPill.remove(); }, { once: true });

  stage.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const ev = { start: 'game:start', skip: 'intro:skip', endneg: 'neg:end', rematch: 'game:rematch', lobby: 'game:lobby' }[b.dataset.act];
    if (!ev) return;
    const r = await ZB.emit(ev);
    if (!r.ok && r.error) ZB.toast(r.error);
  });

  // ---------- helpers ----------

  const cardOfPlayer = (id) => {
    const p = state.players.find((x) => x.id === id);
    return p ? ZB.card(p.cardId) : null;
  };
  const nameOf = (id) => (cardOfPlayer(id) || { name: 'Someone' }).name;
  const faceOf = (id) => { const c = cardOfPlayer(id); return c ? (c.face || c.avatar) : ''; };
  const isAway = (id) => { const p = state.players.find((x) => x.id === id); return !p || !p.connected; };
  const who = (id) => `<span class="who"><img src="${esc(faceOf(id))}" alt="">${esc(nameOf(id))}</span>`;

  function put(id, html) {
    if (last[id] === html) return;
    last[id] = html;
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }

  // ---------- rendering ----------

  function render() {
    if (!state || !room) return;
    quitBtn.classList.toggle('hidden', state.phase === 'LOBBY');
    if (state.phase === 'LOBBY') {
      built = false;
      for (const k of Object.keys(last)) delete last[k];
      ZB.$('#tracker').innerHTML = '';
      ZBHostLobby.render(stage, {
        state, room,
        title: 'Kings & Lords',
        tagline: 'One crown. Many Lords. Bribe, betray and bluff your way to the throne.',
        howTo: HOW_TO,
        listTitle: 'The royal court',
        startLabel: 'Begin the reign',
        noun: 'Lord',
        logo: '/shared/logo-gray.png',
        onStart: async () => { const r = await ZB.emit('game:start'); if (!r.ok) ZB.toast(r.error || 'Could not start.'); },
      });
      ZB.$('.lobby-rules') && ZB.$('.lobby-rules').insertAdjacentHTML('afterend', '<p class="credit">Based on <i>One King One Crown</i> (onecrown.store), CC BY-NC-SA 4.0.</p>');
      setTimer(null);
      return;
    }
    if (!built) {
      stage.innerHTML = `<div class="kl">
        <section class="table"><div class="ring" id="ring"></div><div class="center" id="center"></div></section>
        <aside class="side"><div id="effects"></div><div class="log" id="log"></div></aside>
      </div><div id="flash"></div>`;
      built = true;
    }
    put('tracker', trackerHtml());
    put('ring', seatsHtml());
    put('center', centerHtml());
    put('effects', effectsHtml());
    put('log', logHtml());
    sounds();
    tickTimer();
  }

  function trackerHtml() {
    if (!state.round) return '';
    return Array.from({ length: state.rounds }, (_, i) => {
      const r = i + 1;
      return `<span class="tr ${r === state.round ? 'on' : r < state.round ? 'past' : ''}">${r}<i>${r % 2 ? '↻' : '↺'}</i></span>`;
    }).join('');
  }

  function seatsHtml() {
    const n = state.seats.length;
    const fx = state.effects;
    const waiting = new Set(state.waiting.map((w) => w.pid));
    return state.seats.map((s, i) => {
      const a = (-90 + (360 / n) * i) * Math.PI / 180;
      const x = 50 + 41 * Math.cos(a);
      const y = 50 + 39 * Math.sin(a);
      const badges = [
        s.front ? `<span title="Face-down cards">🛡️×${s.front}</span>` : '',
        fx.isolation.some((z) => z.pid === s.id) ? '<span title="Isolation">🚪</span>' : '',
        fx.eyes.some((z) => z.pid === s.id) ? '<span title="King\'s Eye">🏰</span>' : '',
        fx.tides && (fx.tides.a === s.id || fx.tides.b === s.id) ? '<span title="Shifting Tides">🌊</span>' : '',
        fx.debts.some((d) => d.debtor === s.id) ? '<span title="In debt">⛓️</span>' : '',
      ].join('');
      const turn = state.turn && state.turn.pid === s.id;
      const ready = state.negotiation && state.negotiation.ready.includes(s.id);
      return `<div class="seat ${s.isKing ? 'king' : ''} ${turn ? 'turn' : ''} ${isAway(s.id) ? 'away' : ''} ${waiting.has(s.id) ? 'waiting' : ''}" style="left:${x}%;top:${y}%">
        ${s.isKing ? '<div class="crown">👑</div>' : ''}
        <img class="face" src="${esc(faceOf(s.id))}" alt="">
        <div class="sname">${esc(nameOf(s.id))}</div>
        <div class="sgold">${KLUI.gold(s.gold)}</div>
        <div class="sbadges"><span title="Cards in hand">🂠${s.hand}</span>${badges}</div>
        ${turn ? `<div class="tag">${state.turn.playsLeft} play${state.turn.playsLeft === 1 ? '' : 's'} left</div>` : ''}
        ${waiting.has(s.id) ? '<div class="tag wait">deciding…</div>' : ''}
        ${ready ? '<div class="tag ok">done</div>' : ''}
        ${isAway(s.id) ? '<div class="tag away">away</div>' : ''}
      </div>`;
    }).join('');
  }

  function stageHtml() {
    const st = state.stage;
    const by = st.by;
    const targets = [st.target, st.target2].filter(Boolean);
    const card = st.faceDown ? KLUI.backHtml('big') : KLUI.cardHtml(st.key, { option: st.option, cls: 'big' });
    const votes = st.votes ? `<div class="votes">${st.votes.map((v) => `<span class="vote ${v.on ? '' : v.yes ? 'yes' : 'no'}">${who(v.pid)}${v.on ? ` → ${esc(nameOf(v.on))}` : v.yes ? ' ✔' : ' ✖'}</span>`).join('')}</div>` : '';
    const waits = state.waiting.length ? `<div class="waits">Waiting on ${state.waiting.map((w) => `${esc(nameOf(w.pid))}${w.kind === 'roll' ? ' 🎲' : ''}`).join(', ')}</div>` : '';
    const lines = st.lines.slice(-4).map((l) => `<li>${esc(l)}</li>`).join('');
    return `<div class="play">
      <div class="play-card">${card}</div>
      <div class="play-info">
        <div class="eyebrow">${esc(nameOf(by))} plays${targets.length ? ` on ${targets.map((t) => esc(nameOf(t))).join(' & ')}` : ''}${st.amount ? ` · ${st.amount} gold` : ''}</div>
        ${st.announce ? `<div class="announce">${esc(st.announce)}</div>` : ''}
        ${diceHtml()}
        ${votes}
        <ul class="lines">${lines}</ul>
        ${waits}
      </div>
    </div>`;
  }

  function diceHtml() {
    if (!state.dice.length) return '';
    return `<div class="dice">${state.dice.slice(-8).map((d) => `<div class="die ${d.value == null ? 'rolling' : 'done'} ${d.value === 1 ? 'one' : d.value === 6 ? 'six' : ''}">
      <div class="pip">${d.value == null ? '🎲' : d.value}</div>${who(d.pid)}</div>`).join('')}</div>`;
  }

  function centerHtml() {
    switch (state.phase) {
      case 'INTRO':
        return `<div class="intro fade-up">
          <div class="eyebrow">The reign begins</div>
          <div class="intro-king"><img src="${esc(faceOf(state.kingId))}" alt=""><div><h1>${esc(nameOf(state.kingId))}</h1><p>starts as the King with ${KLUI.gold(1000)}</p></div></div>
          <p class="muted">Every Lord starts with ${KLUI.gold(600)}. Check your phone for your hand.</p>
          <button class="btn" data-act="skip">Start round 1</button>
        </div>`;
      case 'PLAY':
        if (state.stage) return stageHtml();
        if (state.turn) {
          return `<div class="whose fade-up">
            <img src="${esc(faceOf(state.turn.pid))}" alt="">
            <div class="eyebrow">Round ${state.round} · ${state.dir === 1 ? 'clockwise ↻' : 'counterclockwise ↺'}</div>
            <h1>${esc(nameOf(state.turn.pid))}'s turn</h1>
            <p class="muted">${state.turn.pid === state.kingId ? 'The King' : 'A Lord'} plays ${state.turn.playsLeft} more card${state.turn.playsLeft === 1 ? '' : 's'}.</p>
            ${diceHtml()}
          </div>`;
        }
        return `<div class="whose"><h1>Round ${state.round}</h1>${diceHtml()}</div>`;
      case 'NEGOTIATE': {
        const ready = state.negotiation ? state.negotiation.ready.length : 0;
        return `<div class="neg fade-up">
          <div class="eyebrow">Round ${state.round} of ${state.rounds}</div>
          <h1>Negotiation</h1>
          <p>Trade gold, swap cards, promise anything. <b>Nothing is binding.</b></p>
          <ul class="neg-rules"><li>Give gold from your phone. No one can receive more than ${KLUI.gold(state.negotiation ? state.negotiation.cap : 400)} this round.</li>
          <li>Lords swap cards one for one.</li><li>The Royal Bomb can be handed off or thrown out.</li></ul>
          <p class="muted">${ready} of ${state.seats.length} done${ready ? '' : '. Tap Done on your phone to end early.'}</p>
          ${diceHtml()}
          <button class="btn ghost sm" data-act="endneg">End negotiation</button>
        </div>`;
      }
      case 'ROUND_END':
        return `<div class="whose"><h1>Round ${state.round} is over</h1>${diceHtml()}</div>`;
      case 'END': {
        const ranked = state.seats.slice().sort((a, b) => (b.isKing - a.isKing) || b.gold - a.gold);
        return `<div class="end fade-up">
          <div class="eyebrow">After four rounds</div>
          <div class="winner"><div class="crown big">👑</div><img src="${esc(faceOf(state.kingId))}" alt=""><h1>${esc(nameOf(state.kingId))} rules!</h1></div>
          <ol class="standings">${ranked.map((s) => `<li>${who(s.id)} ${KLUI.gold(s.gold)}${s.isKing ? ' 👑' : ''}</li>`).join('')}</ol>
          <div class="end-btns"><button class="btn" data-act="rematch">Play again</button><button class="btn ghost" data-act="lobby">Back to lobby</button></div>
        </div>`;
      }
      default: return '';
    }
  }

  function effectsHtml() {
    const fx = state.effects;
    const rows = [];
    for (const b of fx.badBlood) rows.push(`⚡ <b>Bad Blood</b>: ${esc(nameOf(b.a))} vs ${esc(nameOf(b.b))}. ${esc(nameOf(b.owner))} gets 200 a round.`);
    for (const d of fx.debts) rows.push(`⛓️ <b>Debt</b>: ${esc(nameOf(d.debtor))} owes ${esc(nameOf(d.creditor))} 100 a round.`);
    for (const b of fx.bets) rows.push(`${b.kind === 'scout' ? '🌲' : '🔮'} <b>${b.kind === 'scout' ? 'Scout' : 'Hindsight'}</b>: ${esc(nameOf(b.by))} bets on ${esc(nameOf(b.on))} ${b.kind === 'scout' ? 'becoming King' : 'betraying'} by round ${b.untilRound}.`);
    for (const z of fx.isolation) rows.push(`🚪 <b>Isolation</b>: ${esc(nameOf(z.pid))} ${z.mode === 'look' ? 'hides their cards' : 'guards their gold'}.`);
    for (const z of fx.eyes) rows.push(`🏰 <b>King's Eye</b> watches ${esc(nameOf(z.pid))}.`);
    if (fx.tides) rows.push(`🌊 <b>Shifting Tides</b>: ${esc(nameOf(fx.tides.a))} and ${esc(nameOf(fx.tides.b))} take only from each other.`);
    return `<div class="eyebrow">In play</div>${rows.length ? `<ul class="fx">${rows.map((r) => `<li>${r}</li>`).join('')}</ul>` : '<p class="muted small">Nothing yet.</p>'}
      <div class="decks muted small">Lord deck ${state.decks.lord} · King deck ${state.decks.king}</div>`;
  }

  function logHtml() {
    return `<div class="eyebrow">The chronicle</div><ul>${state.log.slice().reverse().slice(0, 12).map((l, i) => `<li class="${i === 0 ? 'new' : ''}">${esc(l.text)}</li>`).join('')}</ul>`;
  }

  // ---------- sound, narrator and the crown flash ----------

  function sounds() {
    if (state.phase !== seen.phase) {
      seen.phase = state.phase;
      if (state.phase === 'NEGOTIATE') { SFX.gong(); SFX.say('Negotiation. Make your deals.'); }
      if (state.phase === 'END') { SFX.good(); SFX.say(`${nameOf(state.kingId)} rules the kingdom. Long live the King!`); }
      if (state.phase === 'INTRO') SFX.say(`${nameOf(state.kingId)} starts as the King.`);
    }
    if (state.phase === 'PLAY' && state.round !== seen.round) {
      seen.round = state.round;
      SFX.say(`Round ${state.round}.`);
    }
    const st = state.stage;
    if (st && st.id !== seen.stage) {
      seen.stage = st.id;
      SFX.submit();
      if (!st.faceDown && st.key) SFX.say(`${nameOf(st.by)} plays ${KL.BY_KEY[st.key].name}.`);
    }
    if (st && st.announce && st.announce !== seen.announce) { seen.announce = st.announce; SFX.say(st.announce); }
    for (const d of state.dice) {
      if (d.value != null && !seen.dice.has(d.id)) { seen.dice.add(d.id); SFX.tick(); }
    }
    const f = state.crownFlash;
    if (f && f.id !== seen.crown) {
      const stale = ZB.now() - f.at > 6000; // already old when this screen loaded
      seen.crown = f.id;
      if (!stale) {
        SFX.gong();
        SFX.say(`${nameOf(f.king)} is the new King!`);
        const el = ZB.$('#flash');
        el.innerHTML = `<div class="crown-flash"><div class="crown big">👑</div><img src="${esc(faceOf(f.king))}" alt=""><h1>${esc(nameOf(f.king))} is the new King!</h1><p>${esc(nameOf(f.old))} is now a Lord.</p></div>`;
        setTimeout(() => { el.innerHTML = ''; }, 4200);
      }
    }
  }

  // ---------- the countdown ----------

  function currentDeadline() {
    if (!state) return null;
    if (state.phase === 'PLAY' && state.turn && !state.resolving) return { at: state.turn.deadline, total: state.turn.total };
    if (state.deadline) return { at: state.deadline, total: state.deadlineTotal };
    return null;
  }

  function setTimer(d) {
    if (!d || !d.at) { timerEl.classList.add('off'); return; }
    const left = Math.max(0, (d.at - ZB.now()) / 1000);
    timerEl.classList.remove('off');
    timerEl.classList.toggle('low', left <= 10);
    timerEl.style.setProperty('--p', Math.min(1, left / ((d.total || 1) / 1000)));
    timerEl.querySelector('span').textContent = Math.ceil(left);
  }

  function tickTimer() { setTimer(state && state.phase !== 'LOBBY' ? currentDeadline() : null); }
  setInterval(tickTimer, 250);
})();

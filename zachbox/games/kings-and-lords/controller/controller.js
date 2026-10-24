// Kings & Lords: the phone. Shows this player's hand and asks them to choose,
// vote and roll. The server checks every move; this page only offers the
// moves that should work.

(function () {
  const code = decodeURIComponent(location.pathname.split('/').pop() || '').toUpperCase();
  const screen = ZB.$('#screen');
  const clock = ZB.$('#clock');
  const esc = ZB.esc;

  let state = null;
  let ended = null;
  let sending = false;
  let lastHtml = '';
  // What the player is picking right now, kept across state updates.
  let sel = null; // { uid, option, target, target2, amount, text, asKnight }
  const neg = { to: null, amount: 100, swapUid: null, swapTo: null, answer: {} };

  // ---------- connecting ----------

  async function join() {
    const token = ZB.getToken(code);
    if (!token) return location.replace(`/join?code=${code}`);
    const res = await ZB.emit('room:join', { code, token });
    if (!res.ok) return showEnded('Could not rejoin', res.error || 'That room is gone.', `/join?code=${code}`, 'Join a game');
    ZB.setToken(res.code, res.token);
    ZB.setCards(res.cards);
    if (!res.cardId && !res.inGame) return location.replace(`/join?code=${code}&pick=1`);
  }

  function showEnded(title, msg, href, label) {
    ended = true;
    screen.innerHTML = `<div class="wait"><h2>${esc(title)}</h2><p>${esc(msg)}</p><a class="btn" href="${href}">${esc(label)}</a></div>`;
    clock.textContent = '';
  }

  ZB.socket.on('connect', join);
  ZB.socket.on('room:kicked', (m) => showEnded('You left the court', m.reason, `/join?code=${code}`, 'Join again'));
  ZB.socket.on('room:closed', (m) => showEnded('The court is closed', m.reason, '/', 'Back to Zachbox'));
  ZB.onState((s) => { state = s; render(); });

  document.addEventListener('pointerdown', () => { ZB._wantAwake = true; ZB.keepAwake(); }, { once: true });
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  // ---------- helpers ----------

  const myId = () => state.me && state.me.id;
  const cardOfPlayer = (id) => { const p = state.players.find((x) => x.id === id); return p ? ZB.card(p.cardId) : null; };
  const nameOf = (id) => (cardOfPlayer(id) || { name: 'Someone' }).name;
  const faceOf = (id) => { const c = cardOfPlayer(id); return c ? (c.face || c.avatar) : ''; };
  const seat = (id) => state.seats.find((s) => s.id === id);
  const lords = () => state.seats.filter((s) => !s.isKing).map((s) => s.id);
  const isKing = () => state.me.role === 'king';
  const myTurn = () => state.phase === 'PLAY' && state.turn && state.turn.pid === myId() && !state.resolving;

  function candidates(inp) {
    const me = myId();
    let list;
    if (inp.filter === 'otherLord') list = lords().filter((id) => id !== me);
    else if (inp.filter === 'anyLord') list = lords();
    else list = state.seats.map((s) => s.id).filter((id) => id !== me);
    if (inp.hasFront) list = list.filter((id) => seat(id).front);
    return list;
  }

  async function send(event, payload) {
    if (sending) return { ok: false };
    sending = true;
    const r = await ZB.emit(event, payload);
    sending = false;
    if (!r.ok && r.error) ZB.toast(r.error);
    return r;
  }

  const chip = (id, on, data) => `<button class="pchip ${on ? 'on' : ''}" ${data}><img src="${esc(faceOf(id))}" alt=""><span>${esc(nameOf(id))}</span><small>${seat(id) ? seat(id).gold : ''}</small></button>`;

  // ---------- rendering ----------

  function render() {
    if (ended || !state || !state.me) return;
    renderBar();
    // Keep focus and caret in a text box across re-renders.
    const focused = document.activeElement && document.activeElement.id;
    const caret = focused && document.activeElement.selectionStart;
    const html = screenHtml();
    if (html === lastHtml) return;
    lastHtml = html;
    screen.innerHTML = html;
    if (focused) {
      const el = document.getElementById(focused);
      if (el) { el.focus(); try { el.setSelectionRange(caret, caret); } catch {} }
    }
  }

  function renderBar() {
    const c = ZB.card(state.me.cardId);
    const role = state.me.role ? `<span class="chip ${state.me.role === 'king' ? '' : 'dim'}">${state.me.role === 'king' ? '👑 King' : 'Lord'}</span>` : '';
    const gold = state.me.gold != null ? KLUI.gold(state.me.gold) : '';
    ZB.$('#me').innerHTML = c ? `<img src="${esc(c.face || c.avatar)}" alt=""><span class="nm">${esc(c.name)}</span>${role}${gold}` : '';
  }

  function screenHtml() {
    if (state.phase === 'LOBBY') return lobbyHtml();
    if (!state.me.role) return `<div class="wait"><h2>A game is underway</h2><p class="muted">Wait for the next one.</p></div>`;
    if (state.prompts && state.prompts.length) return promptHtml(state.prompts[0]);
    switch (state.phase) {
      case 'INTRO': return introHtml();
      case 'PLAY': return playHtml();
      case 'NEGOTIATE': return negHtml();
      case 'ROUND_END': return `<div class="wait"><div class="spin">⏳</div><h2>Round ${state.round} is over</h2></div>`;
      case 'END': return endHtml();
      default: return '';
    }
  }

  function lobbyHtml() {
    const l = state.lobby;
    const need = Math.max(0, l.minPlayers - l.players.length);
    const c = ZB.card(state.me.cardId);
    return `<div class="lobby">
      <img class="logo" src="/shared/logo-gray.png" alt="Zachbox Games">
      <h1 class="center">You're at court!</h1>
      ${c ? `<div class="eyes-me">${ZB.cardHtml(c.id, { eyes: true })}</div>` : ''}
      <a class="btn ghost block" href="/join?code=${code}&pick=1">Change character</a>
      <p class="center muted">${l.players.length} of ${l.maxPlayers} Lords seated.${need ? ` Need ${need} more.` : ''}</p>
      ${state.me.isVip
        ? `<button class="btn block" data-act="start" ${l.canStart ? '' : 'disabled'}>Begin the reign</button><p class="center small muted">You're the VIP: you can start the game.</p>`
        : '<p class="center">Waiting for the host or the VIP to start…</p>'}
    </div>`;
  }

  function introHtml() {
    const king = isKing();
    return `<div class="intro">
      <div class="role ${king ? 'king' : ''}">
        <div class="role-icon">${king ? '👑' : '🛡️'}</div>
        <h1>${king ? 'You are the King' : 'You are a Lord'}</h1>
        <p>${king ? 'Stay the richest. Split the Lords, buy them, crush them.' : 'Get more gold than the King and the crown is yours. Make friends. Then betray them.'}</p>
        <p>You start with ${KLUI.gold(state.me.gold)}.</p>
      </div>
      ${handHtml(false)}
      ${state.me.isVip ? '<button class="btn block" data-act="skip">Start round 1</button>' : ''}
    </div>`;
  }

  // The card in play, as a strip at the top.
  function statusHtml() {
    if (state.phase !== 'PLAY') return '';
    const st = state.stage;
    if (st) {
      const name = st.faceDown ? 'a face-down card' : KL.BY_KEY[st.key].name;
      const line = st.announce || st.lines[st.lines.length - 1] || '';
      return `<div class="status"><b>${esc(nameOf(st.by))}</b> plays ${esc(name)}${st.target ? ` on ${esc(nameOf(st.target))}` : ''}${line ? `<div class="sline">${esc(line)}</div>` : ''}</div>`;
    }
    if (state.turn) return `<div class="status">${state.turn.pid === myId() ? '<b>Your turn!</b>' : `<b>${esc(nameOf(state.turn.pid))}</b>'s turn`} · Round ${state.round}</div>`;
    return '';
  }

  function playHtml() {
    const mine = myTurn();
    if (!mine) sel = null;
    let top = '';
    if (mine) {
      const ok = state.me.hand.some((c) => !c.why);
      top = `<div class="yourturn"><h2>Your turn</h2><p>Play ${state.turn.playsLeft} more card${state.turn.playsLeft === 1 ? '' : 's'}. Tap a card.</p>
        ${ok ? '' : '<button class="btn ghost block" data-act="pass">Nothing to play: end turn</button>'}</div>`;
    }
    return `${statusHtml()}${top}${mine && sel ? sheetHtml() : ''}${handHtml(mine)}${frontHtml()}${anytimeHtml()}`;
  }

  function handHtml(playable) {
    const hand = state.me.hand || [];
    return `<section class="hand"><div class="eyebrow">Your hand · ${hand.length}</div><div class="cards">${hand.map((c) => {
      const off = playable && c.why && !(sel && sel.uid === c.uid);
      return `<button class="cardbtn ${sel && sel.uid === c.uid ? 'on' : ''}" data-card="${esc(c.uid)}" ${playable ? '' : 'disabled'}>
        ${KLUI.cardHtml(c.key, { cls: off ? 'dim' : '' })}${off ? `<span class="why">${esc(c.why)}</span>` : ''}</button>`;
    }).join('')}</div></section>`;
  }

  function frontHtml() {
    const f = state.me.front || [];
    if (!f.length) return '';
    return `<section class="front"><div class="eyebrow">Face down in front of you</div><div class="frow">${f.map((c) => c.hidden
      ? '<span class="fcard">🛡️ Placed by the King. You can\'t look.</span>'
      : `<span class="fcard">${c.real ? '🛡️ Real Knight' : `🎭 Bluff (${esc(KL.BY_KEY[c.key].name)})`}</span>`).join('')}</div></section>`;
  }

  // Payments anyone can make at any time.
  function anytimeHtml() {
    const me = myId();
    const fx = state.effects;
    const rows = [];
    for (const b of fx.badBlood) {
      if (b.a !== me && b.b !== me) continue;
      const other = b.a === me ? b.b : b.a;
      rows.push(`<button class="btn sm ghost block" data-act="settle" data-id="${esc(b.id)}">⚡ Pay ${esc(nameOf(other))} 200 to end the Bad Blood</button>`);
    }
    for (const d of fx.debts) {
      if (d.creditor === me) continue;
      rows.push(`<button class="btn sm ghost block" data-act="free" data-id="${esc(d.id)}">⛓️ Pay ${esc(nameOf(d.creditor))} 200 to free ${d.debtor === me ? 'yourself' : esc(nameOf(d.debtor))}</button>`);
    }
    return rows.length ? `<section class="anytime"><div class="eyebrow">Any time</div>${rows.join('')}</section>` : '';
  }

  // The card being set up: pick a side, targets, amount, then play.
  function sheetHtml() {
    const card = state.me.hand.find((c) => c.uid === sel.uid);
    if (!card) { sel = null; return ''; }
    const def = KL.BY_KEY[card.key];
    const lordCands = lords().filter((id) => id !== myId());
    let body = '';
    if (sel.asKnight) {
      body = isKing()
        ? `<p>Place it face down in front of a Lord. They'll think it's a Knight.</p><div class="pchips">${lordCands.map((id) => chip(id, sel.target === id, `data-pick="target" data-id="${esc(id)}"`)).join('')}</div>`
        : '<p>Place it face down in front of you. It looks like a Knight but won\'t protect you.</p>';
    } else if (card.why) {
      body = `<p class="why-big">${esc(card.why)}</p>`;
    } else {
      if (def.options) {
        const usable = (i) => KL.inputsFor(def, i).filter((inp) => inp.kind === 'player').every((inp) => candidates(inp).length >= (inp.distinct ? 2 : 1));
        if (!usable(sel.option) && usable(1 - sel.option)) sel.option = 1 - sel.option;
        body += `<div class="tabs">${def.options.map((o, i) => `<button class="tab ${sel.option === i ? 'on' : ''}" data-opt="${i}" ${usable(i) ? '' : 'disabled'}>${esc(o.label)}</button>`).join('')}</div>`;
      }
      for (const inp of KL.inputsFor(def, sel.option)) {
        if (inp.kind === 'player') {
          const list = candidates(inp).filter((id) => !(inp.distinct && id === sel.target));
          body += `<div class="field"><label>${esc(inp.label)}</label><div class="pchips">${list.map((id) => chip(id, sel[inp.name] === id, `data-pick="${inp.name}" data-id="${esc(id)}"`)).join('') || '<p class="muted">No one.</p>'}</div></div>`;
        } else if (inp.kind === 'amount') {
          body += `<div class="field"><label>${esc(inp.label)}</label><div class="amts">${inp.choices.map((a) => `<button class="amt ${sel.amount === a ? 'on' : ''}" data-amt="${a}">${a}</button>`).join('')}</div></div>`;
        } else if (inp.kind === 'text') {
          body += `<div class="field"><label for="ptext">${esc(inp.label)}</label><input type="text" id="ptext" maxlength="${inp.max || 80}" value="${esc(sel.text || '')}" placeholder="Polly wants a cracker!"></div>`;
        }
      }
    }
    const ready = sel.asKnight ? (!isKing() || sel.target) : !card.why && readyToPlay(def);
    const canBluff = !def.knight && !card.why ? true : !def.knight;
    return `<section class="sheet">
      ${KLUI.cardHtml(card.key, { option: def.options && !sel.asKnight ? sel.option : undefined, cls: 'sheet-card' })}
      <div class="sheet-body">
        ${body}
        <button class="btn block" data-act="play" ${ready ? '' : 'disabled'}>${sel.asKnight ? 'Place face down' : def.knight ? 'Place Knight' : 'Play this card'}</button>
        ${canBluff ? `<button class="btn ghost sm block" data-act="bluff">${sel.asKnight ? 'Play it normally' : 'Bluff: place face down as a Knight'}</button>` : ''}
        <button class="linkbtn" data-act="unsel">Cancel</button>
      </div>
    </section>`;
  }

  function readyToPlay(def) {
    for (const inp of KL.inputsFor(def, sel.option)) {
      if (inp.kind === 'player' && !sel[inp.name]) return false;
      if (inp.kind === 'amount' && !sel.amount) return false;
    }
    return true;
  }

  // ---------- prompts: choose, vote, roll, peek ----------

  function promptHtml(p) {
    const head = `<div class="prompt-head"><div class="eyebrow">${esc(p.title || '')}</div>${p.text ? `<p>${esc(p.text)}</p>` : ''}</div>`;
    switch (p.kind) {
      case 'choice':
        return `<div class="prompt">${statusHtml()}${head}<div class="choices">${p.choices.map((c) => `<button class="btn block ${c.value === 'no' ? 'ghost' : ''}" data-ans="${esc(c.value)}">${esc(c.label)}</button>`).join('')}</div></div>`;
      case 'player':
        return `<div class="prompt">${statusHtml()}${head}<div class="pchips">${p.candidates.map((id) => chip(id, false, `data-ans="${esc(id)}"`)).join('')}</div></div>`;
      case 'card':
        return `<div class="prompt">${head}<div class="cards">${p.cards.map((c) => `<button class="cardbtn" data-ans="${esc(c.uid)}">${KLUI.cardHtml(c.key)}</button>`).join('')}</div></div>`;
      case 'roll':
        return `<div class="prompt roll">${statusHtml()}${head}<button class="die-btn" data-ans="roll">🎲</button><p class="muted center">Tap the die</p></div>`;
      case 'peek':
        return `<div class="prompt">${head}<div class="cards">${p.cards.map((c) => `<div class="cardbtn">${KLUI.cardHtml(c.key)}</div>`).join('')}</div><button class="btn block" data-ans="ok">Got it</button></div>`;
      default:
        return '';
    }
  }

  // ---------- negotiation ----------

  function negHtml() {
    const me = myId();
    const others = state.seats.map((s) => s.id).filter((id) => id !== me);
    const recv = state.negotiation ? state.negotiation.received : {};
    const cap = state.negotiation ? state.negotiation.cap : 400;
    const ready = state.negotiation && state.negotiation.ready.includes(me);
    const hand = state.me.hand || [];
    const incoming = state.offers.filter((o) => o.to === me);
    const outgoing = state.offers.filter((o) => o.from === me);
    const lordOthers = lords().filter((id) => id !== me);
    const bomb = hand.find((c) => c.key === 'royalBomb');

    let html = `<div class="neg"><h2>Negotiation</h2><p class="muted">Make deals out loud. Nothing is binding.</p>`;

    for (const o of incoming) {
      const pickUid = neg.answer[o.id];
      html += `<section class="offer"><div class="eyebrow">${esc(nameOf(o.from))} offers you a card</div>
        <div class="offer-row">${KLUI.cardHtml(o.key, { cls: 'mini' })}<div><p>Pick one of yours to give back, then accept.</p>
        <div class="cards small">${hand.filter((c) => c.key !== 'royalBomb').map((c) => `<button class="cardbtn ${pickUid === c.uid ? 'on' : ''}" data-oans="${esc(o.id)}" data-uid="${esc(c.uid)}">${KLUI.cardHtml(c.key, { cls: 'mini' })}</button>`).join('')}</div>
        <div class="row2"><button class="btn sm" data-act="accept" data-id="${esc(o.id)}" ${pickUid ? '' : 'disabled'}>Swap</button><button class="btn sm ghost" data-act="decline" data-id="${esc(o.id)}">Decline</button></div></div></div></section>`;
    }

    html += `<section class="give"><div class="eyebrow">Give gold</div>
      <div class="pchips">${others.map((id) => chip(id, neg.to === id, `data-gto="${esc(id)}"`)).join('')}</div>
      <div class="amts">${[100, 200, 300, 400].map((a) => `<button class="amt ${neg.amount === a ? 'on' : ''}" data-gamt="${a}">${a}</button>`).join('')}</div>
      <button class="btn block" data-act="give" ${neg.to ? '' : 'disabled'}>Give ${neg.amount}${neg.to ? ` to ${esc(nameOf(neg.to))}` : ''}</button>
      ${neg.to ? `<p class="small muted">${esc(nameOf(neg.to))} can receive ${cap - (recv[neg.to] || 0)} more this round.</p>` : ''}
    </section>`;

    if (!isKing() && lordOthers.length) {
      html += `<section class="swap"><div class="eyebrow">Offer a card swap</div>
        <p class="small muted">Pick your card and a Lord. They choose which card you get back.</p>
        <div class="cards small">${hand.filter((c) => c.key !== 'royalBomb').map((c) => `<button class="cardbtn ${neg.swapUid === c.uid ? 'on' : ''}" data-suid="${esc(c.uid)}">${KLUI.cardHtml(c.key, { cls: 'mini' })}</button>`).join('')}</div>
        <div class="pchips">${lordOthers.map((id) => chip(id, neg.swapTo === id, `data-sto="${esc(id)}"`)).join('')}</div>
        <button class="btn block" data-act="offer" ${neg.swapUid && neg.swapTo ? '' : 'disabled'}>Offer swap</button>
        ${outgoing.map((o) => `<div class="outgoing">Waiting on ${esc(nameOf(o.to))} for your ${esc(KL.BY_KEY[o.key].name)} <button class="linkbtn" data-act="cancel" data-id="${esc(o.id)}">Cancel</button></div>`).join('')}
      </section>`;
    }

    if (bomb) {
      html += `<section class="bomb"><div class="eyebrow">☣️ Royal Bomb</div><p class="small">Hand it to a Lord, or throw it out.</p>
        <div class="pchips">${lordOthers.map((id) => chip(id, false, `data-bomb="${esc(id)}"`)).join('')}</div>
        <button class="btn sm ghost block" data-bomb="">Throw it out</button></section>`;
    }

    html += anytimeHtml();
    html += `<button class="btn block ${ready ? 'ghost' : ''}" data-act="ready">${ready ? 'Not done yet' : "I'm done negotiating"}</button>`;
    html += `${handHtml(false)}</div>`;
    return html;
  }

  function endHtml() {
    const won = state.kingId === myId();
    const ranked = state.seats.slice().sort((a, b) => (b.isKing - a.isKing) || b.gold - a.gold);
    return `<div class="end">
      <div class="role ${won ? 'king' : ''}"><div class="role-icon">${won ? '👑' : '⚔️'}</div><h1>${won ? 'You rule!' : `${esc(nameOf(state.kingId))} rules.`}</h1></div>
      <ol class="standings">${ranked.map((s) => `<li><img src="${esc(faceOf(s.id))}" alt="">${esc(nameOf(s.id))} ${KLUI.gold(s.gold)}${s.isKing ? ' 👑' : ''}</li>`).join('')}</ol>
      ${state.me.isVip ? '<button class="btn block" data-act="rematch">Play again</button><button class="btn ghost block" data-act="lobby">Back to lobby</button>' : '<p class="center muted">The host or the VIP can start another game.</p>'}
    </div>`;
  }

  // ---------- taps ----------

  screen.addEventListener('input', (e) => {
    if (e.target.id === 'ptext' && sel) sel.text = e.target.value;
  });

  screen.addEventListener('click', async (e) => {
    const t = e.target.closest('button');
    if (!t || t.disabled || !state) return;
    const d = t.dataset;

    if (d.ans != null) {
      const p = state.prompts[0];
      if (!p) return;
      if (p.kind === 'roll') t.classList.add('rolling');
      await send('prompt:answer', { id: p.id, value: d.ans });
      return;
    }
    if (d.card) {
      if (!myTurn()) return;
      sel = sel && sel.uid === d.card ? null : { uid: d.card, option: 0, amount: null, text: '' };
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (d.opt != null && sel) { sel.option = Number(d.opt); sel.target = sel.target2 = null; render(); return; }
    if (d.pick && sel) { sel[d.pick] = d.id; if (d.pick === 'target' && sel.target2 === d.id) sel.target2 = null; render(); return; }
    if (d.amt && sel) { sel.amount = Number(d.amt); render(); return; }
    if (d.gto) { neg.to = d.gto; render(); return; }
    if (d.gamt) { neg.amount = Number(d.gamt); render(); return; }
    if (d.suid) { neg.swapUid = d.suid; render(); return; }
    if (d.sto) { neg.swapTo = d.sto; render(); return; }
    if (d.oans) { neg.answer[d.oans] = d.uid; render(); return; }
    if (d.bomb != null) { await send('neg:bomb', { to: d.bomb || null }); return; }

    switch (d.act) {
      case 'start': { const r = await send('game:start'); return r; }
      case 'skip': return send('intro:skip');
      case 'pass': return send('turn:pass');
      case 'unsel': sel = null; render(); return;
      case 'bluff': sel.asKnight = !sel.asKnight; sel.target = null; render(); return;
      case 'play': {
        const r = await send('card:play', { ...sel });
        if (r.ok) sel = null;
        render();
        return;
      }
      case 'settle': return send('blood:settle', { id: d.id });
      case 'free': return send('debt:free', { id: d.id });
      case 'give': {
        const r = await send('neg:give', { to: neg.to, amount: neg.amount });
        if (r.ok) ZB.toast(`Sent ${neg.amount} to ${nameOf(neg.to)}.`);
        return;
      }
      case 'offer': {
        const r = await send('neg:offer', { to: neg.swapTo, uid: neg.swapUid });
        if (r.ok) { neg.swapUid = null; neg.swapTo = null; render(); }
        return;
      }
      case 'cancel': return send('neg:cancel', { id: d.id });
      case 'accept': return send('neg:respond', { id: d.id, uid: neg.answer[d.id] });
      case 'decline': return send('neg:respond', { id: d.id, uid: null });
      case 'ready': return send('neg:ready');
      case 'rematch': return send('game:rematch');
      case 'lobby': return send('game:lobby');
      default:
    }
  });

  // ---------- the clock ----------

  setInterval(() => {
    if (!state || ended) return;
    let at = null;
    if (state.prompts && state.prompts.length) at = state.prompts[0].deadline;
    else if (myTurn()) at = state.turn.deadline;
    else if (state.phase === 'NEGOTIATE' || state.phase === 'INTRO') at = state.deadline;
    const s = ZB.secondsLeft(at);
    clock.textContent = s == null ? '' : `${s}s`;
    clock.classList.toggle('low', s != null && s <= 10);
  }, 250);
})();

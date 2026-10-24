// Murder Dinner Party: the phone controller. It renders whatever the server
// sends this phone and nothing more; the server already left out anything
// this player should not know.

(function () {
  const code = decodeURIComponent(location.pathname.split('/').pop() || '').toUpperCase();
  const screen = ZB.$('#screen');
  const clock = ZB.$('#clock');
  const esc = ZB.esc;

  let state = null;
  let key = '';
  let ended = null; // a message that replaces the game (kicked, room closed)

  // Local, per-phase UI state.
  let editing = false;
  let draft = '';
  let picked = null; // the Detective's tentative choice before confirming
  let b = { words: [], slot: 0 }; // round 1: the words picked for each blank so far
  let cpDraft = null; // the catchphrase being typed in the lobby
  const askSel = new Set(); // suspects the Detective means to question
  let sending = false;
  let autoSent = false;
  const pad = new DrawPad();

  // ---------- connecting ----------

  async function join() {
    const token = ZB.getToken(code);
    if (!token) return location.replace(`/join?code=${code}`);
    const res = await ZB.emit('room:join', { code, token });
    if (!res.ok) {
      return showEnded('Could not rejoin', res.error || 'That room is gone.', `/join?code=${code}`, 'Join a game');
    }
    ZB.setToken(res.code, res.token);
    ZB.setCards(res.cards);
    if (!res.cardId && !res.inGame) return location.replace(`/join?code=${code}&pick=1`);
  }

  function showEnded(title, msg, href, label) {
    ended = { title, msg, href, label };
    screen.innerHTML = `<div class="wait"><h2>${esc(title)}</h2><p>${esc(msg)}</p><a class="btn" href="${href}">${esc(label)}</a></div>`;
    clock.textContent = '';
  }

  ZB.socket.on('connect', join);
  ZB.socket.on('room:kicked', (m) => showEnded('You are out of this room', m.reason, `/join?code=${code}`, 'Join again'));
  ZB.socket.on('room:closed', (m) => showEnded('The party is over', m.reason, '/', 'Back to Zachbox'));

  // Keep the screen on and stop pinch-zoom, from the first tap.
  document.addEventListener('pointerdown', () => { ZB._wantAwake = true; ZB.keepAwake(); }, { once: true });
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  // ---------- helpers ----------

  const cardIdOf = (id) => (state.players.find((p) => p.id === id) || {}).cardId;
  const cardOf = (id) => ZB.card(cardIdOf(id));
  const faceOf = (c) => (c && (c.face || c.avatar)) || '';
  const slotsOf = (t) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const isDetective = () => state.me && state.me.role === 'detective';

  async function send(event, payload) {
    if (sending) return { ok: false };
    sending = true;
    const r = await ZB.emit(event, payload);
    sending = false;
    if (!r.ok && r.error) ZB.toast(r.error);
    return r;
  }

  function progressLine() {
    const p = state.progress;
    return p ? `<p class="progress-line">${p.done} of ${p.total} suspects done</p>` : '';
  }

  function watch(text) {
    return `<div class="wait"><div class="candle"></div><h2>${text}</h2><p class="muted">Watch the big screen.</p>${progressLine()}</div>`;
  }

  function killerNote(text) {
    return state.me.isKiller ? `<div class="killer-note"><b>🔪 You're the killer.</b> ${text}</div>` : '';
  }

  function header(round, title) {
    return `<div class="phase-head"><div class="eyebrow">Round ${round} of 3 · ${title}</div></div>`;
  }

  // ---------- rendering ----------

  function render() {
    if (ended || !state) return;
    renderBar();
    const k = [state.phase === 'INTRO' ? 'ROLE_REVEAL' : state.phase, state.paused, state.canReassign, state.revealStep, state.mine != null, editing,
      state.myPick, state.entries ? state.entries.length : 0, state.lobby ? JSON.stringify(state.lobby) : '', state.me && state.me.cardId, state.rematchVotes,
      JSON.stringify(state.alibi || null), JSON.stringify(state.asked || null)].join('|');
    const typing = state.phase === 'LOBBY' && document.activeElement && document.activeElement.id === 'cp';
    if (typing && k !== key) {
      const n = screen.querySelector('.lobby-count');
      const l = state.lobby;
      const need = Math.max(0, l.minPlayers - l.players.length);
      if (n) n.textContent = `${l.players.length} of ${l.maxPlayers} guests seated.${need ? ` Need ${need} more.` : ''}`;
      const st = screen.querySelector('[data-act="start"]');
      if (st) st.disabled = !l.canStart;
      return;
    }
    if (k === key) {
      const pl = screen.querySelector('.progress-line');
      if (pl && state.progress) pl.textContent = `${state.progress.done} of ${state.progress.total} suspects done`;
      return;
    }
    key = k;
    // The drawing screen fits the phone exactly: no scrolling while you draw.
    const bar = document.querySelector('.bar');
    if (bar) document.documentElement.style.setProperty('--bar-h', bar.offsetHeight + 'px');
    screen.classList.toggle('fit', state.phase === 'R2_DRAW' && !isDetective() && (state.mine == null || editing));
    screen.innerHTML = (state.paused ? pausedHtml() : '') + screenHtml();
    wire();
    renderBuilder();
  }

  function renderBar() {
    const c = state.me && ZB.card(state.me.cardId);
    const role = state.me && state.me.role
      ? `<span class="chip ${state.me.role === 'detective' ? '' : 'dim'}">${state.me.role === 'detective' ? 'Detective' : 'Suspect'}</span>`
      : '';
    ZB.$('#me').innerHTML = c ? `<img src="${esc(faceOf(c))}" alt=""><span class="nm">${esc(c.name)}</span>${role}` : '';
  }

  function pausedHtml() {
    const canAct = state.canReassign && state.me && state.me.isVip;
    return `<div class="paused">Waiting for the Detective to reconnect…
      ${canAct ? '<button class="btn danger sm" data-act="reassign">Deal a new game</button>' : ''}</div>`;
  }

  function screenHtml() {
    switch (state.phase) {
      case 'LOBBY': return lobbyHtml();
      // The role card stays up while the big screen plays the intro, so there's time to read it.
      case 'ROLE_REVEAL':
      case 'INTRO': return roleHtml();
      case 'R1_ANSWER': return isDetective() ? detectiveWaiting('Next you pick the sentence that fits the room least. Then you question suspects.') : r1Html();
      case 'R1_PICK': return isDetective() ? pickHtml('text') : alibiHtml(1);
      case 'R1_ASK': return isDetective() ? askHtml(1) : alibiHtml(1);
      case 'R1_RECAP': return recapHtml(1);
      case 'R2_DRAW': return isDetective() ? detectiveWaiting('Next you pick the drawing that is not the weapon. Then you question suspects again.') : r2Html();
      case 'R2_PICK': return isDetective() ? pickHtml('draw') : alibiHtml(2);
      case 'R2_ASK': return isDetective() ? askHtml(2) : alibiHtml(2);
      case 'R2_RECAP': return recapHtml(2);
      case 'R3_WORD': return isDetective() ? detectiveWaiting('Then you see every clue, with names, and accuse someone.') : r3Html();
      case 'VERDICT': return isDetective() ? verdictHtml() : watch('The Detective is deliberating…');
      case 'REVEAL': return revealHtml();
      case 'END': return endHtml();
      default: return '';
    }
  }

  function lobbyHtml() {
    const l = state.lobby;
    const need = Math.max(0, l.minPlayers - l.players.length);
    const c = ZB.card(state.me.cardId);
    return `<div class="lobby">
      <h1 class="center">You're in!</h1>
      ${c ? `<div class="eyes-me">${ZB.cardHtml(c.id, { eyes: true })}</div>` : ''}
      ${c ? catchphraseHtml(c) : ''}
      <a class="btn ghost block" href="/join?code=${code}&pick=1">Change card</a>
      <p class="center muted lobby-count">${l.players.length} of ${l.maxPlayers} guests seated.${need ? ` Need ${need} more.` : ''}</p>
      ${state.me.isVip
        ? `<button class="btn block" data-act="start" ${l.canStart ? '' : 'disabled'}>Start the dinner party</button><p class="center small muted">You're the VIP: you can start the game.</p>`
        : '<p class="center">Waiting for the host or the VIP to start…</p>'}
    </div>`;
  }

  // Every guest writes a catchphrase. If they turn out to be the killer, it's read out at the reveal.
  function catchphraseHtml(c) {
    const saved = state.me.catchphrase || '';
    const val = cpDraft != null ? cpDraft : saved;
    return `<form class="catch-form" id="cpForm">
      <label for="cp" class="eyebrow">Your catchphrase</label>
      <p class="small muted">If you turn out to be the killer, everyone hears it. Leave it blank for the house line.</p>
      <input id="cp" maxlength="80" autocomplete="off" placeholder="${esc(c.catchphrase)}" value="${esc(val)}">
      <button class="btn sm" type="submit">${saved && val === saved ? '✔ Saved' : 'Save'}</button>
    </form>`;
  }

  function fullCard(c) {
    return `<div class="full-card">
      <img src="${esc(c.avatar)}" alt="">
      <div class="fc-body">
        <h2>${esc(c.name)}</h2>
        <p class="fc-title">${esc(c.title)}</p>
        <ul>${c.traits.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <p class="fc-catch">“${esc(c.catchphrase)}”</p>
      </div>
    </div>`;
  }

  // The first time a player sees their whole character.
  function myPortrait() {
    const c = ZB.card(state.me.cardId);
    return c ? `<div class="me-portrait"><img src="${esc(c.avatar)}" alt=""><b>${esc(c.name)}</b></div>` : '';
  }

  function roleHtml() {
    if (isDetective()) {
      return `<div class="role detective">
        <div class="role-icon">🔍</div>
        <div class="eyebrow">Your role</div>
        <h1>You are the DETECTIVE</h1>
        ${myPortrait()}
        <p>Every suspect saw the murder, except the killer, who saw nothing and must bluff.</p>
        <p>You'll see their answers without names. Find the one that doesn't fit.</p>
        <p>After rounds 1 and 2 you may question a few suspects. Each names their alibi: a room, then a weapon. Only the killer's matches the murder.</p>
        <p class="muted">Watch the big screen.</p>
      </div>`;
    }
    return `<div class="role suspect">
      <div class="role-icon">🎭</div>
      <div class="eyebrow">Your role</div>
      <h1>You are a SUSPECT</h1>
      ${myPortrait()}
      <p>You were at the table when it happened. Answer so the Detective can find the liar, and keep it funny.</p>
      <p class="muted">Keep your screen to yourself. Watch the big screen.</p>
    </div>`;
  }

  function detectiveWaiting(next) {
    const ids = state.suspectIds || [];
    return `<div class="det-wait">
      <div class="wait"><div class="candle"></div><h2>Suspects are answering…</h2>${progressLine()}<p class="muted">${esc(next)}</p></div>
      <div class="eyebrow center">Study the suspects</div>
      <div class="suspect-list">${ids.map((id) => {
        const c = cardOf(id);
        return c ? `<div class="mini"><img src="${esc(faceOf(c))}" alt=""><div><b>${esc(c.name)}</b><span>${esc(c.traits[0])}</span></div></div>` : '';
      }).join('')}</div>
    </div>`;
  }

  function submittedHtml(inner) {
    return `<div class="submitted">
      <div class="check">✓</div>
      <h2>Submitted</h2>
      ${inner}
      <button class="btn ghost" data-act="edit">Edit</button>
      ${progressLine()}
    </div>`;
  }

  function r1Html() {
    if (state.mine && !editing) return header(1, 'The Scene') + submittedHtml(`<p class="your">“${esc(state.mine.text)}”</p>`);
    const loc = state.location;
    return `${header(1, 'The Scene')}
      ${loc ? `<p class="saw">You saw it happen in <b class="gold">${esc(loc)}</b></p>`
        : killerNote("You never saw where it happened. The words below fit a few rooms. Blend in.")}
      <div id="builder"></div>`;
  }

  // The round 1 sentence builder: the game gives each suspect a sentence; they fill each blank from its word list.
  function renderBuilder() {
    const box = screen.querySelector('#builder');
    if (!box || !state.template) return;
    const tpl = state.template;
    const slots = slotsOf(tpl);
    let k = 0;
    const sentence = esc(tpl).replace(/\{(\w+)\}/g, () => {
      const i = k++;
      const w = b.words[i];
      const shown = w && i === 0 && tpl.startsWith('{') ? w.charAt(0).toUpperCase() + w.slice(1) : w;
      return `<button type="button" class="blank-btn ${i === b.slot ? 'on' : ''} ${w ? 'filled' : ''}" data-slot="${i}">${w ? esc(shown) : '_____'}</button>`;
    });
    const slot = slots[b.slot];
    const done = slots.every((_, i) => b.words[i]);
    box.innerHTML = `<p class="sentence">${sentence}</p>
      <div class="slot-name eyebrow">${esc(state.slotNames[slot] || slot)}</div>
      <div class="wchips">${state.palette[slot].map((w) => `<button type="button" class="wchip ${b.words[b.slot] === w ? 'on' : ''}" data-word="${esc(w)}">${esc(w)}</button>`).join('')}</div>
      <div class="builder-submit"><button type="button" class="btn block" data-b="submit" ${done ? '' : 'disabled'}>${done ? 'Submit' : 'Fill every blank'}</button></div>`;
    box.querySelectorAll('[data-slot]').forEach((el) => el.addEventListener('click', () => {
      b.slot = Number(el.dataset.slot);
      renderBuilder();
    }));
    box.querySelectorAll('[data-word]').forEach((el) => el.addEventListener('click', () => {
      b.words[b.slot] = el.dataset.word;
      const next = [...slots.keys()].find((i) => !b.words[i]);
      if (next != null) b.slot = next;
      renderBuilder();
    }));
    const submit = box.querySelector('[data-b="submit"]');
    if (submit) submit.addEventListener('click', async () => {
      const r = await send('answer:submit', { words: b.words });
      if (r.ok) { editing = false; key = ''; render(); }
    });
  }

  function r2Html() {
    if (state.mine != null && !editing) {
      return header(2, 'The Weapon') + submittedHtml(state.mine ? `<img class="your-drawing" src="${state.mine}" alt="">` : '<p class="muted">(blank)</p>');
    }
    return `${header(2, 'The Weapon')}
      ${state.glimpse
        ? `<div class="glimpse-row"><img class="glimpse" src="${state.glimpse}" alt="A blurry glimpse of the weapon">
            <p>You only caught a glimpse of it in the dark.<br><b>Draw the murder weapon.</b></p></div>`
        : killerNote('You never saw the weapon. <b>Draw what you think the others are drawing.</b>')}
      <div id="pad"></div>
      <button class="btn block" data-act="draw-submit">Submit drawing</button>`;
  }

  // While the Detective picks and questions. Innocent suspects see their alibi.
  // The killer's alibi is the truth, so they only learn it if they're questioned.
  function alibiHtml(round) {
    const a = state.alibi || {};
    const what = round === 1 ? 'room' : 'weapon';
    const status = state.phase.endsWith('PICK') ? 'The Detective is choosing…' : 'The Detective is questioning suspects…';
    let body = '';
    if (a.asked === true) {
      body = `<div class="questioned"><div class="eyebrow">The Detective questioned you</div>
        <p>You said: <b class="gold">${esc(a.said)}</b></p></div>`;
    } else if (a.asked === false) {
      body = '<p class="center muted">The Detective did not question you this time.</p>';
    } else if (a.mine) {
      body = `<p class="center">Your alibi. If the Detective questions you, you'll say you ${round === 1 ? 'were in' : 'had'}<br><b class="gold big">${esc(a.mine)}</b></p>`;
    } else {
      body = killerNote(`If the Detective questions you, you'll have to name the real ${what}. Pray they pick someone else.`);
    }
    return `${header(round, round === 1 ? 'The Scene' : 'The Weapon')}
      <div class="wait"><div class="candle"></div><h2>${status}</h2><p class="muted">Watch the big screen.</p></div>
      ${body}`;
  }

  // Between rounds: what's next. The Detective also sees their notes so far.
  function recapHtml(round) {
    const next = round === 1
      ? { no: 2, title: 'The Weapon', you: "You'll catch a glimpse of the weapon in the dark, and draw it." }
      : { no: 3, title: 'The Silhouette', you: "You'll see the figure that fled, and describe it in one word." };
    const notes = state.notes || [];
    const det = isDetective();
    return `${header(round, 'Recap')}
      <div class="recap-card">
        <div class="eyebrow">Up next · Round ${next.no} of 3</div>
        <h2>${next.title}</h2>
        <p>${det ? (round === 1 ? 'Suspects draw the weapon. Then you pick the drawing that doesn\'t match, and question suspects again.' : 'Suspects describe the fleeing figure. Then you see every clue, with names, and accuse someone.') : next.you}</p>
      </div>
      ${det && notes.length ? `<div class="eyebrow center">Your notes</div><div class="suspect-list">${notes.map((n) => {
        const c = cardOf(n.playerId);
        return c ? `<div class="mini"><img src="${esc(faceOf(c))}" alt=""><div><b>${esc(c.name)}</b><span>${n.round === 1 ? 'was in' : 'had'} <b class="gold">${esc(n.answer)}</b></span></div></div>` : '';
      }).join('')}</div>` : ''}
      ${det || state.me.isVip ? `<button class="btn ghost block" data-act="talk-done">Start round ${next.no} now</button>` : '<p class="center muted">Watch the big screen.</p>'}`;
  }

  // The Detective questions up to a third of the suspects, then reads what they said.
  function askHtml(round) {
    const topic = round === 1 ? 'which room they were in' : 'which weapon they had';
    if (state.asked) {
      const said = round === 1 ? 'says they were in' : 'says they had';
      return `${header(round, 'Interrogation')}
        <h2 class="q">What they told you</h2>
        ${state.testimony.length ? `<div class="suspect-list">${state.testimony.map((t) => {
          const c = cardOf(t.playerId);
          return c ? `<div class="mini"><img src="${esc(faceOf(c))}" alt=""><div><b>${esc(c.name)}</b><span>${said} <b class="gold">${esc(t.answer)}</b></span></div></div>` : '';
        }).join('')}</div>` : '<p class="center muted">You questioned nobody.</p>'}
        <p class="center small muted">Innocent suspects were somewhere else. Only the killer's alibi matches the murder. You'll see these notes again at the verdict.</p>
        <button class="btn block" data-act="ask-done">On to the next round</button>`;
    }
    return `${header(round, 'Interrogation')}
      <h2 class="q">Question up to ${plural(state.maxAsk, 'suspect')}</h2>
      <p class="center muted">Each one tells you ${topic}. Only the killer's answer matches the murder.</p>
      <div class="suspect-list">${(state.suspectIds || []).map((id) => {
        const c = cardOf(id);
        return c ? `<button type="button" class="mini pick-mini ${askSel.has(id) ? 'on' : ''}" data-ask="${esc(id)}"><img src="${esc(faceOf(c))}" alt=""><div><b>${esc(c.name)}</b><span>${esc(c.title)}</span></div></button>` : '';
      }).join('')}</div>
      <div class="sticky"><button class="btn block" data-act="ask" ${askSel.size ? '' : 'disabled'}>${askLabel()}</button></div>`;
  }

  function askLabel() {
    return askSel.size ? `Question ${plural(askSel.size, 'suspect')}` : 'Tap who to question';
  }

  function r3Html() {
    if (state.mine != null && !editing) return header(3, 'The Silhouette') + submittedHtml(`<p class="your big">${esc(state.mine)}</p>`);
    return `${header(3, 'The Silhouette')}
      ${killerNote("That's you. Describe yourself to blend in, or describe someone else to frame them.")}
      <img class="silhouette" src="${state.silhouette}" alt="The figure you saw">
      <p class="prompt">${esc(state.prompt)}</p>
      <form class="answer" data-form="word">
        <input type="text" id="txt" maxlength="${state.maxLen}" placeholder="One word" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(draft || state.mine || '')}">
        <div class="row"><span class="count muted small">No spaces</span><button class="btn" type="submit">Submit</button></div>
      </form>`;
  }

  function pickHtml(kind) {
    const round = kind === 'text' ? 1 : 2;
    if (state.myPick) {
      return `<div class="wait"><div class="check">✓</div><h2>Locked in: ${esc(state.myPick)}</h2><p class="muted">No feedback until the end. Keep a straight face.</p></div>`;
    }
    const q = kind === 'text' ? 'Which sentence fits the room least?' : 'Which drawing is not the weapon?';
    return `${header(round, kind === 'text' ? 'The Scene' : 'The Weapon')}
      <h2 class="q">${q}</h2>
      <div class="choices ${kind}">
        ${state.entries.map((e) => `<button type="button" class="choice ${picked === e.label ? 'on' : ''}" data-pick="${e.label}">
          <span class="label">${e.label}</span>
          ${kind === 'text' ? `<span class="t">${esc(e.text)}</span>` : e.png ? `<img src="${e.png}" alt="">` : '<span class="blank">(blank)</span>'}
        </button>`).join('')}
      </div>
      <div class="sticky"><button class="btn block" data-act="confirm-pick" ${picked ? '' : 'disabled'}>${picked ? `This one doesn't fit: ${picked}` : 'Tap the odd one out'}</button></div>`;
  }

  function verdictHtml() {
    if (state.myPick) {
      const c = cardOf(state.myPick);
      return `<div class="wait"><h2>You accused</h2>${c ? `<div class="me-portrait"><img src="${esc(c.avatar)}" alt=""><b>${esc(c.name)}</b></div>` : ''}<p class="muted">Watch the big screen…</p></div>`;
    }
    return `<div class="phase-head"><div class="eyebrow">The verdict</div></div>
      <h2 class="q">Who did it? Tap a suspect to accuse.</h2>
      <div class="dossier">${state.dossier.map((d) => {
        const c = cardOf(d.playerId);
        if (!c) return '';
        return `<button type="button" class="file ${picked === d.playerId ? 'on' : ''}" data-accuse="${esc(d.playerId)}">
          <div class="file-row">
            <img class="file-face" src="${esc(faceOf(c))}" alt="">
            <div class="file-main">
              <b>${esc(c.name)} <span class="w">“${esc(d.r3)}”</span></b>
              <p>${esc(d.r1)}</p>
              ${d.said1 || d.said2 ? `<div class="notes">${d.said1 ? `<span>📍 ${esc(d.said1)}</span>` : ''}${d.said2 ? `<span>🗡 ${esc(d.said2)}</span>` : ''}</div>` : ''}
            </div>
            <div class="clue-draw">${d.r2 ? `<img src="${d.r2}" alt="">` : '<span class="blank">(blank)</span>'}</div>
          </div>
        </button>`;
      }).join('')}</div>
      <div class="sticky"><button class="btn danger block" data-act="accuse" ${picked ? '' : 'disabled'}>${picked ? `Accuse ${esc(cardOf(picked).name)}` : 'Tap a suspect'}</button></div>`;
  }

  function myResult(r) {
    if (r.fled) return { win: null, text: 'The killer fled. Nobody wins.' };
    const iAmKiller = state.me.id === r.killerId;
    const win = r.winner === 'killer' ? iAmKiller : !iAmKiller;
    return { win, text: win ? 'You win!' : 'You lose.' };
  }

  function revealHtml() {
    const r = state.reveal;
    const step = state.revealStep;
    if (step === 0) return watch('The killer is…');
    const killer = cardOf(r.killerId);
    const isMe = state.me.id === r.killerId;
    let extra = '';
    if (step >= 5 && r.score) {
      extra = `<div class="mini-score"><div class="eyebrow">Detective score</div><b>${r.score.total} / 3</b><span>${esc(r.score.rank)}</span></div>`;
    }
    return `<div class="reveal">
      <div class="eyebrow center">The killer was</div>
      ${killer ? fullCard(killer) : ''}
      ${isMe ? `<p class="center big gold">That's you!</p>` : ''}
      <p class="center">${r.score && r.score.final ? 'The Detective caught them.' : 'The Detective got it wrong.'}</p>
      ${extra}
      <p class="center muted">Watch the big screen for the replay.</p>
    </div>`;
  }

  function endHtml() {
    const r = state.reveal;
    const res = myResult(r);
    const vip = state.me.isVip;
    return `<div class="end ${res.win === true ? 'win' : res.win === false ? 'lose' : ''}">
      <h1>${esc(res.text)}</h1>
      <p class="center muted">${r.fled ? '' : r.winner === 'detective' ? 'The Detective and the innocent guests won.' : 'The killer got away with it.'}</p>
      ${r.score ? `<p class="center">Detective rank: <b class="gold">${esc(r.score.rank)}</b></p>` : ''}
      ${vip
        ? '<button class="btn block" data-act="rematch">Play again</button><button class="btn ghost block" data-act="lobby">Back to lobby</button>'
        : `<button class="btn block" data-act="vote">I want a rematch</button>`}
      <p class="center small muted">${state.rematchVotes ? `${state.rematchVotes} want a rematch.` : ''}</p>
      <a class="btn ghost block" href="/">Back to index</a>
    </div>`;
  }

  // ---------- actions ----------

  function wire() {
    screen.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => act(b.dataset.act, b)));

    const form = screen.querySelector('form.answer');
    if (form) {
      const input = form.querySelector('#txt');
      const count = form.querySelector('#count');
      const update = () => {
        if (form.dataset.form === 'word') input.value = input.value.replace(/\s/g, '');
        draft = input.value;
        if (count) count.textContent = `${input.value.length} / ${input.maxLength}`;
      };
      input.addEventListener('input', update);
      update();
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const val = input.value.trim();
        if (!val) return ZB.toast(form.dataset.form === 'word' ? 'Write one word.' : 'Write an answer.');
        const r = await send('answer:submit', { word: val });
        if (r.ok) { editing = false; key = ''; }
      });
    }

    const padEl = screen.querySelector('#pad');
    if (padEl) {
      pad.mount(padEl);
      if (!pad.ops.length && state.mine && !pad.base) pad.setBase(state.mine);
    }

    screen.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
      picked = b.dataset.pick;
      screen.querySelectorAll('[data-pick]').forEach((x) => x.classList.toggle('on', x === b));
      const c = screen.querySelector('[data-act="confirm-pick"]');
      c.disabled = false;
      c.textContent = `This one doesn't fit: ${picked}`;
    }));

    const cpForm = screen.querySelector('#cpForm');
    if (cpForm) {
      const input = cpForm.querySelector('#cp');
      const btn = cpForm.querySelector('button');
      const save = async () => {
        const r = await send('player:catchphrase', { text: input.value });
        if (r.ok) { cpDraft = null; btn.textContent = '✔ Saved'; }
      };
      input.addEventListener('input', () => { cpDraft = input.value; btn.textContent = 'Save'; });
      input.addEventListener('blur', () => { if (cpDraft != null && cpDraft !== (state.me.catchphrase || '')) save(); });
      cpForm.addEventListener('submit', (e) => { e.preventDefault(); input.blur(); save(); });
    }

    screen.querySelectorAll('[data-ask]').forEach((el) => el.addEventListener('click', () => {
      const id = el.dataset.ask;
      if (askSel.has(id)) askSel.delete(id);
      else if (askSel.size >= state.maxAsk) return ZB.toast(`You can question ${plural(state.maxAsk, 'suspect')}.`);
      else askSel.add(id);
      el.classList.toggle('on', askSel.has(id));
      const btn = screen.querySelector('[data-act="ask"]');
      btn.disabled = !askSel.size;
      btn.textContent = askLabel();
    }));

    screen.querySelectorAll('[data-accuse]').forEach((b) => b.addEventListener('click', () => {
      picked = b.dataset.accuse;
      screen.querySelectorAll('[data-accuse]').forEach((x) => x.classList.toggle('on', x === b));
      const c = screen.querySelector('[data-act="accuse"]');
      c.disabled = false;
      c.textContent = `Accuse ${cardOf(picked).name}`;
    }));
  }

  async function act(name, el) {
    switch (name) {
      case 'start': await send('game:start'); break;
      case 'edit':
        editing = true;
        draft = typeof state.mine === 'string' && !state.mine.startsWith('data:') ? state.mine : '';
        if (state.phase === 'R1_ANSWER' && state.mine) b = { words: state.mine.words.slice(), slot: 0 };
        key = '';
        render();
        break;
      case 'draw-submit': {
        if (!pad.hasInk()) return ZB.toast('Draw something first.');
        const r = await send('answer:submit', { png: pad.toPNG() });
        if (r.ok) { pad.dirty = false; editing = false; key = ''; render(); }
        break;
      }
      case 'confirm-pick':
        if (picked) await send('pick:submit', { entryLabel: picked });
        break;
      case 'accuse': {
        if (!picked) return;
        await send('pick:submit', { suspectId: picked });
        break;
      }
      case 'vote':
        if ((await send('vote:rematch')).ok) { el.disabled = true; el.textContent = 'Vote counted'; }
        break;
      case 'rematch': await send('game:rematch'); break;
      case 'lobby': await send('game:lobby'); break;
      case 'reassign': await send('mdp:reassign'); break;
      case 'ask':
        if (askSel.size) await send('ask:submit', { suspectIds: [...askSel] });
        break;
      case 'ask-done': await send('ask:done'); break;
      case 'talk-done': await send('mdp:skip'); break;
      default:
    }
  }

  // New phase: reset the per-phase scratch state.
  let lastPhase = null;
  ZB.onState((s) => {
    if (s.phase !== lastPhase) {
      lastPhase = s.phase;
      editing = false;
      draft = '';
      picked = null;
      autoSent = false;
      b = { words: [], slot: 0 };
      askSel.clear();
      if (s.phase === 'R2_DRAW') pad.reset();
    }
    state = s;
    render();
  });

  // ---------- clock and auto-submit ----------

  const ANSWER_PHASES = ['R1_ANSWER', 'R2_DRAW', 'R3_WORD'];
  setInterval(() => {
    if (ended || !state) return;
    if (!state.deadline || state.paused) { clock.textContent = ''; return; }
    const left = state.deadline - ZB.now();
    const secs = Math.max(0, Math.ceil(left / 1000));
    clock.textContent = secs;
    clock.classList.toggle('low', secs <= 10);

    // Just before time runs out, send what this suspect has.
    if (left < 1300 && !autoSent && ANSWER_PHASES.includes(state.phase) && !isDetective()) {
      autoSent = true;
      if (state.phase === 'R2_DRAW') {
        if (pad.hasInk() && (state.mine == null || pad.dirty)) ZB.emit('answer:submit', { png: pad.toPNG() });
      } else if (state.phase === 'R1_ANSWER') {
        const full = state.template && slotsOf(state.template).every((_, i) => b.words[i]);
        if (full && (state.mine == null || editing)) ZB.emit('answer:submit', { words: b.words });
      } else {
        const val = draft.trim();
        if (val && (state.mine == null || (editing && val !== state.mine))) {
          ZB.emit('answer:submit', { word: val.replace(/\s/g, '') });
        }
      }
    }
  }, 200);
})();

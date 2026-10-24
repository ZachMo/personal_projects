// Kings & Lords: card faces and small helpers for the host screen and phones.
// Needs deck.js (window.KL) and net.js (window.ZB).

(function () {
  const esc = (s) => ZB.esc(s);

  // A card face. opts.option shows only that half of a two-sided card.
  function cardHtml(key, opts = {}) {
    const c = KL.BY_KEY[key];
    if (!c) return '';
    let body;
    if (c.options) {
      body = c.options.map((o, i) => (opts.option == null || opts.option === i)
        ? `<p class="klc-opt ${opts.option === i ? 'on' : ''}"><b>${esc(o.label)}:</b> ${esc(o.text)}</p>` : '').filter(Boolean).join('<hr>');
    } else {
      body = `<p>${esc(c.text)}</p>`;
    }
    return `<div class="klc ${c.deck} ${opts.option != null && c.options ? 'picked' : ''} ${opts.cls || ''}" ${opts.uid ? `data-uid="${esc(opts.uid)}"` : ''}>
      <div class="klc-top"><span class="klc-deck">${c.deck === 'king' ? 'King' : 'Lord'}</span>${opts.badge || ''}</div>
      <div class="klc-name">${esc(c.name)}</div>
      <div class="klc-icon" aria-hidden="true">${c.icon}</div>
      <div class="klc-text">${body}</div>
      ${opts.html || ''}
    </div>`;
  }

  // The back of a card, for face-down Knights.
  function backHtml(cls) {
    return `<div class="klc back ${cls || ''}"><div class="klc-back">♛</div></div>`;
  }

  const gold = (n) => `<span class="kl-gold">${Number(n || 0).toLocaleString('en-US')}</span>`;

  window.KLUI = { cardHtml, backHtml, gold };
})();

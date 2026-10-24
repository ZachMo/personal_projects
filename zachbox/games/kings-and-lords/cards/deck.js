// Kings & Lords: every card in both decks. The server and the browser both load
// this file, so the text on a phone always matches what the server does.
//
// Based on One King One Crown (onecrown.store), shared under CC BY-NC-SA 4.0.
// Card names follow the original; the text is reworded for phones.
//
// A card's `inputs` are the choices its player makes before it is played:
//   player  pick a player. filter: otherLord, other, anyLord
//   amount  pick one of `choices`
//   text    type a short line
// A card with `options` has two halves; the player picks one, and each half
// has its own text and inputs. `when` limits when it can be played:
//   r2  not in round 1    late  rounds 3 and 4 only    last  round 4 only
//   outOfTurn  only when the game asks (King Maker)

(function (root) {
  const P = (name, label, filter, extra) => ({ name, kind: 'player', label, filter, ...extra });

  const CARDS = [
    // ---------- Lord deck (74) ----------
    {
      key: 'actors', deck: 'lord', name: 'Actors', count: 3, icon: '🎭',
      options: [
        { label: 'Praise', text: 'Everyone must thank the King for their glorious rule, however horrible and cruel it has been.', inputs: [] },
        { label: 'Mock', text: 'Everyone must laugh at the player of your choice.', inputs: [P('target', 'Who gets laughed at?', 'other')] },
      ],
    },
    {
      key: 'allies', deck: 'lord', name: 'Allies', count: 3, icon: '🤝',
      text: 'Pick a Lord. They choose: you gain 100 gold, or they lose 200 to the bank. Everyone may try to talk them into the second one.',
      inputs: [P('target', 'Which Lord decides?', 'otherLord')],
    },
    {
      key: 'badBlood', deck: 'lord', name: 'Bad Blood', count: 3, icon: '⚡',
      text: 'Pick two Lords. At the start of every round you gain 200 from the bank, until one of them pays the other 200. They can pay at any time.',
      inputs: [P('target', 'First Lord', 'otherLord'), P('target2', 'Second Lord', 'otherLord', { distinct: true })],
    },
    {
      key: 'beggars', deck: 'lord', name: "Beggar's Blessing", count: 3, icon: '🪙',
      text: 'Every Lord with 300 gold or less gains 200.', inputs: [],
    },
    {
      key: 'betrayal', deck: 'lord', name: 'Betrayal', count: 4, icon: '🗡️', when: 'r2',
      text: 'Take all the gold of another Lord. At least one other Lord must back you, or it fails. A Knight blocks it. Not in round 1.',
      inputs: [P('target', 'Who do you betray?', 'otherLord')],
    },
    {
      key: 'betrayKing', deck: 'lord', name: 'Betray the King', count: 2, icon: '⚔️', when: 'r2',
      text: 'The King rolls. 1–3: you and the King swap places and gold. 4–6: the King stays and gains 200. Two other players must back you, or it fails. Not in round 1.',
      inputs: [],
    },
    {
      key: 'council', deck: 'lord', name: 'Council Meeting', count: 3, icon: '🏛️',
      options: [
        { label: 'Vote', text: 'Everyone votes. If all say yes, you take 100 from the King. If anyone says no, you lose 100 to the bank.', inputs: [] },
        { label: 'Draw', text: 'Draw two cards, but you must praise the King out loud.', inputs: [] },
      ],
    },
    {
      key: 'divineRight', deck: 'lord', name: 'Divine Right', count: 1, icon: '☁️', when: 'late',
      text: 'Only with 300 gold or less, in rounds 3 and 4. Roll: on 5 or 6 you gain 1200.', inputs: [],
    },
    {
      key: 'grudge', deck: 'lord', name: 'Grudge', count: 2, icon: '🔪',
      text: 'Pick a player and a Lord. The player must agree to you taking 200 from that Lord. If they refuse, you lose 100 to the bank.',
      inputs: [P('target', 'Who must agree?', 'other'), P('target2', 'Whose gold do you want?', 'otherLord')],
    },
    {
      key: 'helpingHand', deck: 'lord', name: 'Helping Hand', count: 3, icon: '🫴',
      text: 'Draw 2 cards and play one more card this turn.', inputs: [],
    },
    {
      key: 'hindsight', deck: 'lord', name: 'Hindsight', count: 2, icon: '🔮',
      text: 'Bet on a Lord to play Betrayal before the end of next round. Right: gain 300. Wrong: lose 100.',
      inputs: [P('target', 'Who will betray?', 'otherLord')],
    },
    {
      key: 'icarus', deck: 'lord', name: 'Icarus', count: 2, icon: '☀️',
      text: 'Roll. 4–6: every other Lord pays you 100. 1–3: you pay every other Lord 100. Only if you can afford it.', inputs: [],
    },
    {
      key: 'indebted', deck: 'lord', name: 'Indebted', count: 2, icon: '⛓️',
      text: 'Pick a Lord and roll. 3–6: they pay you 100 at the start of every round, until someone frees them by paying you 200. Debts end if either of you becomes King.',
      inputs: [P('target', 'Who owes you?', 'otherLord')],
    },
    {
      key: 'isolation', deck: 'lord', name: 'Isolation', count: 3, icon: '🚪',
      options: [
        { label: 'Hide', text: 'No one can look at your cards until the end of your next turn.', inputs: [] },
        { label: 'Guard', text: 'No one can take gold from you until the end of your next turn. Betrayal still works.', inputs: [] },
      ],
    },
    {
      key: 'kingMaker', deck: 'lord', name: 'King Maker', count: 2, icon: '🖐️', when: 'outOfTurn',
      text: 'Play out of turn when anyone plays Betray the King. Back the King (+1 to the roll) or the rebel (−1). If your side loses, pay 300 to the bank.',
      inputs: [],
    },
    {
      key: 'knight', deck: 'lord', name: 'Knight', count: 2, icon: '🛡️', knight: true,
      text: 'Place face down in front of you. It blocks one Betrayal. Any card can be placed face down as a bluff, but only a real Knight protects.',
      inputs: [],
    },
    {
      key: 'loyalty', deck: 'lord', name: 'Loyalty', count: 3, icon: '⚖️',
      options: [
        { label: 'Choose', text: 'Pick a player. They choose: pay you 100, or make the King pay you 100.', inputs: [P('target', 'Who chooses?', 'other')] },
        { label: 'Pledge', text: 'Make a Lord pay the King 100 and pledge their loyalty out loud.', inputs: [P('target', 'Who pledges?', 'otherLord')] },
      ],
    },
    {
      key: 'meat', deck: 'lord', name: 'Meat for Meat', count: 4, icon: '🍖',
      text: 'You and another Lord roll. If you roll higher, take 200 from them.',
      inputs: [P('target', 'Who do you challenge?', 'otherLord')],
    },
    {
      key: 'champion', deck: 'lord', name: "People's Champion", count: 1, icon: '🙌', when: 'last',
      text: 'Round 4 only. Name a Lord for the throne. If every other Lord agrees, they roll against the King. Higher roll wins the crown and the King\'s gold.',
      inputs: [P('target', 'Who should be King?', 'anyLord')],
    },
    {
      key: 'royalBomb', deck: 'lord', name: 'Royal Bomb', count: 1, icon: '☣️', noSteal: true,
      text: 'You and every other Lord lose 800. It can\'t be stolen. You can give it away or throw it out during Negotiation. If you become King, it is thrown out. Use it as a threat.',
      inputs: [],
    },
    {
      key: 'scout', deck: 'lord', name: 'Scout', count: 2, icon: '🌲',
      text: 'Bet on a Lord to become King by the end of next round. Right: gain 300. Wrong: lose 100.',
      inputs: [P('target', 'Who will be King?', 'anyLord')],
    },
    {
      key: 'shadowDeal', deck: 'lord', name: 'Shadow Deal', count: 5, icon: '🌑',
      text: 'Give another player 100 or 200 from the bank. It can be the King.',
      inputs: [P('target', 'Who gets the gold?', 'other'), { name: 'amount', kind: 'amount', label: 'How much?', choices: [100, 200] }],
    },
    {
      key: 'subRosa', deck: 'lord', name: 'Sub Rosa', count: 5, icon: '👁️',
      options: [
        { label: 'Hand', text: 'Look at another player\'s hand. Then roll: on 4 or more, take one of their cards (not from the King).', inputs: [P('target', 'Whose hand?', 'other')] },
        { label: 'Knight', text: 'Look at one face-down card in front of another player. Is it a real Knight?', inputs: [P('target', 'Whose face-down card?', 'other', { hasFront: true })] },
      ],
    },
    {
      key: 'subsidies', deck: 'lord', name: 'Subsidies', count: 3, icon: '🏦',
      text: 'Every Lord gets gold from the bank. 0 gold: +300. 100–300: +200. 400–500: +100.', inputs: [],
    },
    {
      key: 'suppress', deck: 'lord', name: 'Suppress Rebellion', count: 2, icon: '✊',
      text: 'The King rolls. On 1–3, the bank gives you 200 and every other Lord 100.', inputs: [],
    },
    {
      key: 'tithe', deck: 'lord', name: 'Tithe', count: 2, icon: '📜',
      text: 'Pick a player. They pick a Lord who gives you 100.',
      inputs: [P('target', 'Who picks?', 'other')],
    },
    {
      key: 'unprotected', deck: 'lord', name: 'Unprotected', count: 2, icon: '🪓',
      text: 'Roll. On 5 or 6, every face-down card in front of other players is thrown out.', inputs: [],
    },
    {
      key: 'wrath', deck: 'lord', name: 'Wrath', count: 4, icon: '🔥',
      options: [
        { label: 'Burn', text: 'You lose 100. A Lord of your choice loses 300.', inputs: [P('target', 'Who burns?', 'otherLord')] },
        { label: 'Singe', text: 'Make a player lose 100 to the bank.', inputs: [P('target', 'Who loses 100?', 'other')] },
      ],
    },

    // ---------- King deck (25) ----------
    {
      key: 'plague', deck: 'king', name: 'Black Plague', count: 1, icon: '🐀',
      text: 'The Lords pair up and each rolls. If anyone in a pair rolls a 1, both lose 200. An odd Lord out rolls alone.', inputs: [],
    },
    {
      key: 'eyeForEye', deck: 'king', name: 'Eye for an Eye', count: 1, icon: '👁️‍🗨️',
      text: 'You lose 100 to the bank. A Lord of your choice loses 300.',
      inputs: [P('target', 'Who loses 300?', 'otherLord')],
    },
    {
      key: 'bendKnee', deck: 'king', name: 'Bend the Knee', count: 2, icon: '🧎',
      text: 'A Lord must thank you for everything you have done for them, or pay 300 to the bank. If they can\'t pay, they must thank you.',
      inputs: [P('target', 'Who bends the knee?', 'otherLord')],
    },
    {
      key: 'kHelpingHand', deck: 'king', name: 'Helping Hand', count: 1, icon: '🫴',
      text: 'Draw 2 cards and play one more card this turn.', inputs: [],
    },
    {
      key: 'kKnight', deck: 'king', name: 'Knight', count: 1, icon: '🛡️', knight: true,
      text: 'Place face down in front of a Lord. It blocks one Betrayal. They can\'t look at it.',
      inputs: [P('target', 'Who do you protect?', 'otherLord')],
    },
    {
      key: 'anchor', deck: 'king', name: 'Anchor', count: 2, icon: '⚓',
      text: 'Pick a Lord and a second Lord. The first chooses: lose 200 to the bank, or the second pays you 100.',
      inputs: [P('target', 'Who chooses?', 'otherLord'), P('target2', 'Who might pay you?', 'otherLord', { distinct: true })],
    },
    {
      key: 'loyalDog', deck: 'king', name: 'Loyal Dog', count: 3, icon: '🐕',
      text: 'Give a Lord 100 to 300 from the bank. They must say: "Thank you, my King. I pledge my loyalty to you, my King."',
      inputs: [P('target', 'Who is your loyal dog?', 'otherLord'), { name: 'amount', kind: 'amount', label: 'How much?', choices: [100, 200, 300] }],
    },
    {
      key: 'madKing', deck: 'king', name: 'Mad King', count: 1, icon: '🤪',
      text: 'Everyone rolls, you too. A Lord who rolls 1 loses 300. If you roll 1, you lose 500.', inputs: [],
    },
    {
      key: 'debtCollector', deck: 'king', name: 'Debt Collector', count: 2, icon: '💰',
      text: 'Pick a Lord. They pick someone who loses 200 to the bank.',
      inputs: [P('target', 'Who collects?', 'otherLord')],
    },
    {
      key: 'parrot', deck: 'king', name: 'Royal Parrot', count: 2, icon: '🦜',
      text: 'A Lord pays the bank 100 and repeats your sentence in a high voice. If they refuse, they pay 300.',
      inputs: [P('target', 'Who is your parrot?', 'otherLord'), { name: 'text', kind: 'text', label: 'What must they say?', max: 80 }],
    },
    {
      key: 'tides', deck: 'king', name: 'Shifting Tides', count: 1, icon: '🌊',
      text: 'Pick two Lords. Until your next turn, they can only take gold from each other. Betrayal still works.',
      inputs: [P('target', 'First Lord', 'otherLord'), P('target2', 'Second Lord', 'otherLord', { distinct: true })],
    },
    {
      key: 'snakes', deck: 'king', name: 'Snakes', count: 1, icon: '🐍',
      text: 'Name a Lord. Every other Lord raises a hand or not. If even one hand goes up, the named Lord loses 300 to the bank.',
      inputs: [P('target', 'Who is on trial?', 'otherLord')],
    },
    {
      key: 'kSubRosa', deck: 'king', name: 'Sub Rosa', count: 2, icon: '👁️',
      text: 'Look at a Lord\'s hand. Then roll: on 4 or more, throw out one of their cards.',
      inputs: [P('target', 'Whose hand?', 'otherLord')],
    },
    {
      key: 'scapegoat', deck: 'king', name: 'Scapegoat', count: 1, icon: '🐐',
      text: 'Every Lord votes for another Lord. The most votes loses 300 to the bank. Dice break a tie.', inputs: [],
    },
    {
      key: 'kingsEye', deck: 'king', name: "King's Eye", count: 2, icon: '🏰',
      text: 'Protect a Lord until your next turn. A Lord who looks at their cards or takes their gold pays the bank 100.',
      inputs: [P('target', 'Who do you protect?', 'otherLord')],
    },
    {
      key: 'rideTogether', deck: 'king', name: 'We Ride Together', count: 2, icon: '🐎',
      text: 'Pick two Lords. They roll, and the lower roll loses 200 to the bank. After the roll, they can both agree to lose 100 each instead.',
      inputs: [P('target', 'First rider', 'otherLord'), P('target2', 'Second rider', 'otherLord', { distinct: true })],
    },
  ];

  const BY_KEY = {};
  for (const c of CARDS) BY_KEY[c.key] = c;

  // The inputs for a card, given the half picked (0 or 1).
  function inputsFor(card, option) {
    if (card.options) return (card.options[option] || card.options[0]).inputs;
    return card.inputs || [];
  }

  const api = { CARDS, BY_KEY, inputsFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KL = api;
})(typeof window !== 'undefined' ? window : globalThis);

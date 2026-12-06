// The story of the game: every line anyone says, and what Pip the clockwork
// fox remembers. Pip's lines change with what Mira has already done — he is
// an NPC with a memory, not a hint machine on repeat.
export const SPEAKERS = {
  mira: 'Mira',
  pip: 'Pip',
  narrator: '',
};

export const LINES = {
  intro: {
    speaker: 'pip',
    text: 'Eleven fifty-eight, and the Great Clock has stopped. Oil the gears first, Mira — then the brass key. Midnight will not wait for us.',
  },
  foxFirst: {
    speaker: 'pip',
    text: 'The oil can is on the workbench, and the brass key hangs by the clock. Oil first, key second — dry gears snap a key in half, and I am not fetching a locksmith at midnight.',
  },
  foxAfterOil: {
    speaker: 'pip',
    text: 'The gears drink it up — listen, they are humming again. Now the key, Mira. Turn it slow, and do not stop until the bell answers.',
  },
  foxAfterKey: {
    speaker: 'pip',
    text: 'There it is! The bell! I told you midnight would come — and look, the lanterns are waking up all over town.',
  },
  foxRepeat: {
    speaker: 'pip',
    text: 'Still here, still ticking. Go on — the town is waiting for its midnight.',
  },
  takeOil: {
    speaker: 'mira',
    text: 'Oil can, pocketed. Pip was right — the gears have been dry for days.',
  },
  takeKey: {
    speaker: 'mira',
    text: 'The brass key, warm from the lamp. Heavy. It has wound this clock for forty years.',
  },
  oilClock: {
    speaker: 'mira',
    text: 'A drop here, a drop there… there. The gears sigh and start to turn, slow as a waking cat.',
  },
  oilClockNoKeyHint: {
    speaker: 'pip',
    text: 'Oiled! Now the key, Mira — it hangs right beside the clock.',
  },
  keyBeforeOil: {
    speaker: 'pip',
    text: 'Not yet! The gears are dry as old bread — wind them now and the key will snap. Oil first, I beg you.',
  },
  windClock: {
    speaker: 'mira',
    text: 'Turn… turn… the spring catches — the hands are moving! Eleven fifty-nine…',
  },
  examineClockStopped: {
    speaker: 'mira',
    text: 'The Great Clock, stopped at 11:58. Two minutes to midnight, and the whole town is counting on its bell.',
  },
  examineClockOiled: {
    speaker: 'mira',
    text: 'The gears are oiled and turning slow. It only needs the key now.',
  },
  catPet: {
    speaker: 'mira',
    text: 'Momo does not even open an eye — just a louder purr. Some guardians sleep through everything.',
  },
  catPetAgain: {
    speaker: 'pip',
    text: 'She has slept through three midnights, two storms and one very loud bell. Let her dream, Mira.',
  },
  windowLook: {
    speaker: 'mira',
    text: 'The rooftops are dark, every window waiting. When the bell rings, the lanterns will light, one by one, all the way to the harbour.',
  },
  windowAfterWin: {
    speaker: 'mira',
    text: 'Look — the lanterns! All the way to the harbour, like a river of fireflies.',
  },
  musicBox: {
    speaker: 'pip',
    text: 'The lullaby your grandmother wound every night. Play it after the bell, Mira — not before. We have a clock to save first.',
  },
  musicBoxAfterWin: {
    speaker: 'mira',
    text: 'The music box plays itself now, in time with the bell. Grandmother would have loved this midnight.',
  },
  lanternUnlit: {
    speaker: 'mira',
    text: 'Our lantern, dark. It only lights when the Great Clock rings midnight.',
  },
  lanternLit: {
    speaker: 'mira',
    text: 'Warm at last. One lantern lit, and a whole town to follow.',
  },
  alreadyHaveOil: {
    speaker: 'mira',
    text: 'I already have the oil can.',
  },
  alreadyHaveKey: {
    speaker: 'mira',
    text: 'The brass key is already in my pocket.',
  },
  useOilElsewhere: {
    speaker: 'mira',
    text: 'Oil belongs in the clock, nowhere else.',
  },
  useKeyElsewhere: {
    speaker: 'mira',
    text: 'The key only fits the Great Clock.',
  },
  win: {
    speaker: 'pip',
    text: 'Midnight! The bell rings, the lanterns light — you did it, Mira. The town sleeps safe tonight because of you.',
  },
};

export const TITLE = {
  game: "The Clockmaker's Fox",
  tagline: 'A tiny point-and-click tale — wind the Great Clock before midnight.',
  begin: 'Click anywhere, or press Enter, to begin',
  hint: 'Click a glowing thing to walk to it. Click an inventory item, then the clock, to use it.',
};

export const ENDING = {
  title: 'Midnight chimes.',
  body: 'The Great Clock rings twelve times, and the lanterns wake all over town — one by one, all the way to the harbour.',
  again: 'Press R to play again',
};

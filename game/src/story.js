// The Clockmaker's Fox — every word anybody says, in one place, so the writer
// (not the rules) owns the voice. Pip remembers what Mira has done: each of his
// lines is chosen from the flags, never from a fixed script, and Momo the cat
// answers differently the second time she is petted.

export const INTRO = {
  speaker: 'Mira',
  text: 'Two minutes to midnight, and the Great Clock has stopped at 11:58. Pip says he knows the order — oil first, then the key.',
};

export const FOX_LINES = {
  first: {
    speaker: 'Pip',
    text: '“Oil first, Mira. The gears are dry as old bones. Then the brass key. Never the other way round.”',
  },
  oilTaken: {
    speaker: 'Pip',
    text: '“Good, you have the oil. Tip it into the clock, gentle — the gears have waited long enough.”',
  },
  oiled: {
    speaker: 'Pip',
    text: '“The gears shine! Now the brass key — wind it, and mind the chime.”',
  },
  reminded: {
    speaker: 'Pip',
    text: '“Oil, then key. I have said it twice now, and I will say it a third time if I must.”',
  },
  afterWin: {
    speaker: 'Pip',
    text: '“See? I told you. Midnight, right on time.”',
  },
};

export const LINES = {
  takeOil: { speaker: 'Mira', text: 'Mira takes the oil can. It sloshes, full and golden.' },
  oilEmpty: { speaker: 'Mira', text: 'The oil can is empty now. It did its work.' },
  takeKey: { speaker: 'Mira', text: 'Mira takes the brass key. It is warm from the lamp.' },
  keyGone: { speaker: 'Mira', text: 'The brass key is already in her pocket, waiting for the clock.' },
  oilClock: { speaker: 'Mira', text: 'The oil slides into the gears. They sigh, loosen, and begin to remember how to turn.' },
  keyTooSoon: {
    speaker: 'Pip',
    text: '“Stop! The key grinds against dry gears — oil first, Mira. Always oil first.”',
  },
  windClock: { speaker: 'Mira', text: 'Mira turns the brass key. The Great Clock shudders… and strikes twelve!' },
  clockIdle: { speaker: 'Mira', text: 'The Great Clock stands at 11:58, its gears dry and still.' },
  clockOiled: { speaker: 'Mira', text: 'The gears gleam, oiled and ready. They only want the brass key now.' },
  clockWound: { speaker: 'Mira', text: 'The Great Clock is awake. Midnight belongs to it again.' },
  petCatFirst: { speaker: 'Momo', text: 'Momo the cat purrs, loud as a kettle, and leans into Mira’s hand.' },
  petCatAgain: { speaker: 'Momo', text: 'Momo remembers you. She headbutts Mira’s hand before it even reaches her.' },
  oilOnCat: { speaker: 'Pip', text: '“Not the cat, Mira. The clock. The cat is already perfectly oiled.”' },
  keyOnCat: { speaker: 'Momo', text: 'Momo bats at the brass key with one lazy paw, unimpressed.' },
  window: { speaker: 'Mira', text: 'Moonlight on the rooftops. Somewhere below, the whole town is holding its breath.' },
  musicbox: { speaker: 'Music box', text: 'The music box plays a thin, brave little tune — the clockmaker’s lullaby.' },
  lantern: { speaker: 'Mira', text: 'The lantern sways. Its light steadies, warm as honey.' },
  wrongUse: { speaker: 'Mira', text: 'That does not belong there.' },
  oilOnFox: { speaker: 'Pip', text: '“I am a fox, Mira, not a clock. Keep the oil for the gears.”' },
  keyOnFox: { speaker: 'Pip', text: '“I cannot wind it for you — you have the hands, I only have the paws.”' },
};

/** What the objective line under the clock reads, for each stage of the puzzle. */
export function objectiveFor(flags) {
  if (flags.wound) return 'Midnight — the clock sings again.';
  if (flags.oiled) return 'Wind the Great Clock with the brass key.';
  if (flags.oilTaken) return 'Oil the Great Clock, then find the brass key.';
  if (flags.metFox) return 'Take the oil can — oil first, then the key.';
  return 'Talk to Pip the fox. He knows the order.';
}

/** Pip's line for a visit, chosen from what Mira has already done. */
export function foxLineFor(flags) {
  if (flags.wound) return FOX_LINES.afterWin;
  if (flags.oiled) return FOX_LINES.oiled;
  if (flags.oilTaken) return FOX_LINES.oilTaken;
  if (flags.metFox) return FOX_LINES.reminded;
  return FOX_LINES.first;
}

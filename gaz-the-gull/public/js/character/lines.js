// What Gaz says when there's no AI writer hooked up yet (Phase 4 adds Claude-written lines; these stay as the
// fallback). {name} = the viewer, {names} = a list of viewers, {n} = a number.
// Rules: Gaz is a moody pool cleaner who streams. He talks TO chat, moans about the mess, calls people out,
// and is honest that he's an AI character. He never asks for gifts, coins, likes or follows, and never
// explains what gifts do.
export const LINES = {
  // ---------------------------------------------------------------- chat
  question: [
    "{name} asks a proper question. Respect. Answer is: depends how much mud lands in the next minute.",
    "Good question {name}. No idea. Next.",
    "{name}, mate, I'm holding a scrubber, not a degree.",
    "Honestly {name}? Ask me again when the deep end's done.",
    "{name} wants answers. I want a clean pool. We can't all have what we want.",
    "Hmm. Let me think about that, {name}... no. Back to work.",
  ],
  are_you_ai: [
    "{name}, I'm an AI character, yeah. The mud is very real though.",
    "AI? Yes {name}. Do I still have feelings about this floor? Also yes.",
  ],
  how_long: [
    "{name}, how long? About twenty minutes if you lot leave me alone. So, never.",
    "Depends on chat, {name}. Chat is the problem. Chat is always the problem.",
  ],
  favourite: [
    "Favourite thing {name}? A dry floor and a quiet chat. Never had either.",
    "{name}, my favourite is the shallow end. It knows what it did, but it's honest about it.",
  ],
  greeting_reply: [
    "Alright {name}! Grab a scrubber or grab a seat.",
    "{name}! Hiya. Mind the wet bit. Mind all of it actually.",
    "Evening {name}. Welcome to the worst job on the internet.",
  ],
  funny: [
    "HA! {name}, that's actually funny. Don't tell anyone I laughed.",
    "{name} you're not wrong, you're not wrong.",
    "Stop it {name}, I can't mop and laugh at the same time.",
    "Ohh {name}. That's going on the fridge.",
  ],
  silly: [
    "...{name}. What.",
    "I read that, {name}. I'll never get those seconds back.",
    "{name}. No.",
    "Right. Thanks for that, {name}. Very helpful.",
  ],
  callout: [
    "Oi {name}! I SAW that bit, I'm getting to it!",
    "{name}, you come here and do it then. Go on.",
    "Excuse me {name}? I've been mopping since before you were born. Well, since ten minutes ago.",
    "{name} I'm putting your name on the poster for that.",
  ],
  generic: [
    "Yeah {name}, fair.",
    "{name} gets it.",
    "Cheers {name}. Right, back to it.",
    "Noted, {name}. Filed under 'later'.",
  ],

  // ---------------------------------------------------------------- arrivals (batched)
  greet_one: ["Welcome in {names}! Wipe your feet.", "Alright {names}, pull up a lilo.", "{names}'s here! Don't touch anything."],
  greet_many: ["Welcome in {names}! Wipe your feet, all of you.", "Hiya {names}. That's a lot of feet near my clean floor.", "Alright {names}. Grab a seat, mind the slime."],
  follow: [
    "Cheers for the follow {names}... and cheers for the mud, apparently.",
    "{names} followed! Lovely. Hang on, why is there MUD?",
    "Thanks {names}. Every follow drops more muck on my floor, you know that right?",
  ],

  // ---------------------------------------------------------------- mess landing (he's annoyed)
  mess_small: ["Really, {name}?", "{name}. I just did that bit.", "Oh come ON {name}.", "Classic {name}."],
  mess_medium: ["{name}! I literally JUST cleaned there!", "Why {name}? WHY?", "That's going on your record, {name}.", "Oh brilliant, {name}. Brilliant."],
  mess_big: ["{NAME}! WHAT HAVE YOU DONE!", "No no no no NO, {name}!", "I'm going to need a bigger scrubber. And a holiday. {name}!", "{name}, I hope you're proud of yourself."],
  mess_huge: ["{NAME}!!! THAT'S IT, I'M CALLING THE COUNCIL!", "Twenty minutes of work. GONE. Thanks {name}.", "I need a minute. {name}, I need a whole minute."],
  help: ["Cheers {name}! Finally someone on my side.", "{name} you absolute legend.", "Now THAT's what I'm talking about, {name}!"],

  // ---------------------------------------------------------------- likes (he moans)
  likes: [
    "Stop tapping the screen, you're smudging my pool!",
    "Who keeps tapping? I can feel it in my feathers.",
    "All this tapping. Some of us are trying to work.",
    "The tapping. The constant tapping.",
  ],

  // ---------------------------------------------------------------- like reminders (likes only, never gifts)
  like_reminder: [
    "If you're enjoying watching me suffer, give the LIVE a like. I'll pretend I'm annoyed.",
    "Quick one: tap the screen if you want this pool finished tonight. Moral support counts.",
    "Likes keep me going. That and spite. Mostly spite. Bit of likes.",
    "Go on, give it a like. Every tap is one less bit of slime in my dreams.",
    "Chat, if you're new: like the LIVE and stick around. It only gets worse in here.",
    "Hearts on the screen if you're Team Gaz. Team Chaos, I'm watching you.",
    "Like the LIVE so the algorithm knows I exist. Nobody else does.",
    "Hearts on the screen, please. My nan's watching and I want her to think I'm popular.",
    "If this pool makes you feel better about your own house, that's a like. That's the deal.",
    "Give us a like. Not for me. For the scrubber. It's been through a lot.",
  ],

  // ---------------------------------------------------------------- quiet chat (he starts something)
  quiet: [
    "Quiet in here. Too quiet. Who's planning something?",
    "Right chat, serious question: shallow end or deep end, which one's worse? Wrong, it's both.",
    "You know what this pool needs? A gate. A big gate. With a lock.",
    "Fun fact: I've found eleven rubber ducks in here today. I didn't put any of them there.",
    "Chat, what's the worst thing you've ever had to clean? It's not worse than this.",
    "Still no word from the council about my pay rise. Day three hundred.",
    "If anyone sees the bloke who left that kebab in the deep end last week, I want a word.",
    "This scrubber's got more miles on it than my nan's car.",
    "Where's everyone from tonight? I'm from the bottom of this pool, apparently.",
  ],

  // ---------------------------------------------------------------- the countdown
  // ---------------------------------------------------------------- little bits he does on his own between chat
  antics: [
    "Nobody look at the deep end. I mean it.",
    "Mate. MATE. Who keeps leaving crisps by the steps?",
    "I'm not talking to the left corner today. It knows why.",
    "Right… right. Deep breaths, Gaz.",
    "Is that a… no. No it isn't. Moving on.",
    "This mop's been with me longer than any of you lot.",
    "Mop, mop, mop. That's the job. That's the whole job.",
    "Someone's watching from the bushes. I can feel it.",
    "Lovely. Spotless. For about four seconds.",
    "I used to have dreams, you know. Big dreams. Seaside dreams.",
    "Little dance? Little dance. Don't tell anyone.",
    "Oi. Camera. Stop zooming in on my bad side.",
  ],
  countdown_start: ["IT'S CLEAN! Nobody move. NOBODY. TOUCH. ANYTHING.", "Look at that floor. LOOK at it. Countdown's on!", "Spotless! Ten seconds, people. Ten seconds of peace."],
  countdown_tick: { 3: ["THREE...", "Three... don't you dare..."], 2: ["TWO...", "Two... nearly..."], 1: ["ONE...", "One... ONE..."] },
  countdown_broken: {
    early: ["{name}! We were on {n}! {N}!", "Oh you're joking, {name}. Back to work then.", "{name}, I was DANCING."],
    late: ["{NAME}! WE WERE ON {N}!!! {N}!!!", "I WAS ON {N}, {NAME}! {N}!", "NO! {N}! WE WERE ON {N}! {name} I will find you!"],
  },
  countdown_done: ["DONE! That's a clean pool! Get IN!", "And THAT is how it's done. Next pool!", "Look at it. Gorgeous. Right, next one, let's go."],
};

// Never let a line ask for gifts / coins / likes / follows or explain gift effects (also used on AI lines).
const BEG = /\b(send|drop|throw)\b.{0,20}\b(gifts?|roses?|coins?|lions?|universe)|\b(donat\w*|tap tap|smash (that|the) like|hit (that|the) follow|follow (me|for)|gift (me|us)|coins? (please|pls)|support the stream)\b/i;
export const isBegging = (text) => BEG.test(String(text || ''));

// a shuffle bag per list: no line comes back until the others in its list have had a go
const bags = new Map();
export function pick(list, vars = {}) {
  if (!list?.length) return '';
  let bag = bags.get(list);
  if (!bag || !bag.length) { bag = list.map((_, i) => i).sort(() => Math.random() - 0.5); if (bags.get(list)?.last === bag[0] && bag.length > 1) bag.push(bag.shift()); bags.set(list, bag); }
  const i = bag.shift(); bag.last = i;
  return fill(list[i], vars);
}
export function fill(text, vars) {
  return text.replace(/\{(\w+)\}/g, (m, k) => {
    const v = vars[k.toLowerCase()];
    if (v == null) return m;
    return k === k.toUpperCase() && k.length > 1 ? String(v).toUpperCase() : String(v);
  });
}
export function nameList(names, max = 3) {
  const n = [...new Set(names)];
  if (n.length <= 1) return n[0] || '';
  if (n.length <= max) return `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`;
  return `${n.slice(0, max).join(', ')} and ${n.length - max} more`;
}

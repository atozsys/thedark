// All the words live here. Edit freely.

export const LEVELS = [
  { name: 'Cheesy', blurb: 'Terrible pickup lines. Zero shame.' },
  { name: 'Flirty', blurb: 'Teasing, winking, plausible deniability.' },
  { name: 'Romantic', blurb: 'Soft voice. Long looks.' },
  { name: '18+', blurb: 'Things you would not say out loud on a bus.' },
  { name: 'No boundaries', blurb: 'The brave deck. Skip still works.' },
];

export const TOPICS = {
  exes: 'Exes',
  body: 'Bodies & looks',
  touch: 'Touch & kissing',
  fantasy: 'Fantasies',
  photo: 'Selfies & voice notes',
};

export const QUESTIONS = [
  { id: 'mood', q: 'Your mood right now, in three words' },
  { id: 'song', q: 'A song that reminds you of me' },
  { id: 'power', q: 'Your secret superpower' },
  { id: 'first', q: 'First impression of me vs. what you think now' },
  { id: 'rate', q: 'Rate my flirting from 1 to 10', type: 'rate' },
  { id: 'admit', q: 'One crazy thing you would never admit to anyone else' },
  { id: 'lift', q: 'We are stuck in an elevator for two hours. What happens?' },
  { id: 'weak', q: 'What instantly makes you weak in the knees?' },
  { id: 'text', q: 'The text you typed to me but never sent' },
  { id: 'trouble', q: 'Which of us is the bad influence? Show evidence.' },
];

export const ROASTS = [
  'Below 8? Your taste needs a software update.',
  'Noted. This will be used against you.',
  'Interesting. You are still here though.',
  'Bold score from someone smiling at their phone.',
  'Your honesty is hot. Your judgement, less so.',
];

const T = 'truth', D = 'dare', F = 'flirt';
// [level, type, text, topics]
export const CARDS = [
  [0, T, 'What is the cheesiest thing you have ever done for a crush?'],
  [0, T, 'Which movie couple are we, and which one of us is the problem?'],
  [0, T, 'What is your most embarrassing autocorrect moment?'],
  [0, T, 'What song would play when I walk into the room?'],
  [0, D, 'Use your worst pickup line on me. I will rate the damage.'],
  [0, D, 'Describe me using only five emojis.'],
  [0, D, 'Write me a two-line poem. It must rhyme and it must be awful.'],
  [0, D, 'Send a voice note saying my name like a movie trailer.', ['photo']],
  [0, F, 'Are you a loading screen? Because I would happily wait for you.'],
  [0, F, 'I was going to play it cool, but then you replied.'],
  [0, F, 'Finish this line: "If you were a snack, you would be..."'],
  [0, F, 'Give me a nickname. I am legally required to accept it.'],

  [1, T, 'What did you notice about me first? Do not say my personality.', ['body']],
  [1, T, 'Have you ever re-read our chats? Which part?'],
  [1, T, 'What do I do that you pretend not to like?'],
  [1, T, 'When did you last think about me at a bad time?'],
  [1, D, 'Send a selfie of the exact face you are making right now.', ['photo']],
  [1, D, 'Compliment me without using any adjectives.'],
  [1, D, 'Say something that would make me put my phone down and blush.'],
  [1, D, 'Text me like we just met at a party and you are trying hard.'],
  [1, F, 'I have a theory that you are trouble. Prove me right.'],
  [1, F, 'You have been on my mind all day. Pay rent.'],
  [1, F, 'Finish this: "You would look really good..."', ['body']],
  [1, F, 'Tell me one thing I could say that you could not resist.'],

  [2, T, 'When did you first realise this was more than just talking?'],
  [2, T, 'What small thing makes you feel wanted?'],
  [2, T, 'What did you learn about love from your last relationship?', ['exes']],
  [2, T, 'What would you want me to know but find hard to say?'],
  [2, D, 'Describe our perfect evening, but stop just before the kiss.', ['touch']],
  [2, D, 'Record a goodnight message I can fall asleep to.', ['photo']],
  [2, D, 'Plan our first trip in exactly three sentences.'],
  [2, D, 'Write the first line of our love story.'],
  [2, F, 'If I were next to you right now, what would change?'],
  [2, F, 'Tell me where your hand goes when we are walking together.', ['touch']],
  [2, F, 'Pick a song. That is our slow dance.'],
  [2, F, 'I like you best when... finish it for me and I will tell you if you are right.'],

  [3, T, 'Where do you love to be kissed that nobody ever guesses?', ['touch']],
  [3, T, 'What is your biggest turn-on that has nothing to do with looks?'],
  [3, T, 'Have you ever had a dream about me you did not mention?', ['fantasy']],
  [3, T, 'Slow and teasing, or impatient? Defend your answer.', ['touch']],
  [3, D, 'Describe the kiss you would give me. Take your time.', ['touch']],
  [3, D, 'Whisper something in a voice note you would never say in daylight.', ['photo']],
  [3, D, 'Tell me what you would want me wearing on our next date. And why.', ['body']],
  [3, D, 'Make me blush in one sentence. You get one attempt.'],
  [3, F, 'We are alone and the lights go out. Your move.', ['touch']],
  [3, F, 'Tell me what you would do if I leaned in and stopped an inch away.', ['touch']],
  [3, F, 'Good behaviour is overrated. Convince me otherwise.'],
  [3, F, 'What would I have to do to make you lose your train of thought?'],

  [4, T, 'Tell me the thought about me you would never say out loud.', ['fantasy']],
  [4, T, 'What have you always wanted to try but never asked anyone for?', ['fantasy']],
  [4, T, 'What is the boldest thing you have ever done to get someone alone?', ['exes']],
  [4, T, 'What is one rule you would break for me?'],
  [4, D, 'Describe a night with me from the moment the door closes.', ['fantasy', 'touch']],
  [4, D, 'Give me three instructions for the next time I see you.', ['touch']],
  [4, D, 'Confess your most distracting thought from this week.', ['fantasy']],
  [4, D, 'Write the message you would only send at 2 a.m.'],
  [4, F, 'You have me for one hour, no interruptions. What is the plan?', ['fantasy']],
  [4, F, 'Tell me exactly how you would get my attention across a crowded room.'],
  [4, F, 'Who gives in first, you or me? Prove it.'],
  [4, F, 'Tell me to stop being good. In your own words.'],
].map(([level, type, text, topics = []]) => ({ level, type, text, topics }));

export const PAIRS = [
  [0, 'Bad joke', 'Bad dance move'], [0, 'Good morning text', 'Good night call'],
  [0, 'Share dessert', 'Fight for the last bite'], [0, 'Matching outfits', 'Matching memes'],
  [1, 'Eye contact', 'A sly smile'], [1, 'Make the first move', 'Wait and suffer'],
  [1, 'Long drive', 'Rooftop at midnight'], [1, 'Double text', 'Pretend I was asleep'],
  [1, 'Tease me', 'Compliment me'], [1, 'Steal your hoodie', 'Steal your fries'],
  [2, 'Forehead kiss', 'Hand on the waist', ['touch']], [2, 'Love letter', 'Surprise visit'],
  [2, 'Slow dance', 'Stargazing'], [2, 'Kiss in the rain', 'Kiss at the door', ['touch']],
  [3, 'Neck kisses', 'Whispers', ['touch']], [3, 'Lights on', 'Lights off'],
  [3, 'Slow burn', 'No patience'], [3, 'Take the lead', 'Be led'],
  [4, 'Tell me what to do', 'Let me surprise you', ['fantasy']], [4, 'Blindfold', 'Mirror', ['fantasy']],
  [4, 'Almost get caught', 'All night, door locked', ['fantasy']],
].map(([level, a, b, topics = []]) => ({ level, a, b, topics }));

export const MATCH = ['Same brain. Dangerous.', 'Matched. Get a room. Oh wait, you have one.', 'Suspiciously compatible.'];
export const CLASH = ['Total disagreement. Kiss and make up.', 'Wrong answer, but keep talking.', 'Opposites attract. Allegedly.'];

export const METER = [
  '104%. The scanner has asked for some privacy.',
  '69%. The machine refuses to elaborate.',
  '87%. The missing 13% is someone being stubborn.',
  '12%, but the thumb was sweating. Nervous?',
  '99%. One percent deducted for overthinking.',
  'Error: too hot. Please step away from each other.',
  '73%. Rises to 100% after coffee.',
];

export const DODGES = ['Nice try', 'Too slow', 'Missed me', 'Are you sure?', 'Your thumb knows the truth', 'Just say yes'];

// Built-in stickers: picture + caption. `move` ones are short looping animations.
export const STICKERS = {
  missme: { art: 'heart', text: 'Miss me?' }, behave: { art: 'devil', text: 'Behave. Or don\'t.' },
  toohot: { art: 'chilli', text: 'Too hot' }, arrest: { art: 'cuffs', text: 'You\'re under arrest' },
  foryou: { art: 'rose', text: 'For you' }, unlock: { art: 'key', text: 'Come unlock me' },
  yourmove: { art: 'dice', text: 'Your move' }, trouble: { art: 'devil', text: 'Trouble?' },
  mine: { art: 'heart', text: 'Mine.' }, sorry: { art: 'rose', text: 'Forgive me?' },
  spicy: { art: 'chilli', text: 'Say that again' }, comeback: { art: 'cuffs', text: 'Stay right there' },
  g_heart: { art: 'heart', text: 'Heartbeat', move: true }, g_devil: { art: 'devil', text: 'Up to no good', move: true },
  g_chilli: { art: 'chilli', text: 'Spicy', move: true }, g_cuffs: { art: 'cuffs', text: 'Caught you', move: true },
  kissme: { art: 'lips', text: 'Come here' }, biteme: { art: 'lips', text: 'Bite me' }, peachy: { art: 'peach', text: 'Nice view' },
  cherry: { art: 'cherry', text: 'Just a taste' }, bigtalk: { art: 'aubergine', text: 'Big talk' }, cooloff: { art: 'ice', text: 'Cool off' },
  meltme: { art: 'ice', text: 'You melt me' }, tonight: { art: 'neon', text: 'Tonight?' }, open247: { art: 'neon', text: 'Open all night' },
  drinks: { art: 'bottle', text: 'One more drink' }, candle: { art: 'candle', text: 'Lights off' }, letter: { art: 'envelope', text: 'Read this alone' },
  g_lips: { art: 'lips', text: 'Kiss', move: true }, g_neon: { art: 'neon', text: 'Neon devil', move: true }, g_peach: { art: 'peach', text: 'Bounce', move: true },
  g_cherry: { art: 'cherry', text: 'Swinging cherries', move: true }, g_aubergine: { art: 'aubergine', text: 'Oh really', move: true }, g_bottle: { art: 'bottle', text: 'Spin it', move: true }, g_rings: { art: 'rings', text: 'Tangled up', move: true },
  g_dice: { art: 'dice', text: 'Feeling lucky', move: true }, g_rose: { art: 'rose', text: 'Swoon', move: true },
};
export const EMOJI = '😏 😘 😍 🥰 😉 😈 🥵 🤤 🫦 💋 💦 🔥 ❤️ 💔 💘 💕 🌹 🍑 🍒 🍓 🌶️ 🍷 🥂 🍫 😂 🤣 😜 🤪 😝 🙃 😇 🤭 🙈 🫣 😳 😱 😴 🥺 😭 😤 🙄 🤔 🫠 😎 👀 👅 👑 💍 🤗 🤝 🙌 👏 🤞 🫶 💃 🕺 🎉 🌙 ⭐ 🛏️'.split(' ');

// One per day, the same for both phones. Kept mild enough for every level.
export const DAILY = [
  'What made you smile today that you have not told anyone?', 'If I turned up at your door right now, what are we doing?',
  'What is one thing you want more of from me?', 'What did you nearly text me today?', 'Which song is today?',
  'What is the last thing you daydreamed about?', 'What would our Sunday morning look like?', 'What is your love language when you are tired?',
  'Describe today as a film title. Then ours.', 'What is a compliment you never forgot?', 'What small thing do I do that gets you?',
  'Where are we going first, and who forgets the tickets?', 'What are you quietly proud of this week?', 'What would you cook to impress me?',
  'What is something you pretend not to care about?', 'What is your favourite memory of us so far?', 'What would you steal from my wardrobe?',
  'What is a secret talent I have not seen yet?', 'What scares you a little about liking someone?', 'What were you like at sixteen?',
  'What should I know before our next date?', 'What is the most romantic thing that costs nothing?', 'Who said the last thing that made you blush?',
  'What would you do with one free day and me?', 'What do your friends know about me?', 'What are you overthinking today?',
  'What is one rule for us?', 'What is your perfect goodnight message?', 'What do you want to be asked more often?', 'What are we celebrating next?',
];

// [level, id, label, topics]
export const WISHES = [
  [0, 'coffee', 'Coffee date'], [0, 'cook', 'Cook together'], [0, 'movie', 'Movie night'], [0, 'drive', 'Long drive, no plan'],
  [1, 'latecall', 'Late-night call'], [1, 'meet', 'Meet this week'], [1, 'dress', 'Dress up for each other'], [1, 'dance', 'Slow dance in the kitchen'],
  [2, 'hand', 'Hold hands', ['touch']], [2, 'kiss', 'A kiss', ['touch']], [2, 'trip', 'A weekend away'], [2, 'more', 'Be more than this'],
  [3, 'cuddle', 'Fall asleep together', ['touch']], [3, 'massage', 'Trade massages', ['touch']], [3, 'night', 'Spend the night', ['touch']],
  [4, 'fantasy', 'Tell each other a fantasy', ['fantasy']],
].map(([level, id, text, topics = []]) => ({ level, id, text, topics }));

export const GUESSES = [
  [0, 'My perfect first date?', ['Street food walk', 'Fancy dinner', 'Arcade fight', 'Rooftop and talking']],
  [0, 'What do I do when I like someone?', ['Tease them', 'Go quiet', 'Send memes', 'Stare and deny it']],
  [0, 'My guilty pleasure?', ['Trashy reality TV', 'Sad songs', 'Midnight snacks', 'Stalking old photos']],
  [0, 'Who am I on a road trip?', ['The DJ', 'The sleeper', 'The navigator', 'The snack thief']],
  [1, 'What gets me first?', ['Eyes', 'Voice', 'Humour', 'Smell']],
  [1, 'When am I most likely to flirt?', ['Morning', 'Bored at work', 'After dinner', 'Way past midnight']],
  [1, 'What do I want you to notice?', ['My smile', 'My effort', 'My jokes', 'My silence']],
  [1, 'How do I act when jealous?', ['Totally fine (I am not)', 'Ask ten questions', 'Go cold', 'Get extra sweet']],
  [2, 'My favourite kind of affection?', ['Long hugs', 'Good words', 'Small gifts', 'Your full attention']],
  [2, 'Where should our first trip be?', ['Mountains', 'Beach', 'Big city', 'A room with a view and no plans']],
  [2, 'What would make me fall harder?', ['A handwritten note', 'Showing up', 'Remembering details', 'Cooking for me']],
  [3, 'My ideal pace?', ['Slow burn', 'All tease', 'No patience', 'Surprise me']],
  [3, 'What ruins my focus?', ['Your voice', 'Your hands', 'Your perfume', 'One look']],
  [4, 'Which dare would I say yes to?', ['Whisper it', 'Show me', 'Blindfold', 'All of the above']],
].map(([level, q, options]) => ({ level, q, options }));

export const FORFEITS = [
  [0, 'Send a voice note singing one line of a love song', ['photo']], [0, 'Change your nickname for me and explain it'], [0, 'You owe me a coffee'],
  [0, 'Talk only in emojis for the next three messages'], [1, 'Send the third photo in your gallery', ['photo']], [1, 'Give me three compliments, no repeats'],
  [1, 'Confess one thing you did just to get my attention'], [1, 'You plan the next date'], [2, 'Record a goodnight message', ['photo']],
  [2, 'Write me two lines you would never say in person'], [2, 'Tell me the exact moment you started liking me'], [3, 'Describe our next kiss', ['touch']],
  [3, 'Tell me what you are thinking, unedited'], [4, 'Answer any one question I ask, no dodging'], [4, 'Tell me a fantasy in three sentences', ['fantasy']],
].map(([level, text, topics = []]) => ({ level, text, topics }));

export const THEMES = {
  club: { name: 'Dark club', bar: '#1c0a10', hero: 'lips' }, neon: { name: 'Neon nights', bar: '#0b0716', hero: 'neon' },
  latex: { name: 'Black latex', bar: '#0a0a0b', hero: 'cuffs' }, satin: { name: 'Purple satin', bar: '#16092a', hero: 'devil' },
  candy: { name: 'Candy shop', bar: '#ffd3e4', hero: 'cherry', light: true }, diary: { name: 'Diary', bar: '#f6efdd', hero: 'pinkrose', light: true },
};
export const EFFECTS = {
  '': ['Plain', 'Just the words'], whisper: ['Whisper', 'Blurred until they lean in and tap'], shout: ['Shout', 'Big, loud and shaking'],
  heat: ['Heat', 'Glowing like a coal'], neon: ['Neon sign', 'Flickers on like a bar sign'],
};
// Opening lines for when nobody knows what to say. [level, text]
export const LINES = [
  [0, 'Quick, tell me something nobody at your work knows.'], [0, 'I had a great line ready. Then I saw your name.'], [0, 'Rate your day. I will fix it.'],
  [1, 'You are typing in my head again.'], [1, 'I was behaving until you showed up.'], [1, 'Truth or dare? Careful, I play dirty.'], [1, 'Stop being cute. I am trying to be serious.'],
  [2, 'What are you wearing in this conversation? I am wearing a smile.'], [2, 'Come closer. The internet is too far.'],
  [3, 'I have thoughts. None of them are polite.'], [3, 'Tell me to behave. See what happens.'], [3, 'Lights off, phone brightness down. Now talk to me.'],
  [4, 'Give me one good reason to stop thinking about you like that.'], [4, 'Pick a number from 1 to 3. No, you do not get to know what it is for.'],
].map(([level, text]) => ({ level, text, topics: [] }));

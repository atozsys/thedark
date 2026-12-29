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
  [3, T, 'What is the best kiss you have ever had, and what made it that good?', ['exes', 'touch']],
  [3, T, 'What do you wear to bed when nobody is watching?', ['body']],
  [3, D, 'Describe my hands on you using only three words.', ['touch']],
  [3, F, 'Tell me the exact spot on your neck. I will remember it.', ['touch']],
  [4, T, 'What was your last dirty dream about?', ['fantasy']],
  [4, T, 'What is your favourite position, and why that one?'],
  [4, T, 'What sound gives you away every time?'],
  [4, T, 'Where is the riskiest place you have ever done it?', ['exes']],
  [4, T, 'What turns you on that you would be embarrassed to type?', ['fantasy']],
  [4, T, 'Morning, or the middle of the night? Be specific.'],
  [4, T, 'Have you ever touched yourself thinking about me?', ['fantasy']],
  [4, T, 'What should someone never do to you in bed?'],
  [4, D, 'Send a voice note of the breath you would let out if I kissed your neck.', ['photo', 'touch']],
  [4, D, 'Tell me what you would take off first. Then what I should do about it.', ['body']],
  [4, D, 'Write the first five lines of our dirtiest story. I will write the next five.', ['fantasy']],
  [4, D, 'Tell me, step by step, how to make you lose control.', ['touch']],
  [4, D, 'Give me one order for tonight. I have to say yes or pay for it.', ['fantasy']],
  [4, D, 'Describe my mouth on your body. Start at the top and go slowly.', ['touch', 'body']],
  [4, D, 'Name three places in your home where you would want me.', ['fantasy']],
  [4, F, 'I am behind you, hands on your waist. What happens next?', ['touch']],
  [4, F, 'Slow and gentle, or up against the wall?', ['touch']],
  [4, F, 'Tell me how you want to be woken up tomorrow.', ['touch']],
  [4, F, 'You are not allowed to touch me for ten minutes. How long do you last?', ['touch']],
  [4, F, 'Say one filthy thing in the most polite way you can.'],
  [4, F, 'If I said "bedroom, now", what would you be wearing in two minutes?', ['body']],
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
  [3, 'Kiss on the neck', 'Bite on the lip', ['touch']], [3, 'Undress me slowly', 'Rip it off', ['touch']], [3, 'Shower together', 'Massage with oil', ['touch']],
  [4, 'On top', 'Underneath'], [4, 'Dirty talk', 'No talking, just sounds'], [4, 'Tie me up', 'Let me tie you up', ['fantasy']], [4, 'Bed', 'Anywhere but the bed'],
  [4, 'Quick and urgent', 'Hours of teasing'], [4, 'Handcuffs', 'Silk scarf', ['fantasy']], [4, 'Watch me', 'Touch me', ['touch']], [4, 'Morning sex', 'Midnight sex'],
  [4, 'Lingerie', 'Nothing at all', ['body']], [4, 'Beg for it', 'Make me beg', ['fantasy']], [4, 'Marks where nobody sees', 'Marks where everybody sees', ['touch']], [4, 'Role play', 'Just us, no games', ['fantasy']],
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
  kissme: { art: 'candle', text: 'Come here' }, biteme: { art: 'cherry', text: 'Bite me' }, peachy: { art: 'peach', text: 'Nice view' },
  cherry: { art: 'cherry', text: 'Just a taste' }, bigtalk: { art: 'aubergine', text: 'Big talk' }, cooloff: { art: 'ice', text: 'Cool off' },
  meltme: { art: 'ice', text: 'You melt me' }, tonight: { art: 'neon', text: 'Tonight?' }, open247: { art: 'neon', text: 'Open all night' },
  drinks: { art: 'bottle', text: 'One more drink' }, candle: { art: 'candle', text: 'Lights off' }, letter: { art: 'envelope', text: 'Read this alone' },
  g_lips: { art: 'heart', text: 'Kiss', move: true, old: true }, g_neon: { art: 'neon', text: 'Neon devil', move: true }, g_peach: { art: 'peach', text: 'Bounce', move: true },
  g_cherry: { art: 'cherry', text: 'Swinging cherries', move: true }, g_aubergine: { art: 'aubergine', text: 'Oh really', move: true }, g_bottle: { art: 'bottle', text: 'Spin it', move: true }, g_rings: { art: 'rings', text: 'Tangled up', move: true },
  g_dice: { art: 'dice', text: 'Feeling lucky', move: true }, g_rose: { art: 'rose', text: 'Swoon', move: true },
};
export const EMOJI = '😏 😘 😍 🥰 😉 😈 🥵 🤤 💦 🔥 ❤️ 💔 💘 💕 🌹 🍑 🍒 🍓 🌶️ 🍷 🥂 🍫 😂 🤣 😜 🤪 😝 🙃 😇 🤭 🙈 🫣 😳 😱 😴 🥺 😭 😤 🙄 🤔 🫠 😎 👀 👅 👑 💍 🤗 🤝 🙌 👏 🤞 🫶 💃 🕺 🎉 🌙 ⭐ 🛏️'.split(' ');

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

// Used instead from the 18+ level up. [level, question, topics]
export const DAILY_HOT = [
  [3, 'What did you think about in bed last night?'], [3, 'Where do you want to be kissed first today?', ['touch']], [3, 'What is the sexiest thing I have ever said to you?'],
  [3, 'What outfit of mine should come with a warning?', ['body']], [3, 'What puts you in the mood faster than anything else?'], [3, 'Which part of your body gets too little attention?', ['body']],
  [3, 'What would you do if we had one hour and a locked door?', ['fantasy']], [3, 'What is the hottest thing that is not sex?'], [3, 'When did you last want me at a very bad time?'],
  [3, 'Describe the perfect kiss, from start to finish.', ['touch']], [3, 'What would you like me to be better at?'], [3, 'What song belongs in the bedroom?'],
  [3, 'Which film scene would you act out with me?', ['fantasy']], [3, 'What is one thing you want us to try this month?', ['fantasy']], [3, 'What do you want to hear in your ear?'],
].map(([level, q, topics = []]) => ({ level, q, topics }));

// Ideas for a sealed question of your own. [level, question, topics]
export const ASKS = [
  [0, 'What is the most childish thing you still do?'], [0, 'Who was your worst crush, and what were you thinking?', ['exes']], [0, 'What is the last thing you searched for?'],
  [1, 'What were you doing the last time you smiled at my message?'], [1, 'What would you do if I turned up right now?'], [1, 'Who do your friends think I am?'],
  [2, 'When did you know I was different?'], [2, 'What are you scared to tell me?'], [2, 'What do you miss about me when I am quiet?'],
  [3, 'What is the dirtiest thought you have had about me?', ['fantasy']], [3, 'What did you want to do the last time we met, and did not?', ['touch']], [3, 'What is your weak spot?', ['body']],
  [4, 'What would you let me do to you, no questions asked?', ['fantasy']], [4, 'What do you think about when you are alone in bed?', ['fantasy']], [4, 'What is the wildest thing you have done, and with whom?', ['exes']], [4, 'What do you want me to do to you first?', ['touch']],
].map(([level, text, topics = []]) => ({ level, text, topics }));

// "Am I...?" The No button runs away from all of them. [level, question, topics]
export const AM_I = [
  [0, 'Am I cute?'], [0, 'Am I funny?'], [0, 'Am I your favourite?'], [0, 'Am I the smart one?'], [0, 'Am I better than your phone?'], [0, 'Am I always right?'],
  [1, 'Am I trouble?'], [1, 'Am I your type?'], [1, 'Am I on your mind right now?'], [1, 'Am I the reason you are smiling?'], [1, 'Am I better looking than your ex?', ['exes']], [1, 'Am I getting that date?'],
  [2, 'Am I the first person you text?'], [2, 'Am I worth the wait?'], [2, 'Am I in your future?'], [2, 'Am I the one?'], [2, 'Am I allowed to miss you?'],
  [3, 'Am I making you blush?'], [3, 'Am I hard to resist?'], [3, 'Am I a good kisser?', ['touch']], [3, 'Am I in your dreams? The other kind.', ['fantasy']], [3, 'Am I distracting you?'],
  [4, 'Am I allowed in your bed?'], [4, 'Am I the best you ever had?', ['exes']], [4, 'Am I making you want it?'], [4, 'Am I on top tonight?'], [4, 'Am I allowed to undress you?', ['touch']], [4, 'Am I going to hear you beg?', ['fantasy']],
].map(([level, text, topics = []]) => ({ level, text, topics }));

// Ideas for the I owe you list. [level, text, topics]
export const IOUS = [
  [0, 'A coffee'], [0, 'Dinner, your choice'], [0, 'One honest apology'], [0, 'Control of the music for a day'], [0, 'A favour, no questions'],
  [1, 'Three compliments'], [1, 'A late-night phone call'], [1, 'A selfie, right now', ['photo']], [1, 'The next date, fully planned'],
  [2, 'A handwritten letter'], [2, 'A slow dance'], [2, 'A long hug', ['touch']], [2, 'Breakfast in bed'],
  [3, 'A massage, 20 minutes', ['touch']], [3, 'A kiss anywhere I choose', ['touch']], [3, 'A shower for two', ['touch']], [3, 'A voice note to blush at', ['photo']],
  [4, 'One night, my rules', ['fantasy']], [4, 'A striptease', ['body']], [4, 'One fantasy, acted out', ['fantasy']], [4, 'Ten minutes of anything I ask', ['touch']], [4, 'You, blindfolded', ['fantasy']], [4, 'A wake-up call I will not forget', ['touch']],
].map(([level, text, topics = []]) => ({ level, text, topics }));

// [level, id, label, topics]
export const WISHES = [
  [0, 'coffee', 'Coffee date'], [0, 'cook', 'Cook together'], [0, 'movie', 'Movie night'], [0, 'drive', 'Long drive, no plan'],
  [1, 'latecall', 'Late-night call'], [1, 'meet', 'Meet this week'], [1, 'dress', 'Dress up for each other'], [1, 'dance', 'Slow dance in the kitchen'],
  [2, 'hand', 'Hold hands', ['touch']], [2, 'kiss', 'A kiss', ['touch']], [2, 'trip', 'A weekend away'], [2, 'more', 'Be more than this'],
  [3, 'cuddle', 'Fall asleep together', ['touch']], [3, 'massage', 'Trade massages', ['touch']], [3, 'night', 'Spend the night', ['touch']],
  [4, 'fantasy', 'Tell each other a fantasy', ['fantasy']],
  [3, 'shower', 'Shower together', ['touch']], [3, 'undress', 'Undress each other', ['touch']], [4, 'sext', 'Sexting tonight', ['fantasy']], [4, 'sex', 'Sex, the next time we meet'],
  [4, 'oral', 'Oral, giving or getting'], [4, 'tie', 'Tie up or be tied up', ['fantasy']], [4, 'toys', 'Try a toy together', ['fantasy']], [4, 'roleplay', 'Role play', ['fantasy']], [4, 'outdoors', 'Somewhere we could get caught', ['fantasy']],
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
  // New ones go at the end: phones refer to these by position.
  [3, 'Where do I want to be kissed?', ['Neck', 'Lips', 'Lower back', 'Further down']],
  [3, 'What do I wear to bed?', ['Something old', 'Something small', 'Your shirt', 'Nothing']],
  [4, 'My favourite time for it?', ['Morning', 'Afternoon, curtains closed', 'Late night', 'Whenever you ask']],
  [4, 'What do I like most?', ['Being in charge', 'Being told what to do', 'Taking turns', 'Losing control']],
  [4, 'What is my number?', ['None of your business', 'Fewer than you think', 'More than you think', 'I stopped counting']],
  [4, 'Which fantasy is mine?', ['Strangers in a bar', 'Tied up', 'Almost caught', 'All night in a hotel']],
  [4, 'What finishes me?', ['Your voice', 'Your hands', 'Your mouth', 'The way you look at me']],
].map(([level, q, options]) => ({ level, q, options }));

export const FORFEITS = [
  [0, 'Send a voice note singing one line of a love song', ['photo']], [0, 'Change your nickname for me and explain it'], [0, 'You owe me a coffee'],
  [0, 'Talk only in emojis for the next three messages'], [1, 'Send the third photo in your gallery', ['photo']], [1, 'Give me three compliments, no repeats'],
  [1, 'Confess one thing you did just to get my attention'], [1, 'You plan the next date'], [2, 'Record a goodnight message', ['photo']],
  [2, 'Write me two lines you would never say in person'], [2, 'Tell me the exact moment you started liking me'], [3, 'Describe our next kiss', ['touch']],
  [3, 'Tell me what you are thinking, unedited'], [4, 'Answer any one question I ask, no dodging'], [4, 'Tell me a fantasy in three sentences', ['fantasy']],
  // New ones go at the end: phones refer to these by position.
  [3, 'Describe what you would do to my neck', ['touch']], [3, 'Ten minutes of massage, owed on demand', ['touch']], [4, 'Take one thing off. Say what it was.', ['body']],
  [4, 'Record ten seconds of you saying what you want', ['photo']], [4, 'Tell me your favourite position and defend it'], [4, 'You obey me for five minutes, starting now', ['fantasy']],
  [4, 'Confess the last time you thought about me in bed', ['fantasy']], [4, 'Describe tonight, if I was there. Leave nothing out.', ['fantasy']],
].map(([level, text, topics = []]) => ({ level, text, topics }));

export const THEMES = {
  latex: { name: 'Black latex', bar: '#0a0a0b', hero: 'cuffs' }, club: { name: 'Dark club', bar: '#1c0a10', hero: 'devil' }, neon: { name: 'Neon nights', bar: '#0b0716', hero: 'neon' },
  satin: { name: 'Purple satin', bar: '#16092a', hero: 'heart' }, candy: { name: 'Candy shop', bar: '#ffd3e4', hero: 'cherry', light: true }, diary: { name: 'Diary', bar: '#f6efdd', hero: 'pinkrose', light: true },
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
  [3, 'Your voice does things to me. Send me some of it.'], [4, 'I am in bed. You are not. Fix that.'], [4, 'Tell me what you would do to me first. I have time.'], [4, 'I had a dream about you. It was not a clean one.'],
].map(([level, text]) => ({ level, text, topics: [] }));

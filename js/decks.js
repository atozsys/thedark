// All the words live here. Edit freely.

import { lvl } from './ui.js';
export { CARDS, NEVER, BLANKS } from './cards.js';

// The numbers are saved in chats and settings, so they stay as they were when there were five levels.
// ui.js turns the old ones into these: 0 became 1, and 3 became 4.
export const LEVELS = {
  1: { name: 'Cheesy & flirty', blurb: 'Terrible pickup lines, teasing, plausible deniability.' },
  2: { name: 'Romantic & deep', blurb: 'Soft voice, long looks, honest answers.' },
  4: { name: '18+', blurb: 'No boundaries. Dirty, weird, everything. Skip still works.' },
};
// {n} in any text becomes the other person's name.
export const fill = (text, name) => text.split('{n}').join(name);

export const TOPICS = {
  exes: 'Exes',
  body: 'Bodies & looks',
  touch: 'Touch & kissing',
  fantasy: 'Fantasies',
  photo: 'Selfies & voice notes',
};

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
  [1, 'Kiss {n}', 'Annoy {n}', ['touch']], [1, 'Text {n} all day', 'Call {n} all night'], [1, 'Cook for {n}', 'Order in and lie about it'], [1, 'Flirt in public', 'Flirt in secret'], [1, 'Be chased', 'Do the chasing'], [1, 'Funny date', 'Fancy date'],
  [2, 'Grow old with {n}', 'Stay young with {n}'], [2, 'Know the truth', 'Keep the peace'], [2, 'Be understood', 'Be adored'], [2, 'Hold hands', 'Hold eye contact', ['touch']], [2, 'Love deeply once', 'Love lightly often'], [2, 'Say it first', 'Hear it first'], [2, 'One perfect day', 'A thousand ordinary ones'],
  [4, 'Tease {n}', 'Be teased by {n}'], [4, 'Go down on {n}', '{n} goes down on you', ['touch']], [4, 'Spank', 'Be spanked', ['touch']], [4, 'Fingers', 'Tongue', ['touch']], [4, 'Loud', 'Trying to be quiet'], [4, 'Car', 'Shower'], [4, 'From behind', 'Face to face'],
  [4, 'Hair pulled', 'Neck held', ['touch']], [4, 'Edge for an hour', 'Finish three times', ['touch']], [4, 'Ice', 'Hot wax', ['fantasy']], [4, 'Watch {n} touch themselves', 'Be watched by {n}', ['fantasy']], [4, 'Strangers in a hotel bar', 'Caught by the boss', ['fantasy']], [4, 'Toy in public', 'Toy in bed', ['fantasy']],
  [4, 'Whipped cream', 'Massage oil', ['touch']], [4, 'Socks on', 'Lights fully on'], [4, 'Dirty texts all day', 'One surprise at the door'], [4, 'Bite', 'Scratch', ['touch']], [4, 'Kitchen counter', 'Washing machine'], [4, 'Obey {n}', 'Command {n}', ['fantasy']], [4, 'Never kiss again', 'Never get oral again', ['touch']], [4, 'Sweaty and messy', 'Fresh from the shower', ['body']],
].map(([level, a, b, topics = []]) => ({ level: lvl(level), a, b, topics }));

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
  'What made you smile today that you have not told anyone?', 'If {n} turned up at your door right now, what are you two doing?',
  'What is one thing you want more of from me?', 'What did you nearly text me today?', 'Which song is today?',
  'What is the last thing you daydreamed about?', 'What would our Sunday morning look like?', 'What is your love language when you are tired?',
  'Describe today as a film title. Then ours.', 'What is a compliment you never forgot?', 'What small thing does {n} do that gets you?',
  'Where are we going first, and who forgets the tickets?', 'What are you quietly proud of this week?', 'What would you cook to impress me?',
  'What is something you pretend not to care about?', 'What is your favourite memory with {n} so far?', 'What would you steal from my wardrobe?',
  'What is a secret talent I have not seen yet?', 'What scares you a little about liking someone?', 'What were you like at sixteen?',
  'What should I know before our next date?', 'What is the most romantic thing that costs nothing?', 'Who said the last thing that made you blush?',
  'What would you do with one free day and me?', 'What do your friends know about {n}?', 'What are you overthinking today?',
  'What is one rule for us?', 'What is your perfect goodnight message?', 'What do you want to be asked more often?', 'What are we celebrating next?',
];

// Used instead at 18+. [level, question, topics]
export const DAILY_HOT = [
  [3, 'What did you think about in bed last night? Was {n} there?'], [3, 'Where do you want to be kissed first today?', ['touch']], [3, 'What is the sexiest thing I have ever said to you?'],
  [3, 'What outfit of mine should come with a warning?', ['body']], [3, 'What puts you in the mood faster than anything else?'], [3, 'Which part of your body gets too little attention?', ['body']],
  [3, 'What would you do if we had one hour, a locked door and {n}?', ['fantasy']], [3, 'What is the hottest thing that is not sex?'], [3, 'When did you last want me at a very bad time?'],
  [3, 'Describe the perfect kiss, from start to finish.', ['touch']], [3, 'What would you like me to be better at?'], [3, 'What song belongs in the bedroom?'],
  [3, 'Which film scene would you act out with me?', ['fantasy']], [3, 'What is one thing you want us to try this month?', ['fantasy']], [3, 'What do you want to hear in your ear?'],
  [4, 'What would you do to {n} if they were lying next to you right now?', ['touch']], [4, 'What did you last touch yourself to?', ['fantasy']], [4, 'Which part of {n} do you want in your mouth?', ['touch', 'body']], [4, 'What is one filthy thing {n} should say to you today?'], [4, 'Where in your home would you want {n} tonight?', ['fantasy']],
  [4, 'How do you want {n} to finish you off?', ['touch']], [4, 'What is today\'s mood: gentle, rough or unspeakable?'], [4, 'What would you confess if {n} could not judge you?', ['fantasy']], [4, 'What is the weirdest thing that turned you on this week?'], [4, 'If {n} gave you one order tonight, what should it be?', ['fantasy']],
  [4, 'What would you like {n} to wear, and for how long?', ['body']], [4, 'What is the best sex you can remember, in three sentences?', ['exes']], [4, 'What do you want done slower?', ['touch']], [4, 'What do you want done harder?', ['touch']], [4, 'Which toy, prop or food joins you and {n} this weekend?', ['fantasy']],
].map(([level, q, topics = []]) => ({ level: lvl(level), q, topics }));

// Ideas for a sealed question of your own. [level, question, topics]
export const ASKS = [
  [0, 'What is the most childish thing you still do?'], [0, 'Who was your worst crush, and what were you thinking?', ['exes']], [0, 'What is the last thing you searched for?'],
  [1, 'What were you doing the last time you smiled at my message?'], [1, 'What would you do if I turned up right now?'], [1, 'Who do your friends think I am?'],
  [2, 'When did you know I was different?'], [2, 'What are you scared to tell me?'], [2, 'What do you miss about me when I am quiet?'],
  [3, 'What is the dirtiest thought you have had about me?', ['fantasy']], [3, 'What did you want to do the last time we met, and did not?', ['touch']], [3, 'What is your weak spot?', ['body']],
  [4, 'What would you let me do to you, no questions asked?', ['fantasy']], [4, 'What do you think about when you are alone in bed?', ['fantasy']], [4, 'What is the wildest thing you have done, and with whom?', ['exes']], [4, 'What do you want me to do to you first?', ['touch']],
  [1, 'What would you do for a date with {n}?'], [1, 'What do you say about {n} when {n} is not there?'], [1, 'Who was the last person you flirted with, apart from {n}?'], [2, 'What do you need to hear from {n} today?'], [2, 'When did {n} last hurt you without knowing?'], [2, 'What do you see when you picture a future with {n}?'],
  [4, 'What would you do to {n} with one hand tied behind your back?', ['fantasy']], [4, 'How do you touch yourself? Teach {n}.', ['touch']], [4, 'What is your dirtiest secret that {n} does not know?', ['fantasy']], [4, 'What noise do you want to get out of {n}?'], [4, 'Would you let {n} film you, if only the two of you ever saw it?', ['photo', 'fantasy']],
  [4, 'What is the most shameful thing that ever got you off?', ['fantasy']], [4, 'Which of your holes, spots or corners has been neglected?', ['body']], [4, 'What would you want {n} to do while you are on the phone with somebody?', ['touch']],
].map(([level, text, topics = []]) => ({ level: lvl(level), text, topics }));

// "Am I...?" The No button runs away from all of them. [level, question, topics]
export const AM_I = [
  [0, 'Am I cute?'], [0, 'Am I funny?'], [0, 'Am I your favourite?'], [0, 'Am I the smart one?'], [0, 'Am I better than your phone?'], [0, 'Am I always right?'],
  [1, 'Am I trouble?'], [1, 'Am I your type?'], [1, 'Am I on your mind right now?'], [1, 'Am I the reason you are smiling?'], [1, 'Am I better looking than your ex?', ['exes']], [1, 'Am I getting that date?'],
  [2, 'Am I the first person you text?'], [2, 'Am I worth the wait?'], [2, 'Am I in your future?'], [2, 'Am I the one?'], [2, 'Am I allowed to miss you?'],
  [3, 'Am I making you blush?'], [3, 'Am I hard to resist?'], [3, 'Am I a good kisser?', ['touch']], [3, 'Am I in your dreams? The other kind.', ['fantasy']], [3, 'Am I distracting you?'],
  [4, 'Am I allowed in your bed?'], [4, 'Am I the best you ever had?', ['exes']], [4, 'Am I making you want it?'], [4, 'Am I on top tonight?'], [4, 'Am I allowed to undress you?', ['touch']], [4, 'Am I going to hear you beg?', ['fantasy']],
  [1, 'Am I the best thing on your phone?'], [1, 'Am I a ten?'], [1, 'Am I allowed to keep you?'], [2, 'Am I easy to love?'], [2, 'Am I who you think of when it is late?'], [2, 'Am I safe with you?'], [2, 'Am I yours?'],
  [4, 'Am I the reason you are wet or hard right now?', ['body']], [4, 'Am I sitting on your face tonight?', ['touch']], [4, 'Am I allowed to tie you up?', ['fantasy']], [4, 'Am I the one you think about with your hand down there?', ['fantasy']], [4, 'Am I going to make you scream?'], [4, 'Am I allowed to bite?', ['touch']], [4, 'Am I getting dessert in bed?'], [4, 'Am I the dirtiest person you know?'], [4, 'Am I allowed to watch?', ['fantasy']],
].map(([level, text, topics = []]) => ({ level: lvl(level), text, topics }));

// Ideas for the I owe you list. [level, text, topics]
export const IOUS = [
  [0, 'A coffee'], [0, 'Dinner, your choice'], [0, 'One honest apology'], [0, 'Control of the music for a day'], [0, 'A favour, no questions'],
  [1, 'Three compliments'], [1, 'A late-night phone call'], [1, 'A selfie, right now', ['photo']], [1, 'The next date, fully planned'],
  [2, 'A handwritten letter'], [2, 'A slow dance'], [2, 'A long hug', ['touch']], [2, 'Breakfast in bed'],
  [3, 'A massage, 20 minutes', ['touch']], [3, 'A kiss anywhere I choose', ['touch']], [3, 'A shower for two', ['touch']], [3, 'A voice note to blush at', ['photo']],
  [4, 'One night, my rules', ['fantasy']], [4, 'A striptease', ['body']], [4, 'One fantasy, acted out', ['fantasy']], [4, 'Ten minutes of anything I ask', ['touch']], [4, 'You, blindfolded', ['fantasy']], [4, 'A wake-up call I will not forget', ['touch']],
  [1, 'A dance in public'], [1, 'One very bad poem'], [1, 'The last slice, forever'], [2, 'One honest conversation, phones away'], [2, 'A day planned around me'], [2, 'A playlist with reasons'],
  [4, 'Oral, on demand', ['touch']], [4, 'A lap dance, full song', ['body']], [4, 'One hour as my toy', ['fantasy']], [4, 'A dirty voice note at work', ['photo']], [4, 'A day without underwear', ['body']], [4, 'Five orders, no arguing', ['fantasy']], [4, 'A full-body oil massage, happy ending', ['touch']], [4, 'A spanking', ['touch']], [4, 'Being woken up with a mouth', ['touch']], [4, 'A quickie, wherever I say', ['fantasy']],
].map(([level, text, topics = []]) => ({ level: lvl(level), text, topics }));

// [level, id, label, topics]
export const WISHES = [
  [0, 'coffee', 'Coffee date'], [0, 'cook', 'Cook together'], [0, 'movie', 'Movie night'], [0, 'drive', 'Long drive, no plan'],
  [1, 'latecall', 'Late-night call'], [1, 'meet', 'Meet this week'], [1, 'dress', 'Dress up for each other'], [1, 'dance', 'Slow dance in the kitchen'],
  [2, 'hand', 'Hold hands', ['touch']], [2, 'kiss', 'A kiss', ['touch']], [2, 'trip', 'A weekend away'], [2, 'more', 'Be more than this'],
  [3, 'cuddle', 'Fall asleep together', ['touch']], [3, 'massage', 'Trade massages', ['touch']], [3, 'night', 'Spend the night', ['touch']],
  [4, 'fantasy', 'Tell each other a fantasy', ['fantasy']],
  [3, 'shower', 'Shower together', ['touch']], [3, 'undress', 'Undress each other', ['touch']], [4, 'sext', 'Sexting tonight', ['fantasy']], [4, 'sex', 'Sex, the next time we meet'],
  [4, 'oral', 'Oral, giving or getting'], [4, 'tie', 'Tie up or be tied up', ['fantasy']], [4, 'toys', 'Try a toy together', ['fantasy']], [4, 'roleplay', 'Role play', ['fantasy']], [4, 'outdoors', 'Somewhere we could get caught', ['fantasy']],
  [1, 'photo', 'Take silly photos together'], [2, 'talk', 'One night of only honest talk'], [2, 'family', 'Meet each other\'s people'], [2, 'label', 'Give this a name'], [4, 'spank', 'Spank or be spanked', ['touch']], [4, 'edge', 'Tease until begging', ['touch']], [4, 'watch', 'Watch each other touch themselves', ['fantasy']],
  [4, 'mirror', 'Do it in front of a mirror', ['fantasy']], [4, 'hotel', 'A hotel night with no sleep'], [4, 'food', 'Bring food to bed', ['touch']], [4, 'anal', 'Try something at the back', ['fantasy']], [4, 'porn', 'Watch something dirty together', ['fantasy']],
].map(([level, id, text, topics = []]) => ({ level: lvl(level), id, text, topics }));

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
  [1, 'What would I do with a free evening and you?', ['Feed you', 'Tease you', 'Beat you at a game', 'Fall asleep on you']], [1, 'My worst flirting habit?', ['Bad jokes', 'Replying too fast', 'Pretending not to care', 'Staring']], [1, 'What do I check first in a photo of you?', ['Eyes', 'Smile', 'Outfit', 'Who else is in it']],
  [2, 'What do I need after a bad day?', ['A hug', 'To be left alone', 'To talk it all out', 'Food and silence']], [2, 'What am I most afraid of in love?', ['Being left', 'Being bored', 'Not being enough', 'Losing myself']], [2, 'How do I say sorry?', ['With words', 'With food', 'With a joke', 'Badly, three days later']], [2, 'When do I miss you most?', ['Morning', 'In a crowd', 'Late at night', 'Five minutes after goodbye']],
  [4, 'Where do I want your mouth?', ['Neck', 'Chest', 'Inner thigh', 'Between my legs']], [4, 'How loud am I?', ['Silent', 'Heavy breathing', 'The neighbours know', 'The next town knows']], [4, 'How do I like it?', ['Slow and deep', 'Hard and fast', 'Teased first', 'All of it, in order']], [4, 'Favourite position?', ['On top', 'Underneath', 'From behind', 'Whatever is quickest']],
  [4, 'How many rounds do I want?', ['One good one', 'Two', 'Three', 'Until someone cries']], [4, 'Which toy would I pick?', ['Vibrator', 'Handcuffs', 'Blindfold', 'You are the toy']], [4, 'How often do I touch myself?', ['Daily', 'Weekly', 'Now and then', 'I am doing it now']], [4, 'What would I beg for?', ['Your tongue', 'Your fingers', 'To finish', 'I do not beg']], [4, 'My weirdest turn-on?', ['A smell', 'A voice', 'Being told off', 'You do not want to know']],
].map(([level, q, options]) => ({ level: lvl(level), q, options }));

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
  [1, 'Send {n} your worst selfie', ['photo']], [1, 'Say something nice about {n} in a terrible accent', ['photo']], [1, 'Let {n} pick your profile picture for a day', ['photo']], [2, 'Tell {n} something you have never told anyone'], [2, 'Name three moments with {n} you would live again'], [2, 'Write {n} a goodnight text worth keeping'],
  [4, 'Tell {n} what you would do with your tongue, in detail', ['touch']], [4, 'Moan for {n} in a voice note', ['photo']], [4, 'Take off your underwear and tell {n} when it is done', ['body']], [4, 'Beg {n} for something filthy', ['fantasy']], [4, 'Describe {n} naked, from memory or imagination', ['body']], [4, 'You owe {n} ten minutes of oral', ['touch']],
  [4, 'Tell {n} how you touch yourself, step by step', ['touch']], [4, 'Spank yourself once and describe the sound', ['touch']], [4, 'Let {n} ask three filthy questions. No skipping.'], [4, 'Write {n} a one-star review of the worst sex you ever had', ['exes']], [4, 'Tell {n} which rule you would let them break', ['fantasy']], [4, 'Say the dirtiest word you know to {n}, very slowly', ['photo']], [4, 'You are not allowed to finish until {n} says so, today only', ['fantasy']],
].map(([level, text, topics = []]) => ({ level: lvl(level), text, topics }));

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
  [1, 'I would say something clever, but you are distracting.'], [1, 'Are you busy, or are you mine for ten minutes?'], [2, 'Tell me something true. I will trade you one.'], [2, 'I saved you a place in my day. Come and sit.'], [2, 'What was heavy today? Put some of it here.'],
  [4, 'I am not wearing much. Ask me what is left.'], [4, 'I know exactly where my mouth would start.'], [4, 'Say please and I will tell you what my other hand is doing.'], [4, 'I want you against a wall. Any wall. Pick one.'], [4, 'How long can you be teased before you beg? I have all night.'],
].map(([level, text]) => ({ level: lvl(level), text, topics: [] }));

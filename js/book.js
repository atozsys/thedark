// The slambook's pages. One question is one page. Edit freely, but keep the ids: saved answers use them. {n} becomes the other person's name.
// Kinds: text (with optional quick answers), pick (one of), ab (this or that),
// rate (1 to 10), date (birthday), sign (drawn with a finger).
// level: the spice level that unlocks a chapter. topics: hidden when either person skips one of them.
const text = (id, q, tips = []) => ({ id, q, t: 'text', tips }), pick = (id, q, ...o) => ({ id, q, t: 'pick', o }), ab = (id, a, b) => ({ id, q: `${a} or ${b}?`, t: 'ab', o: [a, b] });
const rate = (id, q, lo, hi) => ({ id, q, t: 'rate', lo, hi });

export const CHAPTERS = [
  { id: 'me', name: 'All about me', art: 'key', line: 'The facts. Mostly true.', qs: [
    text('nick', 'What do people call you when they like you?'), text('nick2', 'And when they are angry with you?'), { id: 'bday', q: 'When do I owe you a cake?', t: 'date' },
    text('three', 'You, in three words', ['Trouble', 'Tired', 'Iconic']), pick('mood', 'Your mood right now', 'Soft', 'Chaotic', 'Bored', 'Dangerous', 'Sleepy', 'In love, maybe'),
    pick('owl', 'When are you most alive?', 'Sunrise', 'Lunch', 'After sunset', '3 a.m.'), text('talent', 'Your most useless talent'), text('never', 'Something you have never done but want to'),
  ] },
  { id: 'fav', name: 'Favourites', art: 'cherry', line: 'So nobody can ever say they forgot.', qs: [
    text('song', 'The song you play on repeat'), text('film', 'A film you can quote by heart'), text('food', 'The food that fixes everything', ['Biryani', 'Pizza', 'Maggi at midnight', 'Ice cream']),
    pick('drink', 'Buy you a...', 'Coffee', 'Chai', 'Cold beer', 'Wine', 'Something with an umbrella'), text('place', 'Your favourite place on earth'), text('smell', 'A smell you love'),
    text('app', 'The app you waste your life on', ['Instagram', 'YouTube', 'This one']), text('person', 'Your favourite person, apart from me'),
  ] },
  { id: 'first', name: 'First impressions', art: 'devil', line: 'Be honest. We can take it.', qs: [
    text('saw', 'Your very first thought about {n}'), text('now', 'And what you think now'), pick('face', 'What did you notice first about {n}?', 'Eyes', 'Smile', 'Voice', 'Attitude', 'The jokes', 'Cannot say it here'),
    rate('trouble', 'How much trouble is {n}?', 'Angel', 'Call the police'), text('film2', 'If {n} was a film, what is the title?'), text('better', 'The best thing about {n}'), text('annoy', 'The most annoying thing about {n}'),
    pick('animal', '{n} is basically a...', 'Cat', 'Golden retriever', 'Fox', 'Panda', 'Dragon', 'Very confident pigeon'),
  ] },
  { id: 'ab', name: 'This or that', art: 'dice', line: 'Quick. No thinking.', qs: [
    ab('a1', 'Call', 'Text'), ab('a2', 'Mountains', 'Beach'), ab('a3', 'Stay in', 'Go out'), ab('a4', 'Early', 'Fashionably late'), ab('a5', 'Save it', 'Spend it'),
    ab('a6', 'Say it', 'Hint at it'), ab('a7', 'Long drive', 'Long nap'), ab('a8', 'Big party', 'Two people'), ab('a9', 'Plan', 'No plan'), ab('a10', 'First move', 'Wait for it'),
  ] },
  { id: 'love', name: 'Matters of the heart', art: 'heart', line: 'Deep breath.', qs: [
    text('crush', 'Your first crush. Name and what went wrong.'), pick('lang', 'How do you show love?', 'Words', 'Time', 'Gifts', 'Doing things', 'Touch', 'Memes'), pick('fall', 'How do you fall?', 'Slowly', 'Instantly', 'By accident', 'I refuse, then I do'),
    text('date', 'Your perfect date, from start to finish'), text('green', 'What makes you trust someone?'), text('red', 'What makes you run?', ['Bad manners', 'One-word replies', 'No sense of humour']),
    rate('jealous', 'How jealous do you get?', 'Not at all', 'I have a list'), text('songus', 'A song for the two of us'),
  ] },
  { id: 'secret', name: 'Secrets', art: 'envelope', line: 'What is written here stays here.', qs: [
    text('admit', 'One thing you would never admit to anyone else'), text('draft', 'The text you typed to {n} and never sent'), text('lie', 'The last lie you told'), text('cry', 'What made you cry last?'),
    text('stalk', 'How far back did you scroll on my profile?', ['Not far', 'Two years', 'I know your cousins']), text('fear', 'Something you are quietly afraid of'), text('pretend', 'Something you only pretend to like'),
  ] },
  { id: 'rateme', name: 'Rate me', art: 'candle', line: 'Out of ten. Choose wisely.', qs: [
    rate('r1', '{n}\'s flirting', 'Tragic', 'Illegal'), rate('r2', '{n}\'s jokes', 'Please stop', 'Comedy special'), rate('r3', '{n}\'s replies', 'Carrier pigeon', 'Instant'), rate('r4', '{n}\'s style', 'Pyjamas', 'Runway'),
    rate('r5', 'How safe is a secret with {n}?', 'Front page', 'Vault'), rate('r6', 'How well does {n} know you?', 'Who?', 'Scarily'), rate('r7', 'Us, as a team', 'Lawsuit', 'Unstoppable'),
  ] },
  { id: 'us', name: 'You and me', art: 'rings', line: 'The part about us.', qs: [
    text('mem', 'Your favourite moment with me so far'), text('lift', 'We are stuck in a lift for two hours. What happens?'), pick('roles', 'In a heist, {n} is the...', 'Brains', 'Driver', 'Distraction', 'One who gets caught'), text('rule', 'One rule for the two of us'),
    text('trip', 'Where are we going first?', ['Goa', 'The mountains', 'Paris', 'Your sofa']), text('five', 'Us, five years from now'), text('more', 'Something you want more of from me', ['Time', 'Voice notes', 'Attention', 'Patience']),
  ] },
  { id: 'night', name: 'After midnight', art: 'cuffs', line: 'Lock the door first.', level: 3, qs: [
    text('weak', 'What makes you weak in the knees?'), pick('pace', 'Your pace', 'Slow burn', 'All tease', 'No patience', 'Surprise me'), text('outfit', 'What should I wear to ruin your evening?'), ab('n1', 'Lights on', 'Lights off'), ab('n2', 'Take the lead', 'Be led'),
    text('spot', 'Where do you like to be kissed?'), rate('n3', 'How good are you at behaving?', 'Hopeless', 'Saint'), text('late', 'What would you text me at 2 a.m.?'),
  ] },
  { id: 'count', name: 'Bedroom confessions', art: 'chilli', line: 'Nobody else will ever read this.', level: 3, topics: ['exes'], qs: [
    pick('num', 'Your body count', '0', '1', '2 to 4', '5 to 9', '10 or more', 'I stopped counting'), text('firsttime', 'Your first time, in one honest sentence'), text('best', 'The best you ever had. What made it that good?'), text('worst', 'The most awkward thing that ever happened in bed'),
    text('where', 'The strangest place you have ever done it', ['A car', 'The kitchen', 'Outdoors', 'Never outside a bed']), pick('often', 'How often would be perfect?', 'Every day', 'A few times a week', 'Weekends', 'When the mood hits', 'Quality over quantity'),
    pick('solo', 'How often on your own?', 'Daily', 'Weekly', 'Now and then', 'Never', 'Next question'), pick('caught', 'Ever been caught?', 'Yes, by family', 'Yes, by a flatmate', 'Nearly', 'Never'), rate('skill', 'Rate yourself in bed', 'Still learning', 'Legendary'), text('regret', 'Something you did once and would not repeat'),
  ] },
  { id: 'fant', name: 'Fantasies', art: 'neon', line: 'Say it here first.', level: 3, topics: ['fantasy'], qs: [
    text('top', 'The fantasy you come back to most'), text('withme', 'One thing you want to try with {n}'), ab('f1', 'Tie me up', 'Tie you up'), ab('f2', 'Teased for an hour', 'No waiting at all'), ab('f3', 'Dirty talk', 'Only sounds'),
    pick('role', 'Pick a role play', 'Strangers in a bar', 'Boss and assistant', 'Doctor visit', 'Rock star and fan', 'Masks on', 'Not for me'), pick('spice', 'Add one thing', 'Blindfold', 'Handcuffs', 'Ice', 'Massage oil', 'A toy', 'A mirror'),
    pick('place', 'Where?', 'Hotel room', 'Back seat', 'Beach at night', 'Kitchen counter', 'Shower', 'Our own bed'), rate('kink', 'How kinky are you?', 'Vanilla', 'Call for help'), text('limit', 'A hard no for you, so {n} knows'), text('tonight', 'If {n} was here tonight...'),
  ] },
  { id: 'filth', name: 'Dirty and weird', art: 'devil', line: 'No boundaries. You were warned.', level: 4, topics: ['touch', 'body'], qs: [
    text('first', 'What would you do to {n} in the first sixty seconds?'), pick('mouth', 'Where does {n}\'s mouth go first?', 'Neck', 'Chest', 'Inner thigh', 'Straight to the point'), rate('loud', 'How loud do you get?', 'Library', 'Police called'), ab('d1', 'Give oral', 'Get oral'), ab('d2', 'Rough', 'Gentle'), ab('d3', 'Spank', 'Be spanked'),
    text('weird', 'The weirdest thing that has ever turned you on'), text('word', 'The dirty word that works on you every time'), pick('done', 'Afterwards you...', 'Cuddle', 'Raid the fridge', 'Fall asleep instantly', 'Want round two'), rate('filthy', 'How filthy is your mind?', 'Freshly washed', 'Condemned'), text('order', 'One order {n} has to follow next time'),
  ] },
  { id: 'last', name: 'The last page', art: 'rose', line: 'Sign it. That makes it official.', qs: [
    text('wish', 'A wish for {n}'), text('advice', 'One piece of advice for {n}'), text('forget', 'What should {n} never forget?'), pick('stamp', 'Stamp this friendship', 'Forever', 'Dangerous', 'Under review', 'Top secret', 'Best decision ever'),
    { id: 'sign', q: 'Sign here', t: 'sign' },
  ] },
];
export const REACTS = ['😂', '🔥', '❤️', '😳', '😈'];
const SIGNS = [[20, 'Capricorn'], [19, 'Aquarius'], [21, 'Pisces'], [20, 'Aries'], [21, 'Taurus'], [21, 'Gemini'], [23, 'Cancer'], [23, 'Leo'], [23, 'Virgo'], [23, 'Libra'], [22, 'Scorpio'], [22, 'Sagittarius']];
export const zodiac = (m, d) => SIGNS[(m - 1 + (d >= SIGNS[m - 1][0] ? 1 : 0)) % 12][1];

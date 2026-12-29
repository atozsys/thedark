// Truth, dare and flirt cards, Never have I ever, and Fill in the blank.
// One per line. Edit freely. {n} becomes the other person's name.
// After a | come the topics it touches: exes, body, touch, fantasy, photo.
const C = 1, R = 2, X = 4; // Cheesy & flirty, Romantic & deep, 18+ (the numbers are saved in chats, so keep them)
const T = 'truth', D = 'dare', F = 'flirt';
const lines = (s) => s.trim().split('\n').map((l) => { const [text, topics = ''] = l.split('|').map((x) => x.trim()); return { text, topics: topics.split(' ').filter(Boolean) }; });

export const CARDS = [
[C, T, `
What is the cheesiest thing you have ever done for a crush?
Which movie couple are you and {n}, and which one is the problem?
What is your most embarrassing autocorrect moment?
What song should play when {n} walks into the room?
What did you notice about {n} first? Do not say personality. | body
Have you ever re-read your chats with {n}? Which part?
What does {n} do that you pretend not to like?
When did you last think about {n} at a bad time?
What is {n} saved as in your phone, and what should it be?
Have you ever stalked {n}'s profile? How far back did you go?
What is the weirdest thing you find attractive?
Which outfit of {n}'s do you secretly love? | body
What is a lie you told to look cooler in front of {n}?
How long do you wait before replying to {n}, honestly?
What would you do if {n} turned up at your door in ten minutes?
What is your worst first-date story? | exes
Which emoji is {n}, and why?
Have you ever practised a message to {n} before sending it?
What would {n} have to cook to win you over?
What is the most childish thing that makes you jealous?
Who made the first move here, you or {n}? Be honest.
What is one habit of {n}'s you would steal?
What is your go-to move when you like someone? Has it worked on {n}?
If {n} were a drink, which one, and how many would you have?
What would your friends warn {n} about?
What is the longest you have stared at a photo of {n}? | body
`],
[C, D, `
Use your worst pickup line on {n}. It will be rated.
Describe {n} using only five emojis.
Write {n} a two-line poem. It must rhyme and it must be awful.
Send a voice note saying {n}'s name like a movie trailer. | photo
Send {n} a selfie of the exact face you are making right now. | photo
Compliment {n} without using any adjectives.
Say something that makes {n} put the phone down and blush.
Text {n} like you just met at a party and you are trying too hard.
Give {n} a new nickname and use it for the rest of the day.
Send {n} the last photo you took. No cheating. | photo
Write {n}'s dating profile in three lines.
Sing one line of a love song to {n} in a voice note. | photo
Pretend you are a waiter and {n} is the menu. Read out the specials.
Flirt with {n} using only food words.
Tell {n} a joke. If they do not laugh, you owe them a coffee.
Send {n} your best wink. Photo or voice, somehow. | photo
Rate {n}'s last selfie like a very serious art critic. | body
Give {n} three compliments. The third has to be a little dangerous.
Convince {n} to go on a date with you in one sentence.
Send {n} the sticker that sums you two up.
Do your best impression of {n} in a voice note. | photo
Write the breaking-news headline for the day you and {n} met.
`],
[C, F, `
Is your name Loading Screen? Because {n} would happily wait for you.
{n} was going to play it cool, but then you replied. What now?
Finish this for {n}: "If you were a snack, you would be..."
{n} has a theory that you are trouble. Prove it.
You have been on {n}'s mind all day. Pay rent.
Finish this for {n}: "You would look really good..." | body
Tell {n} one thing they could say that you could not resist.
{n} bets you cannot go one whole message without flirting. Try.
On a scale of one to come here, how much do you miss {n}?
{n} is not staring. {n} is admiring the view. Your reply? | body
If flirting with {n} were a crime, how long would your sentence be?
{n} is free tonight. So are you. Interesting. Say something.
Give {n} one good reason not to steal you.
{n} lost a bet and has to take you out. Where are you going?
Your smile owes {n} an apology for the distraction. Say sorry properly. | body
{n} will give you a kiss for every honest answer. Ask for a question. | touch
Tell {n} what you would whisper across a very boring meeting.
{n} says you are out of their league. Correct them or agree.
Make {n} smile in exactly four words.
You and {n} share one umbrella. How close is close? | touch
`],
[R, T, `
When did you first realise {n} was more than just someone to talk to?
What small thing does {n} do that makes you feel wanted?
What did you learn about love from your last relationship? | exes
What do you want {n} to know but find hard to say?
What did you think of {n} the very first time, and what changed?
What is a moment with {n} you replay in your head?
When do you feel closest to {n}?
What are you most afraid of when you start to love someone?
What part of yourself do you hide from people, and does {n} see it?
What does {n} understand about you that others miss?
What did you need as a younger person that {n} gives you now?
What is one thing you would want {n} to never stop doing?
When did you last want to call {n} and did not? Why?
What makes you feel safe with somebody?
What would make you forgive {n} almost anything?
What are you still healing from? | exes
What does a good life look like, and where is {n} in it?
What do you wish {n} asked you more often?
What is the kindest thing {n} has done without noticing?
What would you miss first if {n} went quiet for a month?
Have you ever loved somebody who never knew? | exes
What is one promise you would actually keep for {n}?
What scares you about how much you like {n}?
How do you want to be held on a bad day? | touch
What do you think {n} deserves more of?
`],
[R, D, `
Describe a perfect evening with {n}, but stop just before the kiss. | touch
Record a goodnight message {n} can fall asleep to. | photo
Plan your first trip with {n} in exactly three sentences.
Write the first line of the love story of you and {n}.
Tell {n} three things you love about them that have nothing to do with looks.
Write {n} the message you would send if tomorrow were your last day together.
Send {n} a song and explain which line is about them.
Describe {n} to a stranger who will never meet them.
Send {n} a photo of something that reminds you of them. | photo
Say "I miss you" to {n} without using those words.
Describe how you would dance with {n} in an empty kitchen at midnight. | touch
Write {n} a short letter to be opened in five years.
Tell {n} about a hard day you never told anyone about.
Thank {n} for something you never thanked them for.
Describe the first morning waking up next to {n}. | touch
Whisper {n}'s name in a voice note the way you say it in your head. | photo
Ask {n} the question you have been avoiding.
Finish this for {n}, honestly: "I did not expect you to..."
Describe holding {n}'s hand for the first time, or the next time. | touch
Make {n} one promise. A small one. Then keep it.
`],
[R, F, `
If {n} were next to you right now, what would change?
Tell {n} where your hand goes when you are walking together. | touch
Pick a song. That is your slow dance with {n}.
Finish this for {n}: "I like you best when..."
{n} looks at you for ten seconds and says nothing. What do you do?
You fall asleep on {n}'s shoulder. What do you want them to do? | touch
{n} has kept a seat for you on the last train to anywhere. Where to?
Tell {n} what home smells like, sounds like and looks like with them in it.
It is raining, there is one coat, and {n} is laughing. Continue the scene.
{n} would cross a city for you. What would you be doing when they arrive?
Tell {n} which of their words you have kept.
{n} kisses your forehead and says "stay". Your answer? | touch
If you had one more hour with {n} today, how would you spend it?
Say the thing to {n} that you only think when it is late.
{n} is learning you by heart. Which page should they read twice?
You and {n}, a balcony, one blanket. What do you talk about? | touch
`],
[X, T, `
Where do you love to be kissed that nobody ever guesses? | touch
What is your biggest turn-on that has nothing to do with looks?
Have you ever had a sex dream about {n}? Tell it. | fantasy
What is the thought about {n} you would never say out loud? | fantasy
What have you always wanted to try in bed but never asked for? | fantasy
What was your last dirty dream about, and was {n} in it? | fantasy
What is your favourite position, and how would {n} fit into it?
What sound gives you away every time?
Where is the riskiest place you have ever had sex? | exes
What turns you on that you would be embarrassed to type? | fantasy
Have you ever touched yourself thinking about {n}? What was {n} doing? | fantasy
What should {n} never do to you in bed?
What is the best orgasm you have ever had, and how did it happen? | exes
Would you rather {n} went down on you or used only their hands? | touch
How do you like it: slow and deep, or hard and fast?
What do you want {n} to say to you right before you finish?
What is the filthiest text you have ever sent? | exes
Do you like to be told what to do, or do you want {n} on their knees? | fantasy
What part of {n}'s body do you look at when they are not watching? | body
How long could {n} tease you before you begged? | touch
What have you searched for at 2 a.m. that {n} should know about? | fantasy
Do you prefer giving or getting oral? Would {n} agree with your answer?
Have you ever been caught? What happened next? | exes
What do you think {n} sounds like in bed? | fantasy
What would {n} have to do to make you finish in under five minutes? | touch
Have you ever faked it? How often? | exes
What is the weirdest thing that has ever turned you on?
Spit, bite, scratch or slap: which one, and how hard? | touch
Do you like watching yourself in a mirror? Would you let {n} watch too? | fantasy
Which toy would you hand {n} first? | fantasy
What is the strangest place on your body that is secretly sensitive? | body
Have you ever sniffed someone's shirt? Would you do it with {n}'s? | body
What is a kink you laughed at once and now think about? | fantasy
Which household object have you looked at and wondered? | fantasy
Would you let {n} watch you touch yourself, start to finish? | fantasy
What have you done in a bathroom that was not what bathrooms are for? | exes
How dirty do you want {n} to talk: poetry, plain, or absolutely disgusting?
Does being a little sore the next day turn you on or put you off? | touch
What is the quickest way to make you wet or hard with clothes still on? | touch
Would you rather have {n}'s fingers in your hair or around your throat, lightly? | touch
Have you ever thought about {n} during a serious conversation? How bad was it? | fantasy
Where would you want {n} to finish? | touch
What is the longest you have gone without it, and how did it end? | exes
Which of {n}'s photos have you looked at for the wrong reasons? | body
Would you do it with the window open and the neighbours home?
What do you think about in the last ten seconds? | fantasy
What is the most desperate thing you have done because you were turned on? | exes
Have you ever kept someone's underwear? Would you keep {n}'s? | exes
What rule would you break for one night with {n}? | fantasy
Which body noise in bed is funny, and which one is fatal?
What is your honest opinion of feet? | body
If {n} could read your mind for one minute, which minute would ruin you? | fantasy
`],
[X, D, `
Describe a rooftop-pool night with {n} while you slowly undress them. | fantasy touch
Describe the kiss you would give {n}, and where it travels next. | touch
Whisper something to {n} in a voice note you would never say in daylight. | photo
Describe a night with {n} from the moment the door closes. | fantasy touch
Give {n} three instructions for the next time you are alone. | touch
Confess to {n} the dirtiest thought you had this week. | fantasy
Write {n} the message you would only send at 2 a.m.
Send {n} the breath you would let out if they kissed your neck. | photo touch
Tell {n} what you would take off first, and what they should do about it. | body
Write the first five lines of a dirty story starring you and {n}. | fantasy
Tell {n}, step by step, how to make you finish. | touch
Give {n} one order for tonight. They obey or they pay. | fantasy
Describe {n}'s mouth on your body. Start at the top and go slowly. | touch body
Name three places in your home where {n} could bend you over, or the other way round. | fantasy
Describe going down on {n} using only the words of a food critic. | touch
Moan {n}'s name in a voice note. Three seconds is enough. | photo
Tell {n} exactly what your hands would do if they sat on your lap right now. | touch
Take off one piece of clothing and tell {n} which one. | body
Describe the back seat of a parked car with {n}, windows fogged. | fantasy touch
Write a very polite business email inviting {n} to ruin you.
Describe a hotel room, one bed, {n}, and no reason to be quiet. | fantasy
Tell {n} where to put their hands, then where to put their mouth. | touch
Narrate undressing {n} like a football commentator. | touch
Describe tying {n}'s wrists and what you do with the next ten minutes. | fantasy
Text {n} one filthy sentence with no swear words in it.
Text {n} one filthy sentence with nothing but swear words around it.
Set a timer for one minute. Tell {n} everything you want until it rings. | fantasy
Describe a shower with {n}. The water goes cold and nobody notices. | touch
Tell {n} what underwear you have on. If the answer is none, say so. | body
Pick a kitchen ingredient. Tell {n} where it goes and how it comes off. | touch
Describe waking {n} up with your mouth, after they told you last night to do it. | touch
Role play: you and {n} are strangers in a bar. Open with your worst intentions. | fantasy
Beg {n} for something. Make it convincing. | fantasy
Describe the slowest striptease you would ever give {n}. | body
Describe {n} on top of you in three sentences. No full names, no mercy. | touch
Give {n}'s hands, mouth and hips a job each. | touch
Give {n} a dare you would be too shy to do yourself. | fantasy
Rank these for {n}: neck, inner thigh, lower back, ears. Explain the winner. | touch
Say the word that turns you on most, in a voice note, twice. | photo
Invent a safe word for you and {n}, then a reason you might need it. | fantasy
Describe the noise you make when you are close. Spell it.
Tell {n} what you would do under the table at a very formal dinner. | fantasy touch
Do not touch yourself for the next hour. Report every weak moment to {n}. | fantasy
Give your own bedroom skills a review out of five stars, with complaints.
Describe oiling {n} up, from the shoulders down. Do not skip anything. | touch
Tell {n} the weirdest place you would lick them for a dare. | touch
`],
[X, F, `
You are alone with {n} and the lights go out. Your move. | touch
{n} leans in and stops an inch from your lips. What do you do? | touch
{n} says good behaviour is overrated. Prove it.
You have {n} for one hour, no interruptions, no clothes. What is the plan? | fantasy
Who gives in first, you or {n}? Prove it.
{n} is behind you, hands on your waist, breathing on your neck. What next? | touch
Slow and gentle, or {n} pushing you up against the wall? | touch
Tell {n} how you want to be woken up tomorrow. Leave the coffee out of it. | touch
You are not allowed to touch {n} for ten minutes. How long do you last? | touch
Say one filthy thing to {n} in the most polite way you can.
{n} says "bedroom, now". What are you wearing in two minutes? | body
{n} is on their knees and looking up at you. Say something. | fantasy
{n} wants to hear you say please. Slowly.
{n} has one hand in your hair and is not in a hurry. Where is the other one? | touch
{n} is thinking about your thighs. Give them something to work with. | body
{n} will do anything you say for five minutes. Start talking. | fantasy
You bite your lip, {n} notices. Now it is a problem. Solve it. | touch
{n} is wearing your shirt and nothing else. Keep it on or take it off? | body
{n} wants to leave a mark. Where, and who gets to see it? | touch
{n} has a blindfold and a bad idea. In or out? | fantasy
How loud can {n} make you before the neighbours complain?
{n} bets you cannot stay quiet. Tell them how you would lose. | touch
{n} drops an ice cube down your back. What is their punishment? | touch
{n} asks "faster or slower?" and stops completely until you answer. | touch
You are straddling {n} and the phone rings. Do you answer it? | touch
{n} says your mouth writes cheques. Can your body pay them? | body
{n} wants dessert. You are the only thing on the table. | fantasy
{n} is typing with one hand. Guess why.
Tell {n} which of their fingers you like best, and what for. | touch
{n} wants to know what you taste like. Describe it like a wine. | body
One of you gets tied up tonight. Persuade {n} it should be the other one. | fantasy
Tell {n} "come here" in a way that makes them drop everything.
{n} promises to stop when you ask. What makes you not ask? | touch
{n} finds your search history. What do you say, and what do you try first? | fantasy
You wake up at 3 a.m. and {n} is already awake, hand moving. Go. | touch
{n} calls you a good one. Or a bad one. Which works better?
Round two: how many minutes does {n} get to recover?
`],
// For when you are in the same room.
[C, D, `
Walk towards {n} like it is a catwalk. Commit to it.
Hold {n}'s gaze for thirty seconds. Whoever laughs owes a snack.
Play with {n}'s hair until your next turn. | touch
Kiss {n} somewhere that is not their mouth. | touch
`],
[R, D, `
Hug {n} until you both breathe at the same speed. | touch
Sit behind {n}, arms around them, for the next two cards. | touch
Kiss {n} the way you wish the first kiss had gone. | touch
Hold {n}'s face and say one true thing. | touch
`],
[X, T, `
If {n} could film thirty seconds of you tonight, which thirty would you choose? | fantasy
Which room have you and {n} not ruined yet, and what is the plan? | fantasy
What did you want to do to {n} the last time you met, and kept quiet about? | touch
What is the best thing {n} could whisper to you in a full lift?
How would you want {n} to hold you down? | touch
Being praised or being degraded: which words should {n} use on you? | fantasy
Describe the threesome in your head. Does {n} join in or watch? | fantasy
`],
[X, D, `
Close your eyes. {n} touches you in three places and you name each one. | touch
Give {n} a lap dance for one whole song. {n} picks the song. | touch body
Take {n}'s hand and put it exactly where you want it. | touch
Kiss {n}'s neck for a full minute. Hands behind your back. | touch
Run an ice cube down {n} and follow it with your tongue. | touch
Let {n} pin your wrists above your head until you say please. | touch
Take off everything except one thing. {n} chooses what stays. | body
Stand at a mirror with {n} behind you. {n} says what they see. | body
Use only your teeth to take off something {n} is wearing. | touch
Let {n} tease you for five minutes. You are not allowed to finish. | touch
Go down on {n} for sixty seconds, then stop, however much they complain. | touch
Bend over and let {n} spank you five times. Count them out loud. | touch
Touch yourself while {n} watches. {n} says when to stop. | fantasy
Let {n} choose a toy and use it on you for one song. | fantasy
Kneel in front of {n} and wait for one order. | fantasy
Kiss down {n}'s stomach and stop one centimetre too early. | touch
Sit on {n}'s lap and move, but no kissing allowed. | touch
`],
].flatMap(([level, type, s]) => lines(s).map((c) => ({ level, type, ...c })));

const deck = (list) => list.flatMap(([level, s]) => lines(s).map((c) => ({ level, ...c })));

// Both answer "I have" or "I have not" in secret.
// New ones go at the END of the last list: phones refer to these by position.
export const NEVER = deck([
[C, `
re-read a whole chat just to smile at it
stalked {n}'s profile back more than a year
typed a message to {n}, panicked and deleted it
pretended to be busy so I looked less keen
practised a kiss on my own hand
liked a very old photo by accident
used a pickup line that worked
had a crush on a friend's brother or sister | exes
sent a flirty text to the wrong person
smelled someone's perfume and followed it
lied about my age or height to impress somebody
said "I just woke up" when I had not slept
got dressed up only because {n} might see me
been jealous of somebody in {n}'s photos
cancelled on friends to talk to {n}
fallen asleep on a call with someone I liked
flirted my way out of trouble
faked liking a song, film or sport for a crush
kissed somebody on the first date | exes touch
shown {n}'s photo to a friend
`],
[R, `
fallen in love first
cried over somebody who did not deserve it | exes
said "I love you" and regretted it | exes
said "I love you" too late | exes
imagined growing old with {n}
kept a gift from an ex | exes
written a letter I never sent
missed {n} five minutes after goodbye
loved two people at once | exes
stayed because I was afraid to be alone | exes
been hurt so badly I promised never again | exes
prayed or wished for somebody by name
lied to protect someone's heart
wanted {n} to ask me to stay
thought "this is the one" and been wrong | exes
told {n} something nobody else knows
driven or travelled hours just for one hug | touch
forgiven someone who never said sorry | exes
saved a voice note of {n}'s to hear it again
been scared of how happy I felt
`],
[X, `
had a sex dream about {n} | fantasy
touched myself thinking about {n} | fantasy
had sex in a car | exes
had sex outdoors | exes
had sex in a shower and nearly died | exes
been walked in on | exes
faked an orgasm | exes
sent a dirty photo | photo
sexted at work
sexted while sitting next to my family
used handcuffs, rope or a scarf in bed | fantasy
been blindfolded | fantasy
used a toy with somebody else | fantasy
owned a toy I would hide from guests | fantasy
had a one-night stand | exes
forgotten the name of someone I slept with | exes
moaned the wrong name | exes
had a threesome | exes
wanted a threesome | fantasy
done it more than three times in one day | exes
gone a whole day without underwear | body
done it in someone else's bed | exes
done it with other people asleep in the room | exes
been spanked and liked it | touch
asked somebody to choke me, lightly | touch
bitten someone hard enough to leave a mark | touch
hidden a love bite with clothes or make-up | touch
finished in under two minutes
finished first and pretended I had not
laughed out loud in the middle of it
farted in the middle of it
stopped to answer the phone
watched porn with somebody else | fantasy
watched something so weird I closed the tab in shame | fantasy
recorded myself, for my eyes only | photo
used food in bed and regretted the sheets
licked something off somebody's body | touch
got turned on by a voice alone
got turned on by {n}'s voice note
got turned on in public and had to sit down
looked at {n}'s lips and lost the whole sentence | body
thought about {n} in the shower | fantasy
undressed {n} in my head while they were talking | fantasy
slept with a friend | exes
slept with an ex after it ended | exes
slept with somebody I did not even like | exes
kissed two people in one night | exes
gone down on someone in a place with a "no entry" sign | exes
role played with a costume | fantasy
begged for it | fantasy
made somebody else beg for it | fantasy
been tied up and left waiting | fantasy
used a mirror on purpose | fantasy
cried after sex, the good way
broken a bed or other furniture
got a cramp at the worst possible moment
been too loud and heard about it the next day
sniffed somebody's worn clothes | body
sucked on somebody's toes | body
read a dirty story and had to put it down for a while | fantasy
done it with socks on
kept going after the condom made a noise | exes
wanted {n} so badly I could not sleep | fantasy
`],
]);

// Both write their own ending in secret. ____ is the gap.
// New ones go at the END of the last list: phones refer to these by position.
export const BLANKS = deck([
[C, `
If {n} were a pizza topping, it would be ____.
{n}'s best feature is ____, and they know it. | body
The first thing I would steal from {n} is ____.
{n} would be arrested for ____.
{n} and I would be banned from ____ for ____.
My flirting style is best described as ____.
I would swipe right on {n} because of ____.
{n} looks dangerously good in ____. | body
The worst pickup line for {n} would be: "Are you ____? Because ____."
The song that plays in my head around {n} is ____.
{n} thinks I am ____, but really I am ____.
Our celebrity couple name would be ____.
I knew {n} was trouble when ____.
The quickest way to make {n} laugh is ____.
I would share my last ____ with {n}. Maybe.
If {n} dares me, I will never say no to ____.
`],
[R, `
I felt closest to {n} when ____.
Love, to me, is ____.
I never told {n} that ____.
The day I met {n}, I thought ____.
With {n} I am not afraid to ____.
If I could give {n} one thing, it would be ____.
I miss {n} most when ____.
My heart broke when ____, and it healed because ____. | exes
In five years, {n} and I will be ____.
{n} makes ordinary things like ____ feel special.
What I need from {n} but never ask for is ____.
The most beautiful thing about {n} is ____.
I would say sorry to {n} for ____.
Our perfect Sunday is ____.
If {n} left tomorrow, I would regret not ____.
Home is ____.
`],
[X, `
The first thing I would take off {n} is ____. | body
I want {n}'s mouth on my ____. | touch
I want {n} to ____ me until I ____. | touch
Tonight I would let {n} ____. | fantasy
The dirtiest thought I have had about {n} is ____. | fantasy
{n} could make me finish just by ____. | touch
If {n} tied me up, I would beg for ____. | fantasy
In bed, {n} is probably ____.
My favourite sound in bed is ____.
I would do it with {n} on ____, against ____ and under ____. | fantasy
The place I most want to be bitten is ____. | touch
Nothing turns me on faster than ____.
I get embarrassingly turned on by ____. | fantasy
I would lick ____ off {n}'s ____. | touch body
{n}, put your ____ on my ____ and do not stop. | touch
The safe word is ____, and {n} will need it because of ____. | fantasy
I would rather have {n}'s ____ than their ____. | body
The last time I touched myself I was thinking about ____. | fantasy
The weirdest thing I would try with {n} is ____. | fantasy
Harder, slower or ____. | touch
{n} should be punished for ____. The punishment is ____. | fantasy
If {n} walked in on me right now, they would catch me ____.
I taste like ____. {n} probably tastes like ____. | body
One night with {n} would be 10% talking, 90% ____.
The strangest place I have ever been turned on is ____.
{n}'s hands belong on my ____. | touch
I would wear nothing but ____ for {n}. | body
My porn category would be called "____". | fantasy
The most disgusting but hot thing I can think of is ____. | fantasy
I would last ____ minutes with {n}, and then ____.
Our sex tape would be called "____".
The neighbours would describe {n} and me as ____.
Good sex needs ____, ____ and no ____.
My tongue is best at ____. | touch
I would crawl across the floor for ____. | fantasy
{n} may finish only after ____. | fantasy
The thing I would whisper in {n}'s ear while inside or underneath is ____. | touch
I said it was a massage, but then ____. | touch
The toy I would use on {n} is ____. | fantasy
Do not kink-shame me, but ____. | fantasy
Before breakfast, {n} gets ____. | touch
I would pay good money to watch {n} ____. | fantasy
`],
]);

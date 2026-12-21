/* Procopton — content: Stoic lines, check-in prompts, Reset questions, needs and guided-hold scripts.
   Stoic lines are from public-domain translations:
   Marcus Aurelius, Meditations (George Long, 1862); Epictetus, Enchiridion (George Long, 1877);
   Seneca, Moral Letters (Richard M. Gummere, 1917–25); Seneca, On Anger (Aubrey Stewart, 1900).
   Reset is based on the five-step trigger process taught by Ryan Mosby White, written here in our own words. */

window.P = window.P || {};

P.content = {
  quotes: {
    morning: [
      { t: "Begin the morning by saying to thyself, I shall meet with the busy-body, the ungrateful, arrogant, deceitful, envious, unsocial.", a: "Marcus Aurelius", s: "Meditations 2.1" },
      { t: "In the morning when thou risest unwillingly, let this thought be present—I am rising to the work of a human being.", a: "Marcus Aurelius", s: "Meditations 5.1" },
      { t: "No longer talk at all about the kind of man that a good man ought to be, but be such.", a: "Marcus Aurelius", s: "Meditations 10.16" },
      { t: "Of things some are in our power, and others are not.", a: "Epictetus", s: "Enchiridion 1" },
      { t: "Such as are thy habitual thoughts, such also will be the character of thy mind; for the soul is dyed by the thoughts.", a: "Marcus Aurelius", s: "Meditations 5.16" },
      { t: "But you, though you are not yet a Socrates, ought to live as one who wishes to be a Socrates.", a: "Epictetus", s: "Enchiridion 51" },
      { t: "Lay hold of today’s task, and you will not need to depend so much upon tomorrow’s.", a: "Seneca", s: "Moral Letters 1" },
      { t: "Every moment think steadily as a Roman and a man to do what thou hast in hand with perfect and simple dignity, and feeling of affection, and freedom, and justice.", a: "Marcus Aurelius", s: "Meditations 2.5" },
      { t: "Immediately prescribe some character and some form to yourself, which you shall observe both when you are alone and when you meet with men.", a: "Epictetus", s: "Enchiridion 33" },
      { t: "Since it is possible that thou mayest depart from life this very moment, regulate every act and thought accordingly.", a: "Marcus Aurelius", s: "Meditations 2.11" },
      { t: "Begin then from little things.", a: "Epictetus", s: "Enchiridion 12" },
      { t: "Occupy thyself with few things, says the philosopher, if thou wouldst be tranquil.", a: "Marcus Aurelius", s: "Meditations 4.24" },
      { t: "Seek not that the things which happen should happen as you wish; but wish the things which happen to be as they are, and you will have a tranquil flow of life.", a: "Epictetus", s: "Enchiridion 8" },
      { t: "Look within. Within is the fountain of good, and it will ever bubble up, if thou wilt ever dig.", a: "Marcus Aurelius", s: "Meditations 7.59" },
      { t: "Everything has two handles, the one by which it may be borne, the other by which it may not.", a: "Epictetus", s: "Enchiridion 43" },
      { t: "There are more things, Lucilius, likely to frighten us than there are to crush us; we suffer more often in imagination than in reality.", a: "Seneca", s: "Moral Letters 13" }
    ],
    evening: [
      { t: "What bad habit of yours have you cured today? what vice have you checked? in what respect are you better?", a: "Seneca", s: "On Anger 3.36" },
      { t: "I feel, my dear Lucilius, that I am being not only reformed, but transformed.", a: "Seneca", s: "Moral Letters 6" },
      { t: "Anger will cease, and become more gentle, if it knows that every day it will have to appear before the judgment seat.", a: "Seneca", s: "On Anger 3.36" },
      { t: "Above all, my dear Lucilius, make this your business: learn how to feel joy.", a: "Seneca", s: "Moral Letters 23" },
      { t: "The condition and characteristic of a philosopher is this: he expects all advantage and all harm from himself.", a: "Epictetus", s: "Enchiridion 48" },
      { t: "The perfection of moral character consists in this, in passing every day as the last, and in being neither violently excited nor torpid nor playing the hypocrite.", a: "Marcus Aurelius", s: "Meditations 7.69" },
      { t: "Constantly then give to thyself this retreat, and renew thyself.", a: "Marcus Aurelius", s: "Meditations 4.3" },
      { t: "The universe is transformation: life is opinion.", a: "Marcus Aurelius", s: "Meditations 4.3" },
      { t: "Therefore, Lucilius, do as you write me that you are doing: hold every hour in your grasp.", a: "Seneca", s: "Moral Letters 1" },
      { t: "On no occasion call yourself a philosopher, and do not speak much among the uninstructed about theorems: but do that which follows from them.", a: "Epictetus", s: "Enchiridion 46" }
    ],
    reset: [
      { t: "The greatest remedy for anger is delay.", a: "Seneca", s: "On Anger 2.29" },
      { t: "If thou art pained by any external thing, it is not this thing that disturbs thee, but thy own judgement about it. And it is in thy power to wipe out this judgement now.", a: "Marcus Aurelius", s: "Meditations 8.47" },
      { t: "Men are disturbed not by the things which happen, but by the opinions about the things.", a: "Epictetus", s: "Enchiridion 5" },
      { t: "Take away thy opinion, and then there is taken away the complaint, “I have been harmed.” Take away the complaint, “I have been harmed,” and the harm is taken away.", a: "Marcus Aurelius", s: "Meditations 4.7" },
      { t: "Remember that it is not he who reviles you or strikes you, who insults you, but it is your opinion about these things as being insulting.", a: "Epictetus", s: "Enchiridion 20" },
      { t: "We should always allow some time to elapse, for time discloses the truth.", a: "Seneca", s: "On Anger 2.22" },
      { t: "Be like the promontory against which the waves continually break, but it stands firm and tames the fury of the water around it.", a: "Marcus Aurelius", s: "Meditations 4.49" }
    ]
  },

  areas: [
    { id: "body", name: "Body", hint: "Training, food, sleep, energy" },
    { id: "mind", name: "Mind & emotions", hint: "Calm, clear, steady" },
    { id: "relationships", name: "Relationships", hint: "Partner, family, mates" },
    { id: "money", name: "Money", hint: "Spending, saving, in control" },
    { id: "work", name: "Work & building", hint: "The job and what you’re building" },
    { id: "purpose", name: "Purpose", hint: "Living by your why" }
  ],

  pulse: [
    { id: "sleep", name: "Sleep" },
    { id: "energy", name: "Energy" },
    { id: "mood", name: "Mood" }
  ],

  virtues: [
    { id: "courage", name: "Courage", line: "Do the hard thing. Say the true thing." },
    { id: "self-control", name: "Self-control", line: "Pause before you react. Keep your word to yourself." },
    { id: "justice", name: "Justice", line: "Treat people fairly, especially when you’re frustrated." },
    { id: "wisdom", name: "Wisdom", line: "Know what’s yours to control, and let the rest go." }
  ],

  states: [
    { id: "fight", name: "Fight", line: "Armour up. Snap, argue, dismiss, raise my voice." },
    { id: "flight", name: "Flight", line: "Get away. Avoid, isolate, bury myself in my phone, the gym or work." },
    { id: "freeze", name: "Freeze", line: "Go blank. Don’t know what I feel, what to say or what to do." },
    { id: "fawn", name: "Fawn", line: "Disappear into pleasing. Become whoever keeps them okay." }
  ],

  sensations: ["Tight chest", "Sick gut", "Rush of heat", "Racing heart", "Tunnel vision", "Clenched jaw", "Shaky", "Numb or blank", "Lump in throat", "Heavy", "Restless"],

  cues: ["Tone of voice", "Something said", "Criticism", "Silence or no reply", "Something on a screen", "Being ignored", "Plans changed", "A place", "A small sound or action", "Comparison"],

  feelings: ["Betrayed", "Abandoned", "Rejected", "Ashamed", "Guilty", "Not enough", "Angry", "Jealous", "Afraid", "Sad", "Powerless", "Embarrassed"],

  behaviours: ["Attacked or snapped", "Took stabs or got sarcastic", "Went quiet", "Shut down", "Left or avoided", "People-pleased", "Over-explained or defended", "Distracted myself", "Checked up on them"],

  nextMoves: ["Talk it through calmly", "Repair how I reacted", "Ask for what I need", "Set a boundary", "Let it go, it was old stuff", "Nothing yet, sit with it"],

  needs: [
    { id: "protection", name: "Protection", line: "Someone to stand between me and this.",
      say: ["I’m standing between you and this now.", "It was never yours to carry on your own.", "Nobody gets to hurt you while I’m here."] },
    { id: "attunement", name: "Attunement", line: "Someone to see what I’m feeling, and feel it with me.",
      say: ["I see what you’re feeling.", "It makes complete sense that you felt that way.", "I’m right here feeling it with you."] },
    { id: "permission", name: "Permission", line: "To be allowed to say no, to leave, or to feel this.",
      say: ["You’re allowed to feel this.", "You’re allowed to say no.", "You’re allowed to walk away from what hurts you."] },
    { id: "belonging", name: "Not abandoned", line: "To know I won’t be left.",
      say: ["I’m not going anywhere.", "Even when it’s messy, even when you’re upset, I stay.", "You’re not alone in this any more."] },
    { id: "validation", name: "Validation", line: "To know this happened, and that it mattered.",
      say: ["That really happened, and it mattered.", "It wasn’t nothing, and it wasn’t your fault.", "You don’t have to prove it to anyone. I know."] },
    { id: "repair", name: "Repair", line: "Someone to come back after it broke.",
      say: ["I’m coming back for you.", "Something broke that day, and I’m here to put it right.", "We can come back together after a rupture. That’s what I’m doing now."] },
    { id: "agency", name: "Agency", line: "To know I have a choice.",
      say: ["You’re not stuck any more.", "You have a choice now, and so do I.", "We decide what happens next, together."] }
  ],

  holdOpen: [
    "Find somewhere you can sit for a few minutes.",
    "Put one hand on your chest and one on your belly. Feel them rise and fall.",
    "Let your breath slow down a little more than it wants to.",
    "Now picture the boy you were the first time you felt this. Notice how old he is, where he is, what he’s wearing.",
    "See yourself, the man you are today, walk in and sit down beside him. Steady. Unhurried.",
    "Look at him, and tell him:"
  ],
  holdClose: [
    "Stay here for a few breaths. Notice what shifts in your chest, your gut, your shoulders.",
    "Tell him: I’ve got you now. You don’t have to handle this on your own any more.",
    "Bring him with you. Feel your feet on the ground. When you’re ready, open your eyes."
  ],

  grounding: [
    { t: "Press your feet into the floor.", d: "Feel the ground holding you up. It isn’t going anywhere." },
    { t: "One hand on your chest, one on your belly.", d: "Feel the warmth of your hands. Let your shoulders drop." },
    { t: "Picture the biggest tree you’ve ever seen.", d: "Put your hands on the bark. Its roots run hundreds of metres down and wide. Breathe with it." },
    { t: "Look around you.", d: "Name three things you can see. You’re here, now, not back there." }
  ],

  breathing: {
    sigh: { name: "Physiological sigh", short: "Sigh", phases: [["in", "Breathe in", 2.5], ["in2", "Top it up", 1], ["out", "Long breath out", 6]], target: 8 },
    slow: { name: "Slow breathing", short: "Slow", phases: [["in", "Breathe in", 4], ["out", "Breathe out", 6]], target: 9 },
    box: { name: "Box breathing", short: "Box", phases: [["in", "Breathe in", 4], ["hold", "Hold", 4], ["out", "Breathe out", 4], ["hold2", "Hold", 4]], target: 6 }
  },


  /* V2: habits, routine and quick log */
  habitIdeas: [
    { name: "Train", identity: "I am a man who trains no matter what", days: [1, 3, 5], when: "evening",
      levels: { min: "10 minutes of movement", normal: "Do the planned session", full: "Session plus mobility work" } },
    { name: "Morning walk", identity: "I am a man who owns his mornings", days: [0, 1, 2, 3, 4, 5, 6], when: "morning",
      levels: { min: "Two minutes outside in daylight", normal: "10-minute walk", full: "20-minute walk, phone away" } },
    { name: "Hit protein", identity: "I am a man who fuels his body properly", days: [0, 1, 2, 3, 4, 5, 6], when: "any",
      levels: { min: "Protein at every meal", normal: "Hit my protein target", full: "Protein and calories both on target" } },
    { name: "Read", identity: "I am a man who keeps learning", days: [0, 1, 2, 3, 4, 5, 6], when: "evening",
      levels: { min: "One page", normal: "10 pages", full: "20 pages and note one takeaway" } },
    { name: "Build my business", identity: "I am a man who builds something of his own", days: [0, 2, 4, 6], when: "any",
      levels: { min: "Five minutes on it", normal: "30 minutes of focused work", full: "A 90-minute deep work block" } },
    { name: "Lights out on time", identity: "I am a man who protects his sleep", days: [0, 1, 2, 3, 4, 5, 6], when: "evening",
      levels: { min: "In bed by 9:30", normal: "Lights out by 9", full: "Phone out of the room, lights out by 9" } },
    { name: "Breathwork", identity: "I am a man who stays steady", days: [0, 1, 2, 3, 4, 5, 6], when: "morning",
      levels: { min: "Three physiological sighs", normal: "Five minutes of slow breathing", full: "10 minutes, then sit in silence" } },
    { name: "Reach out to someone", identity: "I am a man who shows up for people", days: [0, 1, 2, 3, 4, 5, 6], when: "any",
      levels: { min: "Send one message", normal: "Have a real conversation", full: "See someone in person" } }
  ],
  levels: [{ id: "min", name: "Min" }, { id: "normal", name: "Normal" }, { id: "full", name: "Full" }],
  whens: [{ id: "morning", name: "Morning" }, { id: "any", name: "Any time" }, { id: "evening", name: "Evening" }],
  weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],

  routine: {
    workDays: [1, 2, 3, 4, 5],
    work: [["05:00", "Wake, walk, coffee"], ["05:30", "Morning check-in"], ["06:30", "Leave for work"], ["07:30", "Work"], ["17:00", "Home"], ["17:30", "Train or move"], ["19:00", "Dinner"], ["20:00", "Evening review"], ["21:00", "Lights out"]],
    off: [["06:00", "Wake, walk, coffee"], ["06:30", "Morning check-in"], ["08:00", "Train or move"], ["10:00", "Build something of my own"], ["13:00", "Free time"], ["18:00", "Dinner"], ["20:00", "Evening review"], ["21:00", "Lights out"]]
  },

  logTags: ["Win", "Trained", "Ate well", "Struggled", "Grateful", "Note"],

  why: [
    { id: "purpose", title: "My why", prompt: "Why does becoming this man matter to you? Who is it for?", list: false },
    { id: "identity", title: "The man I’m becoming", prompt: "One line each. Start with “I am a man who…”", list: true },
    { id: "goals", title: "This year", prompt: "Your 12-month goals, one per line.", list: true },
    { id: "affirmations", title: "Affirmations", prompt: "The lines you say out loud to start every morning check-in. One per line.", list: true },
    { id: "anti", title: "If nothing changes", prompt: "Where you end up if you keep doing what you’ve been doing. Be honest.", list: false }
  ]
};

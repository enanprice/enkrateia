/* enkrateia — question bank
 *
 * Every question is deliberately simple on the surface. The depth lives in
 * `lens`: the idea or research the question draws on. Lenses are never shown
 * while answering (that would bias the answer); they appear afterwards, next
 * to what the person actually said.
 *
 * Types:
 *   scale  — 1 to 5, with `ends: [low, high]`
 *   choice — pick one of `options`
 *   text   — one short line
 */

window.ENK_QUESTIONS = (function () {
  const opening = [
    {
      id: "o-will",
      type: "scale",
      label: "Will",
      prompt: "When I decide to do something, I do it.",
      ends: ["Rarely", "Almost always"],
      lens: {
        source: "Aristotle · the intention–behaviour gap",
        note: "Aristotle’s akratic person knows what’s good and does something else. Psychology has since measured that gap: intentions predict what people actually do far less well than they expect.",
      },
    },
    {
      id: "o-failure",
      type: "choice",
      label: "Setbacks",
      prompt: "When something goes wrong, your first thought is closer to:",
      options: ["I’m not good at this", "I haven’t done enough yet"],
      lens: {
        source: "Attribution theory (Weiner)",
        note: "Blaming a fixed trait (‘not good at this’) tends to end effort; blaming something changeable (‘not enough yet’) tends to keep it going. Neither is always true. What matters is which one you reach for first.",
      },
    },
    {
      id: "o-control",
      type: "scale",
      label: "Control",
      prompt: "Most of what happens in my day is up to me.",
      ends: ["Barely", "Mostly"],
      lens: {
        source: "Epictetus · locus of control",
        note: "The Stoics began with one split: what is up to us and what is not. Psychologists later found that people who believe outcomes depend on their own actions tend to act more and give up less.",
      },
    },
    {
      id: "o-motive",
      type: "choice",
      label: "Motive",
      prompt: "You’d rather:",
      options: ["Be good at something", "Be seen as good at something"],
      lens: {
        source: "Achievement goal theory",
        note: "Mastery goals (getting better) and performance goals (looking good) feel similar from the inside but behave differently under pressure. Mastery goals tend to survive failure; performance goals tend to avoid it.",
      },
    },
    {
      id: "o-direction",
      type: "text",
      label: "Direction",
      prompt: "One thing you want to be better at a year from now.",
      placeholder: "A few words is enough",
      lens: {
        source: "Goal-setting theory (Locke & Latham)",
        note: "Specific goals get pursued; vague ones get admired. If what you wrote could fit anyone, it’s probably still a wish rather than a goal.",
      },
    },
    {
      id: "o-avoid",
      type: "choice",
      label: "Avoidance",
      prompt: "When you’re avoiding something, you usually:",
      options: ["Scroll", "Sleep or zone out", "Keep busy with something else", "Face it, eventually"],
      lens: {
        source: "Procrastination as mood repair (Sirois & Pychyl)",
        note: "Procrastination is rarely about time. It’s usually about escaping a feeling the task brings up. What you avoid with tells you how you soothe yourself.",
      },
    },
    {
      id: "o-honest",
      type: "scale",
      label: "Connection",
      prompt: "There is someone I can be completely honest with.",
      ends: ["Nobody", "Several people"],
      lens: {
        source: "Self-determination theory · relatedness",
        note: "Feeling genuinely connected is one of three basic needs (with autonomy and competence) that predict whether people thrive. Discipline built in isolation tends to be brittle.",
      },
    },
    {
      id: "o-sting",
      type: "choice",
      label: "Others",
      prompt: "Which stings more?",
      options: ["Being ignored", "Being criticised"],
      lens: {
        source: "The need to belong (Baumeister & Leary)",
        note: "Both are social pain. Which one hurts more hints whether you’re more guarded about being included or about being judged, and that shapes which risks you avoid.",
      },
    },
    {
      id: "o-autonomy",
      type: "scale",
      label: "Autonomy",
      prompt: "Most of what I do in a week, I do because I want to.",
      ends: ["Hardly any", "Almost all"],
      lens: {
        source: "Self-determination theory · autonomy",
        note: "The same action feels and lasts differently depending on whether you chose it or feel pushed into it. Pressure from outside, or from guilt, tends to fade fast.",
      },
    },
    {
      id: "o-rest",
      type: "choice",
      label: "Rest",
      prompt: "Rest feels:",
      options: ["Earned", "Wasted", "Necessary"],
      lens: {
        source: "Contingent self-worth (Crocker)",
        note: "If rest has to be earned, your sense of worth may be tied to output. That drives effort in the short term and burnout in the long term.",
      },
    },
    {
      id: "o-habit",
      type: "text",
      label: "Habit",
      prompt: "A habit you’d drop tomorrow if it cost nothing.",
      placeholder: "Name it",
      lens: {
        source: "Aristotle · habit research (Wood)",
        note: "Aristotle thought character is just settled habit. Modern research agrees that most habits run on cues, not decisions. Willpower alone rarely moves them; changing the cue does.",
      },
    },
    {
      id: "o-discipline",
      type: "choice",
      label: "Values",
      prompt: "Pick one.",
      options: ["Discipline", "Freedom"],
      lens: {
        source: "Epictetus",
        note: "“No one is free who is not master of himself.” To the Stoics these weren’t opposites. Which one you picked shows whether self-control feels like a cage to you or a capability.",
      },
    },
    {
      id: "o-competence",
      type: "scale",
      label: "Growth",
      prompt: "I’m getting better at something that matters to me.",
      ends: ["Not really", "Clearly"],
      lens: {
        source: "Self-determination theory · competence",
        note: "Feeling yourself improve is a need, not a bonus. When it’s missing, people often fill the gap with things that simulate progress: streaks, scores, scrolling.",
      },
    },
    {
      id: "o-gap",
      type: "text",
      label: "Honesty",
      prompt: "Something you say you value but don’t act on.",
      placeholder: "First thing that comes to mind",
      lens: {
        source: "Acceptance & Commitment Therapy · akrasia",
        note: "The distance between stated values and daily action is where most quiet unhappiness lives. It’s also the most useful thing to know about yourself.",
      },
    },
    {
      id: "o-promises",
      type: "choice",
      label: "Self-trust",
      prompt: "You keep promises:",
      options: ["Better to others", "About the same", "Better to myself"],
      lens: {
        source: "Enkrateia",
        note: "The word means, literally, power within. Many people are reliable for others and unreliable for themselves. Self-trust is built the same way as any other trust: by keeping small promises.",
      },
    },
    {
      id: "o-respect",
      type: "text",
      label: "Self-respect",
      prompt: "I’d respect myself more if…",
      placeholder: "Finish the sentence",
      lens: {
        source: "Aristotle · virtue as practice",
        note: "Self-respect tends to follow kept commitments, not affirmations. What you wrote is usually a commitment you already know about.",
      },
    },
  ];

  // Daily: fixed questions bracket a rotating middle, so the check-in stays
  // comparable across days without going stale.
  const dailyStart = [
    {
      id: "d-energy",
      type: "scale",
      label: "Energy",
      prompt: "How much energy do you have right now?",
      ends: ["Drained", "Sharp"],
      lens: {
        source: "Sleep and self-regulation",
        note: "Short sleep reliably weakens self-control and mood regulation. Over a few weeks, this one number usually explains more of your bad days than motivation does.",
      },
    },
  ];

  const dailyPool = [
    {
      id: "d-direction",
      type: "choice",
      label: "Direction",
      prompt: "Today you’re mostly moving:",
      options: ["Towards something", "Away from something"],
      lens: {
        source: "Approach and avoidance motivation (Elliot)",
        note: "Chasing something and escaping something can produce the same behaviour, but avoidance goals are linked with more anxiety and less satisfaction even when they succeed.",
      },
    },
    {
      id: "d-self",
      type: "scale",
      label: "Identity",
      prompt: "I’m acting today like the person I want to become.",
      ends: ["Not at all", "Fully"],
      lens: {
        source: "Self-discrepancy theory (Higgins)",
        note: "The gap between who you are and who you think you should be generates specific feelings: disappointment when you miss your ideals, anxiety when you miss your duties.",
      },
    },
    {
      id: "d-putoff",
      type: "text",
      label: "Avoidance",
      prompt: "What are you putting off?",
      placeholder: "Just name it",
      lens: {
        source: "Procrastination as mood repair (Sirois & Pychyl)",
        note: "Naming the thing usually makes it smaller. The task is rarely as heavy as the feeling attached to it.",
      },
    },
    {
      id: "d-proud",
      type: "choice",
      label: "Choice",
      prompt: "Today, would you rather be:",
      options: ["Comfortable", "Proud"],
      lens: {
        source: "Aristotle · the pleasant and the fine",
        note: "Aristotle separated what feels good now from what is fine (kalon), meaning worth having done. Most days you get one at the expense of the other.",
      },
    },
    {
      id: "d-control",
      type: "scale",
      label: "Control",
      prompt: "How much of today is in your hands?",
      ends: ["Very little", "Nearly all"],
      lens: {
        source: "Epictetus · Enchiridion 1",
        note: "Some things are up to us and some are not. The Stoic move is to put your effort only into the first, and stop spending it on the second.",
      },
    },
    {
      id: "d-phone",
      type: "choice",
      label: "Habit",
      prompt: "Your phone today is mostly:",
      options: ["A tool", "A habit"],
      lens: {
        source: "Habit research (Wood & Neal)",
        note: "A tool gets picked up for a reason. A habit gets picked up by a cue: boredom, a pause, a notification. You can only change the second by changing the cue.",
      },
    },
    {
      id: "d-pretend",
      type: "text",
      label: "Honesty",
      prompt: "What are you pretending not to know?",
      placeholder: "First thing",
      lens: {
        source: "Sartre · bad faith",
        note: "Sartre called it bad faith: lying to yourself about what you already know, so you don’t have to act on it. It’s usually the first answer that comes to mind.",
      },
    },
    {
      id: "d-react",
      type: "choice",
      label: "Judgement",
      prompt: "Yesterday you mostly:",
      options: ["Reacted", "Chose"],
      lens: {
        source: "Epictetus · Enchiridion 5",
        note: "“It is not things that disturb us, but our judgements about things.” Between what happens and what you do there’s a judgement, and that judgement is where the training happens.",
      },
    },
    {
      id: "d-said",
      type: "scale",
      label: "Authenticity",
      prompt: "Yesterday, I said what I actually thought.",
      ends: ["Not at all", "Completely"],
      lens: {
        source: "False-self behaviour (Harter)",
        note: "Research on young people found that acting unlike your real self to fit in is linked to lower self-worth and to losing track of what you actually think.",
      },
    },
    {
      id: "d-small",
      type: "text",
      label: "Progress",
      prompt: "One small thing you can finish before noon.",
      placeholder: "Small is the point",
      lens: {
        source: "The progress principle (Amabile & Kramer)",
        note: "Small, visible progress is one of the strongest drivers of motivation on any given day. Finishing something small early changes how the rest of the day feels.",
      },
    },
  ];

  const dailyEnd = [
    {
      id: "d-focus",
      type: "text",
      label: "Focus",
      prompt: "The one thing that matters today.",
      placeholder: "One thing",
      lens: {
        source: "Goal-setting theory (Locke & Latham)",
        note: "One clear priority beats a list of five. You can only protect what you’ve named.",
      },
    },
    {
      id: "d-obstacle",
      type: "choice",
      label: "Obstacle",
      prompt: "What’s most likely to pull you off it?",
      options: ["My phone", "Tiredness", "Other people", "My own mood", "Nothing much"],
      lens: {
        source: "Mental contrasting (Oettingen)",
        note: "Picturing the obstacle, not just the goal, makes follow-through more likely. Positive fantasies on their own tend to drain motivation.",
      },
    },
    {
      id: "d-plan",
      type: "text",
      label: "Plan",
      prompt: "When that happens, I will…",
      placeholder: "One action",
      lens: {
        source: "Implementation intentions (Gollwitzer)",
        note: "An if-then plan (‘if X happens, I’ll do Y’) hands the decision to the situation in advance. It is one of the most reliable techniques in behaviour change.",
      },
    },
    {
      id: "d-word",
      type: "text",
      label: "Feeling",
      prompt: "One word for how you feel right now.",
      placeholder: "One word",
      lens: {
        source: "Affect labelling (Lieberman)",
        note: "Putting a feeling into words measurably reduces its intensity. Naming it is the first step in not being run by it.",
      },
    },
  ];

  // Shown only when a previous daily exists with a "focus" answer.
  function followThrough(when, focus) {
    return {
      id: "d-follow",
      type: "choice",
      label: "Follow-through",
      prompt: `${when} you said what mattered was “${focus}”. Did you do it?`,
      options: ["Yes", "Partly", "No"],
      lens: {
        source: "The intention–behaviour gap",
        note: "Checking yesterday’s plan against what happened is the simplest feedback loop there is. Over weeks, the pattern of yeses and nos is more honest than any self-description.",
      },
    };
  }

  return { opening, dailyStart, dailyPool, dailyEnd, followThrough, POOL_PICK: 3 };
})();

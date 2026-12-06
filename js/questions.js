/* enkrateia — question bank
 *
 * Every answer is typed. Questions are short and open so they can be
 * answered in a few words inside twenty seconds, with nothing to choose
 * from and so nothing to anchor on.
 *
 * `lens` is the idea behind each question. `note` is shown afterwards,
 * next to what the person wrote; `source` is for reference only and is
 * never displayed.
 */

window.ENK_QUESTIONS = (function () {
  const opening = [
    {
      id: "o-setback", label: "Setbacks",
      prompt: "When something goes wrong, the first thing you tell yourself is…",
      hint: "Finish the sentence",
      lens: { source: "Attribution theory · Weiner", note: "Blaming something fixed ends effort. Blaming something changeable keeps it going." },
    },
    {
      id: "o-control", label: "Control",
      prompt: "What in your life feels out of your hands?",
      lens: { source: "Epictetus · Enchiridion 1", note: "Some things are up to us and some aren’t. Peace starts with knowing which is which." },
    },
    {
      id: "o-noticed", label: "Motive",
      prompt: "What do you want people to notice about you?",
      lens: { source: "Achievement goal theory", note: "Wanting to look good and wanting to get good feel the same. Only one survives failure." },
    },
    {
      id: "o-direction", label: "Direction",
      prompt: "One thing you want to be better at a year from now.",
      lens: { source: "Goal-setting theory · Locke & Latham", note: "Specific goals get pursued. Vague ones get admired." },
    },
    {
      id: "o-avoid", label: "Avoidance",
      prompt: "What do you do when you’re avoiding something?",
      lens: { source: "Procrastination research · Sirois & Pychyl", note: "Procrastination is usually escape from a feeling, not from a task." },
    },
    {
      id: "o-honest", label: "Connection",
      prompt: "Who can you be completely honest with?",
      lens: { source: "Self-determination theory · relatedness", note: "Feeling connected is a basic need. Discipline built alone tends to break." },
    },
    {
      id: "o-opinion", label: "Others",
      prompt: "Whose opinion of you matters too much?",
      lens: { source: "The need to belong · Baumeister & Leary", note: "Caring what others think is wired in. The question is who has earned that weight." },
    },
    {
      id: "o-have", label: "Autonomy",
      prompt: "Something you only do because you feel you have to.",
      lens: { source: "Self-determination theory · autonomy", note: "What you do under pressure fades fast. What you choose tends to last." },
    },
    {
      id: "o-rest", label: "Rest",
      prompt: "When you rest, you feel…",
      hint: "Finish the sentence",
      lens: { source: "Contingent self-worth · Crocker", note: "If rest has to be earned, your worth may be tied to output." },
    },
    {
      id: "o-habit", label: "Habit",
      prompt: "A habit you’d drop tomorrow if it cost nothing.",
      lens: { source: "Aristotle · habit research", note: "Character is settled habit, and habits run on cues, not decisions." },
    },
    {
      id: "o-discipline", label: "Values",
      prompt: "Discipline means…",
      hint: "Finish the sentence",
      lens: { source: "Epictetus", note: "How you finish this shows whether self-control feels like a cage to you, or a capability." },
    },
    {
      id: "o-gap", label: "Honesty",
      prompt: "Something you say you value but don’t act on.",
      lens: { source: "Aristotle · akrasia", note: "Knowing the good and not doing it. The oldest problem in ethics, and the most useful thing to know about yourself." },
    },
    {
      id: "o-promise", label: "Self-trust",
      prompt: "A promise to yourself you keep breaking.",
      lens: { source: "Enkrateia", note: "Self-trust is built like any trust: by keeping small promises." },
    },
    {
      id: "o-respect", label: "Self-respect",
      prompt: "I’d respect myself more if…",
      hint: "Finish the sentence",
      lens: { source: "Aristotle · virtue as practice", note: "Self-respect follows kept commitments, not affirmations." },
    },
  ];

  // Daily: fixed questions bracket a rotating middle, so days stay
  // comparable without going stale.
  const dailyStart = [
    {
      id: "d-energy", label: "Energy",
      prompt: "Your energy right now, in one word.",
      hint: "One word",
      lens: { source: "Sleep and self-regulation", note: "Over weeks, energy explains more bad days than motivation does." },
    },
  ];

  const dailyPool = [
    {
      id: "d-toward", label: "Direction",
      prompt: "Are you chasing something today, or escaping something?",
      lens: { source: "Approach and avoidance · Elliot", note: "Chasing and escaping can look identical. Escaping costs more." },
    },
    {
      id: "d-who", label: "Identity",
      prompt: "Who do you want to be today, in one word?",
      hint: "One word",
      lens: { source: "Self-discrepancy theory · Higgins", note: "The gap between who you are and who you mean to be has a feeling. Notice it." },
    },
    {
      id: "d-putoff", label: "Avoidance",
      prompt: "What are you putting off?",
      lens: { source: "Procrastination research · Sirois & Pychyl", note: "Naming it usually makes it smaller." },
    },
    {
      id: "d-proud", label: "The fine",
      prompt: "What would make today worth being proud of?",
      lens: { source: "Aristotle · the pleasant and the fine", note: "What feels good now and what is worth having done are rarely the same thing." },
    },
    {
      id: "d-notmine", label: "Control",
      prompt: "What’s out of your hands today?",
      lens: { source: "Epictetus · Enchiridion 1", note: "Name it, then stop spending effort on it." },
    },
    {
      id: "d-phone", label: "Habit",
      prompt: "What will you pick up your phone to avoid?",
      lens: { source: "Habit research · Wood & Neal", note: "Habits fire on cues. Know the cue and you can change it." },
    },
    {
      id: "d-pretend", label: "Honesty",
      prompt: "What are you pretending not to know?",
      lens: { source: "Sartre · bad faith", note: "Lying to yourself about what you already know, so you don’t have to act on it." },
    },
    {
      id: "d-skin", label: "Judgement",
      prompt: "What got under your skin yesterday?",
      lens: { source: "Epictetus · Enchiridion 5", note: "What happens rarely bothers us as much as the story we tell ourselves about it." },
    },
    {
      id: "d-unsaid", label: "Authenticity",
      prompt: "Something you meant but didn’t say yesterday.",
      lens: { source: "False-self behaviour · Harter", note: "Hiding your real view to fit in is linked to lower self-worth in young people." },
    },
    {
      id: "d-small", label: "Progress",
      prompt: "One small thing you can finish before noon.",
      lens: { source: "The progress principle · Amabile & Kramer", note: "Small, visible progress is one of the strongest daily motivators." },
    },
  ];

  const dailyEnd = [
    {
      id: "d-focus", label: "Focus",
      prompt: "The one thing that matters today.",
      lens: { source: "Goal-setting theory · Locke & Latham", note: "You can only protect what you’ve named." },
    },
    {
      id: "d-obstacle", label: "Obstacle",
      prompt: "What’s most likely to get in the way?",
      lens: { source: "Mental contrasting · Oettingen", note: "Picturing the obstacle, not just the goal, makes follow-through more likely." },
    },
    {
      id: "d-plan", label: "Plan",
      prompt: "If that happens, I will…",
      hint: "One action",
      lens: { source: "Implementation intentions · Gollwitzer", note: "An if-then plan makes the decision before the moment arrives." },
    },
    {
      id: "d-word", label: "Feeling",
      prompt: "One word for how you feel right now.",
      hint: "One word",
      lens: { source: "Affect labelling · Lieberman", note: "Naming a feeling measurably reduces its intensity." },
    },
  ];

  // Asked only when an earlier daily has a "focus" answer.
  function followThrough(when, focus) {
    return {
      id: "d-follow", label: "Follow-through",
      prompt: `${when} you said “${focus}” mattered. What happened?`,
      lens: { source: "The intention–behaviour gap", note: "Intentions predict action less than we think. Checking back is how the gap closes." },
    };
  }

  return { opening, dailyStart, dailyPool, dailyEnd, followThrough, POOL_PICK: 3 };
})();

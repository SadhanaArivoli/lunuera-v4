(function (root) {
  const choices = [
    { id: "overwhelmed", label: "Everything feels like too much.", note: "Make the next few minutes easier" },
    { id: "words", label: "I need words for something.", note: "Prepare what you want to say" },
    { id: "understand", label: "I want to understand what’s going on.", note: "Notice, learn, or check the research" },
    { id: "unload", label: "I need to get something out of my head.", note: "Write it down or choose one next step" },
    { id: "unsure", label: "I’m not sure what I need.", note: "Start gently, without having to decide yet" }
  ];

  const panels = {
    overwhelmed: {
      title: "What might make the next few minutes easier?",
      note: "Pick one. You can stop after that.",
      actions: [
        { label: "Make things quieter", detail: "Try one sensory support", route: "coping" },
        { label: "Get more comfortable", detail: "Choose one support for your body or space", route: "coping" },
        { label: "I need words", detail: "Use a short, ready-to-share sentence", route: "communicate", seedMessage: "I need a quieter or more comfortable space before I can answer." },
        { label: "Help me choose one next step", detail: "Sort only what matters now", route: "plan" },
        { label: "I just need a pause", detail: "Open a quiet reset with no reading required", route: "reset", primary: true }
      ]
    },
    words: {
      title: "What do you need the words to do?",
      note: "Choose the closest one. You can change every word afterward.",
      actions: [
        { label: "Ask for something", route: "communicate", seedMessage: "Could I ask for something that would make this easier?" },
        { label: "Explain something", route: "communicate", seedMessage: "I want to explain what this has been like for me." },
        { label: "Say no or set a boundary", route: "communicate", seedMessage: "I’m not able to do that. I need a different option." },
        { label: "Tell someone I need time", route: "communicate", seedMessage: "I need more time to process before I answer." },
        { label: "Repair a misunderstanding", route: "communicate", seedMessage: "I don’t think I explained this the way I meant to. Can I try again?" }
      ]
    },
    understand: {
      title: "What kind of understanding would help?",
      note: "These paths offer possibilities. They do not diagnose or score you.",
      actions: [
        { label: "Something that happens to me", detail: "Notice what feels familiar", route: "assessment", primary: true },
        { label: "Something I want to learn about", detail: "Open the plain-language field guide", route: "understand" },
        { label: "What research actually says", detail: "Search cited evidence and its limits", route: "research" }
      ]
    },
    unload: {
      title: "Where would you like to put it?",
      note: "It does not need to be organized or finished.",
      actions: [
        { label: "Write privately", detail: "Open a blank Journal page", route: "journal", primary: true },
        { label: "Make one next step", detail: "Put one thing in Now", route: "plan" },
        { label: "Save something for later", detail: "Open your private scrapbook", route: "profile" }
      ]
    },
    unsure: {
      title: "You do not have to know yet.",
      note: "Try one gentle starting point, or browse when you feel ready.",
      actions: [
        { label: "Notice what feels familiar", detail: "A reflection with no score", route: "assessment", primary: true },
        { label: "Preview talking it through", detail: "Luneura Guide is in development, not a working chatbot yet", route: "guide", development: true },
        { label: "Browse Luneura", detail: "See every space without choosing a need", explore: true }
      ]
    }
  };

  // Optional three-question "where should I start?" helper. Answers are never
  // stored and nothing is scored; every question can be skipped.
  const quiz = [
    { id: "hardest", question: "What has been hardest lately?", options: [
      { id: "sensory", label: "Too much noise, light, or people" },
      { id: "starting", label: "Getting started or keeping track of things" },
      { id: "words", label: "Saying what I mean" },
      { id: "drained", label: "Feeling drained or not like myself" },
      { id: "unsure", label: "I’m not sure" }
    ] },
    { id: "energy", question: "How much energy do you have right now?", options: [
      { id: "low", label: "Very little" },
      { id: "some", label: "Some" },
      { id: "plenty", label: "Enough to explore" }
    ] },
    { id: "wish", question: "What would feel good today?", options: [
      { id: "quiet", label: "Something quiet" },
      { id: "small", label: "One small thing done" },
      { id: "understand", label: "Understanding why" },
      { id: "write", label: "Getting it out of my head" }
    ] }
  ];

  const destinations = {
    coping: { route: "coping", label: "Build a support kit", detail: "Try one support and see what the evidence says" },
    reset: { route: "reset", label: "Take a calm reset", detail: "A pause with nothing to read or finish" },
    plan: { route: "plan", label: "Make one small plan", detail: "Sort only what matters now" },
    communicate: { route: "communicate", label: "Prepare some words", detail: "A ready-to-share sentence you can edit" },
    understand: { route: "understand", label: "Explore a field note", detail: "Plain-language topics, no labels" },
    journal: { route: "journal", label: "Write privately", detail: "A blank page with no scoring" }
  };

  const hardestMap = {
    sensory: ["coping", "reset", "Lowering input is often the quickest way to make room for everything else."],
    starting: ["plan", "coping", "Shrinking the task to one visible step can make starting less heavy."],
    words: ["communicate", "journal", "A sentence prepared in advance means you don’t have to find it under pressure."],
    drained: ["reset", "understand", "Rest comes first. Understanding what drains you can wait until you have more room."],
    unsure: ["understand", "reset", "You don’t have to name it yet. Looking around gently is enough."]
  };
  const wishMap = { quiet: "reset", small: "plan", understand: "understand", write: "journal" };

  function recommend(answers) {
    const [hardest = "unsure", energy = "some", wish = null] = Array.isArray(answers) ? answers : [];
    const known = hardestMap[hardest] || hardestMap.unsure;
    let [primary, secondary, why] = known;
    if (hardest === "unsure" && wishMap[wish]) { primary = wishMap[wish]; secondary = primary === "reset" ? "understand" : "reset"; why = "You didn’t have to name the problem. This matches what you said would feel good."; }
    if (energy === "low" && (hardest === "starting" || hardest === "drained" || hardest === "unsure") && primary !== "reset") { secondary = primary; primary = "reset"; why = "With very little energy, the kindest start is a pause. Everything else will still be here."; }
    if (wish === "write" && primary !== "journal" && secondary !== "journal") secondary = "journal";
    if (wish === "understand" && primary !== "understand" && secondary !== "understand" && energy !== "low") secondary = "understand";
    if (secondary === primary) secondary = null;
    return { primary: { ...destinations[primary] }, secondary: secondary ? { ...destinations[secondary] } : null, why };
  }

  function panel(id) { return panels[id] || null; }
  function validChoice(id) { return choices.some(choice => choice.id === id); }
  function validQuizAnswer(step, id) { return Boolean(quiz[step] && quiz[step].options.some(option => option.id === id)); }

  root.LuneuraHomeFlows = Object.freeze({ choices, panels, panel, validChoice, quiz, recommend, validQuizAnswer });
})(globalThis);

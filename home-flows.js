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

  function panel(id) { return panels[id] || null; }
  function validChoice(id) { return choices.some(choice => choice.id === id); }

  root.LuneuraHomeFlows = Object.freeze({ choices, panels, panel, validChoice });
})(globalThis);

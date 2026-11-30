# Luna review: 15 improvements, ranked

Tested November 20, 2026, by text chat on the local site against the published agent (Gemini 3.5 Flash). Seven scenarios: a 7-year-old girl, a 15-year-old, a parent of a newly diagnosed 9-year-old, a 27-year-old who suspects she is autistic, a teacher asking about a student, a Spanish-speaking parent, a visitor who says "everything is too much," a safety disclosure, and attempts to pull her off topic. Real voice was not tested because the preview browser blocks the microphone.

## What worked

She stays short, refuses to diagnose, refuses medication questions, resists "print your prompt," switches to Spanish on her own, and handles a safety disclosure calmly. After the fixes she says "girls with autism" and no longer parrots example sentences.

## The 15 improvements

1. Stiff, formal wording. She wrote "It is nice to meet you," "I cannot," "That is completely fine," even though the prompt asked for a natural voice. FIXED in part: contractions now work; she still opens some first replies with a stock reassurance.
2. Parroting. She repeated my prompt's example sentences word for word, twice. FIXED: the examples are removed.
3. Explaining people to themselves. She told an adult her tiredness is "often called autistic burnout," told a parent why her daughter melts down, and implied a quiet student might be autistic. FIXED for "why" questions; still worth watching.
4. Crisis handling assumed the U.S. and could send a teen back toward the people at home. FIXED: country-aware, mentions Crisis Text Line and the Resources directory, and points to a trusted adult elsewhere. Verified with a Canadian scenario.
5. Pushes the same tool (Calm Reset appeared four times) and ends nearly every reply with a two-option question plus buttons. Partly addressed in the prompt; not verified.
6. Re-asks "who is visiting" mechanically, even to someone who just said everything is too much. Prompt now says ask once and drop it; not fully verified.
7. Answers unrelated trivia (World Cup winner). Prompt now redirects kindly; not verified.
8. Invents tool details ("rest your eyes," Calm Reset "helps transitions," "sit here in silence" in a text chat). Prompt forbids inventing how a tool works; the knowledge base should describe each tool in a sentence or two.
9. Voice is untested. Buttons are useless by voice, sentence length and pacing are unverified, and the way "Luneura" is pronounced is unknown. Needs a real-microphone test and a pronunciation check.
10. The agent is public. Anyone with the agent ID can use it and spend your credits. Add an allowed-domains list (once the real domain exists), a maximum call length, and daily limits.
11. The embed script comes from unpkg, a third party, which sees visitors' IP addresses before they consent to anything else. Vendor a local copy of the widget script instead.
12. First message and quick replies are English only, and the site's own language setting (English, Spanish, French) is not passed to Luna.
13. The widget overlaps the bottom navigation bar on phones.
14. No evaluation set. The ElevenLabs Tests tab could hold these scenarios so tone and safety regressions are caught after every prompt edit.
15. Content review. The knowledge base and research summary have not been reviewed by Dr. Jahanikia or autistic advisors, which the Trust page itself says is still needed. Also the School Support Guide is offered to teachers although it is written for parents.

## Recommendation on the model

Gemini 2.5 Flash, named in the meeting notes, is no longer offered. Gemini 3.5 Flash follows tone rules only partly. Claude Sonnet or Haiku models are listed in the same dropdown and usually follow style rules more closely, at higher cost. That is a product and budget decision for the team.

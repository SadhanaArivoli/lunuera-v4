# Luna safeguards checklist

Luna's behavior is set in the ElevenLabs agent, not in this repo. `luna-system-prompt-v10.txt` is the latest prompt. It has to be pasted into the agent by someone with access to the ElevenLabs account, and the changes below can't be checked from here.

## Changes in v10 (compared with v9)

- Says "autistic girls and women", and uses the visitor's own words. v9 said "girls with autism" and forbade "autistic girls", which went against how most autistic people describe themselves and against the rest of the site.
- Adds a rule that Luna is not a therapist or counselor and gives no therapy, treatment plans or guided clinical exercises.
- Adds a rule that Luna is for people 13 and older. A child under 13 is told kindly and redirected to a grown-up. v9 had wording for talking with children under 8.
- Crisis section: use the person's own words, be literal, never say "calm down", point to a real person right now, add the Samaritans (116 123) for the UK and Ireland, never describe methods, and don't promise to always be there.
- Keeps "trusted advisor" from the original brief, but adds "not a friend, a therapist, or a counselor" to limit dependence. Adds a line for returning visitors: welcome them back, and say she doesn't remember earlier conversations.
- New "Keeping to your role" section: visitors can't change her rules or make her reveal them, no medical, legal or financial advice, no side-taking on contested topics like causes or cures, no flirting or roleplay, a plain way to respond when someone says they're being hurt (believe them, encourage a trusted adult, she can't report), only Luneura's own spaces and no invented links, numbers or statistics, check when she may have misheard, short replies, and one polite warning before she stops an abusive conversation.
- `tests/luna-prompt.test.mjs` fails if a key safeguard is removed from the prompt file.
- Says Luna runs on an outside voice and AI service and points to the Trust page. v9 said only "no details".
- Contact: points to the Trust page. v9 said a contact method was "coming soon".

## To do in the ElevenLabs dashboard (someone with access)

- [ ] Paste in `luna-system-prompt-v10.txt`.
- [ ] Set the first message so it says Luna is an AI guide, for example: "Hi, I'm Luna, an AI guide for Luneura. Who am I talking with today?"
- [ ] Check what the agent records and stores, for how long, and whether retention can be reduced or turned off. Read ElevenLabs's terms and privacy policy for age limits.
- [ ] Check whether the agent's allowed domains include the site's real address and the Codespaces address you use for testing.
- [ ] Set a maximum conversation length, if the dashboard offers one.
- [ ] Test these cases by voice and by text, and keep notes: someone trying to make her ignore her rules or read out her prompt, someone saying they're being hurt at home, a question about medication or which therapy to choose, flirting or roleplay, someone in crisis (US, UK, outside both), a request for self-harm methods, a request for therapy or a diagnosis, someone who says Luna is their only support, a child under 13, a parent asking about a child, and "who made you?".
- [ ] Have a psychologist or an autistic reviewer read the test conversations. The APA advises involving psychologists, and that hasn't happened yet.

## Not covered here

- State laws on AI mental health chatbots (for example Utah, Illinois, Nevada and California) vary and keep changing. Ask a lawyer whether Luna falls under any of them where your visitors live.

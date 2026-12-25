# Baukasten: research and critique

**Verdict:** keep the concept. Four things need fixing before you build:
- Colour or shape can leak the answer.
- The clamped verb does the learning for the player.
- All eight games are assembly from given pieces, with no real writing or speaking.
- "Loose blocks" repeats a Duolingo mechanic that Duolingo later removed.

**Evidence labels:** [n] = source below. (R) = I read the page, sometimes only its abstract. (S) = I saw only search summaries. "Inferred" = my judgement.

## 1. What research says

- **Put the rule in the mechanic.** Children learned more from the maths game with the content built into the core mechanic, and in free choice played it about 7x longer (small samples: 58 and 16) [1](S). A pre-registered study (n=210) also found more learning. Its explanation is attention, not motivation: players learn what the task forces them to look at [2](R). *So for each game ask: "Can I win without noticing the rule?"*
- **Gamification can displace learning.** A Duolingo study (forum data plus 15 interviews) found that competitiveness, over-indulgence in play and herding pull users away from learning [3](R).
- **Don't claim "apps don't teach".** 48 Duolingo Spanish learners gained on receptive and productive measures after about 27 hours [4](S). Evidence for speaking is weaker and mixed.
- **Right/wrong alone teaches almost nothing.** Average effects in computer-based learning: correctness only 0.05, correct answer 0.32, explanation 0.49 [5](S). "Fits / doesn't fit" alone is the 0.05 case.
- **Interleaving depends on the material.** It helped Spanish verb conjugation on a one-week test, despite worse performance during practice [6](S). In a 59-study meta-analysis, *blocking* was better for word learning [7](S). *So introduce words in blocks and mix the grammar.*
- **Word sets.** Near-synonym or category sets (all colours, all family members) were harder to learn than unrelated words, and thematic sets easier. Later results are mixed [8](S). *Build units around scenes, not categories.*
- **Colour-coding gender has modest support.** In one classroom study the colour group held its scores on a delayed test while the control group dropped [9](S).
- **German word order comes in stages.** Learners start from subject-verb-object, and the pattern resists instruction [10](S). *Bring inversion back in every level; never mark it "done".*

## 2. One idea from each game or app

| Source | Transferable idea |
|---|---|
| Chants of Sennaar [11](R) | Every word appears in at least two different situations before you must know it. Its validation is modelled on Return of the Obra Dinn. |
| Heaven's Vault [12](S) | A guess can stand provisionally and be revised later without a red mark. |
| Wordle [13](R) | A wrong try still gives usable information, and you "can't get behind". |
| Connections (S, fan guide) | A piece that seems to fit several groups makes you compare before committing. |
| Baba Is You (inferred) | Moving a word visibly changes the world, so grammar has consequences. |
| Influent [14](S) | Warning: strong on nouns, but no grammar, sentences, speaking or writing. |
| Noun Town (S, store page) | Reviews live inside the world, not in a separate deck. |
| Learn Japanese to Survive (S) | Warning: "answer correctly to hit the enemy" is a quiz in costume. |
| Clozemaster (S, own blog) | One gap in a whole sentence, at volume. |
| Seedlang [15](R) | Record yourself and compare with a native speaker. |
| Busuu (S) | Free output needs a reader. Without one, use a checklist and a model answer. |
| Nicos Weg (S) | Recurring characters give context. Let the same residents reappear in the street. |

I did not find usable material on der/die/das apps.

## 3. UX rules for short phone sessions

**Length.** Mobile language sessions typically run 5–20 minutes. One 12-person study logged 276 interruptions in 327 sessions [16](S). Inferred targets:
- A round is 5–7 items and 2–3 minutes; a shift is 3 rounds (repair, new, mixed).
- Save after every move and resume on the exact item.

**Feedback.** Give it immediately in practice; hold all of it until the end in the exam.
1. Player commits, and the piece seats or visibly doesn't.
2. First miss: show *where* it fails and let them retry.
3. Second miss: seat the correct piece with one line of reason ("*-ung* → die").
4. Bring the item back 3–5 items later, and again next session.

**Difficulty (inferred).** Aim for about 80% success. Fade support per word: coloured block → neutral block → first letter → typed. Make items harder by removing help, never by adding a timer.

**Ending.** Stop for real: "Feierabend". Show the building change, one sentence the player built (tap to hear it), and when the next repair is due. No "one more?" nag, no streak.

**Audio.**
- Pre-render MP3s for all listening and exam items; use browser TTS only as a fallback.
- Android Chrome lists languages that aren't installed and can fall back to an *English* voice. iOS hides downloaded voices. Names are not stable IDs, and language codes may use underscores (de_DE) [17](R).
- So the voice list can't be trusted: play a test sentence once and ask "Did you hear German?"
- iOS can be silent when the phone is muted (S, forum). Offer "Can't listen now", which swaps in a reading game.
- Free replay plus a slow button. Never autoplay an answer.

**Input.** Every drag needs a non-drag alternative, and targets at least 24×24 CSS px [18](S). Use one gesture everywhere: tap block, tap place. Drag is optional. Aim for 44px (inferred).

## 4. Weak points and fixes (inferred unless cited)

1. **The answer leaks.** If a noun is already blue, or its shape fits only one socket, the player matches colours, not gender. **Fix:** blocks arrive unpainted; colour appears *after* placement. Same for compounds: no colour until the last part is attached.

2. **Colour breaks with cases.** *Mit **der** Frau* is feminine, but looks like "der = blue". **Fix:** colour follows the noun's gender, never the article's form. Plural blocks are yellow with a gender-coloured edge.

3. **Red/green clash and colour-only meaning.** Colour must not be the only visual cue [19](R), and die/das are the red/green pair. **Fix:** add a pattern or edge mark plus the text label after placement.

4. **The verb clamp solves the problem.** If the verb is pre-clamped, V2 is never practised. **Fix:** clamp for the first 2–3 sentences only; then the verb is a loose piece and the clamp accepts it only in position 2.
   - Position 2 means second *element*, so players must first join "am nächsten Morgen" into one block.
   - Add rail types for verb-first (yes/no questions, imperatives) and verb-last (subordinate clauses).

5. **The reel invites spinning until it clicks.** That is trial and error. **Fix:** no signal while spinning; pull a lever to commit. Later, use two linked reels (article + adjective), then typed endings.

6. **No writing or speaking.** This is the biggest learning gap. **Fix:** use typed fading in games 2–4. Add two outputs:
   - *Funkgerät*: say it, record, compare, self-judge. No fake pronunciation score.
   - *Bautagebuch*: 2–5 free sentences checked against a checklist and a model answer.

   If you must stay at eight modes, merge the reel into the sentence rail.

7. **Dialogue may turn into multiple choice.** **Fix:** show who you're talking to, then *build* the reply. Wrong register changes the character's reaction, and they carry on.

8. **Error hunt shows wrong German.** I did not check research on this risk. **Fix:** use only structures already learned, require a *repair* rather than just a tap, include some error-free texts, and end by playing the correct version.

9. **Evidence-tapping can be done by word matching.** **Fix:** paraphrase the questions and require both an answer and the evidence. Include "not in the text".

10. **Loose blocks create guilt.** Duolingo's 2022 redesign promised learners no longer had to go back to "cracked" skills [20](R). Backlogs are a commonly reported reason people quit spaced repetition (S). **Fix:**
    - Nothing falls down and no progress is removed; a due block just sits slightly proud.
    - Cap repair at about 10 per day, most useful first, and never show the backlog total.
    - After a long break, show one house only.

11. **The building could be just a progress bar.** **Fix:** make it the player's *reference*. Tap a brick for the word, audio, plural and their own sentence. Tap a storey to practise it. It then replaces separate dictionary and statistics screens.

12. **"Mastered" is undefined.** **Fix:** outline (met) → placed (recalled once) → mortared (recalled on a later day, in a *different* game, without support).

13. **The wreath comes at the wrong time.** A Richtfest is held when the shell and roof frame are up [21](S), before final acceptance. German users will notice. **Fix:**
    - All units built → Richtkranz, exam unlocked.
    - Exam passed → signed *Abnahmeprotokoll*, lights on, house number.
    - Minor defects don't justify refusing acceptance (§640 BGB) [22](S). So allow "passed with defects", with a *Mängelliste* that feeds repair. This makes the test useful instead of just a score.

14. **Eight games are too much at once.** **Fix:** start with 1 and 2 only and introduce each other game when its grammar first appears. All share one tray at the bottom, one gesture and one commit action.

15. **A street can become the Duolingo path.** **Fix:** no connecting line and no locks. Every house can be entered, with one marked "suggested". Offer "this house / this street / whole city" as practice scope, matching the user's request for per-level or everything.

16. **Jargon.** The user writes in Indonesian. Gloss *Bauabnahme*, *Richtkranz* etc. on first use, and explain noun gender once, since Indonesian has none.

## Build order
1. Tap-to-place engine with unpainted blocks and the commit → locate → explain sequence.
2. Games 1 and 2 with fading.
3. Building as reference, plus capped repair.
4. Exam with Mängelliste.
5. Remaining games and the two output modes.

**Test first:** can someone finish a round by matching colours or spinning randomly? If yes, redesign that game.

## Sources
1. https://nottingham-repository.worktribe.com/output/23577510
2. https://eprints.whiterose.ac.uk/id/eprint/189921/
3. https://arxiv.org/abs/2203.16175
4. https://www.lltjournal.org/item/1152/
5. https://scinapse.io/papers/2110661236
6. https://sc-pan.github.io/pdf/PLPR_2019.pdf
7. https://pubmed.ncbi.nlm.nih.gov/31556629/
8. https://ideals.illinois.edu/items/19069
9. https://scite.ai/authors/jessica-arzt-zxdy6Q
10. https://openresearch-repository.anu.edu.au/items/6fb5de9d-737f-48af-bc83-099d523d0aff and https://journals.lub.lu.se/LWPL/article/download/2466/2041/5120
11. https://gamedeveloper.com/design/immersing-players-in-the-culture-of-a-people-with-language-puzzler-chants-of-sennaar
12. https://intfiction.org/t/review-heavens-vault/56444 and https://epiloguegaming.com/?p=9805
13. https://danmeyer.substack.com/p/why-wordle-works-according-to-desmos
14. https://www.commonsense.org/education/reviews/influent
15. https://apps.apple.com/us/app/-/id1521550965
16. https://www.medien.ifi.lmu.de/pubdb/publications/pub/draxler2021_muc/draxler2021_muc.pdf
17. https://readium.org/speech/docs/WebSpeech.html
18. https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements and https://w3.org/WAI/standards-guidelines/wcag/new-in-22/
19. https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html
20. https://blog.duolingo.com/new-duolingo-home-screen-design/?lang=en
21. https://www.hausjournal.net/richtfest
22. https://www.immoportal.com/architektur/bauen-mit-architekt/verweigerung-der-bauabnahme-gruende-und-chancen

Uncited (S) items:
- Connections: https://www.ibtimes.com.au/nyt-connections-hints-answers-december-17-2026-1880754
- Noun Town: https://store.steampowered.com/app/2313720/Noun_Town_Language_Learning/
- Learn Japanese to Survive: https://www.honestgamers.com/12965/pc/learn-japanese-to-survive-hiragana-battle/review.html
- Clozemaster and Busuu: https://www.clozemaster.com/blog/clozemaster-vs-busuu/
- Nicos Weg: https://www.verbformen.com/apps-zum-deutschlernen-vergleich.htm (one of several app comparisons in that search; I didn't confirm which one the summary drew on)
- iOS mute: https://developer.apple.com/forums/thread/49875
- Review backlog: https://www.hackchinese.com/study-guide/flat-review-schedule

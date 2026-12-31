# Spacetime campaign phases

**Phases 1–6 complete · 7 in progress · 8 started · 9–13 pending.** This is the revised roadmap agreed after the map and UI work. The current campaign has **135 assignments** across ten chapters.

## Quarters and the Lab

[Orientation](../src/nucleus/study.ts) starts in [Quarters](../src/nucleus/quarters/view.ts). Each assignment owns its dialogue and Guide hints. The existing Guide prompt follows Fuller’s opening lines. The first Lab visit loads the chamber and enables the portable Synth. Returning to Quarters through the map preserves Lab progress.

The notebook is a 3D prop. Reading it during story beats such as [Interlude VII](campaign.md#interlude-vii--the-berkeley-control) remains future work.

## Completed phases

Phases 4–6 cover the inference engine and unlocks, the full campaign, and navigation respectively.

| Phase | What is in the game |
| --- | --- |
| **1 · Campaign design** | [Campaign](campaign.md), [unlocks](unlocks.md) and [curriculum sources](campaign.md#curriculum-sources). One exact target per proof on EXP-0. Any verified solution with available tools counts. Only 8.B5 and 9.10 restrict earned tools. |
| **2 · Campaign infrastructure** | Ordered chapters, Main, Research and Challenge tracks, prerequisites, persistent discoveries, saved attempts, branch state, resume, replay and personal bests. |
| **3 · Symmetry** | Infinity-loop particle with two equal ends, nested and inverted forms, Synth editing, inspection, verified formation and separation. Shared connector sizing and Swap behavior. |
| **4A · Annihilation and branch returns** | Opposites can form either Bond. Annihilation inside a branch returns the exact negation of its opening assumption. Closed derivations remain accessible. |
| **4B · Derived reactions** | 21 earned BOOM shortcuts with verified derivations. Both matching positions work in 7.06. |
| **4B.5 · BOOM inspection** | Recombining forks, hover labels, directional lens transitions, wheel and keyboard browsing, particle and cloud cues, shared [in-universe names](laws.md). |
| **4C · The Singularity** | All 15 stars, compound substitutions, challenge limits and draft discard warnings. Particle naming now follows the formula, with hyphens starting at depth five. |
| **5A · Campaign data** | [Ten chapter files](../src/nucleus/campaign/) define the puzzles. [Story folders](../src/nucleus/story/) hold per-experiment Markdown and chapter Ink files. |
| **5B · Progression audit** | Reviewed first-unlock solvability, prerequisites, rewards and alternate solutions. Main can be completed without optional rewards. |
| **5C · Campaign playthrough** | The proof-engine pass solved all 135 entries in the build reviewed then. Puzzle revisions and the new opening came later. Repeat the full pass in Phase 13. |
| **6A · Station design** | Interactive wireframe collider, ten sectors, branching diagrams and sealed areas. |
| **6B · Map integration** | Real assignments, three tracks, gates, persistent completion colors, star and shortcut markers, MATRIX previews, attempt and best counts. |
| **6C · Navigation** | Map access from title and chamber, zoom, keyboard and wheel controls, Continue, Restart, replay and return to Main. The shared UI controls and lower deck also received a cleanup pass. |

## Active and remaining phases

### 7 · Experiment naming — in progress

- [x] Apply the approved titles and chapter names. Move Recirculation and Bond to 1.01 and 1.02. Keep the opening sequence **Orientation → The Synth → The Collider**.
- [x] Derive 48 titles from rewards or taught reactions. The other 87 have explicit titles.
- [ ] Finish the [title worksheet](experiment-titles.md), including chapters 8 and 9. Preserve ★ titles. Tie Main titles to the story. Research and Challenge names can be playful. Apply approved edits in the [story files](story.md#experiment-titles).

### 8 · Campaign narrative — started

- [x] Fuller welcomes the player and introduces the Synth. Voss explains the theorists’ samples and the target during the beam-off safety check. His low-G question opens 1.01.
- [ ] Review [existing passages](campaign.md#live-to-planned-ids) before writing new ones. Remove sample-history recaps in 1.02 and 1.03 after approval. Move essential branch teaching from optional 5.02 and 5.10 into required 5.01 and 5.06.
- [ ] Fill missing Main beats, building toward cosmic horror late in the campaign. Keep new beats marked **MOCKUP COPY** until reviewed. Show the exact wording and get approval before changing dialogue.

### 9 · Interlude engine — planned

- [ ] Generalize the [Berkeley opening](../src/nucleus/ui/berkeley.ts) into a [shared player](campaign.md#interlude-player) for slides, animation, sound, subtitles and interactive props. Give each scene its own folder.
- [ ] Handle Next, map entry and Continue through the same pending scene. Support skip, resume and replay. Preserve proof state and story choices. Today `pendingChapter` tracks a destination only.

### 10 · Interlude production — eight briefs, scenes pending

- [ ] Build [one scene after each chapter from 1 through 8](../src/nucleus/story/interludes/README.md). **No break between 0 and 1.** Keep the opening and coda separate.
- [ ] Produce *The keys*, *The night shift*, *Return address*, *Long exposure*, *The bottom drawer*, *A quarter turn*, *The Berkeley control* and *Lights out*. Preserve the player’s tapped greeting from the second scene for the ending.

### 11 · Endgame — planned

- [ ] Save the first 9.09 win and its star, then play [The extra pulse](campaign.md#coda--the-extra-pulse). Keep 9.10 optional.
- [ ] Open mock credits with **SPACETIME** and **a game by David Titarenco**. Reconcile the [asset credits and license notices](campaign.md#credits-and-return-to-the-map). Finishing or skipping returns to the map with progress intact.

### 12 · Guide overhaul — existing help, rewrite pending

- [ ] Rewrite onboarding, contextual hints, walkthroughs, reference material and Discoveries after the game structure settles. Use the [approved vocabulary](laws.md) and tools available on first unlock. Keep alternate proofs valid.

### 13 · Playtesting and polish — pending

- [ ] Play through the current 54 Main assignments from a fresh save. Review all 48 Research and 33 Challenge assignments with their actual prerequisites. Check pacing around 5.01, 8.02 and 8.R1.
- [ ] Review scene transitions, interrupted attempts, keyboard and mouse behavior, visual consistency and audio. Check the full ending, return to map and replay.
- [ ] Revisit [discovery notifications and depth warnings](nice-to-haves.md). A depth warning should offer to undo only the last move.

**Later** — expanded settings and audio configuration, Steam integration and distribution, then the quantifiers expansion.

## Working references

- [Campaign entry](http://localhost:5173/?view=chamber) uses `spacetime.campaign.v5`. [All unlocks](http://localhost:5173/?view=experiments&unlock=all) uses a separate development save. Use normal progression for difficulty reviews.
- [Lesson rules](../src/nucleus/campaign/tour.ts) cover map entry, placement, unloading and saving. The current 135 assignments comprise seven action lessons and 128 proof puzzles. [Progress](../src/nucleus/campaign/progress.ts) owns saves and unlocks.
- Follow [AGENTS.md](../AGENTS.md). Reuse existing components, keep proof checks internal, and review the muted game manually in landscape at 1920 × 1080 or higher.

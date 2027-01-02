# Editing the story

**Start with the experiment ID.** For 1.04, open [story/chapter-1](../src/nucleus/story/chapter-1/). Show proposed dialogue changes for approval before editing.

1. Edit [en/1.04.md](../src/nucleus/story/chapter-1/en/1.04.md) for the words the player reads. Keep the passage heading when a line changes.
2. Use [triggers.ink](../src/nucleus/story/chapter-1/triggers.ink) to change speakers and line order. Use [guidance.ink](../src/nucleus/story/chapter-1/guidance.ink) to change [when hints and scenes play](#contextual-guidance). All languages share the same Ink scripts.
3. To change the starting samples, target or unlocks, edit [campaign/chapter-1.txt](../src/nucleus/campaign/chapter-1.txt). The [experiment format](campaign.md#editing-experiments) explains the row settings.

### Experiment titles

Each experiment has one file at `chapter-N/en/ID.md`. The chapter name lives in [chapter.md](../src/nucleus/story/chapter-1/en/chapter.md). Campaign tracks and development previews use the same title lookup.

- Use a single `# Title` for a custom name, such as [2.01 · Extraction Maneuver](../src/nucleus/story/chapter-2/en/2.01.md).
- Omit the title to inherit the [law name](../src/nucleus/story/shared/en/laws.md) from the star, shortcut or taught reaction, in that order. For example, [2.02](../src/nucleus/story/chapter-2/en/2.02.md) displays **Bond Reversal** from its shortcut. The file can be empty, as in [8.10](../src/nucleus/story/chapter-8/en/8.10.md), or start with a passage such as `## quest`, as in [1.04](../src/nucleus/story/chapter-1/en/1.04.md).
- Supply a title when there is no law to inherit. The game reports the experiment ID at startup if it cannot resolve a title.

Review proposed names in the [title worksheet](experiment-titles.md). Keep author notes in the chapter’s `triggers.ink` next to the experiment ID. Use `//` comments, including `// MOCKUP COPY` for planned scenes.

| What you want to change | Where to edit |
| --- | --- |
| The offer, the narrator and the signatures | [intro.md](../src/nucleus/story/intro/en/intro.md). The opening and the Guide share the same letter. |
| Planned chapter breaks and coda | [Interlude index](../src/nucleus/story/interludes/README.md) and [scene notes](campaign.md#story-and-interludes) |
| Orientation — Fuller’s welcome and directions to The Synth | [0.00.md](../src/nucleus/story/chapter-0/en/0.00.md) |
| The Synth — first meeting in person, first drag and lesson ending | [0.01.md](../src/nucleus/story/chapter-0/en/0.01.md) |
| The Collider — Voss’s greeting and beam-off safety check | [0.02.md](../src/nucleus/story/chapter-0/en/0.02.md) |
| Recirculation — low G, the first run and BOOM | [1.01.md](../src/nucleus/story/chapter-1/en/1.01.md) |
| Objectives, hints, walkthroughs and discoveries | The chapter’s `en/ID.md`, such as [1.02.md](../src/nucleus/story/chapter-1/en/1.02.md) |
| Relay, virtual Delta and first use of the returned Resonance | [5.01.md](../src/nucleus/story/chapter-5/en/5.01.md), [5.02.md](../src/nucleus/story/chapter-5/en/5.02.md), [5.03.md](../src/nucleus/story/chapter-5/en/5.03.md) |
| Track labels, route checklist and final target label | [tracks.md](../src/nucleus/story/shared/en/tracks.md) |
| Speaker names, extraction and return button labels and shared prompts | [common.md](../src/nucleus/story/shared/en/common.md) |
| Reaction, shortcut and star names | [laws.md](../src/nucleus/story/shared/en/laws.md) using the [approved names](laws.md) |
| Chapter and experiment titles | [chapter.md](../src/nucleus/story/chapter-0/en/chapter.md) and the individual experiment file, such as [0.04.md](../src/nucleus/story/chapter-0/en/0.04.md) |
| Development preview names and mock experiments | [preview.md](../src/nucleus/story/preview/en/preview.md) and [M.01.md](../src/nucleus/story/preview/en/M.01.md) through [M.05.md](../src/nucleus/story/preview/en/M.05.md) |
| Challenge limits in the picker, Guide and target | [restrictions.md](../src/nucleus/story/shared/en/restrictions.md) |
| Reference sections in the Guide | [guide.md](../src/nucleus/story/shared/en/guide.md) |

### Campaign numbering

Use the ID from `campaign/chapter-N.txt` for the lesson filename and Ink knot. For example, experiment 1.04 uses `1.04.md` and `lesson_1_04`. See the [original ID map](campaign.md#live-to-planned-ids) and [Welcome renumbering](experiment-titles.md#welcome-renumbering) for older dialogue notes. Voss’s Berkeley mnemonic moved from 0.07 to 1.02 and then to 1.04. The old [Pion lesson](../src/nucleus/story/chapter-0/en/pion.md) remains unassigned. It teaches `A -> B`, while the current 0.04 asks for `B -> A`.

## Change one instruction

In [0.01.md](../src/nucleus/story/chapter-0/en/0.01.md), look for the following passage.

```markdown
## place-rho

Drag **Rho** from the drawer onto the **workbench**.
```

Edit the sentence, keeping `## place-rho` in place. The words after `##` identify the passage in every language. The single `#` at the top is the displayed title. Use plain text for titles, button labels, speaker names and the drop target. Quests, dialogue, prompts, discoveries and the Guide accept **bold**, *italics*, and inline particle notation. Leave a blank line between paragraphs. Each heading must be unique within its file.

### Particle notation in the story

Write particle formulas inside backticks using the same logic notation as the samples and targets in [chapter-0.txt](../src/nucleus/campaign/chapter-0.txt). [notation.ts](../src/nucleus/story/notation.ts) parses each backtick formula via `fitch-js` and renders it consistently with species names (`A` = Rho, `B` = Delta, `C` = Sigma, `D` = Tau, `E` = Lambda), inline operator SVGs, superscripts and stacked gold shell underlines.

| Structure | Write in Markdown | Renders as |
| --- | --- | --- |
| Atom | `` `A` `` | **Rho** |
| Bond (`&`) | `` `A & B` `` | **Rho** + interlocking rings SVG + **Delta** |
| Superposition (`\|`) | `` `A \| B` `` | **Rho** + open ring SVG + **Delta** |
| Resonance (`->`) | `` `A -> B` `` | **Rho<sup>Delta</sup>** |
| Symmetry (`<->`) | `` `A <-> B` `` | **Rho** + figure-eight SVG + **Delta** |
| Inversion shells (`~`, `~~`) | `` `~A` ``, `` `~~A` `` | **<u>Rho</u>**, **<u><u>Rho</u></u>** (stacked gold underlines) |
| Compound nucleus | `` `(A & B) -> C` `` | **(Rho ⚭ Delta)<sup>Sigma</sup>** (parentheses added automatically) |

In TypeScript UI code, call `renderParticle(formula)` from [notation.ts](../src/nucleus/story/notation.ts) with either an infix formula (`'B -> (A & B)'`) or an internal postfix `Formula` key (`'BAB&>'`) to get the exact same `<span class="p-expr">` node.

The six intro passages follow the camera shots in this order — `letter`, `signed`, `scan`, `offer`, `beam`, `planet`. The signature labels are separate. Keep the narrator's first paragraph under `signed` short so the signatures can speak for themselves.

## Move or add a line

Ink calls a section for a lesson a *knot*. The *stitches* inside it are moments the game recognizes. Each numbered knot reads the matching Markdown file. These examples come from [The Synth in Welcome](../src/nucleus/story/chapter-0/triggers.ink) and [Recirculation in Physical Science](../src/nucleus/story/chapter-1/triggers.ink).

```ink
=== lesson_0_01 ===
= entry
welcome # Fuller
open-synth # AI
-> DONE

= synth_opened
synth-purpose # Fuller
synth-drafts # Fuller
place-rho # AI
-> DONE

= rho_placed
draft # Fuller
-> DONE

=== lesson_1_01 ===
= sample_ready
voss-intro # Voss
live-sample # Voss
load # AI
-> DONE
```

When the Synth opens, Fuller gets two short panels. Then the AI gives the player a single action. When Rho lands, Fuller says the passage under `## draft` and **0.01 · The Synth** ends on the workbench. **Next** starts **0.02 · The Collider**. Voss supervises loading and unloading Rho with Run disabled. His question about low G and queasiness opens **1.01 · Recirculation**.

To add a reply from Voss before The Synth ends, add `## reply` and his line to `0.01.md`, then insert `reply # Voss` below `draft # Fuller`. To move that line into the chamber, move the passage to `1.01.md` and its Ink line to `= sample_ready` in `lesson_1_01`.

- Use `# Fuller` and `# Voss` in the order they speak. Use at most one `# AI` instruction per scene. End each stitch with `-> DONE`.
- Scientist dialogue plays once per experiment attempt. Skipping it leaves the instruction visible. Returning to an unfinished step restores the prompt.
- Reordering the stitches in the file leaves their timing intact. Move a line between stitches to change when it plays.

| Trigger | When it plays |
| --- | --- |
| `entry` | In 0.00, Fuller introduces herself and points out the Transponder. In 0.01 she introduces the Synth. In 0.02 Voss starts the safety check. |
| `map_opened` | In 0.00, opening the Transponder completes Orientation. Fuller explains the sectors and **Next Assignment**, then directs the player to The Synth. |
| `synth_selected` | Opening the **0.01 · The Synth** card during Orientation prompts Fuller’s final line before the player enters the Lab. |
| `synth_opened` | The first workbench opens with just Rho in the drawer. |
| `rho_placed` | Rho lands on the workbench. A missed drop keeps the current instruction. |
| `sample_ready` | In 1.01 and 1.02 the track is empty and the samples are available. |
| `sample_loaded` | The player loads Rho in 0.02 or 1.01, or either starting sample in 1.02. |
| `safety_complete` | The player unloads Rho in 0.02 and Voss closes the safety check. |
| `pair_loaded` | In 1.02 Rho and Delta are both on the track, in either order. |
| `wrong_sample` | In 1.01 or 1.02 the player loads an unexpected sample or a duplicate. |
| `boom_ready` | BOOM finishes drawing the beams. In 1.01 the scientists introduce the detector. In 5.02 they explain the readings from the empty chamber. In 5.05 they notice the black sphere. |
| `rho2` | The player inspects Rho-2 in BOOM in 1.01. |
| `bonds_ready` | In 1.02 BOOM shows the two Bonds from the collision of Rho and Delta. |
| `target_hovered` | In 1.02 the pointer is over Zeinnium in BOOM. Moving away restores the comparison prompt. |
| `pion` | The player inspects Pion in the chamber in 1.04. |
| `virtual_delta` | In 5.02 the player inspects the flickering Delta before extraction. |
| `track_opened` | In 5.02 the player opens EXP-1 with a virtual Delta. |
| `bond_ready` | In 5.02 Zeinnium is available beside the virtual Delta. |
| `wormhole_ready` | In 5.02 running Zeinnium alone reveals the central wormhole. |
| `wormhole_selected` | The player inspects the Resonance before choosing **Extract ↑ EXP-0**. |
| `track_return` | Fuller comments on the return in 5.02. In 5.10 the outer return finishes the nested experiment. In 5.04 Gamma earns Echo symmetry. |
| `virtual_sigma` | In 5.03 the player has produced Sigma on a branch and needs it at home. |
| `singularity_entered` | The player opens the black sphere in 5.05. The first empty run on EXP-0 in this lesson unlocks the Singularity. |
| `law_inspected` | The first time the player zooms into a law in 5.05. |
| `law_injected` | The first time the player fills the law in 5.05. |

### Contextual guidance

Put conditions for hints and scenes in the chapter’s `guidance.ink`. Include each new chapter file in [guidance.ink](../src/nucleus/story/guidance.ink). Name a knot after its experiment, replacing the dot with an underscore. For example, [guide_5_10](../src/nucleus/story/chapter-5/guidance.ink) checks the assumptions on two nested tracks.

[lessons.ts](../src/nucleus/ui/lessons.ts) sends the current state to the matching stitch. Use `stage` for chamber prompts, `inspect` for particle inspection, `ready`, `hover` and `reading` for BOOM, `draft` for the Synth and `complete` for the ending. On a return, `move` describes the track that just closed. The following `stage` describes its parent. Omit stitches that need no guidance.

- A plain line names a Markdown heading in the experiment. Add `# once` to show it once per playthrough. [1.01](../src/nucleus/story/chapter-1/guidance.ink) shows `boom-intro` once alongside `boom-inspect`.
- Add `# scene` to play a stitch from the lesson’s `triggers.ink`. Keep the spoken text in Markdown.
- Query inventory with `holds(key)`, visible outcomes with `offers(key)` and a child track’s code with `child(key)`. These use the internal formula keys, such as `AB&` for a Bond.
- The optional `preview` stitch supplies an inspectable solo result while a reaction is locked. Give the formula in campaign notation and tag it with the rule ID. A preview cannot be extracted or recorded as a proof step.

### Alternate universes

Check [Chapter 5’s experiment order](../src/nucleus/campaign/chapter-5.txt) and [Ink cues](../src/nucleus/story/chapter-5/triggers.ink) when editing the branch lessons.

- **5.01** opens the first branch for a relay. In **5.02**, an optional experiment, the player opens EXP-1 with Delta, forms a Bond there and returns a Resonance to EXP-0. Switching tracks only changes the view. Extraction through the wormhole moves the result up one track.
- **5.04** earns Echo symmetry and **5.05** introduces the Singularity. [guide.json](../src/nucleus/story/shared/guide.json) holds the authored examples and walkthroughs. [guide.ts](../src/nucleus/ui/guide.ts) and [discoveries.ts](../src/nucleus/ui/discoveries.ts) display the diagrams.
- **5.03** needs the returned Resonance as a nucleus at home. **5.06** opens nested branches. The existing Sigma prompts belong to **5.10**.

Edit the [campaign rows](campaign.md#editing-experiments) to change when existing tools unlock. Adding a new kind of trigger or changing what a reaction produces requires game code.

## Translate just one scene

1. Create a language folder beside the relevant `en/` folder. Use [chapter-0](../src/nucleus/story/chapter-0) for the first lessons, [intro](../src/nucleus/story/intro) for the letter and [shared](../src/nucleus/story/shared) for common prompts.
2. Use the same filenames and `##` keys. Translate the title and prose. You can start with just one passage in `src/nucleus/story/chapter-0/es/0.01.md`.
3. Keep placeholders like `{{track}}` and `{{destination}}` intact. Put them wherever the sentence needs them. Keep the shared Ink file and its speaker tags unchanged.
4. With `npm run dev` running, open [the chamber in Mexican Spanish](http://localhost:5173/?view=chamber&lang=es-MX). The game looks for each passage in `es-MX`, then `es`, then `en`. Omit any untranslated passage.
5. Switch back with [lang=en](http://localhost:5173/?view=chamber&lang=en). The tab remembers the override for the session. With no override the game uses the browser language.

To replay the opening letter and flight, open the Transponder and select **Archive → Arrival**. Finishing or skipping returns you to the map and preserves your assignment. You can also select **Read letter** in the **Guide** during **The Synth**, **The Collider** or **Recirculation**. Use **Restart** in **The Synth** to replay the first drag or in **Recirculation** to replay the accelerator lesson. Each restarts only the selected assignment.

## Voice and terminology

- Use the [master law names](laws.md) for reactions, shortcuts and stars. Keep the formal terms in the design notes.
- Write **Gammatomics**. Say “in the Synth” when referring to the instrument and “Press **Synth**” for its button.
- The physicist narrates the introduction. After the flight, only Fuller, Voss and the Guide speak.
- Magda Fuller is a meticulous theoretical physicist. Let her notice the detail that determines what the result means. Donovan Voss is an experimentalist. Give him something he wants to try.
- Give the AI one action at a time. Wait for a visible result before asking for the next action.
- A **draft** is what you work on in the Synth. A **sample** is available to run in the chamber. Keep that distinction even where the Tesseract lets the player turn a draft into a result.
- Where natural, a physical name can share initials with its logic counterpart in *forall x*, such as Recirculation for Reiteration.

## Frameworks

[Ink's runtime guide](https://github.com/inkle/ink/blob/master/Documentation/RunningYourInk.md#marking-up-your-ink-content-with-tags) describes how games use tags to direct presentation. Here, [inkjs](https://github.com/y-lohse/inkjs) supplies the lines and speaker tags. [Marked](https://marked.js.org/) reads the Markdown and [DOMPurify](https://github.com/cure53/DOMPurify) limits the rendered formatting. [i18next](https://www.i18next.com/principles/fallback) handles language selection, fallback and interpolation. The same passage IDs work across translations and remain independent of experiment titles and saved progress.

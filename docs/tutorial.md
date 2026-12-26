# Editing the tutorial

**To change a line, edit the Markdown.** To change who says it or when it plays, edit [triggers.ink](../src/nucleus/tutorial/triggers.ink). Each language shares that file.

| What you want to change | Where to edit |
| --- | --- |
| The offer, the narrator and the signatures | [intro.md](../src/nucleus/tutorial/en/intro.md) |
| The Synth — Fuller's welcome, the first drag and the lesson ending | [0.01.md](../src/nucleus/tutorial/en/0.01.md) |
| First light — Voss's live sample, the first run and BOOM | [0.02.md](../src/nucleus/tutorial/en/0.02.md) |
| Other experiments, their titles, objectives, hints, walkthroughs and discoveries | [One file per experiment](../src/nucleus/tutorial/en), starting with [0.03.md](../src/nucleus/tutorial/en/0.03.md) |
| Track navigation, the control experiment and the first wormhole return | [0.09.md](../src/nucleus/tutorial/en/0.09.md), [0.10.md](../src/nucleus/tutorial/en/0.10.md), [0.11.md](../src/nucleus/tutorial/en/0.11.md) |
| Track labels, route checklist and final target label | [tracks.md](../src/nucleus/tutorial/en/tracks.md) |
| Speaker names, extraction and return button labels, shared prompts and Voss's first reaction to the Tesseract | [common.md](../src/nucleus/tutorial/en/common.md) |
| Reference sections in the Guide | [guide.md](../src/nucleus/tutorial/en/guide.md) |

## Change one instruction

In [0.01.md](../src/nucleus/tutorial/en/0.01.md), look for the following passage.

```markdown
## place-rho

Drag **Rho** from the drawer onto the **workbench**.
```

Edit the sentence, keeping `## place-rho` in place. The words after `##` identify the passage in every language. The single `#` at the top is the displayed title. Use plain text for titles, button labels, speaker names and the drop target. Quests, dialogue, prompts, discoveries and the Guide accept **bold**, *italics*, and inline particle notation. Leave a blank line between paragraphs. Each heading must be unique within its file.

### Particle notation in tutorials

Write particle formulas inside backticks using standard logic notation—the same syntax used in [chapter-0.txt](../src/nucleus/campaign/chapter-0.txt). [notation.ts](../src/nucleus/tutorial/notation.ts) parses each backtick formula via `fitch-js` and renders it consistently with species names (`A` = Rho, `B` = Delta, `C` = Sigma, `D` = Tau, `E` = Lambda), inline operator SVGs, superscripts and stacked gold shell underlines:

| Structure | Write in Markdown | Renders as |
| --- | --- | --- |
| Atom | `` `A` `` | **Rho** |
| Bond (`&`) | `` `A & B` `` | **Rho** + interlocking rings SVG + **Delta** |
| Superposition (`\|`) | `` `A \| B` `` | **Rho** + open ring SVG + **Delta** |
| Resonance (`->`) | `` `A -> B` `` | **Rho<sup>Delta</sup>** |
| Equivalence (`<->`) | `` `A <-> B` `` | **Rho** + triple-bar SVG + **Delta** |
| Inversion shells (`~`, `~~`) | `` `~A` ``, `` `~~A` `` | **<u>Rho</u>**, **<u><u>Rho</u></u>** (stacked gold underlines) |
| Compound nucleus | `` `(A & B) -> C` `` | **(Rho ⚭ Delta)<sup>Sigma</sup>** (parentheses added automatically) |

In TypeScript UI code, call `renderParticle(formula)` from [notation.ts](../src/nucleus/tutorial/notation.ts) with either an infix formula (`'B -> (A & B)'`) or an internal postfix `Formula` key (`'BAB&>'`) to get the exact same `<span class="p-expr">` node.

The six intro passages follow the camera shots in this order — `letter`, `signed`, `scan`, `offer`, `beam`, `planet`. The signature labels are separate. Keep the narrator's first paragraph under `signed` short so the signatures can speak for themselves.

## Move or add a line

Open [triggers.ink](../src/nucleus/tutorial/triggers.ink). Ink calls a section for a lesson a *knot*. The *stitches* inside it are moments the game recognizes. Each numbered knot reads the matching Markdown file. The example shows the first lesson and the opening of the second.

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

=== lesson_0_02 ===
= sample_ready
voss-intro # Voss
live-sample # Voss
load # AI
-> DONE
```

When the Synth opens, Fuller gets two short panels. Then the AI gives the player a single action. When Rho lands, Fuller says the passage under `## draft` and **0.01 · The Synth** ends on the workbench. **Next** starts **0.02 · First light**. Voss introduces the live sample before the AI asks the player to load it.

To add a reply from Voss before the first lesson ends, add `## reply` and his line to `0.01.md`, then insert `reply # Voss` below `draft # Fuller`. To move that line into the chamber, move the passage to `0.02.md` and its Ink line to `= sample_ready` in `lesson_0_02`.

- Use `# Fuller` and `# Voss` in the order they speak. Use at most one `# AI` instruction per scene. End each stitch with `-> DONE`.
- Scientist dialogue plays once per experiment attempt. Skipping it leaves the instruction visible. Returning to an unfinished step restores the prompt.
- Reordering the stitches in the file leaves their timing intact. Move a line between stitches to change when it plays.

| Trigger | When it plays |
| --- | --- |
| `entry` | The lesson opens. In 0.01 only the Synth is available. |
| `synth_opened` | The first workbench opens with just Rho in the drawer. |
| `rho_placed` | Rho lands on the workbench. A missed drop keeps the current instruction. |
| `sample_ready` | In 0.02 and 0.03 the track is empty and the samples are available. |
| `sample_loaded` | The player loads Rho in 0.02 or either starting sample in 0.03. |
| `pair_loaded` | In 0.03 Rho and Delta are both on the track, in either order. |
| `wrong_sample` | In 0.02 or 0.03 the player loads an unexpected sample or a duplicate. |
| `boom_ready` | BOOM finishes drawing the beams. In 0.02 the scientists introduce the detector. In 0.09 they explain the readings from the empty chamber. |
| `rho2` | The player inspects Rho-2 in BOOM in 0.02. |
| `bonds_ready` | In 0.03 BOOM shows the two Bonds from the collision of Rho and Delta. |
| `target_hovered` | In 0.03 the pointer is over Zeinnium in BOOM. Moving away restores the comparison prompt. |
| `pion` | The player inspects Pion in the chamber in 0.07. |
| `track_opened` | In 0.09 the player opens the alternate track with a virtual Delta. |
| `virtual_sigma` | In 0.10 the player recovers Sigma using the virtual Delta. |
| `original_resumed` | In 0.10 the player switches back to EXP-001 after making that Sigma. |
| `bond_ready` | In 0.11 Zeinnium is available on the track with the virtual Delta. |
| `wormhole_ready` | In 0.11 the player runs Zeinnium alone and the wormhole appears in the center of BOOM. |
| `wormhole_selected` | In 0.11 the player clicks or zooms in on the wormhole to reveal the Resonance. Fuller identifies its nucleus and satellite before the player selects **Extract ↑ EXP-001**. |
| `delivery_complete` | In 0.12 the player recovers Zeinnium using the supplied Delta and Resonance. |
| `track_return` | A return solves the experiment. In 0.14 the player brings back Gamma. |
| `common.tesseract` | The first time the player opens the Tesseract in this campaign. Use scientist lines here. |

For contextual hints, the game picks passages directly from the lesson Markdown. In [0.02.md](../src/nucleus/tutorial/en/0.02.md), `## boom-intro` gives the full name of the Branching Outcome Observation Matrix (BOOM) on the first run. The instruction under `## boom-inspect` follows it.

### Alternate universes

The [Chapter 0 assignments](../src/nucleus/chapter-0.txt) are playable. Chapters 1–8 in the [campaign proposal](campaign-proposal.md) are plans. Keep the following distinctions when editing the Chapter 0 prompts.

- **0.09** has a route checklist instead of a particle target. Opening EXP-002 is the first visit, and switching back to EXP-001 finishes the lesson. Both 0.09 and 0.10 use the cloud prompts from 0.09.
- **0.10** compares two ways to produce Sigma. The original target stays visible. A sample depends on the virtual Delta only if the player used it in the derivation. The player may also solve the experiment directly from the original samples.
- **0.11** teaches the two steps of a return. First inspect the central wormhole. Then use the button that names the receiving track. The wormhole draws in BOOM and the Resonance moves into that track’s collection. Switching tracks alone changes the view.
- **0.12** and **0.13** leave the player to apply the prediction and make another one. **0.14** earns Echo symmetry and **0.15** introduces the Singularity (with a pulsing first-time beacon and `boom_ready` dialogue beat). The diagrams and discovery links live in [chapter.ts](../src/nucleus/campaign/chapter.ts).

Game state determines what the player can do. Adding a new kind of trigger, changing what unlocks or changing a run's outcomes requires game code.

## Translate just one scene

1. Create a language folder next to [en](../src/nucleus/tutorial/en), for example `src/nucleus/tutorial/es/`.
2. Use the same filenames and `##` keys. Translate the title and prose. You can start with just one passage in `es/0.01.md`.
3. Keep placeholders like `{{track}}` and `{{destination}}` intact. Put them wherever the sentence needs them. Keep the shared Ink file and its speaker tags unchanged.
4. With `npm run dev` running, open [the chamber in Mexican Spanish](http://localhost:5173/?view=chamber&lang=es-MX). The game looks for each passage in `es-MX`, then `es`, then `en`. Omit any untranslated passage.
5. Switch back with [lang=en](http://localhost:5173/?view=chamber&lang=en). The tab remembers the override for the session. With no override the game uses the browser language.

To see the opening again, open **Guide** in **The Synth** or **First light** and select **Read letter**. Use **Restart level** in **The Synth** to replay the first drag or in **First light** to replay the accelerator lesson. Each restarts only the selected assignment. A fresh browser profile lets you review the full introduction without changing your save.

## Voice and terminology

- Write **Gammatomics**. Say “in the Synth” when referring to the instrument and “Press **Synth**” for its button.
- The physicist narrates the introduction. After the flight, only Fuller, Voss and the Tutorial AI speak.
- Magda Fuller is a meticulous theoretical physicist. Let her notice the detail that determines what the result means. Donovan Voss is an experimentalist. Give him something he wants to try.
- Give the AI one action at a time. Wait for a visible result before asking for the next action.
- A **draft** is what you work on in the Synth. A **sample** is available to run in the chamber. Keep that distinction even where the Tesseract lets the player turn a draft into a result.
- Where natural, a physical name can share initials with its logic counterpart in *forall x*, such as Recirculation for Reiteration.

## Frameworks

[Ink's runtime guide](https://github.com/inkle/ink/blob/master/Documentation/RunningYourInk.md#marking-up-your-ink-content-with-tags) describes how games use tags to direct presentation. Here, [inkjs](https://github.com/y-lohse/inkjs) supplies the lines and speaker tags. [Marked](https://marked.js.org/) reads the Markdown and [DOMPurify](https://github.com/cure53/DOMPurify) limits the rendered formatting. [i18next](https://www.i18next.com/principles/fallback) handles language selection, fallback and interpolation. The same passage IDs work across translations and remain independent of experiment titles and saved progress.

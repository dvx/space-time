# Editing the story

**To change a line, edit the Markdown.** To change who says it or when it plays, edit [triggers.ink](../src/nucleus/story/triggers.ink). Each language shares that file.

| What you want to change | Where to edit |
| --- | --- |
| The offer, the narrator and the signatures | [intro.md](../src/nucleus/story/en/intro.md) |
| The Synth — Fuller's welcome, the first drag and the lesson ending | [0.01.md](../src/nucleus/story/en/0.01.md) |
| First light — Voss's live sample, the first run and BOOM | [0.02.md](../src/nucleus/story/en/0.02.md) |
| Other experiments, their titles, objectives, hints, walkthroughs and discoveries | [One file per experiment](../src/nucleus/story/en), starting with [0.03.md](../src/nucleus/story/en/0.03.md) |
| The empty chamber, relay and first use of the returned Resonance | [0.09.md](../src/nucleus/story/en/0.09.md), [0.10.md](../src/nucleus/story/en/0.10.md), [0.11.md](../src/nucleus/story/en/0.11.md) |
| Track labels, route checklist and final target label | [tracks.md](../src/nucleus/story/en/tracks.md) |
| Speaker names, extraction and return button labels and shared prompts | [common.md](../src/nucleus/story/en/common.md) |
| Reaction, shortcut and star names | [laws.md](../src/nucleus/story/en/laws.md) using the [approved names](laws.md) |
| Development preview titles without a law name | [preview.md](../src/nucleus/story/en/preview.md) |
| Challenge limits in the picker, Guide and target | [restrictions.md](../src/nucleus/story/en/restrictions.md) |
| Reference sections in the Guide | [guide.md](../src/nucleus/story/en/guide.md) |

### Campaign numbering

Use live IDs for script edits. In the [proposal](campaign.md#live-to-planned-ids), the relay from live 0.10 opens CD at 5.01. The virtual Delta experiment from live 0.09 moves intact to 5.02. Its application in live 0.11 follows at 5.03. The old dialogue notes use earlier IDs.

## Change one instruction

In [0.01.md](../src/nucleus/story/en/0.01.md), look for the following passage.

```markdown
## place-rho

Drag **Rho** from the drawer onto the **workbench**.
```

Edit the sentence, keeping `## place-rho` in place. The words after `##` identify the passage in every language. The single `#` at the top is the displayed title. Use plain text for titles, button labels, speaker names and the drop target. Quests, dialogue, prompts, discoveries and the Guide accept **bold**, *italics*, and inline particle notation. Leave a blank line between paragraphs. Each heading must be unique within its file.

### Particle notation in the story

Write particle formulas inside backticks using the same logic notation as the premises and targets in [chapters.ts](../src/nucleus/campaign/chapters.ts). [notation.ts](../src/nucleus/story/notation.ts) parses each backtick formula via `fitch-js` and renders it consistently with species names (`A` = Rho, `B` = Delta, `C` = Sigma, `D` = Tau, `E` = Lambda), inline operator SVGs, superscripts and stacked gold shell underlines.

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

Open [triggers.ink](../src/nucleus/story/triggers.ink). Ink calls a section for a lesson a *knot*. The *stitches* inside it are moments the game recognizes. Each numbered knot reads the matching Markdown file. The example shows the first lesson and the opening of the second.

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
| `virtual_delta` | In 0.09 the player inspects the flickering Delta before extraction. |
| `track_opened` | In 0.09 the player opens EXP-1 with a virtual Delta. |
| `bond_ready` | In 0.09 Zeinnium is available beside the virtual Delta. |
| `wormhole_ready` | In 0.09 running Zeinnium alone reveals the central wormhole. |
| `wormhole_selected` | The player inspects the Resonance before choosing **Extract ↑ EXP-0**. |
| `track_return` | Fuller comments on the first return in 0.09. In 0.12 the outer return finishes the nested proof. In 0.13 Gamma earns Echo symmetry. |
| `virtual_sigma` | In 0.11 the player has produced Sigma on a branch and needs it at home. |
| `singularity_entered` | The player opens the black sphere in 0.14. Completing the lesson unlocks it on other empty runs. |
| `law_inspected` | The first time the player zooms into a law in 0.14. |
| `law_injected` | The first time the player fills the law in 0.14. |

For contextual hints, the game picks passages directly from the lesson Markdown. In [0.02.md](../src/nucleus/story/en/0.02.md), `## boom-intro` gives the full name of the Branching Outcome Observation Matrix (BOOM) on the first run. The instruction under `## boom-inspect` follows it.

### Alternate universes

Use the [live experiment IDs](../src/nucleus/campaign/chapters.ts) when editing the current script. The [next campaign](campaign.md) assigns new numbers. Check the [Ink triggers](../src/nucleus/story/triggers.ink) for the exact timing of each passage.

- **0.09** opens EXP-1 with Delta, forms a Bond there and returns a Resonance to EXP-0. Switching tracks only changes the view. Extraction through the wormhole moves the result up one track.
- **0.10** chains two transfers on the branch. **0.11** needs the returned Resonance as a nucleus at home. **0.12** requires two nested returns.
- **0.13** earns Echo symmetry and **0.14** introduces the Singularity. The diagrams and discovery links live in [chapter.ts](../src/nucleus/campaign/chapter.ts).

Game state determines what the player can do. Adding a new kind of trigger, changing what unlocks or changing a run's outcomes requires game code.

## Translate just one scene

1. Create a language folder next to [en](../src/nucleus/story/en), for example `src/nucleus/story/es/`.
2. Use the same filenames and `##` keys. Translate the title and prose. You can start with just one passage in `es/0.01.md`.
3. Keep placeholders like `{{track}}` and `{{destination}}` intact. Put them wherever the sentence needs them. Keep the shared Ink file and its speaker tags unchanged.
4. With `npm run dev` running, open [the chamber in Mexican Spanish](http://localhost:5173/?view=chamber&lang=es-MX). The game looks for each passage in `es-MX`, then `es`, then `en`. Omit any untranslated passage.
5. Switch back with [lang=en](http://localhost:5173/?view=chamber&lang=en). The tab remembers the override for the session. With no override the game uses the browser language.

To see the opening again, open **Guide** in **The Synth** or **First light** and select **Read letter**. Use **Restart level** in **The Synth** to replay the first drag or in **First light** to replay the accelerator lesson. Each restarts only the selected assignment. A fresh browser profile lets you review the full introduction without changing your save.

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

# Spacetime · Propositional campaign

**Design draft for review** · [Required route](#required-route) · [Editing experiments](#editing-experiments) · [Campaign map](#campaign-map) · [Story and interludes](#story-and-interludes) · [Symmetry](#symmetry-in-the-chamber) · [Progression](#progression) · [Practice](#early-practice) · [Live passages](#live-to-planned-ids) · [Sources](#curriculum-sources) · [Unlocks](unlocks.md#unlock-order)

A Berkeley physicist accepts a post at Gammatomics. Voss trained you. Fuller has never met you. Why did she sign the offer herself?

## Required route

Read the required rows of each chapter in table order. IDs are references. The **Position** column below counts required experiments, including both tours and the Synth lesson. It excludes side work and scenes. Main completion is **9.09**.

| Chapter | Position | What the player can do by the end | Required | Practice | Challenges |
| --- | ---: | --- | ---: | ---: | ---: |
| [0 · Welcome](#0--tutorial) | 1–3 | Navigate the map, make a draft and load and unload a sample. | 3 | 4 | 0 |
| [1 · Physical Science](#1--inference-rules) | 4–10 | Run solo, extract a collision product and combine MP and MT without prompts. | 7 | 1 | 1 |
| [2 · Bonds](#2--conjunction) | 11–14 | Separate, reverse and duplicate parts. Build a complete input for MP. | 4 | 4 | 3 |
| [3 · Superpositions](#3--disjunction) | 15–20 | Add either arm, allow both to hold and eliminate an arm with evidence. | 6 | 3 | 3 |
| [4 · Resonances](#4--implication) | 21–24 | Match compound inputs and follow a relay forward or reason backward from a negation. | 4 | 4 | 2 |
| [5 · Virtual Particles](#5--conditional-derivation) | 25–30 | Open a branch, return a conditional, use a star and close nested branches. | 6 | 13 | 5 |
| [6 · Annihilation](#6--indirect-derivation) | 31–35 | Discharge an assumption by contradiction, practice double negation on the parent track and use ID inside CD. | 5 | 6 | 4 |
| [7 · Symmetries](#7--biconditional-derivation) | 36–41 | Extract one direction and prove both directions on sibling branches. | 6 | 3 | 5 |
| [8 · The observing posts](#8--proof-by-cases-and-equivalences) | 42–48 | Construct two cases with a common conclusion and prove De Morgan I. | 7 | 7 | 7 |
| [9 · The night watch](#9--classical-implication) | 49–54 | Convert material implication both ways and derive Peirce’s Law. | 6 | 3 | 3 |
| **Total** | **1–54** | **135 experiments. Nine required stars, one practice star and five challenge stars.** | **54** | **48** | **33** |

**Pacing.** Move straight from The Collider (0.02) to the first run in Recirculation (1.01). Keep the interlude between 4.06 and 5.01 short enough to hold the relay in mind. Echo symmetry is the 26th required experiment. The Singularity becomes available in the 27th. Keep those two together. Review the time to both discoveries during playtesting.

## Editing experiments

Open the chapter’s text file in [campaign](../src/nucleus/campaign/), from [chapter-0.txt](../src/nucleus/campaign/chapter-0.txt) through [chapter-9.txt](../src/nucleus/campaign/chapter-9.txt). Add one row under `# Required`, `# Practice` or `# Challenges`. Keep required rows in play order. Use the same ID in the [story files](story.md#campaign-numbering).

Each row has three semicolon-separated fields for the ID, starting samples and target. Separate samples with commas. Leave the middle field empty for an empty start. For a map tour, also leave the target empty. Append each optional setting in its own field. These rows come from [Chapter 5](../src/nucleus/campaign/chapter-5.txt).

```text
5.01 ; A -> B, B -> C ; A -> C ; teaches=cd
5.04 ;  ; A -> A ; star=t1
```

| Setting | Effect |
| --- | --- |
| `teaches=cd` | Enables a basic reaction or track control during the lesson. Here it opens the white cloud and wormhole. |
| `star=t1` | Awards a Singularity star on completion. Here the player earns Echo symmetry. |
| `shortcut=reverseBond` | Awards a BOOM shortcut on completion. Here the player earns solo Bond reversal. |
| `lesson=map` | Opening the Transponder completes the active lesson. |
| `lesson=place` | Let the player open the Synth and place the target on the workbench. |
| `lesson=unload` | Keep Run disabled. Complete the safety check when the player unloads the target sample. |
| `lesson=save` | Open the Synth and require the player to save the target. |
| `capacity=1` | Limits the accelerator to one sample until first completion. The usual capacity is two. |
| `exclude=cd,id,stars` | Removes named tools for a challenge. Use `stars` for the entire Singularity catalogue. |
| `only=mp,t2,t4,t23` | Keeps only the listed tools from the player’s available set. Use either `only` or `exclude` on a challenge. |
| `after=5.01` | Opens practice after the named required experiment in this chapter. Otherwise practice opens at chapter completion. |
| `requires=8.08, 8.09` | Adds prerequisites to practice or a challenge. The player must complete every listed experiment as well as meet the opening condition. |

The [reader](../src/nucleus/campaign/levels.ts) loads the rows. [Lesson rules](../src/nucleus/campaign/tour.ts) define what completes each tutorial. [Progress](../src/nucleus/campaign/progress.ts) tracks saves and earned tools. The [challenge filter](../src/nucleus/campaign/restrictions.ts) applies limits on every visit, including replays and development unlocks. Put the matching explanation in [restrictions.md](../src/nucleus/story/shared/en/restrictions.md).

For each new row, create `story/chapter-N/en/ID.md` for the [experiment title and prose](story.md#experiment-titles). Leave it empty to use the law name for a silent puzzle. Keep [lesson cues](story.md#contextual-guidance) and author notes in the chapter’s Ink files.

## Campaign map

Starting or restarting **Orientation** plays the letter and flight, then opens Quarters. Continue skips the opening. Opening the Transponder completes Orientation. On the first visit to **Welcome**, Orientation is green, The Synth is orange with a white border and The Collider is locked. Select **Enter** on The Synth to reach the Lab.

The unnumbered **Quarters** card beside Sector Zero stays available on every track. Select it to zoom in, then select **Enter** to go home. A visit preserves the current assignment and staged particles. Once the Lab has powered up, the Synth is also available in Quarters.

- **Station.** Numbered sectors follow the ring clockwise. The selected sector lights up gold. Locked sectors appear dim gray until selected and can still be browsed. Red hazard bays are sealed scenery. Chapter completion counts required work only.
- **Entry.** The Map key opens the Transponder from Quarters or the Lab. Press it again to close from either the overview or inspection. The title screen's standalone Particle Synth shares saved drafts with the campaign and keeps the Map key disabled.
- **Location.** The readout names the loaded puzzle, including replays and side assignments, or shows `-.-- QUARTERS` at home. A copy of the loaded card expands and fades behind it. Browsing never moves this marker.
- **Progress Report.** Above Gammatomics, show progress bars for Main, Research and Challenge across all sectors. Each finished puzzle counts once, including during replays. Reserve the window frame for the Archive.
- **Next assignment.** The heading shows the assignment’s sector in Japanese on the right. Click the white puzzle row below it to inspect the first unfinished Main puzzle from any sector or track. Its card uses the same orange as other Ready cards, with a white border over the connectors. If you're playing that puzzle, the card also pulses. Replace the link with **Main complete** when the last Main puzzle is done.
- **Archive.** Select **Arrival** below Gammatomics to replay the opening letter and flight. Finishing or skipping returns to the same sector, track and zoom without changing the active assignment. The two grey **Classified** rows are static decoration.
- **Tracks.** Main follows the required route clockwise from the chapter name. Research and Challenge branch from the center and group experiments beside their prerequisites. The chapter files use `# Practice` for Research.
- **Connections.** Solid amber leads indicate playable experiments. Completed experiments have green cards and moving particles on their leads. Other available cards are amber. Broken red leads indicate missing prerequisites. A red dash beside a locked card marks each missing prerequisite outside the displayed track.
- **Inspection.** Click a card or press Enter to inspect its progress, best run count, rewards, missing prerequisites and [challenge limits](unlocks.md#restricted-challenges) where applicable. Selecting a prerequisite opens its card, even on another track. The wheel or left/right arrows cycle through the displayed track. **Zoom Out** returns to that track's overview and clears the browsing highlight.
- **Attempts.** Offer **Continue** only after the player finishes a run and extracts a new result in BOOM. Loading particles, making drafts, inspecting results and extracting duplicates all leave a fresh puzzle **Ready**. **Enter** starts a Ready puzzle from scratch, resetting dialogue, hints, run count, loaded particles and any unfinished lesson draft. **Restart** asks before replacing unfinished work. Both actions preserve saved Synth drafts, best run counts and unlocks. Browsing and closing the map leaves the loaded puzzle alone.

## Story and interludes

The story column specifies what a scene contributes and when it plays. These are editorial notes. All new scenes, including the ending, are **MOCKUP COPY** pending review. There is no proposed spoken dialogue in this draft.

| Mark | Direction |
| --- | --- |
| **REUSE** | Draw from the [live passage map](#live-to-planned-ids). Keep the original speaker and cue where the action still matches. |
| **MOCKUP COPY** | Reserve the beat for new writing. Give the player the discovery before anyone interprets it. |
| **SILENT** | Leave the experiment to the player. Objective, controls and on-demand Guide help remain available. |

Give Fuller the detail that changes an interpretation. Give Voss something he can try. Keep step-by-step help with the Guide. Let the rack and target establish the assignment. Omit sample histories, victory recaps and announcements about inventory. Explain scope when a choice depends on which track holds a result.

Tie reactions to what happened on screen. If the player solves 6.04 without Annihilation, skip the reaction to the flash. Trigger story beats that advance the plot, such as the strip alignment in 9.08, on verified completion by any route.

**Eight interludes.** Give every chapter transition an interlude except 0 → 1. The opening and the coda at 9.09 stand separately. The optional 9.10 has no further story scene.

On the first completion of each chapter from 1 through 8, queue its interlude for entry into the next chapter. Keep it pending through side trips and reloads. Next, the map and resuming the campaign all enter through the same scene. Finishing or skipping it leads to the same opening assignment. Replaying a proof never repeats a chapter break.

No scene awards a tool, supplies a premise or relies on side work. The lab story below is one possible direction. Its observations are fictional. Every proof must stand on the listed premises alone.

**Opening · REUSE** — Keep the [offer, signatures and flight](../src/nucleus/story/intro/en/intro.md). Let the scale of the collider land. Save the promise of a full complement of lab assistants for later.

### Interlude player

Generalize the [Berkeley intro](../src/nucleus/ui/berkeley.ts) into a shared player. Keep the [opening letter](../src/nucleus/story/intro/en/intro.md) shared with the Guide. Plan one folder per chapter break and one for the coda under [story/interludes](../src/nucleus/story/interludes/README.md), from `01-the-keys/` through `09-the-extra-pulse/`. Keep the opening's mix of reader-paced slides, animation and timed scenes.

The player handles navigation, transitions, subtitles, audio cues, skip, resume and cleanup. Each folder owns its shots, assets and interactions. Let a scene use a single silent shot or pause for a gesture such as turning a negative. A tap on a scene prop must never also advance the slide.

Save the current scene and slide across reloads. Keep story inputs such as the greeting in **The night shift** with the campaign. A scene replay from the map returns there and leaves the original greeting, pending transitions and active proof intact.

### Interlude I · The keys

**MOCKUP COPY · After 1.08, before 2.01.** Voss leads the player down a corridor of identical doors. His badge flashes red at the last one. He tries again, rubs it on his sleeve and looks offended. The player's badge opens the door.

Inside is a lab with a view of the ring. Fuller has already unpacked the player's battered desk lamp from Berkeley. Voss waits on the threshold until the player waves him in.

### Interlude II · The night shift

**MOCKUP COPY · After 2.05, before 3.01a.** Over a late lunch, Voss takes the player to the survey gallery. A maintenance crew is working its way around the planetary ring. On the dark side, the only way to pick them out by eye is to watch for their lamp.

Voss hands over the signal key. Let the player tap out a greeting. After a pause the tiny light across the valley gives the taps back, then adds one. Voss waves with his sandwich. The lamp recorder draws two rows of pulses on a moving paper strip. Fuller dates it and pins it above the kettle. Leave the extra pulse visible.

### Interlude III · Return address

**MOCKUP COPY · After 3.04, before 4.01.** Two maintenance reports arrive in the same tube. Each station insists it sent the calibration pulse. Voss has pencilled a question mark against both signatures.

Let the player turn the slips over. The second dispatch carries the first station’s receipt number in its reply box. A pulse went out and a reply came back. The office filed both under the names of the two stations, in alphabetical order. Fuller draws a small arrow on each sleeve. Voss quietly rubs out the question marks.

### Interlude IV · Long exposure

**MOCKUP COPY · After 4.06, before 5.01.** One silent shot. The two relay housings are reflected in the survey gallery window. Voss winds the camera, opens the shutter and offers the player his seat at the console. Cut back to the same view of the two devices. Leave the first empty run to Voss's invitation in 5.01.

### Interlude V · The bottom drawer

**MOCKUP COPY · After 5.08, before 6.04.** Voss has a bet riding on whether the Singularity shows up on film. He and the player hold a photographic negative against the gallery window. The lamp and the night crew are easy to find. High above the ring, a fine arc cuts through the stars.

Fuller takes a stack of older negatives from the bottom drawer. Let the player slide two over each other. The stars move with the seasons. The arc stays put on the film. A scratch in the camera back would do that. Voss goes looking for a screwdriver. Fuller puts the oldest negative back in its envelope.

### Interlude VI · A quarter turn

**MOCKUP COPY · After 6.11, before 7.01.** In the darkroom, Voss hangs two negatives to dry. Between exposures he turned the camera a quarter turn about its lens. He puts a fingertip on a scratch by the edge of the first frame. It sits in exactly the same corner of the second.

Let the player rotate one frame until the horizon lines up. The scratches move apart. The two arcs lie exactly on top of each other. Fuller takes the envelope out of her pocket and clears a space beside the light box for a notebook.

### Interlude VII · The Berkeley control

**MOCKUP COPY · After 7.08, before 8.01.** On the desk is a copy of the player's Berkeley lab book, open to a sketch of a paired signal and a timing pulse. In the published paper, the apparatus passed a check in both directions. In the margin, the player had moved the pulse across the *whole pair* and caught two supposedly independent instruments using the same clock. The unusual grouping in 7.08 is what Fuller wanted to see the player notice.

Fuller requested the notebook through Voss. She recruited someone willing to question the agreement of two detectors. The negative in the envelope shows the same arc on a second camera. One scratched camera back can’t explain both images. The clocks printed on the frames agree to the second, but both cameras took their time from the station timer. The player sets up independently timed observing posts at opposite ends of the valley. Fuller and Voss have signed themselves in as the player’s lab assistants.

### Interlude VIII · Lights out

**MOCKUP COPY · After 8.07, before 9.01.** Either post can call a halt. Both orders now lead to the same action. The crews disconnect the station timer and shutter the survey lamps. Fuller watches through a small optical telescope. Voss stands outside with a paper star chart. The player can compare the two pencil tracings against the sky.

The arc is still there. Voss marks a star at its edge. The star goes out. He moves his pencil to the next one and waits. By the end of the scene a clean black curve has eaten its way across a familiar constellation. Nobody turns the lamps back on.

### Coda · The extra pulse

**MOCKUP COPY · On completing 9.09.** In the gallery, the planet is dark. Return to the two aligned traces. The gaps in the starlight reproduce the greeting, down to the spacing between taps. Keep the player’s rhythm through skips, replays and resume. Use a fixed crew greeting on both records only if no taps were captured.

Hold through the pause where the crew added one. A second arc answers from the opposite side of the sky. Pull back far enough to recognize the shape of the detector around the point where the two arcs meet. Kepler occupies that point. Cut before anyone names what is looking in.

Keep the origin of the arcs open for review. Peirce’s Law holds independently of these observations. The timing of the reply is the disturbing evidence. The optional 9.10 can echo the opening without resolving the mystery.

### Credits and return to the map

**Internal production note.** On the first completion of 9.09, save the win and Peirce’s Law, then queue the coda. Finishing or skipping the coda opens the mock credits. Resume the pending scene or credits after a reload. Replaying 9.09 leaves the ending available on the map. Open the credits with this title card.

> **SPACETIME**<br>
> a game by David Titarenco

Follow with asset and contributor credits, then the applicable license notices. Start with the [source list](../public/sources.txt), [interface credits](../public/licenses/UI-SOURCES.txt), [audio credits](../public/assets/audio/sources.txt), [lab audio credits](../public/assets/audio/lab/sources.txt) and [license records](../public/licenses.txt). Before release, check the list against the assets and libraries that ship, including new interlude assets, and retain the [individual notices](../public/licenses/).

Finishing or skipping the credits clears the pending ending and returns the player to the [campaign map](#campaign-map). Keep progress, discoveries and best scores intact so players can finish skipped challenges, pursue 9.10 or replay any completed experiment.

## Stars and BOOM reactions

Use the [master law names](laws.md) for player-facing copy. The formal labels and chapter headings here are for curriculum planning.

| | Star (theorem) | BOOM reaction (inference rule) |
| --- | --- | --- |
| How do I earn it? | Prove a designated formula from an empty inventory and close every assumption. | Basic rules work during their lessons. Derived shortcuts are earned by completing the designated proofs. |
| How do I use it? | Run empty, open the Singularity, choose the law and fill its variables in the Synth. | Load the matching particle or pair. BOOM automatically offers the learned products. |
| What do I extract? | A complete instance of the theorem on EXP-0. Each occurrence of a variable gets the same shape. | A consequence of the loaded samples, with their dependencies. Ordinary products stay on the current track. |
| Example | Exchange gives `(A ∧ B) → (B ∧ A)`. | Run `A ∧ B` solo and extract `B ∧ A` directly. |

**Exchange.** The star gives a conditional. To reverse a Bond with it, fill both slots and apply MP. Once the solo shortcut is unlocked, running a Bond alone also offers the reverse order.

### Symmetry in the chamber

A steady luminous field forms a figure eight in 3D. Each tall, rounded loop leaves room around one gently drifting particle. Give the two endpoints equal prominence. The outline stays in place even on inspection. Keep letters and logic symbols out of the particle.

All four connectors share the same grain, glow and subtle drift along the rim. Only a Bond has a filled interior. Each inversion adds a three-dimensional gold shell around the entire particle. Keep the particles the same size as the player changes a pair’s form. A lone particle gets a larger view.

Keep the first endpoint on the left in the default view. Swapping endpoints changes the ordered target even though either direction can be extracted. A compound endpoint occupies one loop as a unit. Inverting the Symmetry wraps both loops in a single shell.

Right-click any pair in the Synth to change its form. When the endpoints differ, **Swap** appears first, separated from the four form choices. Swapping a Resonance reverses the draft. It grants no proof of the reverse direction.

Use the same form in the Synth, target preview, chamber and BOOM. Drafting opens in 0.01. Solo extraction opens in 7.01 and collision formation in 7.03. A Bond of two reversed Resonances remains a distinct product.

## Progression

**Main route.** Start with 0.00. Opening the Transponder completes 0.00 and unlocks 0.01. From 0.01 onward, open one new required experiment at a time, following table order even where IDs run backward (5.05 precedes 5.03). Completing all required experiments in a chapter opens the next chapter and makes the finished chapter’s challenges available. Apply [additional prerequisites](#side-experiment-prerequisites) only to side work.

**Resuming the campaign.** Title-screen **Continue** and campaign reloads open the same first unfinished Main assignment shown under **Next Assignment**. Ready labs start fresh. This takes priority over Quarters, Research, Challenge and replays. Once Main is complete, return to Quarters if the player left from there. Otherwise resume the last selected attempt if it has unfinished work, or open the Transponder.

**Side trips.** Offer unlocked practice on request or after a stall. Save each experiment’s work separately, including open tracks. On the Transponder, **Continue** resumes the selected attempt, including replays. Finishing side work offers a direct return to the main route, including any pending interlude. Keep replays and unfinished side work accessible in their own chapters.

**Reading the tables.** In `A, A → B ⊢ B`, the left side gives the premises and the right side the target on EXP-0. A bare `⊢` has no premises. Use at most three distinct roots per task. Repetition is allowed. A draft fills a slot. Only a premise or a verified result counts as evidence. An absent sample tells us nothing about its inversion.

**Solutions.** Each proof experiment has one target on EXP-0. Any verified proof using available tools wins, on the first attempt or a replay. Only [two designated challenges](unlocks.md#restricted-challenges) limit earned tools. The routes below are examples for designers and Guide walkthroughs. Keep formal notation out of the particle art and hide loading instructions at checkpoints.

**Combining results.** In 5.R2 the target is a Bond of two Resonances. In 7.R1 and 8.R1 it is a Symmetry. Each experiment has one target and needs no separate progress counter for its two halves.

### Early practice

The following practice opens immediately after its listed required experiment. All other practice opens at chapter completion. Apply any [additional prerequisites](#side-experiment-prerequisites) in either case.

| After | Practice | Purpose |
| --- | --- | --- |
| 0.01 | 0.04–0.07 | Explore the full drafting table after placing Rho. |
| 1.06 | 1.07 | Add two shells for MT. |
| 2.01 | 2.03 | Extract a nested component. |
| 2.02 | 2.06, 2.04 | Transform one component or regroup the Bond. |
| 3.03a | 3.B4 | Remove both shells, eliminate an arm and add a new one. |
| 3.03b | 3.05, 3.B1 | Use a surviving arm before combining two survivors. |
| 4.01 | 4.02, 4.03 | Chain MT or MP through a compound. |
| 4.04 | 4.05a, 4.B1 | Rehearse a chain. |
| 5.01 | 5.02, 5.B1, 5.B3 | Practice one branch. Offer 5.02 if the player stalls on 5.03. |
| 5.05 | 5.B6 | Use Echo as an input. |
| 5.06 | 5.07, 5.10, 5.B2, 5.14, 5.15, 5.11 | Practice theorem substitution, nested conditionals and contraposition. |
| 6.04 | 6.02, 6.03 | Compare keeping a Bond with discharging an assumption. |
| 6.06 | 6.07a, 6.B3 | Discharge an inverted atom or compound and remove both shells. |
| 7.01 | 7.02a, 7.02b | Select a direction for MT or extract both directions. |
| 7.04 | 7.06 | Replace a Bond component. |
| 8.02 | 8.B1 | Apply Common return to identical cases. |
| 8.03 | 8.04 | Rehearse one half of 8.05 before earning the shortcut. |
| 9.03 | 9.04, 9.05, 9.B1 | Convert whole conditionals or work inside a larger structure. |

### Side experiment prerequisites

| Experiment | Requires |
| --- | --- |
| 2.04b | Regrouping in the first direction (2.04) |
| 5.13 | Cascade transfer (5.12) |
| 5.B5 | Resonant capture (5.B4) |
| 6.14 | Excluded middle (6.13) |
| 8.13, 8.B2 | Resolution (8.12) |
| 8.B4 | De Morgan II on a negated Bond (8.09) |
| 8.10 | Both directions of De Morgan II (8.08 and 8.09) |
| 8.B5 | Contraction (8.B1) and disjunction transfer (8.11) |
| 8.R2 | Distribution (8.R1) and Excluded middle (6.13) |
| 9.10 | Cascade transfer (5.12) |

### Replay and discovery

The first solution to 2.02 takes three runs with Separation and Bond formation. Replay it in one with the newly earned **Bond reversal**. Later, the **Exchange** star and MP provide a two-run alternative. Likewise, 8.03 earns **Superposition reversal** for subsequent runs. Keep the [star list](unlocks.md#stars-and-shortcuts) and its examples available for planning.

## 0 · Tutorial

Start with the map, then introduce the Synth and the lab controls. All four connectors and Invert are available in the Synth. In proof experiments, saving a draft never adds a live sample.

### Required experiments

| ID | Task | Action | Story cue |
| --- | --- | --- | --- |
| 0.00 | Orientation | Open the Transponder from Quarters. | Fuller alone welcomes the player and gives directions. |
| 0.01 | The Synth | Open the Synth and drag Rho onto the workbench. Complete on placement. | **REUSE** Fuller meets the player in person and introduces the workbench. |
| 0.02 | The Collider | Load Rho onto the dotted track, then drag it off. Run stays disabled. | Voss introduces the inventory and target during the safety check. |

### Optional experiments

These four assignments take place entirely in the Synth. Show the target beside the bench. **Save draft** checks the connector at every level, the order of the parts and the position of every shell. Offer the following previews on demand, including during 0.01.

| Shape | Preview | What to look for |
| --- | --- | --- |
| Bond | `A ∧ B` | Rho on the left, Delta on the right. |
| Superposition | `A ∨ B` | Rho and Delta occupy separate arms. |
| Resonance | `A → B` | Rho is the input and Delta is the output. Swap them to see the direction change, then swap back. |
| Symmetry | `A ↔ B` | One Resonance goes from Rho to Delta. The other goes from Delta to Rho. |
| Inverted Symmetry | `¬(A ↔ B)` | Invert the whole Symmetry so the shell encloses both endpoints. |

| ID | Target | What the player practices |
| --- | --- | --- |
| 0.04 | `B → A` | Match the connector and the order of the two particles. Here Delta is the input and Rho is the output. |
| 0.05 | `A ∨ ¬(B ∧ C)` | Build `B ∧ C`, wrap the whole Bond in a shell and place it on the right arm of a Superposition. |
| 0.06 | `(A ∨ B) → (B ∧ ¬A)` | Build a Superposition and a Bond using the same two particles. Invert only the Rho inside the Bond. Use the Superposition as the input and the Bond as the output. |
| 0.07 | `(A → ¬(B ∨ C)) ↔ (¬A ∧ (C → B))` | Build each half of the Symmetry separately. The left shell covers a Superposition. The right shell covers just Rho. Check the order of the inner conditional before joining the halves. |

## 1 · Inference rules

At 1.04 show the Pion label on `A → B` and let the player inspect Rho at the center and Delta in orbit before loading. At 1.05 supply positive evidence of an inversion. A missing reading would leave the input undecided.

### Required experiments

| ID | Premises ⊢ target | Intended proof and unlock | Story cue |
| --- | --- | --- | --- |
| 1.01 | `A ⊢ A` | **Recirculation.** Load Rho alone, run the chamber and extract Rho. Leave a second, double-shelled reading to inspect. | **REUSE** Voss asks about low G and queasiness before the first run. Keep the Rho-2 exchange only on inspection. |
| 1.02 | `A, B ⊢ A ∧ B` | **Bond.** Collide Rho and Delta. Choose the Bond with Rho first. | **REUSE** Start with the target. Let the two beams motivate the comparison of Bond orders. |
| 1.03 | `A ∧ B ⊢ B` | **Separation.** Run `A ∧ B` solo and extract `B`. | **REUSE** Voss wants to break the Bond. Go straight to his invitation. |
| 1.04 | `A → B, A ⊢ B` | **Modus ponens (MP).** Collide `A` with `A → B` to extract `B`. | **REUSE** Open with the Berkeley mnemonic. Save the nucleus comparison for Pion inspection. |
| 1.05 | `A → B, ¬B ⊢ ¬A` | **Modus tollens (MT).** Collide `¬B` with `A → B` to extract `¬A`. | **MOCKUP COPY** A calibration report blames Rho. The inverted output rules Rho out. Leave the actual fault open. |
| 1.06 | `¬¬A ⊢ A` | **Double negation (DN).** Run `¬¬A` solo to remove both shells. The reverse move adds two shells to `A`. | **MOCKUP COPY** On inspection, let the player count the two shells before running the sample. |
| 1.08 | `A, A → (B → C), ¬C ⊢ ¬B` | Apply MP with `A` to get `B → C`. Apply MT with `¬C` to get `¬B`. | **SILENT** |

**Chapter break** · [The keys](#interlude-i--the-keys)

### Optional experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 1.07 | `A → ¬B, B ⊢ ¬A` | Run Delta solo to extract `¬¬B`. Collide it with `A → ¬B` by MT. |

### Challenging experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 1.B1 | `A, A → B, C → ¬B ⊢ B ∧ ¬C` | Apply MP to get `B`. Use DN to get `¬¬B`, then MT to get `¬C`. Bind `B` to `¬C`. |

## 2 · Conjunction

### Required experiments

| ID | Premises ⊢ target | Intended proof and unlock | Story cue |
| --- | --- | --- | --- |
| 2.01 | `A ∧ C, A → B ⊢ B` | Extract Rho from the Bond. Apply MP with `A → B` to get Delta. | **REUSE** At entry, Voss and Fuller leave the player in charge while they get lunch. |
| 2.02 | `A ∧ B ⊢ B ∧ A` | Extract the two parts on separate runs. Collide them and choose the reverse order to earn **Bond reversal**. | **SILENT** |
| 2.07 | `A ⊢ A ∧ A` | Load Rho in both positions. Identical orders give one Bond. | **SILENT** |
| 2.05 | `A, B, (A ∧ B) → C ⊢ C` | Bind Rho and Delta in that order. Collide the whole Bond with `(A ∧ B) → C` by MP. | **SILENT** |

**Guide cue for 2.07.** If the second position stays empty, highlight the original Rho on the rack. Using one premise twice requires no second premise.

**Chapter break** · [The night shift](#interlude-ii--the-night-shift)

### Optional experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 2.03 | `(A ∧ B) ∧ C ⊢ B` | Extract `A ∧ B` from the outer Bond. Run that Bond solo and extract Delta. |
| 2.06 | `A ∧ B, A → C ⊢ C ∧ B` | Separate the Bond. Apply MP with `A → C` and bind `C` to `B`. |
| 2.04 | `(A ∧ B) ∧ C ⊢ A ∧ (B ∧ C)` | Separate both Bonds. Bind `B` to `C`, then bind `A` to `B ∧ C`. |
| 2.04b | `A ∧ (B ∧ A), ((A ∧ B) ∧ A) → C ⊢ C` | Extract `A` and `B ∧ A`. Reverse the inner Bond and bind it to `A`. Apply MP to earn **Bond shift** in both directions. |

### Challenging experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 2.B4 | `A, (A ∧ A) → B, (B ∧ A) → C ⊢ C` | Bind `A` to itself. Use MP to obtain `B`, then bind `B` to `A` and use MP again. |
| 2.B5 | `A ∧ B, C → ¬(B ∧ A) ⊢ ¬C` | Reverse the Bond. Apply DN to the whole result, then use `¬¬(B ∧ A)` for MT. |
| 2.B2 | `A ∧ (A → B), (B ∧ (A → B)) → C ⊢ C` | Extract `A` and `A → B`. Use MP to obtain `B`, bind it to the same `A → B` and apply MP. |

## 3 · Disjunction

A Superposition means at least one arm holds. Both can hold. Drafting the other arm does not establish it, and a solo run cannot select an arbitrary arm.

### Required experiments

| ID | Premises ⊢ target | Intended proof and unlock | Story cue |
| --- | --- | --- | --- |
| 3.01a | `A ⊢ A ∨ B` | **Addition.** Run Rho solo and draft Delta on the right. | **MOCKUP COPY** Voss tries an empty arm in the Synth. The draft makes the Superposition available without establishing Delta on its own. |
| 3.01b | `A ⊢ C ∨ (A ∨ B)` | Add Delta on the right. Run the whole result and add Sigma on the left. | **SILENT** |
| 3.02 | `A ∧ B ⊢ (A ∧ B) ∧ (A ∨ B)` | Separate one part. Use Addition to build `A ∨ B`. Bind the intact Bond to the Superposition. | **MOCKUP COPY** Let Fuller inspect both halves of the target together. Both readings can hold at once. |
| 3.03a | `A ∨ B, ¬A ⊢ B` | **Disjunctive syllogism (DS).** Collide `A ∨ B` with `¬A` to extract Delta. | **MOCKUP COPY** Fuller lets the player rule out one arm of a fork using an inverted sample. |
| 3.03b | `A ∨ B, ¬B ⊢ A` | Collide `¬B` with `A ∨ B` to eliminate the right arm and extract Rho. | **SILENT** |
| 3.04 | `A ∨ B, B ∨ C, ¬B ⊢ A ∧ C` | Apply DS with `¬B` to each Superposition. Bind the surviving `A` and `C` in that order. | **MOCKUP COPY** Voss has two unresolved readings. One exclusion settles both. Leave the loading order to the player. |

**Chapter break** · [Return address](#interlude-iii--return-address)

### Optional experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 3.B4 | `¬¬(A ∨ B), ¬A ⊢ B ∨ C` | Remove both shells to get `A ∨ B`. Use DS with `¬A` to extract `B`, then add `C` on the right. |
| 3.05 | `A ∨ B, ¬A, B → C ⊢ C` | Apply DS with `¬A` to get Delta. Use Delta with `B → C` to get Sigma. |
| 3.B1 | `A ∨ (B ∨ C), ¬A ∧ ¬B ⊢ C` | Separate `¬A` and `¬B`. Eliminate `A` to get `B ∨ C`, then eliminate `B` to get `C`. |

### Challenging experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 3.B2 | `A ∧ (B ∨ C), A → ¬C ⊢ B ∨ ¬A` | Separate the Bond. MP gives `¬C`, so DS yields `B`. Add `¬A` on the right. |
| 3.B3 | `A ∨ B, B → C, ¬C ⊢ (A ∨ C) ∧ ¬B` | Apply MT with `¬C` to get `¬B`. DS gives `A`. Add `C` on the right and bind `A ∨ C` to `¬B`. |
| 3.B5 | `A, (A ∨ B) → ¬C, B ∨ C ⊢ B` | Add `B` to `A` on the right. Use MP to get `¬C`, then DS with `B ∨ C` to obtain `B`. |

## 4 · Implication

### Required experiments

| ID | Premises ⊢ target | Intended proof and unlock | Story cue |
| --- | --- | --- | --- |
| 4.01 | `A → B, B → A, A ⊢ B` | Choose the conditional whose input matches Rho. Collide `A` with `A → B` and extract Delta by MP. | **MOCKUP COPY** Two lab records list the same endpoints in opposite orders. Voss wants to know which device accepts Rho. |
| 4.04 | `A ∨ B, (A ∨ B) → (A → C), ¬C ⊢ ¬A` | Use the whole Superposition as the input to MP to get `A → C`. Apply MT with `¬C` to get `¬A`. | **SILENT** |
| 4.05 | `A → B, B → C, ¬C ⊢ ¬A` | Apply MT to `B → C` with `¬C`. Use the resulting `¬B` with `A → B` to get `¬A`. | **SILENT** |
| 4.06 | `A → B, B → C, A ⊢ C` | Apply MP to `A → B` with Rho. Use the resulting Delta with `B → C` to get Sigma. | **SILENT** |

**Chapter break** · [Long exposure](#interlude-iv--long-exposure)

### Optional experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 4.02 | `A → (B ∧ C), C → A, ¬(B ∧ C) ⊢ ¬C` | Apply MT to the whole negated Bond to get `¬A`. Apply MT again with `C → A`. |
| 4.03 | `C, C → (A → B), (A → B) → B ⊢ B` | Apply MP with `C`, then use the entire `A → B` as the input to the next MP. |
| 4.05a | `A → ¬B, B → C, B ⊢ ¬A ∧ C` | Add two shells to `B` and use MT to get `¬A`. Use plain `B` with `B → C` to get `C`. Bind the results. |
| 4.B1 | `A, B, (A ∧ B) → (B → C) ⊢ C` | Bind `A` and `B`. Apply MP with the Bond to get `B → C`, then with `B` to get `C`. |

### Challenging experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 4.B2 | `(A → B) → C, A → B, C → ¬B ⊢ ¬A` | Apply MP with `A → B` to get `C`. Apply MP again to get `¬B`, then MT with `A → B` to get `¬A`. |
| 4.B3 | `A ∨ B, ¬A, B → ((A ∨ B) → C) ⊢ C` | DS gives `B`. Use MP to obtain `(A ∨ B) → C`, then use the original Superposition with MP. |

## 5 · Conditional derivation

**Conditional derivation (CD).** Assume `X` on a temporary track. Derive `Y` there, run it solo and return `X → Y` through the wormhole. Each return closes one track. The parent’s samples are available on the branch. Only the returned conditional crosses back by this route.

### Required experiments

| ID | Premises ⊢ target | Intended proof and unlock | Story cue |
| --- | --- | --- | --- |
| 5.01 | `A → B, B → C ⊢ A → C` | Open the white cloud and assume Rho. Apply MP to get Delta, then Sigma. Run Sigma solo and use the central wormhole to return `A → C` to EXP-0. | **REUSE** Keep the offer-letter dare, the first cloud and the wormhole discovery. Cue the Guide for Rho and the relay. |
| 5.04 | `⊢ A → A` | Assume Rho. Run it solo and return it through the wormhole to prove `A → A`. Earn **Echo symmetry**, the first star. | **REUSE** On return, give Fuller the recognition of a universal law. |
| 5.05 | `⊢ (A ∧ B) → (A ∧ B)` | The Singularity appears beside the white cloud. Fill **Echo symmetry** with `A ∧ B` and extract the complete conditional. Returning the assumed Bond through the wormhole also works. | **REUSE** Play the black-hole argument when the sphere appears. Let the player decide when to touch it. |
| 5.03 | `A, (B → (A ∧ B)) → C ⊢ C` | Assume Delta and bind it to the inherited Rho in the order `A ∧ B`. Return `B → (A ∧ B)` by CD. Collide that conditional with the remaining Resonance to extract Sigma. | **REUSE** Let Voss study the missing nucleus. Keep the virtual Sigma warning conditional on the player finding one. |
| 5.06 | `⊢ A → (B → A)` | Assume Rho, then Delta. Run Rho solo on the inner track to return `B → A`. Return that conditional to EXP-0 to earn **Spectator effect** (T2). | **REUSE** Move the first nested-run question here. Wait for the inner track before Voss reacts. |
| 5.08 | `⊢ (A ∧ B) → (B ∧ A)` | Assume `A ∧ B`. Run the Bond solo to obtain `B ∧ A` by **Bond reversal** and close by CD. Earn **Exchange**. | **SILENT** |

**Chapter break** · [The bottom drawer](#interlude-v--the-bottom-drawer)

### Optional experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 5.02 | `A ⊢ B → (A ∧ B)` | Assume Delta. Bind Rho and Delta, then close by CD to return `B → (A ∧ B)`. |
| 5.07 | `C, (A → C) → B ⊢ B` | Fill **Spectator effect** with `C` and `A`. Apply MP with `C` to get `A → C`, then apply MP with the second premise. |
| 5.09 | `(B ∧ A) → C ⊢ (A ∧ B) → C` | Assume `A ∧ B`. Reverse the Bond and apply MP to get `C`. Close by CD. |
| 5.10 | `(A ∧ B) → C ⊢ A → (B → C)` | Assume Rho and then Delta. Form `A ∧ B` and apply MP. Return `B → C`, then `A → (B → C)`. Earn **Exportation**. |
| 5.B2 | `A → (B → C) ⊢ (A ∧ B) → C` | Assume `A ∧ B` and separate it. Apply MP with `A` to get `B → C`, then with `B` to get `C`. Close by CD. Earn **Importation**. |
| 5.14 | `A → (B → C) ⊢ B → (A → C)` | Assume `B`, then `A`. Apply MP with `A` to get `B → C`, then with `B` to get `C`. Return `A → C`, then `B → (A → C)`. Earn **Permutation**. |
| 5.15 | `B → C ⊢ ¬C → ¬B` | Assume `¬C`, use MT with `B → C` to obtain `¬B` and close by CD. Earn the **Polarity reversal** shortcut. |
| 5.11 | `A → B ⊢ (B → C) → (A → C)` | Assume `B → C`, then assume Rho. Apply MP twice to get Sigma. Return `A → C` to the outer track, then close by CD. |
| 5.B1 | `A → B, B → C ⊢ A → (B ∧ C)` | Assume `A`. Use MP to get `B`, then `C`. Bind `B` and `C` before closing by CD. |
| 5.B3 | `A → B, A → C ⊢ A → (B ∧ C)` | Assume `A`. Apply MP to each conditional, bind `B` to `C` and close by CD. |
| 5.B6 | `(B → B) → C ⊢ C` | Fill **Echo symmetry** with `B` to get `B → B`. Use the complete conditional as the input to MP. |
| 5.13 | `B → C, C → A ⊢ B → A` | Fill **Cascade transfer** with `B`, `C`, `A` in that order. Apply MP with `B → C`, then with `C → A`. |
| 5.B5 | `B ⊢ (B → C) → C` | Fill **Resonant capture** with `B` and `C` to get `B → ((B → C) → C)`. Apply MP with `B`. |

### Challenging experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 5.12 | `⊢ (A → B) → ((B → C) → (A → C))` | Assume `A → B`, then `B → C`, then `A`. Apply MP twice to obtain `C`. Close all three assumptions by CD. Earn **Cascade transfer**. |
| 5.B4 | `⊢ A → ((A → B) → B)` | Assume `A`, then `A → B`. Apply MP to obtain `B`. Close both tracks by CD. Earn **Resonant capture**. |
| 5.16 | `⊢ (A → B) → (¬B → ¬A)` | Assume `A → B`, then `¬B`. Use MT to get `¬A` and close twice by CD. Earn the **Reverse transfer** star. |
| 5.R2 | `A → B ⊢ (A → (A ∧ B)) ∧ (A → (B ∧ A))` | Assume `A`, obtain `B` by MP and bind `A ∧ B`. Close by CD. On a sibling track assume `A` again, derive `B` there and bind `B ∧ A`. Close by CD and bind the two returns in target order on EXP-0 to earn both orders of **Absorption**. |
| 5.R3 | `A → (B → C), A → B ⊢ A → C` | Assume `A`. Derive `B → C` and `B` by MP, then use MP again to obtain `C`. Close by CD. The [Frege star](unlocks.md#future-research) would require a separate empty-inventory proof. |

## 6 · Indirect derivation

**Indirect derivation (ID).** Collide `Y` and `¬Y` on a branch and choose **Annihilation**. This closes the branch and returns the negation of its opening assumption to the parent. If you assumed `¬X`, you get `¬¬X`. Run it solo on the parent track to get `X` by double negation (1.06). Choosing a Bond instead keeps the branch open. Closing a track discharges a logical assumption. What happens to a physical universe remains an open question for the characters.

### Required experiments

| ID | Premises ⊢ target | Intended proof and unlock | Story cue |
| --- | --- | --- | --- |
| 6.04 | `A, ¬B ⊢ ¬(A → B)` | Assume `A → B`. Apply MP with `A` to get `B`. Collide `B` with `¬B` and choose **Annihilation**. The track closes and returns `¬(A → B)`. | **MOCKUP COPY** Hold on the parent track after the flash. Fuller checks which assumption closed before she will interpret the reading. |
| 6.05 | `A → B, A → ¬B ⊢ ¬A` | Assume `A`. Apply MP to both conditionals. Collide `B` with `¬B` to return `¬A`. | **SILENT** |
| 6.06 | `¬A → B, ¬A → ¬B ⊢ A` | Assume `¬A`. Apply MP to both conditionals. Collide `B` with `¬B` to return `¬¬A`. Run it solo on EXP-0 to extract `A` by DN. | **MOCKUP COPY** Voss watches the opening assumption. Wait for the player to extract Rho on EXP-0 before he reacts. |
| 6.08 | `(C ∧ A) → B, (C ∧ A) → ¬B ⊢ C → ¬A` | Assume `C`, then `A`. Form `C ∧ A` and apply MP to both conditionals. Collide `B` with `¬B` to return `¬A` to the outer track. Close by CD to get `C → ¬A`. | **SILENT** |
| 6.11 | `⊢ ¬(A ∧ ¬A)` | Assume `A ∧ ¬A`. Separate the parts and collide them to close by ID. Earn **Noncontradiction**. | **MOCKUP COPY** Fuller sets aside the proofs and asks for the original negatives. The fault could still be in the camera. |

**Chapter break** · [A quarter turn](#interlude-vi--a-quarter-turn)

### Optional experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 6.02 | `A, ¬B, A → B ⊢ B ∧ ¬B` | Apply MP to obtain `B`. Collide it with `¬B` and extract the Bond `B ∧ ¬B` on EXP-0. |
| 6.03 | `(A → B) → (B ∧ ¬B) ⊢ ¬(A → B)` | Assume `A → B`. Use MP to obtain `B ∧ ¬B`. Separate the parts and collide them to return `¬(A → B)` by ID. |
| 6.07a | `¬A → A ⊢ A` | Assume `¬A`. Use MP to obtain `A` and collide it with the assumption to return `¬¬A`. Run it solo on EXP-0 to get `A`. |
| 6.B3 | `¬(B ∧ C) → (B ∧ C) ⊢ C ∧ B` | Assume `¬(B ∧ C)`. MP gives `B ∧ C`. Close by ID, remove both shells and reverse the Bond. |
| 6.12 | `¬((A ∧ B) ∧ ¬(A ∧ B)) → C ⊢ C` | Fill **Noncontradiction** with `A ∧ B`. Use the entire result as the input to MP. |
| 6.14 | `(B ∨ ¬B) → C ⊢ C` | Fill **Excluded middle** with `B` to get `B ∨ ¬B`. Apply MP to obtain `C`. |

### Challenging experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 6.07b | `⊢ (¬A → A) → A` | Assume `¬A → A`, then `¬A`. Apply MP to obtain `A` and collide it with the inner assumption. ID returns `¬¬A` to the outer track. Run it solo there to get `A`. Close by CD to earn **Clavius’s Law**. |
| 6.13 | `⊢ A ∨ ¬A` | Assume `¬(A ∨ ¬A)`. On an inner track assume `A`, add `¬A` on the right and collide the Superposition with the outer assumption. This returns `¬A`. Add `A` on the left and collide the Superposition with the outer assumption to return `¬¬(A ∨ ¬A)`. Run it solo on EXP-0 to extract `A ∨ ¬A` and earn **Excluded middle**. |
| 6.B1 | `¬A → B, C → ¬B, ¬C → A ⊢ A` | Assume `¬A`. MP gives `B`, DN gives `¬¬B` and MT gives `¬C`. Use MP to get `A`. Close by ID, then remove both shells from `¬¬A`. |
| 6.B2 | `(A ∧ B) → C, (A ∧ B) → ¬C ⊢ ¬(B ∧ A)` | Assume `B ∧ A`. Separate and rebind to get `A ∧ B`. Use MP to obtain `C` and `¬C`. Collide them to discharge the assumption. |

## 7 · Biconditional derivation

A Symmetry lets the player extract either direction. To establish one, combine reversed conditionals. A direction may be supplied, instantiated from a star or proved by CD. When both need proving, keep the first return visible while opening a sibling branch. This is Parsons’s **CB** rule. His **BD** technique chains equivalences.

### Required experiments

| ID | Premises ⊢ target | Intended proof and unlock | Story cue |
| --- | --- | --- | --- |
| 7.01 | `A ↔ B, A ⊢ B` | Run the Symmetry solo. Inspect both directions, extract `A → B` and use MP with Rho to get Delta. | **MOCKUP COPY** Fuller opens a two-way record. Let the player inspect its two directions separately. |
| 7.03 | `A → B, B → A ⊢ A ↔ B` | Enable Symmetry formation. Collide the two Resonances whose endpoints match in reverse order. Choose the Symmetry with Rho first. | **MOCKUP COPY** Two teams have submitted one direction each. Voss asks for a joint result. |
| 7.04 | `A → B, B → C, C → A ⊢ A ↔ B` | Assume `B`. Use MP with `B → C` and then `C → A`. Close by CD to get `B → A`. Collide it with `A → B`. | **SILENT** |
| 7.05 | `⊢ A ↔ ¬¬A` | Assume `A`, apply DN and return `A → ¬¬A`. On a sibling track assume `¬¬A`, apply DN and return `¬¬A → A`. Combine the conditionals. | **SILENT** |
| 7.07 | `⊢ (A ∧ B) ↔ (B ∧ A)` | Fill **Exchange** with `A`, `B` and again with `B`, `A`. Collide the two reversed conditionals to earn **Mutual exchange**. | **SILENT** |
| 7.08 | `(((C ∧ A) ∧ A) ↔ (A ∧ (C ∧ A))) → B ⊢ B` | Fill **Mutual exchange** with `C ∧ A` and `A`. Apply MP with the entire Symmetry to extract `B`. | **MOCKUP COPY** Fuller uncovers the diagram on her desk only after the entire compound passes the check. |

**Chapter break** · [The Berkeley control](#interlude-vii--the-berkeley-control)

### Optional experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 7.02a | `A ↔ B, ¬A ⊢ ¬B` | Extract `B → A` and apply MT with `¬A`. |
| 7.02b | `A ↔ B ⊢ (A → B) ∧ (B → A)` | Run the Symmetry solo twice. Extract one direction each time. Bind `A → B` on the left to `B → A` on the right. |
| 7.06 | `A ∧ B, A ↔ C ⊢ C ∧ B` | Separate the Bond. Extract `A → C` from the Symmetry. Use MP with `A` and bind the resulting `C` to `B`. Unlock substitution on either side of a Bond, one side per result. |

### Challenging experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 7.B1 | `A → B, (B ∧ ¬A) → C, (B ∧ ¬A) → ¬C ⊢ A ↔ B` | Assume `B`, then `¬A`. Bind the assumptions and apply MP to both conditionals to get `C` and `¬C`. ID returns `¬¬A` to the `B` track. Run it solo to get `A`, then close by CD to get `B → A`. Combine with `A → B`. |
| 7.B2 | `A → B, ¬A → ¬B ⊢ A ↔ B` | Assume `B`. Apply DN and use `¬¬B` for MT to obtain `¬¬A`. Remove both shells, return `B → A` and combine it with `A → B`. |
| 7.B3 | `A ↔ B ⊢ A ↔ (B ∨ A)` | Assume `A`, add `B` on the left and close by CD. For the reverse, assume `B ∨ A`, then `¬A`. Use `B → A` and MT to get `¬B`, then DS to get `A`. Close by ID, remove both shells and close by CD. Combine the two returns. |
| 7.R1 | `A ↔ C, A → B, B → A ⊢ C ↔ B` | Extract `C → A` and `A → C` on separate runs. Assume `C` and derive `B` via `A`. Close by CD. On a sibling track assume `B` and derive `C` via `A`. Close by CD and collide `C → B` with `B → C`. Extract `C ↔ B` to earn substitution at either end of a conditional. |
| 7.R2 | `A → B ⊢ (A ∧ B) ↔ A` | Assume `A ∧ B` and extract `A`. Close by CD. Separately assume `A`, derive `B` by MP and bind them. Close by CD and combine both directions. |

## 8 · Proof by cases and equivalences

With DS the player can rule out an arm. Here either arm can lead to the same result. First derive the rule from supplied routes, then construct the routes. **Resolution** is a separate side reward for cancelling opposite arms in two Superpositions.

### Required experiments

| ID | Premises ⊢ target | Intended proof and unlock | Story cue |
| --- | --- | --- | --- |
| 8.01 | `A ∨ B, A → C, B → C ⊢ C` | Assume `¬C`. Apply MT to `A → C` to get `¬A`. DS gives `B` and MP gives `C`. Collide `C` with `¬C` to return `¬¬C` by ID. Run it solo on EXP-0 to get `C`. | **MOCKUP COPY** Either observing post can order a shutdown. Fuller needs a guarantee even if the record cannot identify which post called. |
| 8.01b | `A → C, B → C ⊢ (A ∨ B) → C` | Assume `A ∨ B`, then `¬C`. MT gives `¬A`, DS gives `B` and MP gives `C`. Close by ID, remove both shells on the outer track and return `(A ∨ B) → C` by CD. | **SILENT** |
| 8.02 | `⊢ ((A → C) ∧ (B → C)) → ((A ∨ B) → C)` | Assume the Bond and separate the two Resonances. Assume `A ∨ B`, then `¬C`. MT gives `¬A`, DS gives `B` and MP gives `C`. Close by ID to return `¬¬C` to the `A ∨ B` track. Run it solo there to get `C`, then close twice by CD. Earn **Common return**. | **SILENT** |
| 8.03 | `A ∨ B ⊢ B ∨ A` | Assume `A`, add `B` on the left and close by CD. On a sibling track assume `B`, add `A` on the right and close by CD. Bind the two returns in `A`, `B` order. Fill **Common return** with `A`, `B`, `B ∨ A`. MP with the Bond gives `(A ∨ B) → (B ∨ A)`. MP with the premise earns **Superposition reversal**. | **MOCKUP COPY** Voss reverses the channel order on the second panel. The shutdown instruction must work at either post. |
| 8.05 | `¬(A ∨ B) ⊢ ¬A ∧ ¬B` | Assume `A`, add `B` on the right and collide the Superposition with `¬(A ∨ B)` to return `¬A`. On a separate track assume `B` and add `A` on the left to derive `¬B` by ID. Bind the results. Unlock De Morgan I on a negated Superposition. | **SILENT** |
| 8.06 | `¬A ∧ ¬B ⊢ ¬(A ∨ B)` | Assume `A ∨ B`. Separate `¬A` and `¬B`. Use DS with `¬A` to get `B`, then collide it with `¬B`. Unlock De Morgan I on a Bond of negations. | **SILENT** |
| 8.07 | `⊢ ¬(A ∨ B) ↔ (¬A ∧ ¬B)` | Assume `¬(A ∨ B)` and extract `¬A ∧ ¬B` solo. Close by CD. On a separate track assume `¬A ∧ ¬B` and extract `¬(A ∨ B)` solo. Close by CD and combine both conditionals to earn **De Morgan I**. | **MOCKUP COPY** Fuller checks the all-clear condition. It requires confirmation that neither post has called for a halt. Voss takes the physical keys outside. |

**Guide cue for 8.02.** This is the first required proof with three nested assumptions. On request, show where `¬¬C` lands, how to get `C` on that track and which two returns still need closing.

**Chapter break** · [Lights out](#interlude-viii--lights-out)

### Optional experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 8.B1 | `B ∨ B ⊢ B` | Fill **Echo symmetry** with `B` and bind `B → B` to itself. Fill **Common return** with `B`, `B`, `B`. Apply MP to the Bond, then to `B ∨ B`. Earn **Coalescence**. |
| 8.04 | `¬(A ∨ B) ⊢ ¬A` | Assume `A` and add `B` on the right. Collide `A ∨ B` with `¬(A ∨ B)` to return `¬A`. |
| 8.08 | `¬A ∨ ¬B ⊢ ¬(A ∧ B)` | Assume `A ∧ B` and separate it. Add two shells to `A`. Use DS with `¬¬A` to get `¬B` and collide it with `B`. Unlock De Morgan II on a Superposition of negations. |
| 8.10 | `⊢ ¬(A ∧ B) ↔ (¬A ∨ ¬B)` | Assume `¬(A ∧ B)` and convert it to `¬A ∨ ¬B`. Close by CD. Assume `¬A ∨ ¬B` on a separate track and convert it to `¬(A ∧ B)`. Close by CD and combine both conditionals to earn **De Morgan’s Second Symmetry**. |
| 8.13 | `A ∨ B, ¬A ∨ C, (B ∨ C) → ¬A ⊢ B` | Resolve on `A` and `¬A`. Extract `B ∨ C` and use MP to get `¬A`. Apply DS with the original `A ∨ B`. |
| 8.B4 | `¬(B ∧ C), B ⊢ ¬C` | Convert `¬(B ∧ C)` to `¬B ∨ ¬C`. Apply DN to `B` and use `¬¬B` for DS. |
| 8.R2 | `A ⊢ (A ∧ B) ∨ (A ∧ ¬B)` | Fill **Excluded middle** with `B`. Bind `A` to `B ∨ ¬B` and distribute. |

### Challenging experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 8.09 | `¬(A ∧ B) ⊢ ¬A ∨ ¬B` | Assume `¬(¬A ∨ ¬B)`. De Morgan I gives `¬¬A ∧ ¬¬B`. Separate and remove both double negations. Bind `A` to `B` and collide the Bond with `¬(A ∧ B)` to return `¬¬(¬A ∨ ¬B)`. Run it solo on EXP-0 to get `¬A ∨ ¬B` and unlock De Morgan II on a negated Bond. |
| 8.11 | `A ∨ B, A → C ⊢ C ∨ B` | Assume `¬(C ∨ B)`. Apply De Morgan I and separate `¬C` and `¬B`. Use MT to get `¬A`, then DS to get `B`. Collide it with `¬B` to return `¬¬(C ∨ B)`. Run it solo on EXP-0 to get `C ∨ B` and unlock disjunction transfer. |
| 8.12 | `A ∨ B, ¬A ∨ C ⊢ C ∨ B` | Assume `¬(C ∨ B)`. Use De Morgan I and separate `¬C` and `¬B`. DS with `¬B` gives `A`. DS with `¬C` gives `¬A`. Collide the pair to return `¬¬(C ∨ B)`. Run it solo on EXP-0 to get `C ∨ B` and unlock **Resolution**. |
| 8.B2 | `A ∨ B, ¬A ∨ C, ¬B ∨ C ⊢ C` | Resolve on `A` to get `C ∨ B`, then on `B` to get `C ∨ C`. Assume `¬C`, extract `C` by DS and close by ID to return `¬¬C`. Run it solo on EXP-0 to get `C`. Contraction also yields `C` directly. |
| 8.B3 | `(A ∧ B) ∨ (B ∧ C) ⊢ B` | Assume `A ∧ B` and extract `B`. Return `(A ∧ B) → B`. Repeat for `B ∧ C` on a sibling track. Bind the returns in order and fill **Common return** with `A ∧ B`, `B ∧ C`, `B`. Apply MP to the Bond and then to the premise. |
| 8.B5 | `A ∨ B, A → C, B → C ⊢ C` | Direct rules only. Apply disjunction transfer with `A → C` to get `C ∨ B`, then with `B → C` to get `C ∨ C`. Contract to `C`. |
| 8.R1 | `⊢ (A ∧ (B ∨ C)) ↔ ((A ∧ B) ∨ (A ∧ C))` | Use [Common return in both directions](#8r1--distribution-and-factoring). Collide the two Resonances on EXP-0 and extract the Symmetry to earn Distribution and factoring together. |

### 8.R1 · Distribution and factoring

For this walkthrough, let `L` stand for `A ∧ (B ∨ C)` and `R` for `(A ∧ B) ∨ (A ∧ C)`. On EXP-0 fill **Common return** twice, first with `B`, `C`, `R` and then with `A ∧ B`, `A ∧ C`, `L`.

1. **Distribution.** Assume `L` and separate `A` and `B ∨ C`. Under `B`, form `A ∧ B` and add `A ∧ C` on the right. Return `B → R`. Under `C`, form `A ∧ C` and add `A ∧ B` on the left. Return `C → R`. Bind the returns in that order. MP with the first star gives `(B ∨ C) → R`. Use `B ∨ C` to get `R`, then close the outer track to return `L → R`.
2. **Factoring.** Starting from EXP-0, assume `A ∧ B`. Separate the parts, add `C` to `B` on the right and bind `A` to the resulting Superposition. Return `(A ∧ B) → L`. On a sibling track assume `A ∧ C`, separate the parts and add `B` to `C` on the left. Bind `A` to the same Superposition and return `(A ∧ C) → L`. Bind the two returns in order. MP with the second star gives `R → L` directly.
3. **Final collision.** Combine `L → R` and `R → L` and choose `L ↔ R`.

## 9 · Classical implication

Material implication lets the player convert `¬A ∨ B` to `A → B`. In 9.08 that conditional is precisely what the outer Resonance needs. The hard inference belongs to 9.08. Let 9.09 make it universal. Keep the lab’s interpretation of the sky provisional.

### Required experiments

| ID | Premises ⊢ target | Intended proof and unlock | Story cue |
| --- | --- | --- | --- |
| 9.01 | `A → B ⊢ ¬A ∨ B` | Assume `¬(¬A ∨ B)`. De Morgan I gives `¬¬A ∧ ¬B`. Separate the Bond and remove both shells from `¬¬A`. MP gives `B`. Collide it with `¬B` to return `¬¬(¬A ∨ B)`. Run it solo on EXP-0 to get `¬A ∨ B` and unlock Material Implication. | **MOCKUP COPY** Voss takes the night watch alone. He slips a strip of chart paper under the lab door. The line recording starlight is broken into pulses. |
| 9.02 | `¬A ∨ B ⊢ A → B` | Assume `A`. Run it solo to get `¬¬A`. Use DS to eliminate `¬A` and extract `B`. Close by CD to unlock conversion from a Superposition to a conditional. | **SILENT** |
| 9.03 | `⊢ (A → B) ↔ (¬A ∨ B)` | Assume `A → B` and convert it to `¬A ∨ B`. Close by CD. Separately assume `¬A ∨ B`, convert it to `A → B` and close by CD. Combine both directions to earn **Material implication**. | **SILENT** |
| 9.07 | `¬A ⊢ A → B` | Use Addition on `¬A` to form `¬A ∨ B`. Run the Superposition solo and extract `A → B` by Material implication. | **SILENT** |
| 9.08 | `(A → B) → A ⊢ A` | Assume `¬A`. Form `¬A ∨ B` by Addition and convert it to `A → B`. Apply MP to get Rho and collide it with the assumption to return `¬¬A`. Run it solo on EXP-0 to get `A`. Earn the solo form of Peirce’s deduction. | **MOCKUP COPY** On the player’s signal, Fuller takes the strip down from above the kettle. At the verified return, she aligns its first mark with the start of the gaps in the starlight. Stop before the final interval. |
| 9.09 | `⊢ ((A → B) → A) → A` | Assume `(A → B) → A`. Run it solo to extract Rho by Peirce’s deduction, then close by CD. Earn **Peirce’s Law**. | **MOCKUP COPY** Let the law take its place in the Singularity. Then leave the console for the coda. |

**Main ending** · [The extra pulse](#coda--the-extra-pulse)

### Optional experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 9.04 | `A → (B → C) ⊢ ¬(A ∧ B) ∨ C` | Assume `A ∧ B` and separate the parts. Apply MP with `A`, then `B`. Return `(A ∧ B) → C` by CD and convert by Material implication. |
| 9.05 | `(A ∧ B) → C, A ⊢ ¬B ∨ C` | Assume `B` and bind it to the right of `A`. Apply MP to get `C`. Return `B → C` by CD and convert by Material implication. |
| 9.B1 | `(A → B) → C ⊢ (¬A ∨ B) → C` | Fill **Material implication** with `A` and `B` on EXP-0. Extract `(¬A ∨ B) → (A → B)` from the Symmetry. Assume `¬A ∨ B`, use MP twice to get `C` and close by CD. |

### Challenging experiments

| ID | Samples ⊢ target or task | Solution and unlock |
| --- | --- | --- |
| 9.10 | `⊢ A → A` | Use only Spectator effect, Cascade transfer, Peirce’s Recurrence and MP. Set the middle slot of Cascade transfer to `(A → B) → A` and both endpoints to `A`. |
| 9.B2 | `(A → B) → C, ¬C ⊢ A ∧ ¬B` | MT gives `¬(A → B)`. Assume `¬A`, add `B` on the right and convert the Superposition to `A → B`. Close by ID to return `¬¬A`. Run it solo on EXP-0 to get `A`. Next assume `B`, then `A`. Return `A → B` by CD and close by ID to get `¬B`. Bind the results. |
| 9.B3 | `⊢ (A → B) ∨ (B → A)` | Let `T` be the target. Assume `¬T`, then `A`, then `B`. Return `B → A` by CD and form `T` by Addition. Close by ID to get `¬A`. Form `¬A ∨ B`, convert it to `A → B` and form `T` again. Close by ID and remove both shells from `¬¬T`. |

### 9.10 · Identity from three axioms

In the [Tarski–Bernays system](https://www.cs.cmu.edu/~fp/papers/cade88.pdf#page=2), the three axiom schemes below suffice for classical implication with uniform substitution and MP. Filling a star performs substitution. Scatter performs MP. 9.10 allows these three stars and MP only.

1. **5.06 · Spectator effect.** Fill with `A` and `A → B`. Extract `A → ((A → B) → A)`.
2. **9.09 · Peirce’s Recurrence.** Use `A` and `B`. Extract `((A → B) → A) → A`.
3. **5.12 · Cascade transfer.** Let `X` stand for `(A → B) → A`. Extract `(A → X) → ((X → A) → (A → A))`. MP with the first result gives `(X → A) → (A → A)`. MP with the second gives `A → A`.

## Live to planned IDs

The first column preserves the original experiment IDs. Its links open the source passages in their current [chapter folders](../src/nucleus/story). The second column supersedes the earlier numbering in the [dialogue draft](dialogue-draft.md) and includes planned reuse still awaiting review. For example, the old 0.09 script is now in 5.02, with some cues intended for 5.01. The old 0.06 Pion lesson is archived because its Resonance faces the opposite way from the target in 0.04. See [campaign numbering](story.md#campaign-numbering) before editing scripts. All live wording stays in place pending approval.

| Original ID and source | Planned use | Passage and trigger notes |
| --- | --- | --- |
| [Intro](../src/nucleus/story/intro/en/intro.md), [0.01](../src/nucleus/story/chapter-0/en/0.01.md) | Opening, 0.00, 0.01 | Fuller gives directions in the map tour, then introduces the Synth. Keep `synth_opened` and `rho_placed`. |
| [0.02](../src/nucleus/story/chapter-1/en/1.01.md) | [0.02](../src/nucleus/story/chapter-0/en/0.02.md), 1.01 | Voss greets the player at the safety check. The low-G line opens Recirculation, followed by the calculation joke, the run and BOOM. Keep `rho2` optional. |
| [0.03](../src/nucleus/story/chapter-1/en/1.02.md) | 1.02 | At `sample_ready`, flag `introduce-delta` for its claim about Rho’s origin. Start at `look-at-target`. Keep `pair_loaded` and `bonds_ready`. Review `discovery` so self-collision remains possible. |
| [0.04](../src/nucleus/story/chapter-1/en/1.03.md), [0.05](../src/nucleus/story/chapter-2/en/2.02.md) | 1.03, 2.02 | Flag `first-bond`. Keep `break-it` at entry. Use the rearrangement goal and hints for silent 2.02. |
| [0.06](../src/nucleus/story/chapter-0/en/pion.md), [0.07](../src/nucleus/story/chapter-1/en/1.04.md) | 0.04, 1.04 | Use the nucleus and satellite distinction in the Guide with the actual orientation. Omit the return-downstairs premise. Keep `berkeley-rhyme` at 1.04 entry and `compare` on Pion inspection. |
| [0.08](../src/nucleus/story/chapter-2/en/2.01.md) | 2.01 | Keep the lunch exchange at entry. Flag the comparative opening of `quest`. |
| [0.09](../src/nucleus/story/chapter-5/en/5.02.md), [0.10](../src/nucleus/story/chapter-5/en/5.01.md) | 5.01, 5.02 | Move the dare, cloud reveal and `wormhole_selected` to 5.01. Use the relay walkthrough from 0.10. Omit `try-one` at first contact. Reserve `sidebar` and the Delta and Bond prompts for 5.02. Flag `home-nucleus` for recap and limit `side-experiment-rule` to CD. |
| [0.11](../src/nucleus/story/chapter-5/en/5.03.md) | 5.03 | Keep the missing nucleus, working backward exchange and conditional `virtual_sigma` cue. |
| [0.12](../src/nucleus/story/chapter-5/en/5.10.md) | 5.06, 5.10 | Move `run-deeper` and `find-out` to the outer track of 5.06, then `branch-in-branch` to `nested_opened`. Keep Sigma guidance for 5.10. |
| [0.13](../src/nucleus/story/chapter-5/en/5.04.md), [0.14](../src/nucleus/story/chapter-5/en/5.05.md) | 5.04, 5.05 | Preserve Fuller’s `law` on return and the black-hole exchange at `boom_ready`. Flag `empty-lab`, `nothing-to-gamma` and `generalize` for inventory and result recaps. Keep inspection and injection cues. |
| [0.B1](../src/nucleus/story/chapter-5/en/5.B6.md), [0.B2](../src/nucleus/story/chapter-5/en/5.B3.md), [0.B3](../src/nucleus/story/chapter-5/en/5.B2.md) | 5.B6, 5.B3, 5.B2 | Reuse the goals and matching walkthroughs. No story prerequisites. |

## Curriculum sources

These are adaptations of teaching sequences and exercises. The proof rules are classical propositional logic. The chamber, instruments and story are fiction.

| Source | Teaching choice in Spacetime |
| --- | --- |
| [Parsons, Logic 2010, Ch. 1 §§4–7](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%201%20Aug%202013.pdf#page=11) | Direct rules before conditional and indirect derivation. 6.04 follows the first ID example. 1.05 uses a negated consequent to exclude the antecedent. |
| [Parsons, Ch. 1, p. 18](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%201%20Aug%202013.pdf#page=18) and [§7, exercise 2a](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%201%20Aug%202013.pdf#page=26) | 1.B1 adds conjunction to an MT exercise. 6.B1 uses MP, DN and MT inside ID. |
| [Parsons, Ch. 2 §§4–5](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%202%20Aug%202013.pdf#page=12) and [Ch. 4 §5](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%204%20Aug%202013.pdf#page=15) | Teach Separation in Chapter 1. Introduce Addition and disjunctive syllogism in Chapter 3. Use the two-conditional construction of T24 for Mutual exchange. Distinguish CB from BD. |
| [Parsons, Ch. 2, pp. 13–14](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%202%20Aug%202013.pdf#page=13) and [T31](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%202%20Aug%202013.pdf#page=18) | 3.B5 adapts the Addition, MP and DS sequence. 2.06 preserves one conjunct while transforming the other. |
| [Van Cleave, §2.11](https://human.libretexts.org/Bookshelves/Philosophy/Logic_and_Reasoning/Introduction_to_Logic_and_Critical_Thinking_2e_%28van_Cleave%29/02%3A_Formal_Methods_of_Evaluating_Arguments/2.11%3A_Proofs_and_the_Eight_Valid_Forms_of_Inference) | The worked proof uses a disjunction as the whole input to MP, then MT. 1.08 simplifies the input. 4.04 restores it and reuses Rho to fit three roots. |
| [Teller, Vol. I, §§5-1–5-2](https://tellerprimer.ucdavis.edu/sites/g/files/dgvnsk14476/files/media/documents/1ch5.pdf#page=1) and [Language, Proof and Logic, Chs. 6–8](https://home.fau.edu/wmcgove1/web/Courses/LPLtext.pdf#page=8) | Teach a direct relay and Addition before subderivations. Give conjunction and disjunction dedicated practice before the main conditional unit. 4.06 supplies the input that 5.01 asks the player to assume. |
| [Tao, QED 1.2–3.1](https://github.com/teorth/QED/blob/master/docs/js/main.js#L162-L167) and [3.1 lesson](https://github.com/teorth/QED/blob/master/docs/index.html#L228-L246) | 2.02 earns reversal. 2.04 teaches regrouping. 2.04b uses a repeated atom and puts the regrouped Bond inside a conditional. 2.07 reuses one premise twice. 3.01b adds on both sides. 3.02 is a new exercise to make inclusive OR visible. |
| [forall x, §§17.3–7](https://forallx.openlogicproject.org/html/Ch17.html) and [Ch. 19](https://forallx.openlogicproject.org/html/Ch19.html) | Reversal and regrouping follow from the conjunction rules. Conditional introduction closes a subproof. General disjunction elimination establishes the same conclusion in both cases. DS and MT are additional rules here. |
| [forall x, Ch. 17, exercises C.2, C.8–10](https://forallx.openlogicproject.org/html/Ch17.html#Sx1) | 6.03 discharges an assumption using a contradictory conjunction. 8.B3 extracts the common conjunct by cases. 3.B2 combines DS and Addition. 7.B3 proves a biconditional using ID. |
| [forall x, Ch. 18, exercises C.3, D.2 and D.6](https://forallx.openlogicproject.org/html/Ch18.html#Sx1) | 8.01b assumes just the disjunction before 8.02 generalizes both premises. 7.B2 derives the reverse arrow. 9.B3 proves the disjunction of opposing conditionals. |
| [Tao, QED 9.1(a)](https://github.com/teorth/QED/blob/master/docs/index.html#L538-L557) | 8.03 reverses a disjunction by cases. The game packages each subproof as a conditional and uses Common return to combine them. |
| [Tao, QED 8.4–10.1](https://github.com/teorth/QED/blob/master/docs/js/main.js#L180-L208) and [12.2–8](https://github.com/teorth/QED/blob/master/docs/js/main.js#L221-L238) | 2.06 uses 8.6(a). 5.B2, 5.10 and 5.14 cover the three conditional forms. 5.15 applies contraposition and 5.16 generalizes it. 7.05 uses 12.2(c). 7.02a and 2.B5 draw on 12.6(c–d). 8.R1 pairs distribution and factoring. 8.13 extends Resolution with MP and DS. 9.08 is the Peirce exercise. |
| [Parsons, Ch. 1 §12](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/Logic-Text-Sep10-Chapter-1.pdf#page=41) and [Ch. 2 theorem list](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%202%20Aug%202013.pdf#page=45) | Stars use uniform substitution. T36, T46, T65 and T66 anchor 6.11, 9.03, 8.10 and 8.07. |
| [Pfenning, §2.1](https://www.cs.cmu.edu/~fp/papers/cade88.pdf#page=2) | 9.10 limits the player to the three Tarski–Bernays axiom schemes, substitution and MP. |

# Spacetime

Spacetime is a 3D puzzle game about discovering natural deduction through particle experiments. Build particles in the Synth, run the accelerator and inspect the results in BOOM.

The [playable campaign](src/nucleus/campaign/chapters.ts) groups 14 required experiments and three optional ones into four chapters. Enter the chamber to read the letter from Gammatomics and start **0.01 · The Synth**. Space advances the dialogue and Esc skips the exchange. The Guide offers hints and walkthroughs. Open it during either of the first two lessons to reread the letter.

The first lesson ends when you drag Rho onto the workbench in the Synth. Choose **Replay** to try again or **Next** to start **0.02 · First light**. Voss introduces a live sample of Rho. Run it through the accelerator and recover it in the **Branching Outcome Observation Matrix (BOOM)**.

**0.09 · The empty chamber** introduces empty runs, the uncollapsed white cloud, branching tracks (`EXP-0`, `EXP-1`, `EXP-1-1`, …), and wormhole returns. **0.12 · A layer deeper** introduces nested branches.

**0.B2 · Shared nucleus** opens for practice after 0.10. The challenges **0.B3 · Unpacking the nucleus** and **0.B1 · The missing nucleus** open after 0.12 and 0.14 respectively. Completing **0.13 · Echo symmetry** earns the star for **0.14 · The Singularity**.

**Continue** resumes the last unfinished experiment. Open **Experiments** to change chapters, return to the required route or replay completed work. Each experiment keeps its own proof, open tracks and staged particles. Replaying preserves your discoveries and best run counts.

To [edit or translate the story](docs/story.md), start with the [letter](src/nucleus/story/en/intro.md), [The Synth](src/nucleus/story/en/0.01.md), [First light](src/nucleus/story/en/0.02.md) or the [shared Ink triggers](src/nucleus/story/triggers.ink).

The [campaign plan](docs/campaign.md) introduces direct inference in Chapter 1, conjunction, disjunction and implication in Chapters 2–4, then conditional proof in Chapter 5. The [unlock reference](docs/unlocks.md) lists the BOOM reactions and planned Singularity stars. The live route still uses its original IDs.

The minimum supported resolution is **1920 × 1080** in landscape. The game is designed for a mouse and keyboard.

## Local development

Use Node.js 22.12+ or Node.js 20.19+ on the 20.x line.

```sh
npm ci
npm run dev
```

Open the address Vite prints. These links use the default development port.

| Route                                                         | Contents                                    |
| ------------------------------------------------------------- | ------------------------------------------- |
| [/](http://localhost:5173/)                                   | Title screen, main menu and audio settings  |
| [/?view=chamber](http://localhost:5173/?view=chamber)         | Start or resume the Nucleus campaign        |
| [/?view=synth](http://localhost:5173/?view=synth)             | Build and save drafts in the Particle Synth |
| [/?view=experiments](http://localhost:5173/?view=experiments) | Choose an experiment                        |
| [/?view=discoveries](http://localhost:5173/?view=discoveries) | Review discoveries                          |

The browser stores progress and drafts locally. Use the same browser profile, host and port to return to your save.

### Unrestricted play

In development, [open all playable experiments](http://localhost:5173/?unlock=all) with `?unlock=all`. The picker combines the live route and the preview chapters. All implemented reactions and all 15 Singularity stars are available, subject to the four challenge limits. Completions, drafts and scores use a separate save. Remove the flag to return to normal progression.

### Singularity preview

[Earn stars](http://localhost:5173/?view=experiments&preview=stars) in a separate development chapter. It supplies the BOOM shortcuts up front. Complete 5.04 to earn Echo symmetry. Run empty in 5.05 to open the Singularity permanently. The ten required experiments award nine stars. The challenges offer six more, plus four experiments with tool limits. In this preview 9.10 requires 5.12 as well as the required route.

[Inspect all 15 stars](http://localhost:5173/?view=chamber&preview=stars&unlock=all&experiment=5.05) by pressing **Space** on an empty EXP-0 and clicking the black sphere. Click any star and browse with the wheel or arrow keys. Try filling one color with a saved compound.

The picker, Guide and target show the limits for [6.B1](http://localhost:5173/?view=chamber&preview=stars&unlock=all&experiment=6.B1), [8.B5](http://localhost:5173/?view=chamber&preview=stars&unlock=all&experiment=8.B5), [9.10](http://localhost:5173/?view=chamber&preview=stars&unlock=all&experiment=9.10) and [9.B3](http://localhost:5173/?view=chamber&preview=stars&unlock=all&experiment=9.B3). They also apply to replays.

### Shortcut preview

[Earn shortcuts](http://localhost:5173/?view=experiments&preview=shortcuts) in the 20 planned reward experiments. The picker also includes 8.13 and 8.B2 for practicing Resolution. This preview starts with basic reactions and nested tracks. Pick any experiment. Finishing its exact target on EXP-0 grants its reward for future visits, including replays. For example, finish [5.09](http://localhost:5173/?view=chamber&preview=shortcuts&experiment=5.09) by separating the Bond, rebuilding it in reverse order and colliding it with the Resonance. Replay and run the original Bond solo.

[Open every shortcut](http://localhost:5173/?view=experiments&preview=shortcuts&unlock=all) to try five extra mock experiments. They open with samples loaded on the first visit and on restart. Press **Space** to run. Drag to rotate the detector. Click a branch, then use the mouse wheel or **←** and **→** to browse results at the same zoom. Click outside the particle to return.

| Mock | What to look for |
| --- | --- |
| [M.01 · Busy solo](http://localhost:5173/?view=chamber&preview=shortcuts&unlock=all&experiment=M.01) | Nine finished products, two editable forks and a central wormhole on EXP-1. |
| [M.02 · Busy collision](http://localhost:5173/?view=chamber&preview=shortcuts&unlock=all&experiment=M.02) | Two opposite pairs yield four Superpositions and both Bonds. |
| [M.03 · Stacked inversions](http://localhost:5173/?view=chamber&preview=shortcuts&unlock=all&experiment=M.03) | Three opposite pairs yield six Superpositions and both Bonds. Inspect the shells to distinguish the results. |
| [M.04 · Nested Bonds](http://localhost:5173/?view=chamber&preview=shortcuts&unlock=all&experiment=M.04) | Factor out the shared Bond. Run the result solo to choose between regrouping and distributing it again. |
| [M.05 · Matching halves](http://localhost:5173/?view=chamber&preview=shortcuts&unlock=all&experiment=M.05) | Bond transmutation can replace either Rho. Inspect both results and extract the one with Sigma on the right. |

### Annihilation preview

[Play 6.02–6.06](http://localhost:5173/?view=experiments&preview=annihilation) with the tools available in Chapter 6. Add `&unlock=all` to use all implemented tools in just these five experiments.

In 6.02, collide Delta and Delta-1 on EXP-0 to see the two possible Bonds. In 6.03 and 6.04, open a branch with Pion and collide it with Rho to get Delta. Collide Delta with Delta-1. Inspect either fork to keep a Bond on the branch, or inspect the center to return Pion-1. Only extracting the center triggers Annihilation. Use the left and right arrows during inspection to cycle through the results.

### Symmetry preview

In development, [open the Synth with a Symmetry](http://localhost:5173/?view=synth&preview=symmetry) or [play 7.01 and 7.03 in the chamber](http://localhost:5173/?view=chamber&preview=symmetry). Both previews share a separate save. The drawer includes a simple pair, an inverted pair and two compound examples.

Right-click a pair and choose **Swap** to reverse it. The option appears only when the two parts differ. Drop **Invert** on the crossover to wrap both loops or on one particle to wrap just that end. Use **Reset** to start from scratch.

### Complex particle preview

[Open 5.R1 in the Synth](http://localhost:5173/?view=synth&preview=complex) to inspect a Bond of two Resonances with twelve particles inside. The **Saved** drawer includes eight examples. Append an experiment ID to open another one directly, as in [8.R1](http://localhost:5173/?view=synth&preview=complex&particle=8.R1). For 7.08 the large particle is the given sample.

[Choose a chamber experiment](http://localhost:5173/?view=experiments&preview=complex) to try the same puzzles with the current core reactions and nested tracks. This development preview has its own save and skips prerequisites and story. Completing 5.R1 or 8.R1 earns the corresponding shortcuts within this preview. If the chamber starts empty, press **Run** to open a track.

### Controls

In the chamber, use the footer key to open and close the **Synth**. Drag between particles to spin the drawer, or use the left and right arrow keys or mouse wheel. Drag a particle or its name onto the workbench. **Save draft** keeps its shape across experiments. You can build with the target in the Synth. To run it, you need a sample in your collection.

In BOOM, inspect a branch. The **Synth** key glows when you hover over an editable cloud or draft. Click the cloud or draft to open the editor. The other arm of a fork stays fixed. Use **Lock in** to apply your edit, or **Inject** for a Singularity slot.

If you change a cloud and leave with **Synth** or **Esc**, the editor asks **Discard draft?** Choose **Stay** to keep editing or **Leave the Synth** to restore the cloud you opened. To clear a filled cloud, press **Reset** and then **Lock in** or **Inject**.

Switching tracks lets you see which samples are available. Reactions stay on the track where you run them (and are inherited by branches below it). Laws extracted from the Singularity hold across all universes and appear on **EXP-0**.

To send a prediction back, run one sample alone on an alternate track. Click the small wormhole in the center of BOOM to reveal the Resonance. The virtual particle is its nucleus and the sample you ran is its satellite.

The arrow on **Extract** points to the receiving track. Choose **Extract ↑ EXP-0** when the destination is the original track. The wormhole draws in BOOM and the Resonance moves into that track’s collection on the left.

**Discoveries** is a read-only reference. To use an unlocked law, run empty on **EXP-0**. You can switch back to EXP-0 while a branch is open. In BOOM, click the **Singularity**, the black sphere where the beam meets the outer ring. It stays on the beam as you drag. Click it again or choose **Collapse Singularity** to return to BOOM.

Hover over a star to see its law. Click the star to inspect it. Click each distinct cloud shape to fill all its copies in the Synth. **Extract** puts the complete particle on EXP-0 and makes it available in every open branch.

Once you fill a cloud or a law slot, switching results or zooming out asks **Discard draft?** Choose **Cancel** to keep working or **Discard** to leave and clear the draft. Saved shapes stay in the Synth drawer.

## Code

| Directory               | Responsibility                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------- |
| `src/nucleus/`          | Campaign, story, Synth, nested experiments, inspection, controls and saved progress |
| `src/nucleus/title/`    | Title screen, camera pursuit, menu reactions, particle trails and field shader         |
| `src/game/`             | Particle names and reaction products available for the current goal and laws           |
| `src/logic/`            | Formula conversion, proof construction, theorems and verification                      |
| `src/render/`           | Three.js chamber, particle models, beam trajectories, detector and shaders             |
| `src/audio/`, `src/ui/` | Audio playback and shared instrument controls                                          |
| `public/`               | Models, textures, fonts, sound, original asset credits and license notices             |

Start with [main.ts](src/nucleus/main.ts) for navigation and [controls.ts](src/nucleus/controls.ts) for the game controls. The [action color guide](src/nucleus/ACTIONS.md) covers the console, footer keys and dialogs.

For a collision, [reactions.ts](src/game/reactions.ts) computes the products the chosen samples can yield. [verification.ts](src/logic/verification.ts) translates the supporting proof into Fitch lines, citations and subproofs for [fitch-js](https://www.npmjs.com/package/fitch-js). [boom.ts](src/nucleus/boom.ts) prepares the results for inspection. [scopes.ts](src/nucleus/scopes.ts) applies each extraction or return and determines where the result is available.

Use `npm run typecheck` for strict TypeScript checking. `npm run build` builds the game and `npm run preview` serves the local build. Review gameplay manually in landscape at **1920 × 1080** or higher. Mute the browser before interacting.

The original asset sources and notices are in [sources.txt](public/sources.txt) and [licenses.txt](public/licenses.txt).

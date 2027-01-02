# Spacetime

Spacetime is a 3D puzzle game about discovering natural deduction through particle experiments. Build particles in the Synth, run the accelerator and inspect the results in BOOM.

The [campaign](docs/campaign.md#required-route) has **135 experiments in ten chapters**. The 54 required experiments lead to 9.09. There are also 48 practice assignments and 33 challenges, including 9.10.

After the opening letter and flight, Fuller welcomes you to **0.00 · Orientation** in Quarters. Open the Transponder to complete Orientation. In **Welcome**, select the orange **0.01 · The Synth** card with the white border and press **Enter** to reach the Lab. Drag Rho onto the workbench to complete The Synth. Four optional Synth assignments (0.04–0.07) open here.

In **0.02 · The Collider**, Voss runs a safety check. Drag Rho onto the dotted track and back off with **Run** disabled. **1.01 · Recirculation** is the first run. Recover Rho unchanged in the **Branching Outcome Observation Matrix (BOOM)**. **1.02 · Bond** is the first two-sample collision. Press Space to advance dialogue or Esc to skip the exchange.

In [Chapter 5](src/nucleus/campaign/chapter-5.txt), 5.01 introduces empty runs, the white cloud, branching tracks and wormhole returns. Complete 5.04 to earn **Echo symmetry**, then run empty in 5.05 to open the **Singularity**. Nested tracks become available in 5.06. See [unlocks](docs/unlocks.md) for the full sequence.

Choose **Continue** on the title screen or reload the campaign to open the first unfinished **Main** assignment. Once Main is complete, you return to Quarters if you left from there. Otherwise, the game resumes your last puzzle if it has unfinished work or opens the **Map**.

Extract a new result in BOOM to put an experiment **In Progress**. You can then return to its particles, open tracks and run count. Replaying preserves your discoveries and best run counts. Restarting **0.00** also replays the opening letter and flight.

Use the **Map** key in Quarters or the Lab to open the [Transponder](docs/campaign.md#campaign-map). Pick a sector, then choose **Main**, **Research** or **Challenge**. Use the mouse wheel or left/right arrows to browse experiments. Up/down switches tracks in the overview. **Enter** inspects a card and **Escape** zooms out.

The bottom-left readout names the puzzle you're playing. Its card sends out a slow pulse. The **Progress Report** above Gammatomics shows how many puzzles you've completed on each track. Click the puzzle name under **Next Assignment** to zoom to the first unfinished Main puzzle. Its orange card has a white border.

Choose **Archive → Arrival** below the Gammatomics logo to replay the opening letter and flight. Finishing or skipping the recording returns you to the same place on the Transponder without restarting Orientation.

**Particle Synth** on the title screen opens a standalone workbench. It shares saved drafts with the campaign. The Map key stays disabled here, and saving a draft leaves assignment progress untouched.

Click a puzzle or press Enter to inspect it. Use the mouse wheel, left/right arrows or the numbered strip to browse the track. **Enter** starts a Ready puzzle from the beginning, including its dialogue and hints. **Continue** resumes unfinished work, including replays. **Restart** clears the attempt. Saved Synth drafts, best scores and unlocks carry over. Click outside the instruments or press Esc to zoom out. Esc from the overview closes the map.

The minimum supported resolution is **1920 × 1080** in landscape. The game is designed for a mouse and keyboard.

In **Settings → Visuals**, adjust **Render scale** from 50% to 200% in 5% steps. The default is 100%. Lower it for better performance or raise it for finer detail. At 200% the 3D scene renders up to four times as many pixels. Menus, text and the Transponder keep their original resolution. **Sound** controls effects and music separately. The browser saves these preferences locally.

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

The browser stores progress and drafts locally. Use the same browser profile, host and port to return to your save. The revised campaign starts a fresh `spacetime.campaign.v5` save. Earlier saves remain in local storage.

### Unrestricted play

In development, [open all campaign experiments](http://localhost:5173/?view=experiments&unlock=all) with `?unlock=all`, or jump directly to [1.04 · Scatter](http://localhost:5173/?view=chamber&unlock=all&experiment=1.04). All reactions and all 15 stars are available, subject to the limits in 8.B5 and 9.10. This mode uses a separate save. Remove the flag to return to normal progression.

The five [development previews](src/nucleus/dev/preview.ts) below each select a subset of the same campaign data and keep their own saves. The five [mock runs](src/nucleus/dev/mocks.txt) appear only in the unrestricted shortcut preview.

### Singularity preview

[Earn stars](http://localhost:5173/?view=experiments&preview=stars) in a separate development chapter. It supplies the BOOM shortcuts up front. Complete 5.04 to earn Echo symmetry. Run empty in 5.05 to open the Singularity permanently. The ten required experiments award nine stars. Practice awards one more in 8.10 and challenges award five. In this preview 9.10 requires 5.12 as well as the required route.

[Inspect all 15 stars](http://localhost:5173/?view=chamber&preview=stars&unlock=all&experiment=5.05) by pressing **Space** on an empty EXP-0 and clicking the black sphere. Click any star and browse with the wheel or arrow keys. Try filling one color with a saved compound.

The picker, Guide and target show the limits for [8.B5](http://localhost:5173/?view=chamber&preview=stars&unlock=all&experiment=8.B5) and [9.10](http://localhost:5173/?view=chamber&preview=stars&unlock=all&experiment=9.10). They also apply to replays.

### Shortcut preview

[Earn shortcuts](http://localhost:5173/?view=experiments&preview=shortcuts) in the 21 reward experiments. The picker also includes 8.13 and 8.B2 for practicing Destructive interference. This preview starts with basic reactions and nested tracks. Pick any experiment. Finishing its exact target on EXP-0 grants its reward for future visits, including replays. For example, finish [2.02](http://localhost:5173/?view=chamber&preview=shortcuts&experiment=2.02) by separating the Bond and rebuilding it in reverse order. Replay and run the original Bond solo.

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

In 6.02, collide Delta and Delta-1 on EXP-0 to see the two possible Bonds. In 6.03, open a branch with Pion. Collide it with the supplied Resonance to get a Bond, then separate Delta and Delta-1. In 6.04, collide the virtual Pion with Rho to get Delta. In either branch, collide Delta with Delta-1. Inspect either fork to keep a Bond on the branch, or extract the center to return Pion-1 by Annihilation.

### Symmetry preview

In development, [open the Synth with a Symmetry](http://localhost:5173/?view=synth&preview=symmetry) or [play 7.01 and 7.03 in the chamber](http://localhost:5173/?view=chamber&preview=symmetry). Both previews share a separate save. The drawer includes a simple pair, an inverted pair and two compound examples.

Right-click a pair and choose **Swap** to reverse it. The option appears only when the two parts differ. Drop **Invert** on the crossover to wrap both loops or on one particle to wrap just that end. Use **Reset** to start from scratch.

### Complex particle preview

[Open 8.R1 in the Synth](http://localhost:5173/?view=synth&preview=complex) to inspect a Symmetry containing Bonds and Superpositions. The **Saved** drawer includes eight examples. Append an experiment ID to open another one directly, as in [7.08](http://localhost:5173/?view=synth&preview=complex&particle=7.08). For 7.08 the large particle is the given sample.

[Choose a chamber experiment](http://localhost:5173/?view=experiments&preview=complex) to try the same puzzles with the current core reactions and nested tracks. This development preview has its own save and skips prerequisites and story. Completing 8.R1 earns Shared binding within this preview. If the chamber starts empty, press **Run** to open a track.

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

## Loading a cinematic

Launch prepares the shared textures, Lab, Quarters, Particle Synth and transmissions. The game keeps the rooms ready while you switch views. A page reload creates a new graphics context and repeats that work.

Add a title and a lazy module import to [recordings](src/nucleus/cinematic.ts). The Archive lists entries in declaration order. Orientation, the Guide and the Archive all call `playCinematic(s, recordings.arrival, done)`. Each caller supplies its own return destination in `done`. Keep scene-specific imports inside the module so Continue can skip its downloads.

1. Export `loadCinematic(fx)` from the scene module. Await the scene's assets and audio, then return a `Cinematic`. Use `loadingStage` to name work under Pulse.
2. For a 3D scene, implement `prepare` to compile shaders and draw representative passes at time zero. The loader waits for the GPU before revealing the scene.
3. Build the scene in the supplied `surface` in `start({ surface, invalidate, finish })`. Return `{ draw, stop }` and, for audio, a `setPaused` callback. The player supplies a clock that stops while a top bar popup is open and passes the paused flag to `draw`.
4. Return `'drawn'` from `draw` for continuous playback, `'idle'` to wait for `invalidate()`, or `'finished'` at the end. Event handlers can call `finish()` directly. The [shared controls](src/nucleus/ui/cinematic-controls.ts) handle Escape, Enter, Space and a second click within three seconds. Call `event.preventDefault()` on input the scene uses for its own actions, such as turning a page.
5. Stop playback in `stop()` and release scene assets in `dispose()`. Both run on completion, skip and return to the main menu. Only completion and skip call `done`. Keep shared textures intact.

See the [opening scene](src/nucleus/ui/berkeley.ts) and its [flight renderer](src/render/kepler-flight.ts).

## Code

| Directory               | Responsibility                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------- |
| `src/nucleus/`          | The chamber, Synth, nested experiments, inspection and controls |
| `src/nucleus/campaign/` | Experiment data, progression, challenge restrictions and saved progress |
| `src/nucleus/story/`    | Chapter scripts, dialogue, titles, opening letter and shared writing |
| `src/nucleus/dev/`      | Development previews and mock experiments |
| `src/nucleus/title/`    | Title screen, camera pursuit, menu reactions, particle trails and field shader         |
| `src/game/`             | Particle names and reaction products available for the current goal and laws           |
| `src/logic/`            | Formula conversion, proof construction, theorems and verification                      |
| `src/render/`           | Three.js chamber, particle models, beam trajectories, detector and shaders             |
| `src/audio/`, `src/ui/` | Audio playback and shared instrument controls                                          |
| `public/`               | Models, textures, fonts, sound, original asset credits and license notices             |

To change a puzzle, edit its [campaign row](docs/campaign.md#editing-experiments). To change the writing, open the matching chapter under [story](src/nucleus/story/). For example, 1.04 uses [chapter-1.txt](src/nucleus/campaign/chapter-1.txt) for its samples and target, [1.04.md](src/nucleus/story/chapter-1/en/1.04.md) for its lines and [triggers.ink](src/nucleus/story/chapter-1/triggers.ink) for speakers and timing. The [story guide](docs/story.md) covers titles, shared text and translation.

Start with [main.ts](src/nucleus/main.ts) for navigation and [controls.ts](src/nucleus/ui/controls.ts) for the game controls. The [action color guide](src/nucleus/ACTIONS.md) covers the console, footer keys and dialogs.

For a collision, [reactions.ts](src/game/reactions.ts) computes the products the chosen samples can yield. [verification.ts](src/logic/verification.ts) translates the supporting proof into Fitch lines, citations and subproofs for [fitch-js](https://www.npmjs.com/package/fitch-js). [boom.ts](src/nucleus/boom/boom.ts) prepares the results for inspection. [scopes.ts](src/nucleus/scopes.ts) applies each extraction or return and determines where the result is available.

Use `npm run typecheck` for strict TypeScript checking. `npm run build` builds the game and `npm run preview` serves the local build. Review gameplay manually in landscape at **1920 × 1080** or higher. Mute the browser before interacting.

The original asset sources and notices are in [sources.txt](public/sources.txt) and [licenses.txt](public/licenses.txt).

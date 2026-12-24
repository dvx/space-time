# Spacetime

Spacetime is a 3D puzzle game about discovering natural deduction through particle experiments. Build particles in the Synth, run the accelerator and inspect the results in BOOM.

**Chapter 0 · First experiments** is the only playable chapter. Enter the chamber to read the letter from Gammatomics and start **0.01 · The Synth**. Space advances the dialogue and Esc skips the exchange. The Guide offers hints and walkthroughs. Open it during either of the first two lessons to reread the letter.

The first lesson ends when you drag Rho onto the workbench in the Synth. Choose **Replay** to try again or **Next** to start **0.02 · First light**. Voss introduces a live sample of Rho. Run it through the accelerator and recover it in the **Branching Outcome Observation Matrix (BOOM)**.

**0.09 · The empty chamber** introduces alternate universes. Open a track with a virtual Delta, then click the track numbers on the left to switch tracks. **EXP-001** is always the original. From 0.10 onward the final target stays visible while you work on another track.

Complete **0.14 · Echo symmetry** to unlock its star in the Singularity and open **0.15 · Same shape**. Finishing all fifteen main assignments unlocks **The missing nucleus**, the optional challenge.

To [edit or translate the tutorial](docs/tutorial.md), start with the [letter](src/nucleus/tutorial/en/intro.md), [The Synth](src/nucleus/tutorial/en/0.01.md), [First light](src/nucleus/tutorial/en/0.02.md) or the [shared Ink triggers](src/nucleus/tutorial/triggers.ink).

The [campaign proposal](docs/campaign-proposal.md) covers the story and the planned chapters. The [previous campaign](docs/previous-campaign.md) preserves all 43 old assignments, including the original data and a comparison with the new sequence.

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

In the chamber, use the footer key to open and close the **Synth**. Drag between particles to spin the drawer, or use the left and right arrow keys or mouse wheel. Drag a particle or its name onto the workbench. **Save draft** keeps its shape across experiments. You can build with the target in the Synth. To run it, you need a sample in your collection.

In BOOM, inspect a branch. The **Synth** key glows when you hover over an editable cloud or draft. Click the cloud or draft to open the editor. The other arm of a fork stays fixed. Press **Synth** to close the editor.

Switching tracks lets you see which samples are available. A result that depends on a virtual particle stays on its track and any tracks below it. A result made entirely from original samples, or an instance of a law, is available on the original track too.

To send a prediction back, run one sample alone on an alternate track. Click the small wormhole in the center of BOOM or zoom in on it to reveal the Resonance. The virtual particle is its nucleus and the sample you ran is its satellite.

The arrow on **Extract** points to the receiving track. Choose **Extract ↑ EXP-001** when the destination is the original track. The wormhole draws in BOOM and the Resonance moves into that track’s collection on the left.

**Discoveries** is a read-only reference. To use an unlocked law, run empty. In BOOM, click the **Singularity**, the black sphere where the beam meets the outer ring. It stays on the beam as you drag. Click it again to return to BOOM.

Hover over a star to see its law. Click the star or scroll in over it to inspect the law. Click each distinct cloud shape to fill all its copies in the Synth. **Extract** keeps the complete Resonance.

The Synth asks **Discard draft?** only if leaving would lose a new structure. Choose **Stay** to keep editing. Returning to BOOM keeps your draft automatically.

## Code

| Directory               | Responsibility                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------- |
| `src/nucleus/`          | Campaign, tutorial, Synth, nested experiments, inspection, controls and saved progress |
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

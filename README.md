# Spacetime

A 3D puzzle game about discovering natural deduction through particle experiments. Nucleus is the main game. Temporal Tracks is a work-in-progress prototype for how players can build and inspect a derivation in the accelerator.

## Local development

Use Node.js 22.12+ or Node.js 20.19+ on the 20.x line.

```sh
npm ci
npm run dev
```

Open the address Vite prints. The default routes are listed below.

| Route                                                                   | Contents                                                              |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------- |
| [/](http://localhost:5173/)                                             | Nucleus campaign, Synth, ATLAS and Discoveries                        |
| [/prototypes/derivation/](http://localhost:5173/prototypes/derivation/) | Temporal Tracks, including Relay, Spectator Effect and Chain Reaction |

The prototype opens Chain Reaction at its four-track checkpoint on a fresh save. Choose **M → Start from beginning** to see the branches open. Each entry has its own save key. Browser saves belong to the origin, including the port.

## Code

| Directory                | Responsibility                                                                                                 |
| ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `src/logic/`             | Formula conversion, proof construction, theorem proofs and verification                                        |
| `src/game/`              | Match samples to possible reactions, filter products by the active goal and available laws, and name particles |
| `src/nucleus/`           | Campaign, levels, tutorial, Synth, inspection, chamber controls and saved progress                             |
| `prototypes/derivation/` | Experimental interactions, proof timeline, track drawing, and prototype save state                             |
| `src/render/`            | Three.js chamber, particle models, beam trajectories, detector and shaders                                     |
| `src/audio/`, `src/ui/`  | Audio playback and shared instrument controls                                                                  |
| `public/`                | Models, textures, fonts, sound, original asset credits and license notices                                     |

For a collision, start with `src/game/reactions.ts`. It asks which products the chosen samples can yield and calls the runtime verifier. `src/logic/verification.ts` translates the supporting proof into Fitch lines, citations and subproofs for [fitch-js](https://www.npmjs.com/package/fitch-js). The adapters retain the postfix keys used by both games and track open assumptions. The ATLAS renderer receives the verified candidates.

Use `npm run typecheck` for strict TypeScript checking. `npm run build` compiles both entries and `npm run preview` serves the local build. Review gameplay manually in a muted landscape browser with a mouse and keyboard.

The migration uses the Nucleus checkout at `0aed26c` and Temporal Tracks at `d9d061c`. The original asset sources and notices are in [sources.txt](public/sources.txt) and [licenses.txt](public/licenses.txt).

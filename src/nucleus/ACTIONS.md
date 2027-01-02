# Console action colors

Choose the color from what happens **on this click**. The same action keeps its color in every view. The palette lives at the top of [base.css](./styles/base.css). Reuse its tokens for every button.

| Intent | Color | When to use it | Examples |
| --- | --- | --- | --- |
| `neutral` (default) | Ivory `--neutral` | Navigate, inspect, undo or open a confirmation | Undo, Back, Replay, Leave BOOM, Restart |
| `operate` | Amber `--operate` | Start the accelerator or open the station map | Run, Map |
| `synth` | Cyan `--synth` | Open, edit or close a draft | Synth, editable clouds |
| `commit` | Mint `--commit` | Keep a result, record a proof step, save or advance | Extract, Save draft, Inject, Lock in, Next |
| `danger` | Red `--danger` | Clear a draft, delete an item or confirm a discard | Reset, Discard, Confirm Restart, remove saved draft |
| Disabled | Grey `--unavailable` | Set the native `disabled` property. Keep the button visible and still. | Synth on a read-only result, Extract before a draft is ready, Run during acceleration |

## Adding a control

- Set `data-intent` on the button. Use `var(--action)` for the label, border or fill. The footer keys and dialogs use [deck.css](./styles/deck.css) and [dialogs.css](./styles/dialogs.css).
- Update the intent when a command changes. See [controls.ts](./ui/controls.ts) for chamber controls. Pass the intent as the third argument to a shared dialog action.
- Give the primary action a solid face. Keep Extract beside the inspected result, grey until a valid result is ready and mint when available.
- Stripes are opt-in. Use `data-hazard` on Reset (clears the draft), Inject and Lock in (apply an edit), and Extract (records the result). The Run switch has its own striped edge.
- Put Japanese text in a `lang="ja"` element or a `data-jp` attribute on the control. For changing labels, read the attribute with CSS `attr(data-jp)` to avoid relying on stylesheet encoding.
- Keep the physical footer keys and experiment display unchanged on hover. Raised keys travel 2px when pressed.
- Hover strengthens the existing color on floating controls and in popovers. The title menu’s vermilion selection, particle colors and track colors have separate meanings.

## Placement and type

- Use the Spacetime icon alone for the main menu button at top left. Confirm before returning to the main menu. Keep Settings at top right.
- Place the amber Map key beside the recessed Doto display at bottom left. The map projects both in place while the physical deck fades with the chamber. The key toggles the map. Both readouts are passive. Place the report above Gammatomics and the Archive below. In the report, only the puzzle row beneath **Next Assignment** is clickable. Keep the main menu and Settings above the map.
- Center the Synth key in the footer. Keep the hex outline and label fixed. Fill six adjoining triangles counterclockwise on open and clear them clockwise on close. Use the normal matte key in the story. Reserve its glow for hovering over an external control that opens the Synth, such as an editable cloud or draft in BOOM. In BOOM enable the key only to close the Synth.
- Put Hint, Guide and Discoveries at bottom right. Run and Leave BOOM float above them. Restart sits above Run and requires confirmation. Keep Replay and Next in the centered completion panel.
- Only Synth drafts have Undo, including Ctrl/Cmd+Z. Place Undo above Reset to the right of the draft. Save draft, Inject and Lock in share the left position and Run’s pointer pull.
- In the chamber, center the transparent premise palette vertically in two columns. In the Synth, hide both side panels and move their contents into the drawer.
- Use Barlow Condensed 700 (`--condensed`) for controls, headings and particle names. Use 16 px for particle names on both the palette and Synth shelf. Use Share (`--mono`) for experiment codes, numbers, keyboard shortcuts and formulas, Shippori for Japanese and Space Grotesk for paragraphs.

## Resolution and the drafting table

- Design at **1920 × 1080**. [consoleLayout](./synth/workbench.ts) scales the controls with the smaller of the two viewport ratios. A 16-unit label uses `calc(16 * var(--ui))` in CSS. At 3840 × 2160 it occupies 32 CSS pixels. Leave the camera and pointer in viewport coordinates.
- Both palettes use a 72-unit particle and 108-unit button. Only the target gets a larger preview. Fill each section in pairs from top to bottom, then left to right. Space columns across the full width. The arrows are fixed guides that let pointer input pass through.
- Start with available premises and conclusions grouped under their originating [experiment colors](./chamber/tracks.ts). Follow with loose parts and Invert, Saved in mint, and the target in amber or its active track color. Repeat a formula wherever it serves a separate role. Inherited premises keep their original bracket.
- Drag between particles to spin the whole strip. The wheel and arrow keys move through the same continuous loop. Move the grid, brackets, labels and particles together all the way to the screen edges. Dragging the target onto the workbench uses the same interaction as any other part. Introductory assembly lessons keep their assigned inputs. Only samples in the current proof scope are available for chamber runs.
- On entry, darken the center first. On exit, reveal the chamber through the center first. Cue an arc just before each tile breaks away. Allow occasional independent arcs on intact tiles while open. Keep reassembly and shutdown quiet.
- The ruler uses the [EVA-UI Phase Plot](https://www.ff.bio/ui/evangelion/components/phase-plot) signed scale and [Topographic Map](https://www.ff.bio/ui/evangelion/components/topo-map) edge ticks. Read the pointer from center zero and hold the source tick during a drag. Fade the readout on exit.
- Render the moving particles together on the GPU. Faster motion lengthens the light trails and increases the ripple in the grid. Keep the ruler, brackets and labels sharp.

## Leaving the Synth

A **draft** is a particle structure built in the Synth. **Save draft** keeps that structure in the drawer. A **sample** is a particle in the collection that can be run in the chamber.

In the free Synth, check the whole draft against the entire drawer, including offscreen columns and the target, even when the player is editing one part. Skip the warning for any exact match or an empty workbench. Lessons track their own progress.

For a new draft, use the shared [warning](./ui/discard.ts). Ask **Discard draft?** with **Stay** and **Leave the Synth** in danger red. Escape keeps the draft. Saving stays on the workbench.

## Editing a BOOM cloud

Inspect a branch first. Click the empty cloud or the filled draft to open the Synth. The sample on the other arm stays fixed. Keep the focused inspection camera behind the moving hexes and the footer key depressed while the Synth is open.

Use **Lock in** for New Track and fork clouds, or **Inject** for a Singularity slot. **Reset** empties the workbench. Apply the empty cloud to clear an existing assignment. **Undo** restores the previous draft. Only **Extract** commits a valid result to the proof.

When leaving the Synth with **Esc** or **Synth**, compare the entire editable shape to its value when the editor opened, including particles from the drawer. Ask **Discard draft?** if it changed. **Stay** keeps the edit. **Leave the Synth** returns to the original cloud at the same zoom and preserves other assignments. An unchanged cloud closes without a warning.

After **Lock in**, switching results or zooming out asks **Discard draft?** whenever the editable cloud is filled, including shapes from the drawer. **Cancel** keeps the draft. **Discard** clears it and continues. The fixed arm of a fork never counts as a draft.

## Singularity

Completing **0.13** earns **Echo symmetry** and opens **0.14**. In **0.14**, players can choose the white cloud or the Singularity. Finishing either way unlocks the Singularity for earlier experiments. On replay, **0.13** has two solutions by design. Players can open **EXP-1** and return through the wormhole, or use **Echo symmetry** in the Singularity to extract `A -> A` directly on **EXP-0**.

Keep Discoveries read-only. When an unlocked law is available on an empty run, show the **Singularity** where the beam meets BOOM’s outer ring. Click the sphere to unfold the tesseract and dim BOOM. Click it again to refold the tesseract and return to BOOM.

The sphere grows at the moving beam tip. Keep its silhouette round from every angle and animate the electrical rim. Use BOOM’s beam highlight, brackets and hover label. Hover widens the rim. Keep the center pure black in both views. Only electrical arcs can cross it.

Dragging rotates the tesseract and BOOM together. Keep the sphere attached to the beam and the overview at a fixed scale. Hover over a star to see its law. Click the star to use BOOM’s inspection camera. During inspection, wheel up or press **←** for the previous star. Wheel down or press **→** for the next one.

Click a cloud to edit every copy of its shape in the Synth. Once any slot is filled, switching stars or zooming out asks **Discard draft?** Confirming clears the star’s assignments. **Extract** keeps the complete, verified theorem. From the star field, **Collapse Singularity** or **Esc** returns to BOOM.

## Particle targeting

- Use `palette.picker(key)` in both the collection and the Synth. The shared control draws the live particle above its name. Size it once with `--pick-size`. Keep resting particles clear of crosshairs.
- Use `palette.icon(key)` for target and diagram previews. The palette and drawer share the same Three.js model, framing, glow and transparency. Keep masks, color correction and edge falloff in [palette.ts](./ui/palette.ts). The grid and motion trails belong to the Synth surface.
- For another interactive element, use `data-reticle` on the control. It frames hover and keyboard focus. Keep physical keys and static diagrams out of targeting.
- For a 3D target, feed the existing hit or `model.bounds(path, camera, w, h)` to `reticle.point` each frame. Use canvas-local CSS pixels. Cyan follows the pointer, mint marks a valid drop or persistent selection. Call `reticle.select` for the latter. Pass `null` when a target goes away and call `reticle.clear()` on a scene change.
- Recompute the frame through every zoom step. Use the same branch as picking, including repeated particles. The frame follows the camera directly and its shading fades as the particle grows. Shared styling lives in [reticle.css](./ui/reticle.css).

## Visual review

Use a landscape browser at **1920 × 1080 minimum**. Mute it before interacting. The [main menu](http://localhost:5173/) opens the live campaign and the standalone Particle Synth. Both use the same saved drafts.

**Making a Superposition** in [Experiments](http://localhost:5173/?view=experiments) shows both Extract states. Run Rho alone, inspect the fork with Rho first and use Delta for the cloud.

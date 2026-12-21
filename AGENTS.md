# Spacetime

- Nucleus is the game. Work on the experimental derivation interaction in `prototypes/derivation/`.
- Reuse established libraries for capabilities they provide. See `src/logic/verification.ts` for the game adapter to `fitch-js`.
- Inspect the running game manually in a landscape browser. Mute the inspection session before interacting.
- Design for landscape with a mouse and keyboard as the primary controls. Phones may use the same layout. Never optimize for, preview, or test in portrait orientation. Never create a portrait layout. Do not add phone-specific designs.
- Do not add tests, test scripts, or test suites. Keep the runtime logic that checks the player's proofs.
- Review visually in landscape only, using high standards for design, interaction, clarity, restraint, and product judgment. No automated tests.
- Keep the tokamak camera orbit horizontal. Dragging up or down must never change the chamber camera height or pitch. The black event display has its own unrestricted 3D camera centered on the collision.
- Stationary particle inspection moves the actual 3D camera through progressively revealed layers. Keep the surrounding chamber visible and softly out of focus. A click outside the particle returns to the prior camera position. Never start inspection during a run.
- Preserve the luminous, gently drifting particle clouds. Keep letters and logic symbols out of the 3D particles. Use Check formula for conventional notation.

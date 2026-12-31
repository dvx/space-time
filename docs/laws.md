# Spacetime law names

**Formal logic stays in the design notes and proof engine. Players see Gammatomics names.** This is the master reference for the game, including development previews. Use it for the map, experiment titles, Guide, Discoveries, objectives, dialogue, instrument labels, tooltips, accessibility text and errors.

[Particles](#particles-and-tracks) · [Basic reactions](#basic-reactions-and-track-controls) · [Solo shortcuts](#solo-shortcuts) · [Collision shortcuts](#collision-shortcuts) · [Singularity stars](#singularity-stars) · [Naming audit](#naming-audit) · [Sources](#sources)

## How to read this list

**All 49 names are approved** across 13 basic reactions and track controls, 21 BOOM shortcuts and 15 Singularity stars. The status column records naming approval. The [live build notes](unlocks.md#what-ships-today) describe which experiments and rewards are playable.

The game reads [localized names](../src/nucleus/story/shared/en/laws.md) by rule or star key. BOOM, the Singularity and Discoveries share these labels. Experiments inherit the law name unless the writer supplies an [experiment title](story.md#experiment-titles). Set the unlock separately in the [campaign row](campaign.md#editing-experiments).

The [campaign](campaign.md) sets the experiment IDs. [Unlocks](unlocks.md) sets availability and exact products. Use the in-universe column here for names. A lesson title tells the player what they’re investigating. A reaction label tells them what produced this particular result. One run can show several different laws.

**Keep related discoveries recognizable.** When a law carries a scientist’s name, use that surname on its Singularity star and every related BOOM shortcut. Keep the numbering consistent across the family. The rest of the name identifies the individual discovery.

### One Pion run

Run Pion alone in [9.01 with all unlocks](http://localhost:5173/?view=chamber&unlock=all&experiment=9.01). The three results below each show their own law and particle name on hover. When zoomed in, the same law appears above the output.

| Former hover in BOOM | What the player can see | Approved hover |
| --- | --- | --- |
| `Material implication: Plixite` | Rho leaves the center with a shell. Delta takes the other arm of the fork. | `Orbital decay: Plixite` |
| `Contraposition: Kappa` | Delta moves to the center, Rho goes into orbit and each gains a shell. | `Polarity reversal: Kappa` |
| `Absorption: Teson` | Rho stays at the center and also appears beside Delta in the orbiting Bond. | `Orbital echo: Teson` |

**Orbital recovery** takes Plixite back to Pion. The [9.03 star](../src/nucleus/campaign/chapter-9.txt) **Orbital equilibrium** gives the complete Symmetry between those two forms. Each has its own unlock.

## Particles and tracks

| Formal vocabulary for the team | In-universe vocabulary | What matters on screen |
| --- | --- | --- |
| Atom, proposition | Particle | `A` through `E` stand for Rho, Delta, Sigma, Tau and Lambda. |
| Negation `¬A` | Inversion, shell | Each shell encloses the entire selected shape. Rho-1 and Rho-3 remain distinct. |
| Conjunction `A ∧ B` | Bond | Left and right parts keep their order. |
| Disjunction `A ∨ B` | Superposition | A fork has two arms. Either or both may hold. |
| Conditional `A → B` | Resonance | The nucleus is the input. The satellite is the output. |
| Biconditional `A ↔ B`, IFF | Symmetry | The two loops hold the endpoints. Either direction can be extracted. |
| Premise, conclusion, proof | Starting sample, target, experiment | A draft in the Synth supplies a shape. A sample can run in the chamber. |
| Assumption, subproof, discharge | Virtual particle, branch, return | The opening particle is always virtual, even when it’s a compound. The branch also inherits samples from above. |
| Inference, derived rule | Reaction, shortcut | BOOM offers a product of the loaded samples. |
| Theorem, uniform substitution | Law, star, filling a shape | The Singularity gives a whole particle on EXP-0. Matching slots take the same shape. |

## Basic reactions and track controls

The 13 entries below cover the basic operations that can label an outcome. IDs refer to the [current route](campaign.md#required-route). For earlier passage IDs see the [historical ID map](campaign.md#live-to-planned-ids).

| First use · key | Formal rule | In-universe name | Status | What happens |
| --- | --- | --- | --- | --- |
| 1.01 · `r` | Reiteration | **Recirculation** | Approved | Run one sample and recover it unchanged. |
| 1.02 · `adj` | Conjunction introduction, adjunction | **Bond** | Approved | Bind two samples in either order. Even opposite particles can form a Bond. |
| 1.03 · `s` | Conjunction elimination, simplification | **Separation** | Approved | Run a Bond and recover either part. |
| 1.04 · `mp` | Modus ponens, conditional elimination | **Scatter** | Approved | Match the whole nucleus to release the satellite. Pion and Rho give Delta. |
| 1.05 · `mt` | Modus tollens | **Backscatter** | Approved | Hit the Resonance with the inverted satellite to recover the inverted nucleus. Pion and Delta-1 give Rho-1. |
| 1.06 · `dn` | Double negation | **Double inversion** | Approved | Add or remove two outer shells in a solo run. The 1.01 preview is inspection only. |
| 3.01a · `add` | Addition, disjunction introduction | **Superposition influx** | Approved | Fill the cloud on either side of a known sample. Extract the whole fork. |
| 3.03a · `mtp` | Disjunctive syllogism, DS | **Superposition collapse** | Approved | Match one arm with its inversion to release the other. |
| 5.01 · `ass` | Assumption | **New track** | Approved | Shape the white cloud. Extract the virtual particle to open a branch. Nesting opens in 5.06. |
| 5.01 · `cd` | Conditional derivation, conditional introduction | **Resonant Tunneling** | Approved | The wormhole sends a Resonance up one track to the parent universe. The opening virtual particle becomes its nucleus and the loaded sample becomes its satellite. |
| 6.04 · `id` | Indirect derivation, negation introduction | **Annihilation** | Approved | An opposite pair opens a central return on a branch. It adds one shell to the opening particle, even if that particle already has shells. |
| 7.01 · `be` | Biconditional elimination | **Symmetry Separation** | Approved | Take either Resonance from the two loops. |
| 7.03 · `cb` | Biconditional introduction, CB | **Symmetry Superposition** | Approved | Collide two reversed Resonances to form a two-loop Symmetry. The ordinary Bonds remain available. |

**Keep Voss’s Berkeley mnemonic.** The [1.04 lesson](../src/nucleus/story/chapter-1/en/1.04.md#berkeley-rhyme) introduces Scatter. Voss keeps “Match the middle, solve the riddle” and asks the player to knock Delta out of orbit.

**Use the full reaction names.** Superposition on its own names the fork. Symmetry Superposition names the reaction that produces the figure eight. In the empty chamber, New track names the action and virtual particle describes the sample that opens the branch.

## Solo shortcuts

Each row is one earned shortcut. `⊢` separates the input from the result. `⇄` means one unlock covers both directions. The four shell conversions in Chapter 8 and the two orbital conversions in Chapter 9 have separate unlocks.

| Earned · key | Formal rule | In-universe name | Status | Input and product |
| --- | --- | --- | --- | --- |
| 2.02 · `reverseBond` | Commutativity of conjunction | **Bond reversal** | Approved | `A ∧ B ⊢ B ∧ A` |
| 2.04b · `association` | Association | **Bond shift** | Approved | `(A ∧ B) ∧ C ⇄ A ∧ (B ∧ C)` |
| 5.10 · `exportation` | Exportation | **Nuclear fission** | Approved | `(A ∧ B) → C ⊢ A → (B → C)` |
| 5.14 · `permutation` | Permutation | **Nucleus exchange** | Approved | `A → (B → C) ⊢ B → (A → C)` |
| 5.15 · `contraposition` | Contraposition, transposition | **Polarity reversal** | Approved | `A → B ⊢ ¬B → ¬A` |
| 5.B2 · `importation` | Importation | **Nuclear fusion** | Approved | `A → (B → C) ⊢ (A ∧ B) → C` |
| 5.R2 · `absorption` | Absorption | **Orbital echo** | Approved | `A → B ⊢ A → (A ∧ B)` or `A → (B ∧ A)` |
| 8.03 · `reverseSuperposition` | Commutativity of disjunction | **Superposition reversal** | Approved | `A ∨ B ⊢ B ∨ A` |
| 8.05 · `deMorgan1Out` | De Morgan I, outward | **De Morgan Fission I** | Approved | `¬(A ∨ B) ⊢ ¬A ∧ ¬B` |
| 8.06 · `deMorgan1In` | De Morgan I, inward | **De Morgan Fusion I** | Approved | `¬A ∧ ¬B ⊢ ¬(A ∨ B)` |
| 8.08 · `deMorgan2In` | De Morgan II, inward | **De Morgan Fusion II** | Approved | `¬A ∨ ¬B ⊢ ¬(A ∧ B)` |
| 8.09 · `deMorgan2Out` | De Morgan II, outward | **De Morgan Fission II** | Approved | `¬(A ∧ B) ⊢ ¬A ∨ ¬B` |
| 8.B1 · `contraction` | Contraction, disjunction idempotence | **Coalescence** | Approved | `A ∨ A ⊢ A` |
| 8.R1 · `distribution` | Distribution and factoring | **Shared binding** | Approved | `A ∧ (B ∨ C) ⇄ (A ∧ B) ∨ (A ∧ C)` |
| 9.01 · `materialOut` | Material implication, outward | **Orbital decay** | Approved | `A → B ⊢ ¬A ∨ B` |
| 9.02 · `materialIn` | Material implication, inward | **Orbital recovery** | Approved | `¬A ∨ B ⊢ A → B` |
| 9.08 · `peirce` | Peirce’s deduction | **Peirce’s Feedback** | Approved | `(A → B) → A ⊢ A` |

**De Morgan’s two Symmetries.** In the First Symmetry (I), the single outer shell encloses a Superposition. In the Second Symmetry (II), it encloses a Bond. Fission splits one shell across both parts. Fusion gathers the two shells into one. Both operations change the connector.

## Collision shortcuts

| Earned · key | Formal rule | In-universe name | Status | Inputs and product |
| --- | --- | --- | --- | --- |
| 7.06 · `bondSub` | Substitution in a conjunction | **Bond transmutation** | Approved | `A ∧ B, A ↔ C ⊢ C ∧ B` or `A ∧ B, B ↔ C ⊢ A ∧ C`. |
| 7.R1 · `conditionalSub` | Substitution in a conditional | **Resonance transmutation** | Approved | `A → B, A ↔ C ⊢ C → B` or `A → B, B ↔ C ⊢ A → C`. |
| 8.11 · `transfer` | Disjunction transfer | **Superposition transmutation** | Approved | `A ∨ B, A → C ⊢ C ∨ B`. Either arm can change. |
| 8.12 · `resolution` | Resolution | **Destructive interference** | Approved | `A ∨ B, ¬A ∨ C ⊢ B ∨ C` or `C ∨ B`. Opposite arms cancel across two forks. |

**7.06 · Both positions.** One unlock covers both positions. Each [BOOM branch](../src/logic/collision-shortcuts.ts) replaces one matching part and leaves the other in place. If both match, offer both distinct results. For example, `A ∧ A` and `A ↔ C` yield `C ∧ A` and `A ∧ C` on separate branches.

**Superposition collapse** frees one arm intact, even if that arm contains another fork. **Destructive interference** joins the two surviving arms into a new fork. **Annihilation** closes a track and sends a result to its parent.

## Singularity stars

A star supplies the **entire** pattern. A BOOM shortcut works on a loaded sample. For example, **Exchange** makes a Resonance, **Bond reversal** flips a loaded Bond and **Mutual exchange** makes a Symmetry. These have three different rewards.

All 15 stars have [proof builders](../src/logic/theorems.ts) and are playable in the [Singularity preview](../README.md#singularity-preview). The required route awards nine, challenges award five and practice awards one (8.10). The T numbers are internal references to [Parsons, Chapter 2, pp. 44–46](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%202%20Aug%202013.pdf#page=44).

| Earned | Formal law | In-universe name | Status | Complete pattern |
| --- | --- | --- | --- | --- |
| 5.04 | Identity, T1 | **Echo symmetry** | Approved | `A → A` |
| 5.06 | T2, formerly “Simplification” in the preview | **Spectator effect** | Approved | `A → (B → A)` |
| 5.08 | Commutativity of conjunction, one direction | **Exchange** | Approved | `(A ∧ B) → (B ∧ A)` |
| 6.11 | Noncontradiction, T36 | **Inverted Bond** | Approved | `¬(A ∧ ¬A)` |
| 7.07 | Commutativity of conjunction, T24 | **Mutual exchange** | Approved | `(A ∧ B) ↔ (B ∧ A)` |
| 8.02 | Proof by cases, common conclusion | **Common return** | Approved | `((A → C) ∧ (B → C)) → ((A ∨ B) → C)` |
| 8.07 | De Morgan I, T66 | **De Morgan’s First Symmetry** | Approved | `¬(A ∨ B) ↔ (¬A ∧ ¬B)` |
| 9.03 | Material implication, T46 | **Orbital equilibrium** | Approved | `(A → B) ↔ (¬A ∨ B)` |
| 9.09 | Peirce’s law, T23 | **Peirce’s Recurrence** | Approved | `((A → B) → A) → A` |

| Side experiment | Formal law | In-universe name | Status | Complete pattern |
| --- | --- | --- | --- | --- |
| 5.12 | Hypothetical syllogism, T4 | **Cascade transfer** | Approved | `(A → B) → ((B → C) → (A → C))` |
| 5.16 | Contraposition, T13 | **Reverse transfer** | Approved | `(A → B) → (¬B → ¬A)` |
| 5.B4 | Application, T3 | **Resonant capture** | Approved | `A → ((A → B) → B)` |
| 6.07b | Clavius’s law, T19 | **Clavius’s Principle** | Approved | `(¬A → A) → A` |
| 6.13 | Excluded middle, T59 | **Aristotle’s Antiparadox** | Approved | `A ∨ ¬A` |
| 8.10 | De Morgan II, T65 | **De Morgan’s Second Symmetry** | Approved | `¬(A ∧ B) ↔ (¬A ∨ ¬B)` |

**Two names to watch.** Echo symmetry is the existing name of a Resonance with matching endpoints. Its shape is still a Resonance. The old preview called T2 “Simplification”, a term also used for taking apart a Bond. Spectator effect preserves the original distinction.

## Naming audit

**28 December 2026 · Build `334ce7c`.** This audit records where the old labels came from. The last column describes how to keep the approved names consistent.

| Surface | Source in the audited build | Naming guidance |
| --- | --- | --- |
| BOOM hover and zoom | The old reaction list copied `previewTitle` into `reactionNames`. It also supplied the three formal labels for `mt`, `mtp` and `add`. | Look up the reaction by rule key. Use that same name for [hover](../src/nucleus/boom/boom.ts) and the [zoom heading](../src/nucleus/ui/pick-arrows.ts). Keep the exact output underneath, including unresolved slots. |
| Singularity | The old star list supplied the names for `t2` and `t4` to [law-view.ts](../src/nucleus/boom/law-view.ts). | Use the star’s own name before and after filling it. A completed star keeps its name even if the last internal step was a wormhole return. |
| Experiment picker, footer, browser title, Guide, restart prompt | The preview supplied the level titles. | Give each experiment a physical title. Use the same [title lookup](../src/nucleus/campaign/levels.ts) in the campaign and [development previews](../src/nucleus/dev/preview.ts). Review 6.05–06, 6.B1, 8.07, 8.13, 8.B2 and 9.09 alongside the 21 shortcut experiments. Keep the formal chapter headings in the campaign plan off the map. |
| Discoveries and unlock notices | Discoveries also copied preview titles. | Use the same law name as the instrument in [Guide diagrams](../src/nucleus/ui/guide.ts) and [Discoveries](../src/nucleus/ui/discoveries.ts), independently of the experiment title. |
| Recovery errors | [study.ts](../src/nucleus/study.ts) referred to a saved proof. | Describe the interrupted experiment and available action. |
| Dialogue, hints, accessibility and translations | [Story guide](story.md#voice-and-terminology), [chapter scripts](../src/nucleus/story/) and [shared English passages](../src/nucleus/story/shared/en/) | Use the same names in every view and language. Write about the visible particle, track or instrument. Show dialogue changes for approval first. |

**When adding a law**, record the formal name, key, pattern and physical name here together. Keep formal names, abbreviations, raw formulas and theorem numbers out of player-facing fallback text. The [verifier](../src/logic/verification.ts) keeps its existing rule keys. Internal steps such as `pr`, `dm` and `cases` do not create extra beams.

## Sources

- [Basic rules](../src/logic/inference.ts), [reaction products](../src/game/reactions.ts), [reward keys](../src/logic/shortcuts.ts), [solo shortcuts](../src/logic/solo-shortcuts.ts) and [collision shortcuts](../src/logic/collision-shortcuts.ts) establish what the game computes. The [particle catalogue](../src/game/particle-names.ts) names the results.
- The archived UI at `540de12:src/nucleus/study.ts` and `540de12:src/nucleus/chapter.ts` preserves Backscatter, Superposition, Spectator effect and Cascade transfer. The former tables at `52720ec:docs/unlocks.md` and `39aece7:docs/campaign-proposal.md` supply the other recovered names. Use today’s [unlock order](unlocks.md#unlock-order) and [branch returns](unlocks.md#empty-runs-and-branch-returns) in all cases.
- [The earlier dialogue draft](dialogue-draft.md) uses Backscatter and the former name “Selective release” for Superposition collapse. Its experiment numbers predate the current route.
- [Campaign curriculum sources](campaign.md#curriculum-sources) give the teaching sequence. For the distinction between basic and additional inference rules, see [forall x, Chapter 17](https://forallx.openlogicproject.org/html/Ch17.html) and [Chapter 19](https://forallx.openlogicproject.org/html/Ch19.html). The Gammatomics names belong to the fiction.

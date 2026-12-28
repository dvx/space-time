# BOOM and the Singularity

[Campaign and puzzle routes](campaign.md) · [Reactions](#reactions) · [Stars and shortcuts](#stars-and-shortcuts) · [Unlock order](#unlock-order) · [Late BOOM examples](#late-boom-examples) · [Live build](#what-ships-today)

**Proposed IDs.** [Stars and BOOM reactions](campaign.md#stars-and-boom-reactions) · [Chapter order](campaign.md#required-route) · [Live mapping](campaign.md#live-to-planned-ids)

| Run | What determines the outcome | Example |
| --- | --- | --- |
| Solo | Apply each learned solo move once to the whole sample. Include matching earned shortcuts automatically. | A Bond gives its parts. After 5.09 it can also give a reversed Bond. |
| Collision | Apply the two-input reactions learned in collision experiments. Preserve each distinct Bond order. | Two reciprocal Resonances give both Bonds and, from 7.03, a Symmetry. |
| Empty | White cloud opens a temporary track. The Singularity extracts a complete law fitted in the Synth. | Exchange gives the Resonance that reverses a chosen Bond. It can serve as one direction of a Symmetry. |

The Singularity returns a complete instantiated theorem. A matching BOOM reaction returns a consequence of the current input. Every learned move applies automatically when its input shape matches. See [Exchange](campaign.md#stars-and-boom-reactions).

## Reactions

The [required route](campaign.md#required-route) supplies every move needed to reach 9.09. Optional and challenging experiments can grant additional reactions. For example, 5.08 earns the Exchange star and optional 5.09 adds the automatic reversal.

### Solo products

| First use | Input → product | Rule | How it works |
| --- | --- | --- | --- |
| 0.02 | `A ⊢ A` | Recirculation | Run a single sample and extract it on the same track. |
| 1.04–05 (optional), 6.01 (required) | `¬¬X ⊢ X` and `X ⊢ ¬¬X` | Double negation | Add or remove two outer shells in one run. |
| 1.01 | `A ∧ B ⊢ A` or `B` | Separation | Choose either part. Run a nested Bond again to separate its parts. |
| 3.02 | `A ⊢ A ∨ B` or `B ∨ A` | Addition | Prove one arm and draft the other in the Synth. |
| 5.09 | `A ∧ B ⊢ B ∧ A` | Exchange | Run a Bond solo to reverse its parts. |
| 6.10 | `A → B ⊢ ¬B → ¬A` | Contraposition | The result is a complete conditional. MT takes an extra sample `¬B` and returns `¬A`. |
| 7.01 | `A ↔ B ⊢ A → B` or `B → A` | Symmetry extraction | Choose either direction. Each extraction yields one conditional. |
| 8.05–06 | `¬(A ∨ B) ⇄ ¬A ∧ ¬B` | De Morgan I | Move the outer shell to both arms and change the Superposition to a Bond. The reverse move restores the shell. |
| 8.08–09 | `¬(A ∧ B) ⇄ ¬A ∨ ¬B` | De Morgan II | Move the outer shell to both parts and change the Bond to a Superposition. The reverse move restores the shell. |
| 8.B1 | `B ∨ B ⊢ B` | Optional contraction | Identical arms yield their common value. |
| 9.01–02 | `A → B ⇄ ¬A ∨ B` | Material implication | Keep the output fixed and toggle the shell on the input when changing the connector. |
| 9.04–05 | `A → (B → C) ⇄ (A ∧ B) → C` | Importation (nested to Bond) and Exportation (Bond to nested) | Importation binds the inputs. Exportation takes them one at a time. |
| 9.06 | `A → (B → C) ⊢ B → (A → C)` | Permutation | Swap which input is assumed first. The output stays fixed. |
| 9.08 | `(A → B) → A ⊢ A` | Peirce’s deduction | The outer conditional must return the exact input of its inner conditional. |
| Research after 5.01 | `(A ∧ B) ∧ C ⇄ A ∧ (B ∧ C)` | Association | Keep the three parts in order and change the grouping. |
| Research after 5.01 | `A → B ⊢ A → (A ∧ B)` or `A → (B ∧ A)` | Conditional absorption | Bind the input to the output in either order. |
| Research after 8.02 | `A ∧ (B ∨ C) ⇄ (A ∧ B) ∨ (A ∧ C)` | Distribution and factoring | Distribute the shared part over both arms. Factoring extracts that part. |

### Collision products

| First use | Inputs | Extra result | How it works |
| --- | --- | --- | --- |
| 0.03 | `A`, `B` | `A ∧ B` and `B ∧ A` | Loading the same sample twice gives one distinct Bond. |
| 1.02 | `A`, `A → B` | `B` by modus ponens (MP) | Match the entire input, including any nested structure. |
| 1.03 | `A → B`, `¬B` | `¬A` by modus tollens (MT) | Negate the entire output. For `A → ¬B`, load `¬¬B`. |
| 1.06 | `A ∨ B`, `¬A` | `B` by disjunctive syllogism (DS) | Eliminate the arm contradicted by the second sample. To eliminate `¬A`, load `¬¬A`. |
| 6.04 | `Y`, `¬Y` inside a branch | Annihilation closes the track | Choose Annihilation to close the track. Choose Bond formation to keep it open. |
| 7.03 | `A → B`, `B → A` | `A ↔ B` | The output of each conditional must match the other’s complete input. |
| 7.06 | `A ∧ B`, `A ↔ C` | `C ∧ B` | Replace the left part using the forward direction of the Symmetry. |
| 8.11 | `A ∨ B`, `A → C` | `C ∨ B` by disjunction transfer | Replace the matching arm. The other arm keeps its position. |
| 8.12 | `A ∨ B`, `¬A ∨ C` | `C ∨ B` by Resolution | Cancel `A` and `¬A` and join the remaining arms. |
| Research after 7.06 | `A → B`, `A ↔ C` or `B ↔ C` | `C → B` or `A → C` | Use the reverse direction for the input and the forward direction for the output. |

Collision checks accept the two outer tracks in either load order. Internal order stays meaningful. In a branch give a direct clash priority. For equivalent outputs with the same scope and destination offer a single product. Preserve independent proof routes internally. The disjunction rule never exposes an arbitrary arm on a solo run.

### Empty runs and branch returns

| First | What appears | What the player actually gets |
| --- | --- | --- |
| 5.01 | White cloud | Assume the missing Rho on a temporary track. Inherit both Resonances. |
| 5.01 | Central wormhole after a solo run of `Y` | The opener `X` and result `Y` give `X → Y` on the parent. The first run returns `A → C`. |
| 5.04–05 | First star, then Singularity | Earn Echo in 5.04. On the teaching run in 5.05 show only the sphere. After that offer both empty-run destinations. |
| 5.06 | First nested cloud | Levels inherit samples. Inherited Rho can be recirculated on the inner track. |
| 6.04 | Annihilation under assumption `X` | Return `¬X` one level up. Assuming `A → B` and colliding `B` with `¬B` returns `¬(A → B)`. |
| 6.06 | Annihilation under assumption `¬X` | Return `X` one level up. Assuming `¬A` and colliding `B` with `¬B` returns `A`. |
| 6.08 | ID inside CD | Assume `C`, then `A`. Annihilation returns `¬A` one level up. The wormhole returns `C → ¬A` to EXP-0. |

## Stars and shortcuts

Each star gives the whole formula in the second column. To use a Symmetry as a conditional, run it solo and extract one direction.

| Earned | Star extracted whole | Application | Related solo discovery |
| --- | --- | --- | --- |
| 5.04 · Required · Echo symmetry, T1 | `A → A` | Fill the slot with `A ∧ B` to get `(A ∧ B) → (A ∧ B)`. | Recirculation is already available. |
| 5.06 · Required · Simplification, T2 | `A → (B → A)` | Choose `C` and `A`. MP with `C` gives `A → C`. | No solo move since that slot is undetermined. |
| 5.B4 · Challenging · Resonant capture (T3) | `A → ((A → B) → B)` | Choose `B` and `C`. MP with `B` gives `(B → C) → C`. | A solo input leaves the second slot free. |
| 5.08 · Required · Exchange | `(A ∧ B) → (B ∧ A)` | Choose `B` and `C`. MP with `B ∧ C` gives `C ∧ B`. | Optional 5.09 unlocks the reversed Bond solo. |
| 5.12 · Challenging · Hypothetical syllogism (T4) | `(A → B) → ((B → C) → (A → C))` | Apply MP with `A → B`, then `B → C`, to get `A → C`. | Star only. The final output depends on the second conditional. |
| 6.07b · Challenging · Clavius’s Law, T19 | `(¬A → A) → A` | Fill the slot with `B ∧ C`. MP with `¬(B ∧ C) → (B ∧ C)` gives the Bond. | Star only. |
| 6.09 · Challenging · Contraposition, T13 | `(A → B) → (¬B → ¬A)` | Apply MP with `A → B` to extract `¬B → ¬A`. | Optional 6.10 offers the complete conditional on a solo run. |
| 6.11 · Required · Noncontradiction | `¬(A ∧ ¬A)` | Fill the slot with `A ∧ B` to get `¬((A ∧ B) ∧ ¬(A ∧ B))`. | Star only. |
| 6.13 · Challenging · Excluded middle | `A ∨ ¬A` | Fill the slot with `B` to extract `B ∨ ¬B` without premises. | Star only. |
| 7.07 · Required · Mutual exchange, T24 | `(A ∧ B) ↔ (B ∧ A)` | Choose `C ∧ A` and `A` to exchange a whole Bond with a single particle. | Optional Exchange reverses a Bond solo. |
| 8.02 · Required · Common return | `((A → C) ∧ (B → C)) → ((A ∨ B) → C)` | Bind `A → C` to `B → C`. Apply MP with the Bond to get `(A ∨ B) → C`. | Star only. |
| 8.07 · Required · De Morgan I | `¬(A ∨ B) ↔ (¬A ∧ ¬B)` | Extract `¬(A ∨ B) → (¬A ∧ ¬B)` from the Symmetry and apply MP to the negated Superposition. | The solo reactions were earned at 8.05 and 8.06. |
| 8.10 · Challenging · De Morgan II | `¬(A ∧ B) ↔ (¬A ∨ ¬B)` | Extract `¬(B ∧ C) → (¬B ∨ ¬C)` from the Symmetry and apply MP to the negated Bond. | 8.08–09 teach the dual moves. |
| 9.03 · Required · Material implication | `(A → B) ↔ (¬A ∨ B)` | Extract `(¬A ∨ B) → (A → B)` from the Symmetry. MP converts the Superposition into a conditional. | 9.01 and 9.02 teach each conversion. |
| 9.09 · Required · Peirce’s Law, T23 | `((A → B) → A) → A` | Use the law as the second premise of Hypothetical syllogism to derive `A → A`. | 9.08 earns the solo deduction. |

**Awards.** The required route gives nine stars. Challenging experiments add six. The proposed Frege research proof would add one more.

## Unlock order

The Synth offers every connector and Invert in the tutorial. Drafting a Symmetry saves its shape. Proving one requires both conditionals on the same track. The collision that combines them becomes available in Chapter 7.

| Chapter | New capability | Why here |
| --- | --- | --- |
| 0 | All Synth parts, solo runs and collisions | Draft Bonds, Superpositions, Resonances, Symmetries and shells. Practice matching nested shapes before the proof lessons. |
| 1 | Separation, MP, MT and DS | A single collision shows which part of a conditional must match. The last proof uses the result of MP as the conditional for MT. |
| 2 | Compound inputs | Build a Bond that matches the entire input of a conditional. |
| 3 | Addition in both orders | Use a proven sample on one side and a draft on the other to prove the whole Superposition. |
| 4 | Compound conditionals and chains | Match a whole Superposition as one input. Chain two conditionals forward by MP and backward by MT. |
| 5 | Temporary assumptions, CD, stars and the Singularity | Assuming a missing input lets the player prove a conditional. Assuming a single particle and returning it gives the first theorem. |
| 6 | Annihilation and ID | The player can now assume the opposite of the target. A collision between any formula and its negation closes that assumption. |
| 7 | Symmetry extraction and formation | Two independent CD proofs can establish opposite directions of an equivalence. |
| 8 | Common return and De Morgan I | Two conditionals with the same output let the player prove that output from a Superposition. De Morgan I exposes both negations under a shell. |
| 9 | Material implication and Peirce’s deduction | Addition turns `¬A` into `¬A ∨ B`. Converting that Superposition to `A → B` gives the input needed to derive a contradiction. |

**Replay.** Restore the tools available at the start of the experiment. Keep Bond formation available when opposite samples collide. Accept any verified solution within the experiment’s tool limits.

## Late BOOM examples

Count the original sample and each distinct solo product once. For collisions, count each distinct output. Include all listed side rewards. The Superposition editor and branch controls have separate positions.

| Load | Finished products | Count |
| --- | --- | ---: |
| Solo `A` | `A`, `¬¬A` | 2 |
| Solo `A ∧ B` | `A ∧ B`, `¬¬(A ∧ B)`, `A`, `B`, `B ∧ A` | 5 |
| Solo `¬A ∧ ¬B` | Original, double inversion, `¬A`, `¬B`, reversed Bond and `¬(A ∨ B)` | 6 |
| Solo `A ↔ B` | Original, double inversion, `A → B` and `B → A` | 4 |
| Collide `A` with itself | `A ∧ A` | 1 |
| Collide `A` and `A → B` | Both Bond orders and `B` | 3 |
| Collide `A → B` and `B → A` | Both Bond orders and a Symmetry. No Cascade collision. | 3 |
| Collide `A → A` and `A ↔ B` | Both Bond orders plus `B → A` and `A → B` after both research substitutions. | 4 |
| Empty | Cloud and Singularity. Finished products depend on the draft. | 2 entrances |

### Nested Resonance

Run `A → (B → C)` solo. The last column counts the visible products after each unlock.

| Discovery | New products from this sample | Running count |
| --- | --- | ---: |
| 1.08 · Required · First supplied nested Resonance | `A → (B → C)`, `¬¬(A → (B → C))` | 2 |
| 6.10 Contraposition | `¬(B → C) → ¬A` | 3 |
| 9.01 Material implication | `¬A ∨ (B → C)` | 4 |
| 9.04 Importation | `(A ∧ B) → C` | 5 |
| 9.06 Permutation | `B → (A → C)` | 6 |
| Research · Absorption | `A → (A ∧ (B → C))` and `A → ((B → C) ∧ A)` | 8 |

**Proposed research only.** Three further results for `A → B` are `¬(A ∧ ¬B)`, `(A ∧ B) ↔ A` and `(A ∨ B) ↔ B`. See T37, T72 and T73 in the [Parsons theorem list](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%202%20Aug%202013.pdf#page=45).

## What ships today

[Live experiments](../src/nucleus/campaign/chapter-0.txt) award Echo at 0.13 and apply it at 0.14. [Level controls](../src/nucleus/campaign/levels.ts) already distinguish branch, inversion, Annihilation and disjunction controls. [The reaction code](../src/game/reactions.ts) offers Separation, Transfer, Double inversion and Backscatter when shapes match. Some introductions above mark when to explain a move that is already visible.

[The law builders](../src/logic/theorems.ts) cover T1–T4. [The reaction code](../src/game/reactions.ts) currently has an earned T4 collision. Retire that bonus product under the proposed solo-only policy. The chapter plan uses T4 by full instantiation and two transfers instead.

[Track handling](../src/nucleus/scopes.ts) determines where a result goes. [Verification](../src/logic/verification.ts) checks proof dependencies. For a new star, record the complete pattern, each distinct slot, award experiment and proof construction. For a new reaction, record the loaded shapes, exact outcome and dependencies. When two completed directions must justify a Symmetry, build a subproof for each direction by assuming its nucleus and firing the available conditional. This also covers the records supplied directly by the lab.

# BOOM and the Singularity

[Campaign](campaign.md) · [Unlock order](#unlock-order) · [Solo products](#solo-products) · [Collisions](#collision-products) · [Stars](#stars-and-shortcuts) · [Late BOOM examples](#late-boom-examples) · [Live build](#what-ships-today)

**BOOM** offers products of the loaded samples on the current track. **The Singularity** gives a complete law on EXP-0. Run the chamber empty, choose a star and fill each distinct variable once in the Synth. Repeated variables use the same shape.

## Unlock order

These are [proposed campaign IDs](campaign.md#required-route). The required route supplies every tool needed to reach 9.09. See [side prerequisites](campaign.md#side-experiment-prerequisites) and [early practice](campaign.md#early-practice) for when other experiments open.

| Timing | Availability |
| --- | --- |
| During a lesson | Basic rules work immediately. Double negation in 1.04 and Addition in 1.07 both work in either direction or order. |
| After a proof | Award the listed star or BOOM shortcut when the proof closes. Withhold each reward in the experiment that awards it, even on replay. |
| First solve | Only the Singularity opens in 5.05. The first solution to 6.04 must use Annihilation. |
| Replay | Restore the original premises and allow all earned tools except the experiment’s own reward and any tools excluded by the challenge. After 5.05 the Singularity also opens in earlier chamber experiments. Drafting exercises stay in the Synth. |

[Replaying 2.02](campaign.md#replay-and-discovery) takes three runs with Separation and Bond formation, two with the 5.08 Exchange star and MP, then one with 5.09 solo reversal. Prerequisites grant access. Any verified solution within the experiment’s limits counts.

## Reactions

Apply each available rule once to the whole input. Show each distinct product once per scope and destination, retaining independent proof routes internally. To apply another rule to a product, extract it and run it again.

### Solo products

| Available from | Basic rule | Input ⊢ product |
| --- | --- | --- |
| 0.02 | Recirculation | `A ⊢ A` |
| 1.01 | Separation | `A ∧ B ⊢ A` or `B` |
| 1.04 | Double negation · DN | `¬¬A ⊢ A` and `A ⊢ ¬¬A` |
| 1.07 | Addition | `A ⊢ A ∨ B` or `A ⊢ B ∨ A`. Run `A` alone and draft `B` in the Synth. |
| 7.01 | Symmetry extraction | `A ↔ B ⊢ A → B` or `B → A` |

| Earned after | Solo shortcut | Input ⊢ product |
| --- | --- | --- |
| 5.09 | Bond reversal | `A ∧ B ⊢ B ∧ A` |
| 5.10 | Exportation | `(A ∧ B) → C ⊢ A → (B → C)` |
| 5.B2 | Importation | `A → (B → C) ⊢ (A ∧ B) → C` |
| 5.R1 | Association, both directions | `(A ∧ B) ∧ C ⇄ A ∧ (B ∧ C)` |
| 5.R2 | Absorption, both orders | `A → B ⊢ A → (A ∧ B)` or `A → (B ∧ A)` |
| 6.10 | Contraposition | `A → B ⊢ ¬B → ¬A` |
| 8.05 | De Morgan I | `¬(A ∨ B) ⊢ ¬A ∧ ¬B` |
| 8.06 | De Morgan I | `¬A ∧ ¬B ⊢ ¬(A ∨ B)` |
| 8.08 | De Morgan II | `¬A ∨ ¬B ⊢ ¬(A ∧ B)` |
| 8.09 | De Morgan II | `¬(A ∧ B) ⊢ ¬A ∨ ¬B` |
| 8.B1 | Contraction | `B ∨ B ⊢ B` |
| 8.R1 | Distribution and factoring | `A ∧ (B ∨ C) ⇄ (A ∧ B) ∨ (A ∧ C)` |
| 9.01 | Material implication | `A → B ⊢ ¬A ∨ B` |
| 9.02 | Material implication | `¬A ∨ B ⊢ A → B` |
| 9.06 | Permutation | `A → (B → C) ⊢ B → (A → C)` |
| 9.08 | Peirce’s deduction | `(A → B) → A ⊢ A` |

The symbol `⇄` marks two solo products earned together. A Superposition alone never offers an arbitrary arm.

### Collision products

The two outer tracks accept either load order. Match each complete input, including nested structure. Keep distinct Bond orders. In a branch, give Annihilation priority while keeping Bond formation available.

| Available from | Basic rule | Inputs ⊢ product |
| --- | --- | --- |
| 0.03 | Bond formation | `A, B ⊢ A ∧ B` or `B ∧ A`. Identical samples give one distinct Bond. |
| 1.02 | Modus ponens · MP | `A, A → B ⊢ B` |
| 1.03 | Modus tollens · MT | `A → B, ¬B ⊢ ¬A`. For `A → ¬B`, load `¬¬B`. |
| 1.06 | Disjunctive syllogism · DS | `A ∨ B, ¬A ⊢ B` or `A ∨ B, ¬B ⊢ A`. To eliminate `¬A`, load `¬¬A`. |
| 6.04 | Annihilation | `Y` and `¬Y` close the active assumption by indirect derivation. |
| 7.03 | Symmetry formation | `A → B, B → A ⊢ A ↔ B` |

| Earned after | Collision shortcut | Inputs ⊢ product |
| --- | --- | --- |
| 7.06 | Substitute the left part of a Bond | `A ∧ B, A ↔ C ⊢ C ∧ B` |
| 7.R1 | Substitute a conditional’s input or output | `A → B, A ↔ C ⊢ C → B` or `A → B, B ↔ C ⊢ A → C` |
| 8.11 | Disjunction transfer on either arm | `A ∨ B, A → C ⊢ C ∨ B` or `A ∨ B, B → C ⊢ A ∨ C`. The other arm stays in place. |
| 8.12 | Resolution on either arm of either sample | Cancel opposite arms and join the survivors. In 8.B2, `A ∨ B, ¬A ∨ C ⊢ C ∨ B`, then `C ∨ B, ¬B ∨ C ⊢ C ∨ C`. |

### Empty runs and branch returns

| Lesson | Control | Effect |
| --- | --- | --- |
| 5.01 | White cloud | Assume `X` on a temporary track that inherits the parent’s samples. |
| 5.01 | Central wormhole | Run `Y` solo and return `X → Y` to the parent by CD. |
| 5.04–05 | First star and Singularity | Earn Echo at 5.04. Fill its slot at 5.05. Subsequent empty runs offer both destinations. |
| 5.06 | Nested cloud | Open another assumption. Each wormhole return closes one track. |
| 6.04 | Annihilation under `X` | ID returns `¬X` to the parent. |
| 6.06 | Annihilation under `¬X` | ID returns `X` to the parent. |
| 6.08 | ID inside CD | Assume `C`, then `A`. Annihilation returns `¬A` one level up. The wormhole returns `C → ¬A` to EXP-0. |

## Stars and shortcuts

The required route awards nine stars. Challenges award six more. Each star gives the whole formula shown below. A Symmetry can supply one conditional through solo extraction or change part of another sample through substitution.

| Earned after | Required star | Complete formula | Use |
| --- | --- | --- | --- |
| 5.04 | Echo symmetry · T1 | `A → A` | In 5.05 fill the slot with `A ∧ B`. In 5.B6 use `B → B` as the input to MP. |
| 5.06 | Simplification · T2 | `A → (B → A)` | In 5.07 apply MP with `C` to `C → (A → C)`. In 9.10 supply the first conditional. |
| 5.08 | Exchange | `(A ∧ B) → (B ∧ A)` | In 5.09 reverse a Bond by MP to earn solo reversal. In 7.07 fill the slots in both orders and combine the results. |
| 6.11 | Noncontradiction | `¬(A ∧ ¬A)` | In 6.12 fill the slot with `A ∧ B` and use the entire negation as the input to MP. |
| 7.07 | Mutual exchange · T24 | `(A ∧ B) ↔ (B ∧ A)` | In 7.B2 use 7.06 to exchange the parts of an inner Bond. In 9.06 use 7.R1 to reverse a conditional’s Bond input. |
| 8.02 | Common return | `((A → C) ∧ (B → C)) → ((A ∨ B) → C)` | In 8.03 prove `B ∨ A` from each arm separately. Fill the final slot with `B ∨ A`, then apply MP with the Bond of conditionals and with `A ∨ B`. |
| 8.07 | De Morgan I | `¬(A ∨ B) ↔ (¬A ∧ ¬B)` | In 8.B4 use 7.R1 to change the output of a conditional from `¬(B ∨ C)` to `¬B ∧ ¬C`. |
| 9.03 | Material implication | `(A → B) ↔ (¬A ∨ B)` | In 9.B1 use 7.R1 to replace the input of `(A → B) → C`. In 9.B2 extract the reverse direction for MT. |
| 9.09 | Peirce’s Law · T23 | `((A → B) → A) → A` | In [9.10](campaign.md#910--identity-from-three-axioms) chain Simplification with this law using Hypothetical syllogism and MP. |

| Earned after | Challenge star | Complete formula | Use |
| --- | --- | --- | --- |
| 5.12 | Hypothetical syllogism · T4 | `(A → B) → ((B → C) → (A → C))` | On replay, one MP solves 5.11 and a second solves 5.01. Use the star twice in 5.13. |
| 5.B4 | Resonant capture · T3 | `A → ((A → B) → B)` | In 5.B5 use MP and MT twice, first to get `¬(B → C)`, then `¬(A → (B → C))`. The same technique works on replay of 6.04. |
| 6.07b | Clavius’s Law · T19 | `(¬A → A) → A` | In 6.B3 fill the slot with `B ∧ C`, apply MP and use 5.09 to reverse the Bond. |
| 6.09 | Contraposition · T13 | `(A → B) → (¬B → ¬A)` | In 6.10 use MP to earn solo Contraposition. In 6.B1 use MT with `¬(¬C → ¬A)` to obtain `¬(A → C)`. |
| 6.13 | Excluded middle | `A ∨ ¬A` | In 8.B3 supply the Superposition for Common return. In 8.R2 bind `B ∨ ¬B` to `A` and distribute. |
| 8.10 | De Morgan II | `¬(A ∧ B) ↔ (¬A ∨ ¬B)` | In 8.B4 use 7.R1 to change the input of a conditional from `¬(A ∧ B)` to `¬A ∨ ¬B`. |

## Late BOOM examples

Count each distinct finished product once with all side rewards. The Addition editor and branch controls occupy separate positions.

| Load | Finished products | Count |
| --- | --- | ---: |
| Solo `A` | `A`, `¬¬A` | 2 |
| Solo `A ∧ B` | `A ∧ B`, `¬¬(A ∧ B)`, `A`, `B`, `B ∧ A` | 5 |
| Solo `¬A ∧ ¬B` | Original, double negation, `¬A`, `¬B`, reversed Bond and `¬(A ∨ B)` | 6 |
| Solo `A ↔ B` | Original, double negation, `A → B` and `B → A` | 4 |
| Collide `A` with itself | `A ∧ A` | 1 |
| Collide `A` and `A → B` | Both Bond orders and `B` | 3 |
| Collide `A → B` and `B → A` | Both Bond orders and a Symmetry | 3 |
| Collide `A → A` and `A ↔ B` | Both Bond orders plus `B → A` and `A → B` after 7.R1 | 4 |

### Nested Resonance

Run `A → (B → C)` solo. The counts assume the player earns the side rewards in the order shown.

| Lesson or reward | Additional products | Running count |
| --- | --- | ---: |
| 1.08 · First supplied nested Resonance | `A → (B → C)`, `¬¬(A → (B → C))` | 2 |
| 5.B2 · Importation | `(A ∧ B) → C` | 3 |
| 5.R2 · Absorption | `A → (A ∧ (B → C))` and `A → ((B → C) ∧ A)` | 5 |
| 6.10 · Contraposition | `¬(B → C) → ¬A` | 6 |
| 9.01 · Material implication | `¬A ∨ (B → C)` | 7 |
| 9.06 · Permutation | `B → (A → C)` | 8 |

## What ships today

In the [playable chapter](../src/nucleus/campaign/chapter-0.txt), 0.13 proves `A → A`. The [lab](../src/game/reactions.ts) makes Echo available during 0.14. [Completing 0.14](../src/nucleus/campaign/campaign.ts) unlocks it for other eligible experiments. The proposed campaign moves the award to 5.04 and the first use to 5.05.

The [theorem builders](../src/logic/theorems.ts) cover T1–T4. The live reaction code includes a T4 collision when the law is available. The planned campaign uses the complete T4 star and MP. [Track handling](../src/nucleus/scopes.ts) determines where a product goes. [Verification](../src/logic/verification.ts) checks its proof dependencies.

## Future research

A separate Frege experiment could start empty and prove `(A → (B → C)) → ((A → B) → (A → C))` by closing all three assumptions. The current 5.R3 supplies the two conditionals and awards no star. The 15 campaign stars exclude this proposal.

Other possible products of `A → B` are `¬(A ∧ ¬B)`, `(A ∧ B) ↔ A` and `(A ∨ B) ↔ B`. See T37, T72 and T73 in the [Parsons theorem list](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%202%20Aug%202013.pdf#page=45).

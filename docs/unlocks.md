# BOOM and the Singularity

[Campaign and puzzle routes](campaign.md) · [Reactions](#reactions) · [Stars and shortcuts](#stars-and-shortcuts) · [Unlock order](#unlock-order) · [Late BOOM examples](#late-boom-examples) · [Live build](#what-ships-today)

**Planning reference.** All IDs below use the proposed campaign. Use the [live mapping](campaign.md#live-to-planned-ids) for the playable chapter.

| Run | What determines the outcome | Example |
| --- | --- | --- |
| Solo | Apply each learned solo move once to the whole sample. Include matching earned shortcuts automatically. | A Bond gives its parts. After 2.09 it can also give a reversed Bond. |
| Collision | Apply the two-input reactions learned in collision experiments. Preserve each distinct Bond order. | Two reciprocal Resonances give both Bonds and, from 4.03, a Twin. |
| Empty | White cloud opens a temporary track. The Singularity extracts a complete law fitted in the Synth. | Exchange gives the Resonance that reverses a chosen Bond. It can serve as one direction of a Twin. |

BOOM offers all learned reactions that match the load. Stars instantiate complete theorems in the Singularity. The shortcuts below are automatic on solo runs. Loading two samples uses the collision rules.

## Reactions

First use is the teaching experiment. MP, MT and DN can already appear earlier in the current build. Match complete shapes. A range lists consecutive teaching experiments.

### Solo products

| First use | Input → product | Rule | Next dependency |
| --- | --- | --- | --- |
| 0.02 | `A ⊢ A` | Recirculation | In 2.04 compare staying local with a wormhole return. |
| 0.02, 1.15–16 | `¬¬X ⊢ X` and `X ⊢ ¬¬X` | Double negation (DN) | Visible at First light. Require removal at 1.15 and addition at 1.16. Reuse in 5.08 and 6.02. |
| 1.01 | `A ∧ B ⊢ A` or `B` | Separation | Extract both in 1.03. Recover two routes in 5.16. |
| 1.17 | `A ↔ B ⊢ A → B` or `B → A` | Twin extraction | Use the reverse direction in 1.17, the forward one in 4.01 and both in 4.02. |
| 2.09 | `A ∧ B ⊢ B ∧ A` | Exchange | Reuse inside a branch in 4.07. |
| 3.10 | `A → B ⊢ ¬B → ¬A` | Contraposition | Returns a complete Resonance. MT in 1.08 returns only the inverted nucleus. |
| 5.01 | `A ⊢ A ∨ B` or `B ∨ A` | Addition, editable fork | Draft one free arm. Needed in 5.04 and 6.07. |
| 5.05–06 | `¬(A ∨ B) ⇄ ¬A ∧ ¬B` | De Morgan I | Unpack the denied target in 5.09, 5.11, 5.13–14 and 6.01. |
| 5.08–09 | `¬(A ∧ B) ⇄ ¬A ∨ ¬B` | De Morgan II | Package the two manual trips in 5.10. The same shell motion covers both joints. |
| 5.15a | `B ∨ B ⊢ B` | Idempotence, contraction only | Collapse the shared destination in 5.15b. |
| 6.01–02 | `A → B ⇄ ¬A ∨ B` | Material implication | A fresh fork becomes the Pion needed by Peirce in 6.07–08. |
| 6.04–05 | `A → (B → C) ⇄ (A ∧ B) → C` | Importation and Exportation | 6.06 uses the same nested input with a changed target. |
| 6.06 | `A → (B → C) ⊢ B → (A → C)` | Permutation | Feed the second virtual input first. Compare with Importation. |
| 6.08 | `(A → B) → A ⊢ A` | Peirce’s deduction | Replay on a virtual sample to earn the complete law in 6.09. |
| Research after 1.05 and CD | `(A ∧ B) ∧ C ⇄ A ∧ (B ∧ C)` | Associativity | The middle pair changes position. Repeat with forks after 5.03. |
| Research after 2.01 | `A → B ⊢ A → (A ∧ B)` or `A → (B ∧ A)` | Conditional absorption | Compare both orders on a nested Resonance in the late-game table. |
| Research after 5.16 | `A ∧ (B ∨ C) ⇄ (A ∧ B) ∨ (A ∧ C)` | Distribution and factoring | The dual swaps Bond with fork. Earn each direction by solving it. |

### Collision products

| First use | Inputs | Extra result | Next use |
| --- | --- | --- | --- |
| 0.03 | `A`, `B` | `A ∧ B` and `B ∧ A` | The two ordinary orders remain available. Identical samples give one distinct order. |
| 1.07 | `A`, `A → B` | `B` by modus ponens (MP) | 1.09 after Separation, 1.11 twice, 1.13 after Bond formation. Repeat on a branch in 2.01. |
| 1.08 | `A → B`, `¬B` | `¬A` by modus tollens (MT) | 1.10 after Separation, 1.12 twice, 1.14 on a compound satellite, 1.16 after DN. Reuse inside CD in 3.09. |
| 3.04 | `Y`, `¬Y` inside a branch | Annihilation closes the track | See the return table below. At home no assumption can be discharged. |
| 4.03 | `A → B`, `B → A` | `A ↔ B` | Missing record in 4.04. Check both directions against the same complete endpoints. |
| 4.06 | `A ∧ B`, `A ↔ C` | `C ∧ B` | Substitute at the taught position. Teach the other position and Resonance forms on the research bench. |
| 5.02 | `A ∨ B`, `¬A` | `B` by disjunctive syllogism | Repeat with the other arm in 5.03. |
| 5.13 | `A ∨ B`, `A → C` | `C ∨ B` by redirecting one arm | Also redirect the right arm. This is needed to steer both arms in 5.15b. |
| 5.14 | `A ∨ B`, `¬A ∨ C` | `C ∨ B` by Resolution | Keep the two surviving arms. Aim at the complementary pair first. |
| Research after 4.06 | `A → B`, `A ↔ C` or `B ↔ C` | `C → B` or `A → C` | Replace the nucleus and the satellite independently. Both places can match a self-transfer. |

Collision checks accept the two outer tracks in either load order. Internal order stays meaningful. In a branch give a direct clash priority. For equivalent outputs with the same scope and destination offer a single product. Preserve independent proof routes internally. The fork rule never exposes an arbitrary arm on a solo run.

### Empty runs and branch returns

| First | What appears | What the player actually gets |
| --- | --- | --- |
| 2.01 | White cloud | Assume the missing Rho from 1.11. EXP-1 inherits both supplied Resonances. Virtual Rho stays on EXP-1. |
| 2.01 | Central wormhole after a solo run of `Y` | An opener `X` and result `Y` give `X → Y` on the parent. In the relay Sigma gives `A → C` at EXP-0. |
| 2.04–05 | First star, then Singularity | Earn Echo in 2.04. On the teaching run in 2.05 show only the sphere. After that offer both empty-run destinations. |
| 2.06 | A second cloud inside a branch | Nesting is available from 2.01. Show it explicitly here. Extracting a theorem from any track publishes it at EXP-0. |
| 3.04 | Annihilation after opening with `X` | A local clash gives `¬X` to the immediate parent. The collision pair can have a completely different shape. |
| 3.06 | Annihilation after opening with `¬X` | A local clash gives `X` to the immediate parent. For a target with a shell, choose its interior as opener. |
| 3.08 | Annihilation on a nested track | Return `¬A` one level. Run it solo to complete the outer CD. |

**3.08.** EXP-0 supplies both Resonances. EXP-1 assumes `C`. EXP-1-1 assumes `A`. Both `B` and `¬B` depend on both assumptions. ID discharges `A`, so `¬A` still depends on `C`. CD discharges `C` and returns `C → ¬A` to EXP-0.

## Stars and shortcuts

The first three columns show what the player earns and where it matters. Only the last column adds an automatic reaction to a solo run. A puzzle that proves a law may use a reaction earned earlier. Each matching shape gets the learned result regardless of which star the player last inspected.

| Earned | Star extracted whole | Application | Related solo discovery |
| --- | --- | --- | --- |
| 2.04 · Echo symmetry, T1 | `A → A` | 2.05 substitutes the first Bond for both occurrences. 6.10 reconstructs this star from three others. | Recirculation already exists. |
| 2.06 · Spectator effect, T2 · Simplification | `A → (B → A)` | 2.07 chooses the spectator freely. 6.10 fills it with Pion. | The loaded sample alone leaves a slot free. |
| 2.B1 · Resonant capture, T3 | `A → ((A → B) → B)` | 2.B2 supplies `B` and calls for `(B → C) → C`. Optional. | The satellite needs a draft. |
| 2.08 · Exchange | `(A ∧ B) → (B ∧ A)` | 4.07 uses both slot orders. | 2.09 reverses a solo Bond. |
| 2.11 · Cascade transfer, T4 · Hypothetical syllogism | `(A → B) → ((B → C) → (A → C))` | 2.12, 4.04 and 6.10 all use two ordinary transfers with the complete law. | Solo `A → B` leaves `C` free. Cascade stays in the Singularity. |
| 3.07b · Clavius’s Law, T19 | `(¬A → A) → A` | Optional application `¬(B ∧ C) → (B ∧ C) ⊢ B`. Transfer, then separate. Recall the opener in 6.08. | Star only. |
| 3.09 · Reverse transfer, T13 · Contraposition | `(A → B) → (¬B → ¬A)` | 3.10 produces the reversed device. | 3.10 automatically offers `¬B → ¬A` solo. |
| 3.11 · Noncontradiction | `¬(A ∧ ¬A)` | 3.12 substitutes the entire Bond for `A`. | Empty extraction. |
| 4.07 · Mutual exchange, T24 | `(A ∧ B) ↔ (B ∧ A)` | 4.08 uses an entire Bond as one slot and releases Tau. | The earlier Exchange beam supplies only one reversed Bond. |
| 5.07 · De Morgan I | `¬(A ∨ B) ↔ (¬A ∧ ¬B)` | Reuse in 5.09 and 5.11. | 5.05 and 5.06 earn the two visible-shell moves. |
| 5.10 · De Morgan II | `¬(A ∧ B) ↔ (¬A ∨ ¬B)` | Try `¬(B ∧ C), ¬¬B ⊢ ¬C` with one solo run and Selective release. | 5.08 and 5.09 extend the same motion to the dual joint. |
| 5.11 · Opposite arms | `A ∨ ¬A` | 5.12 opens the supplied route. Research uses it to split a sample into cases. | Empty extraction. |
| 5.16 · Common return | `((A → C) ∧ (B → C)) → ((A ∨ B) → C)` | 5.17 binds the routes and fires the law. | Keep the player’s choice to package both routes at the star. |
| 6.03 · Material implication | `(A → B) ↔ (¬A ∨ B)` | 6.07 manufactures Pion from Rho-1. | 6.01 and 6.02 teach each direction. |
| 6.09 · Peirce’s Law, T23 | `((A → B) → A) → A` | 6.10 supplies the second route to Gamma. | 6.08 earns the deduction from a nested Resonance first. |

**Planned awards.** Fourteen main stars and one optional capture star. Chapter 7 can add more. Accept alternate verified solutions in application experiments.

## Unlock order

1. Add the Bond at 0.03 and the Resonance at 1.06. Teach MP and MT consecutively in 1.07–08. Supply inverted samples for MT. Teach both DN directions in 1.15–16. Supply the Twin for extraction in 1.17.
2. Enable the cloud and conditional return together at 2.01. Repeat 1.11 with the first loose input missing. Earn Echo at 2.04. The Singularity opens at 2.05. After the tutorial, allow both empty-run destinations.
3. Enable single-shell drafting at 3.01. Keep the opposite pair available for Bond formation in 3.02–03. Enable Annihilation at 3.04. Enable Twin formation and then drafting in 4.03. Enable editable forks in 5.01.
4. Gate the application lesson behind the discovery when it explicitly teaches that ability. Keep optional benches independent. A fresh replay of a proof uses the tools available on entry, including its starting samples. Mask later shortcuts and the theorem being earned.
5. For 3.09 identify whether the player used MT or opened a deeper track for Annihilation. Both routes produce the same theorem. Only the second route demonstrates ID.

## Late BOOM examples

These counts use the proposed automatic reactions at home. They include the original particle and count each different shape once. The editable fork and a branch wormhole have their own positions. The examples are layout references. A new earned reaction can change the count.

| Load | Finished products | Count |
| --- | --- | ---: |
| Solo `A` | `A`, `¬¬A` | 2 |
| Solo `A ∧ B` | `A ∧ B`, `¬¬(A ∧ B)`, `A`, `B`, `B ∧ A` | 5 |
| Solo `¬A ∧ ¬B` | Original, double inversion, `¬A`, `¬B`, reversed Bond and `¬(A ∨ B)` | 6 |
| Solo `A ↔ B` | Original, double inversion, `A → B` and `B → A` | 4 |
| Collide `A` with itself | `A ∧ A` | 1 |
| Collide `A` and `A → B` | Both Bond orders and `B` | 3 |
| Collide `A → B` and `B → A` | Both Bond orders and a Twin. No Cascade collision. | 3 |
| Collide `A → A` and `A ↔ B` | Both Bond orders plus `B → A` and `A → B` after both research substitutions. | 4 |
| Empty | Cloud and Singularity. Finished products depend on the draft. | 2 entrances |

### One nested Resonance as the player progresses

Load `A → (B → C)`. Each root appears once in the input. Here is the same solo run with the optional Absorption bench saved for last.

| Discovery | New products from this sample | Running count |
| --- | --- | ---: |
| First light | `A → (B → C)`, `¬¬(A → (B → C))` | 2 |
| 3.10 Contraposition | `¬(B → C) → ¬A` | 3 |
| 6.01 Material implication | `¬A ∨ (B → C)` | 4 |
| 6.04 Importation | `(A ∧ B) → C` | 5 |
| 6.06 Permutation | `B → (A → C)` | 6 |
| Research · Absorption | `A → (A ∧ (B → C))` and `A → ((B → C) ∧ A)` | 8 |

A second useful inspection sample is `(A ∧ B) ∧ (B ∧ C)`. Both regroupings fit. It uses three distinct roots and four occurrences. The stricter three-occurrence version `(A ∧ B) ∧ C` admits only one regrouping. Keep the two budgets separate when reviewing complexity.

**Open decisions.** Which additional experiments should become permanent reactions? If we add every eligible theorem, a plain `A → B` could also yield `¬(A ∧ ¬B)`, `(A ∧ B) ↔ A` and `(A ∨ B) ↔ B`. Keep those as research proofs for the first pass. Parsons T37, T72 and T73 in the [theorem list](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%202%20Aug%202013.pdf#page=45) make the overlap easy to revisit.

## What ships today

[Live experiments](../src/nucleus/campaign/chapter-0.txt) award Echo at 0.13 and apply it at 0.14. [Level controls](../src/nucleus/campaign/levels.ts) already distinguish branch, inversion, Annihilation and fork controls. [The reaction code](../src/game/reactions.ts) offers Separation, Transfer, Double inversion and Backscatter when shapes match. Some introductions above mark when to explain a move that is already visible.

[The law builders](../src/logic/theorems.ts) cover T1–T4. [The reaction code](../src/game/reactions.ts) currently has an earned T4 collision. Retire that bonus product under the proposed solo-only policy. The chapter plan uses T4 by full instantiation and two transfers instead.

[Track handling](../src/nucleus/scopes.ts) determines where a result goes. [Verification](../src/logic/verification.ts) checks proof dependencies. For a new star, record the complete pattern, each distinct slot, award experiment and proof construction. For a new reaction, record the loaded shapes, exact outcome and dependencies. When two completed directions must justify a Twin, build a subproof for each direction by assuming its nucleus and firing the available conditional. This also covers the records supplied directly by the lab.

# Experiment titles

[Main Quest · 31](#main-quest) · [Research · 41](#research) · [Challenge · 22](#challenge)

Edit the **Title** column and the chapter headings under **Main Quest**. Each ID links to the [source file](story.md#experiment-titles) the game reads. Changes here only affect this worksheet.

★ marks a fixed title inherited from a [move or theorem](laws.md). Seven appear here for reference. The other 41 inherited titles are omitted.

`Premises ⊢ conclusion` · `⊢ conclusion` means no premises · Place and Build are Synth tasks.

## Main Quest

Tie each title to the [story](campaign.md#story-and-interludes) or the discovery the player makes. Research and Challenge titles can be more playful.

### 0 · Welcome

| ID | Title | Logical form | Puzzle |
| --- | --- | --- | --- |
| [0.00] | Orientation | Map tour | Find Welcome on the station map, open The Synth’s card and select **Enter** to start the lesson. |
| [0.01] | The Synth | Place `A` | Place Rho on the Synth workbench. |
| [0.02] | The Collider | Safety check | Load Rho onto the dotted track and drag it back off while Run is disabled. |

### 1 · Physical Science

| ID | Title | Logical form | Puzzle |
| --- | --- | --- | --- |
| [1.01] ★ | Recirculation | `A ⊢ A` | Run Rho alone and recover it unchanged from the collision debris. |
| [1.02] ★ | Bond | `A, B ⊢ A ∧ B` | Collide Rho and Delta and keep the Bond with Rho on the left. |
| [1.08] | Fisherman's Knot | `A, A → (B → C), ¬C ⊢ ¬B` | Follow the first arrow forward, then use `¬C` to work backward through the second. |

### 2 · Bonds

| ID | Title | Logical form | Puzzle |
| --- | --- | --- | --- |
| [2.01] | Extraction Maneuver | `A ∧ C, A → B ⊢ B` | Pull `A` out of the conjunction to activate the conditional. |
| [2.02] ★ | Bond Reversal | `A ∧ B ⊢ B ∧ A` | Separate the two conjuncts and put them back together in reverse order. |
| [2.07] | Rhomaine lettuce | `A ⊢ A ∧ A` | Use a single premise to supply both halves of a conjunction. |
| [2.05] | Compound nucleus | `A, B, (A ∧ B) → C ⊢ C` | Combine two separate premises to match the entire antecedent of the conditional. |

### 3 · Superpositions

| ID | Title | Logical form | Puzzle |
| --- | --- | --- | --- |
| [3.01b] | Hypothetical Superposition | `A ⊢ C ∨ (A ∨ B)` | Add `B` to the right of `A`, then add `C` to the left of the whole disjunction. |
| [3.02] | Inclusive Orbits | `A ∧ B ⊢ (A ∧ B) ∧ (A ∨ B)` | Keep the original conjunction and show that its two terms also satisfy the inclusive disjunction. |
| [3.03b] | Inverse Superposition Collapse | `A ∨ B, ¬B ⊢ A` | Eliminate the right alternative to recover the left. |
| [3.04] | Lone Survivors | `A ∨ B, B ∨ C, ¬B ⊢ A ∧ C` | Use the same `¬B` to eliminate opposite arms of two disjunctions and combine the survivors. |

### 4 · Resonances

| ID | Title | Logical form | Puzzle |
| --- | --- | --- | --- |
| [4.01] | Which way? | `A → B, B → A, A ⊢ B` | Pick the direction of implication that takes the given `A` to `B`. |
| [4.04] | The fork less traveled | `A ∨ B, (A ∨ B) → (A → C), ¬C ⊢ ¬A` | Feed the entire disjunction into the outer conditional, then work backward from `¬C`. |
| [4.05] | Reverse relay | `A → B, B → C, ¬C ⊢ ¬A` | Trace the failure of `C` backward through two implications to rule out `A`. |
| [4.06] | Forward relay | `A → B, B → C, A ⊢ C` | Follow two implications forward from `A` through `B` to `C`. |

### 5 · Virtual Particles

| ID | Title | Logical form | Puzzle |
| --- | --- | --- | --- |
| [5.01] ★ | Resonant Tunneling | `A → B, B → C ⊢ A → C` | Assume `A` and follow the chain through `B` to prove a single conditional from `A` to `C`. |
| [5.05] | Null | `⊢ (A ∧ B) → (A ∧ B)` | Fill both slots of Echo symmetry with the same compound to prove that a conjunction implies itself. |
| [5.03] | Hare Hunting | `A, (B → (A ∧ B)) → C ⊢ C` | Prove a conditional on a branch, then use it back on the original track to obtain `C`. |

### 6 · Annihilation

| ID | Title | Logical form | Puzzle |
| --- | --- | --- | --- |
| [6.05] | Chiral Collapse | `A → B, A → ¬B ⊢ ¬A` | Refute `A` by showing that it leads to both `B` and `¬B`. |
| [6.06] | N-Chiral Rebound | `¬A → B, ¬A → ¬B ⊢ A` | Refute `¬A` and remove the resulting double negation to recover `A`. |
| [6.08] | Trojan Parasite | `(C ∧ A) → B, (C ∧ A) → ¬B ⊢ C → ¬A` | Hold `C` fixed while refuting `A` on a nested branch. |

### 7 · Symmetries

| ID | Title | Logical form | Puzzle |
| --- | --- | --- | --- |
| [7.04] | The long way back | `A → B, B → C, C → A ⊢ A ↔ B` | Complete a biconditional whose forward direction is given and whose return path runs through `C`. |
| [7.05] | Valence Symmetry | `⊢ A ↔ ¬¬A` | Prove separately that adding and removing a double negation preserve `A`. |
| [7.08] | Fuller’s diagram | `(((C ∧ A) ∧ A) ↔ (A ∧ (C ∧ A))) → B ⊢ B` | Treat `C ∧ A` as one unit when swapping it with `A` to obtain the equivalence that yields `B`. |

### 8 · The observing posts

| ID | Title | Logical form | Puzzle |
| --- | --- | --- | --- |
| [8.01] | Shutdown signal | `A ∨ B, A → C, B → C ⊢ C` | Prove `C` without knowing which of two observing posts sent the shutdown signal. |
| [8.01b] | Shutdown circuit | `A → C, B → C ⊢ (A ∨ B) → C` | Turn the two shutdown rules into one conditional that covers a signal from either post. |
| [8.03] ★ | Superposition Reversal | `A ∨ B ⊢ B ∨ A` | Reverse the disjunction by showing that either original alternative yields `B ∨ A`. |

### 9 · The night watch

| ID | Title | Logical form | Puzzle |
| --- | --- | --- | --- |
| [9.07] | Orbital Capture | `¬A ⊢ A → B` | Prove that a false antecedent makes the conditional hold regardless of `B`. |

## Research

| ID | Title | Logical form | Puzzle |
| --- | --- | --- | --- |
| [0.04] | Delta at the center | Build `B → A` | Build a Resonance with Delta at the center and Rho in orbit. |
| [0.05] | A shell on the right | Build `A ∨ ¬(B ∧ C)` | Put a single shell around the entire Bond on the right arm of the fork. |
| [0.06] | From fork to Bond | Build `(A ∨ B) → (B ∧ ¬A)` | Build a Resonance from a fork to a Bond, inverting only the Rho in the Bond. |
| [0.07] | Twin loops | Build `(A → ¬(B ∨ C)) ↔ (¬A ∧ (C → B))` | Join two compounds in a Symmetry, enclosing a whole fork in one shell and only Rho in the other. |
| [1.07] | Two shells on Delta | `A → ¬B, B ⊢ ¬A` | Add two negations to `B` so it contradicts the consequent of `A → ¬B`. |
| [2.03] | Buried Delta | `(A ∧ B) ∧ C ⊢ B` | Reach through two nested conjunctions to extract the middle term. |
| [2.06] | Delta on the right | `A ∧ B, A → C ⊢ C ∧ B` | Use the conditional to replace `A` with `C` while keeping `B` on the right. |
| [2.04] | A new partner | `(A ∧ B) ∧ C ⊢ A ∧ (B ∧ C)` | Move the parentheses so `B` pairs with `C` instead of `A`. |
| [3.B4] | The shielded fork | `¬¬(A ∨ B), ¬A ⊢ B ∨ C` | Remove a double negation, eliminate `A`, then give `B` a new alternative. |
| [3.05] | Delta in transit | `A ∨ B, ¬A, B → C ⊢ C` | Eliminate `A` and use the surviving `B` to reach `C`. |
| [3.B1] | Last arm standing | `A ∨ (B ∨ C), ¬A ∧ ¬B ⊢ C` | Split the two negations to eliminate first the outer alternative and then an inner one. |
| [4.02] | A shell around a Bond | `A → (B ∧ C), C → A, ¬(B ∧ C) ⊢ ¬C` | Use the negation of a whole conjunction to rule out `A` and then `C`. |
| [4.03] | Pion at the center | `C, C → (A → B), (A → B) → B ⊢ B` | Derive a conditional and use the entire conditional as the next input. |
| [4.05a] | Delta on two beams | `A → ¬B, B → C, B ⊢ ¬A ∧ C` | Use `B` in two directions, working backward to `¬A` and forward to `C`. |
| [4.B1] | Orbit within orbit | `A, B, (A ∧ B) → (B → C) ⊢ C` | Use `B` once as part of a conjunction and again on its own to reach `C`. |
| [5.02] | The empty chamber | `A ⊢ B → (A ∧ B)` | Combine an assumed `B` with the given `A` and return the result as a conditional. |
| [5.07] | Spectator Sigma | `C, (A → C) → B ⊢ B` | Use the fact that `C` already holds to supply `A → C` and obtain `B`. |
| [5.09] | Reversed nucleus | `(B ∧ A) → C ⊢ (A ∧ B) → C` | Reverse the order of the two inputs while preserving the conclusion. |
| [5.10] ★ | Nuclear Fission | `(A ∧ B) → C ⊢ A → (B → C)` | Turn one conjunctive assumption into two successive assumptions. |
| [5.B2] ★ | Nuclear Fusion | `A → (B → C) ⊢ (A ∧ B) → C` | Replace two successive assumptions with one conjunction that supplies both. |
| [5.11] | Bridging the gap | `A → B ⊢ (B → C) → (A → C)` | Show that supplying the missing link `B → C` completes a chain from `A` to `C`. |
| [5.B1] | A Bond in orbit | `A → B, B → C ⊢ A → (B ∧ C)` | Under one assumption, pair the intermediate result of a chain with its final result. |
| [5.B3] | Shared nucleus | `A → B, A → C ⊢ A → (B ∧ C)` | Under one assumption, combine the results of two parallel implications. |
| [5.B6] | The missing nucleus | `(B → B) → C ⊢ C` | Supply the missing identity `B → B` to obtain `C`. |
| [5.13] | The return leg | `B → C, C → A ⊢ B → A` | Use Cascade transfer to join the two implications at `C` and connect `B` to `A`. |
| [5.B5] | Capturing Sigma | `B ⊢ (B → C) → C` | Use the given `B` to show that any conditional from `B` to `C` suffices for `C`. |
| [6.02] | Bond on EXP-0 | `A, ¬B, A → B ⊢ B ∧ ¬B` | Derive `B` on the original track and keep it together with its negation as a single conjunction. |
| [6.03] | Bond on a branch | `(A → B) → (B ∧ ¬B) ⊢ ¬(A → B)` | Assume an entire conditional and use the contradiction it produces to refute it. |
| [6.07a] | Two shells home | `¬A → A ⊢ A` | Show that assuming `¬A` produces its own opposite. |
| [6.B3] | After the flash | `¬(B ∧ C) → (B ∧ C) ⊢ C ∧ B` | Refute the negation of a conjunction, recover the conjunction and reverse its terms. |
| [6.12] | A star at the center | `¬((A ∧ B) ∧ ¬(A ∧ B)) → C ⊢ C` | Apply noncontradiction to the whole compound `A ∧ B` to supply the antecedent needed for `C`. |
| [6.14] | Delta either way | `(B ∨ ¬B) → C ⊢ C` | Use excluded middle for `B` to obtain `C` without deciding whether `B` holds. |
| [7.02a] | The other loop | `A ↔ B, ¬A ⊢ ¬B` | Choose the direction of the biconditional that lets `¬A` rule out `B`. |
| [7.02b] | A Bond of Resonances | `A ↔ B ⊢ (A → B) ∧ (B → A)` | Extract both directions of a biconditional and bind them into one conjunction. |
| [8.04] | One silent post | `¬(A ∨ B) ⊢ ¬A` | Rule out `A` by showing that it would make the forbidden disjunction true. |
| [8.13] | Interference in sequence | `A ∨ B, ¬A ∨ C, (B ∨ C) → ¬A ⊢ B` | Resolve the first two disjunctions to obtain `B ∨ C`, then use the resulting `¬A` to isolate `B`. |
| [8.B4] | A quiet channel | `¬(B ∧ C), B ⊢ ¬C` | Use the fact that `B` holds to rule out `C` when the two cannot both hold. |
| [8.R2] | Rho on both arms | `A ⊢ (A ∧ B) ∨ (A ∧ ¬B)` | Split on `B` and `¬B` while retaining the given `A` in both cases. |
| [9.04] | A fork in the relay | `A → (B → C) ⊢ ¬(A ∧ B) ∨ C` | Combine two successive conditions into one conjunction and express the resulting implication as a disjunction. |
| [9.05] | The inner orbit | `(A ∧ B) → C, A ⊢ ¬B ∨ C` | Supply the known half of a conjunctive antecedent and express the remaining condition as a disjunction. |
| [9.B1] | A different nucleus | `(A → B) → C ⊢ (¬A ∨ B) → C` | Rewrite the entire antecedent of the outer conditional as an equivalent disjunction. |

## Challenge

| ID | Title | Logical form | Puzzle |
| --- | --- | --- | --- |
| [1.B1] | Opposing beams | `A, A → B, C → ¬B ⊢ B ∧ ¬C` | Derive `B` and use it both to rule out `C` and to form the final conjunction. |
| [2.B4] | Paired nuclei | `A, (A ∧ A) → B, (B ∧ A) → C ⊢ C` | Pair `A` with itself to get `B`, then pair `B` with `A` to get `C`. |
| [2.B5] | Inverted mirror | `A ∧ B, C → ¬(B ∧ A) ⊢ ¬C` | Reverse the conjunction to contradict what would follow from `C`. |
| [2.B2] | Bound Pion | `A ∧ (A → B), (B ∧ (A → B)) → C ⊢ C` | Extract a conditional, apply it, then pair it with its own conclusion. |
| [3.B2] | Crossed channels | `A ∧ (B ∨ C), A → ¬C ⊢ B ∨ ¬A` | Use `A` to isolate `B`, then add `¬A` as the other alternative. |
| [3.B3] | Delta-1 on the right | `A ∨ B, B → C, ¬C ⊢ (A ∨ C) ∧ ¬B` | Use `¬C` to rule out `B`, then reintroduce `C` as an alternative to `A`. |
| [3.B5] | Delta between forks | `A, (A ∨ B) → ¬C, B ∨ C ⊢ B` | Introduce `B` as a possibility in one disjunction to prove it from another. |
| [4.B2] | Round trip | `(A → B) → C, A → B, C → ¬B ⊢ ¬A` | Use `A → B` to derive `C`, then use it again with the resulting `¬B` to rule out `A`. |
| [4.B3] | The second signal | `A ∨ B, ¬A, B → ((A ∨ B) → C) ⊢ C` | Extract `B` to obtain a conditional that takes the original disjunction as its input. |
| [5.R3] | One track, two paths | `A → (B → C), A → B ⊢ A → C` | Use the same assumption to produce both a conditional and the input it needs. |
| [6.B1] | Crossed polarities | `¬A → B, C → ¬B, ¬C → A ⊢ A` | Follow the consequences of `¬A` through `B` and `¬C` until they force `A`. |
| [6.B2] | A reversed pair | `(A ∧ B) → C, (A ∧ B) → ¬C ⊢ ¬(B ∧ A)` | Reverse the assumed conjunction to trigger two contradictory conclusions. |
| [7.B1] | The broken circuit | `A → B, (B ∧ ¬A) → C, (B ∧ ¬A) → ¬C ⊢ A ↔ B` | Prove the missing reverse implication by showing that `B` and `¬A` together lead to a contradiction. |
| [7.B2] | Twin inversions | `A → B, ¬A → ¬B ⊢ A ↔ B` | Use the implication between the negations to prove the missing direction from `B` to `A`. |
| [7.B3] | There and back | `A ↔ B ⊢ A ↔ (B ∨ A)` | Show that adding `B` as an alternative to `A` changes nothing when the two are equivalent. |
| [7.R2] | Rho on both sides | `A → B ⊢ (A ∧ B) ↔ A` | Show that `A` alone is equivalent to having both `A` and its consequence `B`. |
| [8.B2] | Double interference | `A ∨ B, ¬A ∨ C, ¬B ∨ C ⊢ C` | Eliminate `A` and `B` in succession, then reduce the two remaining copies of `C` to one. |
| [8.B3] | Same destination | `(A ∧ B) ∨ (B ∧ C) ⊢ B` | Recover the term shared by both alternatives even though it appears on opposite sides. |
| [8.B5] | Direct reactions | `A ∨ B, A → C, B → C ⊢ C` | Derive the same shutdown result as 8.01 using only direct reactions, with branches and stars disabled. |
| [9.10] | Three stars | `⊢ A → A` | Prove identity using only modus ponens and instances of Spectator effect, Cascade transfer and Peirce’s Recurrence. |
| [9.B2] | The missing satellite | `(A → B) → C, ¬C ⊢ A ∧ ¬B` | Show that a failed implication requires a true antecedent and a false consequent. |
| [9.B3] | The long way home | `⊢ (A → B) ∨ (B → A)` | Prove that at least one direction of implication holds without knowing anything about `A` or `B`. |

[0.00]: ../src/nucleus/story/chapter-0/en/0.00.md
[0.01]: ../src/nucleus/story/chapter-0/en/0.01.md
[0.02]: ../src/nucleus/story/chapter-0/en/0.02.md
[1.01]: ../src/nucleus/story/chapter-1/en/1.01.md
[1.02]: ../src/nucleus/story/chapter-1/en/1.02.md
[0.04]: ../src/nucleus/story/chapter-0/en/0.04.md
[0.05]: ../src/nucleus/story/chapter-0/en/0.05.md
[0.06]: ../src/nucleus/story/chapter-0/en/0.06.md
[0.07]: ../src/nucleus/story/chapter-0/en/0.07.md
[1.08]: ../src/nucleus/story/chapter-1/en/1.08.md
[1.07]: ../src/nucleus/story/chapter-1/en/1.07.md
[1.B1]: ../src/nucleus/story/chapter-1/en/1.B1.md
[2.01]: ../src/nucleus/story/chapter-2/en/2.01.md
[2.02]: ../src/nucleus/story/chapter-2/en/2.02.md
[2.07]: ../src/nucleus/story/chapter-2/en/2.07.md
[2.05]: ../src/nucleus/story/chapter-2/en/2.05.md
[2.03]: ../src/nucleus/story/chapter-2/en/2.03.md
[2.06]: ../src/nucleus/story/chapter-2/en/2.06.md
[2.04]: ../src/nucleus/story/chapter-2/en/2.04.md
[2.B4]: ../src/nucleus/story/chapter-2/en/2.B4.md
[2.B5]: ../src/nucleus/story/chapter-2/en/2.B5.md
[2.B2]: ../src/nucleus/story/chapter-2/en/2.B2.md
[3.01b]: ../src/nucleus/story/chapter-3/en/3.01b.md
[3.02]: ../src/nucleus/story/chapter-3/en/3.02.md
[3.03b]: ../src/nucleus/story/chapter-3/en/3.03b.md
[3.04]: ../src/nucleus/story/chapter-3/en/3.04.md
[3.B4]: ../src/nucleus/story/chapter-3/en/3.B4.md
[3.05]: ../src/nucleus/story/chapter-3/en/3.05.md
[3.B1]: ../src/nucleus/story/chapter-3/en/3.B1.md
[3.B2]: ../src/nucleus/story/chapter-3/en/3.B2.md
[3.B3]: ../src/nucleus/story/chapter-3/en/3.B3.md
[3.B5]: ../src/nucleus/story/chapter-3/en/3.B5.md
[4.01]: ../src/nucleus/story/chapter-4/en/4.01.md
[4.04]: ../src/nucleus/story/chapter-4/en/4.04.md
[4.05]: ../src/nucleus/story/chapter-4/en/4.05.md
[4.06]: ../src/nucleus/story/chapter-4/en/4.06.md
[4.02]: ../src/nucleus/story/chapter-4/en/4.02.md
[4.03]: ../src/nucleus/story/chapter-4/en/4.03.md
[4.05a]: ../src/nucleus/story/chapter-4/en/4.05a.md
[4.B1]: ../src/nucleus/story/chapter-4/en/4.B1.md
[4.B2]: ../src/nucleus/story/chapter-4/en/4.B2.md
[4.B3]: ../src/nucleus/story/chapter-4/en/4.B3.md
[5.01]: ../src/nucleus/story/chapter-5/en/5.01.md
[5.05]: ../src/nucleus/story/chapter-5/en/5.05.md
[5.03]: ../src/nucleus/story/chapter-5/en/5.03.md
[5.02]: ../src/nucleus/story/chapter-5/en/5.02.md
[5.07]: ../src/nucleus/story/chapter-5/en/5.07.md
[5.09]: ../src/nucleus/story/chapter-5/en/5.09.md
[5.10]: ../src/nucleus/story/chapter-5/en/5.10.md
[5.B2]: ../src/nucleus/story/chapter-5/en/5.B2.md
[5.11]: ../src/nucleus/story/chapter-5/en/5.11.md
[5.B1]: ../src/nucleus/story/chapter-5/en/5.B1.md
[5.B3]: ../src/nucleus/story/chapter-5/en/5.B3.md
[5.B6]: ../src/nucleus/story/chapter-5/en/5.B6.md
[5.13]: ../src/nucleus/story/chapter-5/en/5.13.md
[5.B5]: ../src/nucleus/story/chapter-5/en/5.B5.md
[5.R3]: ../src/nucleus/story/chapter-5/en/5.R3.md
[6.05]: ../src/nucleus/story/chapter-6/en/6.05.md
[6.06]: ../src/nucleus/story/chapter-6/en/6.06.md
[6.08]: ../src/nucleus/story/chapter-6/en/6.08.md
[6.02]: ../src/nucleus/story/chapter-6/en/6.02.md
[6.03]: ../src/nucleus/story/chapter-6/en/6.03.md
[6.07a]: ../src/nucleus/story/chapter-6/en/6.07a.md
[6.B3]: ../src/nucleus/story/chapter-6/en/6.B3.md
[6.12]: ../src/nucleus/story/chapter-6/en/6.12.md
[6.14]: ../src/nucleus/story/chapter-6/en/6.14.md
[6.B1]: ../src/nucleus/story/chapter-6/en/6.B1.md
[6.B2]: ../src/nucleus/story/chapter-6/en/6.B2.md
[7.04]: ../src/nucleus/story/chapter-7/en/7.04.md
[7.05]: ../src/nucleus/story/chapter-7/en/7.05.md
[7.08]: ../src/nucleus/story/chapter-7/en/7.08.md
[7.02a]: ../src/nucleus/story/chapter-7/en/7.02a.md
[7.02b]: ../src/nucleus/story/chapter-7/en/7.02b.md
[7.B1]: ../src/nucleus/story/chapter-7/en/7.B1.md
[7.B2]: ../src/nucleus/story/chapter-7/en/7.B2.md
[7.B3]: ../src/nucleus/story/chapter-7/en/7.B3.md
[7.R2]: ../src/nucleus/story/chapter-7/en/7.R2.md
[8.01]: ../src/nucleus/story/chapter-8/en/8.01.md
[8.01b]: ../src/nucleus/story/chapter-8/en/8.01b.md
[8.03]: ../src/nucleus/story/chapter-8/en/8.03.md
[8.04]: ../src/nucleus/story/chapter-8/en/8.04.md
[8.13]: ../src/nucleus/story/chapter-8/en/8.13.md
[8.B4]: ../src/nucleus/story/chapter-8/en/8.B4.md
[8.R2]: ../src/nucleus/story/chapter-8/en/8.R2.md
[8.B2]: ../src/nucleus/story/chapter-8/en/8.B2.md
[8.B3]: ../src/nucleus/story/chapter-8/en/8.B3.md
[8.B5]: ../src/nucleus/story/chapter-8/en/8.B5.md
[9.07]: ../src/nucleus/story/chapter-9/en/9.07.md
[9.04]: ../src/nucleus/story/chapter-9/en/9.04.md
[9.05]: ../src/nucleus/story/chapter-9/en/9.05.md
[9.B1]: ../src/nucleus/story/chapter-9/en/9.B1.md
[9.10]: ../src/nucleus/story/chapter-9/en/9.10.md
[9.B2]: ../src/nucleus/story/chapter-9/en/9.B2.md
[9.B3]: ../src/nucleus/story/chapter-9/en/9.B3.md

## Welcome renumbering

The former 0.02 and 0.03 moved to [1.01] and [1.02]. Former 1.01–1.05 became 1.03–1.07. [1.08] and [1.B1] keep their IDs. The four Synth research tasks still open after [0.01].

## Dialogue notes

- [1.08] · Consider a reference to the fisherman’s knot in dialogue, perhaps when the player switches from reasoning forward to working backward.
- [2.07] · Save the “Rhomaine lettuce” pun for a lunch joke.

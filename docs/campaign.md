# Spacetime · Propositional campaign

**Proposed progression.** [Unlocks by experiment](unlocks.md) · [Playable experiments](../src/nucleus/campaign/chapter-0.txt) · [Mapping from the live build](#live-to-planned-ids)

## The dependency chain

| Chapter | Completion criteria | Used in |
| --- | --- | --- |
| 0 · Interface tutorial | Draft a particle, load one or two live samples and extract a specified product. | 1.01 runs the Bond made in 0.03. |
| 1 · Direct derivation | Use conjunction introduction and elimination, modus ponens, modus tollens and double negation. Extract a direction from a supplied Twin. | 2.01 repeats 1.11 without Rho. 3.09 uses MT. 4.01–02 reuse Twin extraction. |
| 2 · Conditional derivation (CD) | Discharge one or more assumptions by returning conditionals. Prove a theorem from empty and instantiate it. | ID uses the same track scope. 4.05 needs two independent CD returns. |
| 3 · Indirect derivation (ID) | Choose the opposite of the target as an assumption, derive a contradiction and close the correct track. | 4.B1 uses ID inside CD. 5.04 applies ID to a fork. |
| 4 · Biconditional derivation (BD) | Obtain both conditionals in the same scope and combine them into a Twin. | 5.07, 5.10 and 6.03 package two directions of an equivalence. |
| 5 · Disjunction | Introduce a fork, eliminate an arm, apply De Morgan’s laws and derive a shared consequence by cases. | 6.01–02 use forks to prove material implication in both directions. |
| 6 · Classical laws | Convert conditional forms, prove Peirce’s Law and derive Identity from three axiom schemes. | 6.10 uses the stars from 2.06, 2.11 and 6.09. |
| 7 · Independent research | Prove the listed transformations and equivalences in either direction. | Optional experiments open individually when their prerequisites are met. |

## Reading the plan

- `A, A → B ⊢ B` lists supplied samples to the left and the target on EXP-0 to the right. A bare `⊢` indicates an empty inventory. A Synth draft supplies a shape. Only an extracted sample can serve as a premise.
- IDs give the teaching order. Accept any verified solution. The tables describe one intended route and the unlock it introduces.
- BOOM offers matching learned reactions automatically. An empty run in the Singularity instantiates a complete law. See [stars and shortcuts](unlocks.md#stars-and-shortcuts) for the separate unlocks.
- The current examples use up to three distinct roots in a run. Repeated positions are allowed. The [late BOOM examples](unlocks.md#late-boom-examples) compare this with counting total occurrences.
## 0 · Interface tutorial

| ID | Task | Operation |
| --- | --- | --- |
| 0.01 | Draft `A` in the Synth. | Inspect Rho and place it on the bench. |
| 0.02 | `A ⊢ A` | Load live Rho, inspect BOOM and choose Recirculation over Rho-2. |
| 0.03 | `A, B ⊢ A ∧ B` | Collide two samples. Choose the Bond with the right order. |

Use the extracted Bond as the input in 1.01.

## 1 · Direct derivation

All experiments use the home track. The player derives the target from supplied samples without opening an assumption. MP, MT and double negation (DN) are available before the first conditional proof. Chapter 1 supplies the inverted samples and a single Twin. Shell drafting starts in 3.01 and Twin construction starts in 4.03.

### Bonds and separation

| ID | Samples ⊢ target | Operation |
| --- | --- | --- |
| 1.01 | `A ∧ B ⊢ B` | Run the Bond from 0.03 solo. Extract Delta by Separation. |
| 1.02 | `A, C ⊢ C ∧ A` | Choose the requested order with a different pair. |
| 1.03 | `A ∧ B ⊢ B ∧ A` | Separate the sample twice and recombine in reverse order. Repeat in 2.08 and 4.07. |
| 1.04 | `(A ∧ B) ∧ C ⊢ B` | Extract the inner Bond, then Delta. |
| 1.05 | `(A ∧ B) ∧ C ⊢ A ∧ (B ∧ C)` | Reuse 1.04. Build the new inner Bond before the final collision. |
| 1.06 | Draft `A → B` | Unlock Resonance drafting. Identify the nucleus and satellite of Pion. |

### Modus ponens and modus tollens

Keep Pion in the same position for 1.07–1.10. Introduce both rules on loose samples before requiring Separation. Supply Delta-1 directly in 1.08. The first shell the player handles is a live input.

| ID | Samples ⊢ target | Operation |
| --- | --- | --- |
| 1.07 · Modus ponens (MP) | `A → B, A ⊢ B` | Match the nucleus. Transfer releases the satellite. |
| 1.08 · Modus tollens (MT) | `A → B, ¬B ⊢ ¬A` | Match the inversion of the satellite. Backscatter returns the inverted nucleus. |
| 1.09 · Hidden nucleus | `A → B, A ∧ C ⊢ B` | Separate Rho from the Bond, then use MP. |
| 1.10 · Hidden input | `A → B, ¬B ∧ C ⊢ ¬A` | Separate Delta-1 from the Bond, then use MT. |

**Direction check.** Pion with plain Delta gives the two Bond orders. To obtain Rho from Delta by MP, the player needs `B → A`. The supplied Twin in 1.17 provides that direction.

### Chains and compound inputs

| ID | Samples ⊢ target | Operation |
| --- | --- | --- |
| 1.11 · Forward relay | `A → B, B → C, A ⊢ C` | MP twice. Produce Delta, then Sigma. Reuse the two Resonances in 2.01. |
| 1.12 · Backward relay | `A → B, B → C, ¬C ⊢ ¬A` | MT twice. Start with the second Resonance to get Delta-1. |
| 1.13 · Compound nucleus | `A, B, (A ∧ B) → C ⊢ C` | Build the entire Bond and use it as the nucleus in MP. |
| 1.14 · Compound satellite | `A → (B ∧ C), ¬(B ∧ C) ⊢ ¬A` | MT matches one inversion around the complete Bond. Compare with the shell on one part in 1.10. |
| 1.15 · Remove two shells | `¬¬(A → B), A ⊢ B` | Double negation elimination restores Pion. Repeat 1.07. |
| 1.16 · Add two shells | `A → ¬B, B ⊢ ¬A` | The satellite is `¬B`. MT requires `¬¬B`. Run Delta solo, select the doubly inverted product and collide. |
| 1.17 · Supplied Twin | `A ↔ B, B ⊢ A` | Run the Twin solo, choose `B → A` and use MP. Both directions are available. Twin formation remains locked until 4.03. |

**Rule grouping.** MP, MT and DN all operate on the current inventory. CD introduces scope and discharge. Single-shell drafting starts in 3.01. Twin formation requires both conditionals in the same scope in 4.03. Fork drafting and disjunctive syllogism enter together in 5.01–02.

**Optional 1.B1.** `A ⊢ A ∧ A` uses one live sample on both tracks. Repeat the input hint in 4.05 if skipped.

## 2 · Conditional derivation

**Branch rule.** Open a child track with temporary `X`. It inherits the parent inventory. Produce `Y` on the child and extract `X → Y` through the wormhole to the immediate parent. Recirculation leaves `Y` on the child.

**First run.** Restore the two Resonances from 1.11 and remove Rho. At home the player can no longer reach Sigma by the original two transfers. The new target is the Resonance `A → C`. Opening with Rho supplies exactly the missing input. The returned device records that dependency.

| ID | Samples ⊢ target | Operation or unlock |
| --- | --- | --- |
| 2.01 | `A → B, B → C ⊢ A → C` | First empty run. Shape the cloud as Rho. Run the two transfers from 1.11 on EXP-1. Run Sigma solo and extract `A → C` to EXP-0. |
| 2.02 | `A ⊢ B → (A ∧ B)` | Choose the opener from the target. Borrow Delta and repeat 0.03. Return the Bond by CD. |
| 2.03 | `A, (B → (A ∧ B)) → C ⊢ C` | Repeat 2.02. Use the returned Resonance as the complete nucleus for MP on EXP-0. |
| 2.04 | `⊢ A → A` | Assume Rho. Run it solo and extract through the wormhole. Earn **Echo symmetry**. |
| 2.05 | `⊢ (A ∧ B) → (A ∧ B)` | Introduce the Singularity. A single draft of the first Bond fills both occurrences. |
| 2.06 | `⊢ A → (B → A)` | Assume Rho, then Delta. Return the inherited Rho through both levels. Earn **Spectator effect** (Simplification). |
| 2.07 | `C ⊢ A → C` | Instantiate Spectator with Sigma and Rho. Use MP with Sigma. A single CD branch also works. |
| 2.08 | `⊢ (A ∧ B) → (B ∧ A)` | Replay 1.03 in a branch. Earn **Exchange**. |
| 2.09 | `B ∧ C, (C ∧ B) → A ⊢ A` | Discover the solo reversal next to the two Separation products. Use it immediately. |
| 2.09a | `(A ∧ B) → C ⊢ A → (B → C)` | Assume Rho and Delta. Repeat 1.13 and discharge twice. Optional 2.B3 asks for the inverse. |
| 2.10 | `A → B ⊢ (B → C) → (A → C)` | Remove the second Resonance from 2.01. Assume it, then replay 2.01 on that track. |
| 2.11 | `⊢ (A → B) → ((B → C) → (A → C))` | Assume both Resonances, then Rho. Repeat 1.11 and return three times. Earn **Hypothetical syllogism**. |
| 2.12 | `B → C, C → A ⊢ B → A` | Fill the three slots of the chain law. Fire the complete law with each supplied transfer in order. |

**Preparation for 2.11.** The nested proof in 2.09a requires two temporary inputs. The relay in 2.11 requires three.

**Optional 2.B1–B2.** Earn Resonant capture with `⊢ A → ((A → B) → B)`. Assume Rho, then Pion. Apply MP and return twice. In `B ⊢ (B → C) → C`, fill the law with Delta and Sigma and apply MP once.

## 3 · Indirect derivation

**Prerequisites.** MP, MT and double negation are available from Chapter 1. Chapter 2 introduced assumptions and CD. Chapter 3 adds single-shell drafting and a second way to discharge an assumption.

For target `¬X`, assume `X` and derive a contradiction (negation introduction). For an unnegated target `X`, assume `¬X` and derive a contradiction (classical ID). Any exact pair `Y` and `¬Y` on the current track suffices. Annihilation closes one track.

| ID | Samples ⊢ target | Operation or unlock |
| --- | --- | --- |
| 3.01 | Draft `¬A`, `¬(A → B)` and `A → ¬B` | Unlock single-shell editing. Distinguish an inverted Resonance from a Resonance with an inverted satellite. Reuse the latter from 1.16. |
| 3.02 | `A, ¬B, A → B ⊢ B ∧ ¬B` | Apply MP and bind the opposite pair on EXP-0. The same inputs also support MT. Inspect both results. |
| 3.03 | `A, ¬B ⊢ (A → B) → (B ∧ ¬B)` | Remove Pion from 3.02. Assume it, repeat the Bond construction and return by CD. |
| 3.04 | `A, ¬B ⊢ ¬(A → B)` | Same samples and opener as 3.03. Collide Delta and Delta-1 to close by Annihilation. The return is an inverted Pion. |
| 3.05 | `A → B, A → ¬B ⊢ ¬A` | Assume Rho. Apply MP to both Resonances. The same Delta pair now returns Rho-1. |
| 3.06 | `¬A → B, ¬A → ¬B ⊢ A` | Invert both nuclei. Open with Rho-1. Repeat 3.05 to get Rho by classical ID. |
| 3.07a | `¬A → A ⊢ A` | Assume Rho-1. MP produces Rho. Collide it with the assumption to discharge by ID. |
| 3.07b | `⊢ (¬A → A) → A` | Assume the Resonance from 3.07a. Repeat that proof, then close the outer track by CD. Earn **Clavius’s Law**. |
| 3.08 | `(C ∧ A) → B, (C ∧ A) → ¬B ⊢ C → ¬A` | Borrow Sigma, then Rho. Build their Bond. Annihilation sends Rho-1 to EXP-1. A solo return sends the Resonance to EXP-0. |
| 3.09 | `⊢ (A → B) → (¬B → ¬A)` | Assume Pion, then Delta-1. Apply MT from 1.08 and return twice by CD. Earn **Contraposition**. An alternative proof opens a third track with Rho and uses MP and ID. |
| 3.10 | `B → C ⊢ ¬C → ¬B` | Discover the solo Reverse transfer product on a new Resonance. |
| 3.11 | `⊢ ¬(A ∧ ¬A)` | Borrow the entire Bond. Separate twice and annihilate. Earn **Noncontradiction**. |
| 3.12 | `¬((A ∧ B) ∧ ¬(A ∧ B)) → C ⊢ C` | Instantiate Noncontradiction with the entire Bond and apply MP. |

### The three runs to compare

| Run | Branch opener | Collision | Returned to EXP-0 |
| --- | --- | --- | --- |
| 3.04 | `A → B` | `B` with `¬B` | `¬(A → B)` |
| 3.05 | `A` | `B` with `¬B` | `¬A` |
Keep the opener and destination visible during extraction. In 3.03 the opposite pair forms a Bond. Enable Annihilation in 3.04. From that point a direct clash on a branch closes it. In 3.08 check the intermediate target on EXP-1 before returning to EXP-0.

**Optional 3.B1.** `⊢ ¬((A ∧ B) ∧ ¬(A ∧ B))`. Disable the Noncontradiction star for this proof. Separate only the outer Bond, then collide the two intact samples.

## 4 · Biconditional derivation

**Scope.** A Twin combines `A → B` and `B → A`. Each direction may be supplied, derived at home or returned from a separate branch. Both must be available on the same track when the player collides them.

| ID | Samples ⊢ target | Operation |
| --- | --- | --- |
| 4.01 | `A ↔ B, A ⊢ B` | Repeat 1.17 in the forward direction. Extract Pion and use MP. |
| 4.02 | `A ↔ B ⊢ (A → B) ∧ (B → A)` | Extract each direction separately and bind both. Use the two direction records as the starting samples for 4.03. |
| 4.03 | `A → B, B → A ⊢ A ↔ B` | Collide the records. Compare a Twin with both orders of an ordinary Bond. Unlock Twin drafting. |
| 4.04 | `A → B, B → C, C → A ⊢ A ↔ B` | Derive `B → A` by CD using the 2.01 relay, or instantiate Hypothetical syllogism and use MP twice. Combine the two conditionals. |
| 4.05 | `⊢ A ↔ (A ∧ A)` | Assume Rho, load it twice and return `A → (A ∧ A)`. Open a second track at home with the Bond. Separate and return `(A ∧ A) → A`. Collide the two returns. |
| 4.06 | `A ∧ B, A ↔ C ⊢ C ∧ B` | Substitute Sigma for Rho in the first position. Separation, MP and recombination also work. |
| 4.07 | `⊢ (A ∧ B) ↔ (B ∧ A)` | Instantiate Exchange twice with reversed slots or derive both directions manually. Earn **Mutual exchange**. |
| 4.08 | `(((C ∧ A) ∧ A) ↔ (A ∧ (C ∧ A))) → D ⊢ D` | Instantiate Mutual exchange with `C ∧ A` and `A`. Fire the supplied Resonance with the complete Twin. |

**Twin controls.** Reuse solo extraction from 1.17. Show both ends at equal size and alternate direction during inspection. Keep the first completed direction visible at home during the second proof. Add Twin drafting after 4.03.

**4.B1 · ID inside CD.** `A → B, (B ∧ ¬A) → C, (B ∧ ¬A) → ¬C ⊢ A ↔ B`. Assume Delta, then Rho-1. Use both transfers with the new Bond. The Sigma pair closes the inner branch. CD returns Omega. Combine it with Pion at home.

## 5 · Disjunction

A Bond supplies both parts. A fork needs additional evidence to eliminate one arm. Chapters 1 and 3 supply inversion and ID. Chapter 4 supplies the two-direction proof used in 5.07 and 5.10.

| ID | Samples ⊢ target | Dependency and discovery |
| --- | --- | --- |
| 5.01 | `A ⊢ A ∨ B` | Addition. Run Rho solo. Draft Delta in the open fork arm. Unlock fork drafting. |
| 5.02 | `A ∨ B, ¬A ⊢ B` | Collide the fork with Rho-1. Disjunctive syllogism releases Delta. |
| 5.03 | `A ∨ B, B ∨ C, ¬B ⊢ A ∧ C` | Hit opposite sides of the forks with Delta-1. Bind the survivors. |
| 5.04 | `¬(A ∨ B) ⊢ ¬A` | Open with Rho, draft the missing Delta arm, collide at the outer shell. |
| 5.05 | `¬(A ∨ B) ⊢ ¬A ∧ ¬B` | Repeat 5.04 for Delta and join the results. Discover the first outward-to-inward De Morgan move. |
| 5.06 | `¬A ∧ ¬B ⊢ ¬(A ∨ B)` | Open with the fork. Separate the inverted samples, release Delta with Rho-1 and annihilate. Earn the reverse. |
| 5.07 | `⊢ ¬(A ∨ B) ↔ (¬A ∧ ¬B)` | Repeat 4.05 with the directions from 5.05 and 5.06. Earn **De Morgan I**. Revisit 5.04 with the solo move. |
| 5.08 | `¬A ∨ ¬B ⊢ ¬(A ∧ B)` | Borrow the Bond. Separate both. Double Rho to eliminate the Rho-1 arm and collide Delta-1 with Delta. |
| 5.09 | `¬(A ∧ B) ⊢ ¬A ∨ ¬B` | Deny the target fork. De Morgan I yields `¬¬A ∧ ¬¬B`. Strip the shells, build the Bond, and clash with the supplied inversion. |
| 5.10 | `⊢ ¬(A ∧ B) ↔ (¬A ∨ ¬B)` | Assemble the new directions. Earn **De Morgan II**. |
| 5.11–12 | `⊢ A ∨ ¬A` then `(B ∨ ¬B) → C ⊢ C` | Deny the fork. De Morgan I gives `¬A ∧ ¬¬A`. Separate and clash. Fit Delta in **Excluded middle**. |
| 5.13 | `A ∨ B, A → C ⊢ C ∨ B` | Redirect one arm. A manual route denies the target and uses De Morgan I, Backscatter and Selective release. Earn the fork transfer. |
| 5.14 | `A ∨ B, ¬A ∨ C ⊢ C ∨ B` | Deny the target. Separate the inversions. Eliminate Delta and Sigma to recover opposite Rhos. Annihilate. Earn Resolution. |
| 5.15a | `B ∨ B ⊢ B` | Assume `¬B`. Use disjunctive syllogism to derive `B`. Collide the pair. Earn fork contraction. |
| 5.15b | `A ∨ B, A → C, B → C ⊢ C` | Redirect the left arm to get `C ∨ B`, then the right to get `C ∨ C`. Contract the fork. |
| 5.16 | `⊢ ((A → C) ∧ (B → C)) → ((A ∨ B) → C)` | Borrow the Bond of routes, separate it and open with the fork. Replay 5.15b, then return twice. Earn **Common return**. |
| 5.17 | `A → C, B → C ⊢ (A ∨ B) → C` | Bind the routes, instantiate the complete law and transfer. |

**ID solution for 5.15b.** Assume `¬C`. Apply MT to `A → C` to get `¬A`. Use disjunctive syllogism to recover `B`, then MP to derive `C`. Annihilate `C` and `¬C` to discharge the assumption.

**De Morgan reactions.** Swap the outer connective. Move a visible outer shell to both arms or move both arm shells to the outside. Apply the rule once to the complete input. The expansion `A ∧ B ⊢ ¬(¬A ∨ ¬B)` remains a research exercise.

## 6 · Classical laws

6.02 uses a fork to derive a conditional. The same conversion in 6.07 supplies the premise for Peirce’s deduction in 6.08. See [QED 12.7](https://teorth.github.io/QED/).

| ID | Samples ⊢ target | Operation |
| --- | --- | --- |
| 6.01 | `A → B ⊢ ¬A ∨ B` | Deny the fork. Use De Morgan I, Separation, Double inversion and Transfer to recover both Deltas for Annihilation. |
| 6.02 | `¬A ∨ B ⊢ A → B` | Assume Rho, add two shells, release Delta. Earn the return direction. |
| 6.03 | `⊢ (A → B) ↔ (¬A ∨ B)` | Package both routes as **Material implication**. |
| 6.04 | `A → (B → C) ⊢ (A ∧ B) → C` | Borrow the Bond. Separate and fire twice. Discover Importation. |
| 6.05 | `(A ∧ B) → C ⊢ A → (B → C)` | Replay the Chapter 2 nested puzzle. Discover Exportation. |
| 6.06 | `A → (B → C) ⊢ B → (A → C)` | Same input as 6.04. Reverse the opening order. Discover Permutation. |
| 6.07 | `¬A ⊢ A → B` | Apply Addition to get `¬A ∨ B`. Apply 6.02. This supplies the input for 6.08. |
| 6.08 | `(A → B) → A ⊢ A` | Assume `¬A`. Repeat 6.07, apply MP to get Rho, then annihilate. Earn Peirce’s solo deduction. |
| 6.09 | `⊢ ((A → B) → A) → A` | Assume the device from 6.08. Extract Rho solo and return by CD. Earn **Peirce’s Law**. |
| 6.10 | `⊢ A → A` | Reconstruct 2.04 from the three specified stars and MP. |

### 6.10 · Derive Identity from three axioms

The Tarski–Bernays system derives all classical implication-only theorems by uniform substitution and modus ponens. Filling star slots performs substitution. Transfer performs modus ponens. Restrict this optional experiment to the three stars below and Transfer.

1. **2.06 · Simplification.** Fill the two slots with `A` and `A → B`. Extract `A → ((A → B) → A)`.
2. **6.09 · Peirce’s Law.** Fill it with `A` and `B`. Extract `((A → B) → A) → A`. Use this as the second premise of Hypothetical syllogism.
3. **2.11 · Hypothetical syllogism.** Fill the slots with `A`, `(A → B) → A`, and `A`. Apply the resulting law to the first two samples in order to obtain `A → A`.

## 7 · Independent research

Each optional experiment lists its prerequisite and first target. For a proposed equivalence, solve both directions before proving the full Twin from empty.

| Bench | Opens after | First experiment | Where it leads |
| --- | --- | --- | --- |
| Association | 1.05 and CD | `(A ∧ B) ∧ C ⊢ A ∧ (B ∧ C)` | Recover the old regrouping as a solo move. Try forks after 5.03. |
| Substitution | 4.06 | `A → B, A ↔ C ⊢ C → B` | Replace the satellite next. Try both positions on a self-transfer. Chain two Twins. |
| Agreement | 4.07 | `A → B ⊢ (A ∧ B) ↔ A` | Repeat with `(A ∨ B) ↔ B` when forks open. Prove the full forms of Parsons T72 and T73. |
| Distribution | 5.16 | `A ∧ (B ∨ C) ⊢ (A ∧ B) ∨ (A ∧ C)` | Route each choice through the same Rho. Factor the result. Then try the dual. |
| Absorption | 2.01 | `A → B ⊢ A → (A ∧ B)` | Repeat in the other order. A later Resonance can carry its nucleus home alongside a complete satellite. |
| Frege’s Axiom | 2.11 | `A → (B → C), A → B ⊢ A → C` | Rho fires both devices. Remove them one at a time. Final star: `⊢ (A → (B → C)) → ((A → B) → (A → C))`. |
| Splitting into cases | Excluded middle and Distribution | `A ⊢ (A ∧ B) ∨ (A ∧ ¬B)` | Choose the case particle in the Singularity. Bring the reverse direction home for the full equivalence. |

## Live to planned IDs

The current build uses 0.01–0.14. These planning IDs supersede the old chapter split in the dialogue notes. A file named for a live experiment still belongs to that experiment.

| Live today | Proposed home | Reason |
| --- | --- | --- |
| 0.01–03 | 0.01–03 | Keep the interface tutorial intact. |
| 0.04, 0.05 | 1.01, 1.03 | Insert an independent collision between Separation and reversal. |
| 0.06–07 | 1.06–07 | Pion drafting and the first MP. |
| 0.08 | 1.09 | Insert MT at 1.08 before the two Separation problems. |
| 0.10 | 2.01 | Repeat the relay from 1.11 for the first cloud and wormhole. |
| 0.09, 0.11 | 2.02, 2.03 | Keep the virtual Delta collision and the application of its return consecutive. |
| 0.13, 0.14 | 2.04, 2.05 | Echo and its first application remain consecutive. |
| 0.12, 0.B3 | 2.09a, 2.B3 | Repeat 1.13 on nested tracks. Revisit both directions at 6.04–05. |
| 0.B1, 0.B2 | Optional after Echo and the relay | Use Echo as a nucleus. Reuse a single opener to get two satellites. |

## Optional story ideas

- **1.08.** The first supplied Rho-1 follows the Rho-2 observation in 0.02.
- **3.12–4.03.** The interlock holds two labs’ transfer records with opposite inputs. Use them in 4.03.
- **4.08.** Matching track numbers in the Berkeley lab book could explain Fuller’s interest in the player.
## References for puzzle design

- [Tao’s QED exercise table](https://github.com/teorth/QED/blob/master/docs/js/main.js#L161-L238) gives the exact samples and products for regrouping, absorption, distribution, substitution, Peirce and Resolution.
- [Parsons on reusing theorems, §12](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/Logic-Text-Sep10-Chapter-1.pdf#page=41) supplies the star model. [Chapter 2](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%202%20Aug%202013.pdf#page=45) gives the later laws. Combining reciprocal conditionals is CB in Parsons. His [Chapter 4 BD technique](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%204%20Aug%202013.pdf#page=15) chains equivalences.
- [forall x, Chapters 17](https://forallx.openlogicproject.org/html/Ch17.html), [18](https://forallx.openlogicproject.org/html/Ch18.html) and [19](https://forallx.openlogicproject.org/html/Ch19.html) inform the two directions of each connective, working backward from the target and the four visible-shell De Morgan moves.
- [Frank Pfenning, §2.1](https://www.cs.cmu.edu/~fp/papers/cade88.pdf#page=2) gives the three implication axioms and their inference rules. [Clavius

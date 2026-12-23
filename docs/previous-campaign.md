# Spacetime · Previous campaign

This is the campaign that preceded the Chapter 0 rebuild, after the Spin lessons had been removed. The old game listed **34 main assignments and 9 bonuses**. There were eight Synth builds, two substitution exercises and 33 chamber experiments, including the bonuses.

The **Old** column follows the Experiments menu. The **New** column refers to the [proposed Chapters 0–8](campaign-proposal.md#experiment-specifications). Only Chapter 0 is in the first implementation pass. **Related** means the new exercise changes the task or teaches only part of it. **Open** means the old exercise has no direct counterpart in that proposal.

## Where the chapters came from

The filenames were easy to misread. The old loader started a chapter at each `##` heading, beginning at 1. Single `#` headings grouped exercises within a chapter. The two files supplied seven menu chapters.

| Old file in `src/nucleus/` | Menu chapter | Count | Old save indices |
| --- | --- | ---: | --- |
| `chapter-0.txt` | 1 · Matter | 5 | 0–4 |
| `chapter-0.txt` | 2 · Structure | 3 | 5–7 |
| `chapter-0.txt` | 3 · Experimentation | 5 | 8–12 |
| `chapter-0.txt` | 4 · Rules of interaction | 10 | 13–22 |
| `chapter-1.txt` | 5 · Virtual experiments | 8 | 23–30 |
| `chapter-1.txt` | 6 · Discoveries | 3 | 31–33 |
| `chapter-1.txt` | 7 · Optional challenges | 9 | 34–42 |

The old save key was `spacetime.matter.5`. The current assignment, steps and personal bests used positions in that list. Unlocks were rebuilt from completed rows. A saved index only makes sense with the old ordering.

The tables use the old exercise letters. A and P both denote Rho, B and Q denote Delta, C and T denote Sigma, D and S denote Tau, and E and R denote Lambda. In a chamber row the samples are to the left of ⊢ and the target is to the right. The [original level data](#original-level-data) at the end includes the exact reference numbers, controls, seeds, sections and prerequisites.

## 1 · Matter

The game opened in Synth. Each exercise ended when the draft matched the target. The drawer initially offered Rho and Delta. The first five exercises introduced one feature at a time.

| Old | Assignment | Seed | Target | Lesson | New |
| --- | --- | --- | --- | --- | --- |
| 1.01 | Elementary particles | Empty | A | Place Rho on the bench. Distinguish a draft from a chamber sample. | Related 0.01 uses a draft of Delta beside the supplied Rho. |
| 1.02 | Inversion | A | ¬A | Drop the gold ring on Rho to make Rho-1. | First step of 4.01 |
| 1.03 | Bond | A | A ∧ B | Join Rho and Delta inside a common field. | Related 0.02 makes the Bond by collision. A draft of it is useful in 0.10. |
| 1.04 | Superposition | A | A ∨ B | Compare the bright loop between the parts with the Bond. | Related 5.01 builds the free arm in BOOM. |
| 1.05 | Resonance | A | A → B | Put Delta in orbit around Rho to make Pion. | 0.05 |

## 2 · Structure

| Old | Assignment | Seed | Target | Lesson | New |
| --- | --- | --- | --- | --- | --- |
| 2.01 | Inside the Bond | A | (¬A) ∧ B | Invert Rho before joining it to Delta. | 4.01 |
| 2.02 | Around the Bond | A | ¬(A ∧ B) | Join the parts first. Drop the ring on the outer edge. | 4.02 |
| 2.03 | A larger nucleus | A ∧ B | (A ∧ B) → C | Drop Sigma on the outer field so it orbits the whole Bond. | Related 1.02 supplies this Resonance. The construction itself is open. |

## 3 · Experimentation

All five exercises allowed one loaded sample at a time. First light powered up the chamber, introduced the Core, then expanded **BOOM** as **Branching Outcome Observation Matrix**. The player inspected the bright spots and extracted one result per run.

| Old | Assignment | Samples ⊢ target | Lesson | New |
| --- | --- | --- | --- | --- |
| 3.01 | First light | A ⊢ ¬¬A | Inspect Rho and Rho-2, choose the two-shell result. | 4.03 retains the target. New 0.01 keeps the title. |
| 3.02 | Recirculation | A ⊢ A | Extract the unchanged particle even though the collection already contains it. | Chamber half of 0.01 |
| 3.03 | Reversal of a reaction | ¬¬A ⊢ A | Remove two outer shells in a single run. | Related 4.04 removes two shells from Pion. |
| 3.04 | Successive reactions | A ⊢ ¬¬¬¬A | Keep Rho-2, then run it to obtain Rho-4. | Open |
| 3.05 | Another sample | B ⊢ ¬¬B | Repeat the same reaction with Delta. | Open |

## 4 · Rules of interaction

The first row and 4.04 were substitution exercises. The player chose a replacement for repeated cubes. The other eight rows were chamber experiments. Two-sample loading first mattered in 4.02. Superposition forks appeared from 4.06 onward.

| Old | Assignment | Samples ⊢ target or substitution | Lesson | New |
| --- | --- | --- | --- | --- |
| 4.01 | Double inversion | Choose from B, ¬B, ¬¬B to complete ¬¬¬B | Put Delta-1 in the repeated shape. The pattern supplies the two outer shells. Earn DN. | Related 4.03–4.04 use the reaction. The cube exercise is open. |
| 4.02 | Making a Bond | A, B ⊢ A ∧ B | Compare the two possible orders after a collision. | 0.02 |
| 4.03 | Separation | A ∧ B ⊢ B | Run the Bond alone and take Delta. The Bond remains available. | 0.03 |
| 4.04 | Substituting a Bond | Choose from A, A ∧ B, B to complete ¬¬(A ∧ B) | Put the whole Bond in the cube. Both shells enclose it. | Related 0.10 uses a Bond in Echo symmetry. The shell exercise is open. |
| 4.05 | Rearrangement | A ∧ B ⊢ B ∧ A | Recover both parts in separate runs, then recombine. | 0.04 |
| 4.06 | Making a Superposition | A ⊢ A ∨ B | Run Rho and fill the second arm of the fork with a draft of Delta. | 5.01 |
| 4.07 | Resolution | A ∨ B, ¬A ⊢ B | Collide the Superposition with Rho-1. | 5.02 |
| 4.08 | Resonant transfer | A, A → B ⊢ B | Match the nucleus exactly. Rho releases Delta from Pion. | 0.06 |
| 4.09 | Backscatter · 1.0001 | ¬B, A → B ⊢ ¬A | Hit Pion with Delta-1 to obtain Rho-1. | 4.05 |
| 4.10 | Isolation | A ∧ C, A → ¬B, B ∨ D ⊢ D | Separate Rho. Use Axion to release Delta-1. Resolve the Superposition to obtain Tau. | Open. 0.07 stops before the Resolution step and uses a different satellite. |

The old section headings were **Bonds** for 4.02–4.05, **Superpositions** for 4.06–4.07 and **Resonances** for 4.08–4.10.

## 5 · Virtual experiments

An empty run first became available in 5.01. A suggested branch or a cloud edited in Synth opened a track with a virtual particle. Run a sample alone there to use it as a satellite. Extracting the Resonance sent it up one track. Annihilation became available in 5.05.

| Old | Assignment | Samples ⊢ target | Lesson | New |
| --- | --- | --- | --- | --- |
| 5.01 | Echo symmetry · 1.101 T1 | ⊢ A → A | Start with virtual Rho. Use it as the satellite and return Gamma. Earn T1. | 0.09 |
| 5.02 | Under the hypothesis | A ⊢ B → (A ∧ B) | Make the Bond on a track opened with Delta. Run the Bond alone to send a Resonance back. | 0.08, now before Echo symmetry |
| 5.03 | Relay · 1.002 | P → Q, Q → R ⊢ P → R | Use virtual Rho with Pion and Kaon. Return Muon. After T4, the same two inputs also yield Muon directly. | 3.05 keeps the old inputs. 3.02 teaches the longer route with Photon and Beta. |
| 5.04 | Virtual backscatter | A → B ⊢ ¬B → ¬A | Open a track with Delta-1. Return Kappa after Backscatter. | 4.07, with a proposed shortcut |
| 5.05 | Instability | A → B, A → ¬B ⊢ ¬A | Use virtual Rho twice. Annihilate Delta with Delta-1. Return Rho-1. | 6.02 |
| 5.06 | An open experiment | A → B, (¬B → ¬A) → C ⊢ C | Draft virtual Delta-1 in the cloud. Return Kappa, then use it with Meson to release Sigma. | Open. 2.02 teaches the cloud with a simpler particle. |
| 5.07 | A second satellite | B, C ⊢ (A → B) ∧ (A → C) | Return Pion, revisit the same virtual Rho track and return Beta. Bond the two on the original track. | Open |
| 5.08 | Containment | C → (A → B), A → ¬B ⊢ C → ¬A | Use virtual Sigma to obtain Pion. Start an inner Rho track. Annihilate the opposite Deltas, then return Zeta from the middle track. | Open |

The sections were **Annihilation** at 5.05, **Open experiments** at 5.06–5.07 and **Nested experiments** at 5.08. The initial four rows had no subsection.

## 6 · Discoveries

| Old | Assignment | Samples ⊢ target | Lesson | New |
| --- | --- | --- | --- | --- |
| 6.01 | Spectator effect · 1.102 T2 | ⊢ A → (B → A) | Open tracks with Rho and Delta. Use the original Rho to return Omega, then Theta. Earn T2. | 2.03 |
| 6.02 | Resonant capture · 1.103 T3 | ⊢ A → ((A → B) → B) | Open tracks with Rho and Pion. Release Delta. Return Gluon, then Boson. Earn T3. | 2.06 |
| 6.03 | Cascade transfer · 1.104 T4 | ⊢ (A → B) → ((B → C) → (A → C)) | Open tracks with Pion, Photon and Rho. Release Delta and Sigma. Return Beta, Psi and Orion in order. Earn T4. | 3.04 |

## 7 · Optional challenges

The old Experiments menu grouped these under Chapter 7. In the chamber the footer numbered them **Bonus 1** through **Bonus 9**. Only Cold injection and Long baseline had explicit prerequisites. The other seven could be selected directly.

| Bonus | Assignment | Samples ⊢ target | What made it useful | New |
| --- | --- | --- | --- | --- |
| 1 | Double reversal · 1.0002 | ¬¬(P → Q), P ⊢ Q | Remove both outer shells from the Resonance before the transfer. | 4.04 |
| 2 | Countercharge · 1.0003 | P, R → ¬Q, P → Q ⊢ ¬R | The satellite already has one shell, so Backscatter requires Delta-2. | 4.B |
| 3 | Nested particles · 1.0004 | P → (Q → R), (Q → R) → S, ¬S ⊢ ¬P | Use Backscatter twice. The first result inverts the entire Kaon. | Open |
| 4 | Reversal · 1.001 | ¬Q ⊢ (P → Q) → ¬P | Open a track with Pion and use the supplied Delta-1. Compare which part was supplied in 5.04. | Open |
| 5 | Cold injection · 1.022 | (P → ¬R) → Q, ¬R ⊢ Q | Required T2. Fill the cube with Lambda-1 and the pyramid with Rho. Release Higgs, then Delta. | 8.01 |
| 6 | Long baseline · 1.033 | Q → P, R → ¬S, P → R ⊢ Q → ¬S | Required T4. Use the shortcut twice, first through Rho, then through Lambda. | Open |
| 7 | Chain Reaction | A → B, B → (C → D), C → ¬D, (B ∧ ¬C) → E ⊢ A → E | Return Sigma-1 from an inner track. Bond it with Delta to release Lambda, then return Muon. | 8.02 |
| 8 | Feedback | A → B, B → (C → D), C → ¬D, (B ∧ ¬C) → (B → E) ⊢ A → E | The same Bond releases Kaon. Use Delta again before returning Muon. | Open |
| 9 | The missing Bond | A, A → B, (A ∧ B) → C ⊢ C | Release Delta with Rho, reuse Rho to form the Bond, then release Sigma. | Related 1.02 gives Delta up front. Keep the original three-run version available for review. |

## What to revisit before retiring the old exercises

- **Returning to a track.** The walkthrough for A second satellite asked the player to revisit a virtual track after sending back a result. Opening a second virtual track inside the first teaches a different operation.
- **Mixing returns.** Containment used Annihilation for the inner return and a Resonance for the outer one. Feedback added an extra transfer to the final part of Chain Reaction.
- **The same title can conceal a different puzzle.** Compare the old and proposed versions of First light, Relay and The missing Bond before porting hints or walkthroughs.
- **Old Discoveries counted eleven entries.** Seven were reactions, comprising Double inversion (DN), Bond, Separation, Superposition, Resolution, Resonant transfer and Backscatter. Recirculation had a lesson but no entry. Only the remaining four, T1 through T4, had stars in the Singularity.
- **T4 had two uses.** A player could instantiate the complete law at a star or directly collide matching Resonances anywhere the law was available. T2 and T4 were the only explicit bonus gates. A gate specified eligibility to start a challenge, independently of the route used to solve it.

## Original level data

<details>
<summary>Expand the archived rows for both source files</summary>

These are the original rows in load order. Full walkthroughs, prompts and diagrams lived separately in `chapter.ts`, `matter.ts`, `teaching.ts`, `experiment-lessons.ts` and `guide.ts`. The tables above summarize the moves each lesson taught.

### src/nucleus/chapter-0.txt

```text
# Reference ; name ; samples ; model or target ; law ; prerequisite ; control ; seed
## Matter
 ; Elementary particles ; ; A ; ; ; build-atom
 ; Inversion ; ; ~A ; ; ; build-shell ; A
 ; Bond ; ; A&B ; ; ; build-bond ; A
 ; Superposition ; ; A|B ; ; ; build-superposition ; A
 ; Resonance ; ; A->B ; ; ; build-resonance ; A
## Structure
 ; Inside the Bond ; ; (~A)&B ; ; ; build-inner ; A
 ; Around the Bond ; ; ~(A&B) ; ; ; build-outer ; A
 ; A larger nucleus ; ; (A&B)->C ; ; ; build-nucleus ; A&B
## Experimentation
 ; First light ; A ; ~~A ; ; ; beam
 ; Recirculation ; A ; A ; ; ; recirculate
 ; Reversal of a reaction ; ~~A ; A ; ; ; reversal
 ; Successive reactions ; A ; ~~~~A ; ; ; repeat
 ; Another sample ; B ; ~~B ; ; ; generalize
## Rules of interaction
 ; Double inversion ; B, ~B, ~~B ; ~~~B ; dn ; ; meta-inversion
# Bonds
 ; Making a Bond ; A, B ; A&B ; ; ; combine
 ; Separation ; A&B ; B ; ; ; separation
 ; Substituting a Bond ; A, A&B, B ; ~~(A&B) ; ; ; meta-bond
 ; Rearrangement ; A&B ; B&A
# Superpositions
 ; Making a Superposition ; A ; A|B ; ; ; addition
 ; Resolution ; A|B, ~A ; B
# Resonances
 ; Resonant transfer ; A, A->B ; B
1.0001 ; Backscatter ; ~B, A->B ; ~A
 ; Isolation ; A&C, A->~B, B|D ; D
```

### src/nucleus/chapter-1.txt

```text
# Reference ; name ; givens ; target ; discovery ; required law ; new control
## Virtual experiments
1.101 T1 ; Echo symmetry ; ; A->A ; t1 ; ; virtual
       ; Under the hypothesis ; A ; B->(A&B)
1.002  ; Relay ; P->Q, Q->R ; P->R
       ; Virtual backscatter ; A->B ; ~B->~A

# Annihilation
       ; Instability ; A->B, A->~B ; ~A ; ; ; annihilation

# Open experiments
       ; An open experiment ; A->B, (~B->~A)->C ; C
       ; A second satellite ; B, C ; (A->B)&(A->C)

# Nested experiments
       ; Containment ; C->(A->B), A->~B ; C->~A

## Discoveries
1.102 T2 ; Spectator effect ; ; A->(B->A) ; t2
1.103 T3 ; Resonant capture ; ; A->((A->B)->B) ; t3
1.104 T4 ; Cascade transfer ; ; (A->B)->((B->C)->(A->C)) ; t4

## Optional challenges
# Optional challenges
1.0002 ; Double reversal ; ~~(P->Q), P ; Q
1.0003 ; Countercharge ; P, R->~Q, P->Q ; ~R
1.0004 ; Nested particles ; P->(Q->R), (Q->R)->S, ~S ; ~P
1.001 ; Reversal ; ~Q ; (P->Q)->~P
1.022 ; Cold injection ; (P->~R)->Q, ~R ; Q ; ; t2
1.033 ; Long baseline ; Q->P, R->~S, P->R ; Q->~S ; ; t4
       ; Chain Reaction ; A->B, B->(C->D), C->~D, (B&~C)->E ; A->E
       ; Feedback ; A->B, B->(C->D), C->~D, (B&~C)->(B->E) ; A->E
       ; The missing Bond ; A, A->B, (A&B)->C ; C
```

</details>

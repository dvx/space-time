# Spacetime · Campaign

**Proposed campaign.** This file covers puzzle order, goals and scene triggers. All proposed lines and Guide hints are in [Dialogue for review](dialogue-draft.md#review-now). The [live script](../src/nucleus/story/en) uses the original IDs.

| Live today | Proposed change |
| --- | --- |
| One playable chapter, 0.01–0.14 plus bonuses | End the lab tutorial at 0.03. Open Chapter 1 with the existing Separation lesson. |
| Empty chamber at 0.09, Echo symmetry at 0.13 | Keep the full empty run together at 3.01. Award the first star in 3.03. |
| One earnable star | Add the remaining laws and shortcuts in [unlock order](unlocks.md#unlock-order). Teach ID before disjunction. |

**Who we’re teaching.** A puzzle player who has never taken a logic course. They can see that a Bond has two parts before they know the word “conjunction.” Let them make a prediction, run the machine and see whether they were right.

This is the design for the next campaign. The [playable sequence](../src/nucleus/campaign/chapter-0.txt) still uses the original 0.01–0.14 numbering. Use [BOOM and the Singularity](unlocks.md) for every product, star, shortcut and unlock. Review [proposed dialogue](dialogue-draft.md) before recording. Use [Editing the story](story.md) for the live script.

| Chapter | Question the player can answer by the end | Final experiment |
| --- | --- | --- |
| [0 · The lab](#0--the-lab) | What can I load, and which result do I keep? | Pick the right Bond from two collision products. |
| [1 · Conjunction](#1--conjunction) | What do I need to make this Bond? What can I recover from it? | Change which two parts are bound together first. |
| [2 · Direct derivation](#2--direct-derivation) | Which available sample can set this reaction off? | Trace a missing nucleus backwards through two transfers. |
| [3 · Conditional derivation](#3--conditional-derivation) | If I had this nucleus, what could I release? | Prove Exchange and use it in a single run. |
| [4 · Indirect derivation](#4--indirect-derivation) | Which assumption would make the lab inconsistent? | Prove that a sample and its inversion cannot coexist in a Bond. |
| [5 · Disjunction](#5--disjunction) | What follows regardless of which arm holds? | Package two routes to the same particle. |
| [6 · Biconditional derivation](#6--biconditional-derivation) | Can I do the experiment in both directions? | Open Fuller's interlock with a proof that works both ways. |

## How to teach a principle

**One new decision per lesson.** Let the player see the target before anyone speaks. Give the Guide one action at a time and clear it as soon as the player acts. If they already did it, skip the prompt. Keep scientists quiet during an independent solve.

| Skill | First with help | Then on their own |
| --- | --- | --- |
| Read a shape | 0.03 · Follow the two colors to the correct Bond. | 1.02 · Choose the order with a new pair. |
| Work with live samples | 1.01 · Recover one part of a Bond. | 1.03 · Recover both parts and reverse the order. |
| Follow a reaction | 2.02 · Match the nucleus. | 2.03 · Find it inside another particle. |
| Use a temporary sample | 3.01 · Follow the empty run all the way home. | 3.02 · Make the missing Resonance at home. |
| Predict an indirect return | 4.02 · Change the pair that collides. | 4.03 · Change only what opened the branch. |
| Use a Superposition | 5.02 · Rule out the first arm. | 5.03 · Rule out a different arm on each fork. |
| Establish both directions | 6.01 · Combine two supplied Resonances. | 6.04 · Make both from scratch. |

**Rule sequence for designers.** Direct derivation starts with the visible parts in Chapter 1. Chapter 2 adds modus ponens, double negation and modus tollens. Chapter 3 introduces assumptions, inherited samples and conditional returns. Chapter 4 adds negation introduction and classical indirect proof. Chapter 5 introduces addition and disjunctive syllogism, then combines them with ID. Chapter 6 introduces and unpacks the biconditional.

Accept any verified solution. Keep detailed routes in the Guide. Use discoveries to name a reaction after the player sees it.

The tables are for designers. In `A, B ⊢ C`, supply Rho and Delta and request Sigma on EXP-0. A bare `⊢` starts with no samples. The Synth can draft any available shape. Only extracted results can enter the chamber. Teach through the shape, motion and destination of the particles. Keep the formal proof internal.

### Where the sequence comes from

- [Terence Tao’s QED](https://teorth.github.io/QED/) opens with AND. We borrow the progression from assembling and taking apart a pair to regrouping three parts. A player can make an unhelpful move and keep working.
- [UCLA’s Logic 2010](https://logiclx.humnet.ucla.edu/Brief_IntroToLogic2010.pdf) uses Terry Parsons’s *An Exposition of Symbolic Logic*. [Chapter 1, §§4–8 and 11](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/Logic-Text-Sep10-Chapter-1.pdf) supplies the sequence of direct, conditional and indirect derivation, followed here one chapter at a time. We introduce theorems as soon as players can discharge their assumptions. Parsons starts with implication and negation. We move conjunction forward so players can learn direct reasoning on visible parts first.
- [*forall x: Calgary*, Ch. 17](https://forallx.openlogicproject.org/html/Ch17.html) pairs making each connective with using it. [Ch. 18](https://forallx.openlogicproject.org/html/Ch18.html) informs the hints. Work backwards from the target, then forwards from available samples. [Ch. 19](https://forallx.openlogicproject.org/html/Ch19.html) covers the extra moves we use for Backscatter, double inversion and Selective release.
- Our biconditional derivation (BD) combines two completed conditionals, following the two directions in [Parsons, Ch. 2](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%202%20Aug%202013.pdf). The planned verifier adapter can establish each direction in its own subproof as in [*forall x*, §17.6](https://forallx.openlogicproject.org/html/Ch17.html). We use classical indirect derivation (ID) to solve cases in 5.06. A dedicated case-splitting control would require a separate lesson.

### When to move on

| After | Watch for the player to… | If they get stuck |
| --- | --- | --- |
| 1.05 | Identify the last collision and its two inputs. | Point to the outermost join in the target. |
| 2.10 | Trace a chain both forward and backwards. | Compare the satellite with the shell around the incoming sample. |
| 3.14 | Predict the nucleus and destination of a return. | Compare the branch opener with the sample being sent up. |
| 4.05 | Predict what comes home when a different pair annihilates. | Replay the two Delta collisions with only the opening sample changed. |
| 5.06 | Explain why either arm suffices. | Ask which satellite is shared, then what would happen if it were inverted. |
| 6.04 | Produce both directions at home. | Inspect the first return and ask for its reverse on a fresh track. |

These are observations for the Guide. The experiment ends when the target arrives. Keep the extra practice optional.

## 0 · The lab

Keep the [Berkeley letter](../src/nucleus/story/en/intro.md) and the pullback from the accelerator to Kepler-125 b. Voss was the player's advisor. Why did Fuller sign too? Let her interest in the order of two samples be the first clue.

| ID | Experiment | Task | Stop when… |
| --- | --- | --- | --- |
| 0.01 | [The Synth](../src/nucleus/story/en/0.01.md) | Drag Rho onto the workbench. Inspect its color and shape. | The player has made a draft. Fuller points out that the live collection is empty. |
| 0.02 | [First light](../src/nucleus/story/en/0.02.md) | `A ⊢ A` | Load a live Rho into the tokamak, fire, inspect Rho and Rho-2 in BOOM, extract the unchanged one. |
| 0.03 | [First collision](../src/nucleus/story/en/0.03.md) | `A, B ⊢ A ∧ B` | Crash Rho and Delta. Inspect both outcomes, match the target order and extract Zeinnium. |

**End on the first collision.** Keep the existing tutorial dialogue and timing. The player has made a draft, run a live sample and picked a collision product. Leave the Bond in view. It opens the next lesson.

## 1 · Conjunction

**Keep** the live [Separation dialogue](../src/nucleus/story/en/0.04.md).

**Collide two samples to make a Bond. Run it alone to get either part back.** Start with the Bond from the tutorial. Let the player notice they can run it again.

| ID | Experiment | Samples ⊢ target | Teaching beat |
| --- | --- | --- | --- |
| 1.01 | [Separation](../src/nucleus/story/en/0.04.md) | `A ∧ B ⊢ B` | Run Zeinnium alone. Find Delta. Let the player notice which sample stayed behind. |
| 1.02 | Back together | `A, C ⊢ C ∧ A` | Recreate the first collision with Sigma. Choose the order without a prompt. |
| 1.03 | [Rearrangement](../src/nucleus/story/en/0.05.md) | `A ∧ B ⊢ B ∧ A` | First independent proof. Separate twice and recombine. Save this run for 3.13 and 6.06. |
| 1.04 | Under the surface | `(A ∧ B) ∧ C ⊢ B` | Separate the outer Bond. Inspect the intact inner one before the second run. |
| 1.05 | A different pair | `(A ∧ B) ∧ C ⊢ A ∧ (B ∧ C)` | Start with the same sample. Work backwards from the two pieces needed for the final collision. |
| 1.B1 | Twice around | `A ⊢ A ∧ A` | Load the same sample twice. Remember this move in 6.04. |

[Guide · 1.03](dialogue-draft.md#guide103) · Let the player attempt the reversal independently. Save the second separation for the walkthrough.

At 1.05 draw attention to the smaller Bond inside the **target**. Ask which two samples could produce that Bond. Reuse this question whenever a later collision has a compound input.

## 2 · Direct derivation

[Dialogue · 2.06](dialogue-draft.md#206) · [2.07](dialogue-draft.md#207) · [2.09](dialogue-draft.md#209)

**A Resonance takes a matching nucleus and releases its satellite.** Start with a form the player might mistake for a Bond. Keep every run on EXP-0 while they learn to chain consequences from the supplied samples.

| ID | Experiment | Samples ⊢ target | Teaching beat |
| --- | --- | --- | --- |
| 2.01 | [Pion](../src/nucleus/story/en/0.06.md) | Draft `A → B` | Put Delta in orbit around Rho. Compare with the side-by-side Bond in the Synth. |
| 2.02 | [Resonant transfer](../src/nucleus/story/en/0.07.md) | `A, A → B ⊢ B` | Try Pion solo, then supply the matching nucleus. Introduce modus ponens. |
| 2.03 | [Hidden nucleus](../src/nucleus/story/en/0.08.md) | `A ∧ C, A → B ⊢ B` | Find the required Rho inside a Bond. Give only the quest. |
| 2.04 | Across the ring | `A, A → B, B → C ⊢ C` | Produce the missing Delta. Reuse this setup in 3.05 with Rho removed. |
| 2.05 | The whole nucleus | `A, B, (A ∧ B) → C ⊢ C` | Load an intact Bond. One of its parts alone cannot trigger the transfer. |
| 2.06 | The missing shell | Draft `¬A`, then `¬(A → B)` | Pick up the Rho-2 thread from First light. Place one shell around the entire Resonance. |
| 2.07 | Double inversion | `A ⊢ ¬¬A` | Recover the product passed over in 0.02. |
| 2.08 | Inside the shells | `¬¬(A → B), A ⊢ B` | Remove two outer shells, then use Pion. |
| 2.09 | Backscatter | `A → B, ¬B ⊢ ¬A` | Strike Pion with the inverted satellite. Recover the inverted nucleus by modus tollens. |
| 2.10 | A cold detector | `A → B, B → C, ¬C ⊢ ¬A` | Work back through both Resonances. Compare with 2.04. |
| 2.B1 | Countercharge | `A, E → ¬B, A → B ⊢ ¬E` | Produce Delta, add two shells, then use Backscatter on the Resonance whose satellite already has one shell. |

*2.02.* Let a solo run expose the difference between Separation and Transfer. In 2.09 wait for the player to inspect the inverted product before naming the new reaction.

Bring the relay back in 3.05 with Rho missing.

## 3 · Conditional derivation

**To make a Resonance, work backwards from its target shape.** In conditional derivation (CD), the opening sample becomes the nucleus of the returned Resonance. Nothing you make there becomes a sample at home until a return justifies it.

### 3.01 · The empty chamber

`A ⊢ B → (A ∧ B)` · Give the player Rho. The target needs Delta at its center. Where can they get one?

**Keep the [existing empty-chamber scene](../src/nucleus/story/en/0.09.md) together.** This is the first empty run. Use the original timing for Voss’s question, Fuller’s interruption and the offer-letter line. Both scientists know what will happen.

| Wait for… | Draw attention to… |
| --- | --- |
| The first empty run | The white cloud. Let the player see it before Fuller explains it. |
| Virtual Delta on EXP-1 | The flicker. Rho came along from home. Delta belongs to this branch. |
| The Bond from the collision | The familiar shape from 0.03. Run it alone here. |
| The central wormhole | The destination on **Extract ↑ EXP-0**. |
| The returned Resonance | Delta is the nucleus. The entire Bond is in orbit. |

The first run teaches both assumption and conditional return. Let the player inspect the result at home before Fuller explains the rule. Keep the qualifier about what can cross in her line about what survives the crossing. It sets up 4.01.

[Guide · 3.02](dialogue-draft.md#guide302) · Draw attention to the missing nucleus at home.

### 3.02–3.04 · The first law

**Why wait until 3.03?** In 0.02 the player already has Rho. In 3.01 they need a live Rho to make the Bond. In 3.03 they start with nothing and bring home a Resonance. In 3.04 they find out how much of that discovery applies to a Bond.

| ID | Experiment | Samples ⊢ target | Direction |
| --- | --- | --- | --- |
| 3.02 | [Bring it home](../src/nucleus/story/en/0.11.md) | `A, (B → (A ∧ B)) → C ⊢ C` | Recreate the missing nucleus unaided. Collide the returned Resonance with the supplied one to release Sigma at home. Reuse the virtual Sigma hint only if the player actually makes Sigma on a branch. |
| 3.03 | Echo symmetry | `⊢ A → A` | Open with Rho. Run the virtual Rho itself and return Gamma. Award **Echo symmetry**. |
| 3.04 | [The Singularity](../src/nucleus/story/en/0.14.md) | `⊢ (A ∧ B) → (A ∧ B)` | Keep the existing black sphere scene. Fill either slot of Echo symmetry with the Bond from the first collision. One edit fills both positions. Extract the entire Resonance on EXP-0. |

[Dialogue · 3.03](dialogue-draft.md#303) · Keep the live Echo symmetry exchange. The alternate take is recorded alongside it for comparison.

*At the start of 3.04, ask which part of the last experiment depended on the sample being Rho. Guide the first visit to the Singularity. Accept a fresh branch proof too.*

### 3.05–3.09 · One level at a time

| ID | Experiment | Samples ⊢ target | Direction |
| --- | --- | --- | --- |
| 3.05 | The relay | `A → B, B → C ⊢ A → C` | Open with Rho. Use Pion and Photon in sequence. Return Beta. Keep this experiment on file for 3.10. |
| 3.06 | Spectator effect | `⊢ A → (B → A)` | Open with Rho, then run empty again and open with Delta. Run the inherited Rho. Return Omega one level, then Theta home. Award **Spectator effect**. |
| 3.07 | A different spectator | `D, (C → D) → E ⊢ E` | Fill the first slot of Spectator effect with Tau and the second with Sigma. Apply the law to Tau. Use the returned Resonance to release Lambda. |
| 3.08 | Resonant capture | `⊢ A → ((A → B) → B)` | Open with Rho, then Pion. Collide them. Return Gluon from the inner track and Boson from the outer. Award **Resonant capture**. |
| 3.09 | A change of nucleus | `B ⊢ (B → C) → C` | Apply Resonant capture to Delta with Sigma in the second slot. The target has a whole Photon at its center. |

[Dialogue · 3.06](dialogue-draft.md#306)

*In 3.08, let the player choose both branches. If they open with Pion first, ask which particle would end up at the center of the outermost Resonance.*

### 3.10–3.12 · Take away the samples

| ID | Experiment | Samples ⊢ target | Direction |
| --- | --- | --- | --- |
| 3.10 | One left | `A → B ⊢ (B → C) → (A → C)` | Remove Photon from the relay. Open with Photon and repeat 3.05 inside that branch. Return Psi. |
| 3.11 | Cascade transfer | `⊢ (A → B) → ((B → C) → (A → C))` | Remove Pion too. Open with Pion, Photon, then Rho. Return Beta, Psi, then Orion. Award **Cascade transfer** and its collision shortcut. |
| 3.12 | Bypass | `A → B, B → E ⊢ A → E` | Collide Pion and Kaon. Inspect Muon. Offer the star route as a hint on replay. |

[Dialogue · 3.11](dialogue-draft.md#311)

[Dialogue · 3.12](dialogue-draft.md#312)

### 3.13–3.14 · Back to the first collision

| ID | Experiment | Samples ⊢ target | Direction |
| --- | --- | --- | --- |
| 3.13 | Exchange | `⊢ (A ∧ B) → (B ∧ A)` | Make the entire Bond virtual. Repeat 1.03 and send the reverse home. Earn **Exchange** and its solo shortcut. |
| 3.14 | The wrong way round | `B ∧ C, (C ∧ B) → D ⊢ D` | Inspect the nucleus first. Run the Bond solo and pick the reversed product. Use it to release Tau. |

*3.14.* The star supplies the Resonance, the new beam supplies the reversed Bond, and separation still works. Ask which route took the fewest runs. Fuller keeps the record of **both orders** for 6.06.

### Optional · Two ways to load the chamber

| ID | Experiment | Samples ⊢ target | Direction |
| --- | --- | --- | --- |
| 3.B1 | A layer deeper | `(A ∧ B) → C ⊢ A → (B → C)` | Open with Rho, then Delta. Make Zeinnium and release Sigma. Bring Photon up one track and the final Resonance home. |
| 3.B2 | Unpacking the nucleus | `A → (B → C) ⊢ (A ∧ B) → C` | Start with the result of 3.B1. Open with Zeinnium. Separate out Rho and Delta, use them in order, then run Sigma alone. |

[Dialogue · 3.B2](dialogue-draft.md#3b2)

### Optional · A shared nucleus

**3.B3** · `A → B, A → C ⊢ A → (B ∧ C)`. Use one virtual Rho for both transfers. Assemble the two satellites before closing the branch. This revisits 1.05 with both ingredients still to be made.

## 4 · Indirect derivation

**Open with the opposite of the goal. Find any particle and its exact inversion on that track.** The contradiction discharges the opening assumption. Keep the same white cloud as CD. Give the player a chance to predict the destination before extracting.

For a target `¬X`, open with `X` and use negation introduction. For a positive target `X`, open with `¬X` and use classical indirect proof. The player discovers the distinction by changing one shell in 4.03.

### 4.01 · Annihilation

`A → ¬A ⊢ ¬A` · Ask for Rho-1 at home. Open with Rho, collide it with Axion and extract Rho-1. Let the player inspect the wormhole.

[Dialogue · 4.01](dialogue-draft.md#401) · Let the player inspect the ordinary return first. It would bring back the starting Resonance. Offer a collision hint only if they stall. After the flash, hold on the bare sample and the destination.

### 4.02–4.05 · Change one thing

| ID | Experiment | Samples ⊢ target | Direction |
| --- | --- | --- | --- |
| 4.02 | The wrong particle | `A → B, A → ¬B ⊢ ¬A` | Open with Rho. Release Delta and Delta-1 separately. Annihilate them. Rho-1 returns again. |
| 4.03 | Inverted nuclei | `¬A → B, ¬A → ¬B ⊢ A` | Change only the nuclei. Open with Rho-1. Pause before the identical Delta collision so the player can predict the return. |
| 4.04 | An entire Pion | `(A → B) → C, (A → B) → ¬C ⊢ ¬(A → B)` | Open with Pion. The Sigma pair yields a shell around the whole Pion. |
| 4.05 | One floor up | `C → (A → B), C → (A → ¬B) ⊢ C → ¬A` | Open with Sigma and release both Resonances. Open with Rho. Annihilate the Deltas. Run the returned Rho-1 alone on the Sigma track to finish. |

[Dialogue · 4.02](dialogue-draft.md#402)

[Dialogue · 4.03](dialogue-draft.md#403)

*Use the same cloud throughout. The last action decides how the experiment ends. A solo wormhole return packages a conditional. A collision between a sample and its inversion closes the branch and sends the opposite of its opening assumption up one track.*

[Guide · 4.01](dialogue-draft.md#guide401) · After the flash, show the opening sample and the destination in the wormhole inspection.

### 4.06–4.07 · Reverse transfer

| ID | Experiment | Samples ⊢ target | Direction |
| --- | --- | --- | --- |
| 4.06 | Reverse transfer | `⊢ (A → B) → (¬B → ¬A)` | Open with Pion, then Delta-1. Use Backscatter to release Rho-1. Return Kappa, then the full law. Award **Reverse transfer** and its solo shortcut. |
| 4.07 | One pass | `A → B ⊢ ¬B → ¬A` | Run Pion alone and extract Kappa. The star route takes one extraction and a collision with Pion. |

*The player already knows Backscatter from Chapter 2. If they try another empty run inside 4.06, let them open with Rho. Pion yields Delta, which annihilates with the inherited Delta-1. Rho-1 arrives exactly where Backscatter would have put it. Play the line that matches the route.*

[Dialogue · 4.06](dialogue-draft.md#406) · Play only the exchange for the route taken.

### 4.08–4.09 · The interlock

| ID | Experiment | Samples ⊢ target | Direction |
| --- | --- | --- | --- |
| 4.08 | Inverted Bond | `⊢ ¬(A ∧ ¬A)` | Open with the Bond inside the shell. Separate, then annihilate its parts. Earn **Inverted Bond**. |
| 4.09 | The interlock | `¬((A ∧ B) ∧ ¬(A ∧ B)) → C ⊢ C` | Fit a complete Bond into the star. Use the result to release Sigma. |

*4.09.* Fuller has had a device on her bench since the player arrived. Its nucleus accepts a law. When it opens, show two transfer records in the Guide, one with Rho at the center and one with Delta. Save the second record for Chapter 6.

[Dialogue · 4.09](dialogue-draft.md#409)

### 4.B1 · Under one shell

`⊢ ¬((A ∧ B) ∧ ¬(A ∧ B))` · Open with the entire target stripped of its outermost shell. Separate the outer Bond to recover Zeinnium and Zeinnium-1. Collide the intact pair. Leave the player to decide how far to separate.

[Guide · 4.B1](dialogue-draft.md#guide4b1)

## 5 · Disjunction

**Principle.** One sample is enough to establish a Superposition. To recover a particular arm, rule out the other one. If either arm leads to the same satellite, the player can secure that satellite without finding out which arm held.

*Set out Rho alone. On inspecting a fork in BOOM, let the player draft Delta on the open arm in the Synth.*

[Dialogue · 5.01](dialogue-draft.md#501) and [5.02](dialogue-draft.md#502) · Let the player discover what they can recover from a fork. Give them the inverted sample in 5.02.

| ID | Experiment | Samples ⊢ target | Teaching beat |
| --- | --- | --- | --- |
| 5.01 | The open fork | `A ⊢ A ∨ B` | Addition. Pick the fork with Rho first. Draft the other arm, then extract the Superposition. Unlock its shape in the Synth. |
| 5.02 | Selective release | `A ∨ B, ¬A ⊢ B` | Disjunctive syllogism. Collide Rho-1 with the Superposition to release Delta. |
| 5.03 | Overlap | `A ∨ B, B ∨ C, ¬B ⊢ A ∧ C` | Strike each Superposition with Delta-1. Resolve opposite sides, then bond the results. |
| 5.04 | Opposite arms | `⊢ A ∨ ¬A` | Use ID twice to prove excluded middle. Earn **Opposite arms**. |
| 5.05 | A matched pair | `(B ∨ ¬B) → C ⊢ C` | Start empty in the chamber. Fill both positions of the star with Delta in one edit. Release Sigma. |
| 5.06 | Two routes to Sigma | `A ∨ B, A → C, B → C ⊢ C` | Assume Sigma-1. Use Backscatter (MT) on the first Resonance, Selective release on the fork, then Resonant transfer on the second Resonance. Annihilate Sigma with Sigma-1. |
| 5.07 | Common return | `⊢ ((A → C) ∧ (B → C)) → ((A ∨ B) → C)` | Open with the Bond of Resonances. Separate them. Open with the fork and repeat 5.06 inside. Return twice by CD. Earn **Common return**. |
| 5.08 | In reserve | `A → C, B → C ⊢ (A ∨ B) → C` | Bond the two samples and apply the new star. The fork is now part of the result. |

**5.04 · Hint sequence.** Let the player request each step independently.

[Guide · 5.04](dialogue-draft.md#guide504)

**5.06 · Why ID comes first.** Both routes end in Sigma. Let the player try a solo run on the fork. Neither arm comes out by itself. If they ask for help, reveal one question at a time.

[Dialogue · 5.06](dialogue-draft.md#506) · [Guide · 5.06](dialogue-draft.md#guide506)

Sigma and Sigma-1 can now annihilate. This is proof by cases using familiar moves. Accept either route. In 5.07 the same idea runs inside two conditional branches.

*5.08, after extraction.* The player has made a device that works whichever arm is available. Fuller takes out the two transfer records. Let the player inspect the samples before Voss identifies them.

[Dialogue · 5.08](dialogue-draft.md#508)

## 6 · Biconditional derivation

[Dialogue · 6.01](dialogue-draft.md#601)

**Controls.** Reuse the two outer tracks, the ordinary product picker and the solo beam. Give a Twin two ends of equal prominence. Keep both ends free of lettering. Inspection shows the two transfers in succession. Keep the ordinary Bond of the two Resonances available for comparison. In 6.04 give a single hint after the first return, “Which nucleus do you need for the trip back?” Both directions must be available on the same track. Keep branch selection and proof checking out of the collision UI.

**Principle.** Establish each direction on its own. A Twin Resonance contains two usable conditionals. The player can supply either from inventory or make it by CD. The first full BD begins with an empty chamber.

| ID | Experiment | Samples ⊢ target | Teaching beat |
| --- | --- | --- | --- |
| 6.01 | The return trip | `A → B, B → A ⊢ A ↔ B` | Collide Pion with Omega. Compare a Bond, the Cascade echoes and the Twin Resonance. Extract the Twin. Unlock its shape in the Synth. |
| 6.02 | Take it apart | `A ↔ B ⊢ (A → B) ∧ (B → A)` | Run the Twin alone twice, taking a different Resonance each time. Bond them in the requested order. |
| 6.03 | Long way home | `A → B, B → C, C → A ⊢ A ↔ B` | Identify the missing direction. Cascade transfer gives it in one collision. |
| 6.04 | Two empty runs | `⊢ A ↔ (A ∧ A)` | Start with Rho and bond it to itself. Return that Resonance. From EXP-0, open a fresh track with the Bond and separate it. Return the reverse direction and collide the pair. |
| 6.05 | Lost signal | `A → B, (B ∧ ¬A) → C, (B ∧ ¬A) → ¬C ⊢ A ↔ B` | Open with Delta, then Rho-1. Form the Bond and annihilate the Sigma pair. Return Pion’s reverse by CD and complete the Twin. |
| 6.06 | Mutual exchange | `⊢ (A ∧ B) ↔ (B ∧ A)` | Apply Exchange in both directions. Either two star extractions or two independent CD returns work. Earn **Mutual exchange**. |
| 6.07 | The Kepler sample | `(((C ∧ A) ∧ B) ↔ (B ∧ (C ∧ A))) → D ⊢ D` | Use Mutual exchange with the entire Sigma–Rho Bond in one shape and Delta in the other. The interlock requires the Twin itself. Release Tau. |

*6.04, after the first return.* Keep the new Resonance visible in EXP-0. If the player opens a nested track, point to the destination on the wormhole.

[Dialogue · 6.04](dialogue-draft.md#604)

*6.07, after the interlock releases Tau.* Call back to the signed offer. Give Fuller the last line.

[Dialogue · 6.07](dialogue-draft.md#607)


# Spacetime · Campaign

**Puzzle order and scene triggers.** [Review the proposed lines](dialogue-draft.md#review-now) · [Find a live scene](dialogue-draft.md#reuse) · [Look up an unlock](unlocks.md#stars-and-shortcuts)

| Live today | Proposed change |
| --- | --- |
| One playable chapter, 0.01–0.14 plus bonuses | End the lab tutorial at 0.03. Open Chapter 1 with the existing Separation lesson. |
| Empty chamber at 0.09, Echo symmetry at 0.13 | Keep the full empty run together at 3.01. Award the first star in 3.03. |
| One earnable star | Add the remaining laws and shortcuts in [unlock order](unlocks.md#unlock-order). Teach ID before disjunction. |

**Who we’re teaching.** A puzzle player who has never taken a logic course. They can see that a Bond has two parts before they know the word “conjunction.” Let them make a prediction, run the machine and see whether they were right.

Planned IDs apply throughout this file. [Live lesson IDs](../src/nucleus/campaign/chapter-0.txt) refer to the playable build. The sequence below supersedes the earlier split in the story-editing guide. Keep the entire first empty run in 3.01.

| Chapter | Question the player can answer by the end | Final experiment |
| --- | --- | --- |
| [0 · The lab](#0--the-lab) | What can I load, and which result do I keep? | Pick the right Bond from two collision products. |
| [1 · Conjunction](#1--conjunction) | What do I need to make this Bond? What can I recover from it? | Change which two parts are bound together first. |
| [2 · Direct derivation](#2--direct-derivation) | Which available sample can set this reaction off? | Trace a missing nucleus backwards through two transfers. |
| [3 · Conditional derivation](#3--conditional-derivation) | If I had this nucleus, what could I release? | Prove Exchange and use it in a single run. |
| [4 · Indirect derivation](#4--indirect-derivation) | Why did a different particle come back from the same collision? | Use Annihilation to open the interlock. |
| [5 · Disjunction](#5--disjunction) | Can I get the same particle from either arm? | Package both routes into one Resonance. |
| [6 · Biconditional derivation](#6--biconditional-derivation) | Can I do the experiment in both directions? | Open Fuller's interlock with a proof that works both ways. |

## Understanding a solved experiment

A player can make the right collision and still wonder why that product appeared. Offer a short [Why? entry](dialogue-draft.md#why) in the Guide after extraction. Let them inspect the shapes involved in their run.

**2.09 · Backscatter.** Compare the sample inside the shell with the particle in orbit. Then compare the particle at the center with the one inside the outgoing shell. [Draft explanation](dialogue-draft.md#why209)

**4.02 · Annihilation.** Two different pairs can give the same return. Keep the branch opener visible. The pair triggers Annihilation and the opener determines what comes home. [Draft explanation](dialogue-draft.md#why402)

**For writers.** Rho-1 is Rho with one shell. The player can have both Rho and Rho-1 on a track and collide them. The proof verifier uses negation internally. Keep that distinction in every explanation.

### Guided run and independent use

| Skill | First with help | Then on their own |
| --- | --- | --- |
| Read a shape | 0.03 · Follow the two colors to the correct Bond. | 1.02 · Choose the order with a new pair. |
| Work with live samples | 1.01 · Recover one part of a Bond. | 1.03 · Recover both parts and reverse the order. |
| Follow a reaction | 2.02 · Match the nucleus. | 2.03 · Find it inside another particle. |
| Use a temporary sample | 3.01 · Follow the first empty run all the way home. | 3.02 · Use its result to supply the missing nucleus. |
| Predict an indirect return | 4.02 · Change the pair that collides. | 4.03 · Change only what opened the branch. |
| Recover either arm | 5.02 · Match the shell around Rho. | 5.03 · Strike a different arm on each fork. |
| Establish both directions | 6.01 · Combine two supplied Resonances. | 6.04 · Make both from scratch. |

**Rule sequence for designers.** Direct derivation starts with the visible parts in Chapter 1. Chapter 2 adds modus ponens, double negation and modus tollens. Chapter 3 introduces assumptions, inherited samples and conditional returns. Chapter 4 adds negation introduction and classical indirect proof. Chapter 5 introduces addition and disjunctive syllogism, then combines them with ID. Chapter 6 introduces and unpacks the biconditional.

Accept any verified solution. Keep detailed routes in the Guide. Use discoveries to name a reaction after the player sees it.

The tables are for designers. In `A, B ⊢ C`, supply Rho and Delta and request Sigma on EXP-0. A bare `⊢` starts with no samples. The Synth can draft any available shape. Only extracted results can enter the chamber. Teach through the shape, motion and destination of the particles. Keep the formal proof internal.

### Where the sequence comes from

- [Terence Tao’s QED](https://teorth.github.io/QED/) opens with AND. We borrow the progression from assembling and taking apart a pair to regrouping three parts. A player can make an unhelpful move and keep working.
- [UCLA’s Logic 2010](https://logiclx.humnet.ucla.edu/Brief_IntroToLogic2010.pdf) uses Terry Parsons’s *An Exposition of Symbolic Logic*. [Chapter 1, §§4–8 and 11](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/Logic-Text-Sep10-Chapter-1.pdf) supplies the sequence of direct, conditional and indirect derivation, followed here one chapter at a time. We introduce theorems as soon as players can discharge their assumptions. Parsons starts with implication and negation. We move conjunction forward so players can learn direct reasoning on visible parts first.
- [*forall x: Calgary*, Ch. 17](https://forallx.openlogicproject.org/html/Ch17.html) pairs making each connective with using it. [Ch. 18](https://forallx.openlogicproject.org/html/Ch18.html) informs the hints. Work backwards from the target, then forwards from available samples. [Ch. 19](https://forallx.openlogicproject.org/html/Ch19.html) covers the extra moves we use for Backscatter, double inversion and Selective release.
- Our biconditional derivation (BD) combines two completed conditionals, following the two directions in [Parsons, Ch. 2](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/LogicText%20Chap%202%20Aug%202013.pdf). The planned verifier adapter can establish each direction in its own subproof as in [*forall x*, §17.6](https://forallx.openlogicproject.org/html/Ch17.html). We use classical indirect derivation (ID) to solve cases in 5.06. A dedicated case-splitting control would require a separate lesson.

## 0 · The lab

Keep the [Berkeley letter](../src/nucleus/story/en/intro.md) and the pullback from the accelerator to Kepler-125 b. Voss was the player's advisor. Why did Fuller sign too? Let her interest in the order of two samples be the first clue.

| ID | Experiment | Task | Stop when… |
| --- | --- | --- | --- |
| 0.01 | [The Synth](../src/nucleus/story/en/0.01.md) | Drag Rho onto the workbench. Inspect its color and shape. | The player has made a draft. Fuller points out that the live collection is empty. |
| 0.02 | [First light](../src/nucleus/story/en/0.02.md) | `A ⊢ A` | Load a live Rho into the tokamak, fire, inspect Rho and Rho-2 in BOOM, extract the unchanged one. |
| 0.03 | [First collision](../src/nucleus/story/en/0.03.md) | `A, B ⊢ A ∧ B` | Crash Rho and Delta. Inspect both outcomes, match the target order and extract Zeinnium. |

**End on the first collision.** Keep the existing tutorial dialogue and timing. The player has made a draft, run a live sample and picked a collision product. Leave the Bond in view. It opens the next lesson.

## 1 · Conjunction

**Keep** the live [Separation dialogue](../src/nucleus/story/en/0.04.md). [Why Separation works](dialogue-draft.md#why101) is available in the Guide.

**Collide two samples to make a Bond. Run it alone to get either part back.** Start with the Bond from the tutorial. Let the player notice they can run it again.

| ID | Experiment | Samples ⊢ target | Teaching beat |
| --- | --- | --- | --- |
| 1.01 | [Separation](../src/nucleus/story/en/0.04.md) | `A ∧ B ⊢ B` | Run Zeinnium alone. Find Delta. Let the player notice which sample stayed behind. |
| 1.02 | Back together | `A, C ⊢ C ∧ A` | Recreate the first collision with Sigma. Choose the order without a prompt. |
| 1.03 | [Rearrangement](../src/nucleus/story/en/0.05.md) | `A ∧ B ⊢ B ∧ A` | First independent proof. Separate twice and recombine. Save this run for 3.13 and 6.06. |
| 1.04 | Under the surface | `(A ∧ B) ∧ C ⊢ B` | Separate the outer Bond. Inspect the intact inner one before the second run. |
| 1.05 | A different pair | `(A ∧ B) ∧ C ⊢ A ∧ (B ∧ C)` | Start with the same sample. Work backwards from the two pieces needed for the final collision. |
| 1.B1 | Twice around | `A ⊢ A ∧ A` | Practice loading one sample twice. The Guide repeats the move in 6.04 for anyone who skipped this bonus. |

[Guide · 1.03](dialogue-draft.md#guide103) · Let the player attempt the reversal independently. Save the second separation for the walkthrough.

[Guide · 1.05](dialogue-draft.md#guide105) · Work backwards from the inner Bond. Reuse this hint when the player needs to build a compound input.

## 2 · Direct derivation

[Why Transfer works](dialogue-draft.md#why202) · [Dialogue · 2.06](dialogue-draft.md#206) · [2.07](dialogue-draft.md#207) · [2.09](dialogue-draft.md#209)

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

*2.02.* Let a solo run show why a Resonance behaves differently from a Bond. At 2.09 wait until the player inspects the product before naming Backscatter. [Why Backscatter works](dialogue-draft.md#why209) is available after the win.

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

[Why the Resonance returns](dialogue-draft.md#why301) · The first empty run teaches both assumption and conditional return. Let the player inspect the result at home before Fuller explains the rule. Keep the qualifier about what can cross in her line about what survives the crossing. It sets up 4.01.

### 3.02–3.04 · The first law

**Why wait until 3.03?** In 0.02 the player already has Rho. In 3.01 they need a live Rho to make the Bond. In 3.03 they start with nothing and bring home a Resonance. In 3.04 they find out how much of that discovery applies to a Bond.

| ID | Experiment | Samples ⊢ target | Direction |
| --- | --- | --- | --- |
| 3.02 | [Bring it home](../src/nucleus/story/en/0.11.md) | `A, (B → (A ∧ B)) → C ⊢ C` | Recreate the missing nucleus before the Guide steps in. Collide the returned Resonance with the supplied one to release Sigma at home. Reuse the virtual Sigma hint only if the player actually makes Sigma on a branch. |
| 3.03 | [Echo symmetry](../src/nucleus/story/en/0.13.md) | `⊢ A → A` | Open with Rho. Run the virtual Rho itself and return Gamma. Award **Echo symmetry**. |
| 3.04 | [The Singularity](../src/nucleus/story/en/0.14.md) | `⊢ (A ∧ B) → (A ∧ B)` | Keep the black sphere scene and shared first-visit cues. Fill either slot of Echo symmetry with the Bond from the first collision. One edit fills both positions. Extract the entire Resonance on EXP-0. |

[Guide · 3.02](dialogue-draft.md#guide302) · [Dialogue · 3.03](dialogue-draft.md#303) · [Why Echo symmetry holds](dialogue-draft.md#why303) · Keep the live Echo symmetry exchange. The alternate take is recorded alongside it for comparison.

[Guide · 3.04](dialogue-draft.md#guide304) · Guide the first Singularity visit. Accept a fresh branch proof as well.

### 3.05–3.09 · One level at a time

| ID | Experiment | Samples ⊢ target | Direction |
| --- | --- | --- | --- |
| 3.05 | [The relay](../src/nucleus/story/en/0.10.md) | `A → B, B → C ⊢ A → C` | Open with Rho. Use Pion and Photon in sequence. Return Beta. Keep this experiment on file for 3.10. |
| 3.06 | Spectator effect | `⊢ A → (B → A)` | Open with Rho, then run empty again and open with Delta. Run the original Rho that came down with you. Return Omega one level, then Theta home. Award **Spectator effect**. |
| 3.07 | A different spectator | `D, (C → D) → E ⊢ E` | Fill the first slot of Spectator effect with Tau and the second with Sigma. Apply the law to Tau. Use the returned Resonance to release Lambda. |
| 3.08 | Resonant capture | `⊢ A → ((A → B) → B)` | Open with Rho, then Pion. Collide them. Return Gluon from the inner track and Boson from the outer. Award **Resonant capture**. |
| 3.09 | A change of nucleus | `B ⊢ (B → C) → C` | Apply Resonant capture to Delta with Sigma in the second slot. The target has a whole Photon at its center. |

[Dialogue · 3.06](dialogue-draft.md#306) · Move the first nested-branch exchange here from live 0.12. The new exchange fires when the inner result reaches the parent.

[Guide · 3.08](dialogue-draft.md#guide308) · Let the player choose the opening particle on each branch.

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

[Guide · 3.14](dialogue-draft.md#guide314) · The star supplies the Resonance, the new beam supplies the reversed Bond, and separation still works. Fuller keeps the record of **both orders** for 6.06.

### Optional · Two ways to load the chamber

| ID | Experiment | Samples ⊢ target | Direction |
| --- | --- | --- | --- |
| 3.B1 | [A layer deeper](../src/nucleus/story/en/0.12.md) | `(A ∧ B) → C ⊢ A → (B → C)` | Open with Rho, then Delta. Make Zeinnium and release Sigma. Bring Photon up one track and the final Resonance home. Reuse the Sigma and return cues from live 0.12. |
| 3.B2 | [Unpacking the nucleus](../src/nucleus/story/en/0.B3.md) | `A → (B → C) ⊢ (A ∧ B) → C` | Supply the conditional earned in 3.B1 even on direct entry. Open with Zeinnium. Separate out Rho and Delta, use them in order, then run Sigma alone. |

[Dialogue · 3.B2](dialogue-draft.md#3b2)

### Optional · A shared nucleus

**[3.B3](../src/nucleus/story/en/0.B2.md)** · `A → B, A → C ⊢ A → (B ∧ C)`. Use one virtual Rho for both transfers. Assemble the two satellites before closing the branch. This revisits 1.05 with both ingredients still to be made.

## 4 · Indirect derivation

**Open with the inversion of the target. Collide any sample and its exact inversion on that track.** The return depends on the branch opener. Let players inspect both samples together before the collision.

For a target `¬X`, open with `X` and use negation introduction. For a positive target `X`, open with `¬X` and use classical indirect proof. In 4.03, change only the opening assumption and ask the player to predict the return.

### 4.01 · Annihilation

`A → ¬A ⊢ ¬A` · Ask for Rho-1 at home. Open with Rho, collide it with Axion and extract Rho-1. Let the player inspect the wormhole.

[Dialogue · 4.01](dialogue-draft.md#401) · Show the ordinary return if the player inspects it. Skip the explanation if they go straight to the collision. After Annihilation, let them inspect the bare sample before they extract it.

### 4.02–4.05 · Change one thing

| ID | Experiment | Samples ⊢ target | Direction |
| --- | --- | --- | --- |
| 4.02 | The wrong particle | `A → B, A → ¬B ⊢ ¬A` | Open with Rho. Release Delta and Delta-1 separately. Annihilate them. Rho-1 returns again. |
| 4.03 | Inverted nuclei | `¬A → B, ¬A → ¬B ⊢ A` | Change only the nuclei. Open with Rho-1. Let the player complete the same collision. Compare what came home with 4.02. |
| 4.04 | An entire Pion | `(A → B) → C, (A → B) → ¬C ⊢ ¬(A → B)` | Open with Pion. The Sigma pair yields a shell around the whole Pion. |
| 4.05 | One floor up | `C → (A → B), C → (A → ¬B) ⊢ C → ¬A` | Open with Sigma and release both Resonances. Open with Rho. Annihilate the Deltas. Run the returned Rho-1 alone on the Sigma track to finish. |

[Dialogue · 4.02](dialogue-draft.md#402) · [Why Rho-1 returns](dialogue-draft.md#why402) · Refer back to the first experiment only after the player has observed both outcomes.

[Dialogue · 4.03](dialogue-draft.md#403) · [Why the return changes](dialogue-draft.md#why403)

*Use the same cloud throughout. The last action decides how the experiment ends. A solo wormhole return packages a conditional. A collision between a sample and its inversion closes the branch and sends the opposite of its opening assumption up one track.*

[Guide · 4.01](dialogue-draft.md#guide401) and [4.02](dialogue-draft.md#guide402) · After the flash, show the opening sample and the destination in the wormhole inspection.

### 4.06–4.07 · Reverse transfer

| ID | Experiment | Samples ⊢ target | Direction |
| --- | --- | --- | --- |
| 4.06 | Reverse transfer | `⊢ (A → B) → (¬B → ¬A)` | Open with Pion, then Delta-1. Use Backscatter to release Rho-1. Return Kappa, then the full law. Award **Reverse transfer** and its solo shortcut. |
| 4.07 | One pass | `A → B ⊢ ¬B → ¬A` | Run Pion alone and extract Kappa. The star route takes one extraction and a collision with Pion. |

Backscatter is available from 2.09. In 4.06 the player can also open a third branch with Rho, release Delta from Pion and annihilate it with the inherited Delta-1. Both routes yield Rho-1 on the middle branch. Only the first successful route should cue dialogue.

[Dialogue · 4.06](dialogue-draft.md#406) · [Why each route works](dialogue-draft.md#why406) · Play only the exchange for the route taken.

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

**Principle.** One sample supplies the first arm of a fork. Draft the other arm. To extract an arm, collide the fork with the inversion of its partner. In 5.06 both routes lead to the same satellite.

*Set out Rho alone. On inspecting a fork in BOOM, let the player draft Delta on the open arm in the Synth.*

[Dialogue · 5.01](dialogue-draft.md#501) and [5.02](dialogue-draft.md#502) · Let the player discover what they can recover from a fork. Give them the inverted sample in 5.02.

| ID | Experiment | Samples ⊢ target | Teaching beat |
| --- | --- | --- | --- |
| 5.01 | The open fork | `A ⊢ A ∨ B` | Open the fork editor on Rho. Draft Delta on the other arm. Extract the result to unlock free drafting of the fork. |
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

[Dialogue · 5.06](dialogue-draft.md#506) · [Why either arm works](dialogue-draft.md#why506) · [Guide · 5.06](dialogue-draft.md#guide506)

Sigma and Sigma-1 can now annihilate. This is proof by cases using familiar moves. Accept either route. In 5.07 the same idea runs inside two conditional branches.

*5.08, after extraction.* The player has made a device that works whichever arm is available. Fuller takes out the two transfer records. Let the player inspect the samples before Voss identifies them.

[Dialogue · 5.08](dialogue-draft.md#508)

## 6 · Biconditional derivation

[Dialogue · 6.01](dialogue-draft.md#601)

**Controls.** Reuse the two outer tracks, the ordinary product picker and the solo beam. Give a Twin two ends of equal prominence. Keep both ends free of lettering. Inspection shows the two transfers in succession. Keep the ordinary Bond of the two Resonances available for comparison. Both directions must be available on the same track. Keep branch selection and proof checking out of the collision UI.

**Principle.** Establish each direction on its own. A Twin Resonance contains two usable conditionals. The player can supply either from inventory or make it by CD. The first full BD begins with an empty chamber.

| ID | Experiment | Samples ⊢ target | Teaching beat |
| --- | --- | --- | --- |
| 6.01 | The return trip | `A → B, B → A ⊢ A ↔ B` | Collide Pion with Omega. Compare a Bond, the Cascade echoes and the Twin Resonance. Extract the Twin. Unlock its shape in the Synth. |
| 6.02 | Take it apart | `A ↔ B ⊢ (A → B) ∧ (B → A)` | Run the Twin alone twice, taking a different Resonance each time. Bond them in the requested order. |
| 6.03 | Long way home | `A → B, B → C, C → A ⊢ A ↔ B` | Identify the missing direction. Cascade transfer gives it in one collision. |
| 6.04 | Two empty runs | `⊢ A ↔ (A ∧ A)` | Assume Rho. Load the same Rho twice, form the Bond and return the first Resonance. Open a fresh branch from home with that Bond. Separate, return the reverse and collide the pair. |
| 6.05 | Lost signal | `A → B, (B ∧ ¬A) → C, (B ∧ ¬A) → ¬C ⊢ A ↔ B` | Open with Delta, then Rho-1. Form the Bond and annihilate the Sigma pair. Return Pion’s reverse by CD and complete the Twin. |
| 6.06 | Mutual exchange | `⊢ (A ∧ B) ↔ (B ∧ A)` | Extract Exchange twice with reversed slots, or use two CD returns. The solo reversal works inside either branch. Collide both results at home. Earn **Mutual exchange**. |
| 6.07 | The Kepler sample | `(((C ∧ A) ∧ B) ↔ (B ∧ (C ∧ A))) → D ⊢ D` | Use Mutual exchange with the entire Sigma–Rho Bond in one shape and Delta in the other. The interlock requires the Twin itself. Release Tau. |

*6.04.* Keep the first Resonance visible at home. Trigger the optional exchange before the player opens the second branch. Offer the Guide if they start inside the original branch.

[Dialogue · 6.04](dialogue-draft.md#604) · [Why both directions matter](dialogue-draft.md#why604) · [Guide · 6.04](dialogue-draft.md#guide604)

*6.07, after the interlock releases Tau.* Call back to the signed offer. Give Fuller the last line.

[Dialogue · 6.07](dialogue-draft.md#607)

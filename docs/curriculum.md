# Spacetime

## Chapter 0. The first experiments

Suppose that the only sample we have is Rho. Consider the following questions.

1. Can we obtain a Bond of Rho and Delta?
2. If we also had a sample of Delta, could we obtain a Bond of Rho and Delta?

To answer the first question we must make do with Rho alone. In answering the second we are entitled to suppose, for the sake of argument, that we have Delta. How much can we establish on the strength of such a supposition?

### Premises and conclusions

The sentences we are given at the outset of an argument are its **premises**. The sentence we wish to establish is its **conclusion**. In an experiment, the samples initially available to us represent the premises, and the target represents the conclusion.

We shall use the letters *A*, *B* and *C* for the sentences represented by Rho, Delta and Sigma, respectively. We write

> A, B ⊢ A ∧ B

to say that *A and B* can be proved from the premises *A* and *B*. The sign ∧ means ‘and’. The premises appear to the left of ⊢ and the conclusion to its right. In the collider, A ∧ B is a Bond of Rho and Delta.

An experiment may take several **runs**. After each run, the **Branching Outcome Observation Matrix (BOOM)** displays the possible results. We may inspect as many as we like, but we may extract only one. The samples we used remain available for subsequent runs.

| Contents of the chamber | Purpose of the run |
| --- | --- |
| One sample | Determine what follows from that sample alone. For example, we may separate a Bond into its parts. |
| Two samples | Determine what follows from the two samples taken together. For example, we may form their Bond. |
| No samples | Introduce a temporary assumption. Once we have proved a law, we may also use an empty run to obtain an instance of it. |

An empty chamber need not mean an empty collection. In Experiment 09 we shall run the collider empty while we have a sample of Rho at our disposal.

### 01. The Synth

Open the Synth. The drawer contains only Rho. Drag it onto the empty workbench to make a draft. We can change the draft without disturbing the sample in the lab. The lesson ends with Rho on the workbench. Select **Next** to begin First light.

### 02. First light

> A ⊢ A

Our first experiment is a calibration. We want to establish that we can send a sample through the accelerator and recover it unchanged.

Voss points out a live sample of Rho in the collection. Drag it onto the track and select **Run**. Inspect the results in BOOM. Find the Rho that has no shells around it and select **Extract**.

As a piece of reasoning, this may seem rather uninteresting. We were given *A* and have concluded *A*. Why bother to write it down a second time? Later we shall have occasion to use a sentence established at an earlier stage of a proof. The rule that permits us to repeat a sentence while it is still available is called **reiteration**. In the collider it is called **Recirculation**.

### 03. Making a Bond

> A, B ⊢ A ∧ B

Place Rho and Delta on the track together. When they collide, look for the two Bonds among the results. How do they differ?

In one, Rho occurs first. In the other, Delta occurs first. Either Bond tells us that we have both particles. The target, however, specifies a particular arrangement. Extract the Bond in which Rho occurs first.

The rule we have used is **conjunction introduction**. Given *A* and *B*, we may infer A ∧ B. We could just as well have inferred B ∧ A.

### 04. Separation

> A ∧ B ⊢ B

This time we are given a single sample, the Bond we made in Experiment 03. Run the Bond alone and extract Delta.

From a conjunction we may infer either of its two parts. This rule is called **conjunction elimination**. In the collider it is called **Separation**.

Examine the collection after extracting Delta. What would you do if you now wanted Rho as well?

### 05. Rearrangement

> A ∧ B ⊢ B ∧ A

Obtain the second Bond from the first. Try to do so before reading further.

The two conjunctions are **equivalent**, since each follows from the other. They are nevertheless different sentences. How can we pass from one to the other using just the two rules for conjunction?

```text
1   A ∧ B       Premise
2   B           Conjunction elimination, 1
3   A           Conjunction elimination, 1
4   B ∧ A       Conjunction introduction, 2, 3
```

Notice that lines 2 and 3 both cite line 1. In the collider this amounts to running the original Bond twice. A third run combines the two samples in the desired order.

### 06. Pion

Open the **Synth**. Start with Rho on the workbench and place Delta in orbit around it. Compare this arrangement with the Bond of Experiment 03.

A particle with a nucleus and a satellite is called a **Resonance**. The particular Resonance with Rho as its nucleus and Delta as its satellite is called Pion. We write it A → B and read it ‘if A, then B’. A sentence of this form is a **conditional**. The part before the arrow is its *antecedent* and the part after the arrow is its *consequent*.

What have we accomplished by drawing Pion? We have specified its structure. This is enough to complete a construction exercise in the Synth. To run Pion in the chamber we must also have a sample of it.

### 07. Resonant transfer

> A, A → B ⊢ B

We are now supplied with a sample of Pion and a sample of Rho. Observe that Rho matches the nucleus of Pion. Collide the two samples and extract Delta.

The inference from a conditional and its antecedent to its consequent is called **modus ponens**, or **conditional elimination**. The corresponding reaction is **Resonant transfer**.

Would a sample of Delta serve just as well if we wanted Rho? Consider the conditional ‘If a figure is a square, then it has four sides’. Suppose we are told that a particular figure has four sides. For all we know, it might be a rectangle with sides of unequal length. The inference from A → B and B to A is invalid.

### 08. Hidden nucleus

> A ∧ C, A → B ⊢ B

It is often useful to work backwards from the conclusion. We want Delta. Which of our samples has Delta as its satellite? What else would we need to release it?

Pion requires Rho. We can obtain Rho by separating the Bond of Rho and Sigma. We now have the two samples with which we began Experiment 07.

### 09. The empty chamber

Leave Rho in the collection and run the empty collider. Inspect the cloud in BOOM and click it again to open the Synth. Draft Delta, press **Synth** and select **Extract**. The new track represents an alternate universe where we also have Delta.

On EXP-002 we can use Rho and Delta. Click **EXP-001** on the left. Which of the two samples can we use here? Revisit **EXP-002**, then switch back to **EXP-001**. This completes the navigation lesson.

The extra sample represents an **assumption**. We can explore what would follow if we had Delta. Merely choosing to work on a different track establishes nothing about whether we have Delta on the original track.

### 10. The control experiment

> B → C, A ∧ B ⊢ C

Our target is Sigma on the original track. We have Photon and Zeinnium. Open an alternate track with a virtual Delta and collide it with Photon. This yields Sigma. Switch back to the original track. Why can we still use Photon but not that sample of Sigma?

The collision established C on the assumption B. We need C using only the original premises. Separate Zeinnium and recover Delta, then repeat the collision.

```text
1   B → C       Premise
2   A ∧ B       Premise
3   B           Conjunction elimination, 2
4   C           Conditional elimination, 1, 3
```

Compare the two samples of Sigma. They have the same structure. Only the first depends on the virtual Delta. The second proof works anywhere we have the original premises, even if we perform both steps on the alternate track. We could also have started with the separation and solved the experiment directly.

### 11. A message home

> A ⊢ B → (A ∧ B)

We return to the second question at the beginning of the chapter. We have Rho. We wish to show that *if* we also had Delta, we could form the Bond of Rho and Delta.

Suppose, for the moment, that we have Delta. Under that supposition we can repeat Experiment 03. This gives us the following proof.

```text
1   A                 Premise
2   │ B               Assumption
3   │ A ∧ B           Conjunction introduction, 1, 2
4   B → (A ∧ B)       Conditional introduction, 2–3
```

The vertical line marks a **subproof**. At line 2 we make an additional assumption. At line 3 we use both the premise and the assumption. At line 4 we draw a conclusion about the subproof as a whole. We have shown that *if B, then A ∧ B*.

We say that line 4 **discharges** the assumption made on line 2. Outside the subproof we may still use line 1, and we may now use line 4. We may no longer cite lines 2 or 3 individually. This way of establishing a conditional is called **conditional proof**.

In the collider, a subproof occupies a **virtual track**. Follow the proof above through three runs.

| Run | Track | Procedure |
| --- | --- | --- |
| 1 | Original | Leave the chamber empty. In BOOM, extract Delta from the branch marked **Resonance**. The new track has the original Rho and a temporary Delta. |
| 2 | Virtual | Collide Rho and Delta. Extract their Bond. |
| 3 | Virtual | Run the Bond alone. Click the wormhole in the center of BOOM or zoom in on it. Inspect the Resonance that appears. Its nucleus is Delta and its satellite is the entire Bond. Select **Extract ↑ EXP-001**. |

Why must we run the Bond alone, having just extracted it? In run 2 we obtained it on the assumption that we had Delta. In run 3 we select it as the satellite of a Resonance whose nucleus is Delta. The Resonance goes back to the original track. Delta and the Bond remain on the virtual track.

Which of our two opening questions have we answered? To obtain the Bond from the Resonance by modus ponens, we would still need a sample of Delta.

*Exercise.* Which premise would you need to obtain A → (A ∧ B) by the same method? Which sentence would you assume?

Adapted from [*forall x: Calgary*, §17.4](https://forallx.openlogicproject.org/html/Ch17.html#S4).

### 12. Special delivery

> B → (A ∧ B), B ⊢ A ∧ B

We now have the Resonance from Experiment 11 and a sample of Delta on the original track. Collide them to release Zeinnium. Compare the result with the Bond we previously obtained on the assumption that we had Delta. What allowed us to apply modus ponens this time?

### 13. The missing sample

> A → B, B → C ⊢ A → C

We have Pion and Photon. What could we produce if we had Rho? On a track with a virtual Rho, use Pion to obtain Delta and Photon to obtain Sigma. Both results depend on the assumption of Rho. The target throughout is the Resonance with Rho at the center and Sigma in orbit.

```text
1   A → B       Premise
2   B → C       Premise
3   │ A         Assumption
4   │ B         Conditional elimination, 1, 3
5   │ C         Conditional elimination, 2, 4
6   A → C       Conditional introduction, 3–5
```

Run Sigma alone, inspect the wormhole and select **Extract ↑ EXP-001**. Compare the result with Experiment 10. There the conclusion we needed was C. Here it is A → C.

### 14. Echo symmetry (T1)

> ⊢ A → A

There is nothing to the left of ⊢. How can we begin a proof if we have no premises?

Since the sentence we wish to prove is a conditional, we can begin by assuming its antecedent. In this case the antecedent and the consequent happen to be the same sentence.

```text
1   │ A           Assumption
2   │ A           Reiteration, 1
3   A → A         Conditional introduction, 1–2
```

Run the collider empty and extract Rho from the Resonance branch. On the virtual track, run Rho alone. Compare two of the results.

- **Rho · Recirculation** gives us Rho on the track on which we assumed it.
- Inspecting the central wormhole reveals **Gamma**. Rho occupies both positions in Gamma.

Select **Extract ↑ EXP-001** to obtain A → A on the original track. The collider supplies the reiteration at line 2 when it constructs the conditional. We therefore need only two runs.

Compare this proof with Experiment 11. There the conclusion still depended on the premise A. Here the only assumption has been discharged. A sentence for which there is a proof with no premises and no undischarged assumptions is called a **theorem**.

It is worth putting the results of Experiments 02 and 14 side by side.

| Experiment | Result | How to read it |
| --- | --- | --- |
| 02. Recirculation | A ⊢ A | Given A, we may infer A. |
| 14. Echo symmetry | ⊢ A → A | We can prove ‘if A, then A’ without any premises. |

The first illustrates a rule of inference. The second establishes a theorem. Neither gives us a proof of A from no premises.

See [*forall x*, Chapter 20, exercise A1](https://forallx.openlogicproject.org/html/Ch20.html#Sx1) and [*Logic 2010*, T1](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/Logic-Text-Sep10-Chapter-1.pdf#page=39).

### 15. Same shape

> ⊢ (A ∧ B) → (A ∧ B)

Did the proof of Echo symmetry depend on any special feature of Rho? Look back at its three lines. Replace each occurrence of A by (A ∧ B). Each line is still justified by the very same rule or assumption.

This is an example of **uniform substitution**. Each occurrence of the same letter must be replaced by the same sentence. Replacing only the first occurrence of A in A → A by B would give us B → A. Our proof gives us no reason to accept that conditional.

Run the collider empty and open the **Singularity**. Select Echo symmetry. The two clouds have the same shape. Select either one and construct the Bond of Rho and Delta in the Synth. Before returning to BOOM, predict what will occupy the other position. Inspect the completed Resonance and extract it.

An instance of a theorem needs no virtual sample. Even if we obtain it on an alternate track, it is available on the original track as well.

### 0.B. The missing nucleus

> (B → B) → C ⊢ C

Which instance of Echo symmetry supplies the missing antecedent? Try the experiment a second time, proving that antecedent on a virtual track.

## Chapter 1. The parts of a sentence

Consider the sentence (A ∧ B) ∧ C. There are two conjunction signs in it. Which one do we use if we wish to apply conjunction elimination?

The two parts of the outer conjunction are A ∧ B and C. We may infer either one in a single step. To obtain B, we must first obtain A ∧ B, and then apply conjunction elimination a second time.

> (A ∧ B) ∧ C ⊢ B

The same consideration applies to a conditional. Suppose we have A, B and (A ∧ B) → C. Neither A alone nor B alone is the antecedent of the conditional. We must first form their conjunction. Modus ponens then yields C.

### Exercises

1. A → B, A → C ⊢ A → (B ∧ C). How many times may you use the assumption A? [*forall x*, 18A1](https://forallx.openlogicproject.org/html/Ch18.html#Sx1)
2. **Theorem.** ⊢ (A ∧ B) → (B ∧ A). Use the proof in Experiment 05 as a subproof.
3. **Further exercise.** A → (B → C) ⊢ (A ∧ B) → C. Having assumed A ∧ B, determine which conditional you can obtain by one application of modus ponens. [*forall x*, 17C3](https://forallx.openlogicproject.org/html/Ch17.html#Sx1)

## Chapter 2. Subproofs within proofs

Suppose that A is a premise and that we wish to prove B → A. We begin by assuming B. What must we now establish? Just A, which we already have. We may reiterate the premise inside the subproof.

> A ⊢ B → A

In the collider, suppose that we have Rho. Open a virtual track with Delta and run Rho alone. The Resonance we can return has Delta as its nucleus and Rho as its satellite. There is no requirement that we use Delta to produce Rho.

Sometimes we must decide for ourselves which conditional would be useful. Consider the following argument.

> B, (A → B) → C ⊢ C

The second premise will give us C if we can obtain A → B. Run the chamber empty, inspect the branch with a cloud and use the Synth to specify A as the assumption. The first premise supplies B on the new track. Run B alone and return A → B. One collision now yields C.

### T2. Spectator effect

We can dispense with the premise in the first example by making it a temporary assumption as well.

```text
1   │ A                 Assumption
2   │ │ B               Assumption
3   │ │ A               Reiteration, 1
4   │ B → A             Conditional introduction, 2–3
5   A → (B → A)         Conditional introduction, 1–4
```

Line 4 still lies inside the first subproof. In the collider, returning B → A takes us back to the track on which we assumed A. We must run B → A alone on that track to obtain the theorem A → (B → A).

*Exercise.* Return to the argument with premises B and (A → B) → C. Which instance of T2 will allow you to obtain A → B without opening a virtual track?

### Exercises

1. A ⊢ (A → B) → B. Assume the entire conditional A → B. Which rule now gives you B?
2. **T3. Resonant capture.** Prove ⊢ A → ((A → B) → B) by adapting your solution to exercise 1.
3. **Further exercise.** (A ∧ B) → C ⊢ A → (B → C). At what point in the proof are both A and B available? Compare Chapter 1, exercise 3. [*forall x*, 18A2](https://forallx.openlogicproject.org/html/Ch18.html#Sx1)

## Chapter 3. Hypothetical syllogism

Given A, A → B and B → C, we can infer B by modus ponens and then infer C by the same rule. Let us see what happens as we remove the premises one at a time.

| Premises | Conclusion | How to begin |
| --- | --- | --- |
| A, A → B, B → C | C | Apply modus ponens twice. |
| A → B, B → C | A → C | Assume A and repeat the first argument. |
| A → B | (B → C) → (A → C) | Assume B → C and repeat the second argument. |
| None | (A → B) → ((B → C) → (A → C)) | Assume A → B and repeat the third argument. |

The second argument is an instance of **hypothetical syllogism**. Try this argument before proving the theorem in the last row. It occurs in [*Logic 2010*, exercise 1.002](https://www.youtube.com/watch?v=NO0E3AZRCYE).

The last row gives **T4, Cascade transfer**. Once we have proved T4, the collider can perform the inference in the second row in a single collision. To see why this is legitimate, take the whole theorem and apply modus ponens to it twice. Supplying A → B gives us (B → C) → (A → C). Supplying B → C then gives us A → C.

*Further exercise.* P → (Q → R), P → (R → S) ⊢ P → (Q → S). Assume P. Obtain two conditionals and apply hypothetical syllogism. Then find a proof without that shortcut. [*Logic 2010*, exercise 1.012](https://www.youtube.com/watch?v=o6C8uXkMGUI)

## Chapter 4. Negation

The **negation** of A, written ¬A, says that A is false. In the collider a shell represents negation. We call the operation of adding a shell **Inversion**.

Construct (¬A) ∧ B and ¬(A ∧ B) in the Synth. In the first construction, put a shell around Rho before forming the Bond. In the second, form the Bond first and put a shell around it.

The first sentence says that A is false and B is true. The second says that A and B are not both true. Could both A and B be false? The second sentence allows this possibility. The first excludes it.

### Double negation

To deny that A is false is to say that A is true. Under the rules of classical logic we may infer ¬¬A from A, and A from ¬¬A. In either direction the two shells must surround the same expression.

1. A ⊢ ¬¬A. Run Rho alone and extract Rho-2.
2. ¬¬(A → B), A ⊢ B. Remove both shells from the conditional before applying modus ponens. [*Logic 2010*, exercise 1.0002](https://www.youtube.com/watch?v=lwnRV7ajBRc)

### Modus tollens

Recall the example of the square. If a figure is a square, it has four sides. We learn that the figure has five sides. We may conclude that it is not a square.

> A → B, ¬B ⊢ ¬A

This rule is called **modus tollens**. In the collider, use **Backscatter** to carry out the inference. Compare [*Logic 2010*, exercise 1.0001](https://www.youtube.com/watch?v=zTQtVfR6u3M).

**Theorem.** Prove ⊢ (A → B) → (¬B → ¬A). Assume A → B and then ¬B. Apply modus tollens and discharge the two assumptions in reverse order. This theorem is called [transposition, T13](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/Logic-Text-Sep10-Chapter-1.pdf#page=40).

*Further exercise.* P, R → ¬Q, P → Q ⊢ ¬R. The consequent of the second premise is already a negation. To apply modus tollens we need its negation, ¬¬Q. How can we obtain it? [*Logic 2010*, exercise 1.0003](https://www.youtube.com/watch?v=Axacvlri2B4)

## Chapter 5. Disjunction

Suppose that everyone in a club plays chess or soccer. Some members play both. We learn that Maya belongs to the club. We cannot yet conclude that she plays chess. If we learn in addition that she does not play soccer, we can conclude that she plays chess.

A sentence of the form A ∨ B is a **disjunction**. It says that at least one of A and B is true and allows that both are true. A Superposition represents a disjunction.

Suppose we already know A. Whatever the truth of B, we have enough information to conclude A ∨ B. This is **disjunction introduction**.

> A ⊢ A ∨ B

Run Rho alone. Inspect the fork in BOOM and select the cloud on its unoccupied arm. Construct Delta in the Synth, return to BOOM and extract the Superposition. Why has no separate sample of Delta appeared in the collection?

Our example of the club illustrates another inference, **disjunctive syllogism**. In the game we call it **Resolution**.

> A ∨ B, ¬A ⊢ B

Compare this with Experiment 04. From a Bond we could obtain either part immediately. From a Superposition we need further information to tell us which alternative holds.

### Exercises

1. A ∨ B, B ∨ C, ¬B ⊢ A ∧ C. Use the third premise twice. [*forall x*, 19B1, with letters changed](https://forallx.openlogicproject.org/html/Ch19.html#Sx1)
2. **Theorem.** ⊢ (A ∨ B) → (¬A → B). Prove the conditional corresponding to the inference just described.
3. **Further exercise.** P ∨ Q, ¬P, T → P ⊢ Q ∧ ¬T. Use ¬P once in an application of disjunctive syllogism and once in an application of modus tollens. [*Logic 2010*, exercise 2.00b](https://www.youtube.com/watch?v=bgpdvXWiXL0)

## Chapter 6. Proving a negation

What follows if, on the assumption that A is true, we can prove both B and ¬B? The two sentences contradict one another. If we accept the premises, we must reject the assumption. We may therefore conclude ¬A. This rule is called **negation introduction**.

For a particularly short example, suppose our only premise is A → ¬A. We wish to prove ¬A. Suppose A. By modus ponens we obtain ¬A, which contradicts the very assumption we made. We can now discharge that assumption and conclude ¬A. See [*forall x*, 17C1](https://forallx.openlogicproject.org/html/Ch17.html#Sx1).

It may seem that we had already proved ¬A as soon as we applied modus ponens. But at that point we were still relying on A. The purpose of the last step is to establish ¬A independently of that assumption.

### Instability

> A → B, A → ¬B ⊢ ¬A

Here the contradiction concerns B, although the assumption we wish to discharge is A. We use the sign ⊥ to mark a contradiction.

```text
1   A → B           Premise
2   A → ¬B          Premise
3   │ A             Assumption
4   │ B             Modus ponens, 1, 3
5   │ ¬B            Modus ponens, 2, 3
6   │ ⊥             Contradiction, 4, 5
7   ¬A              Negation introduction, 3–6
```

On the virtual track, use Rho with each Resonance in turn. Collide Delta and its inversion. The **Annihilation** represents line 6. The particle we extract for the original track is Rho-1, representing the conclusion on line 7.

**Theorem.** Prove ⊢ ¬(A ∧ ¬A). What two sentences can you obtain by separating the assumed Bond? This is the [law of non-contradiction](https://forallx.openlogicproject.org/html/Ch20.html).

*Further exercise.* (P → Q) → R, ¬R ⊢ ¬Q. Assume Q. Within that subproof, show that P → Q by assuming P and reiterating Q. Now derive R. Which assumption can you discharge by using the contradiction between R and ¬R? Find a second proof using T2. [*Logic 2010*, exercise 1.021](https://www.youtube.com/watch?v=KOijHp5APt4)

## Chapter 7. Indirect proof

Consider a slight variation on the preceding experiment.

> ¬A → B, ¬A → ¬B ⊢ A

This time we want to prove A. Assume ¬A. As before, the two conditionals yield B and ¬B. We have ruled out the possibility that A is false. In classical logic we may therefore conclude A. This form of argument is called **indirect proof**.

Compare the two experiments. In each we open one virtual track and produce the same contradiction. Which sentence we may take back depends on which sentence we assumed.

| Conclusion sought | Temporary assumption | Result obtained on the virtual track | Rule |
| --- | --- | --- | --- |
| ¬A | A | B and ¬B | Negation introduction |
| A | ¬A | B and ¬B | Indirect proof |

### An example

> A ∨ B, A → C, B → C ⊢ C

There is an obvious reason to expect C. At least one of A and B holds, and each would suffice for C. Can we prove C without first deciding which of A and B is true?

Assume ¬C. From A → C and ¬C we can infer ¬A by modus tollens. From A ∨ B and ¬A we obtain B by disjunctive syllogism. Finally, B and B → C give us C. This contradicts our assumption ¬C, so we may conclude C by indirect proof.

### The law of excluded middle

> ⊢ A ∨ ¬A

Begin by assuming ¬(A ∨ ¬A). We should like to contradict this assumption by proving A ∨ ¬A. The difficulty is that we have neither A nor ¬A to start with.

Make a second assumption, A. We may now infer A ∨ ¬A, which contradicts our first assumption. Discharging the **second** assumption gives us ¬A. This supplies the other way of obtaining A ∨ ¬A. We have our contradiction again, this time without assuming A. We can discharge the first assumption and conclude A ∨ ¬A.

In the collider, use the editable cloud to introduce the second assumption. On which track do we obtain ¬A? On which do we finally obtain the theorem? Compare [*forall x*, §18.6](https://forallx.openlogicproject.org/html/Ch18.html#S6).

*Further exercise.* A → B ⊢ ¬A ∨ B. Assume the negation of the conclusion. In a second subproof assume ¬A. Show that this leads to a contradiction and use indirect proof to obtain A. The premise will now give you B. Complete the proof. [*forall x*, 18D3](https://forallx.openlogicproject.org/html/Ch18.html#Sx1)

## Chapter 8. Independent exercises

Find a proof of each of the following. Where two different proofs are possible, compare the assumptions each requires.

1. (P → ¬R) → Q, ¬R ⊢ Q. [*Logic 2010*, exercise 1.022](https://www.youtube.com/watch?v=EZr-2LZD-BQ)
2. A → B, B → (C → D), C → ¬D, (B ∧ ¬C) → E ⊢ A → E. *Chain Reaction*.
3. **Theorem.** ⊢ ((A → C) ∧ (B → C)) → ((A ∨ B) → C). [*forall x*, 18C3](https://forallx.openlogicproject.org/html/Ch18.html#Sx1)
4. **Further exercise. Peirce's law.** ⊢ ((A → B) → A) → A. [*forall x*, 18D7](https://forallx.openlogicproject.org/html/Ch18.html#Sx1)

### Hints

1. What would enable you to apply modus ponens to the first premise? One way to obtain P → ¬R is to assume P. Another is to use the instance ¬R → (P → ¬R) of T2.
2. Assume A. You can now obtain B and C → D. To apply the last premise you still need ¬C. What would follow if you assumed C?
3. Assume the conjunction and separate its parts. Now assume the disjunction. Compare the example in Chapter 7. Remember to discharge both assumptions.
4. Assume (A → B) → A. To prove A indirectly, assume ¬A. It would suffice to obtain A → B. In a third subproof assume A, infer A ∨ B and use ¬A to obtain B. Having established A → B, return to the first line of the proof.

---

## Notes on teaching the sequence

Chapter 0 is playable. Chapters 1–8 are proposals. The notation and written proofs are for the people designing the lessons. Students should be able to solve the experiments by inspecting the particles and operating the collider. The questions suggest points for discussion during playtesting. They need no separate quiz screen.

### The first session

Let the player fire the accelerator in the first minute. In Experiment 02 the target matches the sample already in the collection. Make the purpose of the calibration apparent by showing the return path before and after the run. If the player extracts Rho-2, the original Rho remains available for a second attempt.

Experiment 05 is the first problem to be attempted without directions. If a player stops after extracting one part, ask what remains in the collection. If necessary, draw attention to the two parts of the target. Keep the complete solution in optional help. Withdraw each hint as soon as the player carries out the relevant step.

In Experiment 08, try interchanging the nucleus and satellite and changing the available samples accordingly. Can the player still identify the required input? After Experiment 09, can the player switch tracks unaided? In Experiment 10, ask which Delta they used. Before the return in Experiment 11, ask which particle they expect to find on the original track.

A useful way to check understanding of conditional proof is to ask a question away from the collider. Suppose I calculate what my train ticket would cost if I qualified for a student discount. What have I learned about the fare? What have I learned about whether I qualify?

In Experiment 15, accept a fresh proof of the conditional as well as an application of Echo symmetry. In Chapter 3, offer a replay of the second argument with different particles after the player proves T4. This lets the player compare the longer proof with the newly available collision.

### References and scope

The presentation of natural deduction draws on [*forall x: Calgary*, Fall 2025](https://forallx.openlogicproject.org/html/), particularly [the basic rules](https://forallx.openlogicproject.org/html/Ch17.html) and [strategies for constructing proofs](https://forallx.openlogicproject.org/html/Ch18.html). The collider makes several [additional rules](https://forallx.openlogicproject.org/html/Ch19.html) available as single reactions. [Chapter 21](https://forallx.openlogicproject.org/html/Ch21.html) explains how to derive such rules. The numbering T1–T4 follows [UCLA's *An Exposition of Symbolic Logic*, Chapter 1, §11](https://logiclx.humnet.ucla.edu/Logic/Documents/CORE/Logic-Text-Sep10-Chapter-1.pdf#page=39). Links to numbered *Logic 2010* exercises lead to demonstrations of those exercises.

The course covers propositional deduction. Spin and truth tables are omitted. A later unit on counterexamples could introduce truth tables in connection with the distinction between [validity and proof](https://forallx.openlogicproject.org/html/Ch16.html).

Disjunctive syllogism and proof by cases are distinct rules. A direct proof by cases would require two independent subproofs, one for each alternative, with the same conclusion in both. The collider currently has no operation for combining those tracks. Chapter 7 gives an indirect proof using the existing reactions. The exercises also require no separate particle for ⊥, no biconditional and no quantifiers.

### Consequences for the game

- The [previous campaign](previous-campaign.md) began with eight construction lessons. [Chapter 0](../src/nucleus/chapter-0.txt) now starts with a draft in 0.01, introduces a live sample in 0.02 and asks the player to construct Pion in 0.06. The original double inversion problem from First light moves to Chapter 4.
- [Lesson prompts](tutorial.md) and [loading limits](../src/nucleus/study.ts) use assignment IDs and control identifiers. Titles can be translated freely. [The order of the levels](../src/nucleus/levels.ts) determines when operations become available. Experiment 09 introduces Delta through the cloud. Experiment 11 offers the same assumption directly from the shape of the target. The player can choose other assumptions from Experiment 10 onward.
- [Recirculation](../src/nucleus/boom.ts) appears in [Discoveries](../src/nucleus/discoveries.ts) after the player recovers a sample unchanged. Chapter 0 awards one star, Echo symmetry, for completing 0.14. The [proof engine](../src/logic/theorems.ts) also supports T2–T4. Each additional reusable law needs a verified pattern. A law must be unavailable in the experiment in which it is first proved.
- [Campaign progress](../src/nucleus/campaign.ts) is stored by assignment ID. The bonus opens after all fifteen main assignments. When adding Chapter 1, keep that requirement local to Chapter 0.

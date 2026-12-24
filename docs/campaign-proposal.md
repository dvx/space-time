# Spacetime · Campaign proposal

[The letter](#berkeley) · [The Synth](#001--the-synth) · [First light](#002--first-light) · [Unlocks](#unlocks) · [Design notes and proofs](#design-notes) · [Next steps](#next-steps)

The [opening](../src/nucleus/tutorial/en/intro.md) and all of [Chapter 0](../src/nucleus/chapter-0.txt) are playable. Edit the [live text](../src/nucleus/tutorial/en) and [Ink triggers](../src/nucleus/tutorial/triggers.ink) using the [tutorial guide](tutorial.md). Chapters 1–8 are proposals.

### Reading the script

The physicist narrates the introduction and stays silent after the flight to Kepler. Show a portrait and name for each scientist. **Dr. Magda Fuller** is a theoretical physicist. She checks the conditions for each experiment and can tell exactly what a result establishes. **Dr. Donovan Voss** is the player’s former doctoral advisor and an experimentalist. He’d like to try it and see what happens.

**Quest** stays with the target once it appears. The **Tutorial AI** gives one instruction at a time and waits for the visible result before advancing. **Hints** are available on request. Skipping the dialogue leaves the player with everything they need to play.

*Italics outside the letter and dialogue are directions for the team.* Discoveries are short entries the player can revisit. The completion panel shows **Lesson complete** for the first draft and **Experiment complete** for the first run. Both offer **Replay** and **Next**.

## Berkeley

*The offer from Gammatomics is open.*

> *We’re glad you’ve reconsidered our offer.*
>
> *If you join Gammatomics, you’ll have at your disposal the most powerful particle accelerator ever built, a laboratory of your own and, as you specifically requested, a full complement of lab assistants.*

**Narrator**

> I scrolled down to see who’d signed the letter.

> *Signed,*<br>
> *Dr. Donovan Voss*<br>
> *Dr. Magda Fuller*

**Narrator**

> Strange. Dr. Voss had been my doctoral advisor. I knew Dr. Magda Fuller only by reputation. Both of them were, indubitably, geniuses. Gammatomics owed virtually everything to those two.
>
> I did a quick holo-scan of the signatures. To my surprise, they both checked out.
>
> I could understand Voss taking an interest in what became of me. But Fuller?
>
> Berkeley paid me well and the particle accelerator I worked with on a daily basis was top of the line. At Gammatomics I’d make twice as much for half the work. Plus, I’d have actual lab assistants. I liked most of my undergraduates well enough, but the prospect of having somebody assist *me* for a change was immensely appealing.
>
> Still, Kepler-125b was an awfully long way to go for lab assistants. I’d never even been off-world.
>
> Then there was the accelerator itself, the Massive Energy Kepler Planetary Collider. I had a schematic of the thing open and was zooming out, trying to get a feel for the curvature of the beam line.
>
> I had to zoom out quite a bit.
>
> The damned thing circumscribed the *entire planet.*

*The first glimpse of Kepler-125b comes with the offer. Pull back along the curve of the collider until the whole planet is in view. The letter fades away. A ship passes the camera on its approach to Kepler-125b. Fade to black, then open at the controls.*

## Chapter 0. First experiments

### 0.01 · The Synth

*The chamber is still. Hide the sample, target, dotted track and Run control. The only lab action available is opening the Synth.*

**Fuller**

> This is Dr. Fuller. Go ahead and open the Synth at the bottom of your screen.

**Tutorial AI** · “Open the **Synth**.”

*The Synth opens with an empty workbench and only Rho in the drawer. Give each paragraph its own dialogue panel.*

**Fuller**

> I’m sure you had something similar at Berkeley. The Synth allows us to examine, dismantle and reassemble particles without disturbing a single sample in the lab.
>
> We can even study particles that no one’s ever managed to produce. In fact, some of the samples we have downstairs started out as drafts right here in the Synth.

*The workbench lights up and reads “Drag Rho here.”*

**Tutorial AI** · “Drag **Rho** from the drawer onto the **workbench**.”

**Fuller** · *Once Rho lands on the workbench.*

> Excellent, let’s move on.

*Rho stays on the workbench. The drawer gives way to **Lesson complete**, **Replay** and **Next**. Closing the Synth before placing Rho leaves the chamber locked.*

### 0.02 · First light

*Choose **Next** to start First light in the chamber. The collection and target each show Rho. Load the sample to enable Run.*

**Voss**

> Voss here. You didn’t come all the way to Kepler to sit in front of the Synth. Let’s blow something up.
>
> See that Rho on your left? That one’s a live sample.

**Quest** · Recover Rho unchanged.

**Voss** · *When Rho is on the track and Run lights up.*

> Synth this, Synth that. Magda’s already sent me her calculations for this experiment.
>
> We could spend the afternoon going through them…
>
> Or we could just blow something up and see if she’s right.
>
> Go on. Hit that big shiny yellow dangerous-looking button.

**Voss** · *After the first explosion, when the beams are visible.*

> WHOA! Did you feel that? The whole planet shook!
>
> Never gets old.
>
> Let’s have a dig through the debris. It’s a bit like panning for gold, really.
>
> See those little red specks at the ends of the beams?

**Fuller**

> Each of those represents a possible outcome of the experiment. You can examine as many as you like, but you can only extract one.

**Voss**

> So choose wisely!

| When | Tutorial AI |
| --- | --- |
| Back in the chamber | Drag **Rho** onto the dotted track. |
| After Voss points out the button | Press **Run**. |
| After Voss and Fuller finish speaking | The **Branching Outcome Observation Matrix (BOOM)** shows what came out of the accelerator.<br>Rotate the detector and find **Rho**. |
| Rho selected | Select **Extract** to recover Rho. |
| Rho-2 selected | Two shells. Click outside the particle and look for Rho without shells. |

**Fuller** · *On inspecting Rho-2.*

> Look closely. There are two shells around that Rho, one inside the other.

**Voss**

> Rho-2. Now where do you suppose Rho-1 got to?

*Leave that question open. The proposed 4.01 lets the player put a single shell around Rho.*

**Discovery · Recirculation**

Run a sample alone and you can recover it unchanged. Look for the beam marked **Recirculation**.

### 0.03 · Making a Bond

*Begin with separate samples of Rho and Delta. Give the player a moment to notice the new blue particle in the collection.*

**Fuller**

> On your left is the Rho you just recovered. The blue particle beside it is Delta.

> Now look at our target on the right. See how you can still make out the red and blue particles inside it?

> That’s a Bond. Rho and Delta are bound together in a single particle called Zeinnium.

**Voss**

> Let’s give Rho something to hit.

**Tutorial AI**

> Drag either sample onto the dotted track.

**Quest** · Extract the Bond with Rho first and Delta second.

**Tutorial AI** · *After either sample is loaded.*

> Drag the other sample onto the same track.

**Voss** · *Once both paths light up.*

> See that little white spark where the two paths meet? We’re going to smash them together right there.

**Tutorial AI**

> Press **Run**.

**Voss** · *As the two Bonds appear in BOOM.*

> Ha! Look at that. Two Bonds! See where each white beam splits into red and blue?

**Fuller**

> Both contain Rho and Delta. The difference is the order. In Zeinnium, Rho comes first.

**Tutorial AI**

> Hover over each fork to find **Rho + Delta**.

**Tutorial AI** · *When the player hovers over Zeinnium.*

> Click **Zeinnium** to inspect it.

**Tutorial AI** · *When the player inspects Zeinnium.*

> Select **Extract** to recover Zeinnium.

**Tutorial AI** · *If the player inspects the other Bond.*

> That particle doesn’t seem right. Click outside the particle to go back.

*The hover label lists the parts in order. The view rotates, so avoid directions like “take the one on the left.”*

### 0.04 · Separation

*Start with just the Bond from 0.03. Both parts are visible inside it.*

**Fuller**

> There’s your first Bond. You can still see Delta in there, right beside Rho.

**Voss**

> Right. Let’s break it.

**Quest** · Recover Delta from the Bond.

**Tutorial AI**

> Run **Zeinnium** on its own.

**Tutorial AI** · *After the run.*

> Inspect the beam that ends in Delta.

> Select **Extract** to recover Delta.

**Discovery · Separation**

Run a Bond alone to separate its two parts. You can extract either one. The original Bond stays in your collection.

### 0.05 · Rearrangement

**Fuller**

> Can you make the other Bond using only the one you kept?

**Quest** · Reverse the order of the Bond. Put Delta first.

*Begin again with only the Rho–Delta Bond. Give no instructions on entry. This is the first independent experiment.*

**Hint** · *After one extraction.* “You still have the original Bond. Which part are you missing?”

*Run the Bond twice to recover both parts. Collide them and take the other arrangement. In 1.05 the player finds out when the order matters.*

### 0.06 · Pion

*Open the Synth with Rho on the bench. In the target, Delta is orbiting Rho.*

**Voss**

> What if we put Delta in orbit around Rho?

**Quest** · Draft Pion with Rho at the center and Delta in orbit.

**Tutorial AI** · “Drag Delta onto Rho. Choose **Resonance**.”

**Discovery · Resonance**

The particle at the center is the **nucleus**. The one in orbit is the **satellite**. In Pion the nucleus is Rho and the satellite is Delta.

*The draft completes this assignment. The next experiment supplies a sample of Pion.*

### 0.07 · Resonant transfer

**Fuller** · *Inspecting Pion.*

> Compare Pion with the Bond. Can you get Delta out the same way?

**Quest** · Release Delta from Pion.

*Supply Pion and Rho. Allow a solo run or a direct collision.*

**Tutorial AI** · *Only after a solo pass with Pion.* “No separate Delta. Which sample matches Pion’s nucleus?”

**Hint** · “Collide Pion with Rho.”

**Discovery · Resonant transfer**

Collide a Resonance with a sample matching its nucleus to release the satellite. With Pion, Rho goes in and Delta comes out.

### 0.08 · Hidden nucleus

**Quest** · Release Delta from Pion. This time Rho is bound to Sigma.

*Supply Pion and a Rho–Sigma Bond. Let the player combine the last two reactions without prompting.*

**Hint** · “You need a loose Rho. Which sample can give you one?”

### 0.09 · The empty chamber

*Start with Rho alone. This is a navigation lesson. The right panel lists the tracks to visit.*

In [the opening exchange](../src/nucleus/tutorial/en/0.09.md), Voss recalls finding a Delta in the empty chamber. After the first empty run, Fuller explains how the detector picked up an experiment in an alternate universe.

1. Inspect the cloud in BOOM, then click it again to open the Synth.
2. Draft Delta, press **Synth** and choose **Extract**. The new track, **EXP-002**, contains Rho and a virtual Delta.
3. Select **EXP-001** on the left. Rho is available on the original track. Delta stays on the alternate track.
4. Revisit **EXP-002** and switch back to **EXP-001** to complete the lesson.

**Discovery · Alternate universes**

The track numbers let the player revisit an experiment. Switching alone carries no samples between tracks.

### 0.10 · The control experiment

**Quest** · Release Sigma on the original track.

*Supply Photon and Zeinnium. Keep Sigma visible as the final target on both tracks.*

| Track | Procedure |
| --- | --- |
| Original | Repeat the empty run and use the cloud to introduce a virtual Delta. |
| Alternate | Collide the virtual Delta with Photon. Extract Sigma and switch to EXP-001. |
| Original | Run Zeinnium alone to recover Delta. Collide that Delta with Photon and extract Sigma. |

The first Sigma depends on the virtual Delta. The second depends only on the supplied samples. A player who spots the direct solution can use it immediately. The [control experiment dialogue](../src/nucleus/tutorial/en/0.10.md) follows the events the player actually sees.

### 0.11 · A message home

**Quest** · Make a Resonance with Delta at the center and Zeinnium in orbit.

Start with Rho. Run empty and inspect **Delta · Resonance**. Select **Extract** to open a track with a virtual Delta. Collide Rho and Delta and extract Zeinnium.

Run Zeinnium alone. Voss directs attention to the small wormhole in the center of BOOM. Clicking it or zooming in reveals the Resonance. Fuller identifies its nucleus and satellite. Select **Extract ↑ EXP-001**. The wormhole draws in BOOM and the Resonance moves into the original collection on the left. The [lesson prompts](../src/nucleus/tutorial/en/0.11.md) distinguish the return from a beam that keeps the Bond on its own track.

**Discovery · Returning a Resonance**

The wormhole transmits information. The Resonance records what the player can produce given a particular sample. Its nucleus is the virtual particle and its satellite is the sample the player ran.

### 0.12 · Special delivery

**Quest** · Release Zeinnium from the Resonance.

Supply the Resonance from 0.11 and an actual Delta. Let the player reproduce the prediction by colliding the two samples. Voss reacts when Zeinnium is recovered.

### 0.13 · The missing sample

**Quest** · Make a Resonance with Rho at the center and Sigma in orbit.

Supply Pion and Photon. Leave the solution in the Guide. On a track with a virtual Rho, release Delta from Pion, then Sigma from Photon. Run Sigma alone and return the Resonance through the wormhole.

### 0.14 · Echo symmetry

*The collection is empty. Inspect Gamma. There’s a Rho at its center and another in orbit.*

**Quest** · Obtain Gamma without any starting samples.

**Hint** · “Run empty and open a track with Rho. You already have the satellite. Run Rho alone.”

*If the player inspects plain Rho, distinguish Recirculation from returning Gamma through the central wormhole.*

**Voss** · *After Gamma returns.*

> We started with an empty chamber and got a Gamma. A Rho in orbit around another Rho!

**Fuller**

> And to release a single Rho from it, you’d have to supply one.

**Discovery · Echo symmetry**

You can make a Resonance with the same particle at the center and in orbit. Look for **Echo symmetry** in the **Singularity** on your next empty run.

*Two runs suffice. The virtual Rho itself can serve as the satellite. No duplicate extraction is required.*

### 0.15 · Same shape

**Fuller**

> What part of that experiment depended on the particle being Rho?

**Quest** · Obtain a Resonance with the Rho–Delta Bond in both positions.

**Tutorial AI** · *Show one cue at a time.*

1. “Run empty. Click the **Singularity**, the black sphere on the outer ring of BOOM.”
2. “Hover over the star. Select **Echo symmetry**.”
3. “Click either blue cube to open the **Synth**.”
4. “Make a Bond of Rho and Delta. Press **Synth** to return.”
5. “Both positions now hold the Bond. **Extract** the Resonance.”

**Voss** · *The first time the player opens the tesseract, whichever experiment they’re in.*

> I’m… not sure that was a good idea.

*Repeating the virtual experiment also works. If the player takes that route, keep the star demonstration available for the next empty run.*

### 0.B · The missing nucleus

**Quest** · Release Sigma. The missing nucleus is a Resonance with Delta in both positions.

**Hint** · “Which star lets you fill both positions at once?”

## Chapter 1. Compound particles

*The first sample has a Bond of Rho and Delta bound to Sigma. Let the player inspect it.*

**Fuller**

> What do you expect to get when you take it apart?

*The first separation yields Sigma or the inner Bond. A second separation of the Bond yields Delta.*

| Experiment | Quest |
| --- | --- |
| 1.01 · Inside a Bond | Recover Delta from the inner Bond. |
| 1.02 · The missing Bond | Release Sigma from the Resonance. Its nucleus is a Bond. |
| 1.03 · A common nucleus | Make a Resonance with Rho at the center and a Bond of Delta and Sigma in orbit. |
| 1.04 · Exchange | Make a Resonance that takes a Rho–Delta Bond and releases a Delta–Rho Bond. |
| 1.05 · A close match | Release Tau. Compare your Bond with the nucleus you need. |
| 1.B · Two transfers | Make a Resonance that takes a Rho–Delta Bond and releases Sigma. |

**Hint** · *1.03, after one transfer.* “Both Resonances take Rho. You can use the same Rho again.”

**Voss** · *1.04, inspecting the target.*

> Remember how you reversed the order of the Bond? Do it again, this time on a virtual track.

*Open the track with the original Bond, reverse it as in 0.05 and run the reversed Bond alone to bring back the Resonance.*

**First use of Exchange** · *In 1.05 a Delta–Sigma Bond is available. The nucleus calls for Sigma first.*

> Choose **Exchange**. Put Delta in the first shape and Sigma in the second. Extract the Resonance and collide it with your Bond.

*The resulting Bond fits the nucleus. One more collision releases Tau. The star route takes three runs including the empty run. Separating the parts, recombining them and releasing Tau takes four.*

**Fuller** · *After 1.05.*

> Both arrangements separate into the same two particles. Only one matches the nucleus.

## Chapter 2. Virtual tracks

*In 0.11 we put an entire Bond in orbit around a virtual Delta. In 2.01 we only need Rho in orbit, and Rho is already available.*

| Experiment | Quest |
| --- | --- |
| 2.01 · Spectator | Make Omega with Delta at the center and Rho in orbit. |
| 2.02 · A missing Pion | Release Sigma from the Resonance with Pion at its center. |
| 2.03 · Spectator effect | Start empty. Make Theta with Rho at its center and Omega in orbit. |
| 2.04 · Second pass | Release Sigma again. See if you can stay on the original track. |
| 2.05 · Capture | Obtain Gluon. Its nucleus is a whole Pion and its satellite is Delta. |
| 2.06 · Resonant capture | Start empty. Make Boson with Rho at its center and Gluon in orbit. |
| 2.07 · A change of nucleus | Obtain the Resonance with Photon at its center and Sigma in orbit. |
| 2.B · One at a time | Make a Resonance with Rho at the center and Photon in orbit. |

**Voss** · *2.01, on the virtual track.*

> You’ve already got your satellite. Where’s Delta in Omega?

**Tutorial AI** · “Run Rho alone. Inspect the wormhole to find Omega.”

### Choosing a virtual particle

*In 2.02 the target is a bare Sigma. The clue is inside the supplied Resonance. To release Sigma we need a Pion, and to make a Pion we already have the satellite, Delta.*

| When | Tutorial AI |
| --- | --- |
| Inspecting the supplied Resonance | Its nucleus is Pion. What’s at the center of Pion? |
| Back in the chamber | Run empty. |
| In BOOM | Inspect the branch with the cloud. |
| Once the branch is selected | Click the cloud to open the **Synth**. |
| In the Synth | Place Rho in the cloud. Press **Synth** to return. |
| Back on that branch | Select **Extract** to open a track with a virtual Rho. |
| On the new track, if needed | Run Delta alone. Bring back Pion. |

**Voss** · *As Pion returns.*

> An Omega and a Pion, and you never had to collide Rho with Delta!

*Collide Pion with the original Resonance to release Sigma. Use the observation only if the player made both particles this way.*

### Coming back one track at a time

**Tutorial AI** · *2.03, when Omega returns from the inner track.* “You’re back on the track you opened with Rho. Run Omega alone here to bring Theta back to the original track.”

**First use of Spectator effect** · *2.04 repeats 2.02 with exactly the same starting samples.*

> Run empty and choose **Spectator effect**. Put Delta in the cube and Rho in the pyramid. Extract the Resonance. Collide it with Delta.

*The result is Pion. The last collision is the one the player made in 2.02.*

**First use of Resonant capture** · *2.07.*

> Choose **Resonant capture**. Put Delta in the cube and Sigma in the pyramid. Extract the Resonance and collide it with Delta.

*Extract the entire product. Photon is inside it. The player never needs a loose Photon.*

## Chapter 3. Cascade transfer

*In the first four experiments, remove one starting sample at a time. Each missing sample reappears inside the next target.*

| Experiment | Quest |
| --- | --- |
| 3.01 · Two collisions | Use Pion and Photon to get Sigma from Rho. |
| 3.02 · Relay | Make Beta with Rho at the center and Sigma in orbit. |
| 3.03 · One sample | Starting with Pion alone, make Psi. It takes Photon and releases Beta. |
| 3.04 · Cascade transfer | Obtain Orion. Put Pion at its center and Psi in orbit. |
| 3.05 · Bypass | Make Muon from Pion and Kaon. Try it in one collision. |
| 3.B · A longer cascade | Make a Resonance that takes Rho and releases a second Resonance. The second takes Delta and releases Tau. |

**Voss** · *After the second transfer in 3.01.*

> I’m taking Rho out. Have a look at the center of your next target.

**Voss** · *At the start of 3.03.*

> This time I’ve taken out Photon. What happens if you open a virtual track with it?

**Hint** · *3.04.* “Open a track with Pion. Which experiment does that give you?”

**First use of Cascade transfer** · *3.05.*

> Pion has Delta in orbit. Kaon has Delta at its center. Collide Pion and Kaon.

**Fuller** · *Inspecting Muon after that collision.*

> Delta was the link between Pion and Kaon. Muon takes you straight from Rho to Lambda.

*The shortcut works whenever the satellite of one Resonance matches the nucleus of the other. For the longer route, choose Cascade transfer in the Singularity. Fill the three shapes with Rho, Delta and Lambda. Extract the Resonance, collide it with Pion and use the result with Kaon.*

## Chapter 4. Inversion

**Voss** · *Bring up Rho and Rho-2 from First light.*

> There’s the Rho with two shells. Shall we see if we can get one with a single shell?

**Fuller**

> First, pull up Rho in the Synth.

*Open the Synth with Rho on the bench. The player can draft Rho-1 here. The first experiment to recover a sample of it is 4.05.*

| Experiment | Quest |
| --- | --- |
| 4.01 · Inside the Bond | Put a shell around Rho. Join it to Delta. |
| 4.02 · Around the Bond | Enclose the whole Rho–Delta Bond in one shell. |
| 4.03 · Double inversion | Repeat the first run. Extract Rho-2. |
| 4.04 · Double reversal | Recover Delta. Both shells enclose the entire Pion. |
| 4.05 · Backscatter | Obtain Rho-1 from Pion and Delta-1. |
| 4.06 · Reverse transfer | Make a Resonance with Pion at the center and Kappa in orbit. |
| 4.07 · Return path | Obtain Kappa from Pion alone. |
| 4.B · Countercharge | Obtain Lambda-1. Inspect the satellite of the Resonance that takes Lambda. |

**Tutorial AI** · *4.01.* “Drag the gold ring onto Rho. Join Rho-1 to Delta.” In 4.02, “Make the Bond first. Drop the ring on its outer edge.”

**Fuller** · *On finishing the second draft.*

> You could’ve pulled Delta out of the first one. Where’s Delta in relation to the shell now?

*In 4.01 the shell surrounds Rho alone. A sample of the Bond would separate into Rho-1 and Delta. In 4.02 a single shell encloses the whole Bond. A solo run cannot separate the two particles inside it.*

**Discovery · Double inversion**

Run a particle alone to add two shells. If it already has two outer shells, look for a branch where both have come off.

**Discovery · Backscatter**

Pion normally takes Rho and releases Delta. Try hitting it with Delta-1. Out comes Rho-1.

**Voss** · *After 4.05.*

> There’s our Rho-1. And all we fired at Pion was a Delta-1!

**Hint** · *4.06.* “Kappa takes Delta-1 and releases Rho-1. Which two samples did you use in Backscatter?”

**First use of Reverse transfer** · *With the proposed shortcut, 4.07 takes one run.*

> Run Pion alone. Look for Delta-1 at the center and Rho-1 in orbit.

*The star route gives the same result. Fill the two shapes with Rho and Delta. Extract the Resonance and collide it with Pion to get Kappa.*

**Hint** · *4.B.* “The satellite already has one shell. Try hitting the Resonance with Delta-2.”

## Chapter 5. Superposition

*In 5.01 the player has Rho, just as in First light. This time the solo run offers two editable forks. Wait for the player to inspect the one with Rho first.*

**Fuller**

> Put a draft of Delta on the other arm.

| Experiment | Quest |
| --- | --- |
| 5.01 · The open fork | Make a Superposition of Rho and Delta starting with Rho alone. |
| 5.02 · Resolution | Recover a separate Delta from the Superposition. |
| 5.03 · Overlap | Obtain a Bond of Rho and Sigma. |
| 5.04 · Selective release | Make the target Resonance. Its nucleus is the Rho–Delta Superposition. Its satellite takes Rho-1 and releases Delta. |
| 5.05 · A missing Resonance | Release Sigma. The missing nucleus takes Rho-1 and releases Delta. |
| 5.B · Two inversions | Make a Bond of Delta and Sigma-1. |

**Tutorial AI** · *5.01.* “Run Rho alone. Inspect the fork with Rho first and a cloud second.” Once selected, “Click the cloud to open the **Synth**.” On the bench, “Place Delta in the cloud. Press **Synth** to return.” In BOOM, “Extract the Superposition.”

**Fuller** · *On inspecting the Superposition in 5.02.*

> You used a draft of Delta. Can you recover a sample of it the way you would from a Bond?

*Let the player try a solo run. There’s no beam with a loose Delta at the end of it. If they go straight to the collision, skip the solo hint.*

**Hint** · “A Bond separates on its own. A Superposition needs a collision. Try Rho-1.”

**Discovery · Resolution**

Collide a Superposition with an inverted copy of one of its parts to release the other. Rho-1 releases Delta from the Rho–Delta Superposition.

**Hint** · *5.03.* “Both Superpositions contain Delta. Use Delta-1 on each of them.”

**First use of Selective release** · *5.05.*

> Fill the shapes with Rho and Delta. Extract the Resonance and collide it with the Superposition.

*The result takes Rho-1 and releases Delta. Use that whole Resonance to release Sigma. No loose Rho-1 is needed.*

## Chapter 6. Annihilation

*Let the player inspect the only sample in 6.01. It has Rho at the center and Rho-1 in orbit.*

**Voss**

> Let’s hit it with Rho. Where could we get one?

| Experiment | Quest |
| --- | --- |
| 6.01 · Annihilation | Bring Rho-1 back to the original track. |
| 6.02 · Instability | Obtain Rho-1. Both Resonances have Rho at the center. |
| 6.03 · Inverted Bond | Obtain the inversion of the Bond of Rho and Rho-1. |
| 6.04 · A compound pair | Repeat the experiment with a Rho–Delta Bond in place of Rho. |
| 6.B · An absent nucleus | Obtain Delta-1. The supplied Resonance has Pion at its center. |

### Two appearances of Rho-1

| When | Tutorial AI |
| --- | --- |
| In the chamber | Run empty. |
| In BOOM | Inspect **Rho · Annihilation**. Select **Extract** to open a track with Rho. |
| Virtual track | Collide Rho with the Resonance. Extract Rho-1. |
| Rho-1 on the virtual track | Collide Rho-1 with the virtual Rho. |
| After the flash | Inspect the wormhole in the center of BOOM. Select **Extract ↑ EXP-001**. |

**Fuller** · *As the player inspects the wormhole.*

> There’s Rho-1 again. This time we can bring it back.

**Hint** · *6.02.* “Use Rho with each Resonance. Which two products can you annihilate?”

**Fuller** · *After 6.02, if the player used the two satellites.*

> You annihilated Delta and Delta-1, yet Rho-1 came back. Which particle did you use to open both tracks?

**Discovery · Annihilation**

On a virtual track, collide a particle with its inversion. The particle that opened the track comes back inverted. Start with Rho and you get Rho-1 back.

**First use of Inverted Bond** · *6.04.*

> Put the Rho–Delta Bond in either copy of the shape. The two shells are already in place. Extract the entire particle.

## Chapter 7. Inverted nuclei

*In 6.02 both Resonances had Rho at the center. In 7.01 both have Rho-1 there. The satellites are still Delta and Delta-1.*

**Voss**

> Annihilate the same two particles again. What do you expect back this time?

| Experiment | Quest |
| --- | --- |
| 7.01 · Inverted nuclei | Recover Rho on the original track. |
| 7.02 · A common satellite | Obtain Sigma from the two Resonances and the Superposition. |
| 7.03 · Opposite arms | Obtain a Superposition of Rho and Rho-1 with no starting samples. |
| 7.04 · A complete pair | Release Sigma using a Superposition of Delta and Delta-1. |
| 7.B · Another form of Pion | Starting with Pion, obtain a Superposition of Rho-1 and Delta. |

**Hint** · *7.01.* “Open a track with Rho-1. Use it to release both satellites.” After Annihilation, “You started this track with Rho-1. Return Rho.”

### A common satellite

**Fuller** · *Inspecting the samples in 7.02.*

> To release Sigma, you need Rho for Beta or Delta for Photon. Which particle could you use on either Resonance to get the inversion you need?

**Hint** · “Run empty. Open a track with Sigma-1. Try it on Beta.”

*Backscatter yields Rho-1. Use it on the Superposition to release Delta. Hit Photon with Delta, then annihilate the resulting Sigma with the virtual Sigma-1. The return is Sigma. Starting with Photon works just as well.*

### Two Annihilations

*In 7.03 offer one hint at a time.*

1. “Run empty. On the Annihilation branch, look for a shell around the entire target. Extract that particle.”
2. “Run empty on the new track. Inspect the cloud branch. Click the cloud, draft Rho and press **Synth**. Select **Extract** to open another track.”
3. “Run Rho. Pick the fork with Rho first. Draft Rho-1 on the other arm and extract the Superposition.”
4. “Collide the Superposition with its inversion. Inspect the wormhole and return Rho-1 to the middle track.”
5. “Run Rho-1. Pick the fork with Rho-1 second. Fill the first arm with Rho and extract the Superposition.”
6. “Annihilate the pair again. Return the Superposition to the original track.”

*The two forks have to produce exactly the same arrangement. After the first return the player has Rho-1 on the middle track. After the second they have the Superposition on the original track.*

**First use of Opposite arms** · *7.04.*

> Put Delta in either copy of the shape. Extract the Superposition and collide it with the Resonance.

## Chapter 8. Independent experiments

*Keep the console quiet for the first three assignments. Hints are available on request. The last two return to the problem of releasing Sigma in 7.02.*

| Experiment | Quest |
| --- | --- |
| 8.01 · Cold injection | Release Delta from Helix. Inspect its nucleus. |
| 8.02 · Chain Reaction | Obtain Muon, with Rho at the center and Lambda in orbit. |
| 8.03 · Common return | Start empty. Make a Resonance with a Bond of Beta and Photon at its center. Its satellite takes the Rho–Delta Superposition and releases Sigma. |
| 8.04 · One sample short | Starting with Beta and Photon, make the Resonance that takes the Rho–Delta Superposition and releases Sigma. |
| 8.B · Triple resonance | Recover the target from an empty collection. The outermost satellite is Rho. |

**Hints**

- *8.01.* “To release Delta you need Higgs. You already have its satellite, Lambda-1. Which particle goes at the center?”
- *8.02.* “Open a track with Rho. Once you have Delta, look for a way to get Sigma-1.”
- *8.03.* “Open a track with the Bond. Separate Beta and Photon. What could you get if you had the Superposition as well?”

**Fuller** · *8.04, with both Resonances visible.*

> Start with Beta and Photon alone. This time I’ll keep the Superposition in reserve.

**First use of Common return**

> Put Rho and Delta in the two nuclei. Put Sigma in any one of the three matching satellite positions. Extract the Resonance.

*Bond Beta to Photon in that order. Collide the Bond with the extracted Resonance. Alternatively, open a virtual track with the Superposition, repeat 7.02 and return Sigma as the satellite.*

### One more collision

*Hold on the result of 8.04. The Superposition sits at its center, with Sigma in orbit.*

*For the optional final collision, supply the Resonance from 8.04 and the Superposition Fuller held in reserve. Let the player collide them and extract Sigma. It’s the same transfer they first performed with Pion and Rho in 0.07.*

**Optional first use of Triple resonance** · *After 8.B, supply the extra sample specified in the design notes.*

**Quest** · Release Tau using Triple resonance.

**Hint** · “Put Sigma in the cube and Delta in the pyramid. Extract the whole Resonance. It fits the nucleus.”

## Unlocks

### Chamber help

*Add each row when that kind of run becomes available.*

| Load | What to do |
| --- | --- |
| One sample | Run it alone. Inspect the ends of the beams to see what you can recover. On an alternate track, inspect the central wormhole and use **Extract** with the up arrow to send a Resonance back. |
| Two samples | Load both and press **Run** to collide them. Both originals remain in your collection. |
| Empty | Run the empty chamber to open a virtual track. Once you’ve discovered a law, you can also visit the Singularity here. |

### Singularity help

Run empty. In BOOM click the black sphere at the edge of the ring. Hover over a star to see its name. Click it to inspect the law.

Click a shape to fill it in the Synth. Press **Synth** to return. Every copy of that shape changes together. Once all the shapes are filled, select **Extract** to collect the whole particle.

### Teaching order

| Experiment | First use |
| --- | --- |
| 0.01 | Draft Rho in the Synth. |
| 0.02 | Run a sample of Rho, inspect a beam and extract Rho. |
| 0.03 | Load two samples. Choose between the two Bonds. |
| 0.06 | Construct a compound particle in the Synth. Run a supplied sample in 0.07. |
| 0.09 | Run empty. Use the cloud in BOOM to open a track with a virtual Delta. Switch between tracks. |
| 0.10 | Produce the same particle with a virtual sample and with an original sample. |
| 0.11 | Inspect the central wormhole, then select **Extract ↑ EXP-001** to bring back a Resonance. |
| 0.12 | Supply the nucleus to reproduce the predicted Bond. |
| 0.13 | Make a prediction using two successive collisions without step-by-step prompts. |
| 0.14 | Prove Echo symmetry and unlock the first star. |
| 0.15 | Visit the first star and put an entire Bond in a single shape. |
| 2.02 | Infer which virtual particle to draft from the nucleus inside the supplied Resonance. |
| 2.03 | Open a virtual track inside another one. Follow the destination on each return. |
| 4.01 | Use the inversion ring. Compare the two places a shell can go. |
| 5.01 | Fill the empty arm of a Superposition. |
| 6.01 | Trigger Annihilation. Find the return at the center of BOOM. |

*The navigation lesson in 0.09 limits the player to opening the track with Delta and visiting the two tracks. From 0.10 onward the player can choose other virtual particles and explore nested tracks. The later assignments teach their use.*

## Design notes

**For the team only.** The player is learning how to operate a collider. Keep the formal vocabulary, exercise numbers and proof notation here and in the [curriculum](curriculum.md). Dialogue, objectives, help and Discoveries should describe what a physicist can see, try or predict. When a result is surprising, let the player inspect it.

The fifteen numbered assignments in Chapter 0 unlock its bonus, **0.B · The missing nucleus**. Each proposed chapter also ends with a bonus. A new assignment supplies its own samples. A run is one use of the machine within the assignment. A player may find a different valid route to the target. Tie dialogue about a particular route to the events that actually occurred.

### Laws and rewards

| Earned | Name in the game | Formal reference | First use | Current support |
| --- | --- | --- | --- | --- |
| 0.14 | Echo symmetry | T1, identity | 0.15 | Star |
| 1.04 | Exchange | Commutativity of conjunction | 1.05 | Proposed star |
| 2.03 | Spectator effect | T2 | 2.04 | Star |
| 2.06 | Resonant capture | T3 | 2.07 | Star |
| 3.04 | Cascade transfer | T4, hypothetical syllogism in conditional form | 3.05 | Star and collision shortcut |
| 4.06 | Reverse transfer | T13, transposition | 4.07 | Proposed star and solo shortcut |
| 5.04 | Selective release | Disjunctive syllogism in conditional form | 5.05 | Proposed star |
| 6.03 | Inverted Bond | Non-contradiction | 6.04 | Proposed star |
| 7.03 | Opposite arms | Excluded middle | 7.04 | Proposed star |
| 8.03 | Common return | Proof by cases in conditional form | 8.04 | Proposed star |
| 8.B | Triple resonance | Peirce’s law | Optional example | Proposed star |

The T numbers follow *Logic 2010*. The [four existing laws](../src/logic/theorems.ts) and the [Cascade transfer shortcut](../src/game/reactions.ts) keep their current names. The seven additional stars and the second shortcut are proposals. A shortcut should work wherever the inputs fit. Withhold the law and its shortcut during the exercise that proves it, including on replay.

### Experiment specifications

A, B, C, D and E refer to Rho, Delta, Sigma, Tau and Lambda in the [particle catalogue](../src/game/particle-names.ts). The left side of ⊢ lists the premises. The right side is the conclusion. An empty left side marks a theorem. A draft completes a construction exercise in the Synth and never adds a chamber sample.

| ID | Starting samples ⊢ target, or construction |
| --- | --- |
| 0.01 | Draft A on the empty workbench |
| 0.02 | A ⊢ A |
| 0.03 | A, B ⊢ A ∧ B |
| 0.04 | A ∧ B ⊢ B |
| 0.05 | A ∧ B ⊢ B ∧ A |
| 0.06 | Draft A → B with A on the bench |
| 0.07 | A, A → B ⊢ B |
| 0.08 | A ∧ C, A → B ⊢ B |
| 0.09 | Start with A, open a track with B and visit both tracks. |
| 0.10 | B → C, A ∧ B ⊢ C |
| 0.11 | A ⊢ B → (A ∧ B) |
| 0.12 | B → (A ∧ B), B ⊢ A ∧ B |
| 0.13 | A → B, B → C ⊢ A → C |
| 0.14 | ⊢ A → A |
| 0.15 | ⊢ (A ∧ B) → (A ∧ B) |
| 0.B | (B → B) → C ⊢ C |
| 1.01 | (A ∧ B) ∧ C ⊢ B |
| 1.02 | A, B, (A ∧ B) → C ⊢ C |
| 1.03 | A → B, A → C ⊢ A → (B ∧ C) |
| 1.04 | ⊢ (A ∧ B) → (B ∧ A) |
| 1.05 | B ∧ C, (C ∧ B) → D ⊢ D |
| 1.B | A → (B → C) ⊢ (A ∧ B) → C |
| 2.01 | A ⊢ B → A |
| 2.02 | B, (A → B) → C ⊢ C |
| 2.03 | ⊢ A → (B → A) |
| 2.04 | B, (A → B) → C ⊢ C |
| 2.05 | A ⊢ (A → B) → B |
| 2.06 | ⊢ A → ((A → B) → B) |
| 2.07 | B ⊢ (B → C) → C |
| 2.B | (A ∧ B) → C ⊢ A → (B → C) |
| 3.01 | A, A → B, B → C ⊢ C |
| 3.02 | A → B, B → C ⊢ A → C |
| 3.03 | A → B ⊢ (B → C) → (A → C) |
| 3.04 | ⊢ (A → B) → ((B → C) → (A → C)) |
| 3.05 | A → B, B → E ⊢ A → E |
| 3.B | A → (B → C), A → (C → D) ⊢ A → (B → D) |
| 4.01 | Draft (¬A) ∧ B |
| 4.02 | Draft ¬(A ∧ B) |
| 4.03 | A ⊢ ¬¬A |
| 4.04 | ¬¬(A → B), A ⊢ B |
| 4.05 | A → B, ¬B ⊢ ¬A |
| 4.06 | ⊢ (A → B) → (¬B → ¬A) |
| 4.07 | A → B ⊢ ¬B → ¬A |
| 4.B | A, E → ¬B, A → B ⊢ ¬E |
| 5.01 | A ⊢ A ∨ B |
| 5.02 | A ∨ B, ¬A ⊢ B |
| 5.03 | A ∨ B, B ∨ C, ¬B ⊢ A ∧ C |
| 5.04 | ⊢ (A ∨ B) → (¬A → B) |
| 5.05 | A ∨ B, (¬A → B) → C ⊢ C |
| 5.B | A ∨ B, ¬A, C → A ⊢ B ∧ ¬C |
| 6.01 | A → ¬A ⊢ ¬A |
| 6.02 | A → B, A → ¬B ⊢ ¬A |
| 6.03 | ⊢ ¬(A ∧ ¬A) |
| 6.04 | ⊢ ¬((A ∧ B) ∧ ¬(A ∧ B)) |
| 6.B | (A → B) → E, ¬E ⊢ ¬B |
| 7.01 | ¬A → B, ¬A → ¬B ⊢ A |
| 7.02 | A ∨ B, A → C, B → C ⊢ C |
| 7.03 | ⊢ A ∨ ¬A |
| 7.04 | (B ∨ ¬B) → C ⊢ C |
| 7.B | A → B ⊢ ¬A ∨ B |
| 8.01 | (A → ¬E) → B, ¬E ⊢ B |
| 8.02 | A → B, B → (C → D), C → ¬D, (B ∧ ¬C) → E ⊢ A → E |
| 8.03 | ⊢ ((A → C) ∧ (B → C)) → ((A ∨ B) → C) |
| 8.04 | A → C, B → C ⊢ (A ∨ B) → C |
| 8.B | ⊢ ((A → B) → A) → A |
| After 8.04 | (A ∨ B) → C, A ∨ B ⊢ C |
| After 8.B | (((C → B) → C) → C) → D ⊢ D |

### Points to preserve in the proofs

- In 0.02 the given sample already matches the target. Extraction still matters. Recirculation uses a premise. Echo symmetry, in 0.14, discharges an assumption. Only Echo symmetry earns a star.
- In 0.10 two samples of Sigma can have different dependencies. A product is available from the deepest track it depends on down through its descendants. Products made solely from original samples and instances of theorems are available on EXP-001 even when obtained elsewhere.
- In 0.11, 0.13 and the proposed 2.03, returning takes the player and a conditional exactly one track up. The conditional may still depend on an outer assumption.
- In 4.01 the negation applies to one conjunct. In 4.02 it applies to the entire conjunction. The two drafts are distinguishable by asking whether Delta follows.
- In 5.01 the second arm is supplied by disjunction introduction. The new disjunction gives no independent proof of Delta. In 5.02 disjunctive syllogism supplies one.
- In 6.01 the first Rho-1 depends on the assumption of Rho. Annihilation discharges that assumption. Keep the desired particle visible as the target throughout. In 6.02 and 7.01 the same collision of Delta and Delta-1 discharges opposite assumptions.
- In 7.02 the player can establish Sigma by indirect proof. [Chapter 7 of the curriculum](curriculum.md#chapter-7-indirect-proof) works through the argument. No mechanism for joining sibling tracks is needed.
- In 8.03 the two Resonances are supplied as a single temporary Bond. In 8.04 they are separate premises. Only the closing scene adds the Superposition as a sample.
- No Spin exercise or truth table is required. The [curriculum references](curriculum.md#references-and-scope) cover the source exercises and terminology.

## Next steps

1. Read the letter and play 0.01 through 0.05 in sequence. Try the same assignments with all dialogue skipped. Can the player recover Delta, then reverse the Bond without a prompt?
2. In 0.10, ask which Delta produced each Sigma. Before the last run in 0.11, ask what the player expects to bring home. After 0.14, ask what it would take to release a Rho from Gamma.
3. Compare 2.02 with 2.04 and 3.02 with 3.05. Ask what the new law saved. Decide whether Reverse transfer merits another endpoint.
4. Before the closing collision, let the player predict the result by inspecting the nucleus.

### Implementation notes

- Keep portraits, objectives and [instrument prompts](tutorial.md) separately editable. Keep the physical names in player-facing menus and the proof references in authoring data.
- [Progress](../src/nucleus/campaign.ts) uses the IDs in [Chapter 0](../src/nucleus/chapter-0.txt). The Synth and First light have separate completion and replay states.
- In [The Synth](../src/nucleus/tutorial/en/0.01.md) keep the finished draft visible until the player selects **Next**. Keep that progress when resuming. The Guide offers **Read letter** in both opening lessons.
- In later construction exercises leave the completed answer out of the parts drawer.
- In BOOM, inspect a branch before clicking its cloud. Pressing **Synth** returns to the same branch. Keep the [original particle target](../src/nucleus/controls.ts) visible across tracks, including during Annihilation. A suggested satellite is a secondary cue. Put the receiving track number after the up arrow on **Extract**.
- Use [Discoveries](../src/nucleus/discoveries.ts) for reference and the [Singularity](../src/nucleus/tesseract.ts) to apply laws. Each additional star needs a position, a pattern and a proof the existing verifier can check.

# Spacetime · Campaign proposal

[The letter](#berkeley) · [First light](#001--first-light) · [Unlocks](#unlocks) · [Design notes and proofs](#design-notes) · [Next steps](#next-steps)

The opening adapts the original letter. For this draft, Fuller and Vosburg join the physicist at the controls. Why they both signed the letter is still open.

### Reading the script

**Physicist** and **Narrator** are the same person. Use a small portrait and a name for spoken dialogue. Let the physicist’s private observations run in first person, without a talking head.

**Quest** stays with the target. **Tutorial** appears beside the relevant control and clears as soon as the player acts. **Hints** are available on request. Skipping the dialogue leaves the player with everything they need to play.

*Italics outside the letter and dialogue are directions for the team.* Discoveries are short entries the player can revisit. Keep the completion panel to **Experiment complete**, **Replay** and **Next**.

## Berkeley

*The letter is open. We’re about halfway through it.*

> *…and as much as we look forward to working with you, we feel obliged to concede – in the spirit of transparency – that you weren’t our first choice. Unfortunately, Dr. Freeman is tied up with the Mesa experiments. We are confident that your above-average…*

**Narrator**

> *Freeman.*
>
> I went back and read the paragraph again. I was a little put off by the *unfortunately*. As far as I was concerned, they’d done considerably better for themselves the second time around.
>
> I skipped the rest of the flattery and scrolled down to see who’d written the letter.

> *Signed,*<br>
> *Dr. Vosburg*<br>
> *Dr. Magda Fuller*

**Narrator**

> Strange. Vosburg – Donovan Vosburg, I presumed – had been my doctoral advisor, and a particularly cantankerous one at that. I knew Fuller only by reputation. Both of them were, indubitably, geniuses. The Gammatomics Corporation owed virtually everything to those two. Why on earth would they personally sign a routine recruitment letter?
>
> I did a quick holo-scan of the signatures. To my surprise, they both checked out.
>
> Maybe it wasn’t routine.
>
> Berkeley paid me well and the particle accelerator I worked with on a daily basis was top of the line. At GammaCorp I’d make twice as much for half the work. Plus, I’d have actual lab assistants. I liked most of my undergraduates well enough, but the prospect of having somebody assist *me* for a change was immensely appealing.
>
> Still, Kepler-125b was an awfully long way to go for lab assistants. I’d never even been off-world.
>
> Then there was the accelerator itself, christened the Massive Energy Kepler Planetary Collider. I had a schematic of the thing open and was zooming out, trying to get a feel for the curvature of the beam line.
>
> I had to zoom out quite a bit.
>
> The damned thing circumscribed the entire planet.

*The first glimpse of Kepler-125b comes with the offer. Pull back along the curve of the collider until the whole planet is in view. The letter fades away. A ship passes the camera on its approach to Kepler-125b. Fade to black, then open at the controls.*

## Chapter 0. First experiments

### 0.01 · First light

**Narrator**

> I’d had the entire trip to Kepler to figure out how to broach the subject of the letter with Dr. Fuller. As it turned out, the minute she sat me down in front of the accelerator I forgot all about it.

**Fuller**

> I thought we’d start with Rho and Delta. Shall I give you both?

**Physicist**

> Just Rho, if you don’t mind. I’d like to run it by itself before we start colliding things. Can I have a look at Delta, though?

**Fuller**

> Sure. Pull it up in Synth.

**Quest** · Draft Delta in Synth. Run Rho by itself and recover it unchanged.

*Rho is the only sample in the collection. Rho is also the target. Drafting Delta leaves the collection unchanged.*

| When | Tutorial |
| --- | --- |
| At the center of the footer | Open **Synth**. |
| Drawer open | Drag **Delta** onto the workbench. |
| Delta on the workbench | You’ve drafted Delta. Press **Synth** to return to the chamber. |
| Back in the chamber, after the exchange below | Drag **Rho** onto the dotted track. |
| Rho loaded | Press **Run**. |
| The beams appear in BOOM | Click a particle at the end of a beam to inspect it. |
| Rho selected | Select **Extract** to recover Rho. |
| Rho-2 selected | Two shells. Click outside the particle and look for Rho without shells. |

*The first time the player returns to the chamber after drafting Delta, Rho is still the only sample.*

**Physicist**

> Can I run the Delta?

**Fuller**

> You’d need an actual sample for that.

**Narrator** · *When the player first sees the label on Rho-2.*

> I’d sent one particle around the ring and had two red dots to show for it. At first glance they looked identical. On closer inspection, one of the two had a couple of very fine shells around it.
>
> *Rho-2*, it read. Fair enough. Where was Rho-1?

*Leave that question open. The player will put a single shell around Rho in 4.01. If they recover Rho first, remember the extraction and prompt them to open Synth. When they return with Delta drafted, skip the exchange about running it and complete the assignment.*

**Discovery · Recirculation**

Run a sample alone and you can recover it unchanged. Look for the beam marked **Recirculation**.

### 0.02 · Making a Bond

*Begin with separate samples of Rho and Delta. Give the player a moment to notice the new blue particle in the collection.*

**Fuller**

> How does the sample compare with the draft?

**Physicist**

> Looks exactly like it. Let’s see what happens when it hits Rho.

**Quest** · Extract the Bond with Rho first and Delta second.

**Tutorial** · After either sample is loaded, “Drag the other sample onto the same track.” When both are loaded, “Press **Run** to collide them.” In BOOM, “Hover over each Bond. Check the order of the names.”

**Physicist** · *If the player inspects both.*

> Rho and Delta. Delta and Rho. Does it make any difference which one I take?

**Fuller**

> Take the one with Rho first. We can find out.

*The hover label lists the parts in order. The view rotates, so avoid directions like “take the one on the left.”*

### 0.03 · Separation

*Start with just the Bond from 0.02. Both parts are visible inside it.*

**Quest** · Recover Delta from the Bond.

**Tutorial** · “Run the Bond alone.” After the run, “Inspect the beam that ends in Delta. Select **Extract**.”

**Discovery · Separation**

Run a Bond alone to separate its two parts. You can extract either one. The original Bond stays in your collection.

### 0.04 · Rearrangement

**Fuller**

> Remember the other Bond we got out of the collision? See if you can make it out of the one you kept.

**Quest** · Reverse the order of the Bond. Put Delta first.

*Begin again with only the Rho–Delta Bond. Give no instructions on entry. This is the first independent experiment.*

**Hint** · *After one extraction.* “You still have the original Bond. Which part are you missing?”

*Run the Bond twice to recover both parts. Collide them and take the other arrangement. In 1.05 the player finds out when the order matters.*

### 0.05 · Pion

*Open Synth with Rho on the bench. In the target, Delta is orbiting Rho.*

**Narrator**

> Take a Rho and a Delta and stick them together and you’ve got a Bond. What if, instead, you put the Delta in orbit around the Rho?

**Quest** · Draft Pion with Rho at the center and Delta in orbit.

**Tutorial** · “Drag Delta onto Rho. Choose **Resonance**.”

**Discovery · Resonance**

The particle at the center is the **nucleus**. The one in orbit is the **satellite**. In Pion the nucleus is Rho and the satellite is Delta.

*The draft completes this assignment. The next experiment supplies a sample of Pion.*

### 0.06 · Resonant transfer

**Physicist** · *Inspecting Pion.*

> Can I get Delta out of this the same way I got it out of the Bond?

**Quest** · Release Delta from Pion.

*Supply Pion and Rho. Allow a solo run or a direct collision.*

**Tutorial** · *Only after a solo pass with Pion.* “No separate Delta. Which sample matches Pion’s nucleus?”

**Hint** · “Collide Pion with Rho.”

**Discovery · Resonant transfer**

Collide a Resonance with a sample matching its nucleus to release the satellite. With Pion, Rho goes in and Delta comes out.

### 0.07 · Hidden nucleus

**Quest** · Release Delta from Pion. This time Rho is bound to Sigma.

*Supply Pion and a Rho–Sigma Bond. Let the player combine the last two reactions without prompting.*

**Hint** · “You need a loose Rho. Which sample can give you one?”

### 0.08 · Virtual Delta

*Start with Rho alone. The target has Delta at the center and the entire Rho–Delta Bond in orbit.*

**Vosburg**

> How would you make that satellite?

**Physicist**

> Give me a Delta and I’ll show you.

**Vosburg**

> I’ll give you a virtual one.

**Physicist**

> Can I actually collide it with my Rho?

**Vosburg**

> On the virtual track, sure. See what you can bring back.

**Quest** · Make the Resonance with Delta at its center and the Bond in orbit.

| Where | Tutorial |
| --- | --- |
| Original track | Leave the chamber empty. Press **Run**. |
| In BOOM | Inspect **Delta · Resonance**. Select **Extract** to open a virtual track. |
| New track | Rho came with you. Collide it with the virtual Delta and extract their Bond. |
| Bond extracted | Run the Bond alone to put it in orbit around Delta. |
| In BOOM | Extract the Resonance marked **↑**. The number beside the arrow is its destination. |

**Narrator** · *Back on the original track.*

> There was a rather interesting catch to all of this. I’d managed to get my hands on a perfectly good Bond of Rho and Delta, albeit in orbit around a Delta. And what did I need to knock it out of orbit?
>
> A Delta, of course.

**Discovery · Virtual tracks**

An empty run lets you open a track with a virtual particle. You can use all your original samples there. To bring a result back, run it alone and extract the Resonance marked **↑**. The virtual particle becomes the nucleus. The sample you ran becomes the satellite.

*Recirculating the Bond leaves it on the virtual track. If the player picks that beam, point out the destination on the return beam next time.*

### 0.09 · Echo symmetry

*The collection is empty. Inspect Gamma. There’s a Rho at its center and another in orbit.*

**Quest** · Obtain Gamma without any starting samples.

**Hint** · “Run empty and open a track with Rho. You already have the satellite. Run Rho alone.”

**Tutorial** · *If the player inspects plain Rho.* “Recirculation keeps Rho here. Look for **Gamma · ↑**.”

**Narrator** · *After Gamma returns.*

> Now, here’s the part I found particularly interesting. I could produce a Gamma (which consists, in its entirety, of two Rhos) starting with absolutely nothing. To get so much as a single Rho out of the damned thing, on the other hand, I’d have to put one in.

**Discovery · Echo symmetry**

You can make a Resonance with the same particle at the center and in orbit. Look for **Echo symmetry** in the **Singularity** on your next empty run.

*Two runs suffice. The virtual Rho itself can serve as the satellite. No duplicate extraction is required.*

### 0.10 · Same shape

**Fuller**

> What part of that experiment depended on the particle being Rho?

**Quest** · Obtain a Resonance with the Rho–Delta Bond in both positions.

**Tutorial** · *Show one cue at a time.*

1. “Run empty. Click the **Singularity**, the black sphere on the outer ring of BOOM.”
2. “Hover over the star. Select **Echo symmetry**.”
3. “Click either blue cube to open **Synth**.”
4. “Make a Bond of Rho and Delta. Press **Synth** to return.”
5. “Both positions now hold the Bond. **Extract** the Resonance.”

*Repeating the virtual experiment also works. If the player takes that route, keep the star demonstration available for the next empty run.*

### 0.B · The missing nucleus

**Quest** · Release Sigma. The missing nucleus is a Resonance with Delta in both positions.

**Hint** · “Which star lets you fill both positions at once?”

## Chapter 1. Compound particles

*The first sample has a Bond of Rho and Delta bound to Sigma. Let the player inspect it.*

**Fuller**

> What do you expect to get when you take it apart?

**Physicist**

> Sigma and the Bond. I’ll have to run the Bond by itself to get at Delta.

| Experiment | Quest |
| --- | --- |
| 1.01 · Inside a Bond | Recover Delta from the inner Bond. |
| 1.02 · The missing Bond | Release Sigma from the Resonance. Its nucleus is a Bond. |
| 1.03 · A common nucleus | Make a Resonance with Rho at the center and a Bond of Delta and Sigma in orbit. |
| 1.04 · Exchange | Make a Resonance that takes a Rho–Delta Bond and releases a Delta–Rho Bond. |
| 1.05 · A close match | Release Tau. Compare your Bond with the nucleus you need. |
| 1.B · Two transfers | Make a Resonance that takes a Rho–Delta Bond and releases Sigma. |

**Hint** · *1.03, after one transfer.* “Both Resonances take Rho. You can use the same Rho again.”

**Vosburg** · *1.04, inspecting the target.*

> Remember how you reversed the order of the Bond? Do it again, this time on a virtual track.

*Open the track with the original Bond, reverse it as in 0.04 and run the reversed Bond alone to bring back the Resonance.*

**First use of Exchange** · *In 1.05 a Delta–Sigma Bond is available. The nucleus calls for Sigma first.*

> Choose **Exchange**. Put Delta in the first shape and Sigma in the second. Extract the Resonance and collide it with your Bond.

*The resulting Bond fits the nucleus. One more collision releases Tau. The star route takes three runs including the empty run. Separating the parts, recombining them and releasing Tau takes four.*

**Physicist** · *After 1.05.*

> So it *does* make a difference. I could’ve taken either Bond apart and gotten the same two particles. Only one of them fit.

## Chapter 2. Virtual tracks

*In 0.08 we put an entire Bond in orbit around a virtual Delta. In 2.01 we only need Rho in orbit, and Rho is already available.*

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

**Physicist** · *2.01, on the virtual track.*

> Wait a second. I already have the satellite. What am I supposed to do with the Delta?

**Vosburg**

> Where’s the Delta in Omega?

**Physicist**

> At the center. Ah.

**Tutorial** · “Run Rho alone. Look for Omega with a return arrow.”

### Choosing a virtual particle

*In 2.02 the target is a bare Sigma. The clue is inside the supplied Resonance. To release Sigma we need a Pion, and to make a Pion we already have the satellite, Delta.*

| When | Tutorial |
| --- | --- |
| Inspecting the supplied Resonance | Its nucleus is Pion. What’s at the center of Pion? |
| Back in the chamber | Run empty. |
| In BOOM | Inspect the branch with the cloud. |
| Once the branch is selected | Click the cloud to open **Synth**. |
| In Synth | Place Rho in the cloud. Press **Synth** to return. |
| Back on that branch | Select **Extract** to open a track with a virtual Rho. |
| On the new track, if needed | Run Delta alone. Bring back Pion. |

**Narrator** · *As Pion returns.*

> Rho in orbit around Delta was an Omega. Delta in orbit around Rho was a Pion. I’d managed to make one of each without ever having to collide the two.

*Collide Pion with the original Resonance to release Sigma. Use the observation only if the player made both particles this way.*

### Coming back one track at a time

**Tutorial** · *2.03, when Omega returns from the inner track.* “You’re back on the track you opened with Rho. Run Omega alone here to bring Theta back to the original track.”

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

**Vosburg** · *After the second transfer in 3.01.*

> I’m taking Rho out. Have a look at the center of your next target.

**Narrator** · *At the start of 3.03.*

> I was beginning to catch on. First he’d taken away my Rho and now, I noticed, my Photon was missing. Well, what if I opened a virtual track with Photon? I’d be right back where I’d started the last experiment.
>
> I had a pretty good idea as to how many particles he was going to give me for the next one.

**Hint** · *3.04.* “Open a track with Pion. Which experiment does that give you?”

**First use of Cascade transfer** · *3.05.*

> Pion has Delta in orbit. Kaon has Delta at its center. Collide Pion and Kaon.

**Physicist** · *Inspecting Muon after that collision.*

> I’d been looking for Delta. We’ve gone straight from Rho to Lambda.

*The shortcut works whenever the satellite of one Resonance matches the nucleus of the other. For the longer route, choose Cascade transfer in the Singularity. Fill the three shapes with Rho, Delta and Lambda. Extract the Resonance, collide it with Pion and use the result with Kaon.*

## Chapter 4. Inversion

**Narrator** · *Bring up Rho and Rho-2 from First light.*

> I’d been meaning to ask Fuller about Rho-1 ever since that first run.

**Physicist**

> How is it that I can put two shells around a Rho just by sending it around the ring, but I can’t for the life of me get *one* on there?

**Fuller**

> I’ll show you how to get one in the chamber. First, pull up Rho in Synth.

*Open Synth with Rho on the bench. The player can draft Rho-1 here. The first experiment to recover a sample of it is 4.05.*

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

**Tutorial** · *4.01.* “Drag the gold ring onto Rho. Join Rho-1 to Delta.” In 4.02, “Make the Bond first. Drop the ring on its outer edge.”

**Fuller** · *On finishing the second draft.*

> You could’ve pulled Delta out of the first one. Where’s Delta in relation to the shell now?

*In 4.01 the shell surrounds Rho alone. A sample of the Bond would separate into Rho-1 and Delta. In 4.02 a single shell encloses the whole Bond. A solo run cannot separate the two particles inside it.*

**Discovery · Double inversion**

Run a particle alone to add two shells. If it already has two outer shells, look for a branch where both have come off.

**Discovery · Backscatter**

Pion normally takes Rho and releases Delta. Try hitting it with Delta-1. Out comes Rho-1.

**Narrator** · *After 4.05.*

> So there was my Rho-1. The funny thing was, I’d been trying to put a shell around a Rho. The particle I’d actually fired at Pion was a Delta-1.

**Hint** · *4.06.* “Kappa takes Delta-1 and releases Rho-1. Which two samples did you use in Backscatter?”

**First use of Reverse transfer** · *With the proposed shortcut, 4.07 takes one run.*

> Run Pion alone. Look for Delta-1 at the center and Rho-1 in orbit.

*The star route gives the same result. Fill the two shapes with Rho and Delta. Extract the Resonance and collide it with Pion to get Kappa.*

**Hint** · *4.B.* “The satellite already has one shell. Try hitting the Resonance with Delta-2.”

## Chapter 5. Superposition

*In 5.01 the player has Rho, just as in First light. This time the solo run offers two editable forks. Wait for the player to inspect the one with Rho first.*

**Fuller**

> Put Delta on the other arm.

**Physicist**

> I haven’t got a Delta.

**Fuller**

> A draft will do.

| Experiment | Quest |
| --- | --- |
| 5.01 · The open fork | Make a Superposition of Rho and Delta starting with Rho alone. |
| 5.02 · Resolution | Recover a separate Delta from the Superposition. |
| 5.03 · Overlap | Obtain a Bond of Rho and Sigma. |
| 5.04 · Selective release | Make the target Resonance. Its nucleus is the Rho–Delta Superposition. Its satellite takes Rho-1 and releases Delta. |
| 5.05 · A missing Resonance | Release Sigma. The missing nucleus takes Rho-1 and releases Delta. |
| 5.B · Two inversions | Make a Bond of Delta and Sigma-1. |

**Tutorial** · *5.01.* “Run Rho alone. Inspect the fork with Rho first and a cloud second.” Once selected, “Click the cloud to open **Synth**.” On the bench, “Place Delta in the cloud. Press **Synth** to return.” In BOOM, “Extract the Superposition.”

**Narrator** · *On inspecting the Superposition in 5.02.*

> I was particularly interested in getting that Delta out. If the Superposition came apart as easily as a Bond, I could get my hands on practically any particle I wanted by simply drawing it in Synth.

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

**Physicist**

> Well, this is easy enough. I just have to hit it with a Rho.

**Vosburg**

> By all means.

**Narrator**

> I should’ve looked at what he’d given me before opening my mouth.

| Experiment | Quest |
| --- | --- |
| 6.01 · Annihilation | Bring Rho-1 back to the original track. |
| 6.02 · Instability | Obtain Rho-1. Both Resonances have Rho at the center. |
| 6.03 · Inverted Bond | Obtain the inversion of the Bond of Rho and Rho-1. |
| 6.04 · A compound pair | Repeat the experiment with a Rho–Delta Bond in place of Rho. |
| 6.B · An absent nucleus | Obtain Delta-1. The supplied Resonance has Pion at its center. |

### Two appearances of Rho-1

| When | Tutorial |
| --- | --- |
| In the chamber | Run empty. |
| In BOOM | Inspect **Rho · Annihilation**. Select **Extract** to open a track with Rho. |
| Virtual track | Collide Rho with the Resonance. Extract Rho-1. |
| Rho-1 on the virtual track | Collide Rho-1 with the virtual Rho. |
| After the flash | Inspect the particle at the center of BOOM. Extract **Rho-1 · ↑**. |

**Physicist** · *As the return beam appears.*

> There’s Rho-1 again. This time it’s got a return arrow.

**Hint** · *6.02.* “Use Rho with each Resonance. Which two products can you annihilate?”

**Narrator** · *After 6.02, if the player used the two satellites.*

> After the first experiment I’d have been willing to bet that, of the two particles you annihilated, you got back the one with the shell. Well, I’d just annihilated a Delta and a Delta-1 and gotten back a Rho-1.
>
> What had I used to open both tracks? A virtual Rho.

**Discovery · Annihilation**

On a virtual track, collide a particle with its inversion. The particle that opened the track comes back inverted. Start with Rho and you get Rho-1 back.

**First use of Inverted Bond** · *6.04.*

> Put the Rho–Delta Bond in either copy of the shape. The two shells are already in place. Extract the entire particle.

## Chapter 7. Inverted nuclei

*In 6.02 both Resonances had Rho at the center. In 7.01 both have Rho-1 there. The satellites are still Delta and Delta-1.*

**Vosburg**

> Annihilate the same two particles again. What do you expect back this time?

| Experiment | Quest |
| --- | --- |
| 7.01 · Inverted nuclei | Recover Rho on the original track. |
| 7.02 · A common satellite | Obtain Sigma from the two Resonances and the Superposition. |
| 7.03 · Opposite arms | Obtain a Superposition of Rho and Rho-1 with no starting samples. |
| 7.04 · A complete pair | Release Sigma using a Superposition of Delta and Delta-1. |
| 7.B · Another form of Pion | Starting with Pion, obtain a Superposition of Rho-1 and Delta. |

**Hint** · *7.01.* “Open a track with Rho-1. Use it to release both satellites.” After Annihilation, “You started this track with Rho-1. Extract Rho.”

### A common satellite

**Narrator** · *Inspecting the samples in 7.02.*

> Here was a particularly annoying arrangement of particles. I could get Sigma out of Beta with a Rho, or out of Photon with a Delta. Fuller had been kind enough to supply me with a Superposition of the two.
>
> To get the Rho out I’d need a Delta-1. To get the Delta out I’d need a Rho-1. I had neither.
>
> Come to think of it, I could get *either* of those by Backscatter, provided I had a Sigma-1.

**Hint** · “Run empty. Open a track with Sigma-1. Try it on Beta.”

*Backscatter yields Rho-1. Use it on the Superposition to release Delta. Hit Photon with Delta, then annihilate the resulting Sigma with the virtual Sigma-1. The return is Sigma. Starting with Photon works just as well.*

### Two Annihilations

*In 7.03 offer one hint at a time.*

1. “Run empty. On the Annihilation branch, look for a shell around the entire target. Extract that particle.”
2. “Run empty on the new track. Inspect the cloud branch. Click the cloud, draft Rho and press **Synth**. Select **Extract** to open another track.”
3. “Run Rho. Pick the fork with Rho first. Draft Rho-1 on the other arm and extract the Superposition.”
4. “Collide the Superposition with its inversion. Extract Rho-1 with the return arrow.”
5. “Run Rho-1. Pick the fork with Rho-1 second. Fill the first arm with Rho and extract the Superposition.”
6. “Annihilate the pair again. Extract the Superposition for the original track.”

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

> I’ve given you Beta and Photon. Do you want the Superposition of Rho and Delta again?

**Physicist**

> Hang on to it for a second. I want to try something.

**First use of Common return**

> Put Rho and Delta in the two nuclei. Put Sigma in any one of the three matching satellite positions. Extract the Resonance.

*Bond Beta to Photon in that order. Collide the Bond with the extracted Resonance. Alternatively, open a virtual track with the Superposition, repeat 7.02 and return Sigma as the satellite.*

### One more collision

*Hold on the result of 8.04. The Superposition sits at its center, with Sigma in orbit.*

**Physicist**

> All right, Dr. Fuller. I’ll take that Superposition now.

**Fuller**

> Still after Sigma?

**Physicist**

> Yes, but I think I can do it in one shot.

*In a short optional scene, supply the Resonance from 8.04 and the Superposition Fuller just offered. Let the player collide them and extract Sigma. It’s the same transfer they first performed with Pion and Rho in 0.06.*

**Narrator**

> I was admiring my handiwork – a perfectly ordinary Sigma, mind you, but one that had taken me considerably more work to produce the first time around – when it occurred to me that I’d yet to ask Fuller about the letter.

**Physicist**

> Dr. Fuller, if you don’t mind my asking, how often do you and Dr. Vosburg personally sign recruitment letters?

*If the player skips the collision, go straight to the question. Leave Fuller’s reply for the story discussion.*

**Optional first use of Triple resonance** · *After 8.B, supply the extra sample specified in the design notes.*

**Quest** · Release Tau using Triple resonance.

**Hint** · “Put Sigma in the cube and Delta in the pyramid. Extract the whole Resonance. It fits the nucleus.”

## Unlocks

### Chamber help

*Add each row when that kind of run becomes available.*

| Load | What to do |
| --- | --- |
| One sample | Run it alone. Inspect the ends of the beams to see what you can recover. |
| Two samples | Load both and press **Run** to collide them. Both originals remain in your collection. |
| Empty | Run the empty chamber to open a virtual track. Once you’ve discovered a law, you can also visit the Singularity here. |

### Singularity help

Run empty. In BOOM click the black sphere at the edge of the ring. Hover over a star to see its name. Click it to inspect the law.

Click a shape to fill it in Synth. Press **Synth** to return. Every copy of that shape changes together. Once all the shapes are filled, select **Extract** to collect the whole particle.

### Teaching order

| Experiment | First use |
| --- | --- |
| 0.01 | Draft Delta in Synth. Run a sample of Rho, inspect a beam and extract Rho. |
| 0.02 | Load two samples. Choose between the two Bonds. |
| 0.05 | Construct a compound particle in Synth. Run a supplied sample in 0.06. |
| 0.08 | Run empty. Open a virtual track and return a Resonance. |
| 0.10 | Visit the first star and put an entire Bond in a single shape. |
| 2.02 | Choose the virtual particle by clicking the cloud in BOOM. |
| 2.03 | Open a virtual track inside another one. Follow the destination on each return. |
| 4.01 | Use the inversion ring. Compare the two places a shell can go. |
| 5.01 | Fill the empty arm of a Superposition. |
| 6.01 | Trigger Annihilation. Find the return at the center of BOOM. |

*Record a reaction in Discoveries the first time the player gets it. If they find it early, let them use it. In particular, the cloud and nested tracks are available from 0.08. The later assignments introduce their use.*

## Design notes

**For the team only.** The player is learning how to operate a collider. Keep the formal vocabulary, exercise numbers and proof notation here and in the [curriculum](curriculum.md). Dialogue, objectives, help and Discoveries should describe what a physicist can see, try or predict. When a result is surprising, let the player inspect it.

The 51 numbered assignments carry the main sequence. The nine bonuses marked **B** open in Experiments on chapter completion. A new assignment supplies its own samples. A run is one use of the machine within the assignment. A player may find a different valid route to the target. Tie dialogue about a particular route to the events that actually occurred.

### Laws and rewards

| Earned | Name in the game | Formal reference | First use | Current support |
| --- | --- | --- | --- | --- |
| 0.09 | Echo symmetry | T1, identity | 0.10 | Star |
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

A, B, C, D and E refer to Rho, Delta, Sigma, Tau and Lambda in the [particle catalogue](../src/game/particle-names.ts). The left side of ⊢ lists the premises. The right side is the conclusion. An empty left side marks a theorem. A draft completes a construction exercise in Synth and never adds a chamber sample.

| ID | Starting samples ⊢ target, or construction |
| --- | --- |
| 0.01 | Draft B and recover A ⊢ A, in either order |
| 0.02 | A, B ⊢ A ∧ B |
| 0.03 | A ∧ B ⊢ B |
| 0.04 | A ∧ B ⊢ B ∧ A |
| 0.05 | Draft A → B with A on the bench |
| 0.06 | A, A → B ⊢ B |
| 0.07 | A ∧ C, A → B ⊢ B |
| 0.08 | A ⊢ B → (A ∧ B) |
| 0.09 | ⊢ A → A |
| 0.10 | ⊢ (A ∧ B) → (A ∧ B) |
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

- In 0.01 the given sample already matches the target. Extraction still matters. Recirculation uses a premise. Echo symmetry, in 0.09, discharges an assumption. Only Echo symmetry earns a star.
- In 0.08 and 2.03 a returned conditional travels exactly one track up. Its satellite may still depend on an outer assumption.
- In 4.01 the negation applies to one conjunct. In 4.02 it applies to the entire conjunction. The two drafts are distinguishable by asking whether Delta follows.
- In 5.01 the second arm is supplied by disjunction introduction. The new disjunction gives no independent proof of Delta. In 5.02 disjunctive syllogism supplies one.
- In 6.01 the first Rho-1 depends on the assumption of Rho. Annihilation discharges that assumption. Keep the desired particle visible as the target throughout. In 6.02 and 7.01 the same collision of Delta and Delta-1 discharges opposite assumptions.
- In 7.02 the player can establish Sigma by indirect proof. [Chapter 7 of the curriculum](curriculum.md#chapter-7-indirect-proof) works through the argument. No mechanism for joining sibling tracks is needed.
- In 8.03 the two Resonances are supplied as a single temporary Bond. In 8.04 they are separate premises. Only the closing scene adds the Superposition as a sample.
- No Spin exercise or truth table is required. The [curriculum references](curriculum.md#references-and-scope) cover the source exercises and terminology.

## Next steps

1. Read the letter and the first four experiments in sequence. Try the same assignments with all dialogue skipped. Can the player recover Delta, then reverse the Bond without a prompt?
2. Before the last run in 0.08, ask which track has the Bond. After 0.09, ask what it would take to release a Rho from Gamma.
3. Compare 2.02 with 2.04 and 3.02 with 3.05. Ask what the new law saved. Decide whether Reverse transfer merits another endpoint.
4. Before the closing collision, let the player predict the result by inspecting the nucleus. Decide why Fuller and Vosburg signed the letter together before writing their reply.

### Implementation notes

- Keep portraits, objectives and [instrument prompts](../src/nucleus/teaching.ts) separately editable. Keep the physical names in player-facing menus and the proof references in authoring data.
- [Progress](../src/nucleus/campaign.ts) uses the IDs in [Chapter 0](../src/nucleus/chapter-0.txt). Keep each ID with its assignment when changing the order. The [previous campaign](previous-campaign.md) used list positions.
- In [First light](../src/nucleus/study.ts) remember the draft visit and successful extraction independently, including across a resume. Keep Synth accessible if the player runs first. In construction exercises leave the completed answer out of the parts drawer.
- In BOOM, inspect a branch before clicking its cloud. Pressing **Synth** returns to the same branch. Preserve the [particle target](../src/nucleus/controls.ts) during Annihilation and the destination on each return.
- Use [Discoveries](../src/nucleus/discoveries.ts) for reference and the [Singularity](../src/nucleus/tesseract.ts) to apply laws. Each additional star needs a position, a pattern and a proof the existing verifier can check.

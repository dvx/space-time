=== guide_1_01 ===
= stage
{ depth > 0: -> DONE }
{
- first == "": sample_ready # scene
- first == "A": sample_loaded # scene
- else: wrong_sample # scene
}
-> DONE

= preview
{ input == "A":
    \~\~A # dn
}
-> DONE

= ready
boom_ready # scene
-> DONE

= reading
{
- not offers("A"): boom-no-rho
- not selected:
    boom-intro # once
    boom-inspect
- inspected == "A": boom-rho-selected
- inspected == "A\~\~":
    rho2 # scene
    boom-rho-two-selected
- else: boom-other-selected
}
-> DONE

=== guide_1_02 ===
= stage
{ depth > 0: -> DONE }
{
- first == "": sample_ready # scene
- first != "A" && first != "B": wrong_sample # scene
- second == "": sample_loaded # scene
- second == first || (second != "A" && second != "B"): wrong_sample # scene
- else: pair_loaded # scene
}
-> DONE

= hover
-> reading

= reading
{
- not offers(goal): boom-no-bond
- inspected == goal: boom-bond-selected
- selected: boom-other-selected
- hovered_goal: target_hovered # scene
- else: bonds_ready # scene
}
-> DONE

=== guide_1_03 ===
= stage
{ depth > 0: -> DONE }
{ first == "" || (first == "AB&" && second == ""):
    separate
- else:
    unload
}
-> DONE

= reading
{
- not offers(goal): boom-no-delta
- not selected: boom-find-delta
- inspected == goal: boom-delta-selected
- else: boom-other-selected
}
-> DONE

=== guide_1_04 ===
= inspect
{ inspected == "AB>":
    pion # scene
}
-> DONE

= reading
{ mode == "solo" && input == "AB>": boom-pion-alone }
-> DONE

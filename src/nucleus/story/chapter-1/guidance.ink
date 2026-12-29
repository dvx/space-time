=== guide_1_01 ===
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

=== guide_1_02 ===
= inspect
{ inspected == "AB>":
    pion # scene
}
-> DONE

= reading
{ mode == "solo" && input == "AB>": boom-pion-alone }
-> DONE

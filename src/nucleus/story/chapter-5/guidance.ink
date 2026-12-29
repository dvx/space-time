=== guide_5_02 ===
= ready
{ mode == "empty":
    boom_ready # scene
}
-> DONE

= draft
-> delta_cloud

= move
{ opened && depth == 1 && assumed == "B":
    track_opened # scene
}
-> DONE

= stage
{
- depth == 0:
    {
    - child("B") != "":
        ~ track = child("B")
        track-resume-delta
    - first != "": track-unload
    - else: track-empty
    }
- depth != 1 || assumed != "B":
    ~ track = home
    {"return-to-original-track"}
- holds("AB&"):
    bond_ready # scene
    { first == "AB&" && second == "": track-bond-loaded | track-bond-available }
- (first == "A" && second == "B") || (first == "B" && second == "A"): track-pair-loaded
- moved && first == "": track-enter
- else: track-load-pair
}
-> DONE

= reading
{ in_singularity: -> DONE }
{
- depth == 0:
    {
    - mode != "empty": boom-loaded-run
    - not selected: boom-find-cloud
    - not editable: boom-other-selected
    - inspected == "": boom-cloud-selected
    - inspected == "B":
        virtual_delta # scene
        boom-delta-selected
    - else: boom-wrong-draft
    }
- depth == 1 && assumed == "B":
    {
    - can_return:
        {
        - not selected:
            wormhole_ready # scene
            {"return-available"}
        - returning_goal:
            wormhole_selected # scene
            {"return-selected"}
        - else: {"return-other-selected"}
        }
    - not offers("AB&"): boom-no-bond
    - inspected == "AB&": boom-bond-selected
    - else: boom-find-bond
    }
}
-> DONE

=== guide_5_03 ===
= draft
-> delta_cloud

= move
{ virtual && produced == "C" && not returned:
    virtual_sigma # scene
}
-> DONE

=== delta_cloud ===
{ depth != 0 || editor_kind != "materialize": -> DONE }
{
- draft_key == "": cloud-empty
- draft_key == "B": cloud-filled
- else: cloud-mismatch
}
-> DONE

=== guide_5_04 ===
= reading
{ depth > 0 && inspected == "A" && offers(goal): boom-recirculation-selected }
-> DONE

=== guide_5_05 ===
= stage
{ depth == 0 && first == "": track-empty }
-> DONE

= ready
{ mode == "empty":
    boom_ready # scene
}
-> DONE

= reading
{ mode != "empty" || depth != 0: -> DONE }
{
- not in_singularity: boom-find-singularity
- not selected: singularity-open
- not ready_to_extract: singularity-star-selected
- inspected == goal: singularity-bond-ready
- else: singularity-mismatch
}
-> DONE

= draft
{ editor_kind != "shape": -> DONE }
{
- draft_key == "": shape-empty
- draft_key == "AB&": shape-bond
- else: shape-mismatch
}
-> DONE

=== guide_5_10 ===
= move
{ depth != 2 || assumed != "B" || parent_assumption != "A": -> DONE }
{
- opened: nested_opened # scene
- returned && produced == "BC>": nested_return # scene
- not returned && produced == "C": nested_sigma # scene
}
-> DONE

= stage
{
- depth == 0 && child("A") == "" && first == "": track-empty
- depth == 1 && assumed == "A":
    {
    - holds("BC>"): track-return-outer
    - child("B") == "" && first == "": track-open-inner
    }
}
-> DONE

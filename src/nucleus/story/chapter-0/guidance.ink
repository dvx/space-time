=== guide_0_01 ===
= stage
entry # scene
-> DONE

= draft
synth_opened # scene
-> DONE

= complete
rho_placed # scene
-> DONE

=== guide_0_02 ===
= stage
{ first == "":
    entry # scene
- else:
    sample_loaded # scene
}
-> DONE

= complete
safety_complete # scene
-> DONE

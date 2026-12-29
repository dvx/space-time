// These cues only select existing Markdown prompts and Ink scenes.
// All formula comparisons use the same particle keys as the detector.
VAR goal = ""
VAR depth = 0
VAR assumed = ""
VAR parent_assumption = ""
VAR opened = false
VAR returned = false
VAR produced = ""
VAR virtual = false
VAR moved = false
VAR first = ""
VAR second = ""
VAR mode = ""
VAR input = ""
VAR inspected = ""
VAR selected = false
VAR hovered_goal = false
VAR can_return = false
VAR returning_goal = false
VAR editable = false
VAR ready_to_extract = false
VAR in_singularity = false
VAR draft_key = ""
VAR editor_kind = ""
VAR home = ""
VAR track = ""

EXTERNAL holds(key)
EXTERNAL offers(key)
EXTERNAL child(key)

INCLUDE chapter-0/guidance.ink
INCLUDE chapter-1/guidance.ink
INCLUDE chapter-5/guidance.ink

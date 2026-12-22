# Canvas Notes dev.30 — V13 pin anchoring

Target: Foundry V13 Build 351, D&D5e 5.2.5; same GM account and scene as dev.29.

## Root cause and scope

The owner's live dev.29 browser reported the note marker computed transition as 0.5s. Applying a temporary transition:none!important to the marker buttons stopped the float and snap-back during map panning. This build applies that confirmed override to the scoped marker stylesheet; no camera tracking, coordinates, persistence, editor, narration or scene transition logic is changed. No schema changes. Historical dev.29 checks remain in their original document.

## Live checks (pending on dev.30)

1. Back up the installed dev.29 folder and world settings. Extract the full dev.30 ZIP into Data/modules/, replacing only zft-cinematics files. Restart Foundry to reload the versioned package; hard-refresh the browser. Do not reapply the temporary console override. The Narration Library and world image folders are unchanged.
2. Show icons and titles. Drag the map rapidly in several directions, then release with Smooth Camera momentum enabled. Pins and titles should remain anchored with no floating or snap-back. Scroll-zoom and repeat with icons-only mode and after a scene switch.
3. Verify computed transition duration is zero for newly created and existing pins: `Array.from(document.querySelectorAll(".zft-cn-marker"), e => getComputedStyle(e).transitionDuration)`. Expect each value to be "0s". Other buttons and cinematic transitions remain unaffected.
4. Hover, open and move a pin. Save an existing note and verify the title and image remain intact. Toggle all three visibility modes and reload. Present an image and close it on a separate player account; check that private content and markers remain GM-only.
5. If a pin still floats or there is an exception, report the computed duration and scene/zoom behavior. Confirm module startup reports dev.30.

## Local validation

A Node regression test covers manifest stylesheet inclusion and the scoped transition override. Existing note model, adapter and presentation tests must pass from the extracted ZIP. Dev.30 Foundry live acceptance remains pending.

## Rollback

Replace only the Cinematics module with the preserved dev.29 ZIP, restart and hard-refresh. Both builds share the identical storage schema and limits; no data conversion is required. Keep world settings and image folders intact.

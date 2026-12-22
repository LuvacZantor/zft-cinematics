# Canvas Notes dev.29 – V13 regression and acceptance

Target Foundry V13 Build 351, D&D5e 5.2.5 at reported issue. Install over the exact delivered dev.28 local build, retain the standalone module disabled, and protect Narration Library content and world data. Restart Foundry and hard-refresh GM and player browsers.

## Evidence before this build

- Owner confirmed a complete server restart resolved the dev.28 layout problem.
- Console: first image upload, Cinematics narration render and close successful.
- Second image upload succeeded; the dev.28 console reported an uncaught "The note exceeds the maximum length" from normalizeDraft → captureDraft → DialogV2._onSubmit. The exact offending field was not reported. Owner observed that Save/Present/Cancel stopped responding.
- Existing pin interactions positively reported. No complete privacy or player-client acceptance claimed.

## Live checks (pending)

1. Open the same world and same GM account. Existing note IDs, coordinates, text, attached image and visibility should be preserved. Player account has no pins or labels. Confirm layout remains normal after restart.
2. Click the eye icon: icons only → icons and titles → hidden → icons only. Existing hidden state starts hidden. The selected mode persists on reload, scene changes and account sessions. Titles follow their pins during drag, pan and zoom; long labels visually truncate while hover displays the full title.
3. Open a note with image. With Player Presentation Options expanded, paste a public caption >400 and ≤6,000 characters. Click Save; the dialog should close only after save, then reopen with all fields intact. Save alone must not present to players.
4. Attempt a longer-than-limit field. If the browser limits typing, check validation using other oversized input. The field-specific message should report actual and maximum length, preserve the draft, and not disable Cancel/Save. Correct the input and retry, or Cancel and confirm previous saved value remains intact. No uncaught exception should appear.
5. Click Present to Players with image and a valid caption >400. Check GM and a separate player client; close the shared narration. No private text or title, no unintended chat card. Without an image, Present remains disabled by design. Cancel while an image is preparing does not overwrite saved data. An uploaded file may remain safely stored.
6. Check text-only note, new note, existing note image browse/upload, drag/move/delete and confirmation, reload, scene transition, normal Narrate and Smooth Camera behavior. Follow the dev.28 checklist for actual player privacy.

## Local checks

Node test suite exercises the actual note controller and guarded V13 submit override with a mocked DialogV2/FilePicker, including changing >6,000 text after a validation error, simulated settings write failure and retry, cancel after invalid Present, long public caption, title cycle/persistence, migrated dev.28 state, note position and payload separation. Actual Foundry browser rendering and multi-client behavior remain pending. No repo writes.

## Rollback

Keep a verified world-settings backup from before updating. dev.29 reads dev.28's current schema 2 without replacing records or rerunning import. dev.28 cannot read states containing any new public caption exceeding 400 characters; if reverting, retain a backup of the current dev.29 world settings and restore the pre-dev.29 settings separately (later edits will not be reflected in that snapshot). Do not truncate or delete notes or images to downgrade. Original standalone data remains unchanged. The Narration Library and world image folder do not need updating.

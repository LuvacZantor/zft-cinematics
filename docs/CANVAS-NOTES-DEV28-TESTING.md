# Cinematics dev.28 – V13 acceptance checklist

Target Foundry VTT 13 Build 351; baseline Cinematics 0.2.0-dev.27. Local tests cover model, mock Foundry canvas adapter and actual narration state functions executed against a DOM fixture. These do not verify real Foundry rendering, settings transport, FilePicker, or multi-client timing.

## Installation and rollback

1. Back up existing Cinematics installation, world data, and settings. Do not replace the separate ZFT Narration Library or delete its content.
2. Extract the complete ZIP to Data/modules with a single zft-cinematics folder. Disable standalone ZFT Canvas Notes without deleting its files or data. Enable Cinematics and ZFT Tools. Retain the original standalone module.
3. Refresh all connected clients. Verify the module shows 0.2.0-dev.28. Open the same scene while logged in as the same GM user.
4. Confirm old note pins remain at original coordinates and retain private text. Reload and verify no duplicates. Confirm that a note hidden before migration remains hidden until toggled.
5. If necessary, rollback to backed-up dev.27, re-enable the original standalone module, refresh. The original standalone settings are unmodified; edits made inside dev.28 stay in its distinct setting and do not flow back to standalone. World image files remain.

## Live checklist (all pending)

- [ ] GM Token Controls: sticky-note and eye buttons. Player: no buttons, pins, tooltip, DOM overlay or editor.
- [ ] Create dummy title/body, hover, drag, right-click edit, move, delete with confirmation, toggle visibility; switch scenes and reload.
- [ ] Migration: existing note IDs, locations, titles and text retained; no duplication after reload. Check another GM account has separate notes.
- [ ] Attach dummy PNG using Ctrl+V, upload JPEG/WebP, browse an existing local file, remove attachment. Save and reopen; preview and hover thumbnail display. Cancel upload or editor without overwriting note. Confirm attachment survives refresh and module file replacement.
- [ ] Before entering sensitive text, create a harmless unique dummy marker (e.g. ZFT-PRIVATE-CHECK-2718) in the **GM title/body**. Log in with a real player account (not GM preview); confirm absence in player UI and client-visible settings/user data using checks below. If the marker is visible, stop using sensitive notes and report the result.
- [ ] Attach a portrait illustration and a landscape illustration. Save alone: no other client display/chat message. Present only by explicit button; image, optional separate public title and caption appear on GM and player. Inspect aspect ratio, legibility and visibility; default fade in/out and manual Close Narration on every connected client. No chat card or GM-only fields in shared state.
- [ ] Test optional Fade Through Black, Dissolve, audio start/fade and close; reload a player during the public reveal. Check that replacing an active presentation works as expected.
- [ ] Existing Cinematics regression: automatic scene transition, one-shot picker, randomized splash media, camera pan/wheel/throw, ordinary Narrate editor/preview/publish/close, saved library and graphics.

## Dummy-marker check on the actual player browser

Run after adding/saving the dummy note on the GM account, both before and during explicit image reveal. This checks common client-visible surfaces, not a comprehensive network security audit.

```js
const sentinel = "ZFT-PRIVATE-CHECK-2718";
console.log({
  isGM: game.user.isGM,
  ownNoteSetting: JSON.stringify(game.settings.get("zft-cinematics", "canvasNotes")).includes(sentinel),
  worldSettings: JSON.stringify(game.settings.storage.get("world")?.contents ?? []).includes(sentinel),
  userDocuments: JSON.stringify(game.users.contents.map(u => u.toObject())).includes(sentinel),
  overlayExists: Boolean(document.getElementById("zft-canvas-notes-overlay")),
  sharedNarration: JSON.stringify(game.settings.get("zft-cinematics", "narrationState")).includes(sentinel)
});
```

All booleans should be false on the player account. An error or incomplete result is not a privacy pass. User settings are intended to isolate notes by user; the real client test is required before confidential use. Foundry serves assets separately: withholding a reveal does not make file URLs secret.

## Asset retention

New images (up to 8 MB; PNG/JPEG/WebP/GIF) are saved under worlds/<worldId>/zft-cinematics/canvas-notes-images/. Existing local image paths are referenced, except managed narration-library graphics, which are copied to prevent library cleanup from breaking notes. Removing or deleting a note never deletes files. Canceling after an upload may leave an unused file, intentionally retained for safety. Back up world folders and referenced assets.

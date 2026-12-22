# ZFT Cinematics 14.0.0-dev.1 — V14 acceptance

**Status:** locally validated; every live case below is NOT TESTED until observed in the V14 world.  
**Baseline:** `develop-v14`, `3493b554770d22240ada544cf35460d8fff9bb80`, Git tree `9db5f2e477870c5c9dbb281ca89f6560f0b1deb5` (`0.2.0-dev.27`).  
**Target:** Foundry 14.371 / D&D5e 6.1.1 / server Node 24.22.3; libWrapper 1.13.5.1; V14 ZFT Tools candidate; optional V14 ZFT Narration Library candidate. Cinematics is not D&D5e-specific. Local tests use Node 22.16.0 with mocked Foundry/browser boundaries, not the licensed Foundry Core runtime.

## Installation and rollback

- Back up only the existing V14 Cinematics installation and V14 world data as appropriate. Preserve the Narration Library's existing compendium and `assets/graphics` and `assets/audio` contents. No copying V13 world or module data into the V14 environment.
- Extract the complete `zft-cinematics-v14.0.0-dev.1.zip` to the V14 `Data/modules/` directory. Verify exactly one `zft-cinematics/` directory and `module.json` immediately beneath it. Do not modify other module directories. Enable ZFT Tools, libWrapper, Cinematics, and the Narration Library if testing saved content.
- Return to Setup/re-enter the world or restart the V14 server if necessary for manifest reload, then Ctrl+F5 both GM and player clients. Verify the installed version in Manage Modules. Disable older standalone Narrate-only modules and competing camera modules for initial testing.
- Rollback: restore the pre-test V14 Cinematics folder and reload both clients. This build does not rename keys, change persisted schemas, reseed library documents, or migrate files. Do not delete the Narration Library or its user content.

## Focused smoke pass

| ID | Action | Expected result | Live status |
| --- | --- | --- | --- |
| C14-01 | Open ZFT Tools as GM, then player. Open Cinematics Defaults, clapperboard, Narrate, and Smooth Camera. | GM sees all four; player sees only camera. All applicable dialogs open, role-specific colors work. | NOT TESTED |
| C14-02 | On two different test scenes, use native Activate with automatic Fade enabled; one destination has its own Foundry transition configured. | One ZFT fade per client; no second core fade; Scene activation completes, overlay clears, `canvas.transition.isLocked` returns false unless another workflow owns it. Destination saved transition settings unchanged. | NOT TESTED |
| C14-03 | Queue Wipe Left using the clapperboard; activate a scene and then a second scene. Test queue cancellation by reselecting and Use Saved Default. | One-shot applies once, then saved default; settings are unchanged. | NOT TESTED |
| C14-04 | On GM and player, wheel zoom, right-drag slowly, flick release, pause before release. Test 100 and 800 ms, Coast OFF, Smooth Camera OFF. | Native direct drag with no spring; smooth wheel zoom; release-only momentum and exact stop after pause; OFF restores native behavior. | NOT TESTED |
| C14-05 | Publish a long Narrate passage with a looping soundtrack. Use Start Scroll, Pause, Resume, Restart, speed, position, player Follow GM, Back to Editor, then republish. | New publish waits at top; shared scroll and audio behave as before; player can rejoin; Back to Editor closes shared overlay/stops audio, retains GM draft; republish starts anew. | NOT TESTED |
| C14-06 | Preview in GM editor; Back to Editor and normal Close. | Preview is GM-only, draft remains intact, ordinary Close respects configured fade. | NOT TESTED |
| C14-07 | Open existing saved narration from library, save a new disposable copy, create/rename a test folder, select graphics and soundtrack. | Existing entry IDs and paths retained; new test documents work; no existing library content is replaced. | NOT TESTED |

## Remaining regression matrix

| ID | Action | Expected result | Live status |
| --- | --- | --- | --- |
| C14-08 | Test all four wipes, single image/video, random folder, logo, contain/cover, missing media. | Correct effect on GM/player; same random path; missing media shows black and clears normally. | NOT TESTED |
| C14-09 | Disable Cinematics automatic transitions; activate scene; then queue a one-shot and activate again. | Core-only transition when no one-shot; ZFT effect only when queued. | NOT TESTED |
| C14-10 | Private View an inactive scene; switch level within same scene. | No shared cinematic broadcast; local native transition behavior remains available. Camera motion doesn't carry into new view. | NOT TESTED |
| C14-11 | Activate a multi-level scene with explicit viewOptions.level in a disposable V14 test. | Original activation options are forwarded. GM reaches requested accessible level; players on other permitted levels reveal without waiting for GM level. | NOT TESTED |
| C14-12 | GM cancels active transition; simulate failed/slow canvas draw or disconnected initiating GM. | Overlay and owned native lock clear; no permanent black screen; no repeated scene activation. Watchdog cleans abandoned covers. | NOT TESTED |
| C14-13 | Two GMs connected; start sequential effects and cancel older one. Test player reconnect. | Old scoped cancel doesn't clear a newer cover; late clients recover. No claim of global simultaneous-GM arbitration or acknowledgement protocol. | NOT TESTED |
| C14-14 | Exercise all four narration presentation types, formatting, custom fonts, images, text source mode, background texture, optional chat cards, close timing. | Existing presentation layout and effects retained, no unwanted extra public chat. | NOT TESTED |
| C14-15 | Test /narrate, /narration, /narrate-close, /narration-close with GM and permitted/denied player roles; two active GMs. | Only authorized user request and primary GM processing; unauthorized player cannot change world narration; close remains GM-only. | NOT TESTED |
| C14-16 | Test soundtrack manual start, pause/resume, stop/replay, loop, fades, local mute and volume; refresh player mid-narration. | Expected per-client audio controls; active shared narration recovers. Browser autoplay restrictions may need first user interaction. | NOT TESTED |
| C14-17 | Unlock/lock library, save/overwrite a disposable entry, move into folder, upload disposable image/audio, browse Graphics Library and protected cleanup review. | Existing journal/page IDs preserved on update; no automatic file deletion; verify access to user media paths; locked operations fail safely. | NOT TESTED |
| C14-18 | Disable libWrapper only, then optional library only; test controls and Narrate again. | Native scene and camera controls work without libWrapper; narration remains available; missing library operations fail clearly. Re-enable after test. | NOT TESTED |
| C14-19 | Restart V14 test world; reopen preferences and existing narration entries. | All existing settings persist, no duplicate registration or data changes; no unexpected console errors. | NOT TESTED |

### Diagnostics

Filter F12 console for `[ZFT]` and `14.0.0-dev.1`. Expected successful logs include `Native Scene.activate wrapper registered (V14)`, `V14 camera wrappers installed`, `Cover started`, `Revealing destination`, `Transition completed`, and `Narration overlay rendered`. Capture full exception and client role if an expected action fails. `game.modules.get('zft-cinematics').api.camera.status()` should report installed when the five wrappers succeed. Check `canvas.transition.isLocked` after completed/cancelled transitions; a pre-existing external lock must be preserved. `game.modules.get('zft-cinematics').version` identifies installed build.

### Offline validation and limitations

`node --experimental-vm-modules --test tests/v14-regression.test.cjs` runs 41 cases against actual module source with mocked boundary objects; no Foundry Core or browser runtime is included. Syntax, import, archive, CSS and baseline-preservation checks are recorded in the accompanying build report. The legacy V1 editor is intentionally retained because V14 still documents `foundry.appv1.api.Dialog`; converting it to ApplicationV2 is a separate future task, not an untested rewrite during migration. The camera wrappers remain documented internal methods, and the native scene transition lock does not authenticate socket payloads or guarantee remote arrival timing; combined runtime and multi-GM testing is required. The existing narration audio and scrolling protocol remains unchanged. Library storage remains at the established paths; new native persistentStorage capability is not used to migrate any user data.

### API references

- https://foundryvtt.com/api/v14/classes/foundry.documents.Scene.html — activation/view options
- https://foundryvtt.com/api/v14/classes/foundry.canvas.TransitionContainer.html — external reservation flag
- https://foundryvtt.com/api/v14/classes/foundry.canvas.Canvas.html — camera wrappers, stage, level, loading, pan
- https://foundryvtt.com/api/v14/classes/foundry.appv1.api.Dialog.html — legacy V1 Dialog still exposed
- https://foundryvtt.com/api/v14/classes/foundry.documents.ChatMessage.html — author field
- https://foundryvtt.com/api/v14/functions/hookEvents.createDocument.html — creation initiator ID
- https://foundryvtt.com/api/v14/functions/hookEvents.chatMessage.html — slash command interception
- https://foundryvtt.com/api/v14/functions/hookEvents.renderChatMessageHTML.html — chat decoration
- https://foundryvtt.com/api/v14/classes/foundry.applications.apps.FilePicker.html — media picker and upload
- https://foundryvtt.com/api/v14/classes/foundry.applications.settings.menus.FontConfig.html — fonts
- https://foundryvtt.com/api/v14/interfaces/foundry.SceneControlTool.html — toolbar onChange contract
- https://github.com/ruipin/fvtt-lib-wrapper — wrapper registration, rollback
- https://foundryvtt.com/releases/14.371 — target release notes

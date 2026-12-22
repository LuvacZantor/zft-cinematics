# V14 dev.2 — Canvas Notes acceptance

Target: independent FoundryMini V14 lab, Foundry 14.371 / D&D5e 6.1.2,
Node 24.22.3. Cinematics is system-independent. Use the V14 ZFT Tools
candidate (14.0.0-dev.4 in migration inventory), libWrapper (1.13.5.1
previously pinned), and optional V14 Narration Library (14.0.0-dev.1).
Actual installed dependency versions and world not rechecked.

## Source and evidence

- Immediate baseline exact V14 dev.1 ZIP:
  `da40d9b11b8454f964b3c95a7c7cee9124e83c250df92e9f0db4f42af33cf120`.
- Common ancestor `3493b554770d22240ada544cf35460d8fff9bb80`.
  V13 feature source `develop` at `2fda26c966f58dd546ac8f8acfb8f54cc4259913` (dev.31).
- V14 dev.1 recorded owner-reported partial passes for random-folder
  transitions, right-click momentum, editor, Preview, publish and return
  to editor. Preserve this evidence; no fresh full acceptance claimed.
  See the migration checklist and original `V14-TESTING.md`.
- Dev.2: all 41 original V14 regression cases plus 15 ported note tests
  passed in local simulation. Same private per-user/per-scene schema 2
  as V13 Canvas Notes; notes in a multi-level V14 Scene are shared across
  its levels by design for this parity build. No migration from V13.

## Install / roll back

Back up the V14 Cinematics folder and V14 world settings. Replace only
`Data/modules/zft-cinematics/` with the complete dev.2 module folder.
Do not overwrite the separate Narration Library's packs or media. Never
copy V13 world data into V14. If present, disable standalone ZFT Canvas
Notes; legacy notes from that same V14 world are copied once without
deletion. Restart V14 and hard refresh both browsers. Verify manifest
`14.0.0-dev.2`. To revert, close any active reveal, restore dev.1,
restart and refresh; the two note settings remain stored but dev.1
does not render them. Do not remove note assets or settings.

## Live tests (all NOT TESTED for dev.2)

| Case | Expected |
| --- | --- |
| CN14-01 GM/player startup, Token Controls | Only GM sees note controls, pins and private title/body. No player note payload; verify with an actual player account. |
| CN14-02 Create, hover, double-click, drag, visibility modes | Save/reload, stable pin coordinates while panning and zooming, persistent per-GM titles. |
| CN14-03 Editor validation and cancel | Oversize public text or failed save remains editable; Cancel works; no lost draft. |
| CN14-04 Text-only, title-only and image presentations | Right-click Present to Players or editor Present uses original cinematic transitions and optional audio; only explicit public fields. |
| CN14-05 Preview saved note | Local GM preview; no shared state, player overlay or chat mutation. Close Preview leaves active player presentation unchanged. |
| CN14-06 Scene and level changes | Other scenes' pins do not appear; same scene's notes remain shared across levels, accurately positioned; no stale menus or overlay. |
| CN14-07 File attach, browse/paste/upload and delete | World-owned attachments survive reload; existing library image is copied, not removed. Delete confirmation affects only selected note. |
| CN14-08 Coexistence | Test normal Narrate, scene transitions, wheel zoom and release momentum; retain prior controls and user preferences. |
| CN14-09 Reconnect and privacy | Reconnect GM/player; selected visibility and notes persist; player sees only intentionally published content. |

Retain remaining solo and multiclient C14-01 through C14-19 cases from
the original V14 checklist. Run local regression suite:
`node --experimental-vm-modules --test tests/*.test.cjs tests/*.test.mjs`.
Filter console for `[ZFT]` and `14.0.0-dev.2`; expect the existing V14
wrapper success logs and GM-only Canvas Notes initialization. Report
actual role/build and any errors. Local mocks are not browser or Foundry
execution; no live dev.2 acceptance or production deployment is claimed.

API references (V14):
- https://foundryvtt.com/api/v14/classes/foundry.applications.api.DialogV2.html
- https://foundryvtt.com/api/v14/classes/foundry.canvas.Canvas.html
- https://foundryvtt.com/api/v14/interfaces/foundry.types.SettingConfig.html
- https://foundryvtt.com/api/v14/classes/foundry.applications.apps.FilePicker.html
- https://foundryvtt.com/api/v14/functions/hookEvents.getSceneControlButtons.html
- https://foundryvtt.com/api/v14/functions/hookEvents.canvasPan.html

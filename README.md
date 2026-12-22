# ZFT Cinematics

**Current development test package: v14.0.0-dev.2** (V13 Canvas Notes parity on the preserved V14 conversion; locally validated, live acceptance pending).  
Stable release: **v0.2.0** (promoted from the user-accepted `v0.2.0-dev.25`).  
Target: **Foundry VTT 14.371**, D&D5e 6.1.2 lab (Cinematics is system-independent). Dev.1 owner-reported smoke passes are retained; dev.2 live acceptance remains pending.  
Repository: https://github.com/LuvacZantor/zft-cinematics

ZFT Cinematics brings scene-transition effects, cinematic media, a shared Narrate presentation/editor, and Smooth Camera controls into the ZFT Tools toolbar.

## Requirements and companion content

- **ZFT Tools** is required for the integrated toolbar.
- **libWrapper 1.13.5.1** is the pinned lab version. It must be installed and active for automatic interception of native Foundry scene activation and Smooth Camera. Without it, native Foundry behavior and independent Narrate remain available.
- **ZFT Narration Library (V14-compatible development build)** is recommended for shared saved passages and media. It is a **separate content-bearing module**. Its installed compendium and uploaded media must not be deleted or overwritten during updates.
- Disable any older standalone Narrate Only modules to avoid duplicated commands, listeners, and overlays. Disable standalone ZFT Canvas Notes before using the integrated notes.

## Features

### Cinematic scene changes

- Native scene-activation transitions: Fade and directional wipes, saved automatic effect and one-shot effects from the GM toolbar.
- Presentation media: images, video, randomized media folder, logo on black, and black-screen fallbacks, including contain/cover presentation choices.
- Supports persistent GM/player narration overlays alongside scene transitions.

### Narrate editor and presentation

- GM-authored Narration, Location Title, Announcement, and Subtitle presentations, with formatted text, custom Foundry font families, graphics, and optional narration chat cards.
- Shared saved passages organized in the ZFT Narration Library compendium, with Save/Load, folder management, appearance presets, and protected graphics library/cleanup review.
- Independent GM Preview (no player broadcast), publishing, fade/closing effects, and editable drafts.
- **GM-directed scrolling:** newly published long narration stays at the top until the GM selects **Start Scroll**. A single GM scroll control panel groups Start/Pause/Resume, Restart, live speed (1–120 px/sec), and narration position. GM manual scrollbar movement and scroll-speed changes synchronize to following players. Players can temporarily interrupt and rejoin **Follow GM**.
- **Back to Editor after Publish** ends the active presentation: player overlays close and audio stops on GM/player clients, while the GM draft and settings remain available for editing. Preview's Back to Editor stays GM-only. Normal Close continues to use its configured fade behavior.
- Optional soundtrack per narration: MP3, OGG, or WAV, playback/loop, master volume, audio fade, auto- or manual audio start, GM Pause/Resume/Stop, and local player mute/volume. Audio can be uploaded to the companion library's dedicated media storage; Stop then Play begins anew, while Pause then Resume retains playback position.
- Legacy `/narrate`, `/narration`, `/narrate-close` and `/narration-close` entry points remain available.

### GM Canvas Notes


- Token Controls → **Create GM Canvas Note** (sticky-note icon), then click the map. Hover a note for its GM-only title, text and attached illustration thumbnail.
- Double-click to edit (including illustration attachment); drag a pin to reposition it. Right-click for **Present to Players**, **Preview (GM Only)**, **Edit Note**, or **Delete Note**. Present and Preview use the saved public content without opening the editor. Delete requires confirmation. Click the eye tool to cycle **Icons only → Icons and titles → Hidden → Icons only**. The chosen mode is saved per GM account; titles use the existing private title and stay screen-sized when zooming. Long titles are shortened visually, with the full title in the hover tooltip.
- Paste an image with Ctrl+V, upload it, or browse local Foundry images. Uploads are stored in the world data directory, not in the module installation. Existing references are retained; selected Narration Library graphics are copied into the world to protect them from library cleanup.
- **Present to Players** uses the existing shared Narrate engine. From the editor it saves first; from the context menu it presents the saved note. A public title, public text/caption (up to 6,000 characters), or illustration is sufficient; an image is optional, and audio alone is not sufficient. An optional soundtrack and configured transition are retained. Private title/body never substitute for public fields. **Preview (GM Only)** renders the same saved public content locally without broadcasting or changing the shared presentation. Validation and storage errors leave the editor and entered text open for correction; Cancel dismisses without saving a failed draft. Default: one-second fade in/out, manually closed, no chat post. Close Narration dismisses the presentation on every connected client. A new reveal replaces any active narration.
- Notes are stored per GM user and per scene, not per V14 level; the same scene's notes are visible on its levels. No V13 world data is imported. Existing standalone Canvas Notes data within the same V14 world is copied once when that module is disabled; original data remains intact. Disable standalone Canvas Notes before using the integrated feature. Re-enable it with the previous Cinematics build for rollback, keeping in mind later integrated edits are not copied back.
- Foundry-served asset URLs are not an access-control mechanism. Use a real player account to check client-visible note data before adding campaign spoilers.

### Smooth Camera

- Per-client configurable pan/zoom smoothing, wheel zoom, right-drag panning, and optional throw/coast behavior.
- **Director Camera** broadcasts, spotlight/framing, camera paths, and OBS recording presentation are future/deferred work, not included in v0.2.0.

## Previous development test build: v14.0.0-dev.1

- Source: `develop-v14` at `3493b554770d22240ada544cf35460d8fff9bb80` (`0.2.0-dev.27`), identical to the uploaded Git tree `9db5f2e477870c5c9dbb281ca89f6560f0b1deb5`. All V13 history and existing dev.27 one-shot selector behavior remain intact.
- Reserve V14's native transition container on each cinematic client, without writing Scene transition settings. Release the reservation on reveal, cancellation, error, or watchdog timeout. Forward native Scene.activate arguments, including level/token options; players may reveal on their own accessible destination level. Native transition failure recovery remains scoped to the transition ID.
- Use the V14 Canvas namespace for camera input wrappers, roll back only successfully installed camera wrappers if registration fails, and cancel movement when the viewed Scene or Level changes. Native direct drag, release-only momentum, and wheel smoothing remain the existing algorithms.
- Explicitly select the supported legacy Dialog namespace and modern document classes. Retain the existing Narrate UI, permissions, persisted keys, saved narration/graphics/audio paths, and shared settings/socket behavior. Validate player requests using the V14 ChatMessage author and creation-hook initiating user ID.
- V14-only candidate, not a release or live-verified build. `module.json` deliberately omits `verified`. See `docs/V14-TESTING.md` for the lab procedure and limitations. Existing V13 dev.27 test history is retained unchanged.

## Development test build: v14.0.0-dev.2

- Immediate baseline: recovered exact dev.1 ZIP, SHA-256 `da40d9b11b8454f964b3c95a7c7cee9124e83c250df92e9f0db4f42af33cf120`; V13 feature source: `develop` commit `2fda26c966f58dd546ac8f8acfb8f54cc4259913` (0.2.0-dev.31).
- Integrate Canvas Notes dev.28–31 without replacing the previous V14 Scene/Level transitions, camera wrappers, namespaced Narrate editor/document APIs or permission checks. The existing 25 settings are retained; two user-scoped note settings are added. V14-only manifest, no `verified` claim.
- Owner reported random-media transitions, right-click camera momentum, editor, Preview, publishing and return to editor working in dev.1. These observations are historical, not a dev.2 live acceptance. All 56 local regressions pass; see `docs/V14-CANVAS-NOTES-DEV2-TESTING.md` for installation and outstanding checks.
- No GitHub writes, no V13 data migration, no change to companion library assets.

## Installation / updating

1. Install only in the existing isolated V14 lab. Keep a backup of the existing Cinematics module and V14 world settings before installing. Do not copy V13 data into V14.
2. Extract `zft-cinematics-v14.0.0-dev.2.zip` under the Foundry **User Data** `modules/` directory, with **one** `zft-cinematics/` folder and the manifest at `Data/modules/zft-cinematics/module.json`.
3. Replace **only ZFT Cinematics** files. **Do not delete, replace, reinstall, or overwrite** `Data/modules/zft-narration-library/packs/` or the companion's graphics/audio directories; those contain user data. Updating Cinematics does not require reinstalling the library.
4. Hard-refresh (`Ctrl+F5`) both GM and player browsers. If Foundry still shows an old module version after the manifest change, return to Setup or restart Foundry to reload package metadata. A server restart is not the default for routine JS/CSS updates.
5. Enable the V14 ZFT Tools candidate, ZFT Cinematics, and (for saved passage/media features) the V14 ZFT Narration Library candidate in the world. Enable libWrapper for automatic native scene transitions and Smooth Camera.

Rollback: restore the last accepted Cinematics folder and refresh clients; preserve the Narration Library's mutable content separately.

## Validation and scope

**Foundry V13 live acceptance on 2026-10-15: 9 PASS / 0 FAIL / 0 NOT TESTED** on `v0.2.0-dev.25`, covering explicit GM scroll start, synchronized speed/pause/restart, player override/rejoin, Back to Editor shared close and music stop, preserved drafts, republishing, private Preview, and narration fades/audio/textures/Save/Load. The stable v0.2.0 promotion changes version strings and documentation only; the accepted runtime behavior is retained.

This acceptance specifically covers the Narrate behavior above; it is **not** a fresh full regression of every scene transition and Smooth Camera combination. Dev.1 has owner-reported partial V14 smoke results; dev.2 passes local regressions only. Full live Foundry V14 acceptance remains pending. See `docs/NARRATE-DEV25-TESTING.md` for the acceptance checklist, `CHANGELOG.md` for release notes, and the GitHub `ROADMAP.md` for future features.

## License

MIT. See `LICENSE`.

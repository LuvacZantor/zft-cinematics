# ZFT Cinematics

**Current development test package: v0.2.0-dev.31** (Canvas Notes quick presentation menu and text-only presentations; V13 live acceptance pending).  
Stable release: **v0.2.0** (promoted from the user-accepted `v0.2.0-dev.25`).  
Target: **Foundry VTT V13 Build 351**. Foundry V14 is **not verified**.  
Repository: https://github.com/LuvacZantor/zft-cinematics

ZFT Cinematics brings scene-transition effects, cinematic media, a shared Narrate presentation/editor, and Smooth Camera controls into the ZFT Tools toolbar.

## Requirements and companion content

- **ZFT Tools** is required for the integrated toolbar.
- **libWrapper** must be installed and active for automatic interception of native Foundry scene activation; without it, that automatic transition path cannot be used.
- **ZFT Narration Library v0.1.0** is recommended for shared saved passages and media. It is a **separate content-bearing module**. Its installed compendium and uploaded media must not be deleted or overwritten during updates.
- Disable any older standalone Narrate Only modules to avoid duplicated commands, listeners, and overlays.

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
- Notes are stored per GM user and per scene. Existing standalone Canvas Notes data is copied once when that module is disabled; original data remains intact. Disable standalone Canvas Notes before using the integrated feature. Re-enable it with the previous Cinematics build for rollback, keeping in mind later integrated edits are not copied back.
- Foundry-served asset URLs are not an access-control mechanism. Use a real player account to check client-visible note data before adding campaign spoilers.

### Smooth Camera

- Per-client configurable pan/zoom smoothing, wheel zoom, right-drag panning, and optional throw/coast behavior.
- **Director Camera** broadcasts, spotlight/framing, camera paths, and OBS recording presentation are future/deferred work, not included in v0.2.0.

## Previous development test build: v0.2.0-dev.27

- The five separate **Fade / Wipe Left / Wipe Right / Wipe Up / Wipe Down** GM toolbar icons are consolidated into a single **Scene Transition** (clapperboard) button. The existing **Cinematics: Saved Defaults** gear and **Narrate** controls remain independent.
- Clicking the clapperboard opens a compact picker for a **one-shot** effect on the next native scene activation. Selecting the currently queued effect again cancels it; **Use Saved Default** clears a queued choice. Choosing an effect does not change the saved world defaults.
- The original transition engine, scene activation wrapper, splash/video/logo options, Narrate editor/presentation, GM/player soundtrack/scroll control, Smooth Camera, and companion library are preserved. Existing GM/player permissions are unchanged.
- **V13 Build 351:** install this complete `zft-cinematics-v0.2.0-dev.27.zip` test package manually, maintaining one `zft-cinematics/` top-level folder. Back up the previous working Cinematics installation and world settings. Do not replace the separate content-bearing `zft-narration-library` installation.
- This is **locally validated only**, not user-accepted or released. Follow `docs/SCENE-TRANSITION-DEV27-TESTING.md`. **V14 remains unverified.**

## Previous development test build: v0.2.0-dev.28

- Exact baseline: `develop` commit `3493b554770d22240ada544cf35460d8fff9bb80`, release version `0.2.0-dev.27`. The existing Cinematics engine and companion content are preserved.
- Foundry V13 only. Install the complete `zft-cinematics-v0.2.0-dev.28.zip` with one `zft-cinematics/` folder.
- Local syntax, mock adapter, migration, public payload and original Narrate state pipeline tests pass. This is a development build, not live accepted. See `docs/CANVAS-NOTES-DEV28-TESTING.md`.

## Development test build: v0.2.0-dev.29

- Exact immediate baseline: locally delivered dev.28 ZIP, SHA-256 `5b9f56224e12086fe5e9ebadbfe84127b48014b80e5a3336c1017be86301550d`, built from unchanged remote dev.27 commit above. Live report: server restart fixed the shifted interface; a successful uploaded image presentation was opened and closed. An oversized note field caused an uncaught DialogV2 submission error.
- Recoverable editor validation, 6,000-character public caption, save-before-close, and persistent three-state GM labels. Existing schema 2, note IDs, data, coordinate and asset references preserved. No repeat import or destructive changes.
- Install the complete `zft-cinematics-v0.2.0-dev.29.zip` and restart Foundry to reload package metadata. Local tests only; see `docs/CANVAS-NOTES-DEV29-TESTING.md`.
- dev.28 has a 400-character public caption limit and cannot read note states containing captions above that limit. Back up the world settings before upgrade; do not downconvert or truncate them to roll back.

## Development test build: v0.2.0-dev.30

- Immediate baseline: delivered dev.29 ZIP (SHA-256 `a7902b74abb163a553a51d32644c5db431c4389f64f4bcb31703eb0b8e6209b6`); remote develop remains dev.27.
- Owner confirmed that overriding the marker's computed 0.5-second CSS transition stopped its floating and snapping during pan. Permanently disable transitions only on Canvas Notes marker buttons; titles move with their parent pins. Camera logic, scene/narration effects, note data and storage schema are unchanged.
- See `docs/CANVAS-NOTES-DEV30-TESTING.md` for regression and live test steps. Restart Foundry and hard-refresh clients after installing the complete dev.30 ZIP; no data migration is required.

## Development test build: v0.2.0-dev.31

- Exact immediate baseline: delivered dev.30 ZIP (SHA-256 `c7b18516cb1ce291d2e66a6bfd13da53b126a4edf6dc1c3080cc1d692d95859d`); remote develop remains dev.27.
- Double-click editing, right-click quick actions, private preview and text-only public presentations via the existing Narrate engine. Existing notes, attachments, schema 2, image presentations and pin anchoring are preserved.
- Local automated validation only. See `docs/CANVAS-NOTES-DEV31-TESTING.md`; restart Foundry and hard-refresh clients after installing the complete dev.31 ZIP. No migration required.

## Installation / updating

1. Keep a backup of the existing Cinematics module and your Foundry world settings before installing.
2. Extract the selected complete Cinematics ZIP under the Foundry **User Data** `modules/` directory, with **one** `zft-cinematics/` folder and the manifest at `Data/modules/zft-cinematics/module.json`.
3. Replace **only ZFT Cinematics** files. **Do not delete, replace, reinstall, or overwrite** `Data/modules/zft-narration-library/packs/` or the companion's graphics/audio directories; those contain user data. Updating Cinematics does not require reinstalling the library.
4. For this test build, restart Foundry after replacing module files, then hard-refresh (`Ctrl+F5`) both GM and player browsers. This ensures current package metadata and styles load; dev.28 required a restart after the manifest change.
5. Disable standalone **ZFT Canvas Notes** (retain its installation). Enable ZFT Tools, ZFT Cinematics, and (for saved passage/media features) ZFT Narration Library in the world. Enable libWrapper to use automatic native scene transitions.

Rollback: close the active presentation, restore the previous Cinematics folder, restart Foundry and refresh clients; preserve the Narration Library's mutable content separately. dev.30 retains the same note storage schema but cannot present text-only notes, and a public-only note may require a private title to edit in that older build. Do not delete or truncate the saved note data.

## Validation and scope

**Foundry V13 live acceptance on 2026-10-15: 9 PASS / 0 FAIL / 0 NOT TESTED** on `v0.2.0-dev.25`, covering explicit GM scroll start, synchronized speed/pause/restart, player override/rejoin, Back to Editor shared close and music stop, preserved drafts, republishing, private Preview, and narration fades/audio/textures/Save/Load. The stable v0.2.0 promotion changes version strings and documentation only; the accepted runtime behavior is retained.

This acceptance specifically covers the Narrate behavior above; it is **not** a fresh full regression of every scene transition and Smooth Camera combination. Foundry V14 has not been tested. See `docs/NARRATE-DEV25-TESTING.md` for the acceptance checklist, `CHANGELOG.md` for release notes, and the GitHub `ROADMAP.md` for future features.

## License

MIT. See `LICENSE`.

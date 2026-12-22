# ZFT Cinematics Changelog

## v14.0.0-dev.2 — Canvas Notes parity with V13 dev.31 (2026-12-22; local V14 test candidate)

- Integrate the GM-only notes, titles/visibility, drag/position fix, recoverable editor, image attachment, quick Present/Preview/Edit/Delete and text-only presentations.
- Preserve V14 dev.1 transition reservation, level-aware camera behavior, namespaced Narrate APIs, permissions, media references and all existing settings. Canvas Notes remain per-user/per-scene rather than level-specific; schema 2 unchanged from the V13 feature.
- Local tests: 41 V14 regressions and 15 Canvas Notes regressions pass. Dev.1 owner-reported smoke results retained; dev.2 live acceptance pending. No GitHub writes or V13 migration.

## v14.0.0-dev.1 — Initial V14 conversion (2026-12-09; local test candidate)

- V14-only manifest; no live verification claim. Preserve the original V13 release and dev.27 history.
- Coordinate V14 native scene transitions with ZFT overlays using the core transition-container reservation; preserve activation arguments, release on every cleanup path, and scope automatic cancellation.
- Register namespaced V14 camera wrappers transactionally; isolate pending wheel/throw state by Scene and Level. Preserve direct native drag, momentum, preferences, and toolbar actions.
- Retain the legacy Narrate UI using its documented V14 namespace; use namespaced document classes and validate narration requests against the actual creation-hook user and canonical ChatMessage author.
- Preserve all 25 registered setting keys/scopes/defaults, CSS, public APIs, library IDs, and media paths. No library or world migration.
- Local mocked regression suite and deterministic manual-install archive; live V14.371 GM/player acceptance pending.

## v0.2.0-dev.31 — Canvas Notes quick actions and text-only presentation (2026-12-22; V13 test build)

- Double-click edits a note; right-click opens Present to Players, Preview (GM Only), Edit Note, and confirmed Delete Note. Saved public content can be presented without opening the editor.
- Public title, text/caption, or image can independently enable presentation. Text-only notes use the same Narrate transition, audio, scroll and manual-close infrastructure; note-specific GM preview does not publish or change shared state.
- Private note text, note schema, saved data, existing image layout and dev.30 pin anchoring preserved. Local tests passed; live V13 client validation pending. No V14 or GitHub changes.

## v0.2.0-dev.30 — Anchor Canvas Notes during pan (2026-12-22; V13 test build)

- Suppress the inherited 0.5-second CSS transition only on Canvas Notes marker buttons, preventing the reported floating/snap-back while panning. Owner live-tested the equivalent temporary override in dev.29.
- Retain the existing canvas positioning algorithm, titles, tooltip, note storage, presentation and Smooth Camera behavior. No schema migration or V14 change.
- Local validation; final dev.30 live acceptance pending. No GitHub writes.

## v0.2.0-dev.29 — Canvas Notes editor recovery and persistent titles (2026-12-22; V13 test build)

- Eye control cycles icons only, icons plus private titles, and hidden; current visibility is retained on upgrade and the selected mode is stored per GM.
- Increase public caption limit to 6,000; report the specific over-limit field and preserve entered text on invalid input or a failed settings write. Foundry V13 DialogV2 submission is guarded before native button locking; Cancel remains usable after error.
- Save completes before editor closes; Present remains explicit and image-gated. Existing note IDs, coordinates, attachments, privacy separation and presentation engine preserved.
- Keep the canvas overlay out of Foundry layout even if its CSS is not yet loaded. Restart Foundry when installing this version.
- Local mock validation only; real V13 acceptance pending. No V14 or GitHub change.

## v0.2.0-dev.28 — GM Canvas Notes (2026-12-22; V13 test build)

- Integrate GM-only note pins and hover previews into Cinematics, including non-destructive migration from standalone Canvas Notes.
- Attach images by clipboard, upload or Foundry file browser; world-owned copies survive module updates.
- Explicit image reveal through the existing synchronized Narrate engine with fade, optional public text and audio, manual close and no chat card. Private note content is not included in the shared payload.
- Preserve scene transitions, narration library, camera controls and stable release history. Local mock tests pass; live GM/player validation pending. No V14 changes.

## v0.2.0-dev.27 — Scene Transition picker (2026-11-01; test build)

- Replace five always-visible Fade/Wipe GM toolbar controls with one compact **Scene Transition** selector; preserve the **Defaults** gear and **Narrate** actions.
- Choose a one-time Fade or directional Wipe; select the same queued effect again to cancel, or use **Saved Default** to clear the queue. Next native scene activation consumes the choice and subsequent activations return to configured defaults.
- Retain existing transition engine, settings, media, libWrapper integration, narration, Smooth Camera, player role behavior, and module APIs. No migration or persistent user-data changes.
- JavaScript syntax, archive, and mock-selector regression checks performed locally; live Foundry V13 and V14 testing not claimed. See `docs/SCENE-TRANSITION-DEV27-TESTING.md`.


## v0.2.0 — Stable release (2026-10-15)

Promoted from **v0.2.0-dev.25**, whose Narrate workflow passed **9/9 live Foundry V13 acceptance tests**. Promotion modifies the release version and documentation; no presentation, camera, audio, or scene-transition behavior was intentionally changed.

### Narrate additions since v0.1.0

- Shared rich-text editor with four presentation types, Foundry fonts, formatting, safe graphics, background appearance options, and GM-only Preview/Publish/editor workflow.
- Companion ZFT Narration Library (`v0.1.0`): shared saved passages, folders, graphics maintenance safeguards, and uploaded media references.
- GM-controlled manual-start synchronized narration scrolling: grouped Start/Pause/Resume, Restart, live speed and position controls, and independent player override/rejoin.
- Optional soundtrack per presentation, media selection/upload, looping, volume, fades, Pause/Resume without losing the playback position, and local player sound controls.
- Back to Editor after publishing now closes players' overlays, immediately stops GM/player soundtrack and scrolling, and preserves the GM draft; preview stays private.
- Existing scene transitions, presentation media, and Smooth Camera remain available.

### Acceptance and limitations

- **9/9 PASS**, live Foundry V13 Build 351, 2026-10-15, for the published dev.25 Narrate regression checklist (`docs/NARRATE-DEV25-TESTING.md`).
- Foundry V14 is **not** validated. This acceptance is not a full live re-test of every existing camera or scene-effect variant.
- ZFT Tools is required; the separate ZFT Narration Library is recommended. Protect its editable `packs/`, graphics and audio data; the Cinematics update never requires deleting it.
- Deferred: Cinematic Crawl, Director Camera, Spotlight/Automatic Framing, Camera Paths, advanced transitions, and OBS recording view. See `ROADMAP.md` on GitHub.

## v0.1.0 — First stable release

The original stable release provided native scene activation fade/wipes, customizable transition splash image/video/logo media, narration overlay and chat cards, and configurable local Smooth Camera panning/zooming with optional throw/coast. The 500 ms default applies to clients without a saved smoothing preference. Additional camera direction/recording features and V14 validation were deferred.

# ZFT Cinematics v0.2.0-dev.27 — Scene Transition selector acceptance

**Baseline:** `LuvacZantor/zft-cinematics`, `develop` at `fbfdf5d0d9013f4661a3d9d85629b39a8d849e74`. **Build status:** locally validated, not live-verified. **Target:** Foundry V13 Build 351; V14 is not verified.

## Preconditions

- Back up the currently installed Cinematics folder and world settings. Preserve the separate `zft-narration-library` compendium and uploaded graphics/audio files untouched.
- Install **only** the completed `zft-cinematics-v0.2.0-dev.27.zip`, extracted as `Data/modules/zft-cinematics/` with `module.json` directly inside it.
- Enable ZFT Tools and ZFT Cinematics. Enable libWrapper for native scene activation interception. Narration Library may remain installed for saved passages.
- Hard-refresh GM and player browsers. Verify module version in Foundry.

## Live tests (record PASS / FAIL / NOT TESTED for each)

1. **Toolbar / role:** As GM, open ZFT Tools and verify the Defaults gear, Narrate, Smooth Camera, and one clapperboard **Next Scene Transition** control are present. All five individual Fade/Wipe controls must be absent. On a player client, neither the Defaults nor the scene transition control may appear; existing permitted Smooth Camera control remains.
2. **Picker:** Open the clapperboard; verify Use Saved Default, Fade, Wipe Left, Wipe Right, Wipe Up, and Wipe Down, plus a current-selection label. Close without selecting: no change.
3. **One-shot effect:** Queue Wipe Left; activate a different scene using Foundry's native **Activate**, not private **View**. Confirm the intended wipe on GM and player clients. Activate a second scene and confirm the original saved default is used instead.
4. **Toggle and default:** Queue Wipe Up; reopen the picker and choose Wipe Up again; confirm it cancels. Queue Fade; reopen the picker and select **Use Saved Default**; confirm it clears the queue. The saved default effect/settings must not change.
5. **Remaining directions:** Validate Fade, Wipe Right and Wipe Down each exactly once; verify timing and media presentation continue as configured.
6. **Automatic off:** Disable automatic transitions in the Defaults gear. Queue a one-shot effect and activate a new scene; confirm the queued effect still runs once, then later scene activations have no automatic effect.
7. **Regression:** Exercise saved defaults, splash media/video/logo, Narrate (Preview/Publish, fade/dissolve, scroll, soundtrack), and Smooth Camera with GM and player. Confirm Narrate presentation transitions remain independent of scene changes.
8. **Persistence and rollback:** Reopen Cinematics Defaults to verify existing values. Confirm companion Narration Library content is intact. Keep the accepted previous build ready for rollback if anything fails.

Expected console diagnostics for one-shot selection include `[ZFT] 🎬 v0.2.0-dev.27 ... One-shot transition queued/cleared`; scene activation uses the existing transition logs. On error, record the full console exception, scene activation method and which clients failed.

**Evidence:** Local package checks are not equivalent to live V13/V14 acceptance. No GitHub push, merge, tag or release performed.

# V13 Canvas Notes dev.31 acceptance checklist

Target: Foundry V13.351 / D&D5e 5.2.5. Baseline: dev.30.
Install the complete module ZIP; restart Foundry and hard-refresh both browsers.
Keep ZFT Narration Library and world assets intact. Disable standalone Canvas Notes.

## Automated validation

The existing and expanded Node tests exercise schema preservation, public payload
generation, GM-only mock canvas controls, context menu, editing/dragging/panning,
private preview vs shared Narrate request/state/render/close, and marker transition
suppression. They use mocked Foundry/DOM facilities and are not browser or actual
Foundry multi-client acceptance tests.

## Live checklist (pending)

| Check | Expected |
| --- | --- |
| Existing notes, pins, labels and hover | Existing private content, IDs, position, icons/title display mode remain intact. |
| Drag and pan | Pin remains fixed to scene coordinates; no lag or snap-back. |
| Double-click | Opens editor, Save and Cancel remain responsive. |
| Right-click | Four actions appear by the pin; menu stays in canvas bounds; outside click or Escape closes it. |
| Private-only note | Present and Preview disabled; Edit and Delete remain usable. |
| Public title only, no graphic | Save, then right-click Present to Players; title appears cinematically on GM and player, no image. |
| Public text only, no graphic | Public multiline text displayed, preserved on reload; configured fade works. |
| Title and lengthy public text | Scroll UI usable when needed; no private title/body exposed; no chat post. |
| Right-click Preview | Same public presentation on GM only; Close Preview does not alter player presentation. |
| Existing note with image | Same image-first layout and optional public text/audio, close on all clients. |
| Remove image | Presentation stays available if public text/title remains; otherwise becomes disabled. |
| Editor Present | Save succeeds before player reveal; errors preserve draft; Cancel available. |
| Right-click Delete | Cancel leaves note intact, confirmation deletes only target note. |
| No media/text, only audio | No public presentation enabled. |
| Player login | No note markers, menus, private note content or GM controls; receives only the published presentation. |
| Normal Cinematics regression | Existing Narrate preview/publish/close, camera and scene transitions remain functional. |

No storage migration is required. If reverting, close any active presentation
first, retain the world settings and companion media, reinstall dev.30, restart
and refresh. Older dev.30 preserves schema 2 but cannot reveal text-only notes;
a record containing only public fields may need a private title before editing
in the old version. Do not truncate or discard note records.

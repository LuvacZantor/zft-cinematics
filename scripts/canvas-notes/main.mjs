import {waitForNoteDialog} from "./editor-dialog.mjs";
import {freshState, freshLegacy, validateState, migrateLegacy, sceneNotes, changeState, visibilityMode, escapeHtml, point, normalizeDraft, safeMediaPath, buildPublicPresentation, hasPublicPresentation, IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_TITLE, MAX_BODY, MAX_PUBLIC_TITLE, MAX_CAPTION, TRANSITIONS} from "./model.mjs";

const ID = "zft-cinematics";
const VERSION = "0.2.0-dev.31";
const KEY = "canvasNotes";
const LEGACY_ID = "zft-canvas-notes";
const LEGACY_KEY = "notes";
const standaloneActive=()=>game.modules?.get(LEGACY_ID)?.active===true;
let initialized=false;
let presenter=null;
let previewer=null;
let closePreviewer=null;
const gm = () => Boolean(game.user?.isGM);
const currentScene = () => canvas.ready ? canvas.scene?.id : null;
const available=()=>gm() && !standaloneActive() && initialized;
const pickerImplementation=()=>foundry.applications.apps.FilePicker.implementation;
async function uploadGraphic(file) {
  if(!available())throw new Error("GM Canvas Notes access required.");
  if(!file || !Object.hasOwn(IMAGE_TYPES,file.type) || !file.size || file.size>MAX_IMAGE_BYTES)
    throw new Error("Select a PNG, JPEG, WebP or GIF up to 8 MB.");
  const worldId=game.world?.id;
  if(!worldId || !/^[a-zA-Z0-9_-]+$/.test(worldId))throw new Error("Cannot resolve the world image directory.");
  const base=`worlds/${worldId}/zft-cinematics`;
  const folder=`${base}/canvas-notes-images`;
  const Picker=pickerImplementation();
  for(const dir of [base,folder]) {
    try {await Picker.createDirectory("data",dir);}
    catch(error){try{await Picker.browse("data",dir);}catch{throw error;}}
  }
  const name=`note-${Date.now()}-${foundry.utils.randomID(8)}.${IMAGE_TYPES[file.type]}`;
  const upload=new File([file],name,{type:file.type});
  const result=await Picker.upload("data",folder,upload,{}, {notify:false});
  const path=safeMediaPath(result?.path);
  if(!path || !path.startsWith(folder+"/"))throw new Error("Foundry did not confirm the world image upload.");
  return path;
}
function openPicker(kind,onSelect) {
  const Picker=pickerImplementation();
  const picker=new Picker({type:kind,callback:path=>void onSelect(path)});
  return picker.render({force:true});
}
function isLibraryImage(path) {
  // The separate Narration Library's cleanup index cannot see notes in a
  // different world or another GM account. Copy its image, never delete it.
  try {return decodeURIComponent(path).startsWith("modules/zft-narration-library/assets/graphics/");}
  catch{return false;}
}
async function attachExistingGraphic(path) {
  const safe=safeMediaPath(path);
  if(!safe)throw new Error("Choose a valid local image file in Foundry.");
  if(!isLibraryImage(safe))return safe;
  const response=await fetch(safe,{credentials:"same-origin"});
  if(!response.ok)throw new Error("Could not read the selected Narration Library image.");
  const file=await response.blob();
  return uploadGraphic(file);
}
const report = error => {
  console.error("[ZFT] Canvas Notes:", error?.message ?? error);
  ui.notifications?.error("Canvas Notes: " + (error?.message ?? "Operation failed."));
};
class NotesStore {
  #queue = Promise.resolve();
  read() {
    if (!gm()) throw new Error("GM access required.");
    return validateState(game.settings.get(ID, KEY));
  }
  change(sceneId, operation) {
    const result = this.#queue.then(async () => {
      if (!gm()) throw new Error("GM access required.");
      if (operation.type !== "visibility" && sceneId !== currentScene())
        throw new Error("The scene changed. No note was modified.");
      const next = changeState(this.read(), sceneId, operation);
      await game.settings.set(ID, KEY, next);
    });
    this.#queue = result.catch(() => {});
    return result;
  }
}
const store = new NotesStore();
class CanvasNotes {
  root = null;
  markerLayer = null;
  tooltip = null;
  placement = null;
  board = null;
  sceneId = null;
  markers = new Map();
  hovering = null;
  editing = false;
  menu = null;
  menuEntry = null;
  noteActionBusy = false;
  drag = null;
  frame = null;
  abort = null;
  visible = true;
  showTitles = false;
  mount() {
    if (!available() || !currentScene()) return;
    const board = document.getElementById("board");
    if (!board) return;
    if (this.root?.isConnected && this.sceneId === currentScene() && this.board === board) {
      this.refresh();
      return;
    }
    this.unmount();
    this.board = board;
    this.sceneId = currentScene();
    this.abort = new AbortController();
    this.root = document.createElement("div");
    this.root.id = "zft-canvas-notes-overlay";
    // Share the board's stacking level so native windows and sidebar stay above it.
    const boardZ = getComputedStyle(board).zIndex;
    // Keep the overlay out of Foundry's layout even if a cached manifest
    // temporarily omits the module stylesheet during an update.
    Object.assign(this.root.style,{position:"fixed",pointerEvents:"none",overflow:"hidden",isolation:"isolate",
      zIndex:boardZ === "auto" ? "0" : boardZ});
    this.markerLayer = document.createElement("div");
    this.markerLayer.className = "zft-cn-markers";
    this.tooltip = document.createElement("div");
    this.tooltip.className = "zft-cn-tooltip";
    this.tooltip.setAttribute("role", "tooltip");
    this.tooltip.hidden = true;
    this.root.append(this.markerLayer, this.tooltip);
    board.after(this.root);
    window.addEventListener("resize", () => {this.closeMenu();this.schedulePosition();}, {signal: this.abort.signal});
    document.addEventListener("keydown", ev => {
      if (ev.key === "Escape" && this.menu) {
        ev.preventDefault();ev.stopImmediatePropagation();this.closeMenu(true);return;
      }
      if (ev.key === "Escape" && this.placement) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        this.cancelPlacement();
      }
    }, {capture: true, signal: this.abort.signal});
    document.addEventListener("pointerdown",ev=>{
      if(this.menu&&!this.menu.contains(ev.target))this.closeMenu();
    },{capture:true,signal:this.abort.signal});
    window.addEventListener("blur", () => {
      this.closeMenu();
      this.cancelDrag();
      this.hideTooltip();
    }, {signal: this.abort.signal});
    this.refresh();
  }
  unmount() {
    this.closeMenu();
    closePreviewer?.();
    this.cancelPlacement();
    this.cancelDrag();
    this.hideTooltip();
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
    this.abort?.abort();
    this.root?.remove();
    this.root = this.markerLayer = this.tooltip = this.board = null;
    this.sceneId = null;
    this.markers.clear();
  }
  refresh() {
    if (!available() || !this.root || this.sceneId !== currentScene()) return;
    try {
      const state = store.read();
      this.visible = state.visible;
      this.showTitles = visibilityMode(state)==="titles";
      this.closeMenu();
      this.hideTooltip();
      this.cancelDrag();
      this.markers.clear();
      this.markerLayer.replaceChildren();
      if (!state.visible) {
        this.cancelPlacement();
        return;
      }
      for (const note of sceneNotes(state, this.sceneId)) this.addMarker(note);
      this.position();
    } catch (error) {
      this.markers.clear();
      this.markerLayer.replaceChildren();
      report(error);
    }
  }
  addMarker(note) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "zft-cn-marker";
    button.setAttribute("aria-label", note.title ? `GM note: ${note.title}` : "GM note");
    button.setAttribute("aria-haspopup","menu");
    button.setAttribute("aria-expanded","false");
    const icon = document.createElement("i");
    icon.className = "fa-solid fa-note-sticky";
    icon.setAttribute("aria-hidden", "true");
    button.append(icon);
    if(note.image) {
      button.classList.add("zft-cn-has-image");
      const badge=document.createElement("i");
      badge.className="fa-solid fa-image zft-cn-image-badge";
      badge.setAttribute("aria-hidden","true");
      button.append(badge);
    }
    if(this.showTitles && note.title) {
      const label=document.createElement("span");
      label.className="zft-cn-marker-title";
      label.textContent=note.title;
      label.setAttribute("aria-hidden","true");
      button.append(label);
    }
    const entry = {note, button};
    this.markers.set(note.id, entry);
    this.markerLayer.append(button);
    button.addEventListener("pointerenter", () => { if (!this.placement && !this.drag && !this.editing && !this.menu) this.showTooltip(entry); });
    button.addEventListener("pointerleave", () => { if (this.hovering === entry) this.hideTooltip(); });
    button.addEventListener("focus", () => { if (!this.drag && !this.editing && !this.placement && !this.menu) this.showTooltip(entry); });
    button.addEventListener("blur", () => { if (this.hovering === entry) this.hideTooltip(); });
    button.addEventListener("dblclick", ev => {
      ev.preventDefault(); ev.stopPropagation();
      if (!this.drag && !this.placement) {this.closeMenu();void this.editor(entry.note);}
    });
    button.addEventListener("contextmenu", ev => {
      ev.preventDefault(); ev.stopPropagation();
      this.openMenu(entry,ev);
    });
    button.addEventListener("keydown", ev => {
      if (ev.key==="ContextMenu" || (ev.shiftKey && ev.key==="F10")) {
        ev.preventDefault();ev.stopPropagation();this.openMenu(entry);return;
      }
      if (["Enter", " ", "F2"].includes(ev.key)) {
        ev.preventDefault(); ev.stopPropagation();
        this.closeMenu();void this.editor(entry.note);
      }
    });
    button.addEventListener("pointerdown", ev => this.startDrag(ev, entry));
    button.addEventListener("pointermove", ev => this.moveDrag(ev));
    button.addEventListener("pointerup", ev => this.endDrag(ev));
    button.addEventListener("pointercancel", () => this.cancelDrag());
    button.addEventListener("lostpointercapture", () => { if (this.drag?.entry === entry) this.cancelDrag(); });
    button.addEventListener("click", ev => ev.stopPropagation());
  }
  openMenu(entry,event=null) {
    if(!available()||!this.root||!this.visible||this.editing||this.drag||this.placement||
      this.noteActionBusy||this.sceneId!==currentScene()||entry.button.hidden) return;
    this.closeMenu();this.hideTooltip();
    const sceneId=this.sceneId, note=entry.note;
    const menu=document.createElement("div");
    menu.className="zft-cn-context-menu";
    menu.setAttribute("role","menu");
    menu.setAttribute("aria-label",note.title?`GM note actions: ${note.title}`:"GM note actions");
    const heading=document.createElement("div");
    heading.className="zft-cn-menu-heading";
    heading.textContent=note.title||"GM Canvas Note";
    menu.append(heading);
    const canPresent=hasPublicPresentation(note);
    const items=[];
    const add=(action,label,icon,enabled=true)=>{
      const button=document.createElement("button");
      button.type="button";button.dataset.action=action;
      button.className=`zft-cn-menu-item zft-cn-menu-${action}`;
      button.setAttribute("role","menuitem");button.disabled=!enabled;
      if(!enabled)button.title=canPresent?"Cinematic engine unavailable.":"Add a public title, public text or image.";
      const symbol=document.createElement("i");symbol.className=`fa-solid ${icon}`;symbol.setAttribute("aria-hidden","true");
      const text=document.createElement("span");text.textContent=label;
      button.append(symbol,text);
      button.addEventListener("click",ev=>{
        ev.preventDefault();ev.stopPropagation();
        if(!button.disabled&&this.menu===menu)void this.runMenuAction(sceneId,note.id,action);
      });
      menu.append(button);items.push(button);
    };
    add("present","Present to Players","fa-film",canPresent&&typeof presenter==="function");
    add("preview","Preview (GM Only)","fa-eye",canPresent&&typeof previewer==="function");
    add("edit","Edit Note","fa-pen");
    add("delete","Delete Note","fa-trash");
    this.menu=menu;this.menuEntry=entry;
    entry.button.setAttribute("aria-expanded","true");
    this.root.append(menu);
    menu.addEventListener("pointerdown",ev=>ev.stopPropagation());
    menu.addEventListener("contextmenu",ev=>{ev.preventDefault();ev.stopPropagation();});
    const enabled=items.filter(item=>!item.disabled);
    menu.addEventListener("keydown",ev=>{
      if(!["ArrowDown","ArrowUp","Home","End","Tab"].includes(ev.key))return;
      ev.preventDefault();ev.stopPropagation();
      const index=enabled.indexOf(document.activeElement);
      const next=ev.key==="Home"?0:ev.key==="End"?enabled.length-1:
        (index+(ev.key==="ArrowUp"||(ev.key==="Tab"&&ev.shiftKey)?-1:1)+enabled.length)%enabled.length;
      enabled[next]?.focus();
    });
    // Clamp to the visible board rectangle, not the scene coordinates.
    const bounds=this.root.getBoundingClientRect(),marker=entry.button.getBoundingClientRect();
    const box=menu.getBoundingClientRect();
    const mouse=event&&Number.isFinite(event.clientX)&&Number.isFinite(event.clientY)&&(event.clientX!==0||event.clientY!==0);
    const x=(mouse?event.clientX:marker.right)-bounds.left;
    const y=(mouse?event.clientY:marker.bottom)-bounds.top;
    menu.style.left=Math.max(4,Math.min(x,bounds.width-box.width-4))+"px";
    menu.style.top=Math.max(4,Math.min(y,bounds.height-box.height-4))+"px";
    enabled[0]?.focus({preventScroll:true});
  }
  closeMenu(restoreFocus=false) {
    const entry=this.menuEntry;
    this.menu?.remove();this.menu=this.menuEntry=null;
    entry?.button.setAttribute("aria-expanded","false");
    if(restoreFocus&&entry?.button.isConnected)entry.button.focus({preventScroll:true});
  }
  async runMenuAction(sceneId,id,action) {
    this.closeMenu();
    if(!available()||this.noteActionBusy||this.editing||sceneId!==this.sceneId||sceneId!==currentScene())return;
    try {
      // Re-read the persisted record at execution time; never present an unsaved editor draft.
      const note=sceneNotes(store.read(),sceneId).find(item=>item.id===id);
      if(!note)throw new Error("The note no longer exists.");
      if(action==="edit"){await this.editor(note);return;}
      this.noteActionBusy=true;
      if(action==="delete")await this.deleteNote(note);
      else if(action==="present"||action==="preview")await this.presentSaved(note,sceneId,action);
    } catch(error){report(error);}
    finally{this.noteActionBusy=false;}
  }
  async presentSaved(note,sceneId,action="present") {
    if(!available()||sceneId!==currentScene())throw new Error("GM Canvas Notes is unavailable or the scene changed.");
    const fn=action==="preview"?previewer:presenter;
    if(typeof fn!=="function")throw new Error("Cinematic presentation is unavailable.");
    const request=buildPublicPresentation(note);
    if(action==="present")closePreviewer?.();
    const shown=await fn(request);
    if(shown!==true)ui.notifications?.warn("The cinematic "+(action==="preview"?"preview":"presentation")+" was not started. The note remains saved.");
  }
  schedulePosition() {
    if (!this.root || this.frame !== null) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      this.position();
    });
  }
  position() {
    if (!this.root || !this.board || this.sceneId !== currentScene()) return;
    const rect = this.board.getBoundingClientRect();
    if (!rect.width || !rect.height) { this.root.hidden = true; return; }
    this.root.hidden = false;
    Object.assign(this.root.style, {left: rect.left+"px", top: rect.top+"px", width: rect.width+"px", height: rect.height+"px"});
    for (const entry of this.markers.values()) {
      const pos = this.drag?.entry === entry && this.drag.moved && this.drag.position ? this.drag.position : entry.note;
      const screen = canvas.clientCoordinatesFromCanvas({x:pos.x,y:pos.y});
      const x = screen.x - rect.left, y = screen.y - rect.top;
      const onscreen = Number.isFinite(x) && Number.isFinite(y) && x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
      entry.button.hidden = !onscreen;
      if (onscreen) {
        entry.button.style.left = x+"px";
        entry.button.style.top = y+"px";
      } else if (this.hovering === entry) this.hideTooltip();
    }
    if (this.hovering) this.positionTooltip();
  }
  showTooltip(entry) {
    if (!this.tooltip || !this.visible || entry.button.hidden || this.menu) return;
    this.hovering = entry;
    this.tooltip.replaceChildren();
    if (entry.note.title) {
      const heading = document.createElement("strong");
      heading.textContent = entry.note.title;
      this.tooltip.append(heading);
    }
    if (entry.note.body) {
      const body = document.createElement("div");
      body.className = "zft-cn-tooltip-body";
      body.textContent = entry.note.body;
      this.tooltip.append(body);
    }
    if(entry.note.image) {
      const img=document.createElement("img");
      img.className="zft-cn-tooltip-image";
      img.alt="Attached illustration";
      img.addEventListener("load",()=>{if(this.hovering===entry)this.positionTooltip();});
      img.src=entry.note.image;
      this.tooltip.append(img);
    }
    this.tooltip.hidden = false;
    this.positionTooltip();
  }
  positionTooltip() {
    const entry = this.hovering;
    if (!entry || !this.tooltip || !this.root) return;
    const root = this.root.getBoundingClientRect();
    const marker = entry.button.getBoundingClientRect();
    const size = this.tooltip.getBoundingClientRect();
    const pad = 8;
    let x = marker.right - root.left + pad;
    if (x + size.width > root.width - pad) x = marker.left - root.left - size.width - pad;
    x = Math.max(pad, Math.min(x, root.width - size.width - pad));
    const y = Math.max(pad, Math.min(marker.top - root.top, root.height - size.height - pad));
    this.tooltip.style.left = x+"px";
    this.tooltip.style.top = y+"px";
  }
  hideTooltip() {
    this.hovering = null;
    if (this.tooltip) this.tooltip.hidden = true;
  }
  clientToScene(x,y) {
    return point(canvas.canvasCoordinatesFromClient({x,y}));
  }
  startDrag(ev, entry) {
    if (ev.button !== 0 || this.placement || this.editing || this.noteActionBusy || !gm()) return;
    this.closeMenu();
    ev.stopPropagation();
    this.drag = {
      entry, pointerId: ev.pointerId, startX:ev.clientX, startY:ev.clientY, moved:false,
      position: null, sceneId: this.sceneId
    };
    // Capture only this marker's gesture. The rest of the board is untouched.
    entry.button.setPointerCapture(ev.pointerId);
  }
  moveDrag(ev) {
    const drag = this.drag;
    if (!drag || drag.pointerId !== ev.pointerId) return;
    ev.stopPropagation();
    if (!drag.moved && Math.hypot(ev.clientX-drag.startX,ev.clientY-drag.startY) < 5) return;
    drag.moved = true;
    this.hideTooltip();
    drag.position = this.clientToScene(ev.clientX,ev.clientY);
    if (drag.position) this.position();
  }
  endDrag(ev) {
    const drag = this.drag;
    if (!drag || drag.pointerId !== ev.pointerId) return;
    ev.stopPropagation();
    this.drag = null;
    if (drag.entry.button.hasPointerCapture(ev.pointerId)) drag.entry.button.releasePointerCapture(ev.pointerId);
    if (drag.moved && drag.position) {
      drag.entry.button.blur();
      const rect = this.board?.getBoundingClientRect();
      if (rect && ev.clientX >= rect.left && ev.clientX <= rect.right && ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
        void this.commit(drag.sceneId, {type:"move",id:drag.entry.note.id,position:drag.position});
      } else this.position();
    }
  }
  cancelDrag() {
    const drag = this.drag;
    this.drag = null;
    if (drag?.entry.button.hasPointerCapture(drag.pointerId)) drag.entry.button.releasePointerCapture(drag.pointerId);
    if (drag?.moved) this.schedulePosition();
  }
  async commit(sceneId, operation) {
    try {
      await store.change(sceneId, operation);
      this.refresh();
      return true;
    } catch (error) {
      this.refresh();
      report(error);
      return false;
    }
  }
  async toggle() {
    if (!available()) return;
    if (!this.root) this.mount();
    if (await this.commit(null,{type:"visibility"})) {
      const mode=visibilityMode(store.read());
      ui.notifications?.info({"icons":"GM canvas notes: icons only.","titles":"GM canvas notes: icons and titles.","hidden":"GM canvas notes hidden."}[mode]);
    }
  }
  async startPlacement(note = null) {
    if (!available()) return;
    if (!this.root) this.mount();
    if (!this.root || !this.sceneId) { ui.notifications?.warn("Open a canvas scene first."); return; }
    if (this.placement) { this.cancelPlacement(); return; }
    this.closeMenu();
    if(this.editing&&!note || this.noteActionBusy)return;
    const expectedScene = this.sceneId;
    if (!this.visible && !(await this.commit(null,{type:"visibility"}))) return;
    if (this.sceneId !== expectedScene || this.sceneId !== currentScene() || !this.root) return;
    this.hideTooltip();
    this.cancelDrag();
    const sceneId = this.sceneId;
    const target = document.createElement("div");
    target.className = "zft-cn-placement";
    target.setAttribute("aria-label", "Place GM canvas note");
    this.placement = target;
    this.root.append(target);
    target.addEventListener("contextmenu", ev => { ev.preventDefault(); ev.stopPropagation(); this.cancelPlacement(); });
    target.addEventListener("pointerdown", ev => ev.stopPropagation());
    target.addEventListener("click", ev => {
      if (ev.button !== 0) return;
      ev.preventDefault(); ev.stopPropagation();
      const pos = this.clientToScene(ev.clientX, ev.clientY);
      this.cancelPlacement();
      if (!pos || sceneId !== currentScene()) return;
      if (note) void this.commit(sceneId,{type:"move",id:note.id,position:pos});
      else void this.editor(null,pos);
    });
    ui.notifications?.info(note ? "Click the new position. Escape or right-click to cancel." : "Click a map location for the note. Escape or right-click to cancel.");
  }
  cancelPlacement() {
    this.placement?.remove();
    this.placement = null;
  }
  async editor(note, position = null) {
    if (!available() || this.editing || this.noteActionBusy || !this.sceneId || this.sceneId !== currentScene()) return;
    this.closeMenu();
    this.editing = true;
    this.hideTooltip();
    const sceneId = this.sceneId;
    try {
      const dialog = foundry.applications.api.DialogV2;
      let image=note?.image??"",audioPath=note?.audioPath??"",pending=false,closed=false,saving=false;
      let syncButtons=()=>{};
      const showValidation=(app,message)=>{
        const error=app.element.querySelector("[data-zft-cn-validation]");
        if(error){error.textContent=message;error.hidden=!message;}
        if(message)ui.notifications?.warn(message);
      };
      const captureDraft=(app,type)=>{
        const root=app.element.querySelector("[data-zft-cn-editor]");
        if(!root)throw new Error("The note editor is unavailable.");
        const value=name=>root.querySelector(`[name="${name}"]`)?.value??"";
        const draft=normalizeDraft({title:value("title"),body:value("body"),image,
          publicTitle:value("publicTitle"),publicCaption:value("publicCaption"),
          transition:value("transition"),audioPath});
        if(type==="present"&&!hasPublicPresentation(draft))throw new Error("Enter a public title or public text, or attach an image before presenting.");
        return draft;
      };
      const handleAction=async(type,app)=>{
        if(type==="cancel")return {close:true,value:"cancel"};
        if(type==="move"||type==="delete")return {close:true,value:type};
        if(pending)throw new Error("Wait for the image upload to finish, or cancel.");
        if(sceneId!==currentScene())throw new Error("The scene changed. Cancel this editor; no note was modified.");
        if(!available())throw new Error("GM Canvas Notes is unavailable.");
        const draft=captureDraft(app,type);
        showValidation(app,"");
        const operation = note ? {type:"edit",id:note.id,draft} : {
          type:"create",id:foundry.utils.randomID(),position,draft
        };
        saving=true;syncButtons();
        try {
          if(!await this.commit(sceneId,operation))throw new Error("The note was not saved. Your edits remain here; retry or cancel.");
          return {close:true,value:{type,...draft}};
        } finally {saving=false;if(!closed)syncButtons();}
      };
      const buttons=[
        {action:"save",label:"Save",icon:"fa-solid fa-check",default:true},
        {action:"present",label:"Present to Players",icon:"fa-solid fa-film",class:"zft-cn-present",disabled:!hasPublicPresentation(note)},
        ...(note ? [
          {action:"move",label:"Move",icon:"fa-solid fa-arrows-up-down-left-right"},
          {action:"delete",label:"Delete",icon:"fa-solid fa-trash",class:"zft-cn-danger"}
        ] : []),
        {action:"cancel",label:"Cancel"}
      ];
      const result=await waitForNoteDialog(dialog,{
        window:{title:note?"Edit GM Canvas Note":"New GM Canvas Note"},
        classes:["zft-canvas-notes-dialog"],
        position:{width:570},
        content:`<div class="zft-cn-fields" data-zft-cn-editor>
          <label>GM Title (optional)<input name="title" maxlength="${MAX_TITLE}" type="text" value="${escapeHtml(note?.title)}" placeholder="L12 — Chamber"></label>
          <label>GM Note<textarea name="body" maxlength="${MAX_BODY}" rows="5" placeholder="What should you know about this room?">${escapeHtml(note?.body)}</textarea></label>
          <section class="zft-cn-image-section">
            <label>Attached Image</label>
            <div class="zft-cn-image-preview" data-zft-cn-preview>
              <img data-zft-cn-image alt="GM-only image preview" ${image?'src="'+escapeHtml(image)+'"':'hidden'}>
              <span data-zft-cn-placeholder ${image?"hidden":""}>Paste, upload or browse for an illustration.</span>
            </div>
            <div class="zft-cn-media-actions">
              <button type="button" data-zft-cn-upload><i class="fa-solid fa-upload"></i> Upload</button>
              <button type="button" data-zft-cn-browse><i class="fa-solid fa-folder-open"></i> Browse</button>
              <button type="button" data-zft-cn-clear><i class="fa-solid fa-xmark"></i> Remove</button>
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-zft-cn-file hidden>
            </div>
            <span data-zft-cn-status role="status">Ctrl+V to paste an image.</span>
          </section>
          <details class="zft-cn-public" ${note?.publicTitle||note?.publicCaption||note?.audioPath?"open":""}>
            <summary>Player Presentation Options</summary>
            <label>Public Title (optional)<input name="publicTitle" maxlength="${MAX_PUBLIC_TITLE}" value="${escapeHtml(note?.publicTitle)}" placeholder="Title players may see"></label>
            <label>Public Text / Caption (optional · 6,000 characters max)<textarea name="publicCaption" maxlength="${MAX_CAPTION}" rows="4">${escapeHtml(note?.publicCaption)}</textarea></label>
            <label>Transition<select name="transition">${TRANSITIONS.map(t=>`<option value="${t}" ${(note?.transition??"fade-both")===t?"selected":""}>${{"fade-both":"Fade In / Out","fade-black":"Fade Through Black","dissolve":"Dissolve"}[t]}</option>`).join("")}</select></label>
            <label>Soundtrack (optional)<input data-zft-cn-audio readonly value="${escapeHtml(audioPath)}" placeholder="None"></label>
            <div class="zft-cn-media-actions"><button type="button" data-zft-cn-audio-browse>Browse Audio</button><button type="button" data-zft-cn-audio-clear>Clear Audio</button></div>
          </details>
          <p>Present an image, public title, public text, or any combination. GM title and note are never included. Save text edits before moving.</p>
          <p class="zft-cn-validation" data-zft-cn-validation role="alert" hidden></p>
        </div>`,
        buttons
      },{
        action:handleAction,
        close:()=>{closed=true;},
        error:(error,app)=>showValidation(app,error?.message??"The note could not be saved."),
        render:app=>{
          const root=app.element.querySelector("[data-zft-cn-editor]");
          if(!root||root.dataset.zftBound)return;
          root.dataset.zftBound="true";
          const q=selector=>root.querySelector(selector);
          const preview=q("[data-zft-cn-image]"),placeholder=q("[data-zft-cn-placeholder]");
          const status=q("[data-zft-cn-status]"),fileInput=q("[data-zft-cn-file]");
          const publicAudio=q("[data-zft-cn-audio]");
          const setStatus=(text)=>{if(status)status.textContent=text;};
          const updateButtons=()=>{
            const save=app.element.querySelector('[data-action="save"]');
            const present=app.element.querySelector('[data-action="present"]');
            if(save)save.disabled=pending||saving;
            if(present)present.disabled=pending||saving||!hasPublicPresentation({image,
              publicTitle:q('[name="publicTitle"]')?.value,publicCaption:q('[name="publicCaption"]')?.value});
            for(const action of ["move","delete","cancel"]) {
              const button=app.element.querySelector(`[data-action="${action}"]`);
              if(button)button.disabled=saving;
            }
            for(const selector of ["[data-zft-cn-upload]","[data-zft-cn-browse]","[data-zft-cn-clear]","[data-zft-cn-audio-browse]","[data-zft-cn-audio-clear]"])
              if(q(selector))q(selector).disabled=pending||saving;
          };
          syncButtons=updateButtons;
          for(const name of ["publicTitle","publicCaption"])
            q(`[name="${name}"]`)?.addEventListener("input",updateButtons);
          const updateImage=path=>{
            image=path;
            if(image){preview.src=image;preview.hidden=false;}
            else{preview.removeAttribute("src");preview.hidden=true;}
            placeholder.hidden=Boolean(image);
            updateButtons();
          };
          const attach=async(task)=>{
            if(pending||closed||saving)return;
            pending=true;updateButtons();setStatus("Preparing image…");
            try {
              const path=await task();
              if(!closed&&this.sceneId===sceneId){updateImage(path);setStatus("Image attached. Save to retain it.");}
            } catch(error){if(!closed){setStatus(error.message);report(error);}}
            finally{pending=false;if(!closed)updateButtons();}
          };
          q("[data-zft-cn-upload]")?.addEventListener("click",()=>fileInput.click());
          fileInput?.addEventListener("change",()=>{const file=fileInput.files?.[0];fileInput.value="";if(file)void attach(()=>uploadGraphic(file));});
          root.addEventListener("paste",ev=>{
            const file=Array.from(ev.clipboardData?.files??[]).find(f=>Object.hasOwn(IMAGE_TYPES,f.type));
            if(file){ev.preventDefault();void attach(()=>uploadGraphic(file));}
          });
          const imageSection=root.querySelector(".zft-cn-image-section");
          imageSection?.addEventListener("dragover",ev=>{if(ev.dataTransfer?.types?.includes("Files"))ev.preventDefault();});
          imageSection?.addEventListener("drop",ev=>{
            const file=Array.from(ev.dataTransfer?.files??[]).find(f=>Object.hasOwn(IMAGE_TYPES,f.type));
            if(file){ev.preventDefault();void attach(()=>uploadGraphic(file));}
          });
          q("[data-zft-cn-browse]")?.addEventListener("click",()=>void Promise.resolve().then(()=>openPicker("image",path=>attach(()=>attachExistingGraphic(path)))).catch(report));
          q("[data-zft-cn-clear]")?.addEventListener("click",()=>{if(!pending&&!saving){updateImage("");setStatus("Image removed from note; server file retained.");}});
          q("[data-zft-cn-audio-browse]")?.addEventListener("click",()=>void Promise.resolve().then(()=>openPicker("audio",path=>{
            if(closed||saving)return;
            const safe=safeMediaPath(path,"audio");
            if(!safe){ui.notifications?.warn("Choose a local MP3, OGG or WAV file.");return;}
            audioPath=safe;publicAudio.value=safe;
          })).catch(report));
          q("[data-zft-cn-audio-clear]")?.addEventListener("click",()=>{if(!saving){audioPath="";publicAudio.value="";}});
          updateButtons();
        }
      });
      closed=true;
      if (!result || result === "cancel") return;
      if (sceneId !== currentScene()) { ui.notifications?.warn("Scene changed; note not modified."); return; }
      if (result === "delete" && note) { await this.deleteNote(note); return; }
      if (result === "move" && note) { await this.startPlacement(note); return; }
      if (!["save","present"].includes(result.type)) return;
      // A valid result has already been saved while the dialog was open.
      // Do not write a second copy after closing.
      const draft=normalizeDraft(result);
      if(result.type==="present"&&sceneId===currentScene()) {
        await this.presentSaved(draft,sceneId);
      }
    } catch (error) { report(error); }
    finally { this.editing = false; }
  }
  async deleteNote(note) {
    if (!gm() || !this.sceneId) return;
    const sceneId = this.sceneId;
    this.hideTooltip();
    try {
      const confirmed = await foundry.applications.api.DialogV2.confirm({
        window:{title:"Delete GM Canvas Note?"},
        content:`<p>Delete ${escapeHtml(note.title || "this note")}? This cannot be undone.</p>`,
        rejectClose:false
      });
      if (confirmed === true) await this.commit(sceneId,{type:"delete",id:note.id});
    } catch(error) { report(error); }
  }
}
const controller = new CanvasNotes();
export function registerCanvasNotes() {
  game.settings.register(ID,KEY,{
    name:"Private cinematic canvas notes",scope:"user",config:false,type:Object,default:freshState(),
    onChange:()=>{if(available())controller.refresh();}
  });
  // Register the old key read-only when the standalone module is disabled.
  // Its persisted setting remains on disk, unchanged, as rollback evidence.
  if(!standaloneActive()&&!game.settings.settings?.has(`${LEGACY_ID}.${LEGACY_KEY}`))
    game.settings.register(LEGACY_ID,LEGACY_KEY,{name:"Legacy private Canvas Notes",scope:"user",config:false,type:Object,default:freshLegacy()});
  Hooks.on("getSceneControlButtons", controls => {
    if (!gm() || standaloneActive() || !controls.tokens?.tools) return;
    const tools = controls.tokens.tools;
    const order = Math.max(-1,...Object.values(tools).map(tool => Number.isFinite(tool.order) ? tool.order : 0))+1;
    tools.zftCanvasNotesCreate = {
      name:"zftCanvasNotesCreate",title:"Cinematics: Create GM Canvas Note",icon:"fa-solid fa-note-sticky",
      order,button:true,visible:true,onChange:() => {
        if(!initialized){ui.notifications?.warn("Canvas Notes is initializing or migration failed. See console.");return;}
        void controller.startPlacement();
      }
    };
    tools.zftCanvasNotesToggle = {
      name:"zftCanvasNotesToggle",title:"Cinematics: Cycle GM Canvas Notes (Icons / Titles / Hidden)",icon:"fa-solid fa-eye",
      order:order+1,button:true,visible:true,onChange:()=>void controller.toggle()
    };
  });
  Hooks.on("canvasReady",()=>{if(available())controller.mount();});
  Hooks.on("canvasTearDown",()=>controller.unmount());
  Hooks.on("canvasPan",()=>{if(available()){controller.closeMenu();controller.schedulePosition();}});
}
export async function initializeCanvasNotes(presentFn,previewFn,closePreviewFn) {
  presenter=presentFn;previewer=previewFn;closePreviewer=closePreviewFn;
  if(!gm())return;
  if(standaloneActive()) {
    ui.notifications?.warn("Cinematics includes Canvas Notes. Disable standalone ZFT Canvas Notes and reload to import your notes.");
    console.warn("[ZFT] Canvas Notes: standalone module active; integrated notes disabled to prevent duplicates.");
    return;
  }
  try {
    const current=store.read();
    if(!current.legacyImported){
      const legacy=game.settings.get(LEGACY_ID,LEGACY_KEY);
      const next=migrateLegacy(current,legacy);
      await game.settings.set(ID,KEY,next);
      console.info("[ZFT] Canvas Notes: legacy notes imported (original retained).",{
        scenes:Object.keys(next.scenes).length,
        notes:Object.values(next.scenes).reduce((sum,notes)=>sum+notes.length,0)
      });
    }
    initialized=true;
    if(canvas.ready)controller.mount();
    console.info(`[ZFT] Canvas Notes integrated into Cinematics ${VERSION} ready (GM-only, user-scoped).`);
  }catch(error){initialized=false;report(error);}
}

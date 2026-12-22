export const SCHEMA = 2;
export const LEGACY_SCHEMA = 1;
export const MAX_TITLE = 100;
export const MAX_BODY = 6000;
export const MAX_PUBLIC_TITLE = 120;
export const MAX_CAPTION = 6000;
export const VISIBILITY_MODES = Object.freeze(["icons","titles","hidden"]);
export const IMAGE_TYPES = Object.freeze({"image/png":"png","image/jpeg":"jpg","image/webp":"webp","image/gif":"gif"});
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const TRANSITIONS = Object.freeze(["fade-both","fade-black","dissolve"]);
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const safeId = value => typeof value === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(value)
  && !["__proto__", "constructor", "prototype"].includes(value);
export const point = value => value && Number.isFinite(value.x) && Number.isFinite(value.y)
  ? {x: Math.round(value.x), y: Math.round(value.y)} : null;
export const freshState = () => ({schema: SCHEMA, legacyImported: false, visible: true, showTitles: false, scenes: {}});
export const freshLegacy = () => ({schema: LEGACY_SCHEMA, visible: true, scenes: {}});
export function safeMediaPath(input,kind="image") {
  const path=String(input??"").trim();
  if(!path || path.length>1000 || path.startsWith("/") || path.startsWith("\\")
    || /[\\\x00-\x1f<>"'`]/.test(path) || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(path))return "";
  let decoded;try{decoded=decodeURIComponent(path);}catch{return "";}
  if(decoded.startsWith("/") || decoded.startsWith("\\")
    || /[\\\x00-\x1f<>"'`]/.test(decoded) || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(decoded)
    || decoded.split("/").some(part=>part===".."||part==="."))return "";
  const extension=kind==="audio"?/\.(mp3|ogg|wav)$/i:/\.(png|jpe?g|webp|gif)$/i;
  return extension.test(decoded)?path:"";
}
export function validateState(state, {legacy=false}={}) {
  if (!object(state) || state.schema !== (legacy?LEGACY_SCHEMA:SCHEMA) || typeof state.visible !== "boolean" || !object(state.scenes)
      || (!legacy && (typeof state.legacyImported!=="boolean" || (state.showTitles!==undefined && typeof state.showTitles!=="boolean"))))
    throw new Error("Unsupported or invalid note storage. Existing data was not overwritten.");
  for (const [sceneId, notes] of Object.entries(state.scenes)) {
    if (!safeId(sceneId) || !Array.isArray(notes)) throw new Error("Invalid scene note records.");
    const ids = new Set();
    for (const note of notes) {
      if (!object(note) || !safeId(note.id) || ids.has(note.id) || !point(note)
        || typeof note.title !== "string" || typeof note.body !== "string"
        || note.title.length > MAX_TITLE || note.body.length > MAX_BODY)
        throw new Error("Invalid note record; existing data was preserved.");
      if (!legacy) {
        if (note.image !== undefined && (typeof note.image !== "string" || (note.image && safeMediaPath(note.image)!==note.image)))
          throw new Error("Invalid image path in saved note.");
        if (note.audioPath !== undefined && (typeof note.audioPath!=="string" || (note.audioPath&&safeMediaPath(note.audioPath,"audio")!==note.audioPath)))
          throw new Error("Invalid soundtrack path in saved note.");
        for(const [name,max] of [["publicTitle",MAX_PUBLIC_TITLE],["publicCaption",MAX_CAPTION]]) {
          if(note[name]!==undefined && (typeof note[name]!=="string" || note[name].length>max))throw new Error("Invalid public note text.");
        }
        if(note.transition!==undefined && !TRANSITIONS.includes(note.transition))throw new Error("Invalid note transition.");
      }
      ids.add(note.id);
    }
  }
  return state;
}
// Existing dev.28 state has no showTitles field. Keep its visible boolean and
// interpret it without rewriting any notes or re-running legacy migration.
export function visibilityMode(state) {
  return state.visible===false ? "hidden" : state.showTitles===true ? "titles" : "icons";
}
export function sceneNotes(state, sceneId) {
  return safeId(sceneId) && Object.hasOwn(state.scenes, sceneId) ? state.scenes[sceneId] : [];
}
export function migrateLegacy(current, legacy) {
  validateState(current);
  if(current.legacyImported)return structuredClone(current);
  validateState(legacy,{legacy:true});
  const next=structuredClone(current);
  const hadNotes=Object.values(next.scenes).some(notes=>notes.length);
  if(!hadNotes)next.visible=legacy.visible;
  for(const [sceneId,notes] of Object.entries(legacy.scenes)) {
    const currentNotes=sceneNotes(next,sceneId);
    const existing=new Set(currentNotes.map(note=>note.id));
    next.scenes[sceneId]=[...currentNotes,...notes.filter(note=>!existing.has(note.id)).map(note=>({
      id:note.id,x:note.x,y:note.y,title:note.title,body:note.body
    }))];
  }
  next.legacyImported=true;
  return validateState(next);
}
export function normalizeDraft(draft) {
  const title = typeof draft?.title === "string" ? draft.title.trim() : "";
  const body = typeof draft?.body === "string" ? draft.body.trim() : "";
  const publicTitle=String(draft?.publicTitle??"").trim();
  const publicCaption=String(draft?.publicCaption??"").trim();
  const image=String(draft?.image??"").trim();
  const audioPath=String(draft?.audioPath??"").trim();
  for(const [label,value,limit] of [["GM title",title,MAX_TITLE],["GM note",body,MAX_BODY],
      ["Public title",publicTitle,MAX_PUBLIC_TITLE],["Public caption",publicCaption,MAX_CAPTION]]) {
    if(value.length>limit)throw new Error(`${label} is ${value.length.toLocaleString("en-US")} characters; the limit is ${limit.toLocaleString("en-US")}.`);
  }
  if(image && !safeMediaPath(image))throw new Error("Select a valid local PNG, JPEG, WebP or GIF image.");
  if(audioPath && !safeMediaPath(audioPath,"audio"))throw new Error("Select a valid local MP3, OGG or WAV soundtrack.");
  if(!title && !body && !image && !publicTitle && !publicCaption)throw new Error("Enter GM or public text, or attach an image.");
  const transition=TRANSITIONS.includes(draft?.transition)?draft.transition:"fade-both";
  return {title,body,image,publicTitle,publicCaption,audioPath,transition};
}
export function changeState(original, sceneId, operation) {
  validateState(original);
  if(!original.legacyImported)throw new Error("Canvas Notes initialization has not completed.");
  const state = structuredClone(original);
  if (operation.type === "visibility") {
    const current=visibilityMode(state);
    const mode = VISIBILITY_MODES[(VISIBILITY_MODES.indexOf(current)+1)%VISIBILITY_MODES.length];
    state.visible=mode!=="hidden";
    state.showTitles=mode==="titles";
    return validateState(state);
  }
  if (!safeId(sceneId) || !safeId(operation.id)) throw new Error("Invalid scene or note ID.");
  const notes = sceneNotes(state, sceneId);
  const index = notes.findIndex(n => n.id === operation.id);
  if (operation.type === "create") {
    if (index !== -1) throw new Error("Note ID already exists.");
    const pos = point(operation.position);
    if (!pos) throw new Error("Invalid note position.");
    const draft = normalizeDraft(operation.draft);
    state.scenes[sceneId] = [...notes, {id: operation.id, ...pos, ...draft}];
  } else {
    if (index === -1) throw new Error("The note no longer exists.");
    if (operation.type === "edit") notes[index] = {...notes[index], ...normalizeDraft({...notes[index],...operation.draft})};
    else if (operation.type === "move") {
      const pos = point(operation.position);
      if (!pos) throw new Error("Invalid note position.");
      notes[index] = {...notes[index], ...pos};
    } else if (operation.type === "delete") notes.splice(index, 1);
    else throw new Error("Unknown note operation.");
    if (!notes.length) delete state.scenes[sceneId];
  }
  return validateState(state);
}
export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[char]);
}
/** A soundtrack by itself is not a visual presentation; never fall back to private text. */
export function hasPublicPresentation(note) {
  return Boolean(safeMediaPath(note?.image) || String(note?.publicTitle??"").trim() || String(note?.publicCaption??"").trim());
}
/** Build a strict public allowlist. No private note title, text, ID or coordinates are copied. */
export function buildPublicPresentation(note) {
  const image=safeMediaPath(note?.image);
  if(!hasPublicPresentation(note))throw new Error("Enter a public title or public text, or attach an image before presenting.");
  const publicTitle=String(note?.publicTitle??"").trim().slice(0,MAX_PUBLIC_TITLE);
  const publicCaption=String(note?.publicCaption??"").trim().slice(0,MAX_CAPTION);
  const audioPath=safeMediaPath(note?.audioPath,"audio");
  const transition=TRANSITIONS.includes(note?.transition)?note.transition:"fade-both";
  // The existing Narrate HTML sanitizer accepts this image class and removes unsafe attributes.
  const imageHtml=image?`<img class="zft-narration-image zft-narration-image-100 zft-narration-image-center" src="${escapeHtml(image)}" alt="Illustration">`:"";
  const captionHtml=publicCaption?`<p>${escapeHtml(publicCaption).replace(/\r?\n/g,"<br>")}</p>`:"";
  return {
    type:"title",...(image?{canvasImage:true}:{canvasText:true,message:publicCaption}),title:publicTitle,
    messageHtml:imageHtml+captionHtml,
    duration:0,postChat:false,transition,transitionDuration:1,
    appearance:{textColor:"#f4efe4",cardColor:"#090a0d",texture:"",darkness:0,tint:"#000000",backdropColor:"#000000",backdropOpacity:96},
    audio:{path:audioPath,loop:true,volume:50,fade:true,fadeDuration:1,start:"publish"}
  };
}

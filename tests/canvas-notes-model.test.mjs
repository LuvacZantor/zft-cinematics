import test from "node:test";
import assert from "node:assert/strict";
import {freshState, validateState, sceneNotes, changeState, normalizeDraft, escapeHtml, point, freshLegacy, migrateLegacy, safeMediaPath, buildPublicPresentation, hasPublicPresentation, visibilityMode, MAX_CAPTION} from "../scripts/canvas-notes/model.mjs";
const start=()=>migrateLegacy(freshState(),freshLegacy());
const withoutMedia=({id,x,y,title,body})=>({id,x,y,title,body});
const create = (id="n1",title="L12",body="Hostile construct") => ({
  type:"create", id, position:{x:12.3,y:45.7}, draft:{title,body}
});
test("initial state and create preserve input", () => {
  const s = start(), next = changeState(s,"s1",create());
  assert.deepEqual(s,start());
  assert.deepEqual(sceneNotes(next,"s1").map(withoutMedia),[{id:"n1",x:12,y:46,title:"L12",body:"Hostile construct"}]);
});
test("scene isolation and multiple notes", () => {
  let s = changeState(start(),"s1",create());
  s = changeState(s,"s2",create());
  s = changeState(s,"s1",create("n2"));
  assert.equal(sceneNotes(s,"s1").length,2);
  assert.equal(sceneNotes(s,"s2").length,1);
  assert.deepEqual(sceneNotes(s,"s3"),[]);
});
test("edit, move, visibility and delete affect only selected note", () => {
  let s = changeState(start(),"s1",create());
  s = changeState(s,"s1",create("n2"));
  s = changeState(s,"s1",{type:"edit",id:"n1",draft:{title:"New",body:"<b>plain</b>"}});
  s = changeState(s,"s1",{type:"move",id:"n1",position:{x:77,y:98}});
  const before = s.scenes.s1[1];
  assert.deepEqual(withoutMedia(s.scenes.s1[0]),{id:"n1",x:77,y:98,title:"New",body:"<b>plain</b>"});
  s = changeState(s,null,{type:"visibility"});
  assert.equal(visibilityMode(s),"titles");
  s = changeState(s,null,{type:"visibility"});
  assert.equal(s.visible,false);
  s = changeState(s,"s1",{type:"delete",id:"n1"});
  assert.deepEqual(s.scenes.s1,[before]);
  s = changeState(s,"s1",{type:"delete",id:"n2"});
  assert.deepEqual(s.scenes,{});
});
test("invalid storage never replaced", () => {
  const state = {schema:2,visible:true,scenes:{}};
  assert.throws(()=>changeState(state,"s1",create()),/Unsupported/);
  assert.equal(state.schema,2);
  assert.throws(()=>validateState({schema:1,visible:true,scenes:{s1:[{id:"bad"}]}}));
});
test("reject invalid IDs, empty/oversize text, positions, missing/duplicate records", () => {
  assert.throws(()=>changeState(freshState(),"__proto__",create()));
  assert.throws(()=>changeState(start(),"s1",create("__proto__")));
  assert.throws(()=>normalizeDraft({title:"",body:"  "}));
  assert.throws(()=>normalizeDraft({title:"x".repeat(101)}));
  assert.throws(()=>normalizeDraft({body:"x".repeat(6001)}));
  assert.equal(point({x:NaN,y:2}),null);
  assert.throws(()=>changeState(start(),"s1",{...create(),position:{x:Infinity,y:1}}));
  const state = changeState(start(),"s1",create());
  assert.throws(()=>changeState(state,"s1",create()));
  assert.throws(()=>changeState(state,"s1",{type:"delete",id:"other"}));
});
test("serialize state and HTML safely", () => {
  const s = changeState(start(),"s1",create("n1","<secret>",'"><img src=x>\nHello & goodbye'));
  assert.deepEqual(validateState(JSON.parse(JSON.stringify(s))),s);
  assert.equal(escapeHtml('<script>"&\'text'),"&lt;script&gt;&quot;&amp;&#39;text");
  assert.equal(s.scenes.s1[0].body,'"><img src=x>\nHello & goodbye');
});
test("copy-once legacy migration preserves original records, position, visibility",()=>{
  const legacy={schema:1,visible:false,scenes:{s1:[{id:"n1",x:42,y:33,title:"Private",body:"Room secret"}]}};
  const original=structuredClone(legacy);
  let next=migrateLegacy(freshState(),legacy);
  assert.equal(next.visible,false);
  assert.equal(next.legacyImported,true);
  assert.deepEqual(next.scenes,legacy.scenes);
  next=changeState(next,"s1",{type:"edit",id:"n1",draft:{title:"Changed"}});
  assert.deepEqual(migrateLegacy(next,legacy),next);
  assert.deepEqual(legacy,original);
  assert.throws(()=>migrateLegacy(freshState(),{schema:1,scenes:{}}),/Unsupported/);
});
test("presentation contains only explicitly public fields",()=>{
  const draft={title:"SECRET-GM-TITLE",body:"SECRET-GM-NOTE",id:"private-id",x:66,y:22,
    image:"worlds/test/room%20art.webp",publicTitle:"Public Room",publicCaption:"<script>public & text</script>",
    audioPath:"sounds/score.ogg",transition:"dissolve"};
  const pub=buildPublicPresentation(draft),serialized=JSON.stringify(pub);
  for(const forbidden of [draft.title,draft.body,draft.id,"<script>"])assert.ok(!serialized.includes(forbidden));
  assert.equal(pub.title,"Public Room");
  assert.equal(pub.duration,0);
  assert.equal(pub.postChat,false);
  assert.equal(pub.canvasImage,true);
  assert.equal(pub.transition,"dissolve");
  assert.equal(pub.audio.path,draft.audioPath);
  assert.ok(pub.messageHtml.includes("&lt;script&gt;public &amp; text"));
  assert.ok(pub.messageHtml.includes(draft.image));
  assert.throws(()=>buildPublicPresentation({title:"private"}));
});
test("media validation, image-only note, edit preserves attachment",()=>{
  for(const invalid of ["https://example.com/image.jpg","../secret.png","foo/%2e%2e/secret.png","file:///test.jpg","//remote/a.png","a.svg","a.png?x","a%22.png"])assert.equal(safeMediaPath(invalid),"",invalid);
  assert.equal(safeMediaPath("worlds/my-world/dungeon%20art.jpg"),"worlds/my-world/dungeon%20art.jpg");
  assert.equal(safeMediaPath("music/theme.ogg","audio"),"music/theme.ogg");
  let next=changeState(start(),"s1",{type:"create",id:"img",position:{x:1,y:2},draft:{image:"assets/test.webp"}});
  assert.equal(next.scenes.s1[0].image,"assets/test.webp");
  next=changeState(next,"s1",{type:"edit",id:"img",draft:{body:"private"}});
  assert.equal(next.scenes.s1[0].image,"assets/test.webp");
  assert.throws(()=>changeState(next,"s1",{type:"edit",id:"img",draft:{image:"../unsafe.jpg"}}));
});

test("dev.28 states migrate in place to three persistent display modes without changing notes",()=>{
  const before={schema:2,legacyImported:true,visible:true,scenes:{s1:[{id:"note",x:12,y:34,title:"L1",body:"private",image:"worlds/test/art.webp",publicCaption:"existing"}]}};
  const original=structuredClone(before);
  assert.equal(visibilityMode(validateState(before)),"icons");
  let s=changeState(before,null,{type:"visibility"});
  assert.equal(visibilityMode(s),"titles");assert.equal(s.visible,true);assert.equal(s.showTitles,true);
  s=JSON.parse(JSON.stringify(s));assert.equal(visibilityMode(validateState(s)),"titles");
  s=changeState(s,null,{type:"visibility"});assert.equal(visibilityMode(s),"hidden");assert.equal(s.visible,false);
  s=changeState(s,null,{type:"visibility"});assert.equal(visibilityMode(s),"icons");
  assert.deepEqual(s.scenes,original.scenes);assert.deepEqual(before,original);
  assert.equal(visibilityMode({...original,visible:false}),"hidden");
});
test("caption allows 6000 characters and field-specific overflow rejects without truncating",()=>{
  const caption="&".repeat(MAX_CAPTION);
  const draft=normalizeDraft({title:"L1",image:"assets/room.webp",publicCaption:caption});
  assert.equal(draft.publicCaption,caption);
  const published=buildPublicPresentation(draft);
  assert.ok(published.messageHtml.includes("&amp;".repeat(MAX_CAPTION)));
  assert.ok(published.messageHtml.length<60000);
  assert.throws(()=>normalizeDraft({...draft,publicCaption:caption+"x"}),/Public caption is 6,001 characters; the limit is 6,000/);
  assert.throws(()=>normalizeDraft({...draft,title:"x".repeat(101)}),/GM title is 101 characters/);
});

test("public title and caption can present independently without an image or private fallback",()=>{
  for (const note of [
    {publicTitle:"Public title"},
    {publicCaption:"Public text"},
    {publicTitle:"Public title",publicCaption:"<script>literal & safe</script>\nNext line"}
  ]) {
    const draft=normalizeDraft(note);assert.equal(hasPublicPresentation(draft),true);
    const request=buildPublicPresentation({...draft,title:"GM SECRET",body:"PRIVATE ONLY"});
    assert.equal(request.canvasText,true);assert.equal(request.canvasImage,undefined);
    assert.equal(request.title,note.publicTitle??"");assert.equal(request.message,note.publicCaption??"");
    assert.ok(!request.messageHtml.includes("<img"));
    assert.ok(!request.messageHtml.includes("<script>"));
    assert.ok(!JSON.stringify(request).includes("GM SECRET"));assert.ok(!JSON.stringify(request).includes("PRIVATE ONLY"));
  }
  assert.equal(hasPublicPresentation({title:"GM Secret",body:"private",audioPath:"music/score.ogg"}),false);
  assert.equal(hasPublicPresentation({publicTitle:"   ",publicCaption:"\n",image:"https://invalid.test/a.png"}),false);
  assert.throws(()=>buildPublicPresentation({title:"private",audioPath:"music/score.ogg"}),/public title or public text/);
  const state=changeState(start(),"s1",{type:"create",id:"public",position:{x:2,y:3},draft:{publicCaption:"Only public text"}});
  assert.equal(state.scenes.s1[0].publicCaption,"Only public text");
  assert.equal(state.schema,2);
});

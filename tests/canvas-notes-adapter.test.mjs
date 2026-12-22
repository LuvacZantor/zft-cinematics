import test from "node:test";
import assert from "node:assert/strict";
class Element {
  constructor(tag="div") { this.tag=tag;this.children=[];this.parent=null;this.style={};this.listeners={};this.attrs={};this.hidden=false;this.textContent="";this.capture=null; this.dataset={};this.value="";this.disabled=false;this.selectors=new Map();this.classList={add:cls=>{this.className+=" "+cls;}}; }
  append(...children) {for(const child of children){child.parent=this;this.children.push(child);}}
  after(child) {const parent=this.parent;child.parent=parent;parent.children.splice(parent.children.indexOf(this)+1,0,child);}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}}
  replaceChildren(...children){for(const c of this.children)c.parent=null;this.children=[];this.append(...children);}
  get isConnected(){return Boolean(this.parent);}
  setAttribute(key,value){this.attrs[key]=value;}
  removeAttribute(key){delete this.attrs[key];delete this[key];}
  querySelector(selector){return this.selectors.get(selector)??null;}
  contains(node){return node===this||this.children.some(c=>c.contains(node));}
  focus(){globalThis.document.activeElement=this;this.fire("focus");}
  click(){if(!this.disabled)this.fire("click");}
  addEventListener(type,callback){(this.listeners[type]??=[]).push(callback);}
  fire(type,fields={}) {const e={target:this,button:0,pointerId:1,clientX:0,clientY:0,preventDefault(){},stopPropagation(){},stopImmediatePropagation(){},...fields};for(const cb of this.listeners[type]??[])cb(e);}
  getBoundingClientRect(){
    if(this.className?.split(" ").includes("zft-cn-marker")) {const left=parseFloat(this.style.left)||0,top=parseFloat(this.style.top)||0;return {left:left-12,top:top-12,right:left+12,bottom:top+12,width:24,height:24};}
    if(this.className==="zft-cn-tooltip")return {left:0,top:0,right:260,bottom:100,width:260,height:100};
    if(this.className==="zft-cn-context-menu")return {left:0,top:0,right:238,bottom:170,width:238,height:170};
    return {left:0,top:0,right:1000,bottom:700,width:1000,height:700};
  }
  setPointerCapture(id){this.capture=id;}
  hasPointerCapture(id){return this.capture===id;}
  releasePointerCapture(){this.capture=null;}
  blur(){this.fire("blur");}
}
const flush=()=>new Promise(r=>setTimeout(r,15));
test("Foundry adapter: GM-only controls, placement, text, drag, pan, persistence, scene change and deletion (mock)",async()=>{
  const body=new Element("body"),board=new Element("canvas");body.append(board);
  const doc=new Element("document"), win=new Element("window");
  doc.createElement=tag=>new Element(tag);
  doc.getElementById=id=>id==="board"?board:null;
  globalThis.document=doc;globalThis.window=win;
  globalThis.getComputedStyle=()=>({zIndex:"0"});
  globalThis.requestAnimationFrame=fn=>setTimeout(fn,1);
  globalThis.cancelAnimationFrame=clearTimeout;
  const hooks={};
  globalThis.Hooks={on:(name,fn)=>(hooks[name]??=[]).push(fn),once:(name,fn)=>(hooks[name]??=[]).push(fn)};
  const fire=(name,...args)=>{for(const cb of hooks[name]??[])cb(...args);};
  const records=new Map(), config=new Map();let failNextWrite=false;
  globalThis.game={user:{isGM:true,id:"gm"},modules:new Map(),settings:{
    settings:config,
    register:(namespace,key,options)=>config.set(namespace+"."+key,options),
    get:(namespace,key)=>structuredClone(records.get(game.user.id+":"+namespace+"."+key)??config.get(namespace+"."+key).default),
    set:async(namespace,key,value)=>{if(failNextWrite){failNextWrite=false;throw Error("simulated save failure");}records.set(game.user.id+":"+namespace+"."+key,structuredClone(value));config.get(namespace+"."+key).onChange?.(value);}
  }};
  const errors=[],warnings=[];
  globalThis.ui={notifications:{info(){},warn:m=>warnings.push(m),error:m=>errors.push(m)}};
  let scale=1,tx=0,ty=0;
  globalThis.canvas={ready:true,scene:{id:"scene1"},
    clientCoordinatesFromCanvas:p=>({x:p.x*scale+tx,y:p.y*scale+ty}),
    canvasCoordinatesFromClient:p=>({x:(p.x-tx)/scale,y:(p.y-ty)/scale})};
  let dialogResult={type:"save",title:"L12",body:"<secret>\nTwo constructs"},confirmResult=true,id=0;
  let activeDialog=null;
  class Picker {
    constructor(options){this.options=options;}
    render(){this.options.callback(dialogResult.image);return this;}
  }
  class MockDialogV2 {
    static async confirm(){return confirmResult;}
    constructor(config){
      this.config=config;this.element=new Element("dialog");this.handlers=new Map();this.closed=false;
      this.root=new Element("section");
      this.element.selectors.set("[data-zft-cn-editor]",this.root);
      const plan=typeof dialogResult==="object"?dialogResult:{type:dialogResult};
      for(const name of ["title","body","publicTitle","publicCaption","transition"]){
        const field=new Element("input");field.value=plan[name]??"";this.root.selectors.set(`[name="${name}"]`,field);
      }
      for(const key of ["image","placeholder","status","file","audio","upload","browse","clear","audio-browse","audio-clear","validation"]){
        const element=new Element("div");this.root.selectors.set(`[data-zft-cn-${key}]`,element);
        this.element.selectors.set(`[data-zft-cn-${key}]`,element);
      }
      this.root.selectors.set(".zft-cn-image-section",new Element("section"));
      for(const config of this.config.buttons){
        const button=new Element("button");button.dataset.action=config.action;button.disabled=config.disabled===true;
        this.element.selectors.set(`[data-action="${config.action}"]`,button);
      }
      this.plan=plan;
    }
    addEventListener(name,cb){this.handlers.set(name,cb);}
    async render(){
      activeDialog=this;this.handlers.get("render")?.();
      if(this.plan.image)this.root.querySelector("[data-zft-cn-browse]").click();
      // Let the mock Foundry FilePicker callback and attachment promise settle.
      for(let i=0;i<8;i++)await Promise.resolve();
      if(!this.plan.hold)await this.submit(this.plan.type);
      return this;
    }
    field(name){return this.root.querySelector(`[name="${name}"]`);}
    button(name){return this.element.querySelector(`[data-action="${name}"]`);}
    async submit(action){const button=this.button(action);assert.ok(button);return this._onSubmit(button,{preventDefault(){}});}
    async close(){this.closed=true;this.handlers.get("close")?.();return this;}
    async _onSubmit(){throw Error("Unsafe native submit reached");}
  }
  globalThis.foundry={utils:{randomID:()=>"note"+(++id)},applications:{api:{DialogV2:MockDialogV2},apps:{FilePicker:{implementation:Picker}}}};
  const published=[],previewed=[];let previewsClosed=0;
  const {registerCanvasNotes,initializeCanvasNotes}=await import("../scripts/canvas-notes/main.mjs");
  const legacy={schema:1,visible:true,scenes:{legacyScene:[{id:"legacyNote",x:32,y:50,title:"L77",body:"migration secret"}]}};
  records.set("gm:zft-canvas-notes.notes",structuredClone(legacy));
  registerCanvasNotes();const registered=config.get("zft-cinematics.canvasNotes");
  assert.equal(registered.scope,"user");assert.equal(registered.config,false);
  let controls={tokens:{tools:{}}};
  fire("getSceneControlButtons",controls);
  assert.deepEqual(Object.keys(controls.tokens.tools),["zftCanvasNotesCreate","zftCanvasNotesToggle"]);
  fire("canvasReady",canvas);await initializeCanvasNotes(async request=>{published.push(request);return true;},async request=>{previewed.push(request);return true;},()=>{previewsClosed++;});
  assert.deepEqual(game.settings.get("zft-canvas-notes","notes"),legacy);
  assert.deepEqual(game.settings.get("zft-cinematics","canvasNotes").scenes.legacyScene,legacy.scenes.legacyScene);
  const root=()=>body.children.find(el=>el.id==="zft-canvas-notes-overlay");
  const layer=()=>root().children[0],tooltip=()=>root().children[1],marker=()=>layer().children[0];
  const state=()=>game.settings.get("zft-cinematics","canvasNotes");
  const createAt=async(x,y)=>{
    controls.tokens.tools.zftCanvasNotesCreate.onChange();await flush();
    const target=root().children.find(el=>el.className==="zft-cn-placement");assert.ok(target);
    target.fire("click",{clientX:x,clientY:y});await flush();
  };
  await createAt(200,150);
  assert.deepEqual(state().scenes.scene1.map(({id,x,y,title,body})=>({id,x,y,title,body})),[{id:"note1",x:200,y:150,title:"L12",body:"<secret>\nTwo constructs"}]);
  marker().fire("pointerenter");assert.equal(tooltip().hidden,false);
  assert.equal(tooltip().children[1].textContent,"<secret>\nTwo constructs");
  marker().fire("pointerleave");assert.equal(tooltip().hidden,true);
  const menu=()=>root().children.find(el=>el.className==="zft-cn-context-menu");
  const action=name=>menu().children.find(el=>el.dataset.action===name);
  marker().fire("contextmenu",{clientX:990,clientY:690});
  assert.ok(menu());assert.equal(marker().attrs["aria-expanded"],"true");
  assert.equal(action("present").disabled,true);assert.equal(action("preview").disabled,true);
  assert.equal(action("edit").disabled,false);assert.equal(action("delete").disabled,false);
  assert.equal(menu().style.left,"758px");assert.equal(menu().style.top,"526px");
  assert.equal(doc.activeElement,action("edit"));
  action("present").click();assert.equal(published.length,0);assert.ok(menu());
  doc.fire("keydown",{key:"Escape"});assert.equal(menu(),undefined);assert.equal(marker().attrs["aria-expanded"],"false");
  marker().fire("keydown",{key:"ContextMenu"});assert.ok(menu());
  doc.fire("pointerdown",{target:board});assert.equal(menu(),undefined);
  marker().fire("contextmenu");assert.ok(menu());fire("canvasPan");assert.equal(menu(),undefined);await flush();
  dialogResult={type:"save",title:"L12",body:"Updated"};
  marker().fire("dblclick");await flush();
  assert.equal(state().scenes.scene1[0].body,"Updated");
  dialogResult={type:"save",title:"L12",body:"GM-SENTINEL",image:"worlds/test/image.webp",publicTitle:"Public title",publicCaption:"Public caption"};
  marker().fire("dblclick");await flush();
  assert.equal(published.length,0);
  marker().fire("pointerenter");assert.equal(tooltip().children.at(-1).src,"worlds/test/image.webp");marker().fire("pointerleave");
  dialogResult={...dialogResult,type:"present",transition:"fade-both"};
  marker().fire("dblclick");await flush();
  assert.equal(published.length,1);assert.equal(published[0].canvasImage,true);assert.equal(published[0].postChat,false);
  assert.ok(published[0].messageHtml.includes("Public caption"));assert.ok(!JSON.stringify(published[0]).includes("GM-SENTINEL"));
  // Exercise the actual protected V14-compatible submit override, not just a prebuilt result.
  const longCaption="Read aloud. ".repeat(120).trim();
  dialogResult={type:"save",hold:true,title:"L12",body:"GM-SENTINEL",image:"worlds/test/image.webp",publicTitle:"Public title",publicCaption:"x".repeat(6001)};
  marker().fire("dblclick");await flush();
  const invalid=activeDialog;
  assert.equal(invalid.button("present").disabled,false);
  await invalid.submit("save");
  assert.equal(invalid.closed,false);
  assert.equal(invalid.button("cancel").disabled,false);
  assert.equal(invalid.button("save").disabled,false);
  assert.match(invalid.element.querySelector("[data-zft-cn-validation]").textContent,/Public caption is 6,001 characters/);
  assert.equal(invalid.field("publicCaption").value.length,6001);
  assert.equal(state().scenes.scene1[0].publicCaption,"Public caption");
  invalid.field("publicCaption").value=longCaption;
  failNextWrite=true;
  await invalid.submit("save");
  assert.equal(invalid.closed,false);
  assert.equal(invalid.field("publicCaption").value,longCaption);
  assert.equal(invalid.button("cancel").disabled,false);
  assert.equal(invalid.button("save").disabled,false);
  await invalid.submit("save");await flush();
  assert.equal(invalid.closed,true);
  assert.equal(state().scenes.scene1[0].publicCaption,longCaption);
  assert.equal(published.length,1);
  // A second invalid submission can be cancelled without updating saved state.
  dialogResult={...dialogResult,publicCaption:"x".repeat(6001)};
  marker().fire("dblclick");await flush();
  const cancelled=activeDialog;
  await cancelled.submit("present");
  assert.equal(cancelled.closed,false);
  await cancelled.submit("cancel");await flush();
  assert.equal(cancelled.closed,true);
  assert.equal(state().scenes.scene1[0].publicCaption,longCaption);
  assert.equal(published.length,1);
  // An actual long public caption uses the existing presentation engine.
  dialogResult={...dialogResult,publicCaption:longCaption};
  marker().fire("dblclick");await flush();
  await activeDialog.submit("present");await flush();
  assert.equal(published.length,2);
  assert.ok(published[1].messageHtml.includes(longCaption.trim()));
  // Saved quick actions bypass the editor and do not mutate private storage.
  const savedState=structuredClone(state()),priorEditor=activeDialog;
  marker().fire("contextmenu",{clientX:200,clientY:150});
  assert.equal(action("present").disabled,false);assert.equal(action("preview").disabled,false);
  action("preview").click();await flush();
  assert.equal(menu(),undefined);assert.equal(previewed.length,1);assert.equal(published.length,2);
  assert.equal(activeDialog,priorEditor);assert.deepEqual(state(),savedState);
  assert.ok(!JSON.stringify(previewed[0]).includes("GM-SENTINEL"));
  marker().fire("contextmenu");action("present").click();await flush();
  assert.equal(published.length,3);assert.equal(activeDialog,priorEditor);assert.deepEqual(state(),savedState);
  assert.equal(published[2].canvasImage,true);
  // Text-only note: public text enables Present immediately without an image.
  dialogResult={type:"save",hold:true,title:"L12",body:"GM-SENTINEL",publicTitle:"",publicCaption:""};
  marker().fire("contextmenu");action("edit").click();await flush();
  const textEditor=activeDialog;
  textEditor.root.querySelector("[data-zft-cn-clear]").click();
  assert.equal(textEditor.button("present").disabled,true);
  textEditor.field("publicCaption").value="  ";textEditor.field("publicCaption").fire("input");
  assert.equal(textEditor.button("present").disabled,true);
  textEditor.field("publicCaption").value="Read this aloud.";textEditor.field("publicCaption").fire("input");
  assert.equal(textEditor.button("present").disabled,false);
  await textEditor.submit("present");await flush();
  assert.equal(published.length,4);assert.equal(published[3].canvasText,true);
  assert.equal(published[3].canvasImage,undefined);
  assert.equal(published[3].message,"Read this aloud.");
  assert.ok(!published[3].messageHtml.includes("<img"));
  assert.ok(!JSON.stringify(published[3]).includes("GM-SENTINEL"));
  assert.equal(state().scenes.scene1[0].image,"");
  marker().fire("contextmenu");action("present").click();await flush();
  assert.equal(published.length,5);assert.equal(published[4].canvasText,true);
  marker().fire("contextmenu");action("preview").click();await flush();
  assert.equal(previewed.length,2);assert.equal(previewed[1].canvasText,true);
  assert.ok(previewsClosed>0);
  const drag=marker();drag.fire("pointerdown",{clientX:200,clientY:150});
  drag.fire("pointermove",{clientX:300,clientY:220});drag.fire("pointerup",{clientX:300,clientY:220});await flush();
  assert.equal(state().scenes.scene1[0].x,300);
  scale=2;tx=10;ty=5;fire("canvasPan");await flush();
  assert.equal(marker().style.left,"610px");
  assert.equal(root().style.position,"fixed");
  controls.tokens.tools.zftCanvasNotesToggle.onChange();await flush();
  assert.equal(layer().children.length,1);assert.equal(state().showTitles,true);
  assert.equal(marker().children.find(c=>c.className==="zft-cn-marker-title")?.textContent,"L12");
  fire("canvasTearDown");fire("canvasReady");
  assert.equal(marker().children.find(c=>c.className==="zft-cn-marker-title")?.textContent,"L12");
  controls.tokens.tools.zftCanvasNotesToggle.onChange();await flush();assert.equal(layer().children.length,0);
  controls.tokens.tools.zftCanvasNotesToggle.onChange();await flush();assert.equal(layer().children.length,1);
  assert.equal(marker().children.find(c=>c.className==="zft-cn-marker-title"),undefined);
  controls.tokens.tools.zftCanvasNotesCreate.onChange();await flush();
  doc.fire("keydown",{key:"Escape"});assert.equal(root().children.length,2);
  marker().fire("contextmenu");const stalePresent=action("present");
  fire("canvasTearDown");canvas.scene={id:"scene2"};fire("canvasReady");
  stalePresent.click();await flush();assert.equal(published.length,5);assert.equal(menu(),undefined);
  assert.equal(layer().children.length,0);
  dialogResult={type:"save",title:"Scene 2",body:"Separate"};await createAt(320,240);
  assert.equal(state().scenes.scene2.length,1);
  fire("canvasTearDown");canvas.scene={id:"scene1"};fire("canvasReady");
  assert.equal(marker().attrs["aria-label"],"GM note: L12");
  dialogResult="move";marker().fire("dblclick");await flush();
  root().children.find(el=>el.className==="zft-cn-placement").fire("click",{clientX:700,clientY:500});await flush();
  assert.equal(state().scenes.scene1[0].x,345);
  dialogResult="delete";confirmResult=false;marker().fire("contextmenu");action("delete").click();await flush();
  assert.equal(state().scenes.scene1.length,1);
  confirmResult=true;marker().fire("contextmenu");action("delete").click();await flush();
  assert.equal(state().scenes.scene1,undefined);assert.equal(state().scenes.scene2.length,1);
  fire("canvasTearDown");game.user={isGM:false,id:"player"};canvas.scene={id:"scene1"};fire("canvasReady");
  controls={tokens:{tools:{}}};fire("getSceneControlButtons",controls);
  assert.equal(root(),undefined);assert.deepEqual(controls.tokens.tools,{});
  assert.deepEqual(state().scenes,{}); // Simulated user store; no actual transport assertion.
  assert.deepEqual(errors,["Canvas Notes: simulated save failure"]);
  assert.ok(warnings.some(m=>m.includes("Public caption is 6,001")));
  assert.ok(warnings.some(m=>m.includes("Your edits remain here")));
});

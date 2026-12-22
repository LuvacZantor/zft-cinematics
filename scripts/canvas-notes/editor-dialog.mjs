/**
 * V14 DialogV2 note editor submission guard (ported from the V13 version).
 * Native DialogV2 button configuration and keyboard handling are retained.
 * The documented subclass _onSubmit hook is overridden before Foundry starts
 * its submission lifecycle. A rejected validation never reaches Core's
 * _onSubmit, and therefore cannot leave native buttons locked.
 */
export function waitForNoteDialog(Base, config, {render, action, error, close}) {
  return new Promise((resolve,reject)=>{
    let result=null, ended=false, busy=false;
    class GuardedNoteDialog extends Base {
      async _onSubmit(target,event) {
        event?.preventDefault?.();
        if(ended||busy)return this;
        const name=target?.dataset?.action;
        if(!["save","present","move","delete","cancel"].includes(name))return this;
        busy=true;
        try {
          const outcome=await action(name,this);
          if(!ended && outcome?.close===true){
            result=outcome.value;
            await this.close();
          }
        } catch(cause) {
          if(!ended)error(cause,this);
        } finally {busy=false;}
        return this;
      }
    }
    const app=new GuardedNoteDialog(config);
    app.addEventListener("render",()=>render(app));
    app.addEventListener("close",()=>{
      ended=true;
      close?.();
      resolve(result);
    },{once:true});
    Promise.resolve(app.render({force:true})).catch(reject);
  });
}

/* ================= GALAXY LIBRARY — made, saved and online galaxies ================= */
const LIB={idx:{local:[],online:[],cur:null},ready:false};
const libKey=id=>'galaxyforge.g.'+id;
function libLoad(){try{const t=localStorage.getItem('galaxyforge.lib');if(t)LIB.idx=Object.assign({local:[],online:[],cur:null},JSON.parse(t));}catch(e){}}
libLoad();
function libSaveIdx(){try{localStorage.setItem('galaxyforge.lib',JSON.stringify(LIB.idx));}catch(e){toast('Browser storage is full — export galaxies to files and delete some',5000);}}
const libId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago';};
function libStoreLocal(e){try{localStorage.setItem(libKey(e.id),serialize());e.name=S.name||e.name;e.ts=Date.now();e.n=S.systems.length;libSaveIdx();return true;}catch(err){toast('Couldn’t save this galaxy — browser storage is full',5000);return false;}}
const libCurLocal=()=>LIB.idx.cur&&LIB.idx.cur.kind==='local'?LIB.idx.local.find(e=>e.id===LIB.idx.cur.id):null;
function libSaveCur(){const e=libCurLocal();if(e)libStoreLocal(e);}
function libNewEntry(){const e={id:libId(),name:S.name||'Galaxy',ts:Date.now(),n:S.systems.length};LIB.idx.local.unshift(e);LIB.idx.cur={kind:'local',id:e.id};libStoreLocal(e);return e;}
let libT=null;{const _ss=saveSoon;saveSoon=function(){_ss();clearTimeout(libT);libT=setTimeout(libSaveCur,2500);};}
function libTouchOnline(){const c=NET.cfg;if(!c||!c.k)return;const key=c.u+'|'+c.g;let e=LIB.idx.online.find(q=>q.key===key);
 if(!e){e={id:libId(),key,cfg:null};LIB.idx.online.unshift(e);}e.cfg={u:c.u,g:c.g,s:c.s,k:c.k,f:c.f};e.name=S.name||e.name||'Online galaxy';e.role=c.k;e.fname=c.k==='f'?((factionById(c.f)||{}).name||''):'';e.ts=Date.now();e.n=S.systems.length;LIB.idx.cur={kind:'online',id:e.id};libSaveIdx();}
function netDisconnectQuiet(){NET.newKey=null;NET.cfg=null;NET.reqs=[];clearInterval(NET.timer);saveNetCfg();}
function libLeaveCurrent(){ // called before switching galaxy
 if(NET.cfg&&NET.dirty&&NET.cfg.k==='c'&&!confirm('This online galaxy has unpublished changes. Switch anyway and lose them?'))return false;
 if(NET.cfg&&NET.dirty&&NET.cfg.k==='f'){}
 libSaveCur();return true;}
function libAfterSwitch(){SEL=null;MSEL=null;netApplyRole();renderPanel();renderInspector();fitView();draw();}
function libOpenLocal(id){const e=LIB.idx.local.find(q=>q.id===id);if(!e)return;if(!libLeaveCurrent())return;const t=localStorage.getItem(libKey(id));if(!t){toast('That saved galaxy is missing');return;}
 netDisconnectQuiet();if(!loadProject(t,true))return;LIB.idx.cur={kind:'local',id};libSaveIdx();libAfterSwitch();try{localStorage.setItem('galaxyforge.v1',serialize());}catch(e){}toast('Opened '+e.name);}
async function libOpenOnline(id){const e=LIB.idx.online.find(q=>q.id===id);if(!e)return;if(!libLeaveCurrent())return;const prev=NET.cfg;NET.cfg=Object.assign({},e.cfg);NET.rev=0;NET.dirty=false;
 try{await netPull();}catch(err){NET.cfg=prev;saveNetCfg();throw err;}libTouchOnline();startNetTimer();libAfterSwitch();toast('Opened '+e.name);}
function libNewGalaxy(){if(!libLeaveCurrent())return;netDisconnectQuiet();S=defaultState();D.grid=null;generateGalaxy();genDominions(5,.6,.6);libNewEntry();libAfterSwitch();toast('New galaxy created');}
function libSaveAs(){if(NET.cfg){if(!confirm('Save a local copy of this online galaxy? It will not sync.'))return;}const e={id:libId(),name:(S.name||'Galaxy')+(NET.cfg?' (copy)':''),ts:Date.now(),n:S.systems.length};LIB.idx.local.unshift(e);if(!NET.cfg){LIB.idx.cur={kind:'local',id:e.id};}libStoreLocal(e);toast('Saved');}
function libImportFile(){const i=h('input',{type:'file',accept:'.json,application/json',onchange:()=>{const f=i.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{if(!libLeaveCurrent())return;netDisconnectQuiet();if(loadProject(r.result,true)){libNewEntry();libAfterSwitch();toast('Imported '+S.name);}};r.readAsText(f);}});i.click();}
function libDelete(kind,id){const L=LIB.idx[kind],i=L.findIndex(q=>q.id===id);if(i<0)return;const e=L[i];
 if(!confirm(kind==='local'?`Delete “${e.name}” from this device? This can’t be undone.`:`Remove “${e.name}” from your list? You can rejoin later with the key.`))return;
 L.splice(i,1);if(kind==='local')try{localStorage.removeItem(libKey(id));}catch(er){}
 if(LIB.idx.cur&&LIB.idx.cur.id===id){LIB.idx.cur=null;if(kind==='online'&&NET.cfg){netDisconnectQuiet();netApplyRole();}}libSaveIdx();renderPanel();}
function libRename(kind,id,name){const e=LIB.idx[kind].find(q=>q.id===id);if(!e||!name.trim())return;e.name=name.trim().slice(0,60);if(LIB.idx.cur&&LIB.idx.cur.id===id&&kind==='local'){S.name=e.name;draw();saveSoon();}libSaveIdx();}
function libExport(id){const t=localStorage.getItem(libKey(id));const e=LIB.idx.local.find(q=>q.id===id);if(t&&e)saveBlob(new Blob([t],{type:'application/json'}),slug(e.name)+'.galaxy.json',false);}
function libInit(){if(window.__MOBILE){LIB.ready=true;return;}if(!LIB.idx.cur||(LIB.idx.cur.kind==='local'&&!libCurLocal())){if(!NET.cfg)libNewEntry();}LIB.ready=true;if(TAB==='gal')renderPanel();}
const roleBadge=e=>e.role==='c'?'✦ Celestial':'⚑ '+(e.fname||'Faction');
function tabGal(){const out=[];const cur=LIB.idx.cur;const mob=!!window.__MOBILE;
 const row=(kind,e)=>{const isCur=cur&&cur.kind===kind&&cur.id===e.id;
  return h('div',{class:'item'+(isCur?' sel':''),style:'display:block'},
   h('div',{class:'row'},h('input',{type:'text',value:e.name,title:'Click to rename',style:'font-weight:700;background:transparent;border-color:transparent',onchange:ev=>libRename(kind,e.id,ev.target.value)}),isCur?h('span',{class:'meta',style:'color:#4cc2ff'},'● open'):null),
   h('div',{class:'note'},`${e.n||'?'} systems · ${ago(e.ts)}${kind==='online'?' · '+roleBadge(e)+' · '+(e.cfg.u||'').replace('https://',''):''}`),
   h('div',{class:'btns'},isCur?null:btn('Open',()=>kind==='local'?libOpenLocal(e.id):netRun('Opening',()=>libOpenOnline(e.id)),'sm pri'),
    kind==='local'?btn('⭳ File',()=>libExport(e.id),'sm'):null,btn(kind==='local'?'Delete':'Remove',()=>libDelete(kind,e.id),'sm dng')));};
 if(!mob)out.push(sec('My galaxies (on this device)',h('div',{class:'btns'},btn('✦ New galaxy',libNewGalaxy,'sm pri'),btn('💾 Save a copy',libSaveAs,'sm'),btn('📂 Import file',libImportFile,'sm')),
  ...(LIB.idx.local.length?LIB.idx.local.map(e=>row('local',e)):[h('div',{class:'note'},'Nothing saved yet. Your current galaxy is saved automatically.')]),
  h('div',{class:'note'},'Galaxies you make are saved here automatically as you edit them.')));
 const kt=h('textarea',{rows:2,placeholder:'Paste a galaxy key (GFK2.…) to join an online galaxy',style:'width:100%;font:11px monospace'});
 out.push(sec('Online galaxies',...(LIB.idx.online.length?LIB.idx.online.map(e=>row('online',e)):[h('div',{class:'note'},'You haven’t joined any online galaxies yet.')]),kt,
  h('div',{class:'btns'},btn('Join with key',()=>{if(!kt.value.trim())return;if(!libLeaveCurrent())return;netRun('Joining',async()=>{await netJoin(kt.value);libAfterSwitch();});},'sm pri')),
  mob?null:h('div',{class:'note'},'To host one of your own, open the Keys tab.')));
 if(!mob&&window.galaxyApp){const box=h('div',{class:'note'},'…');out.push(sec('This app',box,h('div',{class:'btns'},
   btn('Check for updates',async()=>{box.textContent='Checking…';const r=await galaxyApp.checkUpdate();box.textContent=r.status==='ready'?'Version '+r.version+' is downloaded — restart to install.':r.status==='available'?'Version '+r.version+' found — downloading. You’ll be asked to restart when it’s ready.':r.status==='none'?'You are on the latest version.':r.status==='error'?'⚠ Update check failed: '+r.message:'Updates only work in the installed app.';},'sm'),
   btn('Restart & install',()=>galaxyApp.installUpdate(),'sm pri'),btn('Download latest installer',()=>galaxyApp.openLatest(),'sm'))));
  galaxyApp.info().then(i=>{box.textContent='Version '+i.version+(i.downloaded?' · update '+i.downloaded+' ready to install':'')+(i.lastError?' · last update error: '+i.lastError:'');});}
 return out;}
setTimeout(libInit,900);

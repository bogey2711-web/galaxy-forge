/* ================= GALAXY KEYS — shared galaxies kept on your own galaxy server (see server/worker.js) ================= */
/* The galaxy lives in <repo>/galaxy/: world.json (signed by the celestials), factions/<id>.json (signed by that faction's key),
   requests/<id>.json (signed by the asking faction), decisions/<id>.json (signed by the celestials).
   Every client verifies signatures and only merges what the signer is allowed to change, so a key can't overwrite what it doesn't own. */
const NET={cfg:null,rev:0,wts:0,issued:[],pk:{},reqs:[],decs:{},dirty:false,busy:false,quiet:false,status:'',last:0,timer:null,pushT:null};
const ALLTABS=TABS.slice();
const netRole=()=>NET.cfg?NET.cfg.k:null;          // 'c' celestial, 'f' faction, null = offline
const netLocked=()=>NET.cfg&&NET.cfg.k==='f';
const netFid=()=>NET.cfg&&NET.cfg.k==='f'?NET.cfg.f:null;
const b64s=s=>btoa(unescape(encodeURIComponent(s)));
const unb64s=s=>decodeURIComponent(escape(atob(s)));
const b64u={enc:s=>b64s(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),dec:s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return unb64s(s);}};
/* ---- server API ---- */
async function api(c,method,path,body){const r=await fetch(`${c.u}/g/${c.g}${path}`,{method,headers:{Authorization:'Bearer '+c.s,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'});
 let j=null;try{j=await r.json();}catch(e){}if(!r.ok)throw new Error((j&&j.error)||'Server error '+r.status);return j;}
const mkKeyStr=k=>'GFK2.'+b64u.enc(JSON.stringify(k));
function parseKey(s){s=(s||'').trim();if(!s.startsWith('GFK2.'))throw new Error('That is not a galaxy key (it should start with GFK2.)');let k;try{k=JSON.parse(b64u.dec(s.slice(5)));}catch(e){throw new Error('That key is damaged — copy the whole thing');}
 if(!k||!k.u||!k.g||!k.s)throw new Error('That key is incomplete');return{u:String(k.u).replace(/\/$/,''),g:k.g,s:k.s,k:null,f:null};}
const saveNetCfg=()=>{try{NET.cfg?localStorage.setItem('galaxyforge.net',JSON.stringify(NET.cfg)):localStorage.removeItem('galaxyforge.net');}catch(e){}};
function netApplyRole(){const keep=netLocked()?['gal','net','fleets','display','export']:null;TABS.splice(0,TABS.length,...ALLTABS.filter(t=>!keep||keep.includes(t[0])));if(!TABS.some(t=>t[0]===TAB))TAB=netLocked()?'net':'galaxy';
 document.body.classList.toggle('rolef',!!netLocked());buildRail();renderPanel();renderInspector();draw();}
async function netRun(label,fn){if(NET.busy){toast('Still working…');return;}NET.busy=true;NET.status=label+'…';netUI();try{const r=await fn();NET.status='';return r;}catch(e){NET.status='⚠ '+(e.message||e);toast(NET.status,5000);console.warn(e);}finally{NET.busy=false;netUI();}}
const netUI=()=>{if(TAB==='net')renderPanel();};
/* ---- ownership helpers ---- */
const sysOwner=i=>S.systems[i]?S.systems[i]._own:0;
const fleetsAt=(fid,sys)=>(S.fleets||[]).filter(f=>f.faction===fid&&f.status==='docked'&&f.dock&&f.dock.sys===sys);
function claimCheck(fid,sys){const s=S.systems[sys];if(!s)return'No such system';if(s._own===fid)return'You already hold '+s.name;
 if(!D.adj[sys].some(e=>S.systems[e.j]._own===fid))return s.name+' is not adjacent to any system you hold';
 if(!fleetsAt(fid,sys).length)return'You need a fleet docked at '+s.name+' first';return null;}
/* claim systems for a faction (the painting half of Smart claim) */
function claimSystemsFor(fid,idx){const f=factionById(fid);if(!f)return;const sy=S.systems,sel=new Set(idx);pushHist();
 ensureCellReg();if(!D.inside)buildInside();const REACH=170,PS=34,PR=55,{m:hm,cs:hcs}=sysHash(),done=new Set();const secId=sy.map(s=>S.sectors[s._sec]?S.sectors[s._sec].id:0);
 const best=(wx,wy,ix)=>{const cx0=Math.floor(wx/hcs),cy0=Math.floor(wy/hcs),sg=D.secGrid?D.secGrid[ix]:0,rg=D.cellReg[ix];let bk=-1,bc=1e18,bd=0;
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){const l=hm.get((cx0+a)+','+(cy0+b));if(!l)continue;for(const k of l){const d=Math.hypot(sy[k].x-wx,sy[k].y-wy);if(d>REACH*1.6)continue;const c=d+(secId[k]!==sg?PS:0)+(sy[k]._reg!==rg?PR:0);if(c<bc){bc=c;bk=k;bd=d;}}}
  return bk>=0&&bd<=REACH&&sel.has(bk);};
 for(const si of sel){const s=sy[si];delete s.ov;const i0=Math.floor((s.x-REACH+FRAME/2)/CELL),i1=Math.floor((s.x+REACH+FRAME/2)/CELL),j0=Math.floor((s.y-REACH+FRAME/2)/CELL),j1=Math.floor((s.y+REACH+FRAME/2)/CELL);
  for(let j=Math.max(0,j0);j<=Math.min(GN-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(GN-1,i1);i++){const ix=j*GN+i;if(done.has(ix))continue;done.add(ix);if(!D.inside[ix])continue;if(best(-FRAME/2+(i+.5)*CELL,-FRAME/2+(j+.5)*CELL,ix))setCell(ix,f.id);}}
 dirtyAll();scheduleTerr(true);recomputeOwnership();for(const si of sel)if(sy[si]._own!==fid)sy[si].ov=fid;recomputeOwnership();}
/* ---- merging a faction's signed edits into the world ---- */
const cleanShips=(ships,fc,strict)=>{const types=new Set(shipTypes().map(t=>t[0])),cl=new Set(((fc&&fc.classes)||[]).map(c=>c.name));
 return(Array.isArray(ships)?ships:[]).slice(0,80).filter(x=>x&&types.has(x.type)).map(x=>({named:!!x.named,name:String(x.name||'').slice(0,60),type:x.type,cls:(!strict||cl.has(x.cls))?String(x.cls||'').slice(0,40):'',count:Math.max(1,Math.min(1e9,Math.floor(+x.count)||1))}));};
const cmpE=e=>{const x=Object.assign({},e);delete x.ts;return JSON.stringify(x);};
const hs=str=>{let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
const sysEntry=s=>{const e={name:s.name};if(s.d)e.d=s.d;return e;};
const fleetEntry=f=>({id:f.id,name:f.name,ships:f.ships,dock:{sys:f.dock&&f.dock.sys}});
/* "applied" records which version of each faction edit is already inside the published world, so newer edits are never mistaken for old ones */
function bake(a,pk){a=a||{};a.sys=a.sys||{};a.fleets=a.fleets||{};a.del=a.del||{};
 for(const[i,e]of Object.entries(pk.sys||{}))a.sys[i]=Math.max(a.sys[i]||0,e.ts||0);for(const e of pk.fleets||[])a.fleets[e.id]=Math.max(a.fleets[e.id]||0,e.ts||0);
 for(const d of pk.deleted||[])a.del[d.id]=Math.max(a.del[d.id]||0,d.ts||0);a.cts=Math.max(a.cts||0,pk.cts||0);return a;}
function mergePkg(fid,pk,ap){const fc=factionById(fid);if(!fc||!pk)return;ap=ap||{};const th=ap.th||0,as=ap.sys||{},af=ap.fleets||{},ad=ap.del||{};const types=new Set(shipTypes().map(t=>t[0]));
 if(Array.isArray(pk.classes)&&(pk.cts||0)>Math.max(th,ap.cts||0))fc.classes=pk.classes.filter(x=>x&&typeof x.name==='string'&&x.name.trim()&&types.has(x.type)).slice(0,60).map(x=>({name:x.name.slice(0,40),type:x.type,note:String(x.note||'').slice(0,200)}));
 for(const[i,e]of Object.entries(pk.sys||{})){const s=S.systems[+i];if(!s||s._own!==fid||!e||!(e.ts>Math.max(th,as[i]||0)))continue;if(typeof e.name==='string'&&e.name.trim())s.name=e.name.slice(0,60);
  if(e.d&&typeof e.d==='object'&&Array.isArray(e.d.stars)&&Array.isArray(e.d.planets)){s.d=e.d;delete s._d;}}
 S.fleets=S.fleets||[];
 for(const e of pk.fleets||[]){if(!e||!(e.ts>Math.max(th,af[e.id]||0)))continue;let f=S.fleets.find(q=>q.id===e.id);
  if(f){if(f.faction!==fid)continue;}
  else{if(Math.floor(e.id/1e6)!==fid)continue;const ds=e.dock&&e.dock.sys;if(!S.systems[ds]||S.systems[ds]._own!==fid)continue;f={id:e.id,name:'Fleet',faction:fid,ships:[],status:'docked',dock:{sys:ds,loc:'sys'},pos:null,route:null,patrol:null,showArea:true};S.fleets.push(f);}
  if(typeof e.name==='string'&&e.name.trim())f.name=e.name.slice(0,60);f.ships=cleanShips(e.ships,fc,true);}
 for(const d of pk.deleted||[]){if(d&&d.ts>Math.max(th,ad[d.id]||0))S.fleets=S.fleets.filter(f=>!(f.id===d.id&&f.faction===fid));}}
/* ---- pull / push ---- */
const buildMeta=()=>({own:S.systems.map(s=>s._own||0),adj:D.adj.map(a=>a.map(e=>e.j)),fleets:(S.fleets||[]).map(f=>({id:f.id,f:f.faction,st:f.status,sys:f.dock?f.dock.sys:null})),types:shipTypes().map(t=>t[0]),factions:S.factions.map(f=>f.id),applied:NET.applied||{}});
/* what this device believes the server already holds, as short hashes — only differences are ever sent */
function snapLocal(){NET.snap={sys:{},fleets:{},cls:0};if(!netLocked())return saveSnap();const fid=NET.cfg.f;
 S.systems.forEach((s,i)=>{if(s._own===fid)NET.snap.sys[i]=hs(cmpE(sysEntry(s)));});(S.fleets||[]).filter(f=>f.faction===fid).forEach(f=>{NET.snap.fleets[f.id]=hs(cmpE(fleetEntry(f)));});
 NET.snap.cls=hs(JSON.stringify((factionById(fid)||{}).classes||[]));NET.delSent=(NET.del||new Set()).size;saveSnap();}
function saveSnap(){try{localStorage.setItem('galaxyforge.netsnap',JSON.stringify({g:NET.cfg&&NET.cfg.g,snap:NET.snap,delSent:NET.delSent}));}catch(e){}}
function loadSnap(){try{const o=JSON.parse(localStorage.getItem('galaxyforge.netsnap')||'null');if(o&&NET.cfg&&o.g===NET.cfg.g){NET.snap=o.snap;NET.delSent=o.delSent||0;return true;}}catch(e){}return false;}
async function netPull(depth){const c=NET.cfg;const e0=NET.editN||0;if(netLocked()&&NET.dirty)await netPushFaction();
 const o=await api(c,'GET','');
 if((NET.editN||0)!==e0){if(c.k==='f'&&!(depth>1)){await netPushFaction();return netPull((depth||0)+1);}throw new Error('You changed something while syncing — your change is kept; sync again in a moment');}
 c.k=o.role;c.f=o.fid;NET.quiet=true;try{const keepShow=S&&S.show,v={x:V.x,y:V.y,k:V.k};
  if(!loadProject(typeof o.world==='string'?o.world:JSON.stringify(o.world),true))throw new Error('The galaxy could not be loaded');
  if(keepShow)S.show=Object.assign(S.show,keepShow);V.x=v.x;V.y=v.y;V.k=v.k;
  NET.rev=o.rev;NET.wts=o.ts;NET.pk=o.pk||{};NET.del=new Set(((NET.pk[o.fid]||{}).deleted||[]).map(d=>d.id));NET.issued=o.issued||[];
  const am=o.meta&&o.meta.applied;NET.applied=am?JSON.parse(JSON.stringify(am)):{};
  for(const[fid,pk]of Object.entries(NET.pk)){if(!am)NET.applied[fid]=Object.assign(NET.applied[fid]||{},{th:o.ts});mergePkg(+fid,pk,NET.applied[fid]);NET.applied[fid]=bake(NET.applied[fid],pk);}
  recomputeOwnership();snapLocal();NET.reqs=(o.reqs||[]).sort((a,b)=>b.ts-a.ts);NET.decs=o.decs||{};NET.dirty=false;try{localStorage.removeItem('galaxyforge.netdirty');}catch(e){}NET.last=Date.now();SEL=null;saveNetCfg();libTouchOnline();netApplyRole();}finally{NET.quiet=false;}}
async function netPushWorld(){const c=NET.cfg;if(!c||c.k!=='c')throw new Error('Only a celestial key can publish the galaxy');
 const r=await api(c,'PUT','/world',{baseRev:NET.rev,meta:buildMeta(),world:JSON.parse(serialize())});NET.rev=r.rev;NET.wts=r.ts;NET.dirty=false;try{localStorage.removeItem('galaxyforge.netdirty');}catch(e){}NET.last=Date.now();}
function buildDelta(){const c=NET.cfg,fid=c.f,fc=factionById(fid),sn=NET.snap||{sys:{},fleets:{},cls:0};const pk={sys:{},fleets:[],deleted:[...(NET.del||[])]},sent={sys:{},fleets:{}};let n=0;
 S.systems.forEach((s,i)=>{if(s._own!==fid)return;const e=sysEntry(s),h=hs(cmpE(e));if(h!==sn.sys[i]){pk.sys[i]=e;sent.sys[i]=h;n++;}});
 (S.fleets||[]).filter(f=>f.faction===fid).forEach(f=>{const e=fleetEntry(f),h=hs(cmpE(e));if(h!==sn.fleets[f.id]){pk.fleets.push(e);sent.fleets[f.id]=h;n++;}});
 const cl=(fc&&fc.classes)||[],ch=hs(JSON.stringify(cl));if(ch!==sn.cls){pk.classes=cl;sent.cls=ch;n++;}
 return{pk,sent,n};}
async function netPushFaction(){const c=NET.cfg;if(!netLocked())return;const{pk,sent,n}=buildDelta();const delNew=(NET.del||new Set()).size!==(NET.delSent||0);
 if(!n&&!delNew){NET.dirty=false;try{localStorage.removeItem('galaxyforge.netdirty');}catch(e){}return;}
 const r=await api(c,'PUT','/faction',pk);NET.pk[c.f]=r.pk;NET.snap=NET.snap||{sys:{},fleets:{},cls:0};Object.assign(NET.snap.sys,sent.sys);Object.assign(NET.snap.fleets,sent.fleets);if(sent.cls!==undefined)NET.snap.cls=sent.cls;NET.delSent=pk.deleted.length;saveSnap();
 if(!NET.editedSince)NET.dirty=false;NET.last=Date.now();if(NET.dirty===false){try{localStorage.removeItem('galaxyforge.netdirty');}catch(e){}}if(r.dropped)toast(r.dropped+' change(s) were refused by the server',4500);}
function schedulePush(ms){clearTimeout(NET.pushT);NET.pushT=setTimeout(async()=>{if(!NET.dirty||!NET.cfg||!netLocked())return;if(NET.busy){schedulePush(1500);return;}
  NET.busy=true;NET.status='Saving your changes…';netUI();const e0=NET.editN;try{await netPushFaction();if(NET.editN!==e0){NET.dirty=true;schedulePush(800);}NET.status='';}catch(e){NET.status='⚠ '+(e.message||e)+' — will retry';console.warn(e);schedulePush(15000);}finally{NET.busy=false;netUI();}},ms);}
function netMarkDirty(){if(!NET.cfg||NET.quiet||NET.view)return;NET.dirty=true;NET.editN=(NET.editN||0)+1;try{localStorage.setItem('galaxyforge.netdirty','1');}catch(e){}if(netLocked())schedulePush(2500);}
/* last-chance save when the window is closed or hidden */
function netFlush(){if(!netLocked()||!NET.dirty||NET.busy)return;try{const{pk,n}=buildDelta();if(!n)return;const c=NET.cfg;fetch(`${c.u}/g/${c.g}/faction`,{method:'PUT',keepalive:true,headers:{Authorization:'Bearer '+c.s,'Content-Type':'application/json'},body:JSON.stringify(pk)}).catch(()=>{});}catch(e){}}
window.addEventListener('pagehide',netFlush);document.addEventListener('visibilitychange',()=>{if(document.hidden)netFlush();});
{const _ss=saveSoon;saveSoon=function(){_ss();netMarkDirty();};}
/* ---- requests ---- */
async function netSendRequest(r){await api(NET.cfg,'POST','/requests',r);}
function applyReq(req){if(req.type==='claim'){const e=claimCheck(req.fid,req.sys);if(e)throw new Error(e);claimSystemsFor(req.fid,[req.sys]);}
 else if(req.type==='move'){const f=(S.fleets||[]).find(q=>q.id===req.fleet);if(!f||f.faction!==req.fid)throw new Error('that fleet no longer exists');if(!S.systems[req.to])throw new Error('bad destination');
  const from=f.dock&&f.dock.sys!=null?f.dock.sys:(f.route?f.route.to:req.to);
  if(req.mode==='travel'){f.status='route';f.route={mode:'dest',rid:null,from,to:req.to,t:0};f.dock={sys:from,loc:'sys'};}else{f.status='docked';f.dock={sys:req.to,loc:'sys'};f.route=null;f.pos=null;}f._pk=null;}}
/* decide one or many requests: approvals are applied together and published once; requests that can't be applied stay pending */
async function netDecideMany(reqs,ok,note){const c=NET.cfg;let done=[],fail=[];
 if(ok){const list=[...reqs].sort((a,b)=>(a.type==='move'?0:1)-(b.type==='move'?0:1));for(const r of list){try{applyReq(r);done.push(r);}catch(e){fail.push(reqText(r)+' — '+e.message);}}if(done.length)await netPushWorld();}
 else done=[...reqs];
 for(const r of done)await api(c,'POST','/decide',{id:r.id,ok,note});
 const ids=new Set(done.map(r=>r.id));NET.reqs=NET.reqs.filter(q=>!ids.has(q.id));draw();
 toast((ok?'Approved ':'Denied ')+done.length+(fail.length?` · ${fail.length} couldn’t be applied and stay pending`:''),fail.length?6000:2500);if(fail.length)console.warn(fail);}
const netDecide=(req,ok,note)=>netDecideMany([req],ok,note);
/* ---- host / join / keys ---- */
async function netHost(url,pw){url=url.trim().replace(/\/$/,'');if(!/^https:\/\//.test(url))throw new Error('Server address should start with https://');if(!pw)throw new Error('Enter the create password you set on the server');
 const r=await fetch(url+'/new',{method:'POST',headers:{'Content-Type':'application/json','X-Create-Password':pw},body:JSON.stringify({meta:buildMeta(),world:JSON.parse(serialize())})});let j=null;try{j=await r.json();}catch(e){}if(!r.ok)throw new Error((j&&j.error)||'Server error '+r.status);
 NET.cfg={u:url,g:j.gid,s:j.secret,k:'c',f:null};NET.rev=j.rev;NET.pk={};NET.issued=[];NET.last=Date.now();saveNetCfg();libTouchOnline();startNetTimer();netApplyRole();toast('Galaxy stored on your server — now create keys to share it');}
async function netJoin(str){const k=parseKey(str);NET.cfg=k;NET.rev=0;try{await netPull();}catch(e){NET.cfg=null;netApplyRole();throw e;}libTouchOnline();startNetTimer();toast(NET.cfg.k==='c'?'Joined as a celestial':'Joined as '+((factionById(NET.cfg.f)||{}).name||'a faction'));}
function netLeave(){NET.newKey=null;NET.prev=null;if(!confirm('Disconnect from this shared galaxy? The local copy stays, but it will stop syncing.'))return;NET.cfg=null;NET.reqs=[];clearInterval(NET.timer);saveNetCfg();netApplyRole();}
async function netMakeKey(kind,fid){const c=NET.cfg;if(NET.dirty)await netPushWorld();const r=await api(c,'POST','/keys',kind==='c'?{role:'c'}:{role:'f',fid});if(kind==='f'&&!NET.issued.includes(fid))NET.issued.push(fid);return mkKeyStr({u:c.u,g:c.g,s:r.secret});}
function startNetTimer(){clearInterval(NET.timer);NET.timer=setInterval(()=>{if(!NET.cfg||NET.busy||document.hidden)return;if(NET.dirty&&!netLocked())return;netRun('Syncing',netPull);},90000);}
function netInit(){let t=null;try{t=localStorage.getItem('galaxyforge.net');}catch(e){}if(!t)return;try{NET.cfg=JSON.parse(t);}catch(e){return;}netApplyRole();startNetTimer();let un=false;try{un=!!localStorage.getItem('galaxyforge.netdirty');}catch(e){}
 if(un&&NET.cfg.k==='f'&&loadSnap()){NET.dirty=true;NET.editN=1;netRun('Saving your changes',async()=>{await netPushFaction();await netPull();});}else netRun('Syncing',netPull);}
/* ---- UI ---- */
const lnk=(txt,fn,title)=>h('a',{href:'#',title:title||'Show on the map',style:'color:#7fd0ff;text-decoration:underline dotted;cursor:pointer',onclick:e=>{e.preventDefault();e.stopPropagation();fn();}},txt);
const goSys=i=>{const s=S.systems[i];if(!s)return;select('system',i);flyTo(s.x,s.y,2.2);if(window.__MOBILE)closeSheet();};
const goFleet=id=>{const f=(S.fleets||[]).find(q=>q.id===id);if(!f)return;const P=fleetPos(f);select('fleet',id);flyTo(P.x,P.y,2.4);if(window.__MOBILE)closeSheet();};
const sysLnk=i=>S.systems[i]?lnk(S.systems[i].name,()=>goSys(i)):'?';
const fleetLnk=id=>{const f=(S.fleets||[]).find(q=>q.id===id);return f?lnk(f.name,()=>goFleet(id),'Fly to this fleet'):'a fleet';};
const fleetFrom=f=>f.dock&&f.dock.sys!=null?f.dock.sys:(f.route?f.route.to:null);
function reqLine(r){if(r.type==='claim'){const fl=fleetsAt(r.fid,r.sys);return['Claim ',sysLnk(r.sys),...(fl.length?[' — backed by ',...fl.flatMap((f,i)=>i?[', ',fleetLnk(f.id)]:[fleetLnk(f.id)])]:[])];}
 const f=(S.fleets||[]).find(q=>q.id===r.fleet),from=f?fleetFrom(f):null;
 return[r.mode==='travel'?'Send ':'Move ',fleetLnk(r.fleet),...(from!=null?[' from ',sysLnk(from)]:[]),r.mode==='travel'?' towards ':' to ',sysLnk(r.to)];}
const reqErr=r=>{if(r.type==='claim')return claimCheck(r.fid,r.sys);const f=(S.fleets||[]).find(q=>q.id===r.fleet);if(!f||f.faction!==r.fid)return'that fleet no longer exists';if(!S.systems[r.to])return'bad destination';return null;};
/* what approving would do, in words */
function effectLine(r){const fc=factionById(r.fid),fn=fc?fc.name:'the faction';
 if(r.type==='claim'){const s=S.systems[r.sys],o=s&&s._own?ownerName(s._own):'nobody';return[sysLnk(r.sys),` changes hands from ${o} to ${fn}; the territory around it is redrawn (+1 system for ${fn}).`];}
 const f=(S.fleets||[]).find(q=>q.id===r.fleet),from=f?fleetFrom(f):null;
 return[fleetLnk(r.fleet),r.mode==='travel'?[' leaves ',from!=null?sysLnk(from):'its position',' and starts travelling to ',sysLnk(r.to),' (0% of the way; you can adjust it in the Fleets tab).']:[' moves from ',from!=null?sysLnk(from):'its position',' and docks at ',sysLnk(r.to),'.']].flat();}
function previewPoints(){const pts=[];for(const r of(NET.prev?NET.prev.reqs:[])){if(r.type==='claim'){const s=S.systems[r.sys];if(s)pts.push([s.x,s.y]);}else{const f=(S.fleets||[]).find(q=>q.id===r.fleet),s=S.systems[r.to];if(f){const P=fleetPos(f);pts.push([P.x,P.y]);}if(s)pts.push([s.x,s.y]);}}return pts;}
function previewFit(){const p=previewPoints();if(!p.length)return;if(window.__MOBILE)closeSheet();
 const xs=p.map(a=>a[0]),ys=p.map(a=>a[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);V.x=(x0+x1)/2;V.y=(y0+y1)/2;
 V.k=p.length>1?clamp(Math.min(cssW*.7/Math.max(60,x1-x0),cssH*.7/Math.max(60,y1-y0)),.5,3):Math.max(V.k,2.2);draw();}
function previewCard(){const pv=NET.prev,ok=pv.ok,bad=pv.reqs.filter(reqErr),good=pv.reqs.filter(r=>!reqErr(r));const names=[...new Set(pv.reqs.map(r=>(factionById(r.fid)||{}).name||'?'))];
 const lines=ok?good.slice(0,8).map(r=>h('div',{style:'margin:4px 0'},'• ',...effectLine(r))):[h('div',{class:'note'},'Nothing changes in the galaxy. '+names.join(', ')+' will see the request as denied.')];
 const note=h('input',{type:'text',placeholder:'Reason to show the player (optional)',value:NET.prevNote||'',oninput:e=>{NET.prevNote=e.target.value;}});
 return h('div',{style:`border:1px solid ${ok?'#6be3a0':'#ff6b7a'};border-radius:10px;padding:8px 10px;margin:8px 0;background:#0c1322`},
  h('b',null,`${ok?'✓ Approve':'✕ Deny'} ${pv.reqs.length} request${pv.reqs.length>1?'s':''} — preview`),
  ...(ok&&good.length>8?[h('div',{class:'note'},`…and ${good.length-8} more`)]:[]),...lines,
  ...(ok&&bad.length?[h('div',{class:'note',style:'color:#ffb3b3'},`⚠ ${bad.length} can’t be applied right now and will stay pending: `+bad.slice(0,3).map(r=>reqErr(r)).join('; '))]:[]),
  ok?null:note,
  h('div',{class:'btns'},btn(ok?'Confirm approve':'Confirm deny',()=>{const list=pv.reqs,n=NET.prevNote||'';NET.prev=null;draw();netRun(ok?'Approving':'Denying',()=>netDecideMany(list,ok,n));},'sm '+(ok?'pri':'dng')),btn('Cancel',()=>{NET.prev=null;draw();renderPanel();},'sm'),btn('🔍 Show on map',previewFit,'sm')));}
function drawNetPreview(c,E){const pv=NET.prev;if(!pv||!NET.cfg)return;const{X,Y,ls}=E;c.save();c.lineWidth=3.2;c.shadowColor="rgba(0,0,0,.9)";c.shadowBlur=4;c.font=`600 ${11*ls}px system-ui,sans-serif`;
 for(const r of pv.reqs){const fc=factionById(r.fid),col=pv.ok?(fc?fc.color:'#6be3a0'):'#ff6b7a',bad=!!reqErr(r);c.strokeStyle=bad?'#888':col;c.fillStyle=bad?'#888':col;
  if(r.type==='claim'){const s=S.systems[r.sys];if(!s)continue;const x=X(s.x),y=Y(s.y);c.setLineDash([5,4]);c.beginPath();c.arc(x,y,16*ls,0,TAU);c.stroke();c.setLineDash([]);c.globalAlpha=.18;c.beginPath();c.arc(x,y,16*ls,0,TAU);c.fill();c.globalAlpha=1;c.textAlign='center';c.fillText(pv.ok?'+ claim':'✕',x,y-20*ls);}
  else{const f=(S.fleets||[]).find(q=>q.id===r.fleet),s=S.systems[r.to];if(!f||!s)continue;const P=fleetPos(f),a=[X(P.x),Y(P.y)],b=[X(s.x),Y(s.y)];
   c.setLineDash([7,5]);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();c.setLineDash([]);
   const ang=Math.atan2(b[1]-a[1],b[0]-a[0]);c.save();c.translate(b[0],b[1]);c.rotate(ang);c.beginPath();c.moveTo(-6*ls,-5*ls);c.lineTo(2*ls,0);c.lineTo(-6*ls,5*ls);c.stroke();c.restore();
   c.beginPath();c.arc(b[0],b[1],13*ls,0,TAU);c.stroke();c.textAlign='center';c.fillText(pv.ok?(r.mode==='travel'?'en route':'ghost'):'✕',b[0],b[1]-17*ls);
   c.globalAlpha=.9;c.beginPath();c.arc(a[0],a[1],8*ls,0,TAU);c.stroke();c.globalAlpha=1;}}
 c.restore();}
const reqText=r=>r.type==='claim'?`Claim ${(S.systems[r.sys]||{}).name||'?'}`:`${r.mode==='travel'?'Send':'Move'} ${(((S.fleets||[]).find(f=>f.id===r.fleet))||{}).name||'a fleet'} ${r.mode==='travel'?'towards':'to'} ${(S.systems[r.to]||{}).name||'?'}`;
function tabNet(){const out=[];const c=NET.cfg;const copyBox=(val)=>{const ta=h('textarea',{readonly:true,rows:4,style:'width:100%;font:11px monospace;word-break:break-all'});ta.value=val;return h('div',null,ta,h('div',{class:'btns'},btn('Copy key',async()=>{try{await navigator.clipboard.writeText(val);toast('Key copied');}catch(e){ta.select();document.execCommand&&document.execCommand('copy');toast('Key selected — copy it');}},'sm pri'),btn('📱 Copy phone link',async()=>{const link='https://bogey2711-web.github.io/galaxy-forge/#'+val;try{await navigator.clipboard.writeText(link);toast('Phone link copied — it opens the phone version and signs in');}catch(e){toast(link,8000);}},'sm')));};
 if(NET.status)out.push(h('div',{class:'note',style:'border-color:#4cc2ff'},NET.status));
 if(!c){
  const kt=h('textarea',{rows:3,placeholder:'GFK2.…',style:'width:100%;font:11px monospace'});
  out.push(sec('Join a shared galaxy',h('div',{class:'note'},'Paste the galaxy key you were sent. It connects this app to the galaxy on its galaxy server and gives you the access that key carries.'),kt,h('div',{class:'btns'},btn('Join',()=>netRun('Joining',()=>netJoin(kt.value)),'pri'))));
  const rp=h('input',{type:'text',placeholder:'https://your-server.workers.dev'}),tk=h('input',{type:'password',placeholder:'Create password'});
  out.push(sec('Host this galaxy on your server',h('div',{class:'note'},'Stores this galaxy on your own galaxy server (setup steps are in the server folder of the repository). Keys you hand out contain only the galaxy’s address and a personal secret — never a storage password — and the server decides what each key may change.'),
   h('label',{class:'ctl'},h('span',{class:'lbl'},'Server'),rp),h('label',{class:'ctl'},h('span',{class:'lbl'},'Password'),tk),h('div',{class:'btns'},btn('Store galaxy',()=>netRun('Storing',()=>netHost(rp.value,tk.value)),'pri'))));
  return out;}
 const fc=netLocked()?factionById(c.f):null;
 out.push(sec('Connection',h('div',{class:'row'},h('b',null,c.k==='c'?'✦ Celestial — full access':'⚑ '+(fc?fc.name:'Faction '+c.f)),h('span',{style:'flex:1'}),h('span',{class:'meta'},'rev '+NET.rev)),
  h('div',{class:'note'},`${c.u.replace('https://','')}${NET.last?' · synced '+new Date(NET.last).toLocaleTimeString():''}${NET.dirty?(c.k==='f'?' · saving soon…':' · unpublished changes'):''}`),
  h('div',{class:'btns'},btn('⟳ Sync now',()=>netRun('Syncing',async()=>{if(NET.dirty&&c.k==='f')await netPushFaction();else if(NET.dirty&&!confirm('You have unpublished changes. Syncing discards them. Continue?'))return;await netPull();}),'sm'),
   c.k==='c'?btn('⬆ Publish changes',()=>netRun('Publishing',async()=>{await netPushWorld();toast('Galaxy published');}),'sm pri'):btn('⬆ Save my changes',()=>netRun('Saving',async()=>{await netPushFaction();toast('Saved');}),'sm pri'),
   btn('Disconnect',netLeave,'sm dng'))));
 if(c.k==='c'){
  const fsel=h('select',null,S.factions.map(f=>h('option',{value:f.id},f.name)));const keyOut=h('div');if(NET.newKey)keyOut.append(h('div',{class:'note',style:'color:#7be08a'},'New key for '+NET.newKey.label+' — copy it now and send it to them; it can’t be shown again.'),copyBox(NET.newKey.key));
  out.push(sec('Create a key',h('div',{class:'note'},'Celestial key: full access to edit the galaxy. Faction key: that faction only — it can rename and customise its own systems and planets, its ship classes, and its fleets’ ships, and send requests to you. Making a new faction key stops the old one for that faction working.'),
   h('div',{class:'btns'},btn('✦ Celestial key',()=>netRun('Creating key',async()=>{NET.newKey={label:'a celestial',key:await netMakeKey('c')};}),'sm')),
   h('div',{class:'row'},fsel,btn('⚑ Faction key',()=>netRun('Creating key',async()=>{const fid=+fsel.value;if(NET.dirty&&!confirm('Making a faction key also publishes your unpublished changes. Continue?'))return;NET.newKey={label:(factionById(fid)||{}).name||'a faction',key:await netMakeKey('f',fid)};}),'sm')),keyOut,
   h('div',{class:'note'},'Keys issued: '+(S.factions.filter(f=>NET.issued.includes(f.id)).map(f=>f.name).join(', ')||'no faction keys yet'))));
  const pend=NET.reqs.filter(r=>r._pending);
  const bulk=(list,ok)=>{if(!list.length)return;NET.prev={reqs:list,ok};NET.prevNote='';renderPanel();previewFit();draw();};
  const ACT=[['claim','claims'],['move','moves']];
  const one=r=>{const err=reqErr(r);
   return h('div',{class:'item',style:'display:block'},h('div',null,...reqLine(r)),
    r.type==='claim'?h('div',{class:'note'},(S.systems[r.sys]&&S.systems[r.sys]._own?'Currently held by '+ownerName(S.systems[r.sys]._own)+'. ':'Unclaimed. ')+(err?'⚠ '+err:'✓ adjacent, fleet present')):(err?h('div',{class:'note'},'⚠ '+err):null),
    r.note?h('div',{class:'note'},'“'+r.note+'”'):null,
    h('div',{class:'btns'},btn('Approve…',()=>bulk([r],true),'sm pri'),btn('Deny…',()=>bulk([r],false),'sm dng')));};
  const allBar=pend.length?[h('div',{class:'btns'},btn(`✓ Approve all (${pend.length})`,()=>bulk(pend,true,'everything'),'sm pri'),btn(`✕ Deny all (${pend.length})`,()=>bulk(pend,false),'sm dng')),
   ...ACT.map(([t,lb])=>{const l=pend.filter(r=>r.type===t);return l.length?h('div',{class:'btns'},btn(`✓ All ${lb} (${l.length})`,()=>bulk(l,true,'all '+lb),'sm'),btn(`✕ All ${lb} (${l.length})`,()=>bulk(l,false),'sm dng')):null;})]:[];
  NET.open=NET.open||new Set();
  const groups=S.factions.map(f=>[f,pend.filter(r=>r.fid===f.id)]).filter(g=>g[1].length);
  out.push(sec(`Requests (${pend.length})`,...(NET.prev?[previewCard()]:[]),...(pend.length?[...allBar,...groups.map(([f,list])=>{const open=NET.open.has(f.id);
   return h('div',{style:`border:1px solid ${f.color};border-radius:8px;margin:8px 0;padding:6px 8px`},
    h('div',{class:'row',style:'cursor:pointer',onclick:()=>{open?NET.open.delete(f.id):NET.open.add(f.id);renderPanel();}},h('span',null,open?'▾':'▸'),h('b',{style:`color:${f.color};flex:1`},f.name),h('span',{class:'meta'},list.length+' request'+(list.length>1?'s':''))),
    h('div',{class:'btns'},btn('✓ All',()=>bulk(list,true,f.name),'sm pri'),btn('✕ All',()=>bulk(list,false),'sm dng'),
     ...ACT.map(([t,lb])=>{const l=list.filter(r=>r.type===t);return l.length?[btn(`✓ ${lb} (${l.length})`,()=>bulk(l,true,f.name+' '+lb),'sm'),btn(`✕ ${lb} (${l.length})`,()=>bulk(l,false),'sm dng')]:null;})),
    ...(open?list.map(one):[]));})]:[h('div',{class:'note'},'No pending requests.')])));
  const ST=h('div');const drawST=()=>{ST.innerHTML='';shipTypes().forEach((t,i)=>ST.append(h('div',{class:'row',style:'gap:4px'},h('input',{type:'text',value:t[1],style:'flex:1',oninput:e=>{ensureTypes()[i][1]=e.target.value;saveSoon();}}),h('span',{class:'meta'},t[0]),btn('✕',()=>{if(S.fleets&&S.fleets.some(f=>f.ships.some(s=>s.type===t[0]))&&!confirm('Ships use this type. Remove anyway?'))return;ensureTypes().splice(i,1);saveSoon();drawST();},'sm dng'))));};drawST();
  const nt=h('input',{type:'text',placeholder:'New type, e.g. Dreadnought',style:'flex:1'});
  out.push(sec('Ship types (set by the galaxy owner)',h('div',{class:'note'},'Factions pick their ship classes from these types. Rename or add types here.'),ST,h('div',{class:'row'},nt,btn('+ Add',()=>{const nm=nt.value.trim();if(!nm)return;const T=ensureTypes();let id=nm.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'type';while(T.some(t=>t[0]===id))id+='2';T.push([id,nm]);nt.value='';saveSoon();drawST();},'sm'))));}
 else{ // faction
  if(!fc){out.push(h('div',{class:'note'},'Your faction is not in this galaxy any more.'));return out;}
  const CL=h('div');const drawCL=()=>{CL.innerHTML='';fc.classes=fc.classes||[];if(!fc.classes.length)CL.append(h('div',{class:'note'},'No classes yet — add the ship designs your faction fields.'));
   fc.classes.forEach((k,i)=>CL.append(h('div',{class:'row',style:'gap:4px'},h('input',{type:'text',value:k.name,placeholder:'Class name',style:'flex:1;min-width:90px',oninput:e=>{const old=k.name;k.name=e.target.value;(S.fleets||[]).forEach(f=>f.faction===fc.id&&f.ships.forEach(s=>{if(s.cls===old)s.cls=k.name;}));saveSoon();}}),
    h('select',{style:'max-width:120px',onchange:e=>{k.type=e.target.value;saveSoon();}},shipTypes().map(([v,t])=>h('option',{value:v,selected:k.type===v},t))),btn('✕',()=>{fc.classes.splice(i,1);saveSoon();drawCL();},'sm dng'))));};drawCL();
  out.push(sec('Ship classes',h('div',{class:'note'},'Classes are the designs unique to your faction. Each belongs to a ship type chosen by the galaxy owner. Give ships in your fleets a class in the Fleets tab.'),CL,h('div',{class:'btns'},btn('+ New class',()=>{fc.classes=fc.classes||[];fc.classes.push({name:'New class',type:shipTypes()[0][0],note:''});saveSoon();drawCL();},'sm'))));
  const note=h('input',{type:'text',placeholder:'Message for the celestials (optional)'});
  const cs=(S.fleets||[]).filter(f=>f.faction===c.f);const fs=h('select',null,cs.map(f=>h('option',{value:f.id},f.name)));const md=h('select',null,h('option',{value:'dock'},'Dock there'),h('option',{value:'travel'},'Travel towards it'));
  out.push(sec('Requests to the celestials',h('div',{class:'note'},'To take a system you must hold an adjacent one and have a fleet docked at the system you want. Fleet moves are carried out once approved.'),h('label',{class:'ctl'},h('span',{class:'lbl'},'Message'),note),
   h('div',{class:'btns'},btn('Claim an adjacent system…',()=>startPick('Click the system you want to claim',i=>{const e=claimCheck(c.f,i);if(e){toast(e,4500);return;}netRun('Sending request',async()=>{await netSendRequest({type:'claim',sys:i,note:note.value});await netPull();toast('Request sent');});}),'sm pri')),
   cs.length?h('div',null,h('div',{class:'row'},fs,md),h('div',{class:'btns'},btn('Move that fleet to…',()=>startPick('Click the destination system',i=>netRun('Sending request',async()=>{await netSendRequest({type:'move',fleet:+fs.value,to:i,mode:md.value,note:note.value});await netPull();toast('Request sent');})),'sm pri'))):h('div',{class:'note'},'Create a fleet in the Fleets tab to request moves.')));
  out.push(sec('My requests',...(NET.reqs.length?NET.reqs.map(r=>{const d=NET.decs[r.id];return h('div',{class:'item',style:'display:block'},reqText(r),h('div',{class:'note',style:`color:${d?(d.status==='approved'?'#7be08a':'#ff8a8a'):'#c9d3e6'}`},d?(d.status==='approved'?'✓ Approved':'✕ Denied')+(d.note?' — '+d.note:''):'… waiting for the celestials'));}):[h('div',{class:'note'},'Nothing sent yet.')])));}
 return out;}
const ensureTypes=()=>{if(!S.shipTypes||!S.shipTypes.length)S.shipTypes=SHIP_TYPES.map(t=>t.slice());return S.shipTypes;};
/* ---- lock down what a faction key may touch ---- */
{const _st=setTool;setTool=function(t){if(netLocked()&&t!=='select'){toast('Your key only allows selecting and viewing the map');t='select';}return _st(t);};}
{const _os=openSystem;openSystem=function(i){_os(i);const m=$('#modal');if(m)m.classList.toggle('ro',!!(netLocked()&&S.systems[i]._own!==netFid()));};}
{const _ri=renderInspector;renderInspector=function(){_ri();const el=$('#inspector');if(!el)return;let ro=false;if(netLocked()&&SEL){if(SEL.type==='system')ro=sysOwner(SEL.id)!==netFid();else if(SEL.type==='object'){const o=S.objects.find(q=>q.id===SEL.id);ro=!o||o.owner!==netFid();}else ro=true;}el.classList.toggle('ro',ro);};}
setTimeout(netInit,600);

/* ================= GALAXY KEYS — shared galaxies stored in a GitHub repository ================= */
/* The galaxy lives in <repo>/galaxy/: world.json (signed by the celestials), factions/<id>.json (signed by that faction's key),
   requests/<id>.json (signed by the asking faction), decisions/<id>.json (signed by the celestials).
   Every client verifies signatures and only merges what the signer is allowed to change, so a key can't overwrite what it doesn't own. */
const NET={cfg:null,rev:0,wts:0,fpub:{},pk:{},reqs:[],decs:{},dirty:false,busy:false,quiet:false,status:'',last:0,timer:null,pushT:null};
const ALLTABS=TABS.slice();
const netRole=()=>NET.cfg?NET.cfg.k:null;          // 'c' celestial, 'f' faction, null = offline
const netLocked=()=>NET.cfg&&NET.cfg.k==='f';
const netFid=()=>NET.cfg&&NET.cfg.k==='f'?NET.cfg.f:null;
const b64s=s=>btoa(unescape(encodeURIComponent(s)));
const unb64s=s=>decodeURIComponent(escape(atob(s)));
const b64u={enc:s=>b64s(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),dec:s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return unb64s(s);}};
/* ---- signatures (ECDSA P-256 via WebCrypto) ---- */
const ECP={name:'ECDSA',namedCurve:'P-256'},ECH={name:'ECDSA',hash:'SHA-256'};
async function genPair(){const k=await crypto.subtle.generateKey(ECP,true,['sign','verify']);return{pub:await crypto.subtle.exportKey('jwk',k.publicKey),priv:await crypto.subtle.exportKey('jwk',k.privateKey)};}
async function signStr(priv,str){const k=await crypto.subtle.importKey('jwk',priv,ECP,false,['sign']);const sg=await crypto.subtle.sign(ECH,k,new TextEncoder().encode(str));let s='';new Uint8Array(sg).forEach(b=>s+=String.fromCharCode(b));return btoa(s);}
async function verStr(pub,str,sig){try{if(!pub)return false;const k=await crypto.subtle.importKey('jwk',pub,ECP,false,['verify']);return await crypto.subtle.verify(ECH,k,Uint8Array.from(atob(sig),c=>c.charCodeAt(0)),new TextEncoder().encode(str));}catch(e){return false;}}
/* ---- GitHub contents API ---- */
async function ghReq(c,method,path,body,raw){const url=`https://api.github.com/repos/${c.r}/contents/${path}`+(method==='GET'?`?ref=${encodeURIComponent(c.b||'main')}&t=${Date.now()}`:'');
 const r=await fetch(url,{method,headers:{Authorization:'Bearer '+c.t,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json'},body:body?JSON.stringify(body):undefined,cache:'no-store'});
 if(r.status===404)return null;if(!r.ok){const e=new Error(r.status===401?'GitHub rejected the key’s token (401) — it may have expired or been revoked':r.status===403?'GitHub refused (403) — rate limit or the token lacks write access':'GitHub error '+r.status);e.status=r.status;throw e;}
 return raw?await r.text():await r.json();}
async function ghGet(c,path){const j=await ghReq(c,'GET',path);if(!j||Array.isArray(j))return j;const text=(j.encoding==='base64'&&j.content)?unb64s(j.content.replace(/\n/g,'')):await ghReq(c,'GET',path,null,true);return{text,sha:j.sha};}
async function ghPut(c,path,text,sha,msg){const b={message:msg||'Galaxy Forge update',content:b64s(text),branch:c.b||'main'};if(sha)b.sha=sha;return await ghReq(c,'PUT',path,b);}
async function ghList(c,dir){const j=await ghReq(c,'GET',dir);return Array.isArray(j)?j.map(x=>x.name):[];}
const wrapSigned=async(priv,obj)=>{const payload=typeof obj==='string'?obj:JSON.stringify(obj);return JSON.stringify({payload,sig:await signStr(priv,payload)});};
/* ---- keys & config ---- */
const mkKeyStr=k=>'GFK1.'+b64u.enc(JSON.stringify(k));
function parseKey(s){s=(s||'').trim();if(!s.startsWith('GFK1.'))throw new Error('That is not a galaxy key (it should start with GFK1.)');let k;try{k=JSON.parse(b64u.dec(s.slice(5)));}catch(e){throw new Error('That key is damaged — copy the whole thing');}
 if(!k||!k.r||!k.t||!k.wp||!k.pk||(k.k!=='c'&&k.k!=='f'))throw new Error('That key is incomplete');if(k.k==='f'&&k.f==null)throw new Error('Faction key without a faction');return k;}
const saveNetCfg=()=>{try{NET.cfg?localStorage.setItem('galaxyforge.net',JSON.stringify(NET.cfg)):localStorage.removeItem('galaxyforge.net');}catch(e){}};
function netApplyRole(){const keep=netLocked()?['net','fleets','display','export']:null;TABS.splice(0,TABS.length,...ALLTABS.filter(t=>!keep||keep.includes(t[0])));if(!TABS.some(t=>t[0]===TAB))TAB=netLocked()?'net':'galaxy';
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
 return(Array.isArray(ships)?ships:[]).slice(0,80).filter(x=>x&&types.has(x.type)).map(x=>({named:!!x.named,name:String(x.name||'').slice(0,60),type:x.type,cls:(!strict||cl.has(x.cls))?String(x.cls||'').slice(0,40):'',count:Math.max(1,Math.min(999,x.count|0||1))}));};
function mergePkg(fid,pk,wts){const fc=factionById(fid);if(!fc||!pk)return;const types=new Set(shipTypes().map(t=>t[0]));
 if(Array.isArray(pk.classes)&&(pk.cts||0)>wts)fc.classes=pk.classes.filter(x=>x&&typeof x.name==='string'&&x.name.trim()&&types.has(x.type)).slice(0,60).map(x=>({name:x.name.slice(0,40),type:x.type,note:String(x.note||'').slice(0,200)}));
 for(const[i,e]of Object.entries(pk.sys||{})){const s=S.systems[+i];if(!s||s._own!==fid||!e||!(e.ts>wts))continue;if(typeof e.name==='string'&&e.name.trim())s.name=e.name.slice(0,60);
  if(e.d&&typeof e.d==='object'&&Array.isArray(e.d.stars)&&Array.isArray(e.d.planets)){s.d=e.d;delete s._d;}}
 S.fleets=S.fleets||[];
 for(const e of pk.fleets||[]){if(!e||!(e.ts>wts))continue;let f=S.fleets.find(q=>q.id===e.id);
  if(f){if(f.faction!==fid)continue;}
  else{if(Math.floor(e.id/1e6)!==fid)continue;const ds=e.dock&&e.dock.sys;if(!S.systems[ds]||S.systems[ds]._own!==fid)continue;f={id:e.id,name:'Fleet',faction:fid,ships:[],status:'docked',dock:{sys:ds,loc:'sys'},pos:null,route:null,patrol:null,showArea:true};S.fleets.push(f);}
  if(typeof e.name==='string'&&e.name.trim())f.name=e.name.slice(0,60);f.ships=cleanShips(e.ships,fc,true);}}
/* ---- pull ---- */
async function netPull(){const c=NET.cfg;const cur=await ghGet(c,'galaxy/world.json');if(!cur)throw new Error('No galaxy has been published in that repository yet');
 const o=JSON.parse(cur.text);if(!(await verStr(c.wp,o.payload,o.sig)))throw new Error('The galaxy file’s signature is invalid — it was not written by a celestial key');
 const p=JSON.parse(o.payload);NET.quiet=true;try{const keepShow=S&&S.show,v={x:V.x,y:V.y,k:V.k};
  if(!loadProject(JSON.stringify(p.world),true))throw new Error('The galaxy file could not be loaded');
  if(keepShow)S.show=Object.assign(S.show,keepShow);V.x=v.x;V.y=v.y;V.k=v.k;
  NET.rev=p.rev;NET.wts=p.ts;NET.fpub=p.fpub||{};NET.pk={};
  for(const nm of await ghList(c,'galaxy/factions')){const fid=+nm.replace('.json','');if(!(fid>0)||!NET.fpub[fid])continue;const g=await ghGet(c,'galaxy/factions/'+nm);if(!g)continue;let w;try{w=JSON.parse(g.text);}catch(e){continue;}
   if(!(await verStr(NET.fpub[fid],w.payload,w.sig)))continue;let pk;try{pk=JSON.parse(w.payload);}catch(e){continue;}if(pk.fid!==fid)continue;NET.pk[fid]=pk;mergePkg(fid,pk,NET.wts);}
  recomputeOwnership();
  // requests & decisions
  const reqNames=await ghList(c,'galaxy/requests'),decNames=new Set((await ghList(c,'galaxy/decisions')).map(n=>n.replace('.json','')));NET.reqs=[];NET.decs={};
  const mine=netFid();
  for(const nm of reqNames.slice(-80)){const id=nm.replace('.json','');if(mine!=null&&!id.endsWith('-'+mine))continue;
   if(mine==null&&decNames.has(id))continue;                       // celestials only need undecided ones
   const g=await ghGet(c,'galaxy/requests/'+nm);if(!g)continue;let w,r;try{w=JSON.parse(g.text);r=JSON.parse(w.payload);}catch(e){continue;}
   if(!(await verStr(NET.fpub[r.fid],w.payload,w.sig)))continue;r._pending=!decNames.has(id);NET.reqs.push(r);
   if(decNames.has(id)){const d=await ghGet(c,'galaxy/decisions/'+nm);try{const dw=JSON.parse(d.text);if(await verStr(c.wp,dw.payload,dw.sig))NET.decs[id]=JSON.parse(dw.payload);}catch(e){}}}
  NET.reqs.sort((a,b)=>b.ts-a.ts);
  NET.dirty=false;NET.last=Date.now();SEL=null;}finally{NET.quiet=false;}
 if(netLocked()&&!S.factions.some(f=>f.id===NET.cfg.f))toast('Your faction no longer exists in this galaxy',5000);
 netApplyRole();}
/* ---- push (celestial: whole world, faction: own package) ---- */
async function netPushWorld(){const c=NET.cfg;if(!c||c.k!=='c')throw new Error('Only a celestial key can publish the galaxy');
 const cur=await ghGet(c,'galaxy/world.json');
 if(cur){const o=JSON.parse(cur.text);if(!(await verStr(c.wp,o.payload,o.sig)))throw new Error('The published galaxy failed verification');if(JSON.parse(o.payload).rev!==NET.rev)throw new Error('Someone else changed the galaxy — press Sync first');}
 const rev=NET.rev+1,ts=Date.now();const payload=`{"rev":${rev},"ts":${ts},"fpub":${JSON.stringify(NET.fpub||{})},"world":${serialize()}}`;
 await ghPut(c,'galaxy/world.json',await wrapSigned(c.pk,payload),cur&&cur.sha,'Galaxy r'+rev);NET.rev=rev;NET.wts=ts;NET.dirty=false;NET.last=Date.now();}
function buildPkg(){const fid=netFid(),old=NET.pk[fid]||{sys:{},fleets:[]},now=Date.now();const cmp=e=>{const x=Object.assign({},e);delete x.ts;return JSON.stringify(x);};
 const pk={fid,sys:{},fleets:[]};const fc=factionById(fid);
 S.systems.forEach((s,i)=>{if(s._own!==fid)return;const e={name:s.name};if(s.d)e.d=s.d;const o=old.sys&&old.sys[i];e.ts=o&&cmp(o)===cmp(e)?o.ts:now;pk.sys[i]=e;});
 (S.fleets||[]).filter(f=>f.faction===fid).forEach(f=>{const e={id:f.id,name:f.name,ships:f.ships,dock:{sys:f.dock&&f.dock.sys}};const o=(old.fleets||[]).find(q=>q.id===f.id);e.ts=o&&cmp(o)===cmp(e)?o.ts:now;pk.fleets.push(e);});
 pk.classes=(fc&&fc.classes)||[];pk.cts=JSON.stringify(old.classes||[])===JSON.stringify(pk.classes)?(old.cts||0):now;return pk;}
async function netPushFaction(){const c=NET.cfg;if(!netLocked())return;const pk=buildPkg();const path='galaxy/factions/'+c.f+'.json';const cur=await ghGet(c,path);
 await ghPut(c,path,await wrapSigned(c.pk,pk),cur&&cur.sha,'Faction '+c.f+' edits');NET.pk[c.f]=pk;NET.dirty=false;NET.last=Date.now();}
function netMarkDirty(){if(!NET.cfg||NET.quiet)return;NET.dirty=true;if(netLocked()){clearTimeout(NET.pushT);NET.pushT=setTimeout(()=>{if(!NET.busy)netRun('Saving your changes',netPushFaction);},6000);}}
{const _ss=saveSoon;saveSoon=function(){_ss();netMarkDirty();};}
/* ---- requests ---- */
async function netSendRequest(r){const c=NET.cfg;const id=Date.now().toString(36)+'-'+c.f;const w=await wrapSigned(c.pk,Object.assign({id,fid:c.f,ts:Date.now()},r));await ghPut(c,'galaxy/requests/'+id+'.json',w,null,'Request '+id);}
async function netDecide(req,ok,note){const c=NET.cfg;if(ok){
  if(req.type==='claim'){const e=claimCheck(req.fid,req.sys);if(e)throw new Error('Can’t approve: '+e);claimSystemsFor(req.fid,[req.sys]);}
  else if(req.type==='move'){const f=(S.fleets||[]).find(q=>q.id===req.fleet);if(!f||f.faction!==req.fid)throw new Error('That fleet no longer exists');if(!S.systems[req.to])throw new Error('Bad destination');
   const from=f.dock&&f.dock.sys!=null?f.dock.sys:(f.route?f.route.to:req.to);
   if(req.mode==='travel'){f.status='route';f.route={mode:'dest',rid:null,from,to:req.to,t:0};f.dock={sys:from,loc:'sys'};}else{f.status='docked';f.dock={sys:req.to,loc:'sys'};f.route=null;f.pos=null;}f._pk=null;}
  await netPushWorld();}
 await ghPut(c,'galaxy/decisions/'+req.id+'.json',await wrapSigned(c.pk,{id:req.id,status:ok?'approved':'denied',note:note||'',ts:Date.now()}),null,'Decision '+req.id);
 NET.reqs=NET.reqs.filter(q=>q.id!==req.id);draw();}
/* ---- host / join / keys ---- */
async function netHost(repo,branch,token){repo=repo.trim().replace(/^https?:\/\/github\.com\//,'').replace(/\.git$/,'').replace(/\/$/,'');token=token.trim();if(!/^[\w.-]+\/[\w.-]+$/.test(repo))throw new Error('Repository should look like owner/name');if(!token)throw new Error('Paste a GitHub token with write access to that repository');
 const c={r:repo,b:(branch||'main').trim(),t:token,k:'c'};if(await ghGet(c,'galaxy/world.json'))throw new Error('That repository already hosts a galaxy — join it with a celestial key, or pick another repository');
 const pr=await genPair();c.wp=pr.pub;c.pk=pr.priv;NET.cfg=c;NET.rev=0;NET.fpub={};NET.pk={};try{await netPushWorld();}catch(e){NET.cfg=null;throw e;}saveNetCfg();netApplyRole();toast('Galaxy published — now create keys to share it');}
async function netJoin(str){const k=parseKey(str);NET.cfg=k;NET.rev=0;try{await netPull();}catch(e){NET.cfg=null;netApplyRole();throw e;}saveNetCfg();startNetTimer();toast(k.k==='c'?'Joined as a celestial':'Joined as '+((factionById(k.f)||{}).name||'a faction'));}
function netLeave(){if(!confirm('Disconnect from this shared galaxy? The local copy stays, but it will stop syncing.'))return;NET.cfg=null;NET.reqs=[];clearInterval(NET.timer);saveNetCfg();netApplyRole();}
async function netMakeKey(kind,fid){const c=NET.cfg;let k;if(kind==='c')k={r:c.r,b:c.b,t:c.t,k:'c',wp:c.wp,pk:c.pk};
 else{const pr=await genPair();NET.fpub[fid]=pr.pub;await netPushWorld();k={r:c.r,b:c.b,t:c.t,k:'f',f:fid,wp:c.wp,pk:pr.priv};}
 return mkKeyStr(k);}
function startNetTimer(){clearInterval(NET.timer);NET.timer=setInterval(()=>{if(!NET.cfg||NET.busy||document.hidden)return;if(NET.dirty)return;netRun('Syncing',netPull);},90000);}
function netInit(){let t=null;try{t=localStorage.getItem('galaxyforge.net');}catch(e){}if(!t)return;try{NET.cfg=JSON.parse(t);}catch(e){return;}netApplyRole();startNetTimer();netRun('Syncing',netPull);}
/* ---- UI ---- */
const reqText=r=>r.type==='claim'?`Claim ${(S.systems[r.sys]||{}).name||'?'}`:`${r.mode==='travel'?'Send':'Move'} ${(((S.fleets||[]).find(f=>f.id===r.fleet))||{}).name||'a fleet'} ${r.mode==='travel'?'towards':'to'} ${(S.systems[r.to]||{}).name||'?'}`;
function tabNet(){const out=[];const c=NET.cfg;const copyBox=(val)=>{const ta=h('textarea',{readonly:true,rows:4,style:'width:100%;font:11px monospace;word-break:break-all'});ta.value=val;return h('div',null,ta,h('div',{class:'btns'},btn('Copy key',async()=>{try{await navigator.clipboard.writeText(val);toast('Key copied');}catch(e){ta.select();document.execCommand&&document.execCommand('copy');toast('Key selected — copy it');}},'sm pri')));};
 if(NET.status)out.push(h('div',{class:'note',style:'border-color:#4cc2ff'},NET.status));
 if(!c){
  const kt=h('textarea',{rows:3,placeholder:'GFK1.…',style:'width:100%;font:11px monospace'});
  out.push(sec('Join a shared galaxy',h('div',{class:'note'},'Paste the galaxy key you were sent. It connects this app to the galaxy on GitHub and gives you the access that key carries.'),kt,h('div',{class:'btns'},btn('Join',()=>netRun('Joining',()=>netJoin(kt.value)),'pri'))));
  const rp=h('input',{type:'text',placeholder:'owner/repository'}),br=h('input',{type:'text',value:'main'}),tk=h('input',{type:'password',placeholder:'GitHub token (contents: read & write)'});
  out.push(sec('Host this galaxy online',h('div',{class:'note'},'Publishes the current galaxy into a GitHub repository so other people can edit it with keys. Use a repository for this galaxy only, and a fine-grained token limited to that repository with “Contents: read and write”. The token is packed inside every key you hand out, so treat keys as secrets.'),
   h('label',{class:'ctl'},h('span',{class:'lbl'},'Repository'),rp),h('label',{class:'ctl'},h('span',{class:'lbl'},'Branch'),br),h('label',{class:'ctl'},h('span',{class:'lbl'},'Token'),tk),h('div',{class:'btns'},btn('Publish galaxy',()=>netRun('Publishing',()=>netHost(rp.value,br.value,tk.value)),'pri'))));
  return out;}
 const fc=netLocked()?factionById(c.f):null;
 out.push(sec('Connection',h('div',{class:'row'},h('b',null,c.k==='c'?'✦ Celestial — full access':'⚑ '+(fc?fc.name:'Faction '+c.f)),h('span',{style:'flex:1'}),h('span',{class:'meta'},'rev '+NET.rev)),
  h('div',{class:'note'},`${c.r} · ${c.b}${NET.last?' · synced '+new Date(NET.last).toLocaleTimeString():''}${NET.dirty?(c.k==='f'?' · saving soon…':' · unpublished changes'):''}`),
  h('div',{class:'btns'},btn('⟳ Sync now',()=>netRun('Syncing',async()=>{if(NET.dirty&&c.k==='f')await netPushFaction();else if(NET.dirty&&!confirm('You have unpublished changes. Syncing discards them. Continue?'))return;await netPull();}),'sm'),
   c.k==='c'?btn('⬆ Publish changes',()=>netRun('Publishing',async()=>{await netPushWorld();toast('Galaxy published');}),'sm pri'):btn('⬆ Save my changes',()=>netRun('Saving',async()=>{await netPushFaction();toast('Saved');}),'sm pri'),
   btn('Disconnect',netLeave,'sm dng'))));
 if(c.k==='c'){
  const fsel=h('select',null,S.factions.map(f=>h('option',{value:f.id},f.name)));const keyOut=h('div');
  out.push(sec('Create a key',h('div',{class:'note'},'Celestial key: full access to edit the galaxy. Faction key: that faction only — it can rename and customise its own systems and planets, its ship classes, and its fleets’ ships, and send requests to you. Making a new faction key stops the old one for that faction working.'),
   h('div',{class:'btns'},btn('✦ Celestial key',()=>netRun('Creating key',async()=>{keyOut.innerHTML='';keyOut.append(copyBox(await netMakeKey('c')));}),'sm')),
   h('div',{class:'row'},fsel,btn('⚑ Faction key',()=>netRun('Creating key',async()=>{const fid=+fsel.value;if(NET.dirty&&!confirm('Making a faction key also publishes your unpublished changes. Continue?'))return;keyOut.innerHTML='';keyOut.append(copyBox(await netMakeKey('f',fid)));}),'sm')),keyOut,
   h('div',{class:'note'},'Keys issued: '+(S.factions.filter(f=>NET.fpub[f.id]).map(f=>f.name).join(', ')||'no faction keys yet'))));
  const pend=NET.reqs.filter(r=>r._pending);
  out.push(sec(`Requests (${pend.length})`,...(pend.length?pend.map(r=>{const fcn=factionById(r.fid);const err=r.type==='claim'?claimCheck(r.fid,r.sys):null;
   return h('div',{class:'item',style:'display:block'},h('div',null,h('b',{style:`color:${fcn?fcn.color:'#fff'}`},fcn?fcn.name:'?'),' — ',reqText(r)),
    r.type==='claim'?h('div',{class:'note'},(S.systems[r.sys]&&S.systems[r.sys]._own?'Currently held by '+ownerName(S.systems[r.sys]._own)+'. ':'Unclaimed. ')+(err?'⚠ '+err:'✓ adjacent, fleet present')):null,
    r.note?h('div',{class:'note'},'“'+r.note+'”'):null,
    h('div',{class:'btns'},btn('Approve',()=>netRun('Approving',()=>netDecide(r,true)),'sm pri'),btn('Deny',()=>{const n=prompt('Reason (optional)')||'';netRun('Denying',()=>netDecide(r,false,n));},'sm dng'),btn('⌖',()=>{const s=S.systems[r.sys!=null?r.sys:r.to];if(s)flyTo(s.x,s.y,2);},'sm')));}):[h('div',{class:'note'},'No pending requests.')])));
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

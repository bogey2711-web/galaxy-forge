// Galaxy Forge galaxy server — Cloudflare Worker. Bindings: KV namespace "GALAXY", variable "CREATE_PASSWORD".
// Stores galaxies, checks keys and enforces what each key may do. Keys never contain any storage credential.
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type,x-create-password','access-control-allow-methods':'GET,POST,PUT,OPTIONS'};
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...CORS,'content-type':'application/json'}});
const ERR=(m,s=400)=>J({error:m},s);
const MAX_WORLD=20e6,MAX_PKG=3e6;
const rnd=n=>{const a=crypto.getRandomValues(new Uint8Array(n));let s='';a.forEach(b=>s+=String.fromCharCode(b));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
const sha=async s=>{const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));let o='';new Uint8Array(h).forEach(b=>o+=b.toString(16).padStart(2,'0'));return o;};
const gj=async(kv,k)=>{const t=await kv.get(k);return t?JSON.parse(t):null;};
const pj=(kv,k,v)=>kv.put(k,JSON.stringify(v));
async function auth(env,gid,req){const h=req.headers.get('authorization')||'';const sec=h.startsWith('Bearer ')?h.slice(7):'';if(!sec)return null;const keys=await gj(env.GALAXY,`g:${gid}:keys`);if(!keys)return null;return keys[await sha(sec)]||null;}
const str=(x,n)=>String(x==null?'':x).slice(0,n);
function cleanShips(ships,types,classes){return(Array.isArray(ships)?ships:[]).slice(0,80).filter(x=>x&&types.has(x.type)).map(x=>({named:!!x.named,name:str(x.name,60),type:x.type,cls:classes.has(x.cls)?str(x.cls,40):'',count:Math.max(1,Math.min(1e9,Math.floor(+x.count)||1))}));}
export default{async fetch(req,env){
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:CORS});
 const u=new URL(req.url),p=u.pathname.split('/').filter(Boolean),kv=env.GALAXY;
 try{
 if(p[0]==='new'&&req.method==='POST'){ // create a galaxy
  if(!env.CREATE_PASSWORD||req.headers.get('x-create-password')!==env.CREATE_PASSWORD)return ERR('Wrong create password',403);
  const txt=await req.text();if(txt.length>MAX_WORLD)return ERR('Galaxy too large',413);const b=JSON.parse(txt);if(!b.world||!b.meta)return ERR('Missing world');
  const gid=rnd(9),sec=rnd(24);await pj(kv,`g:${gid}:world`,{world:b.world,meta:b.meta,rev:1,ts:Date.now()});await pj(kv,`g:${gid}:keys`,{[await sha(sec)]:{role:'c'}});return J({gid,secret:sec,rev:1});}
 if(p[0]!=='g'||!p[1])return J({ok:true,service:'galaxy-forge'});
 const gid=p[1],who=await auth(env,gid,req);if(!who)return ERR('Key not recognised',401);const fid=who.fid;
 const W=async()=>await gj(kv,`g:${gid}:world`);
 if(req.method==='GET'&&!p[2]){ // everything this key may see
  const w=await W();if(!w)return ERR('Galaxy not found',404);const out={role:who.role,fid:fid||null,rev:w.rev,ts:w.ts,world:w.world,meta:w.meta,pk:{},reqs:[],decs:{}};
  if(who.role==='c'){const ks=await gj(kv,`g:${gid}:keys`)||{};out.issued=Object.values(ks).filter(k=>k.role==='f').map(k=>k.fid);}
  for(const f of(await kv.list({prefix:`g:${gid}:pk:`})).keys){const pk=await gj(kv,f.name);if(pk)out.pk[f.name.split(':').pop()]=pk;}
  const decs=new Set();for(const k of(await kv.list({prefix:`g:${gid}:dec:`})).keys)decs.add(k.name.split(':').pop());
  for(const k of(await kv.list({prefix:`g:${gid}:req:`})).keys.slice(-120)){const id=k.name.split(':').pop();const r=await gj(kv,k.name);if(!r)continue;
   if(who.role==='f'&&r.fid!==fid)continue;const d=decs.has(id);if(who.role==='c'&&d)continue;r._pending=!d;out.reqs.push(r);if(d&&who.role==='f')out.decs[id]=await gj(kv,`g:${gid}:dec:${id}`);}
  return J(out);}
 if(p[2]==='world'&&req.method==='PUT'){ // celestials publish
  if(who.role!=='c')return ERR('Celestial key required',403);const txt=await req.text();if(txt.length>MAX_WORLD)return ERR('Galaxy too large',413);const b=JSON.parse(txt),w=await W();if(!w)return ERR('Galaxy not found',404);
  if(b.baseRev!==w.rev)return ERR('Someone else changed the galaxy — sync first',409);if(!b.world||!b.meta)return ERR('Missing world');
  const nw={world:b.world,meta:b.meta,rev:w.rev+1,ts:Date.now()};await pj(kv,`g:${gid}:world`,nw);return J({rev:nw.rev,ts:nw.ts});}
 if(p[2]==='keys'&&req.method==='POST'){ // make a key
  if(who.role!=='c')return ERR('Celestial key required',403);const b=await req.json();const keys=await gj(kv,`g:${gid}:keys`)||{};const sec=rnd(24);
  if(b.role==='c')keys[await sha(sec)]={role:'c'};
  else if(b.role==='f'){const f=+b.fid,w=await W();if(!w.meta.factions.includes(f))return ERR('No such faction');for(const h of Object.keys(keys))if(keys[h].role==='f'&&keys[h].fid===f)delete keys[h];keys[await sha(sec)]={role:'f',fid:f};}
  else return ERR('Bad role');await pj(kv,`g:${gid}:keys`,keys);return J({secret:sec});}
 if(p[2]==='faction'&&req.method==='PUT'){ // a faction saves what it owns
  if(who.role!=='f')return ERR('Faction key required',403);const txt=await req.text();if(txt.length>MAX_PKG)return ERR('Too large',413);const b=JSON.parse(txt),w=await W(),M=w.meta,now=Date.now();
  const types=new Set(M.types),old=await gj(kv,`g:${gid}:pk:${fid}`)||{sys:{},fleets:[]};const cmp=e=>{const x={...e};delete x.ts;return JSON.stringify(x);};let dropped=0;
  const hasCls=Array.isArray(b.classes);let classes=old.classes||[],cts=old.cts||0;
  if(hasCls){classes=b.classes.filter(x=>x&&typeof x.name==='string'&&x.name.trim()&&types.has(x.type)).slice(0,60).map(x=>({name:str(x.name,40),type:x.type,note:str(x.note,200)}));if(JSON.stringify(old.classes||[])!==JSON.stringify(classes))cts=now;}
  /* delta merge: start from what is stored, so edits by other holders of this key are never wiped */
  const pk={fid,sys:{...(old.sys||{})},fleets:[...(old.fleets||[])],classes,cts};const cn=new Set(classes.map(c=>c.name));
  for(const[i,e]of Object.entries(b.sys||{})){if(M.own[+i]!==fid||!e){dropped++;continue;}const n={name:str(e.name,60)||'System'};
   if(e.d&&typeof e.d==='object'&&Array.isArray(e.d.stars)&&Array.isArray(e.d.planets)&&JSON.stringify(e.d).length<400000)n.d=e.d;const o=(old.sys||{})[i];n.ts=o&&cmp(o)===cmp(n)?o.ts:now;pk.sys[i]=n;}
  const mine=new Set(M.fleets.filter(f=>f.f===fid).map(f=>f.id));
  const known=id=>mine.has(id)||(old.fleets||[]).some(f=>f.id===id)||Math.floor(id/1e6)===fid;const dels=new Map((old.deleted||[]).map(d=>[d.id,d.ts]));
  for(const id of Array.isArray(b.deleted)?b.deleted:[])if(Number.isInteger(id)&&known(id)&&!dels.has(id))dels.set(id,now);
  pk.deleted=[...dels].slice(-300).map(([id,ts])=>({id,ts}));pk.fleets=pk.fleets.filter(f=>!dels.has(f.id));
  for(const e of b.fleets||[]){if(!e||dels.has(e.id))continue;const ok=mine.has(e.id)||(Math.floor(e.id/1e6)===fid&&e.dock&&M.own[e.dock.sys]===fid);if(!ok){dropped++;continue;}
   const n={id:e.id,name:str(e.name,60)||'Fleet',ships:cleanShips(e.ships,types,cn),dock:{sys:e.dock&&e.dock.sys}};const o=(old.fleets||[]).find(q=>q.id===e.id);n.ts=o&&cmp(o)===cmp(n)?o.ts:now;const k=pk.fleets.findIndex(q=>q.id===n.id);if(k>=0)pk.fleets[k]=n;else pk.fleets.push(n);}
  await pj(kv,`g:${gid}:pk:${fid}`,pk);return J({ok:true,dropped,pk});}
 if(p[2]==='requests'&&req.method==='POST'){ // a faction asks the celestials
  if(who.role!=='f')return ERR('Faction key required',403);const b=await req.json(),w=await W(),M=w.meta;const pk=await gj(kv,`g:${gid}:pk:${fid}`)||{fleets:[]};
  const fleets=M.fleets.filter(f=>f.f===fid).map(f=>({...f}));for(const f of pk.fleets||[])if(!fleets.some(q=>q.id===f.id))fleets.push({id:f.id,f:fid,st:'docked',sys:f.dock.sys});
  const r={id:Date.now().toString(36)+'-'+fid,fid,ts:Date.now(),type:b.type,note:str(b.note,300)};
  if(b.type==='claim'){const s=+b.sys;if(!(s>=0&&s<M.own.length))return ERR('No such system');if(M.own[s]===fid)return ERR('You already hold that system');
   if(!M.adj[s].some(j=>M.own[j]===fid))return ERR('That system is not adjacent to one you hold');if(!fleets.some(f=>f.st==='docked'&&f.sys===s))return ERR('You need a fleet docked there first');r.sys=s;}
  else if(b.type==='move'){const f=fleets.find(q=>q.id===b.fleet);if(!f)return ERR('That is not your fleet');const t=+b.to;if(!(t>=0&&t<M.own.length))return ERR('No such system');r.fleet=f.id;r.to=t;r.mode=b.mode==='travel'?'travel':'dock';}
  else return ERR('Unknown request');await pj(kv,`g:${gid}:req:${r.id}`,r);return J({ok:true,id:r.id});}
 if(p[2]==='decide'&&req.method==='POST'){ // celestials answer
  if(who.role!=='c')return ERR('Celestial key required',403);const b=await req.json();if(!/^[\w-]+$/.test(String(b.id)))return ERR('Bad id');
  await pj(kv,`g:${gid}:dec:${b.id}`,{id:b.id,status:b.ok?'approved':'denied',note:str(b.note,300),ts:Date.now()});return J({ok:true});}
 return ERR('Not found',404);
 }catch(e){return ERR('Server error: '+e.message,500);}}};

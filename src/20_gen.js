/* ================= STATE ================= */
let S=null;            // project state (serialisable; keys beginning "_" are derived and never saved)
const D={};            // derived data (silhouette, region boundaries, graph, territory...)
const randSeed=()=>['NOVA','ORION','AETHER','VEGA','HELIX','KAIROS','ZENITH','LYRA','OBSIDIAN','MERIDIAN','AURORA','TEMPEST'][Math.floor(Math.random()*12)]+'-'+Math.floor(Math.random()*9000+1000);
const DEFREG=()=>[
 {id:'r1',name:'Deep Core',color:'#dfe3ea',outer:.13},{id:'r2',name:'Core Worlds',color:'#f2c862',outer:.27},
 {id:'r3',name:'Colonies',color:'#eaa254',outer:.37},{id:'r4',name:'Inner Rim',color:'#9b7cc4',outer:.48},
 {id:'r5',name:'Expansion Region',color:'#cf8a56',outer:.60},{id:'r6',name:'Mid Rim',color:'#46a6b8',outer:.74},
 {id:'r7',name:'Frontier',color:'#c66a9f',outer:.86},{id:'r8',name:'Outer Rim',color:'#4f86b3',outer:1}];
function defaultState(){return{
 v:1,name:'Aurelian Expanse',legendTitle:'Major Trade Routes of the Galaxy',subtitle:'GALAXY MAP',tagline:'“Beyond the last lit star, the dark remembers.”',credit:'Made with Galaxy Forge',
 params:{seed:randSeed(),shape:'spiral',dir:1,nSystems:1100,nSectors:26,arms:4,twist:2.2,bulge:.8,armStr:.75,elong:.88,rot:20,rough:.1,spacing:.55,nameStyle:'opera',
  nNebulae:16,nHoles:7,nClusters:9,nWormholes:2,nAnomalies:6,centerBH:true,settle:1},
 regions:DEFREG(),unknown:{enabled:true,name:'Unknown Regions',color:'#7a6ad8',start:150,span:62,inner:.7},
 systems:[],sectors:[],objects:[],routes:[],fleets:[],factions:[],activeFaction:0,nextId:1,
 show:{title:true,tagline:true,legend:true,scale:true,credit:true,stars:true,dust:true,grid:true,gridLabels:true,body:true,regionFill:true,regionBorders:true,regionLabels:true,unknown:true,
  fleets:true,fleetAreas:true,fleetNames:true,glow:true,factionCaps:true,mapKey:true,sectorView:false,sectorBorders:true,sectorFill:true,structures:true,sectorLabels:true,objects:true,objectNames:true,lanes:true,routes:true,routeNames:false,systems:true,systemNames:true,factions:true,factionNames:true,sectorTint:false,capitals:true,wormholeLinks:true},
 opt:{regionStyle:'color',glow:.6,glowSize:1,shadeMax:.42,sectorFill:.14,drawIntoSelected:false,theme:'holo',font:'Barlow Condensed',labelScale:1,dotScale:1,dotMode:'star',regionOpacity:.5,sectorOpacity:1,terrOpacity:.26,terrBorder:2.2,gridCells:20,lyPerSquare:5000,roughReg:.09,laneLevel:2,sysLabels:'auto',sysLabelMin:0,routeCount:5,routeWind:.35,routeHop:10,controlShare:.5,clipGalaxy:true,claimReplace:false,claimSteal:false},
 gridRLE:null};}

/* ================= SILHOUETTE / DENSITY / REGIONS ================= */
function buildSilhouette(){const P=S.params,r=mkRng(hashStr('s|'+P.seed));const nz=noiseFn(r,7);
 const k=P.shape==='irregular'?2.6:P.shape==='elliptical'?.5:1,b=P.elong;D.silh=new Float32Array(360);let area=0;
 for(let i=0;i<360;i++){const th=i*TAU/360,t=th-P.rot*RAD;const e=b/Math.hypot(b*Math.cos(t),Math.sin(t));D.silh[i]=R*e*(1+P.rough*k*nz(th));area+=.5*D.silh[i]*D.silh[i]*(TAU/360);}
 D.area=area;const rb=mkRng(hashStr('b|'+P.seed));D.pre={phase:rb()*TAU,blobs:[]};
 for(let i=0;i<7;i++){const a=rb()*TAU,d=rb()*.55;D.pre.blobs.push({x:Math.cos(a)*d,y:Math.sin(a)*d,s:rb.range(.14,.3),h:rb.range(.5,1)});}
 D.maxR=Math.max(...D.silh);}
function densityAt(x,y){const P=S.params;const r=Math.hypot(x,y),th=Math.atan2(y,x);const rho=r/samp(D.silh,th);if(rho>=1)return 0;let d;
 switch(P.shape){
 case'elliptical':d=Math.exp(-3.2*rho*rho)+.05;break;
 case'lenticular':d=(1-Math.pow(rho,3))*(.35+.65*Math.exp(-((rho/.42)**2)));break;
 case'ring':d=.9*Math.exp(-(((rho-.62)/.2)**2))+.25*Math.exp(-((rho/.16)**2))+.05;break;
 case'irregular':{d=.1;for(const b of D.pre.blobs){const dx=x/R-b.x,dy=y/R-b.y;d+=b.h*Math.exp(-(dx*dx+dy*dy)/(2*b.s*b.s));}d=Math.min(1,d*(1-Math.pow(rho,4)));break;}
 default:{const ang=th*(P.dir||1)-P.twist*Math.log(Math.max(rho,.04));const av=.5+.5*Math.cos(P.arms*ang+D.pre.phase);const armT=Math.pow(av,2.4);
  const disk=1-Math.pow(rho,2.3),core=P.bulge*Math.exp(-((rho/.26)**2)),armW=P.armStr*1.25*(.35+.65*smooth(.05,.5,rho));d=disk*(core+.07+armW*armT);
  if(P.shape==='barred'){const ba=(P.rot+30)*RAD,u=(x*Math.cos(ba)+y*Math.sin(ba))/R,v=(-x*Math.sin(ba)+y*Math.cos(ba))/R;d+=.9*Math.exp(-((u/.38)**2+(v/.09)**2))*(1-rho*.5);}
  d=Math.min(1,d);}}
 return d;}
function buildRegions(){const P=S.params;S.regions.sort((a,b)=>a.outer-b.outer);S.regions[S.regions.length-1].outer=1;const n=S.regions.length;
 D.rb=S.regions.map((reg,i)=>{const r=mkRng(hashStr('rb|'+P.seed+'|'+reg.id));const nz=noiseFn(r,5);const arr=new Float32Array(360);
  for(let j=0;j<360;j++){const th=j*TAU/360;arr[j]=reg.outer*samp(D.silh,th)*(i===n-1?1:1+S.opt.roughReg*nz(th));}return arr;});
 for(let i=1;i<n;i++)for(let j=0;j<360;j++)D.rb[i][j]=Math.max(D.rb[i][j],D.rb[i-1][j]+3);
D.cellReg=null;buildUnknown();buildInside();}
function buildUnknown(){const U=S.unknown;D.ub=null;D.uc=null;if(!U.enabled)return;const r=mkRng(hashStr('unk|'+S.params.seed+'|'+U.start+'|'+U.span+'|'+U.inner));
 const th=(U.start+U.span/2)*RAD,R=samp(D.silh,th),r0=R*Math.min(.9,U.inner),r1=R*1.55,hw=U.span*RAD/2*.9;
 const nL=noiseFn(r,4),nR=noiseFn(r,4),nr=noiseFn(r,3),nT=noiseFn(r,3),nS=noiseFn(r,3),N=60,pts=[];
 const P=(t,side,n)=>{const rho=(r0+(r1-r0)*t)*(1+.025*nr(t*TAU*1.3));const w=hw*(.55+.75*Math.pow(t,.8))*(1+.22*n(t*TAU*1.2));const a=th+side*w;return[Math.cos(a)*rho,Math.sin(a)*rho];};
 for(let q=0;q<=N;q++)pts.push(P(q/N,-1,nL));
 for(let q=1;q<10;q++){const f=q/10,w=hw*1.3*(1+.18*nT(f*TAU)),a=th+(-1+2*f)*w,rho=r1*(1+.04*Math.cos((f-.5)*3)+.03*nT(f*TAU*2));pts.push([Math.cos(a)*rho,Math.sin(a)*rho]);}
 for(let q=N;q>=0;q--)pts.push(P(q/N,1,nR));
 for(let q=1;q<10;q++){const f=q/10,w=hw*.55*(1+.2*nS(f*TAU)),a=th+(1-2*f)*w,rho=r0-R*.07*Math.sin(Math.PI*f);pts.push([Math.cos(a)*rho,Math.sin(a)*rho]);}
 D.ub=pts;const rl=Math.min(R*.9,r0+R*.22);D.uc=[Math.cos(th)*rl,Math.sin(th)*rl];}
function inUnknown(x,y){return !!D.ub&&pip(D.ub,x,y);}
function regionAt(x,y){const th=Math.atan2(y,x),r=Math.hypot(x,y),U=S.unknown;
 if(U.enabled&&inUnknown(x,y))return-1;
 for(let i=0;i<D.rb.length;i++)if(r<=samp(D.rb[i],th))return i;return D.rb.length-1;}
const regName=i=>i<0?S.unknown.name:(S.regions[i]?S.regions[i].name:'?');
const regColor=i=>i<0?S.unknown.color:(S.regions[i]?S.regions[i].color:'#888');

/* ================= SYSTEM DETAILS ================= */
function wkey(r,tbl,wf){let tot=0;for(const k in tbl)tot+=wf(tbl[k],k);let t=r()*tot;for(const k in tbl){t-=wf(tbl[k],k);if(t<=0)return k;}return Object.keys(tbl)[0];}
const PC={O:[0,3],B:[0,4],A:[1,6],F:[2,8],G:[2,9],K:[1,8],M:[0,6],RG:[0,4],BG:[0,2],WD:[0,4],BD:[0,3],NS:[0,2],PU:[0,2],BH:[0,2],WR:[0,2],PS:[2,8],CS:[0,3],VAR:[0,4]};
function planetTypeFor(z,r){const pick=o=>wkey(r,o,v=>v);
 if(z<.35)return pick({lava:5,barren:4,toxic:1,gas:.4});
 if(z<.75)return pick({toxic:3,desert:4,barren:2,lava:1,terran:.5});
 if(z<1.5)return pick({terran:5,ocean:3,jungle:3,desert:2,tundra:1.5,toxic:.5});
 if(z<3)return pick({tundra:3,ice:2,barren:3,desert:1,gas:.8,terran:.3});
 if(z<8)return pick({gas:5,icegiant:3,ice:3,barren:1.5,dwarf:2});
 return pick({icegiant:3,ice:4,dwarf:4,gas:1.5});}
function genSystem(seed,sett){const r=mkRng(seed);const stars=[];const pt=wkey(r,STAR,v=>v.w);stars.push({t:pt});
 const m=r();const extra=m<.68?0:m<.92?1:2;for(let i=0;i<extra;i++)stars.push({t:r()<.7?r.pick(['M','K','M','G','WD','BD','F','M']):wkey(r,STAR,v=>v.w)});
 const prim=STAR[pt];const[lo,hi]=PC[pt]||[0,5];let np=r.int(lo,hi);if(stars.length>1)np=Math.max(0,np-r.int(0,2));
 const hz=Math.max(.18,Math.sqrt(Math.max(prim.l,.02)))*(1+.25*(stars.length-1));let a=hz*r.range(.12,.3);const planets=[];
 for(let i=0;i<np;i++){a*=r.range(1.4,2.0);const t=planetTypeFor(a/hz,r);const P=PT[t];
  const p={t,a:+a.toFixed(3),sz:+r.range(P.sz[0],P.sz[1]).toFixed(2),v:+r().toFixed(2),moons:[],ring:false,pop:0};
  let nm=0;if(t==='gas')nm=Math.floor(r()*r()*10);else if(t==='icegiant')nm=r.int(0,5);else if(t==='dwarf')nm=r()<.2?1:0;else nm=r()<.4?(r()<.25?2:1):0;
  for(let j=0;j<nm;j++){let mt=r.pick(['barren','ice','dwarf','barren','lava','tundra']);if((t==='gas'||t==='icegiant')&&a/hz>.8&&a/hz<2&&r()<.12)mt=r.pick(['terran','ocean','jungle']);p.moons.push({t:mt,pop:0,v:+r().toFixed(2)});}
  if((t==='gas'&&r()<.35)||(t==='icegiant'&&r()<.3)||(t!=='dwarf'&&r()<.03))p.ring=true;
  let w=SETTLE_W[t]||0;if(t==='terran'&&sett>.85&&r()<.06){p.t='ecum';w=1;}
  if(r()<sett*w*1.1*(S?S.params.settle:1)){p.pop=p.t==='ecum'?Math.pow(10,r.range(3.3,4.2)):Math.max(.01,+Math.pow(10,r.range(-.6,3.2)).toFixed(2));}
  for(const mo of p.moons){const mw=SETTLE_W[mo.t]||0;if(r()<sett*mw*.35)mo.pop=Math.max(.01,+Math.pow(10,r.range(-.8,2.4)).toFixed(2));}
  planets.push(p);}
 const belts=[];const nb=r()<.5?(r()<.3?2:1):0;
 for(let i=0;i<nb;i++){const kind=wkey(r,{belt:.55,debris:.22,kuiper:.15,dust:.08},v=>v);let ba;if(kind==='kuiper'||!planets.length)ba=(planets.length?planets[planets.length-1].a*1.6:hz*r.range(.6,3));
  else{const g=r.int(0,planets.length-1);ba=g<planets.length-1?Math.sqrt(planets[g].a*planets[g+1].a):planets[g].a*1.4;}
  belts.push({t:kind,a:+ba.toFixed(3),seed:r.int(1,1e6)});}
 const feats=[];let pop=0;planets.forEach(p=>{pop+=p.pop;p.moons.forEach(mo=>pop+=mo.pop);});
 if(pop>0){const nf=pop>500?r.int(1,3):r.int(0,1);for(let i=0;i<nf;i++){const f=r.pick(FEATS);if(!feats.includes(f))feats.push(f);}}
 else if(r()<.08)feats.push('Ancient ruins');
 if(r()<.12)feats.push('Comet cloud');
 return{stars,planets,belts,feats,notes:''};}
const getD=s=>s.d||s._d||(s._d=genSystem(s.seed,s.sett));
function sysStats(s){const d=getD(s);let pop=0,np=d.planets.length,nm=0;d.planets.forEach(p=>{pop+=p.pop||0;nm+=p.moons.length;p.moons.forEach(m=>pop+=m.pop||0);});
 s._pop=pop;s._np=np;s._nm=nm;{const q=structStats(d);s._st=q.st;s._dy=q.dy;}s._imp=Math.log10(1+pop)*.9+d.stars.length*.15+d.feats.length*.25+(np>6?.2:0)+(s._cap?1.2:0);}
function markEdited(s){if(!s.d)s.d=s._d||getD(s);d_sort(s.d);}
function d_sort(d){d.planets.sort((a,b)=>a.a-b.a);}
const starLabel=(s,i)=>{const d=getD(s),st=d.stars[i];return st.name||(s.name+(d.stars.length>1?' '+'ABC'[i]:''));};
const planetName=(s,p)=>{if(p.name)return p.name;const d=getD(s);return s.name+' '+roman(d.planets.indexOf(p)+1);};
const moonName=(s,p,m)=>m.name||planetName(s,p)+'-'+String.fromCharCode(97+p.moons.indexOf(m));
const beltName=(s,b)=>{if(b.name)return b.name;const d=getD(s);const same=d.belts.filter(x=>x.t===b.t);return s.name+' '+BELT_KINDS[b.t]+(same.length>1?' '+roman(same.indexOf(b)+1):'');};

/* ================= SECTORS ================= */
function kmeans(pts,k,r){const n=pts.length;k=Math.min(k,n);const cs=[{x:pts[r.int(0,n-1)].x,y:pts[r.int(0,n-1)].y}];const dd=new Float64Array(n).fill(1e18);
 while(cs.length<k){const c=cs[cs.length-1];let tot=0;for(let i=0;i<n;i++){const d=(pts[i].x-c.x)**2+(pts[i].y-c.y)**2;if(d<dd[i])dd[i]=d;tot+=dd[i];}let t=r()*tot,idx=0;for(let i=0;i<n;i++){t-=dd[i];if(t<=0){idx=i;break;}}cs.push({x:pts[idx].x,y:pts[idx].y});}
 for(let it=0;it<12;it++){const sx=new Float64Array(k),sy=new Float64Array(k),cn=new Int32Array(k);
  for(const p of pts){let b=0,bd=1e18;for(let j=0;j<k;j++){const d=(p.x-cs[j].x)**2+(p.y-cs[j].y)**2;if(d<bd){bd=d;b=j;}}sx[b]+=p.x;sy[b]+=p.y;cn[b]++;}
  for(let j=0;j<k;j++){if(cn[j]){cs[j].x=sx[j]/cn[j];cs[j].y=sy[j]/cn[j];}else{const p=pts[r.int(0,n-1)];cs[j].x=p.x;cs[j].y=p.y;}}}
 return cs;}
function gridCode(x,y){const n=S.opt.gridCells,c=FRAME/n;const ci=clamp(Math.floor((x+FRAME/2)/c),0,n-1),ri=clamp(Math.floor((y+FRAME/2)/c),0,n-1);return colLetter(ci)+'-'+(ri+1);}
function colLetter(i){let s='';i=Math.floor(i);do{s=String.fromCharCode(65+i%26)+s;i=Math.floor(i/26)-1;}while(i>=0);return s;}

/* ================= HYPERLANE GRAPH & ROUTES ================= */
function buildGraph(){const sy=S.systems,n=sy.length,K=6;const em=new Map();const nn=new Array(n);
 for(let i=0;i<n;i++){const best=[];const a=sy[i];for(let j=0;j<n;j++){if(j===i)continue;const d=Math.hypot(a.x-sy[j].x,a.y-sy[j].y);if(best.length<K||d<best[best.length-1][1]){let p=best.length;while(p>0&&best[p-1][1]>d)p--;best.splice(p,0,[j,d]);if(best.length>K)best.pop();}}
  nn[i]=best;for(const[j,d]of best){const key=i<j?i*n+j:j*n+i;if(!em.has(key))em.set(key,[Math.min(i,j),Math.max(i,j),d]);}}
 D.adj=Array.from({length:n},()=>[]);for(const[a,b,d]of em.values()){D.adj[a].push({j:b,d});D.adj[b].push({j:a,d});}
 // lanes: MST (lvl1) + 2-nearest (lvl2) + 3-nearest (lvl3)
 const edges=[...em.values()].sort((x,y)=>x[2]-y[2]);const par=new Int32Array(n).map((_,i)=>i);const find=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x];}return x;};
 const lanes=[],seen=new Set();for(const[a,b,d]of edges){const ra=find(a),rb=find(b);if(ra!==rb){par[ra]=rb;lanes.push([a,b,1]);seen.add(a*n+b);}}
 for(let lvl=2;lvl<=3;lvl++)for(let i=0;i<n;i++){const e=nn[i][lvl-1];if(!e)continue;const j=e[0],a=Math.min(i,j),b=Math.max(i,j);if(!seen.has(a*n+b)){seen.add(a*n+b);lanes.push([a,b,lvl]);}}
 D.lanes=lanes;}
function edgeHash(i,j,seed){const a=i<j?i:j,b=i<j?j:i;let h=Math.imul((a*73856093)^(b*19349663)^seed,0x9E3779B1);h^=h>>>15;h=Math.imul(h,0x85EBCA6B);h^=h>>>13;return(h>>>0)/4294967296;}
function dijkstra(a,b,seed,wind,hop){const n=S.systems.length;if(a===b)return[a];const dist=new Float64Array(n).fill(Infinity),prev=new Int32Array(n).fill(-1);const hp=new Heap();dist[a]=0;hp.push(0,a);
 while(hp.size){const[d,u]=hp.pop();if(u===b)break;if(d>dist[u])continue;for(const e of D.adj[u]){const w=e.d*(1+wind*1.6*edgeHash(u,e.j,seed))+hop;const nd=d+w;if(nd<dist[e.j]){dist[e.j]=nd;prev[e.j]=u;hp.push(nd,e.j);}}}
 if(!isFinite(dist[b]))return[a,b];const path=[];for(let v=b;v!==-1;v=prev[v])path.push(v);return path.reverse();}
function routePath(rt){if(rt._path)return rt._path;const stops=[rt.from,...rt.via,rt.to];let path=[];
 for(let i=0;i<stops.length-1;i++){const seg=dijkstra(stops[i],stops[i+1],rt.seed,rt.winding,S.opt.routeHop);path=path.length?path.concat(seg.slice(1)):seg;}
 rt._path=path;return path;}
function newRoute(from,to,r){const used=new Set(S.routes.map(x=>x.name));const num=S.routes.length?Math.max(...S.routes.map(x=>x.num))+1:1;
 const rt={id:S.nextId++,num,name:uniqName(()=>routeName(S.params.nameStyle,r),used),color:'#ffffff',width:2.2,style:'glow',winding:S.opt.routeWind,seed:Math.floor(r()*1e9),from,to,via:[],showNum:true};S.routes.push(rt);return rt;}
function genRoutes(n,rng){S.routes=[];const sy=S.systems;if(sy.length<4)return;
 const order=sy.map((s,i)=>i).sort((a,b)=>sy[b]._imp-sy[a]._imp);const hubs=order.slice(0,Math.max(8,Math.floor(sy.length*.18)));
 const nearest=(x,y)=>{let b=hubs[0],bd=1e18;for(const h of hubs){const d=(sy[h].x-x)**2+(sy[h].y-y)**2;if(d<bd){bd=d;b=h;}}return b;};
 const at=(th,rho)=>{const rr=samp(D.silh,th)*rho;return nearest(Math.cos(th)*rr,Math.sin(th)*rr);};
 for(let i=0;i<n;i++){const th=(i/n)*TAU+rng()*.6;let a,b;const t=i%3;
  if(t===0){a=at(th,.86);b=at(th+Math.PI+rng.range(-.5,.5),.8);}else if(t===1){a=at(th,.3);b=at(th+rng.range(1,1.6),.88);}else{a=at(th,.9);b=at(th+rng.range(1.2,2),.85);}
  if(a===b)b=hubs[(hubs.indexOf(a)+5)%hubs.length];newRoute(a,b,rng);}}

/* ================= OBJECTS ================= */
function genObjects(rng){const P=S.params,out=[];const used=new Set(S.systems.map(s=>s.name));let id=S.nextId;
 const st=P.nameStyle==='code'?'opera':P.nameStyle;
 const nm=kind=>{const K=OBJK[kind];return uniqName(()=>{const b=genName(st,rng).split(' ')[0];const s=rng.pick(K.suf);return s==='Maw'?b+"'s Maw":b+' '+s;},used);};
 const place=halo=>{for(let t=0;t<400;t++){if(halo){const th=rng()*TAU,rho=rng.range(.72,1.28);const rr=samp(D.silh,th)*rho;return[Math.cos(th)*rr,Math.sin(th)*rr];}
  const x=(rng()*2-1)*D.maxR,y=(rng()*2-1)*D.maxR;if(rng()<densityAt(x,y)*1.2)return[x,y];}return[0,0];};
 const add=(kind,pos,extra)=>{const K=OBJK[kind];const o=Object.assign({id:id++,kind,name:nm(kind),x:pos[0],y:pos[1],r:+rng.range(K.r[0],K.r[1]).toFixed(1),color:rng.pick(K.cols),seed:Math.floor(rng()*1e9)},extra||{});out.push(o);return o;};
 for(let i=0;i<P.nNebulae;i++)add(wkey(rng,{nebula:.35,reflection:.2,dark:.2,planetary:.1,remnant:.15},v=>v),place(false));
 if(P.centerBH)add('smbh',[0,0]);
 for(let i=0;i<P.nHoles;i++)add('blackhole',place(false));
 for(let i=0;i<P.nClusters;i++){const p=rng();if(p<.55)add('cluster',place(false));else if(p<.8)add('globular',place(true));else add('pulsar',place(false));}
 for(let i=0;i<P.nWormholes;i++){const a=add('wormhole',place(false)),b=add('wormhole',place(false));a.link=b.id;b.link=a.id;}
 for(let i=0;i<P.nAnomalies;i++)add(wkey(rng,{anomaly:.6,remnant:.4},v=>v),place(false));
if(D.ub){const xs=D.ub.map(p=>p[0]),ys=D.ub.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);const inb=()=>{for(let t=0;t<800;t++){const x=x0+rng()*(x1-x0),y=y0+rng()*(y1-y0);if(Math.hypot(x,y)<samp(D.silh,Math.atan2(y,x))*1.3&&inUnknown(x,y))return[x,y];}return null;};
  const ex=(kind,n)=>{for(let i=0;i<n;i++){const p=inb();if(p)add(kind,p);}};const sc=1.3;
  ex('nebula',Math.round(4*sc));ex('dark',Math.round(2*sc));ex('remnant',Math.round(2*sc));ex('pulsar',Math.round(4*sc));ex('blackhole',Math.round(3*sc));ex('anomaly',Math.round(4*sc));ex('graveyard',1);
  const a=inb(),b=inb();if(a&&b){const w1=add('wormhole',a),w2=add('wormhole',b);w1.link=w2.id;w2.link=w1.id;}}
 S.nextId=id;S.objects=out;}

/* ================= MASTER GENERATION ================= */
function generateGalaxy(){const P=S.params;const rng=mkRng(hashStr('g|'+P.seed));D.grid=null;HIST.undo.length=0;HIST.redo.length=0;
 buildSilhouette();buildRegions();
 const N=P.nSystems,spacing=Math.sqrt(D.area/N)*P.spacing,cs=Math.max(6,spacing);const hash=new Map();const sys=[];let tries=0;const B=D.maxR*1.02;
 while(sys.length<N&&tries<N*400){tries++;const x=(rng()*2-1)*B,y=(rng()*2-1)*B;const d=densityAt(x,y);if(d<=0||rng()>d)continue;if(inUnknown(x,y)&&rng()<.985)continue;const dm=spacing*(.5+.5*(1-d));
  const cx=Math.floor(x/cs),cy=Math.floor(y/cs);let ok=true;for(let i=-1;i<=1&&ok;i++)for(let j=-1;j<=1;j++){const l=hash.get((cx+i)+','+(cy+j));if(l)for(const o of l)if((o.x-x)**2+(o.y-y)**2<dm*dm){ok=false;break;}}
  if(!ok)continue;const p={x,y};const k=cx+','+cy;if(!hash.has(k))hash.set(k,[]);hash.get(k).push(p);sys.push(p);}
 const used=new Set(),nrng=mkRng(hashStr('n|'+P.seed));
 S.systems=sys.map((p,i)=>{const th=Math.atan2(p.y,p.x),rho=Math.hypot(p.x,p.y)/samp(D.silh,th);let sett=clamp(1.08-rho*1.1+(rng()-.5)*.3,.03,1);if(regionAt(p.x,p.y)<0)sett*=.08;
  return{id:i,x:+p.x.toFixed(1),y:+p.y.toFixed(1),name:uniqName(()=>genName(P.nameStyle,nrng),used),seed:Math.floor(rng()*4e9),sett:+sett.toFixed(2)};});
 const cen=kmeans(S.systems,P.nSectors,rng);const su=new Set();
 S.sectors=cen.map((c,i)=>({id:i+1,x:+c.x.toFixed(1),y:+c.y.toFixed(1),name:uniqName(()=>sectorName(P.nameStyle,nrng),su),color:null}));D.secGrid=null;
 S.nextId=1;S.factions=[];S.fleets=[];S.activeFaction=0;
 S.systems.forEach(s=>{delete s._d;});
 rebuildDerived();
 genObjects(rng);genRoutes(S.opt.routeCount,rng);rebuildDerived();}
function rerollNames(which){const P=S.params,nr=mkRng(Math.floor(Math.random()*4e9));const st=P.nameStyle;
 if(which==='systems'||which==='all'){const used=new Set();S.systems.forEach(s=>s.name=uniqName(()=>genName(st,nr),used));}
 if(which==='sectors'||which==='all'){const used=new Set();S.sectors.forEach(s=>s.name=uniqName(()=>sectorName(st,nr),used));}
 if(which==='all'){const used=new Set(S.systems.map(s=>s.name));S.objects.forEach(o=>{const K=OBJK[o.kind];o.name=uniqName(()=>genName(st==='code'?'opera':st,nr).split(' ')[0]+' '+nr.pick(K.suf),used);});
  const ru=new Set();S.routes.forEach(r=>r.name=uniqName(()=>routeName(st,nr),ru));const fu=new Set();S.factions.forEach(f=>f.name=uniqName(()=>factionName(st,nr),fu));}}

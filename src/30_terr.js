/* ================= DERIVED REBUILD ================= */
function buildBackdrop(){const r=mkRng(hashStr('bd|'+S.params.seed)),P=S.params;D.bg=[];
 for(let i=0;i<3400;i++)D.bg.push([(r()*2-1)*FRAME*.95,(r()*2-1)*FRAME*.95,r.range(.25,.95),r()<.9?1:r()<.7?1.5:2.2]);
 D.dust=[0,1,2,3,4].map(()=>({p:[]}));const cr=Math.cos(P.rot*RAD),sr=Math.sin(P.rot*RAD);
 for(let i=0;i<16000;i++){const rr=R*(.42+Math.pow(r(),.75)*1.2);const th=r()*TAU;const rad=Math.round((rr+12*Math.sin(th*2+rr*.02))/15)*15+r.gauss()*2.4;
  const ex=Math.cos(th)*rad,ey=Math.sin(th)*rad*Math.max(.7,P.elong);const x=ex*cr-ey*sr,y=ex*sr+ey*cr;
  const g=Math.floor(Math.pow(r(),1.3)*5);D.dust[g].p.push(x,y,r()<.8?1.3:2.1);}}
function buildInside(){D.inside=new Uint8Array(GN*GN);for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const x=-FRAME/2+(i+.5)*CELL,y=-FRAME/2+(j+.5)*CELL;D.inside[j*GN+i]=(Math.hypot(x,y)<=samp(D.silh,Math.atan2(y,x))&&!inUnknown(x,y))?1:0;}}
function rebuildDerived(){D.glow=null;buildSilhouette();buildRegions();
 S.systems.forEach(s=>{getD(s);sysStats(s);});ensureSectorGrid();assignSectors();rebuildSectorTerr();buildGraph();S.routes.forEach(r=>delete r._path);
 if(!D.grid)D.grid=new Uint8Array(GN*GN);buildInside();D.dirty=new Set(S.factions.map(f=>f.id));D.terr={};rebuildTerritory();recomputeOwnership();D.sprites=new Map();D.sh=null;buildBackdrop();D.cellReg=null;}
function onRegionsChanged(){buildRegions();S.sectors.forEach(s=>s._reg=regionAt(s._cx,s._cy));S.systems.forEach(p=>p._reg=regionAt(p.x,p.y));}

/* ================= TERRITORY GRID ================= */
const HIST={undo:[],redo:[]};
const gcell=(x,y)=>{const i=Math.floor((x+FRAME/2)/CELL),j=Math.floor((y+FRAME/2)/CELL);return(i<0||j<0||i>=GN||j>=GN)?-1:j*GN+i;};
function pushHist(){HIST.undo.push(D.grid.slice());if(HIST.undo.length>40)HIST.undo.shift();HIST.redo.length=0;}
function undoT(){if(!HIST.undo.length)return;HIST.redo.push(D.grid.slice());D.grid=HIST.undo.pop();dirtyAll();scheduleTerr(true);}
function redoT(){if(!HIST.redo.length)return;HIST.undo.push(D.grid.slice());D.grid=HIST.redo.pop();dirtyAll();scheduleTerr(true);}
function dirtyAll(){S.factions.forEach(f=>D.dirty.add(f.id));}
function setCell(idx,val){const old=D.grid[idx];if(old===val)return;D.grid[idx]=val;if(old)D.dirty.add(old);if(val)D.dirty.add(val);}
function stamp(wx,wy,rw,val){const clip=S.opt.clipGalaxy&&val;const ci=(wx+FRAME/2)/CELL-.5,cj=(wy+FRAME/2)/CELL-.5,rc=rw/CELL;
 for(let j=Math.max(0,Math.floor(cj-rc));j<=Math.min(GN-1,Math.ceil(cj+rc));j++)for(let i=Math.max(0,Math.floor(ci-rc));i<=Math.min(GN-1,Math.ceil(ci+rc));i++){if((i-ci)**2+(j-cj)**2>rc*rc)continue;const idx=j*GN+i;if(clip&&!D.inside[idx])continue;setCell(idx,val);}}
function strokeLine(x0,y0,x1,y1,rw,val){const d=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.ceil(d/(Math.max(CELL,rw)*.4)));for(let i=0;i<=n;i++)stamp(lerp(x0,x1,i/n),lerp(y0,y1,i/n),rw,val);}
function fillPolygon(pts,val){if(pts.length<3)return;const clip=S.opt.clipGalaxy&&val;let minY=1e9,maxY=-1e9;for(const p of pts){minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1]);}
 const j0=Math.max(0,Math.floor((minY+FRAME/2)/CELL)),j1=Math.min(GN-1,Math.ceil((maxY+FRAME/2)/CELL));
 for(let j=j0;j<=j1;j++){const y=-FRAME/2+(j+.5)*CELL;const xs=[];for(let a=0;a<pts.length;a++){const p=pts[a],q=pts[(a+1)%pts.length];if((p[1]<=y&&q[1]>y)||(q[1]<=y&&p[1]>y))xs.push(p[0]+(y-p[1])/(q[1]-p[1])*(q[0]-p[0]));}
  xs.sort((a,b)=>a-b);for(let a=0;a+1<xs.length;a+=2){const i0=Math.max(0,Math.ceil((xs[a]+FRAME/2)/CELL-.5)),i1=Math.min(GN-1,Math.floor((xs[a+1]+FRAME/2)/CELL-.5));for(let i=i0;i<=i1;i++){const idx=j*GN+i;if(clip&&!D.inside[idx])continue;setCell(idx,val);}}}}
function ensureCellReg(){if(D.cellReg)return;const g=new Int8Array(GN*GN);for(let j=0;j<GN;j++)for(let i=0;i<GN;i++)g[j*GN+i]=regionAt(-FRAME/2+(i+.5)*CELL,-FRAME/2+(j+.5)*CELL);D.cellReg=g;}
function fillSector(si,val){const sid=S.sectors[si].id,clip=S.opt.clipGalaxy&&val;for(let k=0;k<GN*GN;k++)if(D.secGrid[k]===sid&&(!clip||D.inside[k]))setCell(k,val);}
function fillRegion(ri,val){ensureCellReg();const clip=S.opt.clipGalaxy&&val;for(let k=0;k<GN*GN;k++)if(D.cellReg[k]===ri&&(!clip||D.inside[k]))setCell(k,val);}

/* ---- vector contours of each faction's territory (blur + marching squares) ---- */
function contourFor(id,b,grid){grid=grid||D.grid;const pad=3,i0=Math.max(0,b[0]-pad),j0=Math.max(0,b[1]-pad),i1=Math.min(GN-1,b[2]+pad),j1=Math.min(GN-1,b[3]+pad),w=i1-i0+1,h=j1-j0+1;
 let cov=new Float32Array(w*h),tmp=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)cov[j*w+i]=grid[(j+j0)*GN+i+i0]===id?1:0;
 for(let pass=0;pass<2;pass++){for(let j=0;j<h;j++)for(let i=0;i<w;i++){let s=cov[j*w+i],n=1;if(i>0){s+=cov[j*w+i-1];n++;}if(i<w-1){s+=cov[j*w+i+1];n++;}tmp[j*w+i]=s/3;}
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){let s=tmp[j*w+i];if(j>0)s+=tmp[(j-1)*w+i];if(j<h-1)s+=tmp[(j+1)*w+i];cov[j*w+i]=s/3;}}
 for(let i=0;i<w;i++){cov[i]=0;cov[(h-1)*w+i]=0;}for(let j=0;j<h;j++){cov[j*w]=0;cov[j*w+w-1]=0;}
 const adj=new Map(),link=(a,c)=>{let x=adj.get(a);if(!x)adj.set(a,x=[]);x.push(c);x=adj.get(c);if(!x)adj.set(c,x=[]);x.push(a);};const t=.5;
 for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){const a=cov[j*w+i]>t?1:0,bb=cov[j*w+i+1]>t?2:0,c=cov[(j+1)*w+i+1]>t?4:0,d=cov[(j+1)*w+i]>t?8:0,cs=a|bb|c|d;if(cs===0||cs===15)continue;
  const T=(j*w+i)*2,Bm=((j+1)*w+i)*2,L=(j*w+i)*2+1,Rr=(j*w+i+1)*2+1;
  switch(cs){case 1:case 14:link(L,T);break;case 2:case 13:link(T,Rr);break;case 3:case 12:link(L,Rr);break;case 4:case 11:link(Rr,Bm);break;case 5:link(L,T);link(Rr,Bm);break;case 6:case 9:link(T,Bm);break;case 7:case 8:link(L,Bm);break;case 10:link(T,Rr);link(L,Bm);break;}}
 const pt=key=>{const idn=key>>1,i=idn%w,j=(idn/w)|0;let x,y;if(key&1){const v0=cov[j*w+i],v1=cov[(j+1)*w+i];x=i;y=j+(t-v0)/(v1-v0);}else{const v0=cov[j*w+i],v1=cov[j*w+i+1];x=i+(t-v0)/(v1-v0);y=j;}return[-FRAME/2+(x+i0+.5)*CELL,-FRAME/2+(y+j0+.5)*CELL];};
 const used=new Set(),loops=[];let best=null,bestA=0;
 for(const start of adj.keys()){if(used.has(start))continue;const keys=[];let cur=start;for(;;){used.add(cur);keys.push(cur);const nb=adj.get(cur);let nx=-1;for(const c of nb)if(!used.has(c)){nx=c;break;}if(nx===-1)break;cur=nx;}
  if(keys.length<4)continue;let pts=keys.map(pt);for(let it=0;it<1;it++){const q=[];for(let a=0;a<pts.length;a++){const p=pts[a],n=pts[(a+1)%pts.length];q.push([p[0]*.75+n[0]*.25,p[1]*.75+n[1]*.25],[p[0]*.25+n[0]*.75,p[1]*.25+n[1]*.75]);}pts=q;}
  let A=0,cx=0,cy=0;for(let a=0;a<pts.length;a++){const p=pts[a],q=pts[(a+1)%pts.length];const cr=p[0]*q[1]-q[0]*p[1];A+=cr;cx+=(p[0]+q[0])*cr;cy+=(p[1]+q[1])*cr;}
  A/=2;const aa=Math.abs(A);loops.push(pts);if(aa>bestA){bestA=aa;best={cx:cx/(6*A),cy:cy/(6*A)};}}
 return{loops,lab:best,area:bestA};}
function rebuildTerritory(){if(!D.terr)D.terr={};const ids=[...D.dirty].filter(x=>x>0);D.dirty.clear();if(!ids.length)return;const bb={};for(const id of ids)bb[id]=[GN,GN,-1,-1];
 const g=D.grid;for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const v=g[j*GN+i];if(!v)continue;const b=bb[v];if(b){if(i<b[0])b[0]=i;if(j<b[1])b[1]=j;if(i>b[2])b[2]=i;if(j>b[3])b[3]=j;}}
 for(const id of ids){const b=bb[id];if(b[2]<0)delete D.terr[id];else{fillHoles(id,b);D.terr[id]=contourFor(id,b);}}}
function fillHoles(id,b){const g=D.grid,i0=Math.max(0,b[0]-1),j0=Math.max(0,b[1]-1),i1=Math.min(GN-1,b[2]+1),j1=Math.min(GN-1,b[3]+1),w=i1-i0+1,h=j1-j0+1,seen=new Uint8Array(w*h),MAX=3500;
 for(let sy0=0;sy0<h;sy0++)for(let sx0=0;sx0<w;sx0++){const s0=sy0*w+sx0;if(seen[s0]||g[(sy0+j0)*GN+sx0+i0]===id)continue;const comp=[s0];seen[s0]=1;let edge=false,foreign=false;
  for(let q=0;q<comp.length;q++){const c=comp[q],x=c%w,y=(c/w)|0;if(x===0||y===0||x===w-1||y===h-1)edge=true;const v=g[(y+j0)*GN+x+i0];if(v&&v!==id)foreign=true;
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const n=ny*w+nx;if(seen[n]||g[(ny+j0)*GN+nx+i0]===id)continue;seen[n]=1;comp.push(n);}}
  if(!edge&&!foreign&&comp.length<=MAX)for(const c of comp)g[((c/w|0)+j0)*GN+(c%w)+i0]=id;}}
let terrTimer=null;
function scheduleTerr(immediate){clearTimeout(terrTimer);const run=()=>{rebuildTerritory();recomputeOwnership();if(typeof onTerritoryChanged==='function')onTerritoryChanged();draw();};if(immediate)run();else terrTimer=setTimeout(run,70);}

/* ---- ownership of systems & sectors ---- */
function recomputeOwnership(){const fm=new Map(S.factions.map(f=>[f.id,f]));S.factions.forEach(f=>{f._sys=0;f._sec=0;f._pop=0;f._obj=0;});S.objects.forEach(o=>{if(o.owner&&!fm.has(o.owner))delete o.owner;if(o.owner)fm.get(o.owner)._obj++;});
 S.sectors.forEach(s=>{s._cnt=new Map();});
 for(const s of S.systems){let o;if(s.ov!==undefined&&(s.ov===null||fm.has(s.ov)))o=s.ov||0;else{const k=gcell(s.x,s.y);o=k<0?0:D.grid[k];if(o&&!fm.has(o))o=0;}
  s._own=o;if(o){const f=fm.get(o);f._sys++;f._pop+=s._pop||0;}const sec=S.sectors[s._sec];if(sec)sec._cnt.set(o,(sec._cnt.get(o)||0)+1);}
 for(const sec of S.sectors){let bo=0,bc=0;sec._cnt.forEach((c,o)=>{if(o&&c>bc){bc=c;bo=o;}});const share=sec._n?bc/sec._n:0;sec._own=share>S.opt.controlShare?bo:0;sec._share=share;if(sec._own)fm.get(sec._own)._sec++;}ensureCapitals();}
function pickCapPlanet(s){const d=getD(s);let b=-1,bp=-1e9;d.planets.forEach((p,i)=>{const v=(p.pop||0)*10+(['terran','ocean','jungle','tundra'].includes(p.t)?3:0)-(['gas','icegiant','dwarf'].includes(p.t)?2:0)-(p.a||0)*.01;if(v>bp){bp=v;b=i;}});return b;}
function ensureCapitals(){S.systems.forEach(s=>{s._fcap=0;});
 for(const f of S.factions){const okSys=f.cap!=null&&S.systems[f.cap]&&(f.capManual||S.systems[f.cap]._own===f.id);
  if(!okSys){let best=-1,bi=-1e9;S.systems.forEach((s,i)=>{if(s._own!==f.id)return;const v=s._imp+(s._pop>0?5:0)-(s._reg<0?9:0);if(v>bi){bi=v;best=i;}});f.cap=best>=0?best:null;f.capP=best>=0?pickCapPlanet(S.systems[best]):-1;f.capManual=false;}
  else{const n=getD(S.systems[f.cap]).planets.length;if(f.capP==null||f.capP>=n||(f.capP<0&&n))f.capP=pickCapPlanet(S.systems[f.cap]);}
  if(f.cap!=null&&S.systems[f.cap])S.systems[f.cap]._fcap=f.id;}}
const factionById=id=>S.factions.find(f=>f.id===id);
function addFaction(name,color){const used=new Set(S.factions.map(f=>f.id));let id=1;while(used.has(id))id++;if(id>254)return null;const n=S.factions.length;
 const f={id,name:name||factionName(S.params.nameStyle,mkRng(Math.floor(Math.random()*4e9))),color:color||hslHex((n*137.5+20)%360,62,56),visible:true};S.factions.push(f);S.activeFaction=f.id;return f;}
function removeFaction(id){pushHist();for(let k=0;k<D.grid.length;k++)if(D.grid[k]===id)D.grid[k]=0;S.factions=S.factions.filter(f=>f.id!==id);S.systems.forEach(s=>{if(s.ov===id)delete s.ov;});S.objects.forEach(o=>{if(o.owner===id)delete o.owner;});S.fleets=(S.fleets||[]).filter(f=>f.faction!==id);delete D.terr[id];
 if(S.activeFaction===id)S.activeFaction=S.factions.length?S.factions[0].id:0;recomputeOwnership();}
function clearTerritories(){pushHist();D.grid.fill(0);D.terr={};D.dirty.clear();S.systems.forEach(s=>{delete s.ov;});recomputeOwnership();}

/* ---- random dominions ---- */
function genDominions(k,coverage,organic){pushHist();const r=mkRng(Math.floor(Math.random()*4e9));D.grid.fill(0);S.factions=[];S.fleets=[];D.terr={};D.dirty.clear();S.systems.forEach(s=>{delete s.ov;});
 const sy=S.systems;const cand=sy.map((s,i)=>i).filter(i=>sy[i]._pop>0&&sy[i]._reg>=0).sort((a,b)=>sy[b]._imp-sy[a]._imp).slice(0,Math.max(k*8,30));if(!cand.length)return;
 const chosen=[cand[r.int(0,Math.min(cand.length-1,8))]];while(chosen.length<k&&chosen.length<cand.length){let b=-1,bd=-1;for(const c of cand){let md=1e18;for(const ch of chosen)md=Math.min(md,Math.hypot(sy[c].x-sy[ch].x,sy[c].y-sy[ch].y));md*=.7+.6*r();if(md>bd){bd=md;b=c;}}chosen.push(b);}
 const used=new Set(),fs=chosen.map((c,n)=>{const f={id:n+1,name:uniqName(()=>factionName(S.params.nameStyle,r),used),color:hslHex((n*137.5+25)%360,60,56),visible:true,cap:c,str:r.range(.75,1.35),nseed:Math.floor(r()*1e6)};return f;});
 const cells=[],cost=[],own=[];for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const idx=j*GN+i;if(!D.inside[idx])continue;const x=-FRAME/2+(i+.5)*CELL,y=-FRAME/2+(j+.5)*CELL;let bc=1e18,bf=0;
  for(let n=0;n<fs.length;n++){const f=fs[n],c=sy[f.cap];const d=Math.hypot(x-c.x,y-c.y)/f.str+organic*420*(fbm(x/230+n*17,y/230,f.nseed)-.5);if(d<bc){bc=d;bf=f.id;}}cells.push(idx);cost.push(bc);own.push(bf);}
 const sorted=Float32Array.from(cost).sort();const thr=sorted[Math.min(sorted.length-1,Math.floor(coverage*sorted.length))];
 for(let n=0;n<cells.length;n++)if(cost[n]<=thr)D.grid[cells[n]]=own[n];
 S.factions=fs.map(f=>({id:f.id,name:f.name,color:f.color,visible:true,cap:f.cap}));S.activeFaction=S.factions[0].id;dirtyAll();rebuildTerritory();recomputeOwnership();}

/* ---- grid RLE (for saving) ---- */
function rleEnc(g){const out=[];let v=g[0],c=1;for(let i=1;i<g.length;i++){if(g[i]===v)c++;else{out.push(v,c);v=g[i];c=1;}}out.push(v,c);return out;}
function rleDec(a){const g=new Uint8Array(GN*GN);let p=0;for(let i=0;i+1<a.length;i+=2){g.fill(a[i],p,p+a[i+1]);p+=a[i+1];}return g;}

/* ================= SMART CLAIM: draw an area, faction takes N connected systems ================= */
function sysHash(){if(D.sh)return D.sh;const m=new Map(),cs=50;S.systems.forEach((s,i)=>{const k=Math.floor(s.x/cs)+','+Math.floor(s.y/cs);let l=m.get(k);if(!l)m.set(k,l=[]);l.push(i);});D.sh={m,cs};return D.sh;}
function nearestSys(x,y){const{m,cs}=sysHash();const cx=Math.floor(x/cs),cy=Math.floor(y/cs);let b=-1,bd=1e18;
 for(let r=0;r<=4;r++){for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const l=m.get((cx+i)+','+(cy+j));if(l)for(const k of l){const d=(S.systems[k].x-x)**2+(S.systems[k].y-y)**2;if(d<bd){bd=d;b=k;}}}if(b>=0&&Math.sqrt(bd)<=r*cs)break;}
 return b;}
function pip(pts,x,y){let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function distToPoly(pts,x,y){let bd=1e18;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy||1,t=clamp(((x-a[0])*dx+(y-a[1])*dy)/l2,0,1);bd=Math.min(bd,Math.hypot(a[0]+dx*t-x,a[1]+dy*t-y));}return bd;}
function smartClaim(pts){const f=factionById(S.activeFaction);if(!f){toast('Add or select a faction first');return;}if(pts.length<3)return;
 const N=Math.max(1,Math.round(+f.target||30)),sy=S.systems;pushHist();
 if(S.opt.claimReplace){for(let k=0;k<D.grid.length;k++)if(D.grid[k]===f.id)setCell(k,0);}
 recomputeOwnership();
 const steal=!!S.opt.claimSteal,blocked=i=>{const s=sy[i];if(s.ov!==undefined&&s.ov!==f.id)return true;return!steal&&s._own&&s._own!==f.id;};
 let cx=0,cy=0;pts.forEach(p=>{cx+=p[0];cy+=p[1];});cx/=pts.length;cy/=pts.length;
 const inside=sy.map(s=>pip(pts,s.x,s.y)),pri=i=>(inside[i]?0:distToPoly(pts,sy[i].x,sy[i].y))+Math.hypot(sy[i].x-cx,sy[i].y-cy)*.15;
 let start=-1,bd=1e18;sy.forEach((s,i)=>{if(blocked(i))return;const d=(inside[i]?0:1e6)+Math.hypot(s.x-cx,s.y-cy);if(d<bd){bd=d;start=i;}});
 if(start<0){toast('Every nearby system already belongs to another faction');return;}
 const sel=new Set(),seen=new Set([start]),hp=new Heap();hp.push(pri(start),start);
 while(hp.size&&sel.size<N){const[,u]=hp.pop();sel.add(u);for(const e of D.adj[u]){if(seen.has(e.j)||blocked(e.j))continue;seen.add(e.j);hp.push(pri(e.j),e.j);}}
 // territory = every cell nearer (with a penalty for crossing a sector/region border) to a chosen system than to any other
 ensureCellReg();if(!D.inside)buildInside();const REACH=170,PS=34,PR=55,{m:hm,cs:hcs}=sysHash(),done=new Set();
 const secId=sy.map(s=>S.sectors[s._sec]?S.sectors[s._sec].id:0);
 const best=(wx,wy,idx)=>{const cx0=Math.floor(wx/hcs),cy0=Math.floor(wy/hcs),sg=D.secGrid?D.secGrid[idx]:0,rg=D.cellReg[idx];let bk=-1,bc=1e18,bd=0;
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){const l=hm.get((cx0+a)+','+(cy0+b));if(!l)continue;for(const k of l){const d=Math.hypot(sy[k].x-wx,sy[k].y-wy);if(d>REACH*1.6)continue;const c=d+(secId[k]!==sg?PS:0)+(sy[k]._reg!==rg?PR:0);if(c<bc){bc=c;bk=k;bd=d;}}}
  return bk>=0&&bd<=REACH&&sel.has(bk);};
 for(const si of sel){const s=sy[si],i0=Math.floor((s.x-REACH+FRAME/2)/CELL),i1=Math.floor((s.x+REACH+FRAME/2)/CELL),j0=Math.floor((s.y-REACH+FRAME/2)/CELL),j1=Math.floor((s.y+REACH+FRAME/2)/CELL);
  for(let j=Math.max(0,j0);j<=Math.min(GN-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(GN-1,i1);i++){const idx=j*GN+i;if(done.has(idx))continue;done.add(idx);if(!D.inside[idx])continue;if(!steal&&D.grid[idx]&&D.grid[idx]!==f.id)continue;
   if(best(-FRAME/2+(i+.5)*CELL,-FRAME/2+(j+.5)*CELL,idx))setCell(idx,f.id);}}
 dirtyAll();scheduleTerr(true);if(window.onTerritoryChanged)window.onTerritoryChanged();
 toast(sel.size<N?`Claimed ${sel.size} systems — only that many were reachable (${N} requested)`:`${f.name} claimed ${sel.size} connected systems`,3500);}
function applyShape(pts){if(TL.tool==='patrol'||TL.tool==='patrolpoly'){setPatrol(pts);return;}if(TL.tool==='dsector'||TL.tool==='dsectorpoly'){drawSector(pts);return;}if(TL.tool==='msel'||TL.tool==='mselpoly'){multiSelect(pts);return;}if(TL.tool==='claim'||TL.tool==='claimpoly'){if(TL.mode==='erase'){pushHist();fillPolygon(pts,0);scheduleTerr(true);}else smartClaim(pts);}else{pushHist();fillPolygon(pts,TL.mode==='paint'?S.activeFaction:0);scheduleTerr(true);}}

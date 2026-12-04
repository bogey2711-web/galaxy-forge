/* ================= SECTORS AS PAINTED CELLS (draw / re-divide / colour) ================= */
const SEC_PAL=['#e6504b','#3fb86a','#f2c23a','#4a78e0','#f08a35','#a05ad0','#3cc7d0','#e65aa8','#9cc93a','#d8a0a0','#2a9a8a','#b9a0f0','#b0743a','#6fa0c8'];
const SHIST={undo:[],redo:[]};
const jsonNoDerived=o=>JSON.stringify(o,(k,v)=>k[0]==='_'?undefined:v);
function snapSec(){return{g:D.secGrid.slice(),s:jsonNoDerived(S.sectors)};}
function pushSecHist(){SHIST.undo.push(snapSec());if(SHIST.undo.length>30)SHIST.undo.shift();SHIST.redo.length=0;}
function restoreSec(sn){D.secGrid=sn.g;S.sectors=JSON.parse(sn.s);D.sdirty=new Set(S.sectors.map(s=>s.id));D.sterr={};finishSectorEdit(null,true);}
function undoSec(){if(!SHIST.undo.length)return;SHIST.redo.push(snapSec());restoreSec(SHIST.undo.pop());}
function redoSec(){if(!SHIST.redo.length)return;SHIST.undo.push(snapSec());restoreSec(SHIST.redo.pop());}
function buildSectorGridFromCenters(){const g=new Uint8Array(GN*GN),sc=S.sectors;for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const x=-FRAME/2+(i+.5)*CELL,y=-FRAME/2+(j+.5)*CELL;let b=0,bd=1e18;for(let k=0;k<sc.length;k++){const d=(x-sc[k].x)**2+(y-sc[k].y)**2;if(d<bd){bd=d;b=k;}}g[j*GN+i]=sc[b].id;}D.secGrid=g;}
function ensureSectorGrid(){const used=new Set();S.sectors.forEach((s,i)=>{if(!s.id||used.has(s.id)){let id=1;while(used.has(id)||S.sectors.some(q=>q!==s&&q.id===id))id++;s.id=id;}used.add(s.id);});
 if(!D.secGrid)buildSectorGridFromCenters();colorSectors(false);D.sdirty=new Set(S.sectors.map(s=>s.id));D.sterr={};}
function colorSectors(force){const g=D.secGrid,adj=new Map(),link=(a,b)=>{if(a===b)return;if(!adj.has(a))adj.set(a,new Set());if(!adj.has(b))adj.set(b,new Set());adj.get(a).add(b);adj.get(b).add(a);};
 for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const a=g[j*GN+i];if(i<GN-1)link(a,g[j*GN+i+1]);if(j<GN-1)link(a,g[(j+1)*GN+i]);}
 if(force)S.sectors.forEach(s=>s.color=null);const byId=new Map(S.sectors.map(s=>[s.id,s])),cnt=SEC_PAL.map(()=>0);S.sectors.forEach(s=>{if(s.color){const i=SEC_PAL.indexOf(s.color);if(i>=0)cnt[i]++;}});
 for(const s of S.sectors){if(s.color)continue;const used=new Set();(adj.get(s.id)||[]).forEach(o=>{const q=byId.get(o);if(q&&q.color)used.add(q.color);});let best=-1,bc=1e9;SEC_PAL.forEach((c,i)=>{const sc=cnt[i]+(used.has(c)?1000:0);if(sc<bc){bc=sc;best=i;}});s.color=SEC_PAL[best];cnt[best]++;}}
function assignSectors(){const sc=S.sectors,idMap=new Map(sc.map((s,i)=>[s.id,i]));D.secIdx=idMap;sc.forEach(s=>{s._n=0;s._cap=-1;s._sx=0;s._sy=0;});
 S.systems.forEach(p=>{const k=gcell(p.x,p.y);let idx=k>=0?idMap.get(D.secGrid[k]):undefined;if(idx===undefined){let bd=1e18;idx=0;sc.forEach((s,i)=>{const d=(p.x-(s._cx??s.x))**2+(p.y-(s._cy??s.y))**2;if(d<bd){bd=d;idx=i;}});}
  p._sec=idx;p._reg=regionAt(p.x,p.y);const s=sc[idx];s._n++;s._sx+=p.x;s._sy+=p.y;});
 sc.forEach(s=>{s._cx=s._n?s._sx/s._n:s.x;s._cy=s._n?s._sy/s._n:s.y;s._reg=regionAt(s._cx,s._cy);});
 S.systems.forEach(s=>{s._cap=false;});const best=new Map();
 S.systems.forEach((p,i)=>{sysStats(p);const c=best.get(p._sec);if(c===undefined||p._pop>S.systems[c]._pop)best.set(p._sec,i);});
 best.forEach((i,sec)=>{if(S.systems[i]._pop>0){S.systems[i]._cap=true;sc[sec]._cap=i;sysStats(S.systems[i]);}});}
function rebuildSectorTerr(){if(!D.sterr)D.sterr={};const ids=[...D.sdirty].filter(x=>x>0);D.sdirty.clear();if(!ids.length)return;const bb={};for(const id of ids)bb[id]=[GN,GN,-1,-1];const g=D.secGrid;
 for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const b=bb[g[j*GN+i]];if(b){if(i<b[0])b[0]=i;if(j<b[1])b[1]=j;if(i>b[2])b[2]=i;if(j>b[3])b[3]=j;}}
 for(const id of ids){const b=bb[id];if(b[2]<0)delete D.sterr[id];else D.sterr[id]=contourFor(id,b,g);}}
function sectorPath(c,s){const t=D.sterr&&D.sterr[s.id];if(!t)return false;c.beginPath();for(const lp of t.loops){lp.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();}return true;}
function sectorAtWorld(x,y){const k=gcell(x,y);if(k<0)return-1;const i=D.secIdx.get(D.secGrid[k]);return i===undefined?-1:i;}
function pruneSectors(){const cnt=new Map();for(let k=0;k<D.secGrid.length;k++){const v=D.secGrid[k];cnt.set(v,(cnt.get(v)||0)+1);}S.sectors=S.sectors.filter(s=>{const keep=cnt.get(s.id)>0;if(!keep&&D.sterr)delete D.sterr[s.id];return keep;});}
function finishSectorEdit(selId,quiet){pruneSectors();colorSectors(false);assignSectors();rebuildSectorTerr();recomputeOwnership();D.cellReg=D.cellReg;
 const i=selId?S.sectors.findIndex(s=>s.id===selId):-1;SEL=i>=0?{type:'sector',id:i}:null;MSEL=null;renderInspector();draw();if(TAB==='sectors'||TAB==='names')renderPanel();if(window.onTerritoryChanged)window.onTerritoryChanged();}
function scanPoly(pts,cb){let minY=1e9,maxY=-1e9;for(const p of pts){minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1]);}const j0=Math.max(0,Math.floor((minY+FRAME/2)/CELL)),j1=Math.min(GN-1,Math.ceil((maxY+FRAME/2)/CELL));
 for(let j=j0;j<=j1;j++){const y=-FRAME/2+(j+.5)*CELL,xs=[];for(let a=0;a<pts.length;a++){const p=pts[a],q=pts[(a+1)%pts.length];if((p[1]<=y&&q[1]>y)||(q[1]<=y&&p[1]>y))xs.push(p[0]+(y-p[1])/(q[1]-p[1])*(q[0]-p[0]));}
  xs.sort((a,b)=>a-b);for(let a=0;a+1<xs.length;a+=2){const i0=Math.max(0,Math.ceil((xs[a]+FRAME/2)/CELL-.5)),i1=Math.min(GN-1,Math.floor((xs[a+1]+FRAME/2)/CELL-.5));for(let i=i0;i<=i1;i++)cb(j*GN+i);}}}
function drawSector(pts){if(pts.length<3)return;pushSecHist();let sec=S.opt.drawIntoSelected&&SEL&&SEL.type==='sector'?S.sectors[SEL.id]:null;
 if(!sec){const used=new Set(S.sectors.map(s=>s.id));let id=1;while(used.has(id))id++;if(id>254)return toast('Sector limit reached');const r=mkRng(Math.floor(Math.random()*4e9));
  sec={id,name:uniqName(()=>sectorName(S.params.nameStyle,r),new Set(S.sectors.map(s=>s.name))),color:null,x:pts[0][0],y:pts[0][1]};S.sectors.push(sec);}
 scanPoly(pts,idx=>{const old=D.secGrid[idx];if(old===sec.id)return;D.secGrid[idx]=sec.id;D.sdirty.add(old);D.sdirty.add(sec.id);});D.sdirty.add(sec.id);
 finishSectorEdit(sec.id);toast(`${sec.name}: ${S.sectors.find(s=>s.id===sec.id)._n} systems`);}
function deleteSector(i){if(S.sectors.length<=1)return toast('Keep at least one sector');pushSecHist();const id=S.sectors[i].id,others=S.sectors.filter(s=>s.id!==id);
 for(let k=0;k<D.secGrid.length;k++){if(D.secGrid[k]!==id)continue;const x=-FRAME/2+((k%GN)+.5)*CELL,y=-FRAME/2+(((k/GN)|0)+.5)*CELL;let b=others[0],bd=1e18;for(const o of others){const d=(x-o._cx)**2+(y-o._cy)**2;if(d<bd){bd=d;b=o;}}D.secGrid[k]=b.id;D.sdirty.add(b.id);}
 D.sdirty.add(id);finishSectorEdit(null);}
function redivideSectors(n){pushSecHist();const r=mkRng(Math.floor(Math.random()*4e9)),cen=kmeans(S.systems,n,r),used=new Set();
 S.sectors=cen.map((c,i)=>({id:i+1,x:+c.x.toFixed(1),y:+c.y.toFixed(1),name:uniqName(()=>sectorName(S.params.nameStyle,r),used),color:null}));
 buildSectorGridFromCenters();D.sdirty=new Set(S.sectors.map(s=>s.id));D.sterr={};finishSectorEdit(null);}

/* ================= SELECTION & INSPECTOR ================= */
function select(type,id,fly){MSEL=null;SEL=type?{type,id}:null;if(type==='fleet'){FL.edit=id;if(TAB!=='fleets'){TAB='fleets';buildRail();renderPanel();}else if(window.refreshFleetUI)window.refreshFleetUI();}renderInspector();draw();if(type==='route'&&window.refreshRouteUI&&TAB==='routes')window.refreshRouteUI();}
function ownerName(o){const f=o?factionById(o):null;return f?f.name:'Independent / unclaimed';}
function renderInspector(){const el=$('#inspector');if(S&&MSEL&&!SEL){renderBulkInspector(el);return;}if(!SEL||!S||SEL.type==='fleet'){el.style.display='none';return;}el.style.display='block';el.innerHTML='';
 const head=t=>h('h4',null,t,h('button',{class:'btn sm',onclick:()=>select(null)},'✕'));
 const kv=(...a)=>{const d=h('div',{class:'kv'});for(let i=0;i<a.length;i+=2)d.append(h('span',null,a[i]),h('span',null,a[i+1]));return d;};
 if(SEL.type==='system'){const s=S.systems[SEL.id];if(!s){el.style.display='none';return;}const d=getD(s);
  const own=h('select',{onchange:()=>{const v=own.value;if(v==='auto')delete s.ov;else if(v==='none')s.ov=null;else s.ov=+v;recomputeOwnership();if(window.onTerritoryChanged)window.onTerritoryChanged();renderInspector();draw();saveSoon();}},
   h('option',{value:'auto'},'Auto — follows territory map'),h('option',{value:'none',selected:s.ov===null},'Independent (pinned)'),S.factions.map(f=>h('option',{value:f.id,selected:s.ov===f.id},'Pinned: '+f.name)));
  el.append(head(s._fcap&&factionById(s._fcap)?'★ Capital of '+factionById(s._fcap).name:s._cap?'★ Sector capital system':'Star system'),h('input',{type:'text',value:s.name,style:'font-size:15px;font-weight:600',oninput:e=>{s.name=e.target.value;draw();saveSoon();}}),
   kv('Grid',gridCode(s.x,s.y),'Sector',h('a',{href:'#',style:'color:var(--acc)',onclick:e=>{e.preventDefault();select('sector',s._sec);}},S.sectors[s._sec].name),'Region',regName(s._reg),'Controlled by',ownerName(s._own),
    'Stars',d.stars.map((st,i)=>STAR[st.t].n).join(' + '),'Planets',`${s._np} · ${s._nm} moons`,'Belts / fields',d.belts.length,'Population',fmtPop(s._pop),'Features',d.feats.join(', ')||'—'),
   h('label',{class:'ctl'},h('span',{class:'lbl'},'Ownership'),own),
   h('div',{class:'btns'},btn('Open system view',()=>openSystem(SEL.id),'pri'),(()=>{const af=factionById(S.activeFaction);return af?btn('★ Make capital of '+af.name,()=>{af.cap=SEL.id;af.capP=pickCapPlanet(s);af.capManual=true;recomputeOwnership();renderInspector();draw();saveSoon();},'sm'):null;})(),btn('Route from here…',()=>{const r=mkRng(Math.floor(Math.random()*4e9));startPick('Click the destination system',b=>{const rt=newRoute(SEL.id,b,r);select('route',rt.id);TAB='routes';buildRail();renderPanel();draw();});},'sm')));}
 else if(SEL.type==='sector'){const s=S.sectors[SEL.id];if(!s){el.style.display='none';return;}const f=factionById(S.activeFaction);let pop=0;S.systems.forEach(p=>{if(p._sec===SEL.id)pop+=p._pop;});
  el.append(head('Sector'),h('input',{type:'text',value:s.name,style:'font-size:15px;font-weight:600',oninput:e=>{s.name=e.target.value;draw();saveSoon();}}),
   kv('Region',regName(s._reg),'Systems',s._n,'Population',fmtPop(pop),'Controlled by',s._own?ownerName(s._own):`No majority (${Math.round((s._share||0)*100)}% top share)`),
   h('div',{class:'row'},h('span',{class:'mut'},'Colour'),h('input',{type:'color',value:s.color||'#888888',oninput:e=>{s.color=e.target.value;draw();if(TAB==='sectors')saveSoon();}}),h('span',{style:'flex:1'}),btn('Delete sector',()=>deleteSector(SEL.id),'sm dng')),h('div',{class:'btns'},btn(f?`Give to ${f.name}`:'Give to active faction',()=>{if(!f)return toast('Create a faction first');pushHist();fillSector(SEL.id,f.id);scheduleTerr(true);if(window.onTerritoryChanged)window.onTerritoryChanged();renderInspector();},'sm'),
    btn('Release',()=>{pushHist();fillSector(SEL.id,0);scheduleTerr(true);renderInspector();},'sm'),btn('Reset label',()=>{delete s.labelPos;draw();},'sm'),btn('Re-roll name',()=>{s.name=sectorName(S.params.nameStyle,mkRng(Math.floor(Math.random()*4e9)));renderInspector();draw();},'sm')));}
 else if(SEL.type==='object'){const o=S.objects.find(q=>q.id===SEL.id);if(!o){el.style.display='none';return;}const K=OBJK[o.kind];
  el.append(head(K.label),h('input',{type:'text',value:o.name,style:'font-size:15px;font-weight:600',oninput:e=>{o.name=e.target.value;draw();saveSoon();}}),
   h('label',{class:'ctl'},h('span',{class:'lbl'},'Type'),h('select',{onchange:e=>{o.kind=e.target.value;o.color=OBJK[o.kind].cols[0];D.sprites.delete(o.id);renderInspector();draw();saveSoon();}},Object.entries(OBJK).map(([k,v])=>h('option',{value:k,selected:k===o.kind},v.label)))),
   h('div',{class:'row'},h('span',{class:'mut'},'Colour'),h('input',{type:'color',value:/^#[0-9a-f]{6}$/i.test(o.color)?o.color:'#888888',oninput:e=>{o.color=e.target.value;D.sprites.delete(o.id);draw();}})),
   fSlider('Size',o,'r',6,200,1,()=>{D.sprites.delete(o.id);draw();}),kv('Grid',gridCode(o.x,o.y),'Region',regName(regionAt(o.x,o.y))),h('div',{class:'note'},'Drag it on the map to move it.'),
   (()=>{let both=true;const sel=h('select',{onchange:e=>{setObjOwner(o,+e.target.value||0,both);}},h('option',{value:0,selected:!o.owner},'Unclaimed'),S.factions.map(fc=>h('option',{value:fc.id,selected:o.owner===fc.id},fc.name)));
    return h('div',null,h('label',{class:'ctl'},h('span',{class:'lbl'},'Controlled by'),sel),o.kind==='wormhole'&&o.link?h('label',{class:'chk'},h('input',{type:'checkbox',checked:true,onchange:e=>{both=e.target.checked;}}),'Apply to the linked end too'):null);})(),
   h('div',{class:'btns'},btn('Delete',()=>delObject(o.id),'sm dng')));}
 else if(SEL.type==='route'){const r=S.routes.find(q=>q.id===SEL.id);if(!r){el.style.display='none';return;}
  el.append(head('Route '+r.num),h('input',{type:'text',value:r.name,style:'font-size:15px;font-weight:600',oninput:e=>{r.name=e.target.value;draw();saveSoon();}}),
   kv('Runs from',S.systems[r.from].name,'To',S.systems[r.to].name,'Length',routePath(r).length+' systems'),h('div',{class:'btns'},btn('Edit in Routes tab',()=>{TAB='routes';buildRail();renderPanel();},'sm')));}}

/* ================= PICK MODE ================= */
function startPick(msg,cb){TL.pick={cb};setTool('select');cvs.className='pick';const b=$('#banner');b.textContent=msg+'  ·  Esc to cancel';b.style.display='block';draw();}
/* ---- build a route one stop at a time ---- */
function startBuild(ext){setTool('select');TL.pick={build:true,rt:ext||null,start:null,isNew:!ext,snap:ext?JSON.stringify({from:ext.from,to:ext.to,via:ext.via}):null};cvs.className='pick';buildBanner();draw();}
function buildBanner(){const B=TL.pick;if(!B||!B.build)return;const n=B.rt?2+B.rt.via.length:(B.start!=null?1:0);const b=$('#banner');
 b.textContent=(n===0?'Click the START system':n===1?'Click the next stop':`${n} stops — click the next stop`)+'  ·  click the last stop again or press Enter to finish · Backspace undoes · Esc cancels';b.style.display='block';}
function refreshRoutes(){if(window.refreshRouteUI&&TAB==='routes')window.refreshRouteUI();}
function buildAdd(i){const B=TL.pick;if(!B||!B.build)return;let rt=B.rt;
 if(!rt){if(B.start==null)B.start=i;else if(i!==B.start){rt=B.rt=newRoute(B.start,i,mkRng(Math.floor(Math.random()*4e9)));select('route',rt.id);TL.pick=B;}else return;}
 else{if(i===rt.to){finishBuild();return;}rt.via.push(rt.to);rt.to=i;rt._path=null;}
 buildBanner();refreshRoutes();draw();}
function buildUndo(){const B=TL.pick;if(!B||!B.build)return;const rt=B.rt;
 if(rt){if(rt.via.length){rt.to=rt.via.pop();rt._path=null;}else if(B.isNew){S.routes=S.routes.filter(r=>r!==rt);B.start=rt.from;B.rt=null;SEL=null;renderInspector();}}else B.start=null;
 buildBanner();refreshRoutes();draw();}
function finishBuild(){const B=TL.pick;if(!B||!B.build)return;const rt=B.rt;endPick();if(rt){toast(`Route built: ${rt.name} — ${routePath(rt).length} systems`,3000);select('route',rt.id);}saveSoon();refreshRoutes();draw();}
function cancelBuild(){const B=TL.pick;if(!B||!B.build)return;if(B.rt&&B.isNew){S.routes=S.routes.filter(r=>r!==B.rt);SEL=null;renderInspector();}else if(B.rt&&B.snap){const o=JSON.parse(B.snap);Object.assign(B.rt,o);B.rt._path=null;}endPick();refreshRoutes();draw();}
function endPick(){TL.pick=null;$('#banner').style.display='none';cvs.className=(TL.tool==='select')?'':'paint';draw();}

/* ================= TOOLBAR ================= */
function buildToolbar(){const tb=$('#toolbar');tb.innerHTML='';
 const T=(id,label,title,cap)=>h('button',{class:'tb tool','data-tool':id,title,onclick:()=>{setTool(id);const want=['dsector','dsectorpoly'].includes(id)?'sectors':['msel','mselpoly'].includes(id)?null:'factions';if(want&&id!=='select'&&TAB!==want){TAB=want;buildRail();renderPanel();}}},h('span',{class:'ti'},label),h('span',{class:'tc'},cap||''));
 const search=h('input',{type:'text',id:'search',placeholder:'Find system, sector, object…',autocomplete:'off'});const sg=h('div',{id:'sugg'});
 const go=(t,id)=>{sg.style.display='none';search.value='';if(t==='system'){const s=S.systems[id];select('system',id);flyTo(s.x,s.y,3.2);}else if(t==='sector'){const s=S.sectors[id];select('sector',id);flyTo(s.x,s.y,1.2);}else if(t==='object'){const o=S.objects.find(q=>q.id===id);select('object',id);flyTo(o.x,o.y,1.8);}else if(t==='faction'){const tt=D.terr[id];if(tt&&tt.lab)flyTo(tt.lab.cx,tt.lab.cy,1);}};
 const upd=()=>{const q=search.value.trim().toLowerCase();sg.innerHTML='';if(!q){sg.style.display='none';return;}const res=[];
  S.systems.forEach((s,i)=>{if(s.name.toLowerCase().includes(q))res.push(['system',i,s.name,'system']);});S.sectors.forEach((s,i)=>{if(s.name.toLowerCase().includes(q))res.push(['sector',i,s.name,'sector']);});S.objects.forEach(o=>{if(o.name.toLowerCase().includes(q))res.push(['object',o.id,o.name,OBJK[o.kind].label]);});S.factions.forEach(f=>{if(f.name.toLowerCase().includes(q))res.push(['faction',f.id,f.name,'faction']);});
  res.slice(0,9).forEach(r=>sg.append(h('div',{onclick:()=>go(r[0],r[1])},r[2],h('span',{class:'mut'},'  '+r[3]))));sg.style.display=res.length?'block':'none';sg._first=res[0];};
 search.addEventListener('input',upd);search.addEventListener('keydown',e=>{if(e.key==='Enter'&&sg._first)go(sg._first[0],sg._first[1]);e.stopPropagation();});search.addEventListener('blur',()=>setTimeout(()=>sg.style.display='none',180));
 tb.append(T('select','✥','Select / pan (V)','Pan'),h('span',{class:'sep'}),T('brush','✎','Brush (B)','Brush'),T('lasso','➰','Lasso fill (L)','Lasso'),T('polygon','⬠','Polygon fill (P)','Polygon'),T('sector','▦','Whole sector (S)','Sector'),T('region','◉','Whole region (G)','Region'),h('span',{class:'sep'}),
  T('claim','◎','Smart claim: draw an area, faction takes N connected systems (C)','Claim'),T('claimpoly','◎','Smart claim with polygon','Claim ⬠'),h('span',{class:'sep'}),T('dsector','▦','Draw a new sector (lasso)','New sector'),T('dsectorpoly','▦','Draw a new sector (polygon)','Sector ⬠'),h('span',{class:'sep'}),T('msel','⬚','Multi-select systems: draw around them for bulk edits (M)','Select'),T('mselpoly','⬚','Multi-select with polygon','Select ⬠'),h('span',{class:'sep'}),
  h('button',{class:'tb','data-mode':'1',title:'Paint / erase (E)',onclick:()=>{TL.mode=TL.mode==='paint'?'erase':'paint';syncToolbar();draw();}},'Paint'),
  h('input',{type:'range',min:8,max:160,value:TL.brush,title:'Brush size',oninput:e=>{TL.brush=+e.target.value;draw();}}),h('span',{class:'sep'}),
  h('button',{class:'tb',title:'Undo (Ctrl+Z)',onclick:()=>{undoAny();}},'↶'),h('button',{class:'tb',title:'Redo',onclick:()=>{redoAny();}},'↷'),h('span',{class:'sep'}),
  h('button',{class:'tb'+(S.show.sectorView?' on':''),id:'svbtn',title:'Show / hide sector view',onclick:e=>{S.show.sectorView=!S.show.sectorView;e.currentTarget.classList.toggle('on',S.show.sectorView);if(TAB==='display'||TAB==='sectors')renderPanel();draw();}},'▦ Sectors'),h('button',{class:'tb',title:'Fit galaxy',onclick:fitView},'⛶ Fit'),h('button',{class:'tb',onclick:()=>zoomBy(1.4)},'＋'),h('button',{class:'tb',onclick:()=>zoomBy(1/1.4)},'−'));const ps=$('#psearch');if(ps){ps.innerHTML='';ps.append(search,sg);}
 syncToolbar();}
function zoomBy(f,cx,cy){cx=cx??cssW/2;cy=cy??cssH/2;const w=s2w(cx,cy);V.k=clamp(V.k*f,.14,60);V.x=w[0]-(cx-cssW/2)/V.k;V.y=w[1]-(cy-cssH/2)/V.k;draw();}

/* ================= POINTER EVENTS ================= */
const PTS=new Map();let DOWN=null,DRAG=null,PINCH=null,SPACE=false;
const evPos=e=>{const r=cvs.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
function hitSystem(p){let b=null,bd=1e9;for(const s of HIT.sys){const d=Math.hypot(s.x-p[0],s.y-p[1]);const th=Math.max(8,s.r+4);if(d<th&&d<bd){bd=d;b=s.i;}}return b;}
function hitObject(p){let b=null,bd=1e9;for(const o of HIT.obj){const d=Math.hypot(o.x-p[0],o.y-p[1]);if(d<o.r&&d<bd){bd=d;b=o.id;}}return b;}
function hitLabel(p){for(let i=HIT.lab.length-1;i>=0;i--){const l=HIT.lab[i];if(p[0]>=l.x0&&p[0]<=l.x1&&p[1]>=l.y0&&p[1]<=l.y1)return l;}return null;}
function hitRoute(p){if(!S.show.routes)return null;for(const rt of S.routes){const path=routePath(rt);for(let i=0;i<path.length-1;i++){const a=S.systems[path[i]],b=S.systems[path[i+1]];const ax=(a.x-V.x)*V.k+cssW/2,ay=(a.y-V.y)*V.k+cssH/2,bx=(b.x-V.x)*V.k+cssW/2,by=(b.y-V.y)*V.k+cssH/2;const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1;const t=clamp(((p[0]-ax)*dx+(p[1]-ay)*dy)/l2,0,1);if(Math.hypot(ax+dx*t-p[0],ay+dy*t-p[1])<6)return rt.id;}}return null;}
function hitSector(p){const w=s2w(p[0],p[1]);const th=Math.atan2(w[1],w[0]);if(Math.hypot(w[0],w[1])>samp(D.silh,th)*1.03)return null;const i=sectorAtWorld(w[0],w[1]);return i>=0?i:null;}
function pinchInit(){const a=[...PTS.values()];PINCH={d:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),k:V.k};DRAG=null;DOWN=null;}
cvs.addEventListener('pointerdown',e=>{cvs.setPointerCapture(e.pointerId);const p=evPos(e);PTS.set(e.pointerId,p);if(PTS.size===2){pinchInit();return;}
 DOWN={p,btn:e.button,moved:0,x0:V.x,y0:V.y};DRAG=null;const w=s2w(p[0],p[1]);
 if(e.button!==0||SPACE){DRAG={type:'pan'};return;}
 if(!TL.pick&&TL.tool==='select'&&!e.shiftKey){const fid=hitFleet(p);if(fid!=null){DRAG={type:'fleet',id:fid,moved:false};return;}}
 if(e.shiftKey&&!TL.pick&&TL.tool==='select'){TL.marq={a:p,b:p};DRAG={type:'marq'};return;}
 if(TL.pick||TL.tool==='select'){const L=!TL.pick&&hitLabel(p);if(L){DRAG={type:'label',L};return;}const sid=!TL.pick?hitSystem(p):null;if(sid!=null){DRAG={type:'sys',id:sid,last:null,moved:false};return;}const oid=!TL.pick&&hitObject(p);if(oid&&hitSystem(p)==null){DRAG={type:'obj',id:oid};return;}DRAG={type:'pan'};return;}
 if(TL.tool==='brush'){pushHist();const f=S.activeFaction;if(TL.mode==='paint'&&!f){toast('Add or select a faction first');DRAG=null;return;}TL.painting=true;DRAG={type:'paint',last:w};stamp(w[0],w[1],TL.brush,TL.mode==='paint'?f:0);scheduleTerr();draw();return;}
 if(LASSO_T.includes(TL.tool)){TL.lasso=[w];DRAG={type:'lasso'};return;}
 DRAG={type:'click'};});
cvs.addEventListener('pointermove',e=>{const p=evPos(e);PTS.set(e.pointerId,p);TL.cursor=p;
 if(PTS.size===2&&PINCH){const a=[...PTS.values()];const d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);const cx=(a[0][0]+a[1][0])/2,cy=(a[0][1]+a[1][1])/2;const w=s2w(cx,cy);V.k=clamp(PINCH.k*d/PINCH.d,.14,60);V.x=w[0]-(cx-cssW/2)/V.k;V.y=w[1]-(cy-cssH/2)/V.k;draw();return;}
 if(DOWN){const dx=p[0]-DOWN.p[0],dy=p[1]-DOWN.p[1];DOWN.moved=Math.max(DOWN.moved,Math.hypot(dx,dy));}
 if(DRAG&&e.buttons){const w=s2w(p[0],p[1]);
  if(DRAG.type==='pan'){V.x=DOWN.x0-(p[0]-DOWN.p[0])/V.k;V.y=DOWN.y0-(p[1]-DOWN.p[1])/V.k;cvs.style.cursor='grabbing';}
  else if(DRAG.type==='label'&&DOWN.moved>3){const L=DRAG.L,t=L.kind==='region'?S.regions[L.id]:L.kind==='unknown'?S.unknown:L.kind==='sector'?S.sectors[L.id]:factionById(L.id);if(t)t.labelPos=[w[0],w[1]];}
  else if(DRAG.type==='fleet'&&DOWN.moved>3&&!netLocked()){const fl=S.fleets.find(q=>q.id===DRAG.id);if(fl&&fl.status==='space'){fl.pos=[w[0],w[1]];DRAG.moved=true;cvs.style.cursor='grabbing';}}
  else if(DRAG.type==='sys'&&DOWN.moved>3&&!netLocked()){if(!DRAG.last){DRAG.last=s2w(DOWN.p[0],DOWN.p[1]);if(!(MSEL&&MSEL.systems.includes(DRAG.id)))select('system',DRAG.id);}
   const ids=MSEL&&MSEL.systems.includes(DRAG.id)?MSEL.systems:[DRAG.id],dx=w[0]-DRAG.last[0],dy=w[1]-DRAG.last[1];for(const i of ids){const s=S.systems[i];s.x+=dx;s.y+=dy;}DRAG.last=w;DRAG.moved=true;cvs.style.cursor='grabbing';}
  else if(DRAG.type==='obj'&&DOWN.moved>3&&!netLocked()){const o=S.objects.find(q=>q.id===DRAG.id);if(o){o.x=w[0];o.y=w[1];select('object',o.id);}}
  else if(DRAG.type==='marq'){TL.marq.b=p;}
  else if(DRAG.type==='paint'){strokeLine(DRAG.last[0],DRAG.last[1],w[0],w[1],TL.brush,TL.mode==='paint'?S.activeFaction:0);DRAG.last=w;scheduleTerr();}
  else if(DRAG.type==='lasso'){const l=TL.lasso[TL.lasso.length-1];if(Math.hypot(w[0]-l[0],w[1]-l[1])>3/V.k)TL.lasso.push(w);}
  draw();return;}
 if(!e.buttons)hoverAt(p);else draw();});
function setObjOwner(o,id,both){const set=q=>{if(id)q.owner=id;else delete q.owner;};set(o);if(both&&o.kind==='wormhole'&&o.link){const q=S.objects.find(x=>x.id===o.link);if(q)set(q);}recomputeOwnership();if(window.onTerritoryChanged)window.onTerritoryChanged();renderInspector();draw();saveSoon();}
function finishSysMove(d){const ids=MSEL&&MSEL.systems.includes(d.id)?MSEL.systems:[d.id];
 for(const i of ids){const s=S.systems[i];s.x=+s.x.toFixed(1);s.y=+s.y.toFixed(1);s._reg=regionAt(s.x,s.y);}
 D.sh=null;D.glow=null;assignSectors();buildGraph();S.routes.forEach(r=>delete r._path);recomputeOwnership();
 if(typeof refreshRoutes==='function')refreshRoutes();renderInspector();saveSoon();draw();}
function endPtr(e){const p=evPos(e);PTS.delete(e.pointerId);cvs.style.cursor='';if(PINCH){if(PTS.size<2)PINCH=null;DOWN=null;DRAG=null;return;}if(!DOWN)return;
 if(DRAG&&DRAG.type==='marq'){const m=TL.marq;TL.marq=null;DRAG=null;DOWN=null;if(m&&Math.hypot(m.b[0]-m.a[0],m.b[1]-m.a[1])>5){const a=s2w(Math.min(m.a[0],m.b[0]),Math.min(m.a[1],m.b[1])),b=s2w(Math.max(m.a[0],m.b[0]),Math.max(m.a[1],m.b[1]));const prev=(e.ctrlKey||e.metaKey)&&MSEL?MSEL.systems.slice():[];multiSelect([a,[b[0],a[1]],b,[a[0],b[1]]]);if(prev.length){MSEL={systems:[...new Set([...prev,...(MSEL?MSEL.systems:[])])]};renderInspector();}}draw();return;}
 const click=DOWN.moved<4;const w=s2w(p[0],p[1]);const d=DRAG;DRAG=null;const dn=DOWN;DOWN=null;
 if(d&&d.type==='paint'){TL.painting=false;scheduleTerr(true);if(window.onTerritoryChanged)window.onTerritoryChanged();return;}
 if(d&&d.type==='lasso'){const pts=TL.lasso;TL.lasso=[];if(pts.length>2)applyShape(pts);draw();return;}
 if(d&&d.type==='fleet'){if(click)select('fleet',d.id);else if(d.moved){const fl=S.fleets.find(q=>q.id===d.id);if(fl)fl.pos=[+fl.pos[0].toFixed(1),+fl.pos[1].toFixed(1)];saveSoon();}draw();return;}
 if(d&&d.type==='sys'){if(d.moved)finishSysMove(d);else if(!click)draw();if(d.moved)return;}
 if(d&&(d.type==='label'||d.type==='obj')&&!click){saveSoon();return;}
 if(!click||dn.btn!==0)return;
 if(TL.pick&&TL.pick.build){const i=hitSystem(p);if(i!=null)buildAdd(i);return;}
 if(TL.pick){const i=hitSystem(p);if(i!=null){const cb=TL.pick.cb;endPick();cb(i);}return;}
 switch(TL.tool){
  case'select':{const L=hitLabel(p);if(L&&L.kind==='sector'){select('sector',L.id);return;}const si=hitSystem(p);if(si!=null)return select('system',si);const oi=hitObject(p);if(oi!=null)return select('object',oi);const ri=hitRoute(p);if(ri!=null)return select('route',ri);const se=hitSector(p);if(se!=null)return select('sector',se);select(null);return;}
  case'polygon':case'claimpoly':case'dsectorpoly':case'mselpoly':{const f=S.activeFaction;if((TL.tool==='polygon'||TL.tool==='claimpoly')&&TL.mode==='paint'&&!f)return toast('Add or select a faction first');if(TL.poly.length>2){const a=w2s(TL.poly[0][0],TL.poly[0][1]);if(Math.hypot(a[0]-p[0],a[1]-p[1])<10){finishPolygon();return;}}TL.poly.push(w);draw();return;}
  case'sector':{if(TL.mode==='paint'&&!S.activeFaction)return toast('Add or select a faction first');const si=sectorAtWorld(w[0],w[1]);if(si<0)return;pushHist();fillSector(si,TL.mode==='paint'?S.activeFaction:0);scheduleTerr(true);if(window.onTerritoryChanged)window.onTerritoryChanged();return;}
  case'region':{if(TL.mode==='paint'&&!S.activeFaction)return toast('Add or select a faction first');const ri=regionAt(w[0],w[1]);if(ri<0&&!S.unknown.enabled)return;pushHist();fillRegion(ri,TL.mode==='paint'?S.activeFaction:0);scheduleTerr(true);if(window.onTerritoryChanged)window.onTerritoryChanged();return;}
  case'fleetpos':{const fl=S.fleets.find(q=>q.id===FL.edit);if(fl){fl.status='space';fl.pos=[+w[0].toFixed(1),+w[1].toFixed(1)];}$('#banner').style.display='none';TL._fpBanner=false;setTool('select');if(window.refreshFleetUI)window.refreshFleetUI();draw();saveSoon();return;}
  case'place':{addObject(TL.place,[w[0],w[1]]);return;}}}
cvs.addEventListener('pointerup',endPtr);cvs.addEventListener('pointercancel',endPtr);
cvs.addEventListener('pointerleave',()=>{TL.cursor=null;hideTip();draw();});
function finishPolygon(){const pts=TL.poly;TL.poly=[];if(pts.length>2){applyShape(pts);if(window.onTerritoryChanged)window.onTerritoryChanged();}draw();}
cvs.addEventListener('dblclick',e=>{const p=evPos(e);if(POLY_T.includes(TL.tool)){TL.poly.pop();finishPolygon();return;}if(TL.tool==='select'&&!TL.pick){const i=hitSystem(p);if(i!=null){select('system',i);openSystem(i);}}});
cvs.addEventListener('wheel',e=>{e.preventDefault();const p=evPos(e);zoomBy(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0013)),p[0],p[1]);},{passive:false});
cvs.addEventListener('contextmenu',e=>e.preventDefault());

/* ---- hover tooltip ---- */
function hideTip(){$('#tip').style.display='none';HOVER=null;}
function hoverAt(p){const tip=$('#tip');let nh=null;
 if(TL.tool==='select'||TL.pick){const si=hitSystem(p);if(si!=null)nh={type:'system',id:si};else if(!TL.pick){const oi=hitObject(p);if(oi!=null)nh={type:'object',id:oi};}}
 const changed=JSON.stringify(nh)!==JSON.stringify(HOVER);HOVER=nh;
 if(nh){tip.innerHTML='';if(nh.type==='system'){const s=S.systems[nh.id];tip.append(h('b',null,s.name),h('br'),`${STAR[getD(s).stars[0].t].n}${getD(s).stars.length>1?' (+'+(getD(s).stars.length-1)+')':''}`,h('br'),`${regName(s._reg)} · ${S.sectors[s._sec].name}`,h('br'),`${s._np} planets · pop ${fmtPop(s._pop)}`,h('br'),h('span',{style:'color:'+(ownerColor(s)||'#8493b0')},ownerName(s._own)));}
  else{const o=S.objects.find(q=>q.id===nh.id);tip.append(h('b',null,o.name),h('br'),OBJK[o.kind].label,...(o.owner&&factionById(o.owner)?[h('div',{class:'mut'},'Controlled by '+factionById(o.owner).name)]:[]));}
  tip.style.display='block';const r=cvs.getBoundingClientRect();tip.style.left=Math.min(p[0]+16,r.width-tip.offsetWidth-8)+'px';tip.style.top=Math.min(p[1]+16,r.height-tip.offsetHeight-8)+'px';}else tip.style.display='none';
 if(changed||TL.tool==='brush'||TL.tool==='sector'||TL.tool==='region'||POLY_T.includes(TL.tool))draw();}

/* ================= KEYBOARD ================= */
window.addEventListener('keydown',e=>{const tag=(e.target.tagName||'').toLowerCase();const typing=tag==='input'&&!['checkbox','radio','range','button'].includes(e.target.type)||tag==='textarea'||tag==='select'||e.target.isContentEditable;
 if(e.key===' '&&!typing)SPACE=true;
 if(TL.pick&&TL.pick.build){if(e.key==='Enter'){finishBuild();return;}if(e.key==='Backspace'){buildUndo();e.preventDefault();return;}if(e.key==='Escape'){cancelBuild();return;}}
 if(e.key==='Escape'){if(!$('#modal').style.display||$('#modal').style.display==='none'){if(TL.pick)endPick();TL.poly=[];TL.lasso=[];if(TL.tool!=='select')setTool('select');else select(null);}else closeSystem();$('#lightbox').style.display='none';draw();return;}
 if(typing)return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redoAny():undoAny();return;}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redoAny();return;}
 if(e.key==='Enter'&&POLY_T.includes(TL.tool)){finishPolygon();return;}
 if(e.ctrlKey||e.metaKey||e.altKey)return;const m={v:'select',b:'brush',l:'lasso',p:'polygon',s:'sector',g:'region',c:'claim',m:'msel'}[e.key.toLowerCase()];
 if(m){setTool(m);if(m!=='select'&&TAB!=='factions'){TAB='factions';buildRail();renderPanel();}}if(e.key.toLowerCase()==='e'){TL.mode=TL.mode==='paint'?'erase':'paint';syncToolbar();draw();}
 if(e.key==='0')fitView();});
window.addEventListener('keyup',e=>{if(e.key===' ')SPACE=false;});
function undoAny(){if(['dsector','dsectorpoly'].includes(TL.tool)||(TAB==='sectors'&&SHIST.undo.length&&!HIST.undo.length))undoSec();else undoT();}
function redoAny(){if(['dsector','dsectorpoly'].includes(TL.tool))redoSec();else redoT();}

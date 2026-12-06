/* ================= MILITARY FLEETS ================= */
const SHIP_TYPES=[['fighter','Fighter / interceptor wing'],['bomber','Bomber wing'],['corvette','Corvette'],['frigate','Frigate'],['destroyer','Destroyer'],['cruiser','Cruiser'],['battlecruiser','Battlecruiser'],['battleship','Battleship'],['dreadnought','Dreadnought'],['carrier','Carrier'],['transport','Troop transport'],['support','Support / supply ship'],['flagship','Flagship / titan']];
const SHIP_CLS=['Light','Heavy','Strike','Escort','Assault','Guard','Command','Interdictor','Stealth','Siege'];
const shipTypes=()=>S&&S.shipTypes&&S.shipTypes.length?S.shipTypes:SHIP_TYPES;
const shipTypeName=k=>(shipTypes().find(t=>t[0]===k)||[0,k])[1];
const ORD=['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth','Eleventh','Twelfth'];
const FL={edit:null};let FLV=[];
const fleetShips=f=>f.ships.reduce((a,s)=>a+(s.named?1:Math.max(1,Math.floor(+s.count)||1)),0);
function newFleet(fid){const fc=factionById(fid);if(!fc){toast('Create a faction first');return null;}S.fleets=S.fleets||[];const n=S.fleets.filter(f=>f.faction===fid).length;
 let sys=fc.cap!=null&&S.systems[fc.cap]?fc.cap:S.systems.findIndex(s=>s._own===fid);if(sys<0)sys=0;
 const f={id:netLocked()?(()=>{const used=new Set([...(S.fleets||[]).map(q=>q.id),...(NET.del||[])]);let id;do{id=fid*1e6+1000+Math.floor(Math.random()*998000);}while(used.has(id));return id;})():S.nextId++,name:`${ORD[n%12]||'Another'} ${['Fleet','Strike Force','Battle Group','Task Force','Armada'][Math.floor(Math.random()*5)]}`,faction:fid,ships:[],status:'docked',dock:{sys,loc:'sys'},pos:null,route:null,patrol:null,showArea:true};S.fleets.push(f);return f;}
function fleetPath(f){const R=f.route;if(!R)return null;const key=R.mode+'|'+R.rid+'|'+R.from+'|'+R.to;if(f._pk===key&&f._path)return f._path;let p=null;
 if(R.mode==='trade'){const rt=S.routes.find(r=>r.id===R.rid);if(rt)p=routePath(rt);}else if(S.systems[R.from]&&S.systems[R.to])p=dijkstra(R.from,R.to,1,0,S.opt.routeHop||0);
 f._pk=key;f._path=p;return p;}
function fleetPos(f){
 if(f.status==='space'&&f.pos)return{x:f.pos[0],y:f.pos[1],h:-Math.PI/2};
 if(f.status==='route'&&f.route){const p=fleetPath(f);if(p&&p.length>1){const pts=p.map(i=>S.systems[i]).filter(Boolean);let L=0;const seg=[];for(let i=0;i<pts.length-1;i++){const d=Math.hypot(pts[i+1].x-pts[i].x,pts[i+1].y-pts[i].y);seg.push(d);L+=d;}
   let t=clamp(f.route.t||0,0,1)*L;for(let i=0;i<seg.length;i++){if(t<=seg[i]||i===seg.length-1){const u=seg[i]?clamp(t/seg[i],0,1):0;return{x:lerp(pts[i].x,pts[i+1].x,u),y:lerp(pts[i].y,pts[i+1].y,u),h:Math.atan2(pts[i+1].y-pts[i].y,pts[i+1].x-pts[i].x),rest:{i,u,pts}};}t-=seg[i];}}}
 const s=S.systems[f.dock&&f.dock.sys]||S.systems[0];return{x:s.x,y:s.y,h:-Math.PI/2,docked:true};}
function drawFleetAreas(c,k){for(const f of S.fleets||[]){if(!f.patrol||f.showArea===false)continue;const fc=factionById(f.faction);if(!fc||fc.visible===false)continue;
 c.beginPath();f.patrol.pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=rgba(fc.color,.09);c.fill();c.setLineDash([7/k,5/k]);c.strokeStyle=rgba(fc.color,.95);c.lineWidth=1.6/k;c.lineJoin='round';c.stroke();c.setLineDash([]);}}
function drawFleets(c,E){FLV=[];const{X,Y,k,ls}=E;const used=new Map();const s0=clamp(4.6+k*1.3,5.5,9.5)*ls;
 for(const f of S.fleets||[]){const fc=factionById(f.faction);if(!fc||fc.visible===false)continue;const P=fleetPos(f);let x=X(P.x),y=Y(P.y);
  if(x<-40||y<-40||x>E.vw+40||y>E.vh+40)continue;
  if(f.status==='route'&&P.rest){const{i,u,pts}=P.rest;c.save();c.setLineDash([5,4]);c.strokeStyle=rgba(fc.color,.9);c.lineWidth=1.8;c.beginPath();c.moveTo(x,y);c.lineTo(X(pts[i+1].x),Y(pts[i+1].y));for(let j=i+1;j<pts.length-1;j++)c.lineTo(X(pts[j+1].x),Y(pts[j+1].y));c.stroke();c.restore();}
  const key=Math.round(x/6)+','+Math.round(y/6),n=used.get(key)||0;used.set(key,n+1);
  if(P.docked){x+=9*ls+n*(s0*1.7);y-=9*ls;}else if(n){x+=n*s0*1.7;}
  c.save();c.translate(x,y);c.rotate(P.h+Math.PI/2);c.beginPath();c.moveTo(0,-s0);c.lineTo(s0*.8,s0*.8);c.lineTo(0,s0*.35);c.lineTo(-s0*.8,s0*.8);c.closePath();c.fillStyle=fc.color;c.strokeStyle='rgba(0,0,0,.8)';c.lineWidth=1.5;c.lineJoin='round';c.fill();c.stroke();c.restore();
  if(P.docked){c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1;c.beginPath();c.arc(x,y,s0+3,0,TAU);c.stroke();}
  if(!E.ex&&FL.edit===f.id){c.strokeStyle='#4cc2ff';c.lineWidth=1.8;c.setLineDash([3,3]);c.beginPath();c.arc(x,y,s0+7,0,TAU);c.stroke();c.setLineDash([]);}
  if(E.HITL)E.HITL.flt.push({id:f.id,x,y,r:s0+5});FLV.push({f,fc,x,y,s0});}}
function drawFleetNames(c,E){const{col,txt,T,fam,ls,k}=E;const fs=clamp(6.4+k*2.2,7,11.5)*ls;c.font=`600 ${fs}px ${fam}`;
 for(const v of FLV){const f=v.f,sel=!E.ex&&FL.edit===f.id;const label=`${f.name} (${fleetShips(f)})`,w=c.measureText(label).width,x0=v.x+v.s0+4,b=[x0|0,(v.y-fs*.55)|0,(x0+w)|0,(v.y+fs*.5)|0];if(!sel&&col.hit(b))continue;col.add(b);txt(label,x0,v.y+fs*.32,mixHex(v.fc.color,'#ffffff',.35),T.outline,2.4);}}
function hitFleet(p){let b=null,bd=1e9;for(const q of (HIT.flt||[])){const d=Math.hypot(q.x-p[0],q.y-p[1]);if(d<q.r+3&&d<bd){bd=d;b=q.id;}}return b;}
function setPatrol(pts){const f=(S.fleets||[]).find(q=>q.id===FL.edit);if(!f)return;f.patrol={pts:pts.map(p=>[+p[0].toFixed(1),+p[1].toFixed(1)])};f.showArea=true;$('#banner').style.display='none';setTool('select');if(window.refreshFleetUI)window.refreshFleetUI();draw();saveSoon();}
function patrolStats(f){if(!f.patrol)return'';const ins=S.systems.filter(s=>pip(f.patrol.pts,s.x,s.y)),own=ins.filter(s=>s._own===f.faction).length;return ins.length?`Covers ${ins.length} systems — ${own} inside own territory, ${ins.length-own} outside.`:'Covers open space (no star systems).';}
function fleetBanner(msg){const b=$('#banner');b.textContent=msg+'  ·  Esc to cancel';b.style.display='block';TL._fpBanner=true;}

/* ---- Fleets tab ---- */
function tabFleets(){const list=h('div'),det=h('div');
 const cur=()=>(S.fleets||[]).find(f=>f.id===FL.edit);
 const refresh=()=>{buildList();buildDet();draw();saveSoon();};window.refreshFleetUI=()=>{buildList();buildDet();};
 const sn=i=>S.systems[i]?S.systems[i].name:'?';
 const buildList=()=>{list.innerHTML='';const fl=S.fleets||[];if(!fl.length)list.append(h('div',{class:'note'},'No fleets yet. Add one for the active faction.'));
  S.factions.forEach(fc=>{if(netLocked()&&fc.id!==netFid())return;const mine=fl.filter(f=>f.faction===fc.id);if(!mine.length)return;list.append(h('div',{class:'mut',style:'margin:8px 0 3px;display:flex;align-items:center;gap:6px'},h('span',{style:`width:10px;height:10px;border-radius:3px;background:${fc.color};display:inline-block`}),fc.name,h('span',{style:'flex:1'}),mine.reduce((a,f)=>a+fleetShips(f),0).toLocaleString()+' ships'));
   mine.forEach(f=>list.append(h('div',{class:'item'+(FL.edit===f.id?' sel':''),onclick:()=>{FL.edit=f.id;select('fleet',f.id);}},h('span',null,({docked:'⚓',space:'✦',route:'➤'})[f.status]||''),h('span',{style:'flex:1;margin-left:6px'},f.name),h('span',{class:'meta'},fleetShips(f).toLocaleString()+' ships'))));});};
 const typeSel=(obj,key)=>h('select',{onchange:e=>{obj[key]=e.target.value;refresh();}},shipTypes().map(([v,t])=>h('option',{value:v,selected:obj[key]===v},t)));
const clsCell=(s,f)=>{const fc=factionById(f.faction),cl=(fc&&fc.classes)||[],own=cl.map(c=>c.name);
  const pick=v=>{s.cls=v;const c=cl.find(x=>x.name===v);if(c){s.type=c.type;refresh();}};
  if(netLocked())return h('select',{title:cl.length?'Ship class':'Add classes in the Keys tab first',onchange:e=>pick(e.target.value)},h('option',{value:''},cl.length?'— class —':'— no classes yet —'),cl.map(c=>h('option',{value:c.name,selected:s.cls===c.name},c.name)));
  const generic=SHIP_CLS.filter(c=>!own.includes(c)),wrap=h('div',{style:'display:flex;gap:4px;flex:1 1 0;min-width:0'});
  const mkSel=()=>{wrap.innerHTML='';wrap.append(h('select',{style:'flex:1;min-width:0',onchange:e=>{if(e.target.value==='__custom'){mkInput(s.cls||'');return;}pick(e.target.value);}},
    h('option',{value:''},'— class —'),own.length?h('optgroup',{label:(fc?fc.name:'Faction')+' classes'},own.map(c=>h('option',{value:c,selected:s.cls===c},c))):null,
    h('optgroup',{label:'Generic'},generic.map(c=>h('option',{value:c,selected:s.cls===c},c))),
    s.cls&&!own.includes(s.cls)&&!generic.includes(s.cls)?h('option',{value:s.cls,selected:true},s.cls):null,h('option',{value:'__custom'},'✎ Custom name…')));};
  const mkInput=v=>{wrap.innerHTML='';const inp=h('input',{type:'text',value:v,placeholder:'Class name',style:'flex:1;min-width:0',oninput:e=>{s.cls=e.target.value;},onkeydown:e=>{if(e.key==='Enter')mkSel();}});wrap.append(inp,btn('✓',mkSel,'sm','Done'));setTimeout(()=>inp.focus(),0);};
  mkSel();return wrap;};
 const buildDet=()=>{det.innerHTML='';const f=cur();if(!f){det.append(h('div',{class:'note'},'Select a fleet (here or on the map) to edit it.'));return;}const fc=factionById(f.faction);
  det.append(h('div',{class:'row'},h('input',{type:'text',value:f.name,oninput:e=>{f.name=e.target.value;buildList();draw();saveSoon();}}),btn('⌖',()=>{const P=fleetPos(f);flyTo(P.x,P.y,2.4);},'sm','Fly to fleet'),btn('✕',()=>{if(netLocked()){if(!confirm('Delete “'+f.name+'” for good? This can’t be undone.'))return;(NET.del=NET.del||new Set()).add(f.id);}S.fleets=S.fleets.filter(q=>q!==f);FL.edit=null;if(SEL&&SEL.type==='fleet')SEL=null;refresh();},'sm dng','Delete fleet')),
   netLocked()?null:h('label',{class:'ctl'},h('span',{class:'lbl'},'Faction'),h('select',{onchange:e=>{f.faction=+e.target.value;refresh();}},S.factions.map(q=>h('option',{value:q.id,selected:q.id===f.faction},q.name)))),
   h('datalist',{id:'shipcls'},[...(((fc&&fc.classes)||[]).map(c=>c.name)),...SHIP_CLS].map(c=>h('option',{value:c}))),
   h('div',{class:'mut',style:'margin:10px 0 4px'},`Ships (${fleetShips(f)} total)`),
   ...f.ships.map((s,i)=>h('div',{class:'shipcard'},
    h('div',{class:'row'},s.named?h('input',{type:'text',value:s.name||'',placeholder:'Ship name',oninput:e=>{s.name=e.target.value;buildList();}}):h('span',{class:'mut'},'Ships in group'),s.named?null:h('input',{type:'number',min:1,value:s.count||1,style:'width:120px;flex:none',oninput:e=>{s.count=Math.max(1,Math.floor(+e.target.value)||1);buildList();draw();}}),s.named?null:h('span',{style:'flex:1'}),btn('✕',()=>{f.ships.splice(i,1);refresh();},'sm dng','Remove')),
    h('div',{class:'row two'},typeSel(s,'type'),clsCell(s,f)))),
   h('div',{class:'btns'},btn('+ Named ship',()=>{f.ships.push({named:true,name:'',type:'cruiser',cls:''});refresh();},'sm'),btn('+ Group of ships',()=>{f.ships.push({named:false,count:4,type:'frigate',cls:''});refresh();},'sm')));
  if(netLocked()){const P=fleetPos(f);det.append(h('div',{class:'mut',style:'margin:12px 0 4px'},'Whereabouts'),h('div',{class:'note'},({docked:'Docked at '+sn(f.dock&&f.dock.sys),space:'Floating in space',route:'Travelling'})[f.status]+'. Fleet moves need the celestials’ approval — send a request from the Keys tab.'));return;}
  // status
  const st=h('select',{onchange:e=>{f.status=e.target.value;if(f.status==='space'&&!f.pos){const P=fleetPos(Object.assign({},f,{status:'docked'}));f.pos=[P.x+20,P.y+20];}if(f.status==='route'&&!f.route){f.route={mode:'trade',rid:S.routes[0]?S.routes[0].id:null,from:f.dock?f.dock.sys:0,to:0,t:0};}refresh();}},[['docked','Docked at a station or planet'],['space','Floating in empty space'],['route','Travelling along a route']].map(([v,t])=>h('option',{value:v,selected:f.status===v},t)));
  det.append(h('div',{class:'mut',style:'margin:12px 0 4px'},'Whereabouts'),st);
  if(f.status==='docked'){const s=S.systems[f.dock.sys];const d=s?getD(s):null;const opts=[['sys','In orbit / system space']];if(d)d.planets.forEach((p,i)=>{opts.push(['p'+i,'Docked at '+planetName(s,p)]);(p.stations||[]).forEach((q,j)=>opts.push([`s${i}.${j}`,'Docked at '+stationName(s,p,q)]));});
   det.append(h('div',{class:'row'},h('span',{class:'mut'},'System'),h('b',null,sn(f.dock.sys)),h('span',{style:'flex:1'}),btn('Pick…',()=>startPick('Click the system the fleet is docked in',i=>{f.dock={sys:i,loc:'sys'};refresh();window.refreshFleetUI&&window.refreshFleetUI();}),'sm')),
    h('label',{class:'ctl'},h('span',{class:'lbl'},'Location'),h('select',{onchange:e=>{f.dock.loc=e.target.value;refresh();}},opts.map(([v,t])=>h('option',{value:v,selected:f.dock.loc===v},t)))));}
  if(f.status==='space'){det.append(h('div',{class:'row'},h('span',{class:'mut'},'Position'),h('b',null,f.pos?`${Math.round(f.pos[0])}, ${Math.round(f.pos[1])}`:'—'),h('span',{style:'flex:1'}),btn('Place on map',()=>{FL.edit=f.id;setTool('fleetpos');fleetBanner('Click where the fleet floats');},'sm')),h('div',{class:'note'},'You can also drag its marker on the map.'));}
  if(f.status==='route'){const R=f.route=f.route||{mode:'trade',rid:null,from:0,to:0,t:0};
   det.append(h('label',{class:'ctl'},h('span',{class:'lbl'},'Travelling'),h('select',{onchange:e=>{R.mode=e.target.value;refresh();}},[['trade','Along a trade route'],['dest','Between two systems (hyperlanes)']].map(([v,t])=>h('option',{value:v,selected:R.mode===v},t)))));
   if(R.mode==='trade')det.append(h('label',{class:'ctl'},h('span',{class:'lbl'},'Route'),h('select',{onchange:e=>{R.rid=+e.target.value;refresh();}},S.routes.length?S.routes.map(r=>h('option',{value:r.id,selected:R.rid===r.id},`${r.num}. ${r.name}`)):[h('option',{value:''},'No trade routes')])));
   else det.append(h('div',{class:'row'},h('span',{class:'mut',style:'width:40px'},'From'),h('b',null,sn(R.from)),h('span',{style:'flex:1'}),btn('Pick…',()=>startPick('Click the departure system',i=>{R.from=i;refresh();window.refreshFleetUI&&window.refreshFleetUI();}),'sm')),
    h('div',{class:'row'},h('span',{class:'mut',style:'width:40px'},'To'),h('b',null,sn(R.to)),h('span',{style:'flex:1'}),btn('Pick…',()=>startPick('Click the destination system',i=>{R.to=i;refresh();window.refreshFleetUI&&window.refreshFleetUI();}),'sm')));
   det.append(fSlider('Progress along the route',R,'t',0,1,.01,()=>draw(),v=>Math.round(v*100)+'%'),h('div',{class:'note'},'The dashed line shows the way ahead to the destination.'));}
  // patrol
  det.append(h('div',{class:'mut',style:'margin:12px 0 4px'},'Patrol area'),
   h('div',{class:'note'},f.patrol?patrolStats(f):'No patrol area. Draw one anywhere — inside or outside the faction’s territory.'),
   h('div',{class:'btns'},toolBtnF('patrol','Draw (lasso)',f),toolBtnF('patrolpoly','Draw (polygon)',f),f.patrol?btn('Clear',()=>{f.patrol=null;refresh();},'sm dng'):null),f.patrol?fCheck('Show area on the map',f,'showArea',draw):null);};
 const toolBtnF=(tool,label,f)=>h('button',{class:'btn sm tbtn '+(TL.tool===tool?'on':''),'data-tool':tool,onclick:()=>{FL.edit=f.id;setTool(tool);fleetBanner('Draw the area '+f.name+' patrols');}},label);
 buildList();buildDet();
 return[sec('Fleets',list,h('div',{class:'btns'},btn('+ New fleet',()=>{const f=newFleet(netLocked()?netFid():S.activeFaction);if(!f)return;FL.edit=f.id;SEL={type:'fleet',id:f.id};refresh();draw();},'pri')),h('div',{class:'note'},'Fleets belong to the active faction (pick it in the Factions tab). Toggle them under Display → Map layers.')),
  sec('Selected fleet',det),
  sec('Display',fCheck('Show fleets',S.show,'fleets',draw),fCheck('Show patrol areas',S.show,'fleetAreas',draw),fCheck('Show fleet names',S.show,'fleetNames',draw))];}

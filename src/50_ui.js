/* ================= DOM HELPERS ================= */
const cvs=$('#map'),ctx=cvs.getContext('2d');
const h=(tag,attrs,...kids)=>{const e=document.createElement(tag);if(attrs)for(const k in attrs){const v=attrs[k];if(k==='class')e.className=v;else if(k==='style')e.style.cssText=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='html')e.innerHTML=v;else if(k==='value')e.value=v;else if(v===true)e.setAttribute(k,'');else if(v!==false&&v!=null)e.setAttribute(k,v);}
 for(const c of kids.flat(3)){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(c));}return e;};
const fSlider=(label,obj,key,min,max,step,on,fmt)=>{const f=fmt||(v=>v);const out=h('span',{class:'val'},f(obj[key]));const inp=h('input',{type:'range',min,max,step,value:obj[key],oninput:()=>{obj[key]=+inp.value;out.textContent=f(obj[key]);on&&on(obj[key]);}});return h('label',{class:'ctl'},h('span',{class:'lbl'},h('span',null,label),out),inp);};
const fCheck=(label,obj,key,on)=>{const inp=h('input',{type:'checkbox',checked:!!obj[key],onchange:()=>{obj[key]=inp.checked;on&&on(inp.checked);}});return h('label',{class:'chk'},inp,h('span',null,label));};
const fSelect=(label,obj,key,opts,on)=>{const sel=h('select',{onchange:()=>{const v=sel.value;obj[key]=typeof obj[key]==='number'?+v:v;on&&on(obj[key]);}},opts.map(([v,t])=>h('option',{value:v,selected:String(v)===String(obj[key])},t)));return h('label',{class:'ctl'},h('span',{class:'lbl'},label),sel);};
const fText=(label,obj,key,on)=>{const inp=h('input',{type:'text',value:obj[key]||'',oninput:()=>{obj[key]=inp.value;on&&on(inp.value);}});return h('label',{class:'ctl'},h('span',{class:'lbl'},label),inp);};
const btn=(label,fn,cls,title)=>h('button',{class:'btn '+(cls||''),onclick:fn,title:title||''},label);
const sec=(title,...kids)=>h('div',{class:'sec'},title?h('h3',null,title):null,kids);
function toast(msg,ms){const t=$('#toast');t.textContent=msg;t.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.display='none',ms||2600);}
function flyTo(x,y,k){V.x=x;V.y=y;if(k)V.k=Math.max(V.k,k);draw();}
function fitView(){const rs=keyReserve(cvs.getContext('2d'),cssW,cssH),m=Math.min(cssW-rs,cssH);V.k=m/(FRAME*1.06);V.y=0;V.x=rs?(cssW/2-(cssW-rs)/2)/V.k:0;draw();}
function resize(){const r=cvs.parentElement.getBoundingClientRect();dpr=Math.min(window.devicePixelRatio||1,2.5);cssW=r.width;cssH=r.height;cvs.width=Math.round(cssW*dpr);cvs.height=Math.round(cssH*dpr);draw();}

/* ================= PANELS ================= */
const TABS=[['gal','🌌','Galaxies'],['galaxy','✦','Galaxy'],['regions','◎','Regions'],['names','Aa','Names'],['sectors','▦','Sectors'],['objects','☄','Objects'],['factions','⚑','Factions'],['fleets','⚔','Fleets'],['net','🔑','Keys'],['routes','⤳','Routes'],['display','◐','Display'],['export','⭳','Export']];
let TAB='galaxy';
const ICO={gal:'<circle cx="12" cy="12" r="2.6"/><ellipse cx="12" cy="12" rx="10" ry="4.4" transform="rotate(-28 12 12)"/>',galaxy:'<path d="M11 3l1.9 5.4L18 10l-5.1 1.6L11 17l-1.9-5.4L4 10l5.1-1.6z"/><path d="M19 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',regions:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="2"/>',names:'<path d="M4 18L9 6l5 12M6 14h6M16 18v-7a2.5 2.5 0 015 0v7M16 15h5"/>',sectors:'<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M3.5 12h17M12 3.5v17"/>',objects:'<circle cx="16" cy="8" r="3.4"/><path d="M13.4 10.6L4 20M11 7.5L3.5 12.5M16.5 13.2L11.5 20.5"/>',factions:'<path d="M5 21V4M5 4.5h12l-2.5 4 2.5 4H5"/>',fleets:'<path d="M12 3l7 17-7-4-7 4z"/>',net:'<circle cx="8" cy="15.5" r="4"/><path d="M11 12.5L20 3.5M16.5 7l3 3M14 9.5l2.5 2.5"/>',routes:'<circle cx="5.5" cy="18" r="2.2"/><circle cx="18.5" cy="6" r="2.2"/><path d="M7.7 18c8.5 0 1.5-12 8.6-12"/>',display:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',export:'<path d="M12 3.5v12M7 10.5l5 5 5-5M4.5 20.5h15"/>',inbox:'<path d="M3 13l2.5-8h13L21 13v6H3z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/>',msys:'<path d="M12 21.5s7-6.2 7-11.5a7 7 0 10-14 0c0 5.3 7 11.5 7 11.5z"/><circle cx="12" cy="10" r="2.6"/>',map:'<path d="M3 6.5l6-2.5 6 2.5 6-2.5v14l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v14M15 6.5v14"/>'};
const icoSvg=(id,fb)=>ICO[id]?`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICO[id]}</svg>`:fb;
function buildRail(){const r=$('#rail');r.innerHTML='';TABS.forEach(([id,ic,lb])=>r.append(h('button',{class:id===TAB?'on':'',onclick:()=>{TAB=id;buildRail();renderPanel();}},h('span',{class:'ic',html:icoSvg(id,ic)}),lb)));}
function renderPanel(){const b=$('#pbody');b.innerHTML='';$('#ptitle').textContent=TABS.find(t=>t[0]===TAB)[2];const fn={msys:tabMSys,gal:tabGal,galaxy:tabGalaxy,regions:tabRegions,names:tabNames,sectors:tabSectors,objects:tabObjects,factions:tabFactions,fleets:tabFleets,net:tabNet,routes:tabRoutes,display:tabDisplay,export:tabExport}[TAB];b.append(...fn());
 if(TAB==='factions'||TAB==='routes'||TAB==='fleets')syncToolbar();}
function afterStructural(){recomputeOwnership();renderInspector();}
function totals(){let np=0,nm=0,pop=0;S.systems.forEach(s=>{np+=s._np||0;nm+=s._nm||0;pop+=s._pop||0;});return{np,nm,pop};}

/* ---- Galaxy tab ---- */
function tabGalaxy(){const P=S.params,live={};let statEl;const updStats=()=>{const t=totals();statEl.innerHTML=`<div><b>${S.systems.length}</b><span>Systems</span></div><div><b>${S.sectors.length}</b><span>Sectors</span></div><div><b>${S.objects.length}</b><span>Objects</span></div><div><b>${t.np.toLocaleString()}</b><span>Planets</span></div><div><b>${t.nm.toLocaleString()}</b><span>Moons</span></div><div><b>${fmtPop(t.pop)}</b><span>Population</span></div>`;};
 statEl=h('div',{class:'stat'});updStats();
 const seedIn=h('input',{type:'text',value:P.seed,oninput:()=>{P.seed=seedIn.value;}});
 const regen=(msg)=>{const rf=document.activeElement;if(rf&&rf.blur)rf.blur();toast(msg||'Generating galaxy…',900);setTimeout(()=>{generateGalaxy();SEL=null;renderInspector();fitView();updStats();if(TAB==='galaxy')renderPanel();saveSoon();},30);};
 const rnd=()=>{const P2=S.params,r=Math.random;P2.seed=randSeed();P2.shape=['spiral','spiral','barred','elliptical','lenticular','ring','irregular'][Math.floor(r()*7)];P2.dir=r()<.5?1:-1;P2.arms=2+Math.floor(r()*5);P2.twist=+(1+r()*3).toFixed(1);P2.bulge=+(.4+r()*.9).toFixed(2);P2.armStr=+(.5+r()*.5).toFixed(2);P2.elong=+(.7+r()*.3).toFixed(2);P2.rot=Math.floor(r()*180);P2.rough=+(.04+r()*.16).toFixed(2);P2.nSystems=800+Math.floor(r()*900);P2.nSectors=16+Math.floor(r()*24);P2.nameStyle=['opera','imperial','alien','fantasy','harsh','terran'][Math.floor(r()*6)];P2.nNebulae=8+Math.floor(r()*18);P2.nHoles=3+Math.floor(r()*8);P2.nClusters=4+Math.floor(r()*10);P2.nWormholes=Math.floor(r()*4);P2.nAnomalies=2+Math.floor(r()*8);
  S.name=genName('opera',mkRng(hashStr(P2.seed))).split(' ')[0]+' '+['Expanse','Galaxy','Spiral','Reach','Deep','Nebula Arm','Dominion'][Math.floor(r()*7)];S.unknown.start=Math.floor(r()*360);S.unknown.span=30+Math.floor(r()*70);regen('Rolling a brand-new galaxy…');};
 return[
 sec(null,h('div',{class:'btns'},btn('✦ Generate galaxy',()=>regen(),'pri'),btn('🎲 Randomize everything',rnd)),h('div',{class:'note'},'Generate rebuilds systems, sectors, objects and routes (and clears factions). Naming, display and region settings are kept.')),
 sec('Identity',fText('Galaxy name',S,'name',draw),fText('Subtitle',S,'subtitle',draw),fText('Tagline / quote',S,'tagline',draw),fText('Legend title',S,'legendTitle',draw),fText('Credit line',S,'credit',draw)),
 sec('Seed',h('div',{class:'row'},seedIn,btn('🎲',()=>{P.seed=randSeed();seedIn.value=P.seed;},'sm','New random seed'))),
 sec('Shape',fSelect('Galaxy type',P,'shape',[['spiral','Spiral'],['barred','Barred spiral'],['elliptical','Elliptical'],['lenticular','Lenticular'],['ring','Ring galaxy'],['irregular','Irregular']]),
  fSelect('Spin direction',P,'dir',[[1,'Counter-clockwise'],[-1,'Clockwise']]),
  fSlider('Spiral arms',P,'arms',1,8,1),fSlider('Arm twist',P,'twist',.5,5,.1),fSlider('Arm strength',P,'armStr',.1,1,.05),fSlider('Core bulge',P,'bulge',0,1.5,.05),
  fSlider('Flattening (1 = round)',P,'elong',.4,1,.01),fSlider('Rotation °',P,'rot',0,180,1),fSlider('Edge roughness',P,'rough',0,.3,.01)),
 sec('Scale',fSlider('Star systems',P,'nSystems',150,2600,10),fSlider('Sectors',P,'nSectors',4,80,1),fSlider('System spacing',P,'spacing',.25,.9,.01),fSlider('Settlement level',P,'settle',.2,1.6,.05),
  fSelect('Naming style',P,'nameStyle',Object.entries(NS).map(([k,v])=>[k,v.label]))),
 sec('Celestial objects',fSlider('Nebulae',P,'nNebulae',0,50,1),fSlider('Black holes',P,'nHoles',0,30,1),fSlider('Clusters & pulsars',P,'nClusters',0,40,1),fSlider('Wormhole pairs',P,'nWormholes',0,10,1),fSlider('Anomalies & megastructures',P,'nAnomalies',0,30,1),fCheck('Supermassive black hole at the core',P,'centerBH')),
 sec('Quick actions',h('div',{class:'btns'},
  btn('Re-roll system names',()=>{rerollNames('systems');draw();toast('System names re-rolled');}),btn('Re-roll sector names',()=>{rerollNames('sectors');draw();}),btn('Re-roll ALL names',()=>{rerollNames('all');draw();if(TAB!=='galaxy')renderPanel();toast('Every name re-rolled');}),
  btn('Regenerate objects',()=>{genObjects(mkRng(Math.floor(Math.random()*4e9)));D.sprites=new Map();draw();toast('Objects regenerated');}))),
 sec('Statistics',statEl),
 sec('Project',h('div',{class:'btns'},btn('Save project (.json)',saveProjectFile),btn('Load project…',()=>$('#loadFile').click()),btn('Copy project JSON',copyProject)),h('div',{class:'note'},'Your work auto-saves in this browser. Use Save to keep a file you can reopen anywhere.'))];}

/* ---- Regions tab ---- */
function tabRegions(){const U=S.unknown;const apply=()=>{onRegionsChanged();D.cellReg=null;draw();};const list=h('div');
 const build=()=>{list.innerHTML='';S.regions.forEach((rg,i)=>{const last=i===S.regions.length-1;
  list.append(h('div',{class:'item'},h('input',{type:'color',value:rg.color,oninput:e=>{rg.color=e.target.value;draw();}}),h('input',{type:'text',value:rg.name,oninput:e=>{rg.name=e.target.value;draw();}}),
   btn('✕',()=>{if(S.regions.length<=2)return toast('Keep at least two regions');S.regions.splice(i,1);S.regions[S.regions.length-1].outer=1;apply();build();},'sm dng','Remove region')),
   last?h('div',{class:'note',style:'margin:-2px 0 6px 6px'},'Outermost region (reaches the galaxy edge)'):fSlider('Outer boundary',rg,'outer',.04,.98,.01,()=>{apply();},v=>Math.round(v*100)+'% of radius'));});};
 build();
 return[sec('Radial regions',h('div',{class:'note'},'Regions are concentric bands from the core outward. Systems and sectors take the region they sit in. Drag the name tags on the map to place them.'),list,
  h('div',{class:'btns'},btn('+ Add region',()=>{const n=S.regions.length;const o=S.regions[n-2]?(S.regions[n-2].outer+1)/2:.5;S.regions.splice(n-1,0,{id:'r'+Date.now()%1e6,name:'New Region',color:hslHex(Math.random()*360,55,55),outer:+o.toFixed(2)});apply();build();}),
   btn('Reset to defaults',()=>{S.regions=DEFREG();apply();renderPanel();}),btn('Reset tag positions',()=>{S.regions.forEach(r=>delete r.labelPos);delete U.labelPos;draw();}))),
  sec('Shading',h('div',{class:'note'},'Shaded mode darkens each band a little more the further it is from the core, so the map underneath stays readable.'),fSelect('Region style',S.opt,'regionStyle',[['shade','Shading — darker toward the rim'],['color','Colour bands']],draw),fSlider('Rim darkness',S.opt,'shadeMax',.05,.75,.01,draw,v=>Math.round(v*100)+'%'),fSlider('Colour band opacity (colour style)',S.opt,'regionOpacity',0,1,.01,draw),fSlider('Boundary waviness',S.opt,'roughReg',0,.25,.01,apply)),
  sec('Unknown regions',fCheck('Enable unknown regions',U,'enabled',apply),fText('Name',U,'name',draw),h('div',{class:'row'},h('span',{class:'mut'},'Colour'),h('input',{type:'color',value:U.color,oninput:e=>{U.color=e.target.value;draw();}})),
   fSlider('Start angle °',U,'start',0,359,1,apply),fSlider('Width °',U,'span',5,180,1,apply),fSlider('Begins at',U,'inner',.2,.95,.01,apply,v=>Math.round(v*100)+'% of radius'))];}

/* ---- Names tab ---- */
function tabNames(){const q=h('input',{type:'text',placeholder:'Search systems…'});const lst=h('div'),sl=h('div');
 const buildSys=()=>{lst.innerHTML='';const t=q.value.trim().toLowerCase();let arr=S.systems.map((s,i)=>i);if(t)arr=arr.filter(i=>S.systems[i].name.toLowerCase().includes(t));else arr.sort((a,b)=>S.systems[b]._imp-S.systems[a]._imp);
  arr.slice(0,120).forEach(i=>{const s=S.systems[i];lst.append(h('div',{class:'item'+(SEL&&SEL.type==='system'&&SEL.id===i?' sel':'')},h('span',{class:'sw',style:`background:${STAR[getD(s).stars[0].t].c}`}),
   h('input',{type:'text',value:s.name,oninput:e=>{s.name=e.target.value;draw();saveSoon();},onfocus:()=>{select('system',i,false);}}),h('span',{class:'meta'},s._cap?'★ ':'',fmtPop(s._pop)),btn('⌖',()=>{select('system',i);flyTo(s.x,s.y,3);},'sm','Locate')));});
  if(arr.length>120)lst.append(h('div',{class:'note'},`Showing 120 of ${arr.length} — search to narrow.`));};
 q.addEventListener('input',buildSys);buildSys();
 return[sec(null,h('div',{class:'note'},'Rename anything: type in a field below, double-click a system on the map to open its star system, or select an item and use the inspector. Planets, moons, stars and belts are renamed inside the system view.')),
  sec('Systems',h('div',{class:'row'},q),h('div',{class:'btns'},btn('Re-roll all system names',()=>{rerollNames('systems');buildSys();draw();})),lst)];}

/* ---- Objects tab ---- */
function tabObjects(){const lst=h('div');let filter='all';
 const build=()=>{lst.innerHTML='';S.objects.filter(o=>filter==='all'||o.kind===filter).forEach(o=>{lst.append(h('div',{class:'item f'+(SEL&&SEL.type==='object'&&SEL.id===o.id?' sel':'')},h('span',{class:'sw',style:`background:${o.color}`}),
   h('input',{type:'text',value:o.name,oninput:e=>{o.name=e.target.value;draw();saveSoon();},onfocus:()=>select('object',o.id,false)}),btn('⌖',()=>{select('object',o.id);flyTo(o.x,o.y,1.6);},'sm'),btn('✕',()=>{delObject(o.id);build();},'sm dng'),h('span',{class:'meta'},OBJK[o.kind].label)));});};
 const kindSel=h('select',{onchange:()=>{TL.place=kindSel.value;}},Object.entries(OBJK).map(([k,v])=>h('option',{value:k,selected:k===TL.place},v.label)));
 const fil=h('select',{onchange:()=>{filter=fil.value;build();}},h('option',{value:'all'},'All kinds'),Object.entries(OBJK).map(([k,v])=>h('option',{value:k},v.label)));
 build();
 return[sec('Add an object',h('div',{class:'row'},kindSel),h('div',{class:'btns'},btn('Place on map…',()=>{TL.place=kindSel.value;setTool('place');toast('Click the map to place it · Esc to stop');}),btn('Add at random spot',()=>{addObject(kindSel.value);build();}))),
  sec('All objects',h('div',{class:'row'},fil),lst),h('div',{class:'note'},'Select an object on the map to move it (drag), recolour it, resize it or rename it from the inspector.')];}
function addObject(kind,pos){const K=OBJK[kind],r=mkRng(Math.floor(Math.random()*4e9)),st=S.params.nameStyle==='code'?'opera':S.params.nameStyle;let p=pos;if(!p){for(let t=0;t<200;t++){const x=(r()*2-1)*D.maxR,y=(r()*2-1)*D.maxR;if(r()<densityAt(x,y)){p=[x,y];break;}}p=p||[0,0];}
 const used=new Set(S.objects.map(o=>o.name));const o={id:S.nextId++,kind,name:uniqName(()=>genName(st,r).split(' ')[0]+' '+r.pick(K.suf),used),x:p[0],y:p[1],r:+r.range(K.r[0],K.r[1]).toFixed(1),color:r.pick(K.cols),seed:Math.floor(r()*1e9)};S.objects.push(o);select('object',o.id);draw();saveSoon();return o;}
function delObject(id){const o=S.objects.find(q=>q.id===id);S.objects=S.objects.filter(q=>q.id!==id&&q.link!==id);if(o&&o.link){S.objects.forEach(q=>{if(q.link===id)delete q.link;});}if(SEL&&SEL.type==='object'&&SEL.id===id)select(null);draw();saveSoon();}

/* ---- Factions tab ---- */
function tabFactions(){const lst=h('div');const sub={},capBox={};
 const capRow=f=>{const s=f.cap!=null?S.systems[f.cap]:null,d=s?getD(s):null;
  const psel=d&&d.planets.length?h('select',{style:'flex:1;min-width:0',onchange:e=>{f.capP=+e.target.value;f.capManual=true;draw();saveSoon();}},d.planets.map((p,i)=>h('option',{value:i,selected:i===f.capP},planetName(s,p)))):h('span',{class:'mut'},s?'(no planets)':'');
  return h('div',{class:'cap',style:'padding:2px 0 10px 12px'},h('div',{style:'margin-bottom:5px'},h('span',{class:'mut'},'★ Capital  '),h('b',{style:'cursor:pointer;color:#e8f0ff',onclick:()=>{if(s)flyTo(s.x,s.y,3);}},s?s.name:'none yet')),h('div',{class:'row',style:'gap:5px;flex-wrap:nowrap;margin:0'},psel,
   btn('Pick…',()=>startPick('Click the system that holds '+f.name+'’s capital',i=>{f.cap=i;f.capP=pickCapPlanet(S.systems[i]);f.capManual=true;recomputeOwnership();refreshCaps();draw();saveSoon();}),'sm','Choose the capital system on the map'),
   btn('Auto',()=>{f.capManual=false;f.cap=null;recomputeOwnership();refreshCaps();draw();saveSoon();},'sm','Pick the most important system the faction owns')));};
 const refreshCaps=()=>{S.factions.forEach(f=>{const b=capBox[f.id];if(b){b.innerHTML='';b.append(capRow(f));}});};
 const build=()=>{lst.innerHTML='';S.factions.forEach(f=>{const st=h('span',{class:'meta'});sub[f.id]=st;const upd=()=>{st.firstChild.textContent=`${f._sys||0} sys · ${f._sec||0} sec · ${f._obj||0} obj · claim `;};st.append(document.createTextNode(''),h('input',{type:'number',min:1,max:3000,value:f.target||30,title:'Number of systems this faction claims with the Smart claim tool',style:'width:62px;padding:2px 5px',oninput:e=>{f.target=Math.max(1,+e.target.value||1);},onclick:e=>e.stopPropagation()}),' systems');upd();st._u=upd;
  const cb=h('div');capBox[f.id]=cb;cb.append(capRow(f));
  lst.append(h('div',{class:'item f'+(S.activeFaction===f.id?' sel':'')},h('input',{type:'radio',name:'af',checked:S.activeFaction===f.id,onchange:()=>{S.activeFaction=f.id;build();}}),h('input',{type:'color',value:f.color,oninput:e=>{f.color=e.target.value;draw();}}),
   h('input',{type:'text',value:f.name,oninput:e=>{f.name=e.target.value;draw();}}),
   btn(f.visible?'👁':'⊘',e=>{f.visible=!f.visible;e.target.textContent=f.visible?'👁':'⊘';draw();},'sm','Show / hide territory'),
   btn('✕',()=>{removeFaction(f.id);build();draw();},'sm dng','Delete faction'),st),cb);});
  if(!S.factions.length)lst.append(h('div',{class:'note'},'No factions yet. Add one, then paint its dominion on the map — or generate a few at random.'));};
 window.onTerritoryChanged=()=>{S.factions.forEach(f=>{if(sub[f.id]&&sub[f.id]._u)sub[f.id]._u();});refreshCaps();};
 build();
 const gen={k:5,cov:.62,org:.6};
 return[
  sec('Factions',lst,h('div',{class:'btns'},btn('+ Add faction',()=>{if(!addFaction())return toast('Faction limit reached');build();setTool('brush');}),btn('Clear all territory',()=>{clearTerritories();draw();build();}),btn('↶ Undo',()=>{undoT();build();},'sm'),btn('↷ Redo',()=>{redoT();build();},'sm'))),
  sec('Draw dominions',h('div',{class:'note'},'Pick the active faction (radio button), choose a tool, then draw on the map. Systems and sectors inside a territory fall under that faction automatically.'),
   h('div',{class:'note'},h('b',null,'Smart claim: '),'set a faction’s “claim N systems” number in its row, pick the 🎯 tool, then draw an area. The faction takes N connected systems starting from the area (growing outward along hyperlanes if the area holds fewer, or keeping the ones nearest its centre if it holds more), and its border is drawn tightly around exactly those systems.'),h('div',{class:'btns'},toolBtn('claim','🎯 Smart claim (lasso)'),toolBtn('claimpoly','🎯 Smart claim (polygon)')),fCheck('Smart claim replaces the faction’s existing territory',S.opt,'claimReplace'),fCheck('Smart claim may take systems from other factions',S.opt,'claimSteal'),h('div',{class:'btns'},toolBtn('brush','🖌 Brush'),toolBtn('lasso','➰ Lasso'),toolBtn('polygon','⬠ Polygon'),toolBtn('sector','▦ Whole sector'),toolBtn('region','◎ Whole region'),toolBtn('select','✋ Pan / select')),
   h('div',{class:'btns'},btn('Mode: '+(TL.mode==='paint'?'Paint':'Erase'),e=>{TL.mode=TL.mode==='paint'?'erase':'paint';e.target.textContent='Mode: '+(TL.mode==='paint'?'Paint':'Erase');syncToolbar();},'sm'),h('span',{class:'mut'},'(E toggles)')),
   fSlider('Brush size',TL,'brush',8,160,1,draw,v=>v+' u'),fCheck('Keep territory inside the galaxy',S.opt,'clipGalaxy')),
  sec('Appearance',fSlider('Territory fill',S.opt,'terrOpacity',0,.8,.01,draw),fSlider('Border width',S.opt,'terrBorder',0,6,.1,draw),fCheck('Faction names on map',S.show,'factionNames',draw),fCheck('Tint controlled sectors',S.show,'sectorTint',draw),fSlider('Sector control needs',S.opt,'controlShare',.3,.95,.05,()=>{recomputeOwnership();window.onTerritoryChanged();draw();},v=>Math.round(v*100)+'% of its systems'),
   fSelect('Colour system dots by',S.opt,'dotMode',[['star','Star type'],['faction','Controlling faction'],['region','Region'],['pop','Inhabited']],draw)),
  sec('Generate random dominions',fSlider('Number of factions',gen,'k',2,12,1),fSlider('Galaxy coverage',gen,'cov',.15,1,.01,null,v=>Math.round(v*100)+'%'),fSlider('Organic borders',gen,'org',0,1,.05),
   h('div',{class:'btns'},btn('⚑ Generate dominions',()=>{genDominions(gen.k,gen.cov,gen.org);build();draw();toast('Dominions drawn — tweak them with the brush');},'pri')))];}
function toolBtn(id,label){return h('button',{class:'btn sm tbtn '+(TL.tool===id?'on':''),'data-tool':id,onclick:()=>setTool(id)},label);}
function setTool(t){TL.tool=t;TL.poly=[];TL.lasso=[];if(t!=='select')TL.pick=null;cvs.className=(t==='select'||t==='place')?(TL.pick?'pick':''):'paint';
 if(t==='place')cvs.className='paint';if(['sector','dsector','dsectorpoly'].includes(t)&&!S.show.sectorView){S.show.sectorView=true;}if(!['fleetpos','patrol','patrolpoly'].includes(t)&&TL._fpBanner){$('#banner').style.display='none';TL._fpBanner=false;}syncToolbar();document.querySelectorAll('.tbtn').forEach(b=>b.classList.toggle('on',b.dataset.tool===t));draw();}
function syncToolbar(){const tb=$('#toolbar');tb.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===TL.tool));const m=tb.querySelector('[data-mode]');if(m){m.textContent=TL.mode==='paint'?'Paint':'Erase';m.classList.toggle('on',TL.mode==='erase');}}

/* ---- Routes tab ---- */
function tabRoutes(){const lst=h('div'),det=h('div');
 const rebuild=()=>{S.routes.forEach(r=>delete r._path);draw();};
 const build=()=>{lst.innerHTML='';S.routes.forEach(rt=>{lst.append(h('div',{class:'item'+(SEL&&SEL.type==='route'&&SEL.id===rt.id?' sel':''),onclick:()=>{select('route',rt.id);}},h('span',{class:'badge'},rt.num),h('input',{type:'color',value:rt.color,oninput:e=>{rt.color=e.target.value;draw();}}),
   h('input',{type:'text',value:rt.name,oninput:e=>{rt.name=e.target.value;draw();},onclick:e=>e.stopPropagation()}),btn('✕',e=>{e.stopPropagation();S.routes=S.routes.filter(r=>r!==rt);if(SEL&&SEL.id===rt.id)SEL=null;build();buildDet();draw();},'sm dng')));});
  if(!S.routes.length)lst.append(h('div',{class:'note'},'No routes yet.'));};
 const sn=i=>S.systems[i]?S.systems[i].name:'?';
 const buildDet=()=>{det.innerHTML='';const rt=SEL&&SEL.type==='route'?S.routes.find(r=>r.id===SEL.id):null;if(!rt){det.append(h('div',{class:'note'},'Select a route to edit its endpoints, waypoints and style.'));return;}
  const pick=(msg,cb)=>startPick(msg,i=>{cb(i);rt._path=null;buildDet();draw();});
  det.append(h('div',{class:'row'},h('span',{class:'mut',style:'width:46px'},'From'),h('b',null,sn(rt.from)),h('span',{style:'flex:1'}),btn('Pick',()=>pick('Click the new START system',i=>{rt.from=i;}),'sm')),
   h('div',{class:'row'},h('span',{class:'mut',style:'width:46px'},'To'),h('b',null,sn(rt.to)),h('span',{style:'flex:1'}),btn('Pick',()=>pick('Click the new END system',i=>{rt.to=i;}),'sm')),
   h('div',{class:'mut',style:'margin-top:6px'},'Waypoints (route passes through)'),
   rt.via.map((v,j)=>h('div',{class:'item'},h('span',null,`${j+1}. ${sn(v)}`),h('span',{style:'flex:1'}),btn('⌖',()=>flyTo(S.systems[v].x,S.systems[v].y,2),'sm'),btn('✕',()=>{rt.via.splice(j,1);rt._path=null;buildDet();draw();},'sm dng'))),
   h('div',{class:'btns'},btn('+ Extend from end (click stops)',()=>startBuild(rt),'sm'),btn('+ Add waypoint',()=>pick('Click a system to route through',i=>{rt.via.push(i);}),'sm'),btn('Reverse',()=>{[rt.from,rt.to]=[rt.to,rt.from];rt.via.reverse();rt._path=null;buildDet();draw();},'sm'),btn('Re-roll path',()=>{rt.seed=Math.floor(Math.random()*1e9);rt._path=null;draw();},'sm'),btn('Clear waypoints',()=>{rt.via=[];rt._path=null;buildDet();draw();},'sm')),
   fSlider('Winding',rt,'winding',0,1.5,.05,()=>{rt._path=null;draw();}),fSlider('Line width',rt,'width',.6,7,.1,draw),fSelect('Line style',rt,'style',[['glow','Glowing'],['solid','Solid'],['dashed','Dashed']],draw),fCheck('Show number marker',rt,'showNum',draw),
   h('div',{class:'note'},`Path crosses ${routePath(rt).length} systems.`));};
 build();buildDet();window.refreshRouteUI=()=>{build();buildDet();};
 return[sec('Generate',fSlider('Number of routes',S.opt,'routeCount',0,14,1),fSlider('Default winding',S.opt,'routeWind',0,1.5,.05),fSlider('Hop penalty (fewer, longer jumps)',S.opt,'routeHop',0,40,1),
   h('div',{class:'btns'},btn('⤳ Randomize routes',()=>{S.opt.routeHop=+S.opt.routeHop;genRoutes(S.opt.routeCount,mkRng(Math.floor(Math.random()*4e9)));SEL=null;build();buildDet();draw();},'pri'),btn('+ Add route',()=>{const r=mkRng(Math.floor(Math.random()*4e9)),n=S.systems.length;let a=Math.floor(r()*n),b=Math.floor(r()*n);let best=-1;for(let t=0;t<40;t++){const j=Math.floor(r()*n);const d=Math.hypot(S.systems[a].x-S.systems[j].x,S.systems[a].y-S.systems[j].y);if(d>best){best=d;b=j;}}const rt=newRoute(a,b,r);select('route',rt.id);build();buildDet();draw();}),
    btn('🛣 Build route stop by stop',()=>startBuild(),'pri'),btn('+ Route by picking',()=>{startPick('Click the START system',a=>startPick('Click the END system',b=>{const rt=newRoute(a,b,mkRng(Math.floor(Math.random()*4e9)));select('route',rt.id);renderPanel();draw();}));}))),
  sec('Routes',lst),sec('Selected route',det),
  sec('Network display',fCheck('Show routes',S.show,'routes',draw),fCheck('Show route legend',S.show,'legend',draw),fCheck('Show route names on map',S.show,'routeNames',draw),fCheck('Show minor hyperlanes',S.show,'lanes',draw),fSlider('Hyperlane density',S.opt,'laneLevel',0,3,1,draw,v=>['none','minimal','normal','dense'][v]))];}

/* ---- Display tab ---- */
function tabDisplay(){const t=(label,key)=>fCheck(label,S.show,key,draw);
 const loadFont=()=>{document.fonts.load(`700 20px "${S.opt.font}"`).then(draw);draw();};
 return[sec('Look',fSelect('Theme',S.opt,'theme',Object.entries(THEMES).map(([k,v])=>[k,v.nm]),draw),fSelect('Map font',S.opt,'font',FONTS.map(f=>[f,f]),loadFont),fSlider('Label size',S.opt,'labelScale',.6,2.2,.05,draw),fSlider('System dot size',S.opt,'dotScale',.5,2.5,.05,draw),
   fSelect('Dot colour',S.opt,'dotMode',[['star','Star type'],['faction','Controlling faction'],['region','Region'],['pop','Inhabited']],draw)),
  sec('Names & titles',t('Galaxy title','title'),t('Tagline / quote','tagline'),t('Route legend','legend'),t('Scale bar','scale'),t('Credit line','credit'),t('Region name tags','regionLabels'),t('Sector names','sectorLabels'),t('System names','systemNames'),
   fSelect('System names shown',S.opt,'sysLabels',[['auto','All that fit'],['inhabited','Inhabited only'],['major','Capitals & major only'],['none','None']],draw),fSlider('Hide minor systems below importance',S.opt,'sysLabelMin',0,4,.1,draw),
   t('Faction names','factionNames'),t('Object names (nebulae, singularities…)','objectNames'),t('Route names','routeNames')),
  sec('Map layers',t('Background stars','stars'),t('Star-density glow','glow'),fSlider('Glow strength',S.opt,'glow',0,1,.05,draw),fSlider('Glow size',S.opt,'glowSize',.5,2.5,.05,()=>{D.glow=null;draw();}),t('Swirling dust','dust'),t('Galaxy body','body'),t('Region shading / bands','regionFill'),fSelect('Region style',S.opt,'regionStyle',[['shade','Shading'],['color','Colour bands']],draw),fSlider('Rim darkness',S.opt,'shadeMax',.05,.75,.01,draw,v=>Math.round(v*100)+'%'),t('Region borders','regionBorders'),t('Unknown regions','unknown'),t('Sector view (borders, names, colours)','sectorView'),t('Colour-coded sector fill','sectorFill'),fSlider('Sector fill strength',S.opt,'sectorFill',0,.5,.01,draw),t('Sector borders','sectorBorders'),t('Structure markers (stations, Dyson)','structures'),fSlider('Sector border strength',S.opt,'sectorOpacity',0,2.5,.1,draw),
   t('Hyperlanes','lanes'),t('Trade routes','routes'),t('Systems','systems'),t('Sector capitals (rings)','capitals'),t('Faction capital markers (★)','factionCaps'),t('Fleets','fleets'),t('Patrol areas','fleetAreas'),t('Fleet names','fleetNames'),t('Map key (right-hand list)','mapKey'),t('Nebulae & special objects','objects'),t('Wormhole links','wormholeLinks'),t('Faction territories','factions'),t('Tint controlled sectors','sectorTint')),
  sec('Grid',t('Grid lines','grid'),t('Grid coordinates','gridLabels'),fSlider('Grid squares',S.opt,'gridCells',8,40,1,()=>{S.systems.forEach(()=>{});draw();renderInspector();}),h('label',{class:'ctl'},h('span',{class:'lbl'},'Light-years per square'),h('input',{type:'number',value:S.opt.lyPerSquare,min:1,oninput:e=>{S.opt.lyPerSquare=+e.target.value||1;draw();}})))];}

/* ---- Export tab ---- */
const EXP={scope:'full',size:4096,aspect:'1:1',detail:1300,fmt:'png',transparent:false,set:{full:true,political:false,regions:false,routes:false,terr:false,systems:false,objects:false}};
const PRESETS={
 full:{label:'Full map (uses the component list above)',file:'map'},
 political:{label:'Political map (territories & sectors, no background)',file:'political',cfg:{show:{stars:false,dust:false,objects:false,lanes:false,routes:false,legend:false,regionFill:false,regionBorders:false,regionLabels:false,sectorTint:true,factions:true,factionNames:true,systemNames:false,grid:false,gridLabels:false,body:true,wormholeLinks:false},opt:{dotMode:'faction'}}},
 regions:{label:'Region map (bands & tags)',file:'regions',cfg:{show:{stars:false,dust:false,objects:false,lanes:false,routes:false,legend:false,factions:false,sectorTint:false,systemNames:false,sectorLabels:false,systems:false,grid:false,gridLabels:false,wormholeLinks:false},opt:{regionOpacity:.85}}},
 routes:{label:'Trade-route map (lanes, routes, systems)',file:'routes',cfg:{show:{regionFill:false,regionBorders:false,regionLabels:false,factions:false,sectorTint:false,objects:false,sectorLabels:false,unknown:false,routeNames:true}}},
 terr:{label:'Faction territories only (transparent)',file:'territories',cfg:{show:{stars:false,dust:false,body:false,glow:false,mapKey:false,fleets:false,fleetAreas:false,grid:false,gridLabels:false,regionFill:false,regionBorders:false,regionLabels:false,unknown:false,sectorBorders:false,sectorLabels:false,objects:false,lanes:false,routes:false,systems:false,legend:false,title:false,tagline:false,scale:false,credit:false,factions:true,factionNames:true},transparent:true}},
 systems:{label:'Systems & labels only (transparent)',file:'systems',cfg:{show:{stars:false,dust:false,body:false,glow:false,mapKey:false,fleets:false,fleetAreas:false,grid:false,gridLabels:false,regionFill:false,regionBorders:false,regionLabels:false,unknown:false,sectorBorders:false,objects:false,lanes:false,routes:false,factions:false,legend:false,title:false,tagline:false,scale:false,credit:false},transparent:true}},
 objects:{label:'Nebulae & special objects only (transparent)',file:'objects',cfg:{show:{stars:false,dust:false,body:false,glow:false,mapKey:false,fleets:false,fleetAreas:false,grid:false,gridLabels:false,regionFill:false,regionBorders:false,regionLabels:false,unknown:false,sectorBorders:false,sectorLabels:false,lanes:false,routes:false,systems:false,factions:false,legend:false,title:false,tagline:false,scale:false,credit:false},transparent:true}}};
const COMPONENTS=[['Background',[['stars','Background stars'],['dust','Swirling dust'],['body','Galaxy body & halo'],['glow','Star-density glow']]],
 ['Grid',[['grid','Grid lines'],['gridLabels','Grid letters & numbers']]],
 ['Regions',[['regionFill','Region colours / shading'],['regionBorders','Region borders'],['regionLabels','Region tags'],['unknown','Unknown regions cut-out']]],
 ['Sectors',[['sectorView','Sector view (master switch)'],['sectorFill','Sector colour fill'],['sectorBorders','Sector borders'],['sectorLabels','Sector names'],['sectorTint','Sector tint by faction']]],
 ['Map content',[['objects','Nebulae & special objects'],['objectNames','Object names'],['wormholeLinks','Wormhole links'],['lanes','Minor hyperlanes'],['routes','Trade routes'],['routeNames','Route names on map'],['systems','Star systems'],['systemNames','System names'],['capitals','Sector capital rings'],['factionCaps','Faction capital stars'],['structures','Station / Dyson markers']]],
 ['Politics',[['factions','Faction territories'],['factionNames','Faction names']]],
 ['Military',[['fleets','Fleets (markers)'],['fleetAreas','Patrol areas'],['fleetNames','Fleet names']]],
 ['Text & frame',[['title','Title & subtitle'],['tagline','Tagline'],['legend','Route legend'],['mapKey','Map key (right-hand list)'],['scale','Scale key'],['credit','Credit line']]]];
function tabExport(){const prev=h('div',{id:'expPrev'});if(!EXP.comp)EXP.comp=Object.assign({},S.show);const status=h('div',{class:'note',id:'expStatus'});
 const sizes=[1024,2048,3072,4096,6144,8192].map(v=>[v,v+' px wide'+(v>=8192?' (heavy)':'')]);
 return[sec('Image',fSelect('Area',EXP,'scope',[['full','Whole galaxy (fitted)'],['view','Current view on screen']]),fSelect('Width',EXP,'size',sizes),fSelect('Aspect (whole galaxy)',EXP,'aspect',[['1:1','Square 1:1'],['4:3','Landscape 4:3'],['3:2','Landscape 3:2'],['16:9','Widescreen 16:9'],['3:4','Portrait 3:4'],['9:16','Tall 9:16']]),
   fSelect('Label detail',EXP,'detail',[[900,'Compact — few labels'],[1300,'Standard'],[2000,'Detailed — many labels'],[3000,'Maximum — every name that fits']]),fSelect('Format',EXP,'fmt',[['png','PNG'],['jpeg','JPEG'],['webp','WebP']]),fCheck('Transparent background (PNG / WebP)',EXP,'transparent'),
   h('div',{class:'note'},'Titles, legend, grid and every layer toggle follow your Display settings, so what you see is what you export.')),
  sec('Whole-map components',h('div',{class:'note'},'Tick what appears on the “Full map” image. It starts as your current map view; every box is independent of the on-screen display.'),
   h('div',{class:'btns'},btn('Match current view',()=>{EXP.comp=Object.assign({},S.show);renderPanel();},'sm'),btn('All on',()=>{COMPONENTS.forEach(g=>g[1].forEach(([k])=>EXP.comp[k]=true));renderPanel();},'sm'),btn('All off',()=>{COMPONENTS.forEach(g=>g[1].forEach(([k])=>EXP.comp[k]=false));renderPanel();},'sm')),
   ...COMPONENTS.flatMap(([g,items])=>[h('div',{class:'mut',style:'margin:8px 0 2px;font-size:11px;letter-spacing:.08em;text-transform:uppercase'},g),...items.map(([k,l])=>fCheck(l,EXP.comp,k))])),
  sec('Export set',...Object.entries(PRESETS).map(([k,p])=>fCheck(p.label,EXP.set,k)),
   h('div',{class:'btns'},btn('⭳ Export selected images',exportSelected,'pri'),btn('Export current view (quick, uses components above)',()=>{const o=Object.assign({},EXP);exportOne(PRESETS.full,{scope:'view',size:o.size});},'sm')),status,prev),
  sec('System sheet',h('div',{class:'note'},'Open any system (double-click it on the map) and use “Save system image” to export its orbital diagram.'))];}

/* ---- Sectors tab ---- */
function tabSectors(){const lst=h('div'),np={n:S.sectors.length};
 const build=()=>{lst.innerHTML='';S.sectors.forEach((s,i)=>lst.append(h('div',{class:'item'+(SEL&&SEL.type==='sector'&&SEL.id===i?' sel':'')},
  h('input',{type:'color',value:s.color||'#888888',oninput:e=>{s.color=e.target.value;draw();}}),h('input',{type:'text',value:s.name,oninput:e=>{s.name=e.target.value;draw();saveSoon();},onfocus:()=>select('sector',i,false)}),
  h('span',{class:'meta'},s._n+' sys'),btn('⌖',()=>{select('sector',i);flyTo(s._cx,s._cy,1.2);},'sm','Locate'),btn('✕',()=>deleteSector(i),'sm dng','Delete sector (its area joins the nearest sectors)'))));};
 build();
 return[sec('How many sectors',h('div',{class:'note'},`The galaxy currently has ${S.sectors.length} sectors.`),fSlider('Number of sectors',np,'n',2,80,1),
   h('div',{class:'btns'},btn('Re-divide galaxy into this many sectors',()=>{redivideSectors(np.n);toast(`Galaxy divided into ${S.sectors.length} sectors`);},'pri'),btn('Re-roll sector names',()=>{rerollNames('sectors');renderPanel();draw();})),
   h('div',{class:'note'},'Re-dividing replaces the current sector layout (undo with Ctrl+Z).')),
  sec('Draw a sector',h('div',{class:'note'},'Draw around any area of the map. A new sector is created from everything you enclose (taking that area from the sectors it overlaps) and every system inside belongs to it. Sectors left with no area disappear.'),
   h('div',{class:'btns'},toolBtn('dsector','✏ Draw sector (lasso)'),toolBtn('dsectorpoly','⬠ Draw sector (polygon)'),toolBtn('select','✋ Pan / select')),
   fCheck('Add the drawn area to the selected sector instead of making a new one',S.opt,'drawIntoSelected'),
   h('div',{class:'btns'},btn('↶ Undo',undoSec,'sm'),btn('↷ Redo',redoSec,'sm'),btn('Re-colour sectors',()=>{colorSectors(true);draw();build();},'sm'))),
  sec('Display',fCheck('Sector view (show sectors on the map)',S.show,'sectorView',draw),fCheck('Colour-coded sector fill',S.show,'sectorFill',draw),fSlider('Fill strength',S.opt,'sectorFill',0,.5,.01,draw),fCheck('Sector borders',S.show,'sectorBorders',draw),fCheck('Sector names',S.show,'sectorLabels',draw)),
  sec('All sectors',lst)];}

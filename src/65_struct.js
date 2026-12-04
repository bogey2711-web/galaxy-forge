/* ================= ARTIFICIAL STRUCTURES (manual only) + BULK EDITING ================= */
const STATION_K={structure:'Orbital station (single structure)',ring:'Orbital ring station',mesh:'Orbital mesh station'};
const STATION_SUF={structure:'Station',ring:'Ring',mesh:'Mesh'};
const DYSON_K={swarm:'Dyson swarm',ring:'Dyson ring',sphere:'Dyson sphere'};
const FIELD_OPTS={belt:'Asteroid belt',debris:'Debris field',dust:'Dust cloud',ring:'Ice ring',kuiper:'Icy belt',wreck:'Wreckage field'};
const rsd=()=>Math.floor(Math.random()*1e6)+1;
const pick=a=>a[Math.floor(Math.random()*a.length)];
function structStats(d){let st=0,dy=0;d.stars.forEach(x=>{if(x.dyson)dy++;});st+=(d.megas||[]).length;d.belts.forEach(b=>st+=(b.megas||[]).length);
 d.planets.forEach(p=>{st+=(p.stations||[]).length+(p.megas||[]).length;(p.fields||[]).forEach(f=>st+=(f.megas||[]).length);p.moons.forEach(m=>{if(m.mega)st++;});});return{st,dy};}
/* ---- names (automatic unless the user typed one) ---- */
const dysonName=(s,i)=>{const st=getD(s).stars[i];return st.dyson.name||starLabel(s,i)+' '+DYSON_K[st.dyson.k];};
function stationName(s,p,st){if(st.name)return st.name;const same=(p.stations||[]).filter(x=>x.k===st.k);return planetName(s,p)+' '+STATION_SUF[st.k]+(same.length>1?' '+roman(same.indexOf(st)+1):'');}
function fieldNameP(s,p,f){if(f.name)return f.name;const same=(p.fields||[]).filter(x=>x.t===f.t);return planetName(s,p)+' '+(FIELD_OPTS[f.t]||f.t)+(same.length>1?' '+roman(same.indexOf(f)+1):'');}
const megaNameStar=(s,m)=>{if(m.name)return m.name;const l=getD(s).megas;return s.name+' Megastation'+(l.length>1?' '+roman(l.indexOf(m)+1):'');};
const megaNamePlanet=(s,p,m)=>{if(m.name)return m.name;return planetName(s,p)+' Megastation'+(p.megas.length>1?' '+roman(p.megas.indexOf(m)+1):'');};
const megaNameMoon=(s,p,mo)=>(mo.mega&&mo.mega.name)||moonName(s,p,mo)+' Citadel';
const megaNameAst=(s,hostName,list,m)=>m.name||hostName+' Rock Station'+(list.length>1?' '+roman(list.indexOf(m)+1):'');
/* ---- primitive adders ---- */
const addDyson=(s,i,k,pct)=>{getD(s).stars[i].dyson={k,pct:clamp(+pct||100,5,100),seed:rsd()};};
const addStation=(p,k)=>{(p.stations=p.stations||[]).push({k,seed:rsd()});};
const addPField=(p,t)=>{(p.fields=p.fields||[]).push({t,seed:rsd(),megas:[]});};
const addPMega=p=>{(p.megas=p.megas||[]).push({seed:rsd()});};
function newMoon(p){const m={t:pick(['barren','ice','dwarf','barren','lava','tundra']),pop:0,v:+Math.random().toFixed(2)};p.moons.push(m);return m;}
function addMoonMega(p){let m=p.moons.find(x=>!x.mega);if(!m)m=newMoon(p);m.mega={};return m;}
function starOrbit(d){const a=d.planets.map(p=>p.a).concat(d.belts.map(b=>b.a)).sort((x,y)=>x-y);if(!a.length)return .6;const g=Math.floor(Math.random()*(a.length+1));return +(g>=a.length?a[a.length-1]*1.35:g===0?a[0]*.7:Math.sqrt(a[g-1]*a[g])).toFixed(3);}
const addSField=(d,t)=>{d.belts.push({t,a:starOrbit(d),seed:rsd(),megas:[]});};
const addSMega=d=>{(d.megas=d.megas||[]).push({a:starOrbit(d),seed:rsd()});};
function addAstMega(d){const hosts=[];d.belts.forEach(b=>hosts.push(b));d.planets.forEach(p=>(p.fields||[]).forEach(f=>{if(['belt','kuiper','ring','debris','wreck'].includes(f.t))hosts.push(f);}));let h2=hosts.length?pick(hosts):null;if(!h2){addSField(d,'belt');h2=d.belts[d.belts.length-1];}(h2.megas=h2.megas||[]).push({seed:rsd()});return h2;}
function newPlanet(d){const last=d.planets.length?d.planets[d.planets.length-1].a:.3,a=+(last*(1.4+Math.random()*.5)).toFixed(3),t=pick(Object.keys(PT).filter(k=>k!=='shattered'&&k!=='ecum')),P=PT[t];
 const p={t,a,sz:+(P.sz[0]+Math.random()*(P.sz[1]-P.sz[0])).toFixed(2),v:+Math.random().toFixed(2),moons:[],ring:false,pop:0};d.planets.push(p);return p;}

/* ---- bulk engine ---- */
const BULK_OPS=[['dyson','Dyson swarm / ring / sphere around stars'],['station','Orbital station around planets'],['pfield','Asteroid belt / debris field around planets'],['sfield','Asteroid belt / debris field orbiting the star'],
 ['mega_p','Mega station (purpose-built) orbiting planets'],['mega_s','Mega station (purpose-built) orbiting the star'],['mega_moon','Mega station — hollowed-out moon'],['mega_ast','Mega station — converted asteroid in a belt'],['moon','Moons on planets'],['planet','Planets in systems'],['remove','Remove structures…']];
const BULK={op:'station',type:'structure',pct:100,filter:'any',stars:'primary',mode:'all',n:5,count:1,ftype:'belt',rm:'stations'};
const PFILTERS=[['any','Any planet'],['inhabited','Inhabited'],['uninhabited','Uninhabited'],['gas','Gas giants'],['ice','Ice giants'],['rocky','Rocky / terrestrial'],['hab','Habitable types (temperate, ocean, jungle)'],['moons','Planets that have moons'],['ringed','Ringed planets']];
function planetPass(p){switch(BULK.filter){case'inhabited':return p.pop>0||p.moons.some(m=>m.pop>0);case'uninhabited':return!(p.pop>0);case'gas':return p.t==='gas';case'ice':return p.t==='icegiant';case'rocky':return!['gas','icegiant'].includes(p.t);case'hab':return['terran','ocean','jungle'].includes(p.t);case'moons':return p.moons.length>0;case'ringed':return!!p.ring;}return true;}
function collectTargets(ctx){if(ctx.sv){const s=ctx.s;return{systems:[{s}],planets:ctx.planets.map(p=>({s,p})),stars:ctx.stars.map(i=>({s,i})),belts:ctx.belts.map(b=>({s,b}))};}
 const o={systems:[],planets:[],stars:[],belts:[]};for(const i of ctx.systems){const s=S.systems[i],d=getD(s);o.systems.push({s});d.planets.forEach(p=>o.planets.push({s,p}));d.stars.forEach((st,k)=>o.stars.push({s,i:k}));d.belts.forEach(b=>o.belts.push({s,b}));}return o;}
function bulkTargets(ctx){const T=collectTargets(ctx),op=BULK.op;
 if(op==='dyson')return T.stars.filter(t=>ctx.sv||BULK.stars==='all'||t.i===0);
 if(['station','pfield','mega_p','moon'].includes(op))return T.planets.filter(t=>planetPass(t.p));
 if(op==='mega_moon')return T.planets.filter(t=>planetPass(t.p));
 if(op==='mega_ast')return(ctx.sv&&T.belts.length)?T.belts:T.systems;
 return T.systems;}
function applyBulk(ctx){const tg=bulkTargets(ctx),op=BULK.op;if(op==='remove')return removeBulk(ctx);if(!tg.length){toast('Nothing eligible in the selection');return 0;}
 let chosen=tg;if(BULK.mode==='random'){const n=Math.max(1,Math.round(+BULK.n||1)),sh=tg.slice().sort(()=>Math.random()-.5);chosen=sh.slice(0,n);while(chosen.length<n)chosen.push(pick(tg));}
 const touched=new Set();let made=0;
 for(const t of chosen){const s=t.s,d=getD(s);markEdited(s);touched.add(s);const reps=(op==='moon'||op==='planet')?Math.max(1,Math.round(+BULK.count||1)):1;
  for(let r=0;r<reps;r++){switch(op){
   case'dyson':addDyson(s,t.i,BULK.type,BULK.pct);break;case'station':addStation(t.p,BULK.type);break;case'pfield':addPField(t.p,BULK.ftype);break;case'sfield':addSField(d,BULK.ftype);break;
   case'mega_p':addPMega(t.p);break;case'mega_s':addSMega(d);break;case'mega_moon':addMoonMega(t.p);break;
   case'mega_ast':if(t.b){(t.b.megas=t.b.megas||[]).push({seed:rsd()});}else addAstMega(d);break;
   case'moon':newMoon(t.p);break;case'planet':newPlanet(d);break;}made++;}}
 touched.forEach(s=>{d_sort(getD(s));sysStats(s);});draw();saveSoon();toast(`Added ${made} × ${BULK_OPS.find(o=>o[0]===op)[1].toLowerCase()} across ${touched.size} system${touched.size>1?'s':''}${BULK.mode==='random'?' (random spread)':''}`,4000);return made;}
function removeBulk(ctx){const T=collectTargets(ctx),touched=new Set();let n=0;const rm=BULK.rm,all=rm==='all';
 const sysSet=new Set(T.systems.map(t=>t.s));
 for(const s of sysSet){const d=getD(s);markEdited(s);touched.add(s);
  if(all||rm==='dysons')d.stars.forEach(st=>{if(st.dyson){delete st.dyson;n++;}});
  if(all||rm==='megas'){n+=(d.megas||[]).length;d.megas=[];d.belts.forEach(b=>{n+=(b.megas||[]).length;b.megas=[];});}
  d.planets.forEach(p=>{if(all||rm==='stations'){n+=(p.stations||[]).length;p.stations=[];}if(all||rm==='megas'){n+=(p.megas||[]).length;p.megas=[];p.moons.forEach(m=>{if(m.mega){delete m.mega;n++;}});(p.fields||[]).forEach(f=>{n+=(f.megas||[]).length;f.megas=[];});}if(all||rm==='fields'){n+=(p.fields||[]).length;p.fields=[];}});}
 touched.forEach(s=>sysStats(s));draw();saveSoon();toast(`Removed ${n} item${n===1?'':'s'}`,3000);return n;}
function bulkPanel(getCtx,onDone){const box=h('div',{class:'grp'}),body=h('div'),info=h('div',{class:'note'});
 const refresh=()=>{const ctx=getCtx();if(BULK.op==='remove'){info.textContent='Removes the chosen kind from every system in the selection.';return;}info.textContent=`Eligible targets: ${bulkTargets(ctx).length}`;};
 const rebuild=()=>{body.innerHTML='';const op=BULK.op,ctx0=getCtx();
  const ops=ctx0.sv?BULK_OPS:BULK_OPS;
  body.append(h('label',{class:'ctl'},h('span',{class:'lbl'},'Add / do'),h('select',{onchange:e=>{BULK.op=e.target.value;rebuild();}},ops.map(([k,l])=>h('option',{value:k,selected:k===op},l)))));
  if(op==='dyson'){body.append(fSelect('Type',BULK,'type',Object.entries(DYSON_K),refresh),fSlider('Completion',BULK,'pct',5,100,5,null,v=>v+'%'));if(!ctx0.sv)body.append(fSelect('Which stars',BULK,'stars',[['primary','Primary star only'],['all','Every star']],refresh));if(!DYSON_K[BULK.type])BULK.type='swarm';}
  if(op==='station'){if(!STATION_K[BULK.type])BULK.type='structure';body.append(fSelect('Station type',BULK,'type',Object.entries(STATION_K)));}
  if(op==='pfield'||op==='sfield'){if(!FIELD_OPTS[BULK.ftype])BULK.ftype='belt';body.append(fSelect('Kind',BULK,'ftype',Object.entries(FIELD_OPTS)));}
  if(['dyson','station','pfield','mega_p','mega_moon','moon'].includes(op)&&op!=='dyson')body.append(fSelect('Only planets that are',BULK,'filter',PFILTERS,refresh));
  if(op==='moon'||op==='planet')body.append(fSlider(op==='moon'?'Moons per target':'Planets per system',BULK,'count',1,8,1));
  if(op==='remove')body.append(fSelect('Remove',BULK,'rm',[['stations','All orbital stations'],['dysons','All Dyson structures'],['megas','All mega stations'],['fields','All belts / debris fields around planets'],['all','Everything above']],null));
  if(op!=='remove'){body.append(fSelect('Apply to',BULK,'mode',[['all','Every eligible target'],['random','A set number, spread randomly']],rebuild));if(BULK.mode==='random')body.append(h('label',{class:'ctl'},h('span',{class:'lbl'},'How many in total'),h('input',{type:'number',min:1,value:BULK.n,oninput:e=>{BULK.n=Math.max(1,+e.target.value||1);}})));}
  body.append(info,h('div',{class:'btns'},btn(op==='remove'?'Remove':'Apply',()=>{applyBulk(getCtx());refresh();onDone&&onDone();},'pri')));refresh();};
 rebuild();box.append(h('div',{class:'mut',style:'font-size:11px;text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px'},'Bulk edit selection'),body);return box;}
/* ---- map multi-select ---- */
function multiSelect(pts){const ids=[];S.systems.forEach((s,i)=>{if(pip(pts,s.x,s.y))ids.push(i);});SEL=null;MSEL=ids.length?{systems:ids}:null;renderInspector();draw();if(!ids.length)toast('No systems inside that area');}
function renderBulkInspector(el){el.style.display='block';el.innerHTML='';const ids=MSEL.systems;let pl=0,st=0,dy=0,pop=0;ids.forEach(i=>{const s=S.systems[i];pl+=s._np;st+=s._st||0;dy+=s._dy||0;pop+=s._pop||0;});
 el.append(h('h4',null,`${ids.length} systems selected`,h('button',{class:'btn sm',onclick:()=>{MSEL=null;renderInspector();draw();}},'✕')),
  h('div',{class:'kv'},h('span',null,'Planets'),h('span',null,pl),h('span',null,'Population'),h('span',null,fmtPop(pop)),h('span',null,'Stations / megas'),h('span',null,st),h('span',null,'Dyson structures'),h('span',null,dy)),
  bulkPanel(()=>({systems:MSEL?MSEL.systems:[]}),()=>renderBulkInspector(el)),
  h('div',{class:'note'},'Tip: draw again with ⬚ to change the selection. Esc clears it.'));}

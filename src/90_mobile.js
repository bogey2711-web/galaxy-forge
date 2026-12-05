/* ================= PHONE VERSION — key holders only (active when the page sets window.__MOBILE) ================= */
const MOB=!!window.__MOBILE;
const M={open:false,forced:false};
function tabMSys(){const q=h('input',{type:'text',placeholder:'Search systems…'}),list=h('div');
 const mine=netLocked()?netFid():null;
 const draw0=()=>{list.innerHTML='';const t=q.value.trim().toLowerCase();let n=0;
  S.systems.forEach((s,i)=>{if(n>=60)return;if(mine!=null&&s._own!==mine)return;if(t&&!s.name.toLowerCase().includes(t))return;n++;const fc=factionById(s._own);
   list.append(h('div',{class:'item',style:'gap:4px'},h('span',{class:'sw',style:`background:${fc?fc.color:'#556'}`}),
    h('input',{type:'text',value:s.name,oninput:e=>{s.name=e.target.value;draw();saveSoon();}}),
    btn('📍',()=>{select('system',i);flyTo(s.x,s.y,2.2);closeSheet();},'sm'),btn('🔭',()=>{select('system',i);openSystem(i);},'sm')));});
  if(!n)list.append(h('div',{class:'note'},mine!=null?'Your faction holds no systems that match.':'No systems match.'));
  else if(n>=60)list.append(h('div',{class:'note'},'Showing the first 60 — search to narrow down.'));};
 q.oninput=draw0;draw0();
 return[sec(netLocked()?'Your systems':'Systems',h('div',{class:'note'},'Rename a system here, 📍 shows it on the map, 🔭 opens the system view where planets can be renamed and customised.'),q,list)];}
function openSheet(){M.open=true;document.body.classList.add('sheet-open');setTimeout(()=>resize&&resize(),50);}
function closeSheet(){M.open=false;document.body.classList.remove('sheet-open');setTimeout(()=>resize&&resize(),50);}
if(MOB){
 document.body.classList.add('mobile');
 const st=document.createElement('style');st.textContent=`
 body.mobile{overflow:hidden;-webkit-tap-highlight-color:transparent}
 body.mobile #app{display:block;height:100dvh}
 body.mobile #stage{position:fixed;left:0;right:0;top:44px;bottom:56px}
 body.mobile #toolbar{display:none!important}
 body.mobile #rail{position:fixed;left:0;right:0;bottom:0;height:56px;z-index:40;flex-direction:row;padding:0;border-right:0;border-top:1px solid var(--line);overflow:hidden}
 body.mobile #rail button{flex:1;border-left:0;border-top:3px solid transparent;padding:5px 0;font-size:10px}
 body.mobile #rail button.on{border-left-color:transparent;border-top-color:var(--acc);background:#111b2c}body.mobile #rail button.on::before{display:none}
 body.mobile #panel{position:fixed;left:0;right:0;bottom:56px;height:62vh;z-index:35;border:0;border-top:1px solid var(--line);border-radius:16px 16px 0 0;transform:translateY(110%);transition:transform .22s;box-shadow:0 -10px 30px rgba(0,0,0,.5)}
 body.mobile.sheet-open #panel{transform:none}
 body.mobile #panel h2,body.mobile #psearch{display:none}
 body.mobile #inspector{position:fixed;left:8px;right:8px;top:auto;bottom:64px;width:auto;max-height:42vh;z-index:34;font-size:13px}
 body.mobile.sheet-open #inspector{display:none!important}
 body.mobile input,body.mobile select,body.mobile textarea{font-size:16px}
 body.mobile .btn{padding:9px 12px}body.mobile .btn.sm{padding:7px 10px;font-size:13px}
 body.mobile #toast{bottom:130px}
 #mbar{position:fixed;left:0;right:0;top:0;height:44px;z-index:41;background:#0b111c;border-bottom:1px solid var(--line);display:flex;align-items:center;gap:8px;padding:0 10px}
 #mbar b{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px}
 #mbar .chip{font-size:11px;color:var(--acc);border:1px solid var(--acc);border-radius:10px;padding:2px 8px;white-space:nowrap}
 #gate{position:fixed;inset:0;z-index:100;background:radial-gradient(circle at 50% 20%,#14233d,#05070c);display:none;flex-direction:column;gap:14px;padding:28px 20px;overflow:auto}
 #gate h1{margin:10px 0 0;font:700 26px/1.1 system-ui;letter-spacing:.06em;text-transform:uppercase}
 #gate p{color:var(--mut);margin:0}
 body.mobile #modal{padding:0}body.mobile #modal .box{border-radius:0}body.mobile #modal .head input{max-width:46vw}`;
 document.head.append(st);
 // keep the tab set short and thumb-friendly
 ALLTABS.splice(0,ALLTABS.length,['map','🗺','Map'],['msys','📍','Systems'],['fleets','⚔','Fleets'],['net','✉','Requests'],['gal','🌌','Galaxies'],['display','◐','View']);
 TABS.splice(0,TABS.length,...ALLTABS);TAB='msys';
 buildRail=function(){const r=$('#rail');r.innerHTML='';TABS.forEach(([id,ic,lb])=>r.append(h('button',{class:(id==='map'?!M.open:(M.open&&id===TAB))?'on':'',onclick:()=>{if(id==='map'){closeSheet();}else{TAB=id;openSheet();renderPanel();}buildRail();}},h('span',{class:'ic',html:icoSvg(id==='net'?'inbox':id,ic)}),lb)));};
 const _rp=renderPanel;renderPanel=function(){if(TAB==='map')TAB='msys';_rp();};
 const _na=netApplyRole;netApplyRole=function(){const keep=netLocked()?['map','msys','gal','net','fleets','display']:null;TABS.splice(0,TABS.length,...ALLTABS.filter(t=>!keep||keep.includes(t[0])));
  document.body.classList.toggle('rolef',!!netLocked());buildRail();renderPanel();renderInspector();draw();topBar();gate();};
 // no creating or painting on a phone
 const _st2=setTool;setTool=function(t){if(t!=='select'){toast('Editing tools are on the PC app');t='select';}return _st2(t);};
 libNewGalaxy=()=>toast('Make galaxies on a PC');libImportFile=()=>toast('Make galaxies on a PC');
 libNewEntry=function(){return null;};
 // picking a system on the map: slide the sheet away, bring it back after
 const _sp=startPick;startPick=function(msg,cb){closeSheet();buildRail();_sp(msg+' — tap here to cancel',i=>{openSheet();buildRail();cb(i);});};
 $('#banner').addEventListener('click',()=>{TL.pick=null;$('#banner').style.display='none';cvs.className='';openSheet();buildRail();});
 // top bar & key gate
 const bar=h('div',{id:'mbar'},h('b',{id:'mname'},'Galaxy Forge'),h('span',{class:'chip',id:'mrole',style:'display:none'}),btn('⟳',()=>netRun('Syncing',async()=>{if(NET.dirty&&netLocked())await netPushFaction();await netPull();}),'sm'),btn('⤢',()=>{fitView();draw();},'sm'));
 document.body.append(bar);
 const gt=h('div',{id:'gate'});document.body.append(gt);
 window.topBar=function(){const n=$('#mname'),r=$('#mrole');if(!n)return;n.textContent=NET.cfg?(S.name||'Galaxy'):'Galaxy Forge';r.style.display=NET.cfg&&NET.cfg.k?'':'none';if(NET.cfg&&NET.cfg.k)r.textContent=NET.cfg.k==='c'?'✦ Celestial':'⚑ '+((factionById(NET.cfg.f)||{}).name||'Faction');};
 window.gate=function(){const on=!NET.cfg||!NET.cfg.k;gt.style.display=on?'flex':'none';if(!on)return;gt.innerHTML='';
  const kt=h('textarea',{rows:4,placeholder:'GFK2.…',style:'width:100%;font:13px monospace'});
  gt.append(h('h1',null,'Galaxy Forge'),h('p',null,'Player access. Enter the galaxy key you were sent, or open a link that contains it.'),kt,
   btn('Enter galaxy',()=>netRun('Joining',async()=>{await netJoin(kt.value);closeSheet();fitView();draw();}),'pri'),
   ...(LIB.idx.online.length?[h('div',{class:'mut',style:'margin-top:8px'},'Your galaxies'),...LIB.idx.online.map(e=>h('div',{class:'item',style:'display:block;background:#0b111c;border:1px solid var(--line)'},h('b',null,e.name),h('div',{class:'note'},roleBadge(e)),btn('Open',()=>netRun('Opening',async()=>{await libOpenOnline(e.id);closeSheet();}),'sm pri')))]:[]),
   NET.status?h('div',{class:'note',style:'color:#ffb3b3'},NET.status):null,
   h('p',{style:'margin-top:auto;font-size:12px'},'Galaxies are made and run from the PC app. This phone version is for people who hold a key.'));};
 // after every successful pull: phone defaults, refresh bars
 const _np=netPull;netPull=async function(){await _np();if(!M.forced){M.forced=true;Object.assign(S.show,{mapKey:false,title:false,tagline:false,legend:false,credit:false});}topBar();gate();draw();};
 // keys in links: https://…/#GFK2.…
 const fromHash=()=>{const m=(location.hash||'').match(/GFK2\.[\w-]+/);if(m){history.replaceState(null,'',location.pathname+location.search);return m[0];}return null;};
 setTimeout(()=>{topBar();gate();const k=fromHash();if(k&&!(NET.cfg&&NET.cfg.k)){netRun('Joining',async()=>{await netJoin(k);closeSheet();fitView();draw();});}},1100);
 window.addEventListener('hashchange',()=>{const k=fromHash();if(k)netRun('Joining',async()=>{await netJoin(k);closeSheet();fitView();draw();});});
}

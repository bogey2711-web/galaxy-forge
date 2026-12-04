/* ================= POLYFILL ================= */
if(!CanvasRenderingContext2D.prototype.roundRect){CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){r=Math.min(Array.isArray(r)?r[0]:r,w/2,h/2);this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath();};}

/* ================= SAVING FILES ================= */
let DL=null;
const slug=s=>String(s||'galaxy').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'galaxy';
async function saveBlob(blob,filename,isImage){
 if(DL){try{await DL.save({filename,data:blob});toast('Saved '+filename);return true;}catch(e){console.warn('download refused',e);}}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();a.remove();}catch(e){}
 if(isImage){showLightbox(blob,filename);}else toast('Your viewer blocked the file download — use “Copy project JSON” instead.',4000);return false;}
function showLightbox(blob,filename){const lb=$('#lightbox');$('#lbImg').src=URL.createObjectURL(blob);$('#lbMsg').textContent=`${filename} — direct download isn’t available here: right-click (or long-press) the image and choose “Save image as…”`;lb.style.display='flex';}
$('#lbClose').addEventListener('click',()=>$('#lightbox').style.display='none');

/* ================= IMAGE EXPORT ================= */
async function exportOne(preset,over){const E=Object.assign({},EXP,over||{});const status=$('#expStatus');if(status)status.textContent='Rendering '+preset.file+'…';await new Promise(r=>setTimeout(r,30));
 try{await document.fonts.load(`700 20px "${S.opt.font}"`);await document.fonts.load(`500 20px "${S.opt.font}"`);}catch(e){}
 let W=+E.size,H,pr,vw,vh,view;
 if(E.scope==='view'){vw=cssW;vh=cssH;view={x:V.x,y:V.y,k:V.k};pr=W/vw;H=Math.round(vh*pr);}
 else{const[aw,ah]=E.aspect.split(':').map(Number);vw=+E.detail;vh=vw*ah/aw;H=Math.round(W*ah/aw);pr=W/vw;view={x:0,y:0,k:Math.min(vw,vh)/(FRAME*1.06)};}
 if(W*H>16384*16384*.9||W>16384||H>16384)throw new Error('Image too large');
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');if(!c)throw new Error('Canvas unavailable');
 const cfg=preset===PRESETS.full?{show:Object.assign({},EXP.comp||S.show)}:(preset.cfg||{});const transparent=!!(cfg.transparent||(E.transparent&&E.fmt!=='jpeg'));
 render(c,vw,vh,view,pr,{export:true,show:cfg.show,opt:cfg.opt,transparent,fit:E.scope!=='view'});
 const blob=await new Promise(res=>cv.toBlob(res,'image/'+E.fmt,.93));if(!blob)throw new Error('This browser could not encode an image that large — pick a smaller width.');
 const name=`${slug(S.name)}-${preset.file}.${E.fmt==='jpeg'?'jpg':E.fmt}`;
 const prev=$('#expPrev');if(prev){prev.innerHTML='';const img=h('img',{src:URL.createObjectURL(blob),style:'max-width:100%;border:1px solid var(--line);border-radius:8px;margin-top:6px;background:repeating-conic-gradient(#222 0 25%,#333 0 50%) 0 0/16px 16px'});prev.append(img);}
 if(status)status.textContent=`${name} — ${W}×${H}px, ${(blob.size/1048576).toFixed(1)} MB`;
 await saveBlob(blob,name,true);}
async function exportSelected(){const keys=Object.keys(EXP.set).filter(k=>EXP.set[k]);if(!keys.length)return toast('Tick at least one image in the export set');
 for(const k of keys){try{await exportOne(PRESETS[k]);}catch(e){toast('Export failed: '+e.message,5000);console.error(e);break;}}}

/* ================= PROJECT SAVE / LOAD ================= */
function serialize(){S.view={x:V.x,y:V.y,k:V.k};S.gridRLE=D.grid?rleEnc(D.grid):null;S.secRLE=D.secGrid?rleEnc(D.secGrid):null;const out=JSON.stringify(S,(k,v)=>k[0]==='_'?undefined:v);S.gridRLE=null;S.secRLE=null;return out;}
function loadProject(text,silent){let o;try{o=JSON.parse(text);}catch(e){toast('That file is not valid JSON');return false;}
 if(!o||o.v!==1||!Array.isArray(o.systems)||!o.systems.length||!o.params){toast('Not a Galaxy Forge project file');return false;}
 const def=defaultState();const s=Object.assign(def,o);s.show=Object.assign(defaultState().show,o.show||{});s.opt=Object.assign(defaultState().opt,o.opt||{});s.params=Object.assign(defaultState().params,o.params||{});s.unknown=Object.assign(defaultState().unknown,o.unknown||{});
 if(!Array.isArray(s.regions)||s.regions.length<2)s.regions=DEFREG();S=s;D.grid=o.gridRLE?rleDec(o.gridRLE):new Uint8Array(GN*GN);S.gridRLE=null;D.secGrid=o.secRLE?rleDec(o.secRLE):null;S.secRLE=null;if(SHIST){SHIST.undo.length=0;SHIST.redo.length=0;}HIST.undo.length=0;HIST.redo.length=0;
 S.systems.forEach(x=>{delete x._d;});rebuildDerived();SEL=null;if(o.view){V.x=o.view.x;V.y=o.view.y;V.k=o.view.k;}else fitView();return true;}
function saveProjectFile(){saveBlob(new Blob([serialize()],{type:'application/json'}),slug(S.name)+'.galaxy.json',false);}
async function copyProject(){try{await navigator.clipboard.writeText(serialize());toast('Project JSON copied to clipboard');}catch(e){toast('Clipboard blocked in this viewer',3500);}}
let saveT=null,booted=false;
function saveSoon(){if(!booted)return;clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('galaxyforge.v1',serialize());}catch(e){}},1500);}

/* ================= BOOT ================= */
function boot(){
 if(window.claude&&window.claude.use){try{window.claude.use('downloads').then(x=>{DL=x;}).catch(()=>{});}catch(e){}}
 const fi=h('input',{type:'file',id:'loadFile',accept:'.json,application/json',style:'display:none',onchange:e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{if(loadProject(r.result)){renderPanel();renderInspector();draw();toast('Project loaded');}};r.readAsText(f);e.target.value='';}});document.body.append(fi);
 let loaded=false;try{const t=localStorage.getItem('galaxyforge.v1');if(t)loaded=loadProject(t,true);}catch(e){}
 if(!loaded){S=defaultState();D.grid=null;generateGalaxy();genDominions(5,.6,.6);}
 buildRail();buildToolbar();renderPanel();
 window.addEventListener('resize',()=>{resize();});resize();if(!loaded||!S.view)fitView();
 FONTS.forEach(f=>document.fonts.load(`700 16px "${f}"`).then(()=>draw()).catch(()=>{}));document.fonts.ready.then(()=>draw());
 booted=true;draw();if(!loaded)toast('Example dominions generated — repaint or clear them in the Factions tab',4500);
 window.__ready=true;}

/* ================= INTERACTION STATE (read by renderer) ================= */
const V={x:0,y:0,k:.45};
const TL={tool:'select',mode:'paint',brush:34,poly:[],lasso:[],cursor:null,pick:null,place:'nebula',painting:false};
const LASSO_T=['lasso','claim','dsector','msel','patrol'],POLY_T=['polygon','claimpoly','dsectorpoly','mselpoly','patrolpoly'];
let MSEL=null,SEL=null,HOVER=null,HIT={sys:[],obj:[],lab:[]};
let cssW=800,cssH=600,dpr=1;

/* ================= NEBULA SPRITES ================= */
function nebSprite(o){const key=o.kind+o.color+o.seed;let s=D.sprites.get(o.id);if(s&&s.key===key)return s.cv;
 const N=256,cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d'),r=mkRng(o.seed),dark=o.kind==='dark',col=o.color;const n=dark?24:r.int(18,30);
 g.globalCompositeOperation=dark?'source-over':'lighter';
 for(let i=0;i<n;i++){const a=r()*TAU,d=Math.abs(r.gauss())*N*.15;const x=N/2+Math.cos(a)*d,y=N/2+Math.sin(a)*d*(.55+r()*.5),rad=N*r.range(.08,.2);const gr=g.createRadialGradient(x,y,0,x,y,rad);
  if(dark){gr.addColorStop(0,'rgba(0,0,8,.5)');gr.addColorStop(1,'rgba(0,0,8,0)');}else{gr.addColorStop(0,rgba(col,.30));gr.addColorStop(.5,rgba(col,.11));gr.addColorStop(1,rgba(col,0));}
  g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2);}
 if(o.kind==='remnant'||o.kind==='planetary'){g.strokeStyle=rgba(col,.55);g.lineWidth=N*.025;g.beginPath();g.ellipse(N/2,N/2,N*.24,N*.2,r()*3,0,TAU);g.stroke();g.strokeStyle=rgba(col,.25);g.lineWidth=N*.05;g.stroke();}
 if(dark){g.globalCompositeOperation='lighter';g.strokeStyle='rgba(150,170,210,.07)';g.lineWidth=2;g.beginPath();g.ellipse(N/2,N/2,N*.3,N*.2,r()*3,0,TAU);g.stroke();}
 D.sprites.set(o.id,{key,cv});return cv;}

function drawObjIcon(c,o,x,y,k,T){const col=o.color;const rr=Math.max(4,Math.min(o.r*k*.55,18));
 switch(o.kind){
 case'blackhole':case'smbh':{const q=o.kind==='smbh'?1.5:1,b=Math.max(5,Math.min(o.r*k*.6,16))*q;
  if(o.kind==='smbh'){const g=c.createRadialGradient(x,y,0,x,y,b*5);g.addColorStop(0,rgba(col,.45));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.fillRect(x-b*5,y-b*5,b*10,b*10);}
  c.save();c.translate(x,y);c.rotate(-.35);c.strokeStyle=rgba(col,.95);c.lineWidth=Math.max(1.2,b*.24);c.beginPath();c.ellipse(0,0,b*1.9,b*.55,0,0,TAU);c.stroke();c.fillStyle='#000';c.beginPath();c.arc(0,0,b*.72,0,TAU);c.fill();c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=1;c.stroke();c.restore();
  c.setLineDash([2,3]);c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=1;c.beginPath();c.arc(x,y,b*2.5,0,TAU);c.stroke();c.setLineDash([]);break;}
 case'pulsar':{const b=Math.max(4,rr*.9);c.strokeStyle=col;c.fillStyle=col;c.lineWidth=1.3;c.beginPath();c.moveTo(x-b*1.6,y);c.lineTo(x+b*1.6,y);c.moveTo(x,y-b*1.6);c.lineTo(x,y+b*1.6);c.stroke();
  c.strokeStyle=rgba(col,.55);c.beginPath();c.moveTo(x-b*1,y-b*1);c.lineTo(x+b*1,y+b*1);c.stroke();c.beginPath();c.arc(x,y,b*.5,0,TAU);c.fillStyle='#fff';c.fill();break;}
 case'cluster':case'globular':{const r=mkRng(o.seed),R2=Math.max(9,o.r*k*.6),n=o.kind==='globular'?26:14;c.fillStyle=col;
  for(let i=0;i<n;i++){const a=r()*TAU,d=(o.kind==='globular'?Math.pow(r(),1.6):Math.sqrt(r()))*R2;c.globalAlpha=.5+.5*r();c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,.9+r()*.9,0,TAU);c.fill();}
  c.globalAlpha=1;c.setLineDash([1.5,3]);c.strokeStyle=rgba(col,.45);c.lineWidth=1;c.beginPath();c.arc(x,y,R2*1.15,0,TAU);c.stroke();c.setLineDash([]);break;}
 case'wormhole':{const b=Math.max(5,rr*.8);c.strokeStyle=col;c.lineWidth=1.2;for(let i=0;i<3;i++){c.globalAlpha=1-i*.28;c.beginPath();c.ellipse(x,y,b*(1-i*.28),b*(1-i*.28)*.62,.5,0,TAU);c.stroke();}c.globalAlpha=1;c.fillStyle='#000';c.beginPath();c.arc(x,y,b*.26,0,TAU);c.fill();c.strokeStyle='#fff';c.stroke();break;}
 case'anomaly':{const b=Math.max(5,rr);c.strokeStyle=col;c.fillStyle=rgba(col,.25);c.lineWidth=1.4;c.beginPath();c.moveTo(x,y-b);c.lineTo(x+b*.8,y);c.lineTo(x,y+b);c.lineTo(x-b*.8,y);c.closePath();c.fill();c.stroke();c.fillStyle='#fff';c.font=`700 ${Math.max(7,b)}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('?',x,y+.5);c.textAlign='left';c.textBaseline='alphabetic';break;}
 case'megastructure':{const b=Math.max(5,rr);c.strokeStyle=col;c.lineWidth=1.4;c.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6+.5;const px=x+Math.cos(a)*b,py=y+Math.sin(a)*b;i?c.lineTo(px,py):c.moveTo(px,py);}c.closePath();c.stroke();c.beginPath();c.arc(x,y,b*.35,0,TAU);c.fillStyle=col;c.fill();break;}
 case'graveyard':{const r=mkRng(o.seed),R2=Math.max(7,o.r*k*.5);c.strokeStyle=col;c.lineWidth=1;for(let i=0;i<7;i++){const a=r()*TAU,d=Math.sqrt(r())*R2,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d,s=1.6+r()*1.6;c.beginPath();c.moveTo(px-s,py-s);c.lineTo(px+s,py+s);c.moveTo(px+s,py-s);c.lineTo(px-s,py+s);c.stroke();}break;}
 }}

/* ================= MAIN RENDER ================= */
function wrapLines(c,text,maxW){const words=text.split(' '),lines=[];let cur='';for(const w of words){const t=cur?cur+' '+w:w;if(c.measureText(t).width>maxW&&cur){lines.push(cur);cur=w;}else cur=t;}if(cur)lines.push(cur);return lines;}
class Coll{constructor(){this.m=new Map();}
 hit(b){for(let gx=b[0]>>5;gx<=b[2]>>5;gx++)for(let gy=b[1]>>5;gy<=b[3]>>5;gy++){const l=this.m.get(gx+','+gy);if(l)for(const o of l)if(!(b[2]<o[0]||b[0]>o[2]||b[3]<o[1]||b[1]>o[3]))return true;}return false;}
 add(b){for(let gx=b[0]>>5;gx<=b[2]>>5;gx++)for(let gy=b[1]>>5;gy<=b[3]>>5;gy++){const key=gx+','+gy;let l=this.m.get(key);if(!l)this.m.set(key,l=[]);l.push(b);}}}
function ownerColor(s){const f=s._own?factionById(s._own):null;return f?f.color:null;}

function buildGlow(){const GS=720,sc=GS/FRAME,cv=document.createElement('canvas');cv.width=cv.height=GS;const g=cv.getContext('2d');g.globalCompositeOperation='lighter';
 const rad=Math.max(38,Math.sqrt(D.area/Math.max(1,S.systems.length))*1.9)*(S.opt.glowSize||1)*sc;
 const sprite=col=>{const s=document.createElement('canvas');s.width=s.height=64;const x=s.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,rgba(col,.2));gr.addColorStop(.45,rgba(col,.07));gr.addColorStop(1,rgba(col,0));x.fillStyle=gr;x.fillRect(0,0,64,64);return s;};
 const warm=sprite('#ffc27a'),mid=sprite('#9fb4ff'),cool=sprite('#6a8cff');
 for(const s of S.systems){const rho=Math.hypot(s.x,s.y)/samp(D.silh,Math.atan2(s.y,s.x));const sp=rho<.28?warm:rho<.62?mid:cool;g.drawImage(sp,(s.x+FRAME/2)*sc-rad,(s.y+FRAME/2)*sc-rad,rad*2,rad*2);}
 D.glow=cv;}
function drawMapKey(c,vw,vh,k,ls,fam,T,sh,O,ex,ty,dry){
 const rows=[];const H=t=>rows.push({h:t});const R=(draw,label)=>rows.push({draw,label});
 const fs=11*ls,rh=fs*1.62;
 if(sh.regionFill&&S.regions.length){H('Regions');const n=S.regions.length,shade=O.regionStyle==='shade';S.regions.forEach((rg,i)=>R((x,y)=>{c.fillStyle=shade?`rgba(${T.shade||'0,0,0'},${(O.shadeMax*(n>1?i/(n-1):0)+.08).toFixed(3)})`:rgba(rg.color,Math.max(.5,O.regionOpacity));c.fillRect(x-8,y-6,16,12);c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=1;c.strokeRect(x-8,y-6,16,12);},rg.name));
  if(sh.unknown&&S.unknown.enabled)R((x,y)=>{c.setLineDash([2,2]);c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1;c.strokeRect(x-8,y-6,16,12);c.setLineDash([]);},S.unknown.name+' (uncharted)');}
 if(sh.sectorView&&(sh.sectorBorders||sh.sectorFill)){H('Sectors');if(sh.sectorBorders)R((x,y)=>{c.setLineDash([4,3]);c.strokeStyle=T.border;c.lineWidth=1.4;c.beginPath();c.moveTo(x-9,y);c.lineTo(x+9,y);c.stroke();c.setLineDash([]);},'Sector boundary');if(sh.sectorFill)R((x,y)=>{['#e6504b','#3fb86a','#4c8be8'].forEach((cl,i)=>{c.fillStyle=rgba(cl,.55);c.fillRect(x-9+i*6,y-5,6,10);});},'Sector colour');}
 if(sh.factions&&S.factions.length){H('Factions');S.factions.filter(f=>f.visible).slice(0,14).forEach(f=>R((x,y)=>{c.fillStyle=rgba(f.color,.35);c.strokeStyle=f.color;c.lineWidth=1.6;c.fillRect(x-8,y-6,16,12);c.strokeRect(x-8,y-6,16,12);},f.name));}
 const sym=[];
 if(sh.factionCaps&&S.factions.some(f=>f.cap!=null))sym.push([(x,y)=>{c.beginPath();for(let q=0;q<10;q++){const a=-Math.PI/2+q*Math.PI/5,rr=q%2?3.6:8;q?c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr):c.moveTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.fillStyle=(S.factions.find(q=>q.cap!=null)||{color:'#9fb4ff'}).color;c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=1.4;c.fill();c.stroke();},'Faction capital (faction-coloured star)']);
 if(sh.systems){sym.push([(x,y)=>{c.fillStyle='#bcd4ff';c.beginPath();c.arc(x,y,2.6,0,TAU);c.fill();},'Star system']);
  if(sh.capitals)sym.push([(x,y)=>{c.fillStyle='#bcd4ff';c.beginPath();c.arc(x,y,2.6,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=1.1;c.beginPath();c.arc(x,y,6,0,TAU);c.stroke();},'Sector capital system']);
  if(sh.structures&&S.systems.some(s=>s._dy))sym.push([(x,y)=>{c.fillStyle='#bcd4ff';c.beginPath();c.arc(x,y,2.6,0,TAU);c.fill();c.strokeStyle='#ffb040';c.lineWidth=1.6;c.beginPath();c.arc(x,y,6.2,0,TAU);c.stroke();},'Dyson structure']);
  if(sh.structures&&S.systems.some(s=>s._st))sym.push([(x,y)=>{c.fillStyle='#bcd4ff';c.beginPath();c.arc(x-2,y+1,2.6,0,TAU);c.fill();c.fillStyle='#5ee0ff';c.fillRect(x+3,y-6,4,4);},'Space station / megastructure']);}
 if(sh.routes&&S.routes.length)sym.push([(x,y)=>{c.strokeStyle='#fff';c.lineWidth=2.2;c.beginPath();c.moveTo(x-10,y);c.lineTo(x+10,y);c.stroke();c.fillStyle='#000';c.strokeStyle='#fff';c.lineWidth=1.2;c.beginPath();c.arc(x,y,5.5,0,TAU);c.fill();c.stroke();},'Trade route (numbered)']);
 if(sh.lanes&&O.laneLevel>0)sym.push([(x,y)=>{c.strokeStyle='rgba(190,205,230,.7)';c.lineWidth=.9;c.beginPath();c.moveTo(x-10,y);c.lineTo(x+10,y);c.stroke();},'Hyperlane']);
 if(sh.objects){const kinds=new Set(S.objects.map(o=>o.kind)),ic=(kind,col,r)=>(x,y)=>drawObjIcon(c,{kind,color:col,r,seed:5},x,y,1,T);
  const neb=['nebula','reflection','planetary','dark','remnant'].find(q=>kinds.has(q));
  if(neb)sym.push([(x,y)=>{const g=c.createRadialGradient(x,y,0,x,y,9);g.addColorStop(0,'rgba(255,110,170,.9)');g.addColorStop(1,'rgba(255,110,170,0)');c.fillStyle=g;c.fillRect(x-9,y-9,18,18);},'Nebula / remnant']);
  [['blackhole','#ffa24a',10,'Black hole'],['smbh','#ffb060',10,'Supermassive black hole'],['pulsar','#7fe6ff',8,'Pulsar / neutron star'],['cluster','#bcd4ff',20,'Star cluster'],['globular','#ffe0a8',16,'Globular cluster'],['wormhole','#b48cff',9,'Wormhole'],['anomaly','#ff7ad9',14,'Spatial anomaly'],['megastructure','#ffd36b',11,'Megastructure'],['graveyard','#9aa7b8',14,'Ship graveyard']].forEach(([kd,cl,r,l])=>{if(kinds.has(kd))sym.push([ic(kd,cl,r),l]);});}
 if(sh.fleets&&(S.fleets||[]).length){sym.push([(x,y)=>{const fc=(S.factions[0]||{color:'#ff9040'}).color;c.save();c.translate(x,y);c.beginPath();c.moveTo(0,-7);c.lineTo(5.6,5.6);c.lineTo(0,2.5);c.lineTo(-5.6,5.6);c.closePath();c.fillStyle=fc;c.strokeStyle='rgba(0,0,0,.8)';c.lineWidth=1.3;c.fill();c.stroke();c.restore();},'Fleet (faction-coloured; ring = docked, dashed line = en route)']);if(sh.fleetAreas&&S.fleets.some(q=>q.patrol))sym.push([(x,y)=>{c.setLineDash([4,3]);c.strokeStyle='#9fe0b0';c.fillStyle='rgba(159,224,176,.15)';c.lineWidth=1.4;c.fillRect(x-9,y-6,18,12);c.strokeRect(x-9,y-6,18,12);c.setLineDash([]);},'Fleet patrol area']);}
 if(sh.objects&&sh.factions&&S.objects.some(o=>o.owner&&factionById(o.owner)))sym.push([(x,y)=>{c.strokeStyle='#9fe0b0';c.lineWidth=2;c.setLineDash([4,2.5]);c.beginPath();c.arc(x,y,7,0,TAU);c.stroke();c.setLineDash([]);c.fillStyle='#9fe0b0';c.beginPath();c.arc(x+5,y-5,2.6,0,TAU);c.fill();},'Faction-owned object (faction colour)']);
 if(sym.length){H('Symbols');sym.forEach(([d,l])=>R(d,l));}
 if(!rows.length)return;
 c.font=`500 ${fs}px ${fam}`;let w=0;for(const r of rows)w=Math.max(w,c.measureText(r.label||'').width+40,r.h?c.measureText(r.h).width+26:0);w=Math.max(w,120);if(dry)return w+16;
 const q=clamp(vw*.044,20,76)*.58;c.font=`500 ${q}px ${fam}`;const taglineLines=sh.tagline&&S.tagline?Math.max(1,wrapLines(c,S.tagline,vw*.4).length):0;
 let y0=(sh.tagline&&S.tagline?24+q*1.05*taglineLines+14:24),avail=vh-y0-(ex?46:110);
 // fit: drop rows from the end if the box is too tall
 let hh=0,cut=rows.length;for(let i=0;i<rows.length;i++){const d=rows[i].h?rh*1.25:rh;if(hh+d+rh>avail){cut=i;break;}hh+=d;}
 const bw=w+16,bh=hh+rh*.9+(cut<rows.length?rh*.8:0),x0=vw-26-bw;
 c.save();c.fillStyle=T.legendBg;c.strokeStyle=T.legendLine;c.lineWidth=1;c.beginPath();c.roundRect(x0,y0,bw,bh,8);c.fill();c.stroke();
 c.fillStyle=T.title;c.font=`600 ${fs*1.15}px ${fam}`;c.fillText('Map key',x0+13,y0+rh*.95);let y=y0+rh*1.45;
 for(let i=0;i<cut;i++){const r=rows[i];if(r.h){y+=rh*.25;c.font=`600 ${fs*.85}px ${fam}`;c.fillStyle=T.gridText;c.fillText(r.h.toUpperCase(),x0+13,y+rh*.35);y+=rh*.8;continue;}
  c.save();r.draw(x0+25,y);c.restore();c.font=`500 ${fs}px ${fam}`;c.fillStyle=T.title;c.fillText(r.label,x0+42,y+fs*.35);y+=rh;}
 if(cut<rows.length){c.font=`500 ${fs*.9}px ${fam}`;c.fillStyle=T.gridText;c.fillText('…',x0+13,y+rh*.3);}
 c.restore();}
function keyReserve(c,vw,vh){const O=S.opt,T=THEMES[O.theme]||THEMES.holo,fam=`"${O.font}","Barlow Condensed",sans-serif`;if(!S.show.mapKey)return 0;const w=drawMapKey(c,vw,vh,1,O.labelScale,fam,T,S.show,O,false,0,true);return w?w+44:0;}
function render(c,vw,vh,view,pr,opt){opt=opt||{};const O=Object.assign({},S.opt,opt.opt||{});const T=THEMES[O.theme]||THEMES.holo;const sh=Object.assign({},S.show,opt.show||{});
 const ex=!!opt.export,vy=view.y,fam=`"${O.font}","Barlow Condensed",sans-serif`,ls=O.labelScale;let k=view.k,vx=view.x;
 if(opt.fit&&sh.mapKey){const kw=drawMapKey(c,vw,vh,k,ls,fam,T,sh,O,true,0,true);if(kw){const reserve=kw+44;k=Math.min(vw-reserve,vh)/(FRAME*1.06);vx=(vw/2-(vw-reserve)/2)/k;}}
 const X=x=>(x-vx)*k+vw/2,Y=y=>(y-vy)*k+vh/2;
 const HITL=ex?null:{sys:[],obj:[],lab:[],flt:[]};
 c.setTransform(pr,0,0,pr,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.setLineDash([]);c.textAlign='left';c.textBaseline='alphabetic';
 if(opt.transparent)c.clearRect(0,0,vw,vh);else{c.fillStyle=T.bg;c.fillRect(0,0,vw,vh);}
 const cutU=()=>{if(sh.unknown&&S.unknown.enabled&&D.ub){c.beginPath();c.rect(-1e5,-1e5,2e5,2e5);D.ub.forEach((p,q)=>q?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.clip('evenodd');}};
 const W=fn=>{c.save();c.translate(vw/2,vh/2);c.scale(k,k);c.translate(-vx,-vy);fn();c.restore();};
 const polyPath=(arr,begin)=>{if(begin!==false)c.beginPath();for(let i=0;i<360;i++){const th=i*TAU/360,r=arr[i],x=Math.cos(th)*r,y=Math.sin(th)*r;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();};
 const txt=(s,x,y,fill,ol,ow)=>{if(ow){c.lineWidth=ow;c.strokeStyle=ol;c.lineJoin='round';c.strokeText(s,x,y);}c.fillStyle=fill;c.fillText(s,x,y);};
 const spacing=px=>{try{c.letterSpacing=px+'px';}catch(e){}};
 const inView=(x,y,m)=>x>-m&&y>-m&&x<vw+m&&y<vh+m;

 /* --- backdrop --- */
 if(sh.stars){c.fillStyle=T.star;for(const s of D.bg){const x=X(s[0]),y=Y(s[1]);if(x<0||y<0||x>vw||y>vh)continue;c.globalAlpha=s[2];c.fillRect(x,y,s[3],s[3]);}c.globalAlpha=1;}
 if(sh.dust){for(let g=0;g<D.dust.length;g++){c.fillStyle=T.dust[g];const p=D.dust[g].p;for(let i=0;i<p.length;i+=3){const x=X(p[i]),y=Y(p[i+1]);if(x<0||y<0||x>vw||y>vh)continue;c.fillRect(x,y,p[i+2],p[i+2]);}}}
 if(sh.body){const g=c.createRadialGradient(X(0),Y(0),0,X(0),Y(0),R*1.45*k);g.addColorStop(0,T.halo);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,vw,vh);}
 /* --- grid --- */
 const gn=O.gridCells,gcw=FRAME/gn;
 if(sh.grid){c.strokeStyle=T.grid;c.lineWidth=1;c.beginPath();for(let i=0;i<=gn;i++){const w=-FRAME/2+i*gcw,sx=X(w),sy=Y(w);if(sx>-1&&sx<vw+1){c.moveTo(sx,Y(-FRAME/2));c.lineTo(sx,Y(FRAME/2));}if(sy>-1&&sy<vh+1){c.moveTo(X(-FRAME/2),sy);c.lineTo(X(FRAME/2),sy);}}c.stroke();}
 /* --- galaxy body & regions --- */
 if(sh.body)W(()=>{cutU();polyPath(D.silh);c.fillStyle=T.body;c.fill();
  if(sh.regionFill){const n=D.rb.length,shade=O.regionStyle==='shade';for(let i=n-1;i>=0;i--){c.beginPath();polyPath(D.rb[i],false);if(i>0)polyPath(D.rb[i-1],false);c.fillStyle=shade?`rgba(${T.shade||'0,0,0'},${(O.shadeMax*(n>1?i/(n-1):0)).toFixed(3)})`:rgba(S.regions[i].color,O.regionOpacity);c.fill('evenodd');}}
  if(sh.regionBorders){c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=1/k;for(let i=0;i<D.rb.length-1;i++){polyPath(D.rb[i]);c.stroke();}}
  polyPath(D.silh);c.strokeStyle=T.bodyEdge;c.lineWidth=1.6/k;c.stroke();
  });
 /* --- density glow --- */
 if(sh.glow&&O.glow>0&&S.systems.length){if(!D.glow)buildGlow();W(()=>{cutU();c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,O.glow);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(D.glow,-FRAME/2,-FRAME/2,FRAME,FRAME);});}
 /* --- nebula sprites --- */
 if(sh.objects)for(const o of S.objects){if(!(o.kind==='nebula'||o.kind==='reflection'||o.kind==='planetary'||o.kind==='dark'||o.kind==='remnant'))continue;const x=X(o.x),y=Y(o.y),rp=o.r*1.5*k;if(x+rp<0||y+rp<0||x-rp>vw||y-rp>vh)continue;c.drawImage(nebSprite(o),x-rp,y-rp,rp*2,rp*2);}
 /* --- sector tint / territories / borders --- */
 if(sh.sectorView&&(sh.sectorFill||sh.sectorBorders))W(()=>{cutU();c.save();polyPath(D.silh);c.clip();const bc=T.border.replace(/[\d.]+\)$/,m=>(parseFloat(m)*O.sectorOpacity)+')');c.lineWidth=1/k;
  for(const s of S.sectors){if(!sectorPath(c,s))continue;if(sh.sectorFill){c.fillStyle=rgba(s.color||'#888888',O.sectorFill);c.fill('evenodd');}if(sh.sectorBorders){c.strokeStyle=bc;c.setLineDash([5/k,4/k]);c.stroke();c.setLineDash([]);}}c.restore();});
 if(sh.sectorTint)W(()=>{cutU();c.save();polyPath(D.silh);c.clip();for(const s of S.sectors){if(!s._own)continue;const f=factionById(s._own);if(!f||!f.visible)continue;if(!sectorPath(c,s))continue;c.fillStyle=rgba(f.color,.2);c.fill('evenodd');}c.restore();});
 if(sh.factions)W(()=>{cutU();for(const f of S.factions){if(!f.visible)continue;const t=D.terr[f.id];if(!t)continue;c.beginPath();for(const lp of t.loops){lp.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();}
  c.fillStyle=rgba(f.color,O.terrOpacity);c.fill('evenodd');c.lineJoin='round';c.strokeStyle=rgba(f.color,.22);c.lineWidth=O.terrBorder*4/k;c.stroke();c.strokeStyle=rgba(f.color,.95);c.lineWidth=O.terrBorder/k;c.stroke();}});
 if(sh.fleets&&sh.fleetAreas)W(()=>{drawFleetAreas(c,k);});
 /* --- lanes --- */
 if(sh.lanes&&O.laneLevel>0)W(()=>{c.beginPath();const sy=S.systems;for(const[a,b,l]of D.lanes){if(l>O.laneLevel)continue;c.moveTo(sy[a].x,sy[a].y);c.lineTo(sy[b].x,sy[b].y);}c.strokeStyle=rgba(T.label.length===7?T.label:'#ffffff',.13);c.lineWidth=.8/k;c.stroke();});
 /* --- wormhole links --- */
 if(sh.objects&&sh.wormholeLinks)W(()=>{c.setLineDash([4/k,6/k]);c.strokeStyle='rgba(180,140,255,.45)';c.lineWidth=1/k;c.beginPath();for(const o of S.objects){if(o.kind!=='wormhole'||!o.link||o.id>o.link)continue;const p=S.objects.find(q=>q.id===o.link);if(!p)continue;c.moveTo(o.x,o.y);c.quadraticCurveTo((o.x+p.x)/2+(p.y-o.y)*.15,(o.y+p.y)/2-(p.x-o.x)*.15,p.x,p.y);}c.stroke();c.setLineDash([]);});
 /* --- routes --- */
 const routeMarks=[];
 if(sh.routes)for(const rt of S.routes){const path=routePath(rt),sy=S.systems;if(path.length<2)continue;const sel=SEL&&SEL.type==='route'&&SEL.id===rt.id;
  W(()=>{c.beginPath();c.moveTo(sy[path[0]].x,sy[path[0]].y);for(let i=1;i<path.length-1;i++){const a=sy[path[i]],b=sy[path[i+1]];c.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2);}const l=sy[path[path.length-1]];c.lineTo(l.x,l.y);
   c.lineJoin='round';c.lineCap='round';const w=rt.width;
   if(rt.style==='dashed')c.setLineDash([w*3.2/k,w*2.4/k]);
   if(rt.style==='glow'||sel){c.strokeStyle=rgba(rt.color,sel?.4:.2);c.lineWidth=w*3.4/k;c.stroke();}
   c.strokeStyle=rt.color;c.lineWidth=w/k;c.stroke();c.setLineDash([]);});
  if(rt.showNum||sh.routeNames){const mid=sy[path[Math.floor(path.length/2)]];routeMarks.push({rt,x:X(mid.x),y:Y(mid.y)});}}
 /* --- object icons --- */
 if(sh.objects)for(const o of S.objects){if(['nebula','reflection','planetary','dark','remnant'].includes(o.kind)){if(!ex&&inView(X(o.x),Y(o.y),50))HITL.obj.push({id:o.id,x:X(o.x),y:Y(o.y),r:Math.max(10,o.r*k*.7)});continue;}
  const x=X(o.x),y=Y(o.y);if(!inView(x,y,60))continue;drawObjIcon(c,o,x,y,k,T);{const of=o.owner?factionById(o.owner):null;if(of&&of.visible!==false){const rr=Math.max(11,Math.min(o.r*k*.7,34))+4;c.save();c.strokeStyle=of.color;c.lineWidth=2.2;c.setLineDash([5,3]);c.beginPath();c.arc(x,y,rr,0,TAU);c.stroke();c.setLineDash([]);c.fillStyle=of.color;c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=1;c.beginPath();c.arc(x+rr*.72,y-rr*.72,3.4,0,TAU);c.fill();c.stroke();c.restore();}}if(!ex)HITL.obj.push({id:o.id,x,y,r:Math.max(10,o.r*k*.7)});}
 /* --- systems --- */
 const vis=[];const dm=O.dotMode,sysArr=S.systems;
 if(sh.systems){const base=(.8+.2*Math.min(k,2.5))*O.dotScale;
  for(let i=0;i<sysArr.length;i++){const s=sysArr[i];const x=X(s.x),y=Y(s.y);if(!inView(x,y,20))continue;const d=getD(s),st=STAR[d.stars[0].t];
   let col;if(dm==='faction'){col=ownerColor(s)||'#78839a';}else if(dm==='region')col=regColor(s._reg);else if(dm==='pop')col=s._pop>0?'#ffd36b':'#6f7b92';else col=st.c;
   const r=Math.max(.9,(.9+s._imp*.42)*base*(d.stars[0].t==='BH'?1.1:1));
   c.globalAlpha=s._reg<0?.55:1;
   if(s._imp>2.4){c.fillStyle=rgba(col.length===7?col:'#ffffff',.22);c.beginPath();c.arc(x,y,r*2.4,0,TAU);c.fill();}
   c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
   if(d.stars[0].t==='BH'){c.strokeStyle='#ffa54a';c.lineWidth=.8;c.stroke();}
   if(d.stars.length>1&&k>.9){c.fillStyle=STAR[d.stars[1].t].c;c.beginPath();c.arc(x+r*1.3,y-r*.4,r*.55,0,TAU);c.fill();}
   if(sh.structures&&s._dy){c.strokeStyle='#ffb040';c.lineWidth=1.6;c.beginPath();c.arc(x,y,r+3.4,0,TAU);c.stroke();}
   if(sh.structures&&s._st){c.fillStyle='#5ee0ff';c.fillRect(x+r+1.5,y-r-4.5,3.4,3.4);}
   if(s._cap&&sh.capitals){c.strokeStyle=ownerColor(s)||'#fff';c.lineWidth=1.1;c.beginPath();c.arc(x,y,r+2.6,0,TAU);c.stroke();}
   if(s._fcap&&sh.factionCaps){const fc=factionById(s._fcap);if(fc){const R2=Math.max(9,r+7.5);c.save();c.beginPath();for(let q=0;q<10;q++){const a=-Math.PI/2+q*Math.PI/5,rr=q%2?R2*.45:R2;q?c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr):c.moveTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}c.closePath();c.fillStyle=fc.color;c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=1.6;c.lineJoin='round';c.globalAlpha=1;c.stroke();c.fill();c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=.6;c.stroke();c.restore();}}
   c.globalAlpha=1;vis.push({i,x,y,r,imp:s._imp});if(!ex)HITL.sys.push({i,x,y,r});}}
 /* --- route markers --- */
 for(const m of routeMarks){const rt=m.rt;if(rt.showNum){c.fillStyle='#000';c.strokeStyle=rt.color;c.lineWidth=1.4;c.beginPath();c.arc(m.x,m.y,8.5*Math.min(1.3,Math.max(.9,ls)),0,TAU);c.fill();c.stroke();c.fillStyle='#fff';c.font=`700 ${10.5*ls}px ${fam}`;c.textAlign='center';c.textBaseline='middle';c.fillText(rt.num,m.x,m.y+.5);c.textAlign='left';c.textBaseline='alphabetic';}}
 if(sh.fleets)drawFleets(c,{X,Y,k,ls,vw,vh,ex,HITL});
 /* --- labels (collision managed) --- */
 const col=new Coll();const forceBox=(x0,y0,x1,y1)=>col.add([x0|0,y0|0,x1|0,y1|0]);
 // region tags
 if(sh.regionLabels){const fs=11.5*ls;c.font=`600 ${fs}px ${fam}`;spacing(.6);
  const draw=(label,x,y,id,kind,color)=>{const t=label.toUpperCase(),w=c.measureText(t).width+14,h=fs+8;if(!inView(x,y,w))return;const x0=x-w/2,y0=y-h/2;c.fillStyle=T.tagBg;c.strokeStyle=T.tagFg;c.lineWidth=1;c.beginPath();c.roundRect(x0,y0,w,h,4);c.fill();c.globalAlpha=.85;c.stroke();c.globalAlpha=1;
   c.fillStyle=T.tagFg;c.textBaseline='middle';c.fillText(t,x0+7,y0+h/2+.5);c.textBaseline='alphabetic';forceBox(x0,y0,x0+w,y0+h);if(!ex)HITL.lab.push({kind,id,x0,y0,x1:x0+w,y1:y0+h,cx:x,cy:y});};
  S.regions.forEach((rg,i)=>{let p=rg.labelPos;if(!p){const off=(i-(S.regions.length-1)/2)*.28,th=i%2?-off:Math.PI+off;const rin=i?samp(D.rb[i-1],th):0,rout=samp(D.rb[i],th);p=[Math.cos(th)*(rin+rout)/2,Math.sin(th)*(rin+rout)/2];}draw(rg.name,X(p[0]),Y(p[1]),i,'region');});
  if(sh.unknown&&S.unknown.enabled){let p=S.unknown.labelPos;if(!p&&D.uc){const th=Math.atan2(D.uc[1],D.uc[0]),r=Math.min(Math.hypot(D.uc[0],D.uc[1]),samp(D.silh,th)*.8);p=[Math.cos(th)*r,Math.sin(th)*r];}if(!p)p=[0,0];draw(S.unknown.name,X(p[0]),Y(p[1]),'unknown','unknown');}
  spacing(0);}
 // faction names
 if(sh.factions&&sh.factionNames)for(const f of S.factions){if(!f.visible)continue;const t=D.terr[f.id];if(!t||!t.lab)continue;const p=f.labelPos||[t.lab.cx,t.lab.cy],x=X(p[0]),y=Y(p[1]);const fs=clamp(Math.sqrt(t.area)*k*.065,11,40)*ls;if(!inView(x,y,200))continue;
  c.font=`700 ${fs}px ${fam}`;spacing(fs*.12);const s=f.name.toUpperCase(),w=c.measureText(s).width;c.textAlign='left';txt(s,x-w/2,y,mixHex(f.color,'#ffffff',O.theme==='atlas'?0:.6),O.theme==='atlas'?'rgba(240,228,200,.9)':'rgba(0,0,0,.75)',Math.max(2.5,fs*.18));spacing(0);forceBox(x-w/2,y-fs,x+w/2,y+4);if(!ex)HITL.lab.push({kind:'faction',id:f.id,x0:x-w/2,y0:y-fs,x1:x+w/2,y1:y+4,cx:x,cy:y});}
 // sector names
 if(sh.sectorView&&sh.sectorLabels){const fs=clamp(9.5+k*7,10.5,24)*ls;c.font=`500 ${fs}px ${fam}`;spacing(fs*.18);
  S.sectors.forEach((s,i)=>{if(!s._n)return;const p=s.labelPos||[s._cx,s._cy],x=X(p[0]),y=Y(p[1]);if(!inView(x,y,100))return;const t=s.name.toUpperCase(),w=c.measureText(t).width;
   c.globalAlpha=.62;txt(t,x-w/2,y,T.sector,T.outline,Math.max(2,fs*.16));c.globalAlpha=1;forceBox(x-w/2,y-fs,x+w/2,y+3);if(!ex)HITL.lab.push({kind:'sector',id:i,x0:x-w/2,y0:y-fs,x1:x+w/2,y1:y+3,cx:x,cy:y});});spacing(0);}
 // object names
 if(sh.objects&&sh.objectNames){const fs=clamp(7+k*2.6,7.5,12.5)*ls;c.font=`italic 500 ${fs}px ${fam}`;for(const o of S.objects){const x=X(o.x),y=Y(o.y);if(!inView(x,y,80))continue;const off=Math.max(6,Math.min(o.r*k*.55,22))+3;const w=c.measureText(o.name).width;const b=[x+off,y-fs*.2,x+off+w,y+fs*.9];if(col.hit([b[0]|0,b[1]|0,b[2]|0,b[3]|0]))continue;
   const ofc=o.owner?factionById(o.owner):null;const tint=ofc?mixHex(ofc.color,'#ffffff',.3):o.kind==='dark'?'#9fb0cf':mixHex(o.color,'#ffffff',.45);txt(o.name,x+off,y+fs*.45,O.theme==='atlas'?'#3a2a14':tint,T.outline,2.4);col.add([b[0]|0,b[1]|0,b[2]|0,b[3]|0]);}}
 // route names
 if(sh.routes&&sh.routeNames){const fs=10.5*ls;c.font=`600 ${fs}px ${fam}`;for(const m of routeMarks){const w=c.measureText(m.rt.name).width;txt(m.rt.name,m.x+12,m.y+4,'#fff',T.outline,2.6);forceBox(m.x+12,m.y-fs,m.x+12+w,m.y+6);}}
 // system names
 if(sh.systems&&sh.systemNames&&O.sysLabels!=='none'){const fs=clamp(5.6+k*2.9,6.4,12.5)*ls;vis.sort((a,b)=>b.imp-a.imp);let n=0;
  for(const v of vis){const s=sysArr[v.i];const forced=(SEL&&SEL.type==='system'&&SEL.id===v.i)||(s._fcap&&sh.factionCaps);
   if(!forced){if(O.sysLabels==='inhabited'&&!(s._pop>0))continue;if(O.sysLabels==='major'&&!(s._cap||s._imp>2.3))continue;if(s._imp<O.sysLabelMin)continue;}
   const big=s._cap||s._imp>2.6;c.font=`${big?600:400} ${fs*(big?1.12:1)}px ${fam}`;const w=c.measureText(s.name).width,x0=v.x+v.r+2.5,b=[x0|0,(v.y-fs*.55)|0,(x0+w)|0,(v.y+fs*.5)|0];
   if(!forced&&col.hit(b))continue;col.add(b);c.globalAlpha=s._reg<0?.65:1;txt(s.name,x0,v.y+fs*.32,T.label,T.outline,2.3);if(s._fcap&&sh.factionCaps){const fc=factionById(s._fcap),dd=getD(s),pl=fc&&dd.planets[fc.capP];if(fc){const cap=pl?planetName(s,pl):'Capital';c.font=`600 ${fs*.9}px ${fam}`;const cw=c.measureText(cap).width;txt(cap,x0,v.y+fs*1.35,mixHex(fc.color,'#ffffff',.35),T.outline,2.3);col.add([x0|0,(v.y+fs*.6)|0,(x0+cw)|0,(v.y+fs*1.6)|0]);}}c.globalAlpha=1;if(++n>900)break;}}

 if(sh.fleets&&sh.fleetNames)drawFleetNames(c,{col,txt,T,fam,ls,k,ex});
 if(!ex&&window.drawNetPreview)drawNetPreview(c,{X,Y,k,ls,vw,vh});
 /* --- interactive overlays --- */
 if(!ex){HIT=HITL;
  const ring=(x,y,r,color,w)=>{c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();};
  if(SEL){let p=null,r=10;if(SEL.type==='system'){const s=sysArr[SEL.id];if(s)p=[X(s.x),Y(s.y)];}else if(SEL.type==='object'){const o=S.objects.find(q=>q.id===SEL.id);if(o){p=[X(o.x),Y(o.y)];r=Math.max(14,o.r*k*.8);}}
   if(p){ring(p[0],p[1],r+5,'#4cc2ff',1.8);c.setLineDash([3,3]);ring(p[0],p[1],r+10,'rgba(76,194,255,.6)',1);c.setLineDash([]);}}
  if(MSEL)for(const i of MSEL.systems){const s=sysArr[i];if(s)ring(X(s.x),Y(s.y),7,'#5ee0ff',1.5);}
  if(TL.pick&&TL.pick.build){const B=TL.pick,ids=B.rt?[B.rt.from,...B.rt.via,B.rt.to]:(B.start!=null?[B.start]:[]);ids.forEach((v,q)=>{const s=sysArr[v];if(s)ring(X(s.x),Y(s.y),q===0||q===ids.length-1?10:8,'#7dffb0',q===0||q===ids.length-1?2.2:1.5);});}
  if(HOVER&&HOVER.type==='system'&&sysArr[HOVER.id]){const s=sysArr[HOVER.id];ring(X(s.x),Y(s.y),9,TL.pick?'#ffd36b':'rgba(255,255,255,.8)',1.4);}
  if(TL.pick&&SEL===null){}
  if(TL.tool==='brush'&&TL.cursor){const f=factionById(S.activeFaction);ring(TL.cursor[0],TL.cursor[1],TL.brush*k,TL.mode==='erase'?'#ff6b7a':(f?f.color:'#fff'),1.6);}
  if(TL.marq){const m=TL.marq;c.fillStyle='rgba(94,224,255,.12)';c.strokeStyle='#5ee0ff';c.lineWidth=1.4;c.setLineDash([5,4]);c.fillRect(m.a[0],m.a[1],m.b[0]-m.a[0],m.b[1]-m.a[1]);c.strokeRect(m.a[0],m.a[1],m.b[0]-m.a[0],m.b[1]-m.a[1]);c.setLineDash([]);}
  if((LASSO_T.includes(TL.tool)&&TL.lasso.length>1)||(POLY_T.includes(TL.tool)&&TL.poly.length)){const isP=POLY_T.includes(TL.tool),pts=isP?TL.poly:TL.lasso;const f=factionById(S.activeFaction);c.strokeStyle=TL.mode==='erase'?'#ff6b7a':(f?f.color:'#fff');c.fillStyle=rgba(TL.mode==='erase'?'#ff6b7a':(f?f.color:'#ffffff'),.18);c.lineWidth=2;c.setLineDash([6,4]);c.beginPath();pts.forEach((p,i)=>i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1])));
   if(isP&&TL.cursor)c.lineTo(TL.cursor[0],TL.cursor[1]);c.fill();c.stroke();c.setLineDash([]);if(isP)pts.forEach(p=>{c.fillStyle='#fff';c.beginPath();c.arc(X(p[0]),Y(p[1]),3,0,TAU);c.fill();});}
  if((TL.tool==='sector'||TL.tool==='region')&&TL.cursor){const w=s2w(TL.cursor[0],TL.cursor[1]);const f=factionById(S.activeFaction);const colr=TL.mode==='erase'?'#ff6b7a':(f?f.color:'#fff');
   if(TL.tool==='sector'){const si=sectorAtWorld(w[0],w[1]);if(si>=0){W(()=>{if(sectorPath(c,S.sectors[si])){c.fillStyle=rgba(colr,.25);c.fill('evenodd');c.strokeStyle=colr;c.lineWidth=2/k;c.stroke();}});}}
   else{const ri=regionAt(w[0],w[1]);if(ri>=0){W(()=>{c.beginPath();polyPath(D.rb[ri],false);if(ri>0)polyPath(D.rb[ri-1],false);c.fillStyle=rgba(colr,.28);c.fill('evenodd');});}}}
  }

 /* --- HUD: grid letters, frame, title, legend, scale --- */
 if(sh.grid&&sh.gridLabels&&gcw*k>14){c.font=`700 ${clamp(gcw*k*.36,10,20)}px ${fam}`;c.fillStyle=T.gridText;c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<gn;i++){const cx=X(-FRAME/2+(i+.5)*gcw),cy=Y(-FRAME/2+(i+.5)*gcw);if(cx>8&&cx<vw-8){const L=colLetter(i);c.fillText(L,cx,14);c.fillText(L,cx,vh-14);}
   if(cy>8&&cy<vh-8){c.fillText(String(i+1),16,cy);c.fillText(String(i+1),vw-16,cy);}}c.textAlign='left';c.textBaseline='alphabetic';}
 const tfs=clamp(vw*.044,20,76);let ty=22;
 if(sh.title){c.font=`700 ${tfs}px ${fam}`;spacing(tfs*.04);c.fillStyle=T.title;txt(S.name.toUpperCase(),26,ty+tfs*.85,T.title,'rgba(0,0,0,.35)',0);spacing(tfs*.22);c.font=`500 ${tfs*.52}px ${fam}`;c.fillStyle=T.title;c.fillText(S.subtitle||'',28,ty+tfs*.85+tfs*.62);spacing(0);ty+=tfs*1.75;}
 if(sh.tagline&&S.tagline){const q=tfs*.58;c.font=`500 ${q}px ${fam}`;c.fillStyle=T.title;const lines=wrapLines(c,S.tagline,vw*.4);c.textAlign='right';lines.forEach((l,i)=>c.fillText(l,vw-30,24+q*1.05*(i+1)));c.textAlign='left';}
 if(sh.legend&&S.routes.length){const fs=11.5*ls,lh=fs*1.5,rows=S.routes.slice(0,10);c.font=`600 ${fs*1.15}px ${fam}`;let w=c.measureText(S.legendTitle||'Major Trade Routes of the Galaxy').width;c.font=`500 ${fs}px ${fam}`;rows.forEach(r=>{w=Math.max(w,c.measureText(r.name).width+22);});
  const bw=w+26,bh=lh*(rows.length+1.6)+8,x0=26,y0=ty+8;c.fillStyle=T.legendBg;c.strokeStyle=T.legendLine;c.lineWidth=1;c.beginPath();c.roundRect(x0,y0,bw,bh,8);c.fill();c.stroke();
  c.fillStyle=T.title;c.font=`600 ${fs*1.15}px ${fam}`;c.fillText(S.legendTitle||'Major Trade Routes of the Galaxy',x0+13,y0+lh*1.1);c.font=`500 ${fs}px ${fam}`;
  rows.forEach((r,i)=>{const yy=y0+lh*(2.1+i);c.fillStyle='#000';c.strokeStyle=r.color;c.lineWidth=1.2;c.beginPath();c.arc(x0+19,yy-fs*.3,7,0,TAU);c.fill();c.stroke();c.fillStyle='#fff';c.font=`700 ${fs*.85}px ${fam}`;c.textAlign='center';c.fillText(r.num,x0+19,yy-fs*.3+3.3);c.textAlign='left';c.font=`500 ${fs}px ${fam}`;c.fillStyle=T.title;c.fillText(r.name,x0+33,yy);});}
 if(sh.scale){const px=gcw*k;if(px>10&&px<vw){const fs=11.5*ls,label=`1 square equals ${Number(O.lyPerSquare).toLocaleString('en-US')} light-years`;c.font=`500 ${fs}px ${fam}`;const tw=c.measureText(label).width,bw=Math.max(tw,px)+26,bh=fs*1.5+24,x0=26,y0=vh-34-bh-(opt.export?0:50);
  c.fillStyle=T.legendBg;c.strokeStyle=T.legendLine;c.lineWidth=1;c.beginPath();c.roundRect(x0,y0,bw,bh,8);c.fill();c.stroke();
  c.fillStyle=T.title;c.fillText(label,x0+13,y0+fs*1.25);c.strokeStyle=T.title;c.lineWidth=1.2;const by=y0+bh-12;c.beginPath();c.moveTo(x0+13,by-5);c.lineTo(x0+13,by);c.lineTo(x0+13+px,by);c.lineTo(x0+13+px,by-5);c.stroke();}}
 if(sh.mapKey)drawMapKey(c,vw,vh,k,ls,fam,T,sh,O,ex,ty);
 if(sh.credit&&S.credit){c.font=`500 ${10.5*ls}px ${fam}`;c.fillStyle=T.gridText;c.textAlign='right';c.fillText(S.credit,vw-26,vh-14);c.textAlign='left';}
}
const s2w=(sx,sy)=>[(sx-cssW/2)/V.k+V.x,(sy-cssH/2)/V.k+V.y];
const w2s=(x,y)=>[(x-V.x)*V.k+cssW/2,(y-V.y)*V.k+cssH/2];
let needDraw=false;function draw(){if(needDraw)return;needDraw=true;requestAnimationFrame(()=>{needDraw=false;if(S){render(ctx,cssW,cssH,V,dpr,{});NET.view=1;saveSoon();NET.view=0;}});}

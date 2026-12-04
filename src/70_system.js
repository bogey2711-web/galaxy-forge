/* ================= SYSTEM VIEW (orbital diagram + editor) ================= */
const SV={i:-1,sel:null,raf:0,items:[],t:0,info:null,multi:{planets:new Set(),stars:new Set(),belts:new Set()},lassoMode:false,lasso:null};
const SYS=()=>S.systems[SV.i];
const svMultiCount=()=>SV.multi.planets.size+SV.multi.stars.size+SV.multi.belts.size;
function openSystem(i){SV.i=i;SV.sel=null;SV.lassoMode=false;SV.lasso=null;SV.multi={planets:new Set(),stars:new Set(),belts:new Set()};const s=S.systems[i];$('#smName').value=s.name;$('#modal').style.display='flex';svSide();svInfo();cancelAnimationFrame(SV.raf);SV.raf=requestAnimationFrame(svLoop);}
function closeSystem(){$('#modal').style.display='none';cancelAnimationFrame(SV.raf);SV.raf=0;renderInspector();if(TAB==='names')renderPanel();draw();}
function svLoop(ts){if($('#modal').style.display==='none')return;SV.t=ts/1000;const cv=$('#smCanvas'),r=cv.parentElement.getBoundingClientRect(),dp=Math.min(window.devicePixelRatio||1,2);
 if(cv.width!==Math.round(r.width*dp)||cv.height!==Math.round(r.height*dp)){cv.width=Math.round(r.width*dp);cv.height=Math.round(r.height*dp);}svRender(cv.getContext('2d'),r.width,r.height,dp,SV.t,true);SV.raf=requestAnimationFrame(svLoop);}
function svInfo(){const s=SYS();if(!s)return;$('#smSub').textContent=`${regName(s._reg)} · ${S.sectors[s._sec].name} · ${gridCode(s.x,s.y)} · ${s._np} planets · pop ${fmtPop(s._pop)}${s._st||s._dy?` · ${s._st||0} stations, ${s._dy||0} Dyson`:''}`;}
const starR=st=>clamp(7+Math.log10(1+STAR[st.t].r*3)*14,6,36);

/* ---- drawing primitives ---- */
function drawStar(c,x,y,r,st,t){const S0=STAR[st.t];
 if(st.t==='BH'){const g=c.createRadialGradient(x,y,r*.8,x,y,r*4);g.addColorStop(0,'rgba(255,160,60,.35)');g.addColorStop(1,'rgba(255,160,60,0)');c.fillStyle=g;c.fillRect(x-r*4,y-r*4,r*8,r*8);c.save();c.translate(x,y);c.rotate(-.3);c.strokeStyle='#ffb25a';c.lineWidth=r*.35;c.beginPath();c.ellipse(0,0,r*2.4,r*.7,0,0,TAU);c.stroke();c.strokeStyle='rgba(255,230,190,.8)';c.lineWidth=1;c.stroke();c.restore();c.fillStyle='#000';c.beginPath();c.arc(x,y,r*.9,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=1;c.stroke();return;}
 const gr=c.createRadialGradient(x,y,r*.4,x,y,r*3.6);gr.addColorStop(0,rgba(S0.c,.55));gr.addColorStop(1,rgba(S0.c,0));c.fillStyle=gr;c.fillRect(x-r*3.6,y-r*3.6,r*7.2,r*7.2);
 if(st.t==='PU'||st.t==='NS'){c.strokeStyle=rgba(S0.c,.55);c.lineWidth=2;const a=t*(st.t==='PU'?3:.5);c.beginPath();c.moveTo(x-Math.cos(a)*r*9,y-Math.sin(a)*r*9);c.lineTo(x+Math.cos(a)*r*9,y+Math.sin(a)*r*9);c.stroke();}
 const b=c.createRadialGradient(x-r*.25,y-r*.25,r*.1,x,y,r);b.addColorStop(0,'#fff');b.addColorStop(.45,S0.c);b.addColorStop(1,mixHex(S0.c,'#000000',.35));c.fillStyle=b;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();}
function drawDyson(c,x,y,r,dy,t){const R0=r*2.2+8,pct=(dy.pct??100)/100,rr=mkRng(dy.seed||1);
 if(dy.k==='swarm'){const n=Math.round(50+300*pct);c.fillStyle='#ffc45c';for(let i=0;i<n;i++){const L=i%4,ang=i*2.39996+t*(.16+L*.05),ex=R0*(1+.07*L),ey=ex*[.38,.62,.85,1][L],tilt=L*.8+(rr()*.2);const px=Math.cos(ang)*ex,py=Math.sin(ang)*ey;c.fillRect(x+px*Math.cos(tilt)-py*Math.sin(tilt)-.8,y+px*Math.sin(tilt)+py*Math.cos(tilt)-.8,1.7,1.7);}
  c.strokeStyle='rgba(255,196,92,.12)';c.lineWidth=1;for(let L=0;L<4;L++){c.save();c.translate(x,y);c.rotate(L*.8);c.beginPath();c.ellipse(0,0,R0*(1+.07*L),R0*(1+.07*L)*[.38,.62,.85,1][L],0,0,TAU);c.stroke();c.restore();}}
 else if(dy.k==='ring'){const a0=t*.05;c.lineCap='butt';c.strokeStyle='#8a5f22';c.lineWidth=9;c.beginPath();c.arc(x,y,R0,a0,a0+TAU*pct);c.stroke();c.strokeStyle='#e0aa4a';c.lineWidth=5;c.stroke();c.strokeStyle='rgba(60,30,0,.7)';c.lineWidth=1;c.setLineDash([1,6]);c.stroke();c.setLineDash([]);c.strokeStyle='rgba(255,230,160,.9)';c.lineWidth=1;c.beginPath();c.arc(x,y,R0+4.5,a0,a0+TAU*pct);c.stroke();}
 else{const g=c.createRadialGradient(x,y,R0*.55,x,y,R0);g.addColorStop(0,'rgba(60,35,5,.15)');g.addColorStop(1,'rgba(140,90,20,.42)');c.fillStyle=g;c.beginPath();c.arc(x,y,R0,0,TAU);c.fill();c.strokeStyle=`rgba(255,184,74,${.3+.5*pct})`;c.lineWidth=1;
  for(const la of[-60,-30,0,30,60]){const ly=Math.sin(la*RAD)*R0,lr=Math.cos(la*RAD)*R0;c.beginPath();c.ellipse(x,y+ly,lr,lr*.16,0,0,TAU);c.stroke();}
  const rm=mkRng(dy.seed||1);for(let k=0;k<8;k++){const a=k*Math.PI/8+t*.04;if(rm()>Math.pow(pct,.6)+.05)continue;c.beginPath();c.ellipse(x,y,R0*Math.abs(Math.cos(a)),R0,0,0,TAU);c.stroke();}
  c.strokeStyle='#ffb84a';c.lineWidth=1.8;c.beginPath();c.arc(x,y,R0,0,TAU);c.stroke();}
 return R0;}
function drawPlanet(c,x,y,r,p,lx,ly){const P=PT[p.t]||PT.barren,c1=mixHex(P.c1,P.c2,p.v*.5),c2=P.c2;
 if(p.ring){c.save();c.translate(x,y);c.rotate(-.35);c.strokeStyle='rgba(220,200,160,.55)';c.lineWidth=Math.max(2,r*.3);c.beginPath();c.ellipse(0,0,r*1.9,r*.5,0,Math.PI,TAU);c.stroke();c.restore();}
 c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();const d=Math.hypot(lx,ly)||1,ux=lx/d,uy=ly/d;const g=c.createRadialGradient(x+ux*r*.5,y+uy*r*.5,r*.1,x+ux*r*.3,y+uy*r*.3,r*1.5);g.addColorStop(0,c1);g.addColorStop(.55,c2);g.addColorStop(1,'#05070c');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 if(p.t==='gas'||p.t==='icegiant'){for(let i=-3;i<=3;i++){c.fillStyle=i%2?'#ffffff':'#000000';c.globalAlpha=.12;c.fillRect(x-r,y+i*r*.26-r*.07,r*2,r*.14);}c.globalAlpha=1;}
 if(p.t==='ecum'||p.pop>0){c.fillStyle='rgba(255,226,140,.9)';const rr=mkRng(Math.floor(p.v*1e4)+7);for(let i=0;i<(p.t==='ecum'?14:5);i++){const a=rr()*TAU,dd=Math.sqrt(rr())*r*.8;const px=x+Math.cos(a)*dd,py=y+Math.sin(a)*dd;if((px-x)*ux+(py-y)*uy<0)c.fillRect(px,py,1.3,1.3);}}
 c.restore();
 if(['terran','ocean','jungle','toxic','tundra'].includes(p.t)){c.strokeStyle=p.t==='toxic'?'rgba(210,230,90,.35)':'rgba(130,190,255,.4)';c.lineWidth=1.6;c.beginPath();c.arc(x,y,r+1.2,0,TAU);c.stroke();}
 if(p.ring){c.save();c.translate(x,y);c.rotate(-.35);c.strokeStyle='rgba(235,215,170,.8)';c.lineWidth=Math.max(2,r*.3);c.beginPath();c.ellipse(0,0,r*1.9,r*.5,0,0,Math.PI);c.stroke();c.restore();}}
function drawStructStation(c,x,y,a){c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#4c82e0';c.fillRect(-9,-1.2,5,2.4);c.fillRect(4,-1.2,5,2.4);c.fillStyle='#d9e0ec';c.fillRect(-3.2,-2.3,6.4,4.6);c.fillStyle='#ffd36b';c.fillRect(-.8,-.8,1.6,1.6);c.restore();}
function drawRingHalf(c,x,y,rx,back){c.save();c.translate(x,y);c.rotate(-.5);c.strokeStyle=back?'rgba(140,160,190,.6)':'rgba(220,229,242,.97)';c.lineWidth=back?2:3;c.beginPath();c.ellipse(0,0,rx,rx*.32,0,back?Math.PI:0,back?TAU:Math.PI);c.stroke();
 if(!back){c.setLineDash([1.5,4]);c.strokeStyle='#ffe28a';c.lineWidth=1;c.beginPath();c.ellipse(0,0,rx,rx*.32,0,0,Math.PI);c.stroke();c.setLineDash([]);}c.restore();}
function drawMesh(c,x,y,R,t,seed){const r=mkRng(seed||1),N=9,pts=[];for(let i=0;i<N;i++){const a=i*TAU/N+t*.07+r()*.4,rr=R*(.8+r()*.35);pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr*.88]);}
 c.strokeStyle='rgba(120,220,255,.6)';c.lineWidth=.8;c.beginPath();for(let i=0;i<N;i++){c.moveTo(pts[i][0],pts[i][1]);c.lineTo(pts[(i+1)%N][0],pts[(i+1)%N][1]);c.moveTo(pts[i][0],pts[i][1]);c.lineTo(pts[(i+3)%N][0],pts[(i+3)%N][1]);}c.stroke();
 c.fillStyle='#c4f4ff';for(const p of pts)c.fillRect(p[0]-1.6,p[1]-1.6,3.2,3.2);}
function drawMega(c,x,y,r,t){c.save();c.translate(x,y);c.rotate(t*.25);c.strokeStyle='#cfd8e6';c.lineWidth=2.4;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.lineWidth=1.2;c.beginPath();for(let i=0;i<6;i++){c.moveTo(0,0);c.lineTo(Math.cos(i*TAU/6)*r,Math.sin(i*TAU/6)*r);}c.stroke();
 c.fillStyle='#8aa0c0';c.beginPath();c.arc(0,0,r*.35,0,TAU);c.fill();c.fillStyle='#ffe28a';for(let i=0;i<14;i++)c.fillRect(Math.cos(i*TAU/14)*r-.7,Math.sin(i*TAU/14)*r-.7,1.4,1.4);c.restore();}
function drawHollowMoon(c,x,y,r,mo){const MP=PT[mo.t]||PT.barren;c.fillStyle=mixHex(MP.c1,MP.c2,.4);c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.fillStyle='#05070c';c.beginPath();c.ellipse(x,y,r*.6,r*.34,.4,0,TAU);c.fill();c.strokeStyle='#6fe3ff';c.lineWidth=1;c.setLineDash([1.2,2]);c.beginPath();c.arc(x,y,r+1.6,0,TAU);c.stroke();c.setLineDash([]);c.fillStyle='#ffe28a';c.fillRect(x-r*.3,y-.6,1.4,1.4);c.fillRect(x+r*.1,y+r*.1,1.4,1.4);}
function drawAstMega(c,x,y,t){c.save();c.translate(x,y);c.fillStyle='#8c857a';c.beginPath();for(let i=0;i<7;i++){const a=i*TAU/7,rr=5+((i*37)%5)*.7;i?c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):c.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);}c.closePath();c.fill();c.strokeStyle='#6fe3ff';c.lineWidth=1.1;c.beginPath();c.arc(0,0,8,0,TAU);c.stroke();c.fillStyle='#ffe28a';c.fillRect(-1,-1,2,2);c.restore();}
function drawField(c,cx,cy,R,wide,kind,seed,rot,count){const r=mkRng(seed||1),col={belt:'#9a9387',debris:'#c0aa90',kuiper:'#a9cfe6',dust:'#8fa0c8',wreck:'#a8b0bc',ring:'#e8e2cf'}[kind]||'#999';
 for(let j=0;j<count;j++){const a=r()*TAU+rot,rr=R+(r()+r()-1)*wide,x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;if(kind==='dust'){c.fillStyle=rgba(col,.08);c.beginPath();c.arc(x,y,3+r()*5,0,TAU);c.fill();}else{c.fillStyle=col;c.globalAlpha=.4+r()*.6;const sz=kind==='debris'?1+r()*2.2:.7+r()*1.1;c.fillRect(x,y,sz,sz);}}c.globalAlpha=1;
 if(kind==='wreck'){c.fillStyle='#fff';for(let j=0;j<5;j++){const a=r()*TAU+rot,rr=R+(r()-.5)*wide;c.fillRect(cx+Math.cos(a)*rr-1.2,cy+Math.sin(a)*rr-1.2,2.4,2.4);}}}

/* ---- main renderer ---- */
function svRender(c,W,H,pr,t,live){const s=SYS();if(!s)return;const d=getD(s);c.setTransform(pr,0,0,pr,0,0);c.fillStyle='#02040a';c.fillRect(0,0,W,H);
 const bg=c.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H)*.65);bg.addColorStop(0,'#0c1830');bg.addColorStop(1,'#02040a');c.fillStyle=bg;c.fillRect(0,0,W,H);
 const rs=mkRng(s.seed);for(let i=0;i<220;i++){c.globalAlpha=rs.range(.15,.8);c.fillStyle='#cfe0ff';c.fillRect(rs()*W,rs()*H,rs()<.9?1:1.8,rs()<.9?1:1.8);}c.globalAlpha=1;
 const capH=live?0:70,cx=W/2,cy=(H+capH)/2,maxR=Math.min(W,H-capH)/2-36;const items=[];const font=(px,w)=>`${w||400} ${px}px system-ui,sans-serif`;
 const n=d.stars.length,sr=d.stars.map(starR),ext=d.stars.map((st,i)=>st.dyson?sr[i]*2.2+10:sr[i]);let inner=ext[0]+38;
 const sp=[];if(n===1)sp.push([cx,cy]);else{const sep=ext[0]+ext[1]+18,a=t*.35,m0=ext[1]/(ext[0]+ext[1]);sp.push([cx+Math.cos(a)*sep*m0,cy+Math.sin(a)*sep*m0]);sp.push([cx-Math.cos(a)*sep*(1-m0),cy-Math.sin(a)*sep*(1-m0)]);inner=sep+Math.max(ext[0],ext[1])+30;}
 if(n>=3){const a=t*.05+1;sp.push([cx+Math.cos(a)*maxR*.97,cy+Math.sin(a)*maxR*.97]);}
 const orb=[...d.planets.map((p,pi)=>({k:'p',a:p.a,p,pi})),...d.belts.map((b,bi)=>({k:'b',a:b.a,b,bi})),...(d.megas||[]).map((m,mi)=>({k:'m',a:m.a,m,mi}))].sort((x,y)=>x.a-y.a);
 const step=Math.min(86,(maxR*(n>=3?.93:1)-inner)/Math.max(orb.length,1));
 c.strokeStyle='rgba(150,180,230,.13)';c.lineWidth=1;orb.forEach((o,i)=>{c.beginPath();c.arc(cx,cy,inner+step*(i+.5),0,TAU);c.stroke();});
 const lbl=(txt,x,y,col)=>{c.fillStyle=col||'rgba(200,215,240,.8)';c.font=font(11);c.textAlign='center';c.fillText(txt,x,y);};
 // belts + asteroid stations
 orb.forEach((o,i)=>{if(o.k!=='b')return;const R0=inner+step*(i+.5),b=o.b,rot=t*.02/(1+i*.3),wide=step*(b.t==='ring'?.12:.3);
  drawField(c,cx,cy,R0,wide,b.t,b.seed,rot,{belt:300,debris:140,kuiper:260,dust:110,wreck:160,ring:240}[b.t]||200);
  items.push({k:'belt',ref:b,key:'b'+o.bi,cx,cy,ring:R0,w:Math.max(10,wide*1.1)});
  (b.megas||[]).forEach((m,mi)=>{const a=((m.seed||1)*.618%1)*TAU+rot*3,x=cx+Math.cos(a)*R0,y=cy+Math.sin(a)*R0;drawAstMega(c,x,y,t);items.push({k:'astmega',ref:m,key:'b'+o.bi,x,y,r:11});lbl(megaNameAst(s,beltName(s,b),b.megas,m),x,y-13,'#9fe8ff');});
  const la=-Math.PI/2-.6;c.fillStyle='rgba(200,215,240,.75)';c.font=font(11);c.textAlign='left';c.fillText(beltName(s,b),cx+Math.cos(la)*R0+6,cy+Math.sin(la)*R0);});
 // star-orbit mega stations
 orb.forEach((o,i)=>{if(o.k!=='m')return;const R0=inner+step*(i+.5),a=((o.m.seed||1)*.618%1)*TAU+t*.12/(1+i*.3),x=cx+Math.cos(a)*R0,y=cy+Math.sin(a)*R0;drawMega(c,x,y,11,t);items.push({k:'smega',ref:o.m,key:'m'+o.mi,x,y,r:15});lbl(megaNameStar(s,o.m),x,y+25);});
 // stars + Dyson structures
 d.stars.forEach((st,i)=>{drawStar(c,sp[i][0],sp[i][1],sr[i],st,t);items.push({k:'star',ref:st,i,key:'star'+i,x:sp[i][0],y:sp[i][1],r:sr[i]+6});
  if(st.dyson){const R0=drawDyson(c,sp[i][0],sp[i][1],sr[i],st.dyson,t);items.push({k:'dyson',ref:st,i,key:'star'+i,cx:sp[i][0],cy:sp[i][1],ring:R0,w:8});lbl(dysonName(s,i),sp[i][0],sp[i][1]+R0+14,'#ffcf80');}
  else lbl(starLabel(s,i),sp[i][0],sp[i][1]+sr[i]+(i?14:16),'rgba(255,255,255,.8)');});
 // planets with their satellites
 orb.forEach((o,i)=>{if(o.k!=='p')return;const p=o.p,R0=inner+step*(i+.5),a=(p.v*TAU+o.pi*1.7)+t*.5/Math.pow(1+i*.6,1.4),x=cx+Math.cos(a)*R0,y=cy+Math.sin(a)*R0,key='p'+o.pi;
  const pr2=p.t==='gas'?clamp(10+p.sz*.55,12,20):p.t==='icegiant'?clamp(8+p.sz,9,13):p.t==='dwarf'?3:clamp(4.2+p.sz*3,4.5,10.5);
  const stn=p.stations||[],pms=p.megas||[],fl=p.fields||[];let rr=pr2+7;const lay={rings:[],structs:[],pm:[],moons:[],mesh:[],fields:[]};
  stn.filter(q=>q.k==='ring').forEach(q=>{lay.rings.push({q,R:rr});rr+=7;});rr+=2;stn.filter(q=>q.k==='structure').forEach(q=>{lay.structs.push({q,R:rr});rr+=6;});
  pms.forEach(m=>{lay.pm.push({m,R:rr+8});rr+=19;});p.moons.forEach((m,j)=>lay.moons.push({m,j,R:rr+4+j*6}));if(p.moons.length)rr+=4+p.moons.length*6;
  stn.filter(q=>q.k==='mesh').forEach(q=>{lay.mesh.push({q,R:rr+12});rr+=26;});fl.forEach(f=>{lay.fields.push({f,R:rr+6});rr+=13;});
  lay.fields.forEach(({f,R:fr},fi)=>{drawField(c,x,y,fr,4,f.t,f.seed,t*.3*(fi%2?-1:1),f.t==='belt'||f.t==='ring'?80:f.t==='dust'?30:44);items.push({k:'pfield',ref:f,p,key,cx:x,cy:y,ring:fr,w:6});
   (f.megas||[]).forEach(m=>{const aa=((m.seed||1)*.618%1)*TAU+t*.3*(fi%2?-1:1),mx=x+Math.cos(aa)*fr,my=y+Math.sin(aa)*fr;drawAstMega(c,mx,my,t);items.push({k:'astmega',ref:m,key,x:mx,y:my,r:10});lbl(megaNameAst(s,fieldNameP(s,p,f),f.megas,m),mx,my-12,'#9fe8ff');});});
  lay.rings.forEach(({R:rx})=>drawRingHalf(c,x,y,rx,true));
  drawPlanet(c,x,y,pr2,p,cx-x,cy-y);items.push({k:'planet',ref:p,key,x,y,r:pr2+7});
  lay.rings.forEach(({q,R:rx})=>{drawRingHalf(c,x,y,rx,false);items.push({k:'station',ref:q,p,key,cx:x,cy:y,ring:rx,w:5});});
  if(p.pop>0){c.fillStyle='#ffe28c';c.beginPath();c.arc(x+pr2*.9,y-pr2*.9,2.3,0,TAU);c.fill();}
  lay.moons.forEach(({m,j,R:mr})=>{const ma=t*(1.4+j*.25)+j*2.1+p.v*5,mx=x+Math.cos(ma)*mr,my=y+Math.sin(ma)*mr;c.strokeStyle='rgba(180,200,240,.12)';c.beginPath();c.arc(x,y,mr,0,TAU);c.stroke();
   if(m.mega){drawHollowMoon(c,mx,my,4.4,m);items.push({k:'moonmega',ref:m,p,key,x:mx,y:my,r:8});}else{const MP=PT[m.t]||PT.barren;c.fillStyle=mixHex(MP.c1,MP.c2,.3);c.beginPath();c.arc(mx,my,m.pop>0?2.6:2.1,0,TAU);c.fill();if(m.pop>0){c.strokeStyle='#ffe28c';c.lineWidth=.8;c.stroke();}items.push({k:'moon',ref:m,p,key,x:mx,y:my,r:6});}});
  lay.structs.forEach(({q,R:sr2},si)=>{const sa=t*(.9+si*.2)+(q.seed||1),sx=x+Math.cos(sa)*sr2,sy=y+Math.sin(sa)*sr2;drawStructStation(c,sx,sy,sa+Math.PI/2);items.push({k:'station',ref:q,p,key,x:sx,y:sy,r:9});});
  lay.pm.forEach(({m,R:mr},mi)=>{const ma=t*(.55+mi*.1)+(m.seed||1),mx=x+Math.cos(ma)*mr,my=y+Math.sin(ma)*mr;drawMega(c,mx,my,8,t);items.push({k:'pmega',ref:m,p,key,x:mx,y:my,r:12});});
  lay.mesh.forEach(({q,R:mr})=>{drawMesh(c,x,y,mr,t,q.seed);items.push({k:'station',ref:q,p,key,cx:x,cy:y,ring:mr,w:7});});
  lbl(planetName(s,p),x,y+rr+13,'rgba(235,242,255,.9)');});
 c.textAlign='left';
 if(live){SV.items=items;const same=(a,b)=>a&&b&&a.k===b.k&&a.ref===b.ref;const ring=(it,col,dash,w2)=>{c.strokeStyle=col;c.lineWidth=w2||1.6;c.setLineDash(dash||[]);c.beginPath();if(it.ring!==undefined)c.arc(it.cx,it.cy,it.ring,0,TAU);else c.arc(it.x,it.y,it.r+3,0,TAU);c.stroke();c.setLineDash([]);};
  const mp=SV.multi;for(const it of items){if((it.k==='planet'&&mp.planets.has(it.ref))||(it.k==='star'&&mp.stars.has(it.i))||(it.k==='belt'&&mp.belts.has(it.ref)))ring(it,'#5ee0ff',[],2);}
  const sel=SV.sel&&items.find(q=>same(q,SV.sel));if(sel)ring(sel,'#4cc2ff',[4,3]);
  if(SV.lasso&&SV.lasso.length>1){c.strokeStyle='#5ee0ff';c.fillStyle='rgba(94,224,255,.12)';c.lineWidth=1.6;c.setLineDash([6,4]);c.beginPath();SV.lasso.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.fill();c.stroke();c.setLineDash([]);}
  c.fillStyle='rgba(150,170,200,.5)';c.font=font(11);c.fillText(SV.lassoMode?'Draw a loop around the planets, stars or belts you want to edit together…':'Orbits not to scale · click a body to edit it',14,H-14);}
 else{c.fillStyle='#fff';c.font=`700 ${Math.round(W*.032)}px "${S.opt.font}",sans-serif`;c.fillText(s.name.toUpperCase(),28,48);c.font=`500 ${Math.round(W*.014)}px "${S.opt.font}",sans-serif`;c.fillStyle='rgba(200,215,240,.85)';
  c.fillText(`${d.stars.map(x=>STAR[x.t].n).join(' + ')}  ·  ${regName(s._reg)}  ·  ${S.sectors[s._sec].name}  ·  grid ${gridCode(s.x,s.y)}  ·  pop ${fmtPop(s._pop)}`,28,72);c.fillStyle='rgba(150,170,200,.6)';c.font=`500 ${Math.round(W*.011)}px "${S.opt.font}",sans-serif`;c.fillText(S.name+' — system chart',28,H-18);}}

/* ---- canvas interaction ---- */
const smC=$('#smCanvas');
function svFinishLasso(){const pts=SV.lasso;SV.lasso=null;SV.lassoMode=false;if(!pts||pts.length<3){svSide();return;}const d=getD(SYS());SV.multi={planets:new Set(),stars:new Set(),belts:new Set()};
 for(const it of SV.items){if(it.k==='planet'&&pip(pts,it.x,it.y))SV.multi.planets.add(it.ref);else if(it.k==='star'&&pip(pts,it.x,it.y))SV.multi.stars.add(d.stars.indexOf(it.ref));else if(it.k==='belt'){let k=0;for(let a=0;a<12;a++)if(pip(pts,it.cx+Math.cos(a*TAU/12)*it.ring,it.cy+Math.sin(a*TAU/12)*it.ring))k++;if(k>=4)SV.multi.belts.add(it.ref);}}svSide();}
smC.addEventListener('pointerdown',e=>{const r=smC.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 if(SV.lassoMode){SV.lasso=[[x,y]];smC.setPointerCapture(e.pointerId);return;}
 let best=null,bd=1e9;for(const it of SV.items){let dd;if(it.ring!==undefined){dd=Math.abs(Math.hypot(x-it.cx,y-it.cy)-it.ring)-it.w;if(dd>0)continue;dd+=30;}else{dd=Math.hypot(x-it.x,y-it.y);if(dd>it.r+4)continue;}if(dd<bd){bd=dd;best=it;}}
 SV.sel=best?{k:best.k,ref:best.ref,key:best.key}:null;svHighlight();});
smC.addEventListener('pointermove',e=>{if(!SV.lasso)return;const r=smC.getBoundingClientRect();SV.lasso.push([e.clientX-r.left,e.clientY-r.top]);});
smC.addEventListener('pointerup',()=>{if(SV.lasso)svFinishLasso();});
function svHighlight(){document.querySelectorAll('#smSide .grp').forEach(g=>g.classList.remove('sel'));const sel=SV.sel;if(!sel||!sel.key)return;const g=document.querySelector(`#smSide [data-key="${sel.key}"]`);if(g){g.classList.add('sel');g.scrollIntoView({block:'nearest',behavior:'smooth'});}}
$('#smName').addEventListener('input',e=>{const s=SYS();if(s){s.name=e.target.value;draw();saveSoon();}});
$('#smClose').addEventListener('click',closeSystem);
$('#smPng').addEventListener('click',async()=>{const W=2000,H=1300,cv=document.createElement('canvas');cv.width=W;cv.height=H;await document.fonts.load(`700 20px "${S.opt.font}"`);svRender(cv.getContext('2d'),W,H,1,SV.t,false);const blob=await new Promise(r=>cv.toBlob(r,'image/png'));await saveBlob(blob,`${slug(SYS().name)}-system.png`,true);});
$('#modal').addEventListener('pointerdown',e=>{if(e.target.id==='modal')closeSystem();});

/* ---- side editor ---- */
function svSide(){const side=$('#smSide'),keepScroll=side.scrollTop;side.innerHTML='';const s=SYS(),d=getD(s);
 const ed=fn=>{markEdited(s);fn();sysStats(s);svInfo();draw();saveSoon();};const redo=()=>{svSide();side.scrollTop=keepScroll;};
 const num=(val,step,min,on)=>h('input',{type:'number',value:val,step,min,onchange:e=>on(+e.target.value)});
 const typeSel=(tbl,cur,on)=>h('select',{onchange:e=>on(e.target.value)},Object.entries(tbl).map(([k,v])=>h('option',{value:k,selected:k===cur},v.n||v)));
 const H3=t=>h('h3',{class:'mut',style:'margin:14px 0 4px;font-size:11px;letter-spacing:.08em;text-transform:uppercase'},t);
 const nameRow=(obj,ph,key)=>h('input',{type:'text',value:obj[key||'name']||'',placeholder:ph,oninput:e=>ed(()=>{obj[key||'name']=e.target.value||undefined;})});
 const adder=(tbl,label,fn)=>{let v=Object.keys(tbl)[0];const sel=h('select',{onchange:e=>{v=e.target.value;}},Object.entries(tbl).map(([k,x])=>h('option',{value:k},x.n||x)));return h('div',{class:'row'},sel,btn(label,()=>{ed(()=>fn(v));redo();},'sm'));};
 // multi-select tools
 const mc=svMultiCount();
 side.append(h('div',{class:'note'},'Every name is editable — leave a field blank to use the automatic name. Click a body in the diagram to jump to it. Stations and megastructures are only ever added by you.'),
  h('div',{class:'btns'},btn(SV.lassoMode?'Cancel selecting':'⬚ Select several (draw around)',()=>{SV.lassoMode=!SV.lassoMode;SV.lasso=null;redo();},'sm'+(SV.lassoMode?' on':'')),btn('Select all planets',()=>{SV.multi={planets:new Set(d.planets),stars:new Set(),belts:new Set()};redo();},'sm'),mc?btn('Clear selection',()=>{SV.multi={planets:new Set(),stars:new Set(),belts:new Set()};redo();},'sm'):null));
 if(mc){side.append(h('div',{class:'note'},`Selected: ${SV.multi.planets.size} planets, ${SV.multi.stars.size} stars, ${SV.multi.belts.size} belts`),bulkPanel(()=>({sv:true,s,planets:[...SV.multi.planets].filter(p=>d.planets.includes(p)),stars:[...SV.multi.stars],belts:[...SV.multi.belts].filter(b=>d.belts.includes(b))}),()=>{svSide();side.scrollTop=keepScroll;}));}
 // stars
 side.append(H3('Stars & Dyson structures'));
 d.stars.forEach((st,i)=>{const dy=st.dyson;side.append(h('div',{class:'grp','data-key':'star'+i},h('div',{class:'row'},nameRow(st,starLabel(s,i)),typeSel(STAR,st.t,v=>{ed(()=>{st.t=v;});}),d.stars.length>1?btn('✕',()=>{ed(()=>d.stars.splice(i,1));redo();},'sm dng'):null),
   h('div',{class:'row'},h('span',{class:'mut'},'Dyson'),h('select',{onchange:e=>{const v=e.target.value;ed(()=>{if(!v)delete st.dyson;else if(st.dyson)st.dyson.k=v;else addDyson(s,i,v,100);});redo();}},h('option',{value:''},'none'),Object.entries(DYSON_K).map(([k,l])=>h('option',{value:k,selected:dy&&dy.k===k},l))),
    dy?h('span',{class:'mut'},'done %'):null,dy?num(dy.pct??100,5,5,v=>ed(()=>{dy.pct=clamp(v,5,100);})):null),dy?h('div',{class:'row'},nameRow(dy,dysonName(s,i))):null));});
 if(d.stars.length<3)side.append(btn('+ Star',()=>{ed(()=>d.stars.push({t:'M'}));redo();},'sm'));
 // planets
 side.append(H3('Planets, moons & orbital structures'));
 d.planets.forEach((p,pi)=>{const g=h('div',{class:'grp','data-key':'p'+pi});
  g.append(h('div',{class:'row'},nameRow(p,planetName(s,p)),typeSel(PT,p.t,v=>{ed(()=>{p.t=v;});}),btn('✕',()=>{ed(()=>d.planets.splice(pi,1));redo();},'sm dng')),
   h('div',{class:'row'},h('span',{class:'mut'},'Orbit'),num(p.a,.05,.01,v=>{ed(()=>{p.a=Math.max(.01,v);});redo();}),h('span',{class:'mut'},'Pop (M)'),num(p.pop||0,.1,0,v=>{ed(()=>{p.pop=Math.max(0,v);});}),h('label',{class:'chk',style:'margin:0'},h('input',{type:'checkbox',checked:!!p.ring,onchange:e=>ed(()=>{p.ring=e.target.checked;})}),'ring')));
  p.moons.forEach((m,mi)=>{g.append(h('div',{class:'row',style:'padding-left:14px'},h('span',{class:'mut'},'☾'),nameRow(m,moonName(s,p,m)),typeSel(PT,m.t,v=>{ed(()=>{m.t=v;});}),num(m.pop||0,.1,0,v=>ed(()=>{m.pop=Math.max(0,v);})),btn('✕',()=>{ed(()=>p.moons.splice(mi,1));redo();},'sm dng')),
   h('div',{class:'row',style:'padding-left:30px'},h('label',{class:'chk',style:'margin:0'},h('input',{type:'checkbox',checked:!!m.mega,onchange:e=>{ed(()=>{if(e.target.checked)m.mega={};else delete m.mega;});redo();}}),'hollowed-out moon megastation'),m.mega?nameRow(m.mega,megaNameMoon(s,p,m)):null));});
  (p.stations||[]).forEach((q,qi)=>g.append(h('div',{class:'row',style:'padding-left:10px'},h('span',{class:'mut'},'🛰'),nameRow(q,stationName(s,p,q)),typeSel(STATION_K,q.k,v=>{ed(()=>{q.k=v;});}),btn('✕',()=>{ed(()=>p.stations.splice(qi,1));redo();},'sm dng'))));
  (p.megas||[]).forEach((m,mi)=>g.append(h('div',{class:'row',style:'padding-left:10px'},h('span',{class:'mut'},'⬢'),nameRow(m,megaNamePlanet(s,p,m)),h('span',{class:'mut'},'mega station'),btn('✕',()=>{ed(()=>p.megas.splice(mi,1));redo();},'sm dng'))));
  (p.fields||[]).forEach((f,fi)=>{g.append(h('div',{class:'row',style:'padding-left:10px'},h('span',{class:'mut'},'◌'),nameRow(f,fieldNameP(s,p,f)),typeSel(FIELD_OPTS,f.t,v=>{ed(()=>{f.t=v;});}),btn('✕',()=>{ed(()=>p.fields.splice(fi,1));redo();},'sm dng')),
   h('div',{class:'row',style:'padding-left:26px'},btn('+ asteroid station',()=>{ed(()=>(f.megas=f.megas||[]).push({seed:rsd()}));redo();},'sm')));
   (f.megas||[]).forEach((m,mi)=>g.append(h('div',{class:'row',style:'padding-left:30px'},h('span',{class:'mut'},'⬢'),nameRow(m,megaNameAst(s,fieldNameP(s,p,f),f.megas,m)),btn('✕',()=>{ed(()=>f.megas.splice(mi,1));redo();},'sm dng'))));});
  g.append(adder(STATION_K,'+ Station',v=>addStation(p,v)),adder(FIELD_OPTS,'+ Around planet',v=>addPField(p,v)),
   h('div',{class:'btns'},btn('+ Moon',()=>{ed(()=>newMoon(p));redo();},'sm'),btn('+ Mega station',()=>{ed(()=>addPMega(p));redo();},'sm'),btn('+ Hollow a moon',()=>{ed(()=>addMoonMega(p));redo();},'sm')));side.append(g);});
 side.append(h('div',{class:'btns'},btn('+ Planet',()=>{ed(()=>newPlanet(d));redo();},'sm')));
 // star orbit
 side.append(H3('In orbit of the star'));
 d.belts.forEach((b,bi)=>{side.append(h('div',{class:'grp','data-key':'b'+bi},h('div',{class:'row'},nameRow(b,beltName(s,b)),typeSel(Object.assign({},BELT_KINDS),b.t,v=>{ed(()=>{b.t=v;});}),btn('✕',()=>{ed(()=>d.belts.splice(bi,1));redo();},'sm dng')),
   h('div',{class:'row'},h('span',{class:'mut'},'Orbit'),num(b.a,.05,.01,v=>ed(()=>{b.a=Math.max(.01,v);})),btn('+ asteroid station',()=>{ed(()=>(b.megas=b.megas||[]).push({seed:rsd()}));redo();},'sm')),
   (b.megas||[]).map((m,mi)=>h('div',{class:'row',style:'padding-left:14px'},h('span',{class:'mut'},'⬢'),nameRow(m,megaNameAst(s,beltName(s,b),b.megas,m)),btn('✕',()=>{ed(()=>b.megas.splice(mi,1));redo();},'sm dng')))));});
 (d.megas||[]).forEach((m,mi)=>side.append(h('div',{class:'grp','data-key':'m'+mi},h('div',{class:'row'},h('span',{class:'mut'},'⬢'),nameRow(m,megaNameStar(s,m)),h('span',{class:'mut'},'orbit'),num(m.a,.05,.01,v=>ed(()=>{m.a=Math.max(.01,v);})),btn('✕',()=>{ed(()=>d.megas.splice(mi,1));redo();},'sm dng')))));
 side.append(adder(FIELD_OPTS,'+ Belt / field',v=>addSField(d,v)),h('div',{class:'btns'},btn('+ Mega station (purpose-built)',()=>{ed(()=>addSMega(d));redo();},'sm'),btn('+ Asteroid station',()=>{ed(()=>addAstMega(d));redo();},'sm')));
 side.append(H3('Notes'),
  h('label',{class:'ctl'},h('span',{class:'lbl'},'Features (comma separated)'),h('input',{type:'text',value:d.feats.join(', '),oninput:e=>ed(()=>{d.feats=e.target.value.split(',').map(x=>x.trim()).filter(Boolean);})})),
  h('textarea',{rows:3,placeholder:'Lore, history, notes…',oninput:e=>ed(()=>{d.notes=e.target.value;})},d.notes||''),
  h('div',{class:'btns'},btn('🎲 Re-roll this system (clears everything you added)',()=>{s.seed=Math.floor(Math.random()*4e9);delete s.d;s._d=null;getD(s);sysStats(s);SV.sel=null;SV.multi={planets:new Set(),stars:new Set(),belts:new Set()};svSide();svInfo();draw();saveSoon();})));
 side.scrollTop=keepScroll;}

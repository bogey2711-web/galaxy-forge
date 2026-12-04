'use strict';
/* ================= UTILITIES ================= */
const TAU=Math.PI*2, RAD=Math.PI/180;
const $=(s,r=document)=>r.querySelector(s);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function hashStr(s){s=String(s);let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19;}h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return(h^=h>>>16)>>>0;}
function mkRng(seed){let a=seed>>>0;const f=function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};
 f.int=(lo,hi)=>lo+Math.floor(f()*(hi-lo+1));f.range=(a,b)=>a+(b-a)*f();f.pick=arr=>arr[Math.floor(f()*arr.length)];f.chance=p=>f()<p;
 f.gauss=()=>{let u=0,v=0;while(!u)u=f();while(!v)v=f();return Math.sqrt(-2*Math.log(u))*Math.cos(TAU*v);};
 return f;}
const ROMAN=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'];
const roman=n=>ROMAN[n]||String(n);
const capw=s=>s.charAt(0).toUpperCase()+s.slice(1);
function hex2rgb(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');const n=parseInt(h,16);return[(n>>16)&255,(n>>8)&255,n&255];}
function rgba(hex,a){const[r,g,b]=hex2rgb(hex);return`rgba(${r},${g},${b},${a})`;}
function mixHex(a,b,t){const A=hex2rgb(a),B=hex2rgb(b);return'#'+A.map((v,i)=>Math.round(lerp(v,B[i],t)).toString(16).padStart(2,'0')).join('');}
function hslHex(h,s,l){s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return'#'+[f(0),f(8),f(4)].map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');}
function noiseFn(r,n){const ph=[],am=[];let tot=0;for(let k=1;k<=n;k++){ph.push(r()*TAU);const a=1/Math.pow(k,.8);am.push(a);tot+=a;}return th=>{let s=0;for(let k=0;k<n;k++)s+=am[k]*Math.sin((k+1)*th+ph[k]);return s/tot*1.6;};}
function vnoise(x,y,seed){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;const h=(a,b)=>{let n=Math.imul(a*374761393^b*668265263^seed,1274126177);n^=n>>>13;n=Math.imul(n,1103515245);return((n^n>>>16)>>>0)/4294967296;};const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return lerp(lerp(h(xi,yi),h(xi+1,yi),u),lerp(h(xi,yi+1),h(xi+1,yi+1),u),v);}
function fbm(x,y,seed){return vnoise(x,y,seed)*.55+vnoise(x*2.1,y*2.1,seed+7)*.3+vnoise(x*4.3,y*4.3,seed+13)*.15;}
function samp(arr,th){th=((th%TAU)+TAU)%TAU;const f=th/TAU*360,i=Math.floor(f)%360,j=(i+1)%360,t=f-Math.floor(f);return arr[i]*(1-t)+arr[j]*t;}
function fmtPop(m){if(!m)return'—';if(m>=1000)return(m/1000).toFixed(m>=10000?0:1)+' B';if(m>=1)return m.toFixed(m<10?1:0)+' M';return Math.round(m*1000)+' K';}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
class Heap{constructor(){this.k=[];this.v=[];}get size(){return this.k.length;}
 push(key,val){const k=this.k,v=this.v;let i=k.length;k.push(key);v.push(val);while(i>0){const p=(i-1)>>1;if(k[p]<=key)break;k[i]=k[p];v[i]=v[p];i=p;}k[i]=key;v[i]=val;}
 pop(){const k=this.k,v=this.v;const rk=k[0],rv=v[0];const lk=k.pop(),lv=v.pop();const n=k.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&k[c+1]<k[c])c++;if(k[c]>=lk)break;k[i]=k[c];v[i]=v[c];i=c;}k[i]=lk;v[i]=lv;}return[rk,rv];}}

/* ================= NAME GENERATION ================= */
const NS={
 opera:{label:'Space opera',on:'K T V Z Ch Sh Dr Br Gr M N R Th L S B D F H J Q Y Tr Kr Vel Cor Ar Mal Nar Ord Tat Cal Ber Sar Kor'.split(' '),v:['a','e','i','o','u','a','e','o','ae','ia','ou','au'],co:['n','r','l','s','k','x','th','nd','rn','ss','m','t','b','z'],en:['a','o','ia','on','ar','is','us','ax','or','ine','ea','oth','una','ion','ara','eth'],cp:.45},
 imperial:{label:'Imperial / Latin',on:'Aur Cael Dom Mar Vir Lux Nox Terr Aqu Ign Sol Lun Vesp Cass Oct Sept Pax Tib Crass Cor Ner Sen Gal Fab Lep Val'.split(' '),v:['a','e','i','o','u','ae'],co:['l','r','n','s','x','t','m','c'],en:['ia','us','um','ara','ium','ona','is','ax','ena','ora','inus','ensis','anum'],cp:.3},
 alien:{label:'Alien / guttural',on:['Zh','Kr','Gh','Xr','Vk','Th','Qu','Z','Kh','Dj','Gr','Sk','Zz','Tk','Ul','Mr','Yk'],v:['a','u','o','ii','ae','y','e','uu'],co:['k','x','th','zz','rk','gh','sh','kt','r','l'],en:['ak','uul','ox','eth','ar','ix','uk','zhar','orr'],cp:.6,ap:.35},
 fantasy:{label:'Elven / fantasy',on:'Ael Eld Fin Gal Ith Lor Mel Nim Sil Thal Ara Cir Eri Fae Hel Nae Ody Pel Rhi Sael Tir Vael'.split(' '),v:['a','e','i','o','ae','ia','ei','io'],co:['l','n','r','th','s','nd','rn','w'],en:['dor','wen','ion','iel','ril','as','orn','ath','eth','ondel','iel','ara','indel'],cp:.35},
 harsh:{label:'Harsh / industrial',on:'Brak Dren Gor Hull Kess Mord Nox Rask Skar Torv Vorn Wrex Zhar Grim Krag Dorn Bront Fell Slag'.split(' '),v:['a','o','u','e'],co:['k','r','x','g','th','n'],en:['ar','os','ak','ul','en','or','um','ix'],cp:.5},
 terran:{label:'Catalog / Terran',special:true},
 code:{label:'Designations',special:true}
};
const GREEK=['Alpha','Beta','Gamma','Delta','Epsilon','Zeta','Eta','Theta','Iota','Kappa','Lambda','Mu','Nu','Xi','Omicron','Pi','Rho','Sigma','Tau','Upsilon','Phi','Chi','Psi','Omega'];
const GEN=['Draconis','Aquilae','Lyrae','Cygni','Tauri','Leonis','Pavonis','Orionis','Carinae','Centauri','Ceti','Eridani','Hydri','Lupi','Pegasi','Phoenicis','Serpentis','Ursae','Velorum','Volantis','Corvi','Crucis','Fornacis','Herculis','Arae','Gruis','Indi','Librae'];
function genWord(S,r){const syl=()=>r.pick(S.on)+r.pick(S.v)+(r.chance(S.cp||.4)?r.pick(S.co):'');
 for(let t=0;t<12;t++){const n=r.chance(.5)?2:(r.chance(.45)?3:1);let w='';for(let i=0;i<n;i++)w+=syl();if(S.en&&r.chance(.6))w+=r.pick(S.en);w=capw(w.toLowerCase());
  if(S.ap&&r.chance(S.ap)&&w.length>4){const p=r.int(2,w.length-2);w=w.slice(0,p)+"'"+capw(w.slice(p));}
  if(w.length>=4&&w.length<=11)return w;}
 return capw(syl()+syl());}
function genName(style,r){const S=NS[style]||NS.opera;
 if(style==='terran'){const p=r();if(p<.5)return r.pick(GREEK)+' '+r.pick(GEN);if(p<.8)return r.pick(['HD','HIP','Gliese','Ross','Wolf','Kepler','Lacaille','Struve','Luyten'])+' '+r.int(10,9999)+(r.chance(.2)?r.pick(['A','b','c']):'');return r.pick(GEN);}
 if(style==='code'){return r.chance(.6)?r.pick(['KX','ZR','TQ','HX','VN','OB','ST','ZK','RM'])+'-'+r.int(100,9999):r.pick(GREEK)+'-'+r.int(1,99);}
 let w=genWord(S,r);const p=r();
 if(p<.06)w+=' '+r.pick(['Prime','Minor','Major','Reach','Gate','Station','Deep','Landing']);
 else if(p<.1)w=r.pick(['Port','Fort','New','Old','Mount','Lake','Cape','Haven'])+' '+w;
 else if(p<.13)w+=' '+r.pick(['I','II','III','IV','V']);
 return w;}
function uniqName(fn,used){for(let t=0;t<30;t++){const n=fn();if(!used.has(n)){used.add(n);return n;}}let n=fn()+' '+roman(used.size%19+2);used.add(n);return n;}
const SEC_SUF=['Sector','Reach','Expanse','Marches','Verge','Territories','Drift','Frontier','Domain','Cluster','Belt','Veil','Deep','Span','Passage','Shoals'];
const FAC_TYPE=['Dominion','Empire','Republic','Concordance','Federation','Syndicate','Hegemony','Compact','Alliance','League','Coalition','Collective','Imperium','Union','Directorate','Combine','Covenant','Mandate'];
const ROUTE_SUF=['Trade Route','Run','Spine','Way','Corridor','Lane','Transit','Passage','Meridian','Highway'];
function sectorName(style,r){const b=genName(style,r).split(' ')[0];return b+' '+r.pick(SEC_SUF);}
function factionName(style,r){const b=genName(style==='code'?'opera':style,r).split(' ')[0],t=r.pick(FAC_TYPE),p=r();return p<.4?`${b} ${t}`:p<.7?`${t} of ${b}`:`The ${b} ${t}`;}
function routeName(style,r){return genName(style==='code'?'opera':style,r).split(' ')[0]+' '+r.pick(ROUTE_SUF);}

/* ================= DATA TABLES ================= */
const STAR={
 O:{n:'O-class blue star',c:'#9db4ff',r:9,l:5000,w:.4},B:{n:'B-class blue-white star',c:'#aac0ff',r:6,l:200,w:1.5},A:{n:'A-class white star',c:'#cfdcff',r:3.2,l:20,w:4},
 F:{n:'F-class yellow-white star',c:'#f5f5ff',r:1.7,l:4,w:8},G:{n:'G-class yellow star',c:'#fff1c8',r:1,l:1,w:11},K:{n:'K-class orange star',c:'#ffc78a',r:.8,l:.3,w:18},
 M:{n:'M-class red dwarf',c:'#ff9a72',r:.55,l:.04,w:40},RG:{n:'Red giant',c:'#ff6a48',r:12,l:300,w:3},BG:{n:'Blue supergiant',c:'#78a4ff',r:15,l:20000,w:.4},
 WD:{n:'White dwarf',c:'#e9efff',r:.2,l:.01,w:5},BD:{n:'Brown dwarf',c:'#a8624c',r:.25,l:.001,w:3},NS:{n:'Neutron star',c:'#aef0ff',r:.1,l:.001,w:1},
 PU:{n:'Pulsar',c:'#7fe6ff',r:.1,l:.001,w:.8},BH:{n:'Black hole',c:'#161620',r:.35,l:0,w:.35},WR:{n:'Wolf–Rayet star',c:'#79d2ff',r:8,l:30000,w:.2},
 PS:{n:'Protostar',c:'#ffb36b',r:3,l:3,w:.7},CS:{n:'Carbon star',c:'#d4472f',r:9,l:100,w:.5},VAR:{n:'Variable star',c:'#ffe28a',r:3,l:30,w:.7}
};
const PT={
 lava:{n:'Lava world',c1:'#ff6a2a',c2:'#6e1408',sz:[.5,1.3]},barren:{n:'Barren rock',c1:'#a39b90',c2:'#4f4a44',sz:[.2,1]},desert:{n:'Desert world',c1:'#e8bd72',c2:'#8f5a2a',sz:[.4,1.6]},
 toxic:{n:'Toxic world',c1:'#d0d85c',c2:'#5d6a1c',sz:[.6,1.5]},terran:{n:'Temperate world',c1:'#62b073',c2:'#2c5fa6',sz:[.6,1.5]},ocean:{n:'Ocean world',c1:'#4a8fe0',c2:'#143a80',sz:[.7,1.8]},
 jungle:{n:'Jungle world',c1:'#34a352',c2:'#0f5a2a',sz:[.6,1.5]},tundra:{n:'Tundra world',c1:'#d4e4ea',c2:'#6f93a4',sz:[.4,1.3]},ice:{n:'Ice world',c1:'#eef8ff',c2:'#8fbfe0',sz:[.3,1.2]},
 gas:{n:'Gas giant',c1:'#ecc999',c2:'#a2653a',sz:[6,14]},icegiant:{n:'Ice giant',c1:'#86dcee',c2:'#2a6a9c',sz:[3,5.5]},ecum:{n:'Ecumenopolis',c1:'#d0d0de',c2:'#5e5e80',sz:[.8,1.5]},
 dwarf:{n:'Dwarf planet',c1:'#bdb6ac',c2:'#6c655b',sz:[.05,.2]},shattered:{n:'Shattered world',c1:'#c9b8a8',c2:'#4a3f38',sz:[.3,.9]}
};
const SETTLE_W={terran:1,ocean:.8,jungle:.9,desert:.45,tundra:.4,toxic:.12,barren:.18,ice:.1,lava:.03,ecum:1,dwarf:.06,gas:.08,icegiant:.03,shattered:0};
const BELT_KINDS={belt:'Asteroid belt',debris:'Debris field',kuiper:'Kuiper belt',dust:'Dust cloud',wreck:'Wreckage field',ring:'Ice ring'};
const FEATS=['Trade hub','Ancient ruins','Pirate haven','Prison world','Academy','Smuggler base','Hyperlane junction','Slave market','Archive vault','Pilgrimage site','Penal colony'];
const OBJK={
 nebula:{label:'Emission nebula',cols:['#e0507a','#d84a9a','#ff6a5a','#c050e0'],r:[45,130],suf:['Nebula']},
 reflection:{label:'Reflection nebula',cols:['#5aa0ff','#4cc8ff','#7a8cff'],r:[40,110],suf:['Nebula']},
 planetary:{label:'Planetary nebula',cols:['#4fe0c0','#5af0a0','#7affd0'],r:[20,45],suf:['Nebula','Halo']},
 dark:{label:'Dark nebula',cols:['#05060a'],r:[45,120],suf:['Rift','Dark Nebula','Maw Cloud']},
 remnant:{label:'Supernova remnant',cols:['#ff9a4a','#ffd06a','#ff7a7a'],r:[25,65],suf:['Remnant','Shroud']},
 blackhole:{label:'Black hole',cols:['#ffa24a'],r:[10,10],suf:['Singularity',"Maw",'Abyss']},
 smbh:{label:'Supermassive black hole',cols:['#ffb060'],r:[18,18],suf:['Core Singularity']},
 pulsar:{label:'Pulsar',cols:['#7fe6ff'],r:[8,8],suf:['Pulsar','Lighthouse']},
 cluster:{label:'Open cluster',cols:['#bcd4ff'],r:[20,42],suf:['Cluster']},
 globular:{label:'Globular cluster',cols:['#ffe0a8'],r:[16,30],suf:['Globular','Halo Cluster']},
 wormhole:{label:'Wormhole',cols:['#b48cff'],r:[9,9],suf:['Gate','Throat']},
 anomaly:{label:'Spatial anomaly',cols:['#ff7ad9'],r:[14,14],suf:['Anomaly','Distortion']},
 megastructure:{label:'Megastructure',cols:['#ffd36b'],r:[11,11],suf:['Ring','Sphere','Array','Engine']},
 graveyard:{label:'Ship graveyard',cols:['#9aa7b8'],r:[14,24],suf:['Graveyard','Wreckfield']}
};
const THEMES={
 holo:{label:'Holographic blue',bg:'#04070d',star:'#bcd4ff',body:'rgba(52,104,156,.36)',bodyEdge:'rgba(150,205,255,.6)',grid:'rgba(120,160,210,.10)',gridText:'rgba(195,210,235,.5)',label:'#e2ebff',outline:'rgba(4,8,16,.85)',sector:'rgba(255,255,255,.5)',border:'rgba(255,255,255,.16)',title:'#ffffff',shade:'0,4,12',legendBg:'rgba(8,14,26,.74)',legendLine:'rgba(255,255,255,.35)',halo:'rgba(40,120,180,.30)',dust:['rgba(60,175,205,.55)','rgba(40,110,195,.5)','rgba(120,215,240,.45)','rgba(70,90,175,.5)','rgba(200,232,255,.38)'],tagBg:'rgba(6,10,18,.88)',tagFg:'#ffffff'},
 void:{label:'Void (monochrome)',bg:'#000000',star:'#d0d0d0',body:'rgba(255,255,255,.07)',bodyEdge:'rgba(255,255,255,.4)',grid:'rgba(255,255,255,.07)',gridText:'rgba(255,255,255,.4)',label:'#f0f0f0',outline:'rgba(0,0,0,.9)',sector:'rgba(255,255,255,.45)',border:'rgba(255,255,255,.14)',title:'#ffffff',legendBg:'rgba(0,0,0,.7)',legendLine:'rgba(255,255,255,.35)',halo:'rgba(255,255,255,.07)',dust:['rgba(255,255,255,.28)','rgba(200,200,200,.25)','rgba(160,160,170,.3)','rgba(255,255,255,.18)','rgba(120,120,130,.3)'],tagBg:'rgba(0,0,0,.85)',tagFg:'#ffffff'},
 atlas:{label:'Parchment atlas',bg:'#d9c9a3',star:'#8a7650',body:'rgba(120,90,50,.18)',bodyEdge:'rgba(90,62,30,.7)',grid:'rgba(90,62,30,.16)',gridText:'rgba(70,48,22,.6)',label:'#2a1c0e',outline:'rgba(233,220,190,.9)',sector:'rgba(60,38,16,.6)',border:'rgba(70,45,20,.28)',title:'#2a1c0e',legendBg:'rgba(233,220,190,.82)',legendLine:'rgba(60,38,16,.5)',halo:'rgba(120,90,50,.15)',dust:['rgba(110,80,45,.3)','rgba(140,105,60,.28)','rgba(90,60,30,.25)','rgba(160,125,80,.3)','rgba(100,75,45,.2)'],tagBg:'rgba(233,220,190,.92)',tagFg:'#2a1c0e'},
 blueprint:{label:'Blueprint',bg:'#0c2a55',star:'#cfe4ff',body:'rgba(255,255,255,.08)',bodyEdge:'rgba(255,255,255,.7)',grid:'rgba(255,255,255,.14)',gridText:'rgba(255,255,255,.6)',label:'#eaf4ff',outline:'rgba(8,30,66,.9)',sector:'rgba(255,255,255,.55)',border:'rgba(255,255,255,.22)',title:'#ffffff',legendBg:'rgba(8,30,66,.8)',legendLine:'rgba(255,255,255,.5)',halo:'rgba(120,180,255,.12)',dust:['rgba(160,210,255,.25)','rgba(120,170,240,.25)','rgba(200,230,255,.2)','rgba(100,150,230,.25)','rgba(255,255,255,.15)'],tagBg:'rgba(8,30,66,.9)',tagFg:'#ffffff'}
};
const FONTS=['Barlow Condensed','Rajdhani','Orbitron','Exo 2','Cinzel','Share Tech Mono'];
const R=1000, FRAME=2400, GN=512, CELL=FRAME/GN;

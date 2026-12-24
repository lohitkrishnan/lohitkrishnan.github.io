/* Chapters, camera, controls and text. The 3D worlds are in scenes.js. */
{
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],rad=Math.PI/180,MONTH=29.53;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mod=(a,n)=>((a%n)+n)%n,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),near=(a,b)=>a+mod(b-a+180,360)-180;
const say=(el,t)=>{if(el.textContent!==t)el.textContent=t;};

/* e is the angle from the sun to the moon as seen from Earth, in degrees: 0 new, 90 first quarter, 180 full. */
const NAMES=['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'];
const phase=e=>{e=mod(e,360);const q=Math.round(e/90);return Math.abs(e-q*90)<6.5?(q%4)*2:Math.floor(e/90)*2+1;};
const pct=e=>Math.round((1-Math.cos(e*rad))/2*100);
const dayText=e=>`Day ${Math.round(mod(e,360)/360*MONTH)%30} of about 29½`;
/* Every new and full moon between two moments, and whether it brings an eclipse. From Meeus, Astronomical Algorithms, chapter 54.
   Agrees with NASA's tables for 2021 to 2030. */
function lineups(from,to){
  const out=[],S=x=>Math.sin(x*rad),C=x=>Math.cos(x*rad);
  for(let k=Math.floor((from/864e5+2440587.5-2451550.1)/29.530588861*2)/2-1;;k+=.5){
    const full=k%1!==0,E=1-.002516*k/1236.85,M=2.5534+29.1053567*k,m=201.5643+385.81693528*k,F=160.7108+390.67050284*k,O=124.7746-1.56375588*k;
    const t=(2451550.09766+29.530588861*k+(full?-.4065:-.4075)*S(m)+(full?.1727:.1721)*E*S(M)+.0161*S(2*m)-.0097*S(2*F)-2440587.5)*864e5-69e3;
    if(t>to)return out;if(t<from)continue;
    const f=F-.02665*S(O),P=.207*E*S(M)+.0024*E*S(2*M)-.0392*S(m)+.0116*S(2*m)-.0073*E*S(m+M)+.0067*E*S(m-M)+.0118*S(2*f);
    const Q=5.2207-.0048*E*C(M)+.002*E*C(2*M)-.3299*C(m)-.006*E*C(m+M)+.0041*E*C(m-M);
    const g=(P*C(f)+Q*S(f))*(1-.0048*Math.abs(C(f))),a=Math.abs(g),u=.0059+.0046*E*C(M)-.0182*C(m)+.0004*C(2*m)-.0005*C(M+m);
    const kind=full?(a<.4678-u?'Total lunar eclipse':a<1.0128-u?'Partial lunar eclipse':a<1.575+u?'Faint lunar eclipse':'')
      :a>=1.5433+u?'':a>=.9972?'Partial solar eclipse':u<0?'Total solar eclipse':u>.0047?'Ring solar eclipse':'Total or ring solar eclipse';
    out.push({t,full,kind,north:g>0});
  }
}
/* How the moon's tilted path is turned, seen from the line between sun and Earth: 90 or 270 when its crossing line points at the sun */
function lean(ms){const T=(ms/864e5+2440587.5-2451545)/36525,M=(357.5291+35999.0503*T)*rad;
  return 90+125.0445-1934.1363*T-(280.4665+36000.7698*T+1.9146*Math.sin(M)+.02*Math.sin(2*M));}
/* Where the sun and moon are along the ring of stars, in degrees from the start of Medam and Ashwathi.
   Main terms from Meeus, chapters 25 and 47, with the Lahiri starting point. Star changes come out within a few minutes of printed calendars. */
function sidereal(ms){
  const T=((ms+69e3)/864e5+2440587.5-2451545)/36525,S=x=>Math.sin(x*rad),D=297.8502+445267.1114*T,M=357.5291+35999.0503*T,m=134.9634+477198.8675*T,F=93.2721+483202.0175*T,from=23.853+1.3969*T;
  const sun=280.4665+36000.7698*T+(1.9146-.0048*T)*S(M)+.02*S(2*M)-.0057;
  const moon=218.3165+481267.8813*T+6.2888*S(m)+1.274*S(2*D-m)+.6583*S(2*D)+.2136*S(2*m)-.1851*S(M)-.1143*S(2*F)+.0588*S(2*D-2*m)+.0571*S(2*D-M-m)+.0533*S(2*D+m)+.0458*S(2*D-M)
    -.0409*S(M-m)-.0347*S(D)-.0304*S(M+m)+.0153*S(2*D-2*F)-.0125*S(m+2*F)+.011*S(m-2*F)+.0107*S(4*D-m)+.01*S(3*m);
  return{sun:mod(sun-from,360),moon:mod(moon-from,360)};
}
const MASAM=['Medam','Edavam','Mithunam','Karkidakam','Chingam','Kanni','Thulam','Vrischikam','Dhanu','Makaram','Kumbham','Meenam'];
const NAAL=['Ashwathi','Bharani','Karthika','Rohini','Makayiram','Thiruvathira','Punartham','Pooyam','Ayilyam','Makam','Pooram','Uthram','Atham','Chithira','Chothi','Vishakham','Anizham','Thrikketta','Moolam','Pooradam','Uthradam','Thiruvonam','Avittam','Chathayam','Pooruruttathi','Uthrattathi','Revathi'];
/* Main terms from Meeus, good to about a degree. */
function elongation(ms){
  const T=(ms/864e5+2440587.5-2451545)/36525,s=x=>Math.sin(x*rad);
  const D=297.8502+445267.1114*T,M=357.5291+35999.0503*T,m=134.9634+477198.8675*T;
  return mod(D+6.289*s(m)-2.1*s(M)+1.274*s(2*D-m)+.658*s(2*D)+.214*s(2*m)+.11*s(D),360);
}
const clock=t=>{const m=Math.round(mod(t+6,24)*4)*15,h=Math.floor(m/60)%24,q=m%60;
  if(!q&&h===0)return'midnight';if(!q&&h===12)return'noon';return`${h%12||12}${q?':'+String(q).padStart(2,'0'):''} ${h<12?'am':'pm'}`;};

/* Camera poses: yaw and pitch in degrees around a target. */
const POSE=[
  {on:'moon',yaw:-31,pitch:-9,dist:2.6,off:[0,0,0]},
  {on:'zero',yaw:20,pitch:31,dist:15.5,off:[-1.3,0,0]},
  {on:'zero',yaw:0,pitch:15,dist:19,off:[0,1.4,0]},
  {on:'zero',yaw:16,pitch:17,dist:15.5,off:[-.7,.2,0]},
  {on:'zero',yaw:-56,pitch:24,dist:10.5,off:[-1.7,0,0]},
  {on:'zero',yaw:-76,pitch:12,dist:4.3,off:[0,0,0]},
  {on:'zero',yaw:-60,pitch:14,dist:4.6,off:[0,0,0]},
  {on:'zero',yaw:-60,pitch:14,dist:4.6,off:[0,0,0]},
  {on:'zero',yaw:12,pitch:46,dist:innerWidth>760?13.5:16.5,off:[0,0,0]},
  {on:'zero',yaw:0,pitch:20,dist:12,off:[0,0,0]},
  {on:'zero',yaw:0,pitch:20,dist:12,off:[0,0,0]},
  {on:'zero',yaw:-40,pitch:42,dist:22,off:[-9,0,0]},
  {on:'zero',yaw:-25,pitch:27,dist:12,off:[-4.2,0,0]},
  {on:'zero',yaw:0,pitch:58,dist:15.4,off:[0,0,.2]},
  {on:'zero',yaw:0,pitch:58,dist:15.4,off:[0,0,.2]}];
/* The order people see the chapters in. */
const ORDER=[0,1,11,2,8,9,3,4,12,5,6,7,13,14,10],HASH=['start','lit','sky','shadow','sun','paths','photos','often','spin','north-south','today','year','seasons','malayalam','birthday'];
const NIGHTSIDE={on:'zero',yaw:52,pitch:13,dist:7.6,off:[2,.1,0]};
const LOOK=[ /* how the space scene is dressed in each chapter */
  {size:.62,tilt:0,face:0,shadow:0,ring:0,ray:0},
  {size:.62,tilt:0,face:1,shadow:0,ring:1,ray:.75},
  {size:.62,tilt:0,face:0,shadow:0,ring:1,ray:.6},
  {size:.32,tilt:1,face:0,shadow:1,ring:1,ray:.8},
  {size:.32,tilt:1,face:0,shadow:0,ring:1,ray:.7,solar:1},
  {size:.001,tilt:0,face:0,shadow:0,ring:0,ray:0,solar:1,globe:1,lines:1},
  {size:.001,tilt:0,face:0,shadow:0,ring:0,ray:0,globe:1,lines:0},
  {size:.001,tilt:0,face:0,shadow:0,ring:0,ray:0,globe:1,lines:1},
  {size:.95,tilt:0,face:0,shadow:0,ring:1,ray:0,flag:1},
  {size:.62,tilt:0,face:0,shadow:0,ring:0,ray:0},
  {size:.62,tilt:0,face:0,shadow:0,ring:0,ray:0},
  {size:.45,tilt:0,face:0,shadow:0,ring:1,ray:0,orb:1},
  {size:.45,tilt:0,face:0,shadow:0,ring:1,ray:0,orb:1},
  {size:.45,tilt:0,face:0,shadow:0,ring:1,ray:0,orb:1},
  {size:.45,tilt:0,face:0,shadow:0,ring:1,ray:0,orb:1}].map(l=>({orb:0,flag:0,solar:0,globe:0,lines:0,crowd:0,...l}));
const LUNAR={size:.32,tilt:1,shadow:1,solar:0,globe:0,lines:0,crowd:1};

const s={e:78,t:9,turn:180,k:0,spin:200,lean:0,orb:0,year:0,day:0,walk:0,rs:0,rm:0,slip:0,flag:0,roll:0,lat:52,track:0,head:0,dim:0,all:false,...LOOK[0]};
let ch=0,eye=0,play=calm?'':'spin',stopAt=null,glide=null,eclipse=false,sunny=false,lunar=false,free=false,lastE=0,faced=-1,dragged=false,rate=2,time=0,world='space',busy=false;
const SMALL=LITE>1?192:256;/* pixels across the small view on phones */
const stage=$('stage'),gl=$('gl'),fade=$('fade');

const fail=t=>{$('start').hidden=true;const p=document.createElement('p');p.textContent=t;$('ch0').append(p);fade.style.opacity=0;};
/* A short note of where the 3D last stopped, kept on this device only, to help find the cause */
const note=(k,x)=>{try{if(x===undefined)return JSON.parse(localStorage.getItem(k)||'null');localStorage.setItem(k,JSON.stringify(x));}catch{return null;}};
const began=Date.now();let entered=began,gpu='',part='starting';
const trail=()=>{const x=note('moon-stop');return x?`Last stopped at “${x.at}” after ${x.sec} s there, ${x.all} s in all, level ${x.level}, while ${x.part||'drawing'}. ${x.gpu}`:'';};
/* If the graphics chip gives up: phones go straight to the lightest version, computers wait for the browser to bring it back.
   Chrome blocks a site after two of these within two minutes, so never retry more than once by itself. */
let lost=false,wait=0,back=null;
const again=()=>{note('moon-lite-3',2);location.reload();};
function stopped(ev){
  ev.preventDefault();if(lost)return;lost=true;gl.style.visibility='hidden';$('lost').hidden=false;
  note('moon-stop',{at:HASH[ch],sec:Math.round((Date.now()-entered)/1e3),all:Math.round((Date.now()-began)/1e3),level:LITE,part,gpu});
  if(LITE<2)wait=setTimeout(again,LITE?600:3000);
  else{say($('lostText'),'3D keeps stopping on this device. The simple version works without it.');say($('lostWhy'),trail());$('lostFlat').hidden=false;}
}
/* No 3D: say what to do, and offer the version that works without it */
function no3D(why){
  fail('Your browser isn’t allowing 3D right now. If it worked before, wait two minutes and reload.');
  const row=document.createElement('p'),flat=document.createElement('a'),more=document.createElement('p');
  flat.href='flat.html';flat.textContent='Open the simple version';row.append(flat);
  more.className='small';more.textContent=[why&&`Browser’s reason: ${why}.`,trail()].filter(Boolean).join(' ');$('ch0').append(row,more);
}
let R3;
const run=async()=>{
  if(!self.THREE||!self.MAPS||!self.makeSpace)return fail('The 3D files didn’t load. Reload the page to try again.');
  /* Ask for less each time the browser says no, and keep its reason */
  let why='';const heard=ev=>{why=ev.statusMessage||why;};gl.addEventListener('webglcontextcreationerror',heard);
  gl.addEventListener('webglcontextlost',stopped);
  gl.addEventListener('webglcontextrestored',()=>{if(!back)return;clearTimeout(wait);lost=false;back();$('lost').hidden=true;gl.style.visibility='';});
  for(const o of[{antialias:LITE<2,powerPreference:LITE?'default':'high-performance'},{antialias:false,powerPreference:'low-power'}]){
    const context=gl.getContext('webgl2',{alpha:false,depth:true,stencil:false,...o});
    if(context){try{R3=new THREE.WebGLRenderer({canvas:gl,context,...o});break;}catch(e){why=String(e.message||e);}}
  }
  gl.removeEventListener('webglcontextcreationerror',heard);
  if(!R3)return no3D(why);
  try{const c=R3.getContext(),x=c.getExtension('WEBGL_debug_renderer_info');gpu=String(c.getParameter(x?x.UNMASKED_RENDERER_WEBGL:c.RENDERER));}catch{}
  const maps=await loadMaps();
  await start(maps);
};

async function start(maps){
  R3.shadowMap.enabled=!LITE;R3.shadowMap.type=THREE.PCFSoftShadowMap;R3.setClearColor(0x050507);R3.autoClear=false;
  const space=makeSpace(maps),land=makeLand(maps),sunView=makeSunView(),tilt=makeTilt(maps,space),seasons=makeSeasons(maps,space),HOME=n=>n===2?'land':n===9?'tilt':n===12?'seasons':n===13||n===14?'ring':'space',band=makeRing(maps,space);
  const cam=new THREE.PerspectiveCamera(40,1,.05,250),eyeCam=new THREE.PerspectiveCamera(20,1,.05,250),topCam=new THREE.OrthographicCamera(-6.6,6.6,6.6,-6.6,.1,60);
  cam.layers.enable(1);topCam.layers.enable(1);topCam.position.set(0,30,0);topCam.up.set(0,0,-1);topCam.lookAt(0,0,0);
  const g={...POSE[0],off:[...POSE[0].off]},c={yaw:g.yaw-35,pitch:g.pitch+8,dist:4.2,x:0,y:0,z:0};
  let moonsDue=0;/* birth moons still to draw */
  let W=1,H=1,Hv=1,dpr=1,shift=[0,0],first=true;
  const v=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),q=new THREE.Vector3();

  const wide=()=>innerWidth>760;
  function size(){
    W=stage.clientWidth||1;H=stage.clientHeight||1;Hv=clear();dpr=Math.min(devicePixelRatio||1,LITE>1?1:LITE?2:wide()?2:1.75)*quality;
    R3.setPixelRatio(dpr);R3.setSize(W,H,false);space.px(dpr);land.px(dpr);tilt.px(dpr);seasons.px(dpr);band.px(dpr);
    all('.pip').forEach(p=>{p.width=p.height=LITE?SMALL:Math.round(150*Math.min(2,devicePixelRatio||1));});moonsDue=3;
  }
  let quality=1;
  const redraw=()=>{size();if(!first){aim(0);draw();}};

  /* ----- The text panel on phones: slide it down for a bigger view, and back up to read -----
     `low` keeps only the title, the small view and the controls. While it moves, the scene is already
     full size behind it, so the picture is set up once and not at every step. */
  const app=$('app'),panel=$('panel'),handle=$('handle'),LIP=14;
  let low=false,move=null,cover=0;
  const sheet=()=>!wide()&&ch!==0;
  /* How much of the scene, from the top, is clear of the panel. The camera frames that part. */
  const clear=()=>sheet()?Math.max(60,H-LIP-(move?move.h-cover:0)):H;
  function under(h){const v=sheet()?h:0;if(v===cover&&stage.clientHeight===H&&stage.clientWidth===W&&!first)return;cover=v;app.style.setProperty('--cover',(v?v-LIP:0)+'px');redraw();}
  const fit=()=>{if(!move)under(panel.offsetHeight);};
  function lower(v){low=v;app.classList.toggle('low',v);handle.setAttribute('aria-expanded',!v);say(handle.lastElementChild,v?'Show text':'Hide text');}
  function lift(){ /* measure both resting places, then take hold of the panel */
    const h=panel.offsetHeight,was=low;panel.style.height='';
    lower(true);const min=panel.offsetHeight;lower(false);const max=Math.max(min,panel.offsetHeight);
    move={h,min,max,to:null,was};panel.style.height=h+'px';under(min);
  }
  function settle(v){const m=move;move=null;panel.style.height='';lower(v);if(m)fit();}
  function slideTo(v){if(!sheet())return;if(!move)lift();move.low=v;move.to=v?move.min:move.max;if(calm||lost)settle(v);}
  function sliding(dt){
    if(!move||move.to===null)return;
    move.h+=(move.to-move.h)*(1-Math.exp(-dt*13));
    if(Math.abs(move.to-move.h)<1.5)settle(move.low);else{panel.style.height=move.h+'px';Hv=clear();}
  }
  handle.addEventListener('click',()=>slideTo(!(move&&move.to!==null?move.low:low)));
  /* Pull from anywhere on the panel, unless the text itself still has room to scroll that way */
  let grab=null;
  panel.addEventListener('touchstart',ev=>{
    grab=null;if(!sheet()||ev.touches.length>1||ev.target.closest('input'))return;
    const t=ev.touches[0];grab={x:t.clientX,y:t.clientY,on:false,v:0,at:ev.timeStamp,last:t.clientY,free:ev.target.closest('#handle,nav')};
  },{passive:true});
  panel.addEventListener('touchmove',ev=>{
    if(!grab)return;const t=ev.touches[0],dy=t.clientY-grab.y;
    if(!grab.on){
      if(Math.hypot(dy,t.clientX-grab.x)<7)return;
      const ok=Math.abs(dy)>Math.abs(t.clientX-grab.x)&&(dy>0?!low&&(grab.free||$('body').scrollTop<=0):low);
      if(!ok||!ev.cancelable){grab=null;return;}
      if(!move)lift();move.to=null;grab.on=true;grab.y=t.clientY;grab.h=move.h;
    }
    ev.preventDefault();
    const ms=Math.max(1,ev.timeStamp-grab.at);grab.v=grab.v*.5+(t.clientY-grab.last)/ms*.5;grab.last=t.clientY;grab.at=ev.timeStamp;
    move.h=clamp(grab.h-(t.clientY-grab.y),move.min,move.max);panel.style.height=move.h+'px';Hv=clear();
  },{passive:false});
  for(const n of['touchend','touchcancel'])panel.addEventListener(n,ev=>{
    if(!grab||!grab.on){grab=null;return;}
    const v=ev.timeStamp-grab.at>90?0:grab.v,share=(move.h-move.min)/Math.max(1,move.max-move.min);grab=null;
    slideTo(Math.abs(v)>.35?v>0:share<(move.was?.3:.7));
  });
  const ro=new ResizeObserver(()=>{if(stage.clientWidth!==W||stage.clientHeight!==H)redraw();fit();});ro.observe(stage);ro.observe(panel);size();

  /* ----- Camera ----- */
  function aim(dt){
    const f=first?1:1-Math.exp(-dt*rate);
    const t=g.on==='moon'?space.moon.position:v.set(0,0,0);
    a.set(t.x+g.off[0],t.y+g.off[1],t.z+g.off[2]);
    if(first){Object.assign(c,{x:a.x,y:a.y,z:a.z});first=false;}
    for(const k of['yaw','pitch','dist'])c[k]+=(g[k]-c[k])*f;
    c.x+=(a.x-c.x)*f;c.y+=(a.y-c.y)*f;c.z+=(a.z-c.z)*f;
    const asp=W/Hv,room=ch===0?(wide()?1:1.5):Math.max(1,(wide()&&world==='space'?1.42:!wide()&&asp<1&&(ch===1||ch===3||ch===4)?1.42:1.16)/Math.max(.3,wide()?(W-410)/H:asp)),d=c.dist*room;
    const y=(c.yaw-s.year)*rad,p=c.pitch*rad;
    cam.position.set(c.x+d*Math.sin(y)*Math.cos(p),c.y+d*Math.sin(p),c.z+d*Math.cos(y)*Math.cos(p));
    a.set(c.x,c.y,c.z);let fov=40;
    if(world==='space'&&s.k>.001){ /* fly down to Earth and look up at the moon */
      const m=space.moon.position,k=s.k*s.k*(3-2*s.k);b.copy(m).normalize().multiplyScalar(1.25);
      cam.position.lerp(b,k);
      if(k<.98&&cam.position.length()<1.35&&k>.02)cam.position.setLength(1.35);
      a.lerp(m,k);const need=2*Math.asin(s.size/(m.length()-1.25))/rad*2.1,tight=Math.min(1,(wide()?W-410:W)/Hv);
      fov+=(2*Math.atan(Math.tan(need*rad/2)/tight)/rad-fov)*k;
    }
    cam.lookAt(a);if(s.roll)cam.rotateZ(s.roll*rad*clamp(s.k));cam.fov=fov;cam.aspect=asp;
    /* Slide the picture clear of the text. */
    const want=ch===0?(wide()?[-(W<1100?.23:.17)*W,0]:[-.12*W,.17*H]):wide()?[205,0]:[0,0];
    shift=shift.map((x,i)=>x+(want[i]-x)*f);
    cam.setViewOffset(W,Hv,shift[0],shift[1],W,H);
    cam.updateMatrixWorld();
  }
  function fromEarth(){
    /* Always look from the same distance, so thin crescents aren't hidden when the orbit is drawn small */
    const m=space.moon.position,far=ch===11?3.75:m.length()-1.25;eyeCam.position.copy(m).normalize().multiplyScalar(m.length()-far);
    eyeCam.fov=2*Math.asin(s.size/far)/rad*1.3;eyeCam.lookAt(m);eyeCam.updateProjectionMatrix();
  }

  /* ----- Drawing ----- */
  /* On phones the small view is drawn off screen and read back a few times a second.
     Copying it from the 3D canvas makes a full-size snapshot every time, which can use up the graphics memory. */
  const small=LITE?new THREE.WebGLRenderTarget(SMALL,SMALL):null,bytes=LITE?new Uint8Array(SMALL*SMALL*4):null,flip=LITE?new ImageData(SMALL,SMALL):null;
  let pipN=0,pipCh=-1;
  /* On phones, load each picture and draw each thing alone and small first. If one stops the graphics, the note says which. */
  async function rehearse(){
    const one=new Uint8Array(4),ok=async()=>{R3.readRenderTargetPixels(small,0,0,1,1,one);await new Promise(f=>setTimeout(f));return!lost&&!R3.getContext().isContextLost();};
    R3.setRenderTarget(small);R3.clear();
    for(const k in maps){part=`loading the ${k} picture`;R3.initTexture(maps[k]);if(!await ok())return false;}
    const kids=space.scene.children,seen=kids.map(o=>o.visible);aim(0);
    for(let i=0;i<kids.length;i++){
      if(!seen[i])continue;
      const o=kids[i],name=o===space.moon?'the moon':o===space.earth?'the Earth':o===space.air?'the air':o===space.rays?'the sunlight':o.isPoints?'the stars':o.isGroup?'the sun':`item ${i}`;
      part=`drawing ${name}`;kids.forEach((x,j)=>x.visible=i===j);
      R3.setRenderTarget(small);R3.render(space.scene,cam);
      const fine=await ok();kids.forEach((x,j)=>x.visible=seen[j]);if(!fine)return false;
    }
    R3.setRenderTarget(null);part='drawing everything';return true;
  }
  function inset(){
    let el=document.querySelector(`#ch${ch} .pip`);if(!el||(ch===14&&(!born||!moonsDue)))return;
    /* Copying it out of the 3D canvas is slow on phones, so do it a few times a second there */
    if(LITE&&pipCh===ch&&++pipN%(LITE>1?8:4))return;pipCh=ch;
    if(ch===14)el=all('#ch14 .pip')[--moonsDue];
    const n=Math.min(el.width,gl.width,gl.height),u=space.moonM.uniforms,face=u.uFace.value,px=n/dpr;
    const above=ch===2||s.k>.5||sunny;
    if(small)R3.setRenderTarget(small);
    else{R3.setRenderTarget(null);R3.setViewport(0,0,px,px);R3.setScissor(0,0,px,px);R3.setScissorTest(true);}
    R3.clear();
    const amb=u.uAmb.value;
    if(ch===14){const p=born[moonsDue];band.update(p.sun,p.moon,time);band.only(true);R3.render(band.scene,band.eye);}
    else if(ch===13){band.only(true);R3.render(band.scene,band.eye);band.only(false);}
    else if(ch===12){let c2=seasons.side;if(eye){c2=seasons.far;c2.position.copy(cam.position);c2.quaternion.copy(cam.quaternion);c2.fov=46;c2.updateProjectionMatrix();}else seasons.fit(n/2,n,n,n,n);seasons.only(!eye);R3.render(seasons.scene,c2);}
    else if(ch===9){if(world==='tilt')R3.render(tilt.scene,tilt.eye);else{tilt.fit(n/2,n,n,n,n);R3.render(tilt.scene,tilt.cam);}}
    else if(ch===5&&!lunar){sunView.set(0,0,0,time,1,2.5,0,0);R3.render(sunView.scene,sunView.cam);}
    else if(ch===4&&!sunny){sunPicture(1,2.5,0,0);R3.render(sunView.scene,sunView.cam);}
    else if(above){/* bigger bodies and no sunbeams, so it reads at this size */
      space.rays.visible=false;u.uAmb.value=.3;space.moon.scale.setScalar(1);space.earth.scale.setScalar(1.35);space.air.scale.setScalar(1.35);
      R3.render(space.scene,topCam);
      space.rays.visible=s.ray*(1-s.k)>.01;space.moon.scale.setScalar(s.size);space.earth.scale.setScalar(1);space.air.scale.setScalar(1);
    }else{u.uFace.value=0;u.uAmb.value=.03;u.uFlat.value=.32;fromEarth();
      /* In the spin scene, light the side we see, so only the face changes */
      if(ch===8)u.uSun.value.copy(space.moon.position).normalize().negate();
      space.earth.visible=space.air.visible=ch!==11;
      R3.render(space.scene,eyeCam);u.uSun.value.set(-1,0,0);space.earth.visible=space.air.visible=true;u.uFace.value=face;}
    u.uAmb.value=amb;u.uFlat.value=s.k>.5?.32:.6;
    if(small){
      R3.readRenderTargetPixels(small,0,0,SMALL,SMALL,bytes);R3.setRenderTarget(null);
      const row=SMALL*4;for(let y=0;y<SMALL;y++)flip.data.set(bytes.subarray((SMALL-1-y)*row,(SMALL-y)*row),y*row);
      for(let i=3;i<flip.data.length;i+=4)flip.data[i]=255;
      el.getContext('2d').putImageData(flip,0,0);return;
    }
    el.getContext('2d').drawImage(gl,0,gl.height-n,n,n,0,0,el.width,el.height);
    R3.setScissorTest(false);R3.setViewport(0,0,W,H);
  }
  /* Where the moon sits against the sun for someone at the point of Earth nearest the sun, in sun radii */
  const cross=()=>{const p=space.moon.position;return p.x<0?[-p.z/.3,p.y/.3]:[99,99];};
  function sunPicture(asp,half,cx,cy){const[x,y]=cross();sunView.set(x,y,sunView.visible(x,y),time,asp,half,cx,cy);}
  function draw(){
    const Hs=(s.t-6)*15*rad;
    space.pin.visible=ch===2;
    const u=space.moonM.uniforms;
    u.uFace.value=s.face*(1-clamp(s.k*2));u.uAmb.value=ch===8?.42:ch===9?.32:s.k>.5||ch===0||ch===10?.018:.075;
    space.update({...s,e:s.e*rad,turn:s.turn*rad,spin:ch===2?Hs+Math.PI:s.spin*rad,lean:s.lean*rad,slip:s.slip*rad,year:s.year*rad,ring:s.ring*(1-s.k),ray:s.ray*(1-s.k),shadow:s.shadow},time);
    if(ch===9)tilt.update(s.lat,time);
        const turnRing=()=>{const p=overhead();band.update(p.sun,p.moon,time);band.before(ch===14&&born&&shown?born[0]:null);band.only(false);};
    if(world==='ring')turnRing();
    if(ch===12)seasons.update(mod(s.e,360)*rad,lean(T0+s.day*864e5)*rad,s.year*rad,hit(),{'Total lunar eclipse':1,'Partial lunar eclipse':1,'Faint lunar eclipse':.12}[close().kind]||0,time);
    inset();
    if(ch===14)turnRing();
    if(world==='tilt')tilt.fit((wide()?W-400:W)/2,wide()?W-440:W,Hv,W,H);
    if(s.k>.5){cam.layers.disable(1);}else cam.layers.enable(1);
    R3.clear();
    if(world==='land'){land.update(Hs,Hs-s.e*rad,s.e*rad,time,cam);R3.render(land.scene,cam);}
    else if(world==='tilt')R3.render(tilt.scene,tilt.cam);
    else if(world==='ring')R3.render(band.scene,cam);
    else if(world==='seasons'){if(eye)seasons.fit((wide()?W-400:W)/2,wide()?W-440:W,Hv,W,H);seasons.only(eye);R3.render(seasons.scene,eye?seasons.side:cam);}
    else if(sunny){const half=(wide()?2.9:Math.max(2.3,1.9*Hv/W))*H/Hv;sunPicture(W/H,half,2*half/H*shift[0],-half*(H-Hv)/H);R3.render(sunView.scene,sunView.cam);}
    else R3.render(space.scene,cam);
  }

  /* ----- Labels ----- */
  const TOWNS=[['London',52],['Mumbai',19],['Sydney',-34]];
  const tag=n=>{const d=document.createElement('div');d.className='tag';d.style.display='none';d.innerHTML=`<b></b>`;d.firstChild.textContent=n;$('tags').append(d);return d;};
  const masam=MASAM.map(tag),naal=tag('');masam.forEach(x=>x.classList.add('masam'));naal.classList.add('naal');
  const tags={sun:tag('Sun'),light:tag('Sunlight'),earth:tag('Earth'),shadow:tag('Earth’s shadow'),east:tag('East'),south:tag('South'),moonsh:tag('Moon’s shadow'),same:tag('Same moon'),side:tag('← Sun'),city:tag(''),night:tag('All of this half sees it'),west:tag('West'),lsun:tag('Sun'),lmoon:tag('Moon')};
  function put(el,x,y,z,dy,show,clampX){
    if(show){q.set(x,y,z).project(world==='tilt'?tilt.cam:world==='seasons'&&eye?seasons.side:cam);if(q.z>1)show=false;}
    el.style.display=show?'':'none';if(!show)return;
    let px=(q.x+1)/2*W,py=(1-q.y)/2*H+dy;const max=wide()?W-440:W-30;
    if(clampX){px=Math.max(34,px);if(px>max)show=false;}else if(px<20||px>max+10||py<50||py>Hv-24)show=false;
    el.style.display=show?'':'none';el.style.transform=`translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
  }
  const reach=(p,r)=>{const d=cam.position.distanceTo(p);return r/d/Math.tan(cam.fov*rad/2)*Hv/2;};
  function labels(){
    const sp=world==='space'&&(ch===1||ch===3||ch===4)&&s.k<.3&&!sunny,ld=world==='land';
    put(tags.sun,-9,0,0,reach(v.set(-9,0,0),1.8)+4,sp,true);
    if(ch===4)put(tags.light,-6.2,0,1.5,14,sp&&s.ray>.3);else put(tags.light,wide()?-6.3:-5.7,0,-1.5,-26,sp&&s.ray>.3);
    put(tags.earth,0,0,0,reach(v.set(0,0,0),1)+6,sp);
    put(tags.shadow,wide()?3.2:5,-.9,0,12,sp&&ch===3);
    put(tags.night,0,1.12,0,-22,world==='space'&&ch===5&&lunar&&s.crowd>.8);
    if(world==='space'&&ch===8&&s.flag>.8)put(tags.earth,0,-1.05,0,8,true);
    if(world==='space'&&ch===11&&s.orb>.8){put(tags.earth,0,0,0,reach(v.set(0,0,0),1)+5,true);put(tags.sun,-9,0,0,reach(v.set(-9,0,0),1.8)+4,true,true);}
    const mp=space.moon.position;put(tags.moonsh,(mp.x-1)/2,mp.y*.98,mp.z,-34,sp&&ch===4&&mp.x<-4.3);
    put(tags.east,-5.6,0,0,4,ld);put(tags.south,0,0,-6.1,-26,ld);put(tags.west,5.6,0,0,4,ld);
    const S=land.sun.position,M=land.moon.position;
    put(tags.lsun,S.x,S.y,S.z,reach(S,.52)+6,ld&&S.y>.9);put(tags.lmoon,M.x,M.y,M.z,reach(M,.62)+6,ld&&M.y>.9);
    put(tags.side,-2.3,0,0,-26,world==='seasons'&&!!eye,true);
    if(world==='seasons'){const o=eye?1:0;
      put(tags.earth,0,o?-.24:0,0,o?4:reach(v.set(0,0,0),.2)+4,true);put(tags.sun,-4.2,0,0,reach(v.set(-4.2,0,0),.65)+3,!o,true);
      put(tags.shadow,1.35,-.21,0,4,!!o);}
    {const o=world==='ring',p=o?overhead():null,i=o?Math.floor(p.sun/30):-1;
      masam.forEach((x,j)=>{if(o){band.dir(j*30+15,4.35,0,b);x.classList.toggle('now',i===j);}put(x,b.x,b.y,b.z,-9,o);});
      if(o){const j=Math.floor(p.moon*27/360);say(naal.firstChild,NAAL[j]);const a=(j+.5)*360/27;band.dir(a,Math.sin(a*rad)<-.3?5.08:5.85,0,b);}
      put(naal,b.x,b.y,b.z,-11,o,true);
      if(o){const by=(el,a,k,size,inward)=>{const w=band.dir(a,k),d=reach(w,size);put(el,w.x,w.y,w.z,inward&&w.z>0?-d-24:d+1,true);};/* on the side toward Earth */
        by(tags.sun,p.sun,2.95,.5,true);by(tags.lmoon,p.moon,1.75,.34);put(tags.earth,0,0,0,reach(v.set(0,0,0),.46)+1,true);}}
    const on=world==='tilt',t=on&&dragged?TOWNS.find(x=>Math.abs(x[1]-s.lat)<4):null;
    tilt.at(tilt.MX,-1.03,-3,b);put(tags.same,b.x,b.y,b.z,0,on);
    if(t)say(tags.city.firstChild,t[0]);tilt.at(-.6*Math.cos(s.lat*rad),.72*Math.sin(s.lat*rad),1,b);put(tags.city,b.x,b.y,b.z,-10,!!t);
    const gr=$('grip');gr.hidden=!sp&&!on;
    if(on){q.copy(tilt.person.up.set(0,.24,0).applyQuaternion(tilt.person.quaternion)).add(tilt.person.position).project(tilt.cam);tilt.person.up.set(0,1,0);
      const r=30;gr.style.width=gr.style.height=2*r+'px';gr.style.transform=`translate(${((q.x+1)/2*W-r).toFixed(1)}px,${((1-q.y)/2*H-r).toFixed(1)}px)`;gr.lastElementChild.hidden=dragged;}
    if(sp){const m=space.moon.position,r=Math.max(20,reach(m,s.size)*1.3);q.copy(m).project(cam);
      gr.style.width=gr.style.height=2*r+'px';gr.style.transform=`translate(${((q.x+1)/2*W-r).toFixed(1)}px,${((1-q.y)/2*H-r).toFixed(1)}px)`;gr.lastElementChild.hidden=dragged;}
  }

  /* ----- Words ----- */
  function eclipsed(){
    const p=space.moon.position;if(p.x<0)return 0;
    const ru=1-.03*p.x;return clamp((ru+s.size-Math.hypot(p.y,p.z))/(2*s.size));
  }
  const slide=(el,val,txt)=>{if(document.activeElement!==el||!el.matches(':active'))el.value=val;el.setAttribute('aria-valuetext',txt);};
  function words(){
    if(!ch)return;
    const e=mod(s.e,360),ph=phase(e),sec=$('ch'+ch);
    const into=ch===3?eclipsed():0,name=into>=.995?'Total lunar eclipse':into>.02?'Partial lunar eclipse':NAMES[ph];
    const left=ch===4?sunView.visible(...cross()):1;
    const h=sec.querySelector('[data-name]');if(h)say(h,left<=.002?'Total solar eclipse':left<.985?'Partial solar eclipse':name);
    const d=sec.querySelector('[data-day]');if(d)say(d,dayText(e));
    const p=sec.querySelector('[data-pip]');if(p)say(p,ch===12?(eye?'The whole year':'Side-on, sun to the left'):ch===9?(eye?'Where they’re standing':'What they see'):ch===2?'Seen from above':ch===5?(lunar?'What they all see':'What people on the line see'):eye?'Where the moon is':'What you see from Earth');
    const y=sec.querySelector('[data-eye]');if(y)say(y,ch===12?(eye?'See the whole year':'See it side-on'):eye?'Back to space':'Stand on Earth');
    if(ch===1){say($('lit1'),`${pct(e)}% of the side we see is lit`);slide($('d1'),e/360*29.5,`${dayText(e)}, ${name}`);}
    if(ch===3){
      const side=space.moon.position.x>0;
      say($('cap3'),into>=.995?'The moon is inside Earth’s shadow. A little light bent through our air turns it copper.'
        :into>.02?'This curved bite is Earth’s shadow. In life it crosses in hours.'
        :ph===4?(eclipse?'Nearly lined up. Keep going to reach the shadow.':'Full, and no shadow on it. The tilted orbit carries it past.')
        :ph===0?(eclipse?'Lined up on the sun’s side. This is when a solar eclipse can happen.':'We’re facing its unlit side. Earth’s shadow is behind us.')
        :side?'We see some of its unlit side. Earth’s shadow isn’t touching it.':'The moon is on the sun’s side. Earth’s shadow points the other way.');
      slide($('d3'),e/360*29.5,`${dayText(e)}, ${name}`);
    }
    if(ch===5){
      const t=space.tracks[s.track];
      say(sec.querySelector('[data-name]'),lunar?'Total lunar eclipse':'Total solar eclipse');
      say($('who'),lunar?'Earth’s shadow covers the whole moon. Everyone on the night side of Earth sees it at the same time, if the sky is clear.'
        :'The dark spot draws a thin line across Earth, usually 100 to 250 km wide. Only people on that line see the sun fully covered.');
      say($('cap5'),lunar?'It’s dark for up to an hour and three quarters.':'It lasts a few minutes at most in any one place.');
      say($('track5'),t.date);say($('trackover'),`Crosses ${t.over}`);
      $('trackctl').hidden=lunar;slide($('d5'),s.track,`${t.date}, ${t.over}`);
      all('[data-crowd]').forEach(x=>x.setAttribute('aria-pressed',!!+x.dataset.crowd===lunar));
      say($('play5'),play==='track'?'Pause':'Play');
    }
    if(ch===11){
      const d=new Date(T0+s.day*864e5),full=turns(s.day);
      say($('date11'),d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}));
      slide($('d11'),s.day,`${$('date11').textContent}, ${name}`);
      say($('cap11'),`${pct(e)}% lit. ${full===0?'No full moons yet':full===1?'1 full moon so far':full+' full moons so far'}.`);
    }
    if(ch===14)all('#ch14 [data-moon]').forEach((x,i)=>x.setAttribute('aria-pressed',i===shown));
    if(ch===13){
      const p=sidereal(now12()),m=MASAM[Math.floor(p.sun/30)],n=NAAL[Math.floor(p.moon*27/360)],f=play||glide?null:FEASTS.find(x=>Math.abs(x.day-s.day)<.4);
      say($('date13'),new Date(now12()).toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'long',year:'numeric'}));
      say(sec.querySelector('[data-name]'),`${n}, in ${m}`);
      say($('cap13'),f?f.say:`The sun is in ${m}, so that’s the month. The moon is in ${n}, so that’s the star.`);
      all('[data-feast]').forEach((x,i)=>x.setAttribute('aria-pressed',f===FEASTS[i]));
      slide($('d13'),s.day,`${$('date13').textContent}, ${n}, in ${m}`);
    }
    if(ch===12){
      const x=close(),near=Math.abs(x.t-now12())<1.7*864e5,up=Math.abs(Math.sin(lean(now12())*rad))>.95;
      say($('date12'),new Date(now12()).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}));
      say(sec.querySelector('[data-name]'),near?x.kind||(x.full?'Full moon, no eclipse':'New moon, no eclipse'):up?'Eclipse season':'No eclipse possible');
      say($('cap12'),near?(x.kind?({'Faint lunar eclipse':'The moon only crosses the pale outer part of Earth’s shadow, so it hardly dims.','Partial lunar eclipse':'Part of the moon goes through Earth’s dark shadow.','Partial solar eclipse':'Only the pale outer part of the moon’s shadow touches Earth.'}[x.kind]||(x.full?'The moon goes through Earth’s shadow.':'The moon’s shadow lands on Earth.'))
          :x.full?`The moon passes ${x.north?'above':'below'} Earth’s shadow.`:`The moon’s shadow passes ${x.north?'above':'below'} Earth.`)
        :up?'The orange line points at the sun, so the next new or full moon can line up.':'The orange line points away from the sun.');
      slide($('d12'),s.day,`${$('date12').textContent}, ${sec.querySelector('[data-name]').textContent}`);
    }
    if(ch===8){
      const c=Math.cos(s.slip*rad);
      all('[data-free]').forEach(x=>x.setAttribute('aria-pressed',!!+x.dataset.free===free));
      say(sec.querySelector('[data-name]'),c>.9?'The near side':c>-.5?'Partly the far side':'The far side');
      say($('cap8'),free?'With no spin, every side would come round.':'Same face, all the way round.');
      say($('play8'),play?'Pause':'Play');
      say($('both8'),free?'27.3 days for each trip':'27.3 days for both');say($('kmh8'),free?'0 km/h':'17 km/h');
      say($('spin8'),free?'Imagine the moon never turned. The orange marker keeps pointing the same way, and over a month we’d see every side.'
        :'The moon does spin. It turns once in the same time it takes to go around us, so the orange marker always points at Earth.');
    }
    if(ch===9){
      const l=Math.round(s.lat),n=Math.abs(l),town=TOWNS.find(x=>Math.abs(x[1]-s.lat)<4);
      say(sec.querySelector('[data-name]'),town?`From ${town[0]}`:n<4?'From the equator':`From ${n}° ${l>0?'north':'south'}`);
      say($('lat9'),n<1?'On the equator':`${n}° ${l>0?'north':'south'} of the equator`);
      slide($('d9'),-s.lat,$('lat9').textContent);
      say($('cap9'),l>35?'The crescent stands up, with its bright edge to the lower right.':l>-20?'The crescent lies on its back, like a smile.':'It has tipped the other way, with its bright edge to the lower left.');
      all('[data-lat]').forEach(x=>x.setAttribute('aria-pressed',Math.abs(x.dataset.lat-s.lat)<1));
    }
    if(ch===4){
      say($('cap4'),left<=.002?'The moon covers the sun. The pale glow around it is the corona, the sun’s outer air.'
        :left<.985?`The moon hides ${Math.max(1,Math.round((1-left)*100))}% of the sun for someone in the middle of its path.`
        :ph===0?(eclipse?'Nearly lined up. Keep going to cross the sun.':'New moon, but its shadow misses Earth. The tilted orbit carries it past.')
        :ph===4?'A full moon is on the far side of Earth, so it can’t block the sun.'
        :'The moon isn’t between us and the sun, so nothing is blocked.');
      slide($('d4'),e/360*29.5,`${dayText(e)}, ${$('ch4').querySelector('[data-name]').textContent}`);
    }
    if(ch===2){
      const Hs=(s.t-6)*15,Hm=Hs-e,sun=Math.cos(Hs*rad),up=Math.cos(Hm*rad),rise=e/15,full=ph===4;
      say($('time2'),`It’s ${clock(s.t)}`);
      say($('cap2'),ph===0?(up>.02?'It’s up beside the sun, but its unlit side faces us, so you can’t see it.':'It has set along with the sun.')
        :Math.abs(up)<.07?(Math.sin(Hm*rad)<0?(full?'It’s rising in the east just as the sun sets in the west.':'It’s just rising, in the east.'):(full?'It’s setting in the west just as the sun comes up.':'It’s just setting, in the west.'))
        :up<0?`It’s below the horizon. It rises around ${clock(rise)}.`
        :sun<.02?'It’s up, and the sky is dark.'
        :ph===1||ph===7?'It’s up in daylight, though a thin crescent near the sun is hard to spot.':'It’s up in broad daylight.');
      const sh=Math.round(rise<=12?12-rise:rise-12);
      const line=`Moon is up, ${sh===0?'none of it in daylight':sh===12?'all of it in daylight':`about ${sh} ${sh===1?'hour':'hours'} of it in daylight`}`;
      const bar=(l,w,k='')=>w>.05?`<i class="${k}" style="left:${(l/.24).toFixed(1)}%;width:${(w/.24).toFixed(1)}%"></i>`:'';
      const html=bar(rise,Math.min(12,24-rise))+bar(0,rise-12)+(rise<=12?bar(rise,12-rise,'sun'):bar(0,rise-12,'sun'));
      say($('updesc'),line);if($('upbar').dataset.h!==html){$('upbar').innerHTML=html;$('upbar').dataset.h=html;}
      all('#moons button').forEach((x,i)=>x.setAttribute('aria-pressed',i===ph));
      slide($('t2'),s.t,clock(s.t));
    }
    all('.play').forEach(x=>x.id!=='play5'&&x.id!=='play8'&&say(x,play&&play!=='spin'?'Pause':x.id==='play2'?'Play a day':x.id==='play9'?'Travel':(ch>10?'Play the year':'Play a month')));
  }
  const TIPS=['Lost in the sun’s glare. Look for a thin crescent in the west after sunset in a day or two.',
    'Look west after sunset. The bright edge points toward where the sun went down.',
    'Look for it in the afternoon, already up in daylight, and high up around sunset.',
    'It comes up in the afternoon, before the sun has set. Look east.',
    'Watch it rise in the east as the sun sets in the west.',
    'It rises after dark and is still up the next morning. Look west after sunrise.',
    'It rises around midnight. Look for it in the morning sky, in daylight.',
    'Look east before dawn. The bright edge points toward where the sun will come up.'];
  function today(){
    const n=+$('dn').value,d=new Date(new Date(Date.now()+n*864e5).setHours(21,0,0,0)),e=elongation(+d),ph=phase(e);
    say($('nameN'),`${n===0?'Tonight':n===1?'Tomorrow':n===-1?'Yesterday':d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}: ${NAMES[ph].toLowerCase()}`);
    say($('capN'),`${pct(e)}% lit. ${TIPS[ph]}`);
    say($('dayN'),n===0?'Move the slider to see other days':`${Math.abs(n)} ${Math.abs(n)===1?'day':'days'} ${n<0?'ago':'from today'}`);
    $('dn').setAttribute('aria-valuetext',d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'}));
    return e;
  }

  /* A year of real dates, starting today */
  const T0=Date.now(),E0=elongation(T0);
  /* A year of new and full moons, for the eclipse scene */
  const YEAR=lineups(T0-20*864e5,T0+385*864e5),now12=()=>T0+s.day*864e5;
  /* The next Vishu, Onam and Thiruvathira, from where the sun and moon are at sunrise in Kerala.
     When the star comes twice in the month, the later one is kept. */
  const FEASTS=(()=>{
    const today0=Math.floor((T0+5.5*36e5)/864e5)*864e5-5.5*36e5,dawn=today0+6*36e5+20*6e4,/* 6:20 am in India */L=[[],[],[]];let old=-1;
    for(let i=-40;i<=400;i++){const t=dawn+i*864e5,p=sidereal(t),z=Math.floor(p.sun/30),n=Math.floor(p.moon*27/360);
      if(old===11&&z===0)L[0].push(t);for(const[j,m,k]of[[1,4,21],[2,8,5]])if(z===m&&(n===k||n===k-1&&Math.floor(sidereal(t+864e5).moon*27/360)===k+1))L[j].push(t);/* or the star comes and goes between two sunrises */old=z;}
    return L.map((l,i)=>({day:Math.max(0,((l.filter((t,j)=>!(l[j+1]-t<60*864e5)).find(t=>t>=today0)||T0)-T0)/864e5),say:['Vishu: the sun has just entered Medam. The moon can be anywhere.',
      'Onam: the sun is in Chingam and the moon is in Thiruvonam, both at once.','Thiruvathira: the sun is in Dhanu and the moon is in Thiruvathira, almost opposite, so the moon is near full.'][i]}));
  })();
  /* ----- Birth moon and naalu. Times are India time; nothing typed here is stored or sent. ----- */
  const IST=5.5*36e5,DAY=864e5,star=p=>Math.floor(p.moon*27/360),masa=p=>Math.floor(p.sun/30);
  let born=null,shown=0;
  const overhead=()=>ch===14?{sun:mod(s.rs,360),moon:mod(s.rm,360)}:sidereal(now12());
  /* The next day with the birth star at sunrise while the sun is in the birth month, today included. If the star comes twice, the later one. */
  function naalu(b){
    const first=Math.floor((Date.now()+IST)/DAY)*DAY+50*6e4,n=star(b),m=masa(b),hits=[];
    for(let i=-32;i<=430;i++){
      const t=first+i*DAY,p=sidereal(t);
      if(masa(p)===m&&star(p)===n)hits.push(t);
      else if(masa(p)===m&&star(p)===(n+26)%27&&star(sidereal(t+DAY))===(n+1)%27)hits.push(t);/* the star begins and ends between two sunrises */
    }
    return hits.filter((t,i)=>!(hits[i+1]-t<60*DAY)).find(t=>t>=first);
  }
  function show(i,ms=1500){shown=i;const p=born[i];also({rs:near(s.rs,p.sun),rm:near(s.rm,p.moon)},ms);}
  /* A typed day/month/year as year-month-day, or '' if there is no such day */
  function typedDate(){
    const m=$('bdate').value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(!m)return'';
    const iso=`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`,t=Date.parse(iso+'T00:00:00Z');
    return!isNaN(t)&&new Date(t).toISOString().slice(0,10)===iso?iso:'';
  }
  function birth(){
    const d=typedDate(),c=$('btime').value||'12:00',t=d?Date.parse(`${d}T${c}:00+05:30`):NaN,ok=t>=Date.UTC(1900,0,1)&&t<=Date.now();
    $('moons14').hidden=!ok;if(!ok){born=null;$('bdate').setAttribute('aria-invalid',!!$('bdate').value);say($('cap14'),d&&!isNaN(t)?'Enter a date between 1900 and today.':$('bdate').value?'Enter the day, then the month, then the year, such as 15/08/1947.':'Enter your birth date to see the moon you were born under.');fit();return;}
    $('bdate').setAttribute('aria-invalid',false);
    const b=sidereal(t),[y,mo,da]=d.split('-').map(Number),[h,mi]=c.split(':').map(Number);
    let year=new Date(Date.now()+IST).getUTCFullYear(),next=0;const today0=Math.floor((Date.now()+IST)/DAY)*DAY-IST;
    do next=Date.UTC(year++,mo-1,da,h,mi)-IST;while(next<today0);
    const n=naalu(b),e=p=>mod(p.moon-p.sun,360),gap=p=>Math.abs(near(0,e(p)-e(b)))/12.19;
    born=[{...b,t},{...sidereal(n),t:n},{...sidereal(next),t:next}];moonsDue=3;
    const days=x=>x<.75?'less than a day':x<1.5?'about a day':`about ${Math.round(x)} days`;
    all('#ch14 [data-moon]').forEach((x,i)=>{const p=born[i];
      say(x.querySelector('i'),new Date(p.t).toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'}));
      say(x.querySelector('small'),`${NAMES[phase(e(p))]}, ${pct(e(p))}% lit`);});
    say($('cap14'),`You were born in ${MASAM[masa(b)]}, under ${NAAL[star(b)]}. Your naalu moon is ${days(gap(born[1]))} from your birth moon. Your birthday moon is ${days(gap(born[2]))} off.`);
    show(1);fit();
  }
  const close=()=>YEAR.reduce((a,b)=>Math.abs(b.t-now12())<Math.abs(a.t-now12())?b:a);
  const hit=()=>{const x=close();return x.kind?clamp(1.6-Math.abs(x.t-now12())/864e5):0;};
  {const L=YEAR.filter(x=>x.t>=T0&&x.t<=T0+365*864e5),n=L.filter(x=>x.kind).length;
   $('marks').innerHTML=L.map(x=>`<i${x.kind?' class="on"':''} style="left:${((x.t-T0)/864e5/3.65).toFixed(2)}%"></i>`).join('');
   say($('count12'),`${L.length} new and full moons in the next year. ${n} bring an eclipse somewhere, shown in orange.`);}
  const turns=d=>{const n=E0+d*360/MONTH,k=near(n,elongation(T0+d*864e5));return Math.max(0,Math.floor((k-180)/360)-Math.floor((E0-180)/360))+(E0>=180&&phase(E0)===4?1:0);};/* a full moon in progress at the start counts */

  /* ----- Moving the moon and the clock ----- */
  const to=(goal,ms=900)=>{glide=calm||!ms?null:{from:{},goal,t:0,ms};if(!glide)Object.assign(s,goal);else for(const k in goal)glide.from[k]=s[k];};
  const extra=[];/* glides that run beside the main one */
  const also=(goal,ms)=>{if(calm){Object.assign(s,goal);return;}for(const k in goal){const i=extra.findIndex(x=>x.k===k);if(i>=0)extra.splice(i,1);extra.push({k,from:s[k],to:goal[k],t:0,ms});}};
  /* On the first screen, a hand swipes and the scene turns with it, until someone drags for themselves */
  let looked=false,sway=0;
  const hint=$('hint'),seenIt=()=>{looked=true;hint.classList.remove('on');};
  function invite(dt){
    const on=ch===0&&!looked;hint.classList.toggle('on',on);if(!on)return;
    q.copy(space.moon.position).project(cam);hint.style.transform=`translate(${((q.x+1)/2*W).toFixed(1)}px,${((1-q.y)/2*H).toFixed(1)}px)`;
    if(calm)return;
    sway+=dt;const k=Math.sin(Math.max(0,sway-.8)*1.5);g.yaw=POSE[0].yaw+13-k*12;/* off centre, to keep Earth clear of the title */rate=6;hint.firstElementChild.style.transform=`translateX(${(k*46).toFixed(1)}px)`;
  }
  function step(dt){
    invite(dt);
    const ease=x=>x*x*(3-2*x);
    if(glide){glide.t+=dt*1e3;const k=ease(clamp(glide.t/glide.ms));for(const n in glide.goal)s[n]=glide.from[n]+(glide.goal[n]-glide.from[n])*k;if(glide.t>=glide.ms)glide=null;}
    for(let i=extra.length;i--;){const x=extra[i];x.t+=dt*1e3;const k=clamp(x.t/x.ms);s[x.k]=x.from+(x.to-x.from)*ease(k);if(k>=1)extra.splice(i,1);}
    if(play&&!glide){
      if(play==='month'){
        const mid=ch===4?0:180,d=Math.abs(near(mid,s.e)-mid);
        const slow=!eclipse?1:ch===3&&d<20?.32:ch===4&&d<9?.1:1;s.e+=dt*24*slow;
        if(stopAt!==null&&s.e>=stopAt){s.e=stopAt;stopAt=null;play='';}
        if(stopAt===null)s.e=mod(s.e,360);
      }
      if(play==='walk'){s.walk+=dt*.42;s.lat=9+43*Math.cos(s.walk);}
      if(play==='day')s.t=mod(s.t+dt*1.7,24);
    }
    if(ch===13){if(play==='ring'&&!glide){s.day+=dt*3;if(s.day>=400)s.day=0;}const p=sidereal(now12());s.e=mod(p.moon-p.sun,360);}
    if(ch===12&&!glide){
      /* Slow down at each new and full moon, and more when it's an eclipse */
      if(play==='seasons'){const x=close(),d=Math.abs(x.t-now12())/864e5;s.day+=dt*5*(d<1.5?(x.kind?.14:.4):1);if(s.day>=365)s.day=0;}
      s.e=elongation(now12());s.year=s.day*360/365.25;
    }
    if(ch===11&&!glide){
      if(play==='year'){s.day+=dt*365.25/80;if(s.day>=365)s.day=0;}
      s.e=elongation(T0+s.day*864e5);s.year=s.day*360/365.25;
    }
    /* Without spin, the moon keeps facing one way while it travels */
    if(ch===8&&free)s.slip-=near(0,s.e-lastE);
    lastE=s.e;if(ch===9)s.roll=90-s.lat;
    if(ch===5&&!lunar){
      /* Turn Earth to the real season and hour, then let the shadow run along its track */
      const t=space.tracks[s.track],spin=180+(t.t0+(t.t1-t.t0)*(calm&&play!=='track'?.5:s.head)-12+t.eot/60)*15,f=calm?1:1-Math.exp(-dt*3.2),off=near(s.spin,spin)-s.spin;
      /* Look from the north or south, whichever shows this track best */
      if(faced!==s.track){faced=s.track;const l=t.line[t.line.length>>1][1]-t.sunLat;g.pitch=Math.max(-42,Math.min(42,l*.75));}
      s.spin+=off*f;s.lean+=(t.sunLat-s.lean)*f;
      const ready=Math.abs(off)<4&&Math.abs(t.sunLat-s.lean)<2;
      s.dim=clamp(s.dim+(ready&&s.head<1?dt*3:-dt*4));
      if(play==='track'&&ready){s.head+=dt/6.5;if(s.head>1.18){s.head=0;s.dim=0;s.track=(s.track+1)%space.tracks.length;}}
    }else{
      if(!calm&&ch!==4)s.spin+=dt*(ch===7?9:3);
      s.lean+=((ch===7?14:0)-s.lean)*(calm?1:1-Math.exp(-dt*2));
    }
  }
  const hold=()=>{play='';stopAt=null;glide=null;};

  /* ----- Chapters ----- */
  function setEye(n){
    if(ch===12){if(busy)return;busy=true;fade.style.opacity=1;setTimeout(()=>{eye=n;fade.style.opacity=0;busy=false;},calm?0:300);return;}
    if(ch===9){if(busy)return;busy=true;fade.style.opacity=1;setTimeout(()=>{eye=n;stand(n);fade.style.opacity=0;busy=false;},calm?0:450);return;}
    if(ch!==4){eye=n;also({k:n},1500);return;}
    if(busy)return;busy=true;fade.style.opacity=1;setTimeout(()=>{eye=n;sunny=!!n;fade.style.opacity=0;busy=false;},calm?0:450);
  }
  /* North and south: the globe from outside, or the sky from where the person is */
  function stand(n){const i=extra.findIndex(x=>x.k==='k');if(i>=0)extra.splice(i,1);s.k=n;world=n?'space':'tilt';$('horizon').hidden=!n;}
  function enter(n){
    const old=ch;ch=n;entered=Date.now();sunny=false;hold();
    all('#body>section').forEach((x,i)=>x.hidden=i!==n);$('body').scrollTop=0;
    if(move)settle(low);if(n===0)lower(false);app.classList.toggle('intro',n===0);fit();
    say($('next'),n===10?'Restart':'Next');
    all('#dots button').forEach((x,i)=>x.setAttribute('aria-current',ORDER[i+1]===n));
    Object.assign(g,POSE[n],{off:[...POSE[n].off]});rate=1.7;
    also(LOOK[n],1600);eye=n===10?1:0;also({k:eye},eye||old===9||old===10?2200:900);
    s.all=n===7;lunar=false;photo(n===6?0:-1);$('horizon').hidden=true;
    free=false;s.slip=near(0,s.slip);also({slip:0},600);if(n!==9)also({roll:0},700);
    try{history.replaceState(null,'','#'+HASH[n]);}catch{}
    if(n===1){to({e:near(s.e,50)},1500);play=calm?'':'month';}
    if(n===2){s.t=8;s.e=90;play=calm?'':'day';}
    if(n===3){eclipse=false;pressMonth();s.turn=180;to({e:near(s.e,48)},1500);}
    if(n===4){month(true);also({spin:near(s.spin,162)},1600);}/* Africa toward the sun, so the shadow shows on land */
    if(n===5)crowd(false);
    s.year=near(0,s.year);if(n!==11&&n!==12)also({year:0},1300);
    if(n===11){const i=extra.findIndex(x=>x.k==='year');if(i>=0)extra.splice(i,1);s.day=0;s.year=0;to({e:near(s.e,E0)},1000);play=calm?'':'year';}
    if(n===14){glide=null;moonsDue=3;const p=old===13?sidereal(now12()):sidereal(T0);s.rs=p.sun;s.rm=p.moon;if(born)show(shown);else birth();}
    if(n===13){glide=null;s.day=0;play=calm?'':'ring';}
    if(n===12){const i=extra.findIndex(x=>x.k==='year');if(i>=0)extra.splice(i,1);glide=null;s.day=0;s.year=0;play=calm?'':'seasons';}
    if(n===8){to({e:near(s.e,60)},1200);play=calm?'':'month';}
    if(n===9){stand(0);s.lat=52;s.walk=0;s.e=52;play=calm?'':'walk';}
    if(n===10){$('dn').value=0;to({e:near(s.e,today())},2200);}
    if(n===0){to({e:near(s.e,78)},1500);}
  }
  function go(n){
    if(busy||n===ch)return;
    const next=HOME(n);
    if(next===world)return enter(n);
    busy=true;fade.style.opacity=1;if(world==='space'){rate=2.5;g.dist*=.45;g.on='zero';}else g.dist*=1.5;
    setTimeout(()=>{world=next;enter(n);
      Object.assign(c,{yaw:g.yaw+(n===2?38:-20),pitch:g.pitch+(n===2?24:16),dist:g.dist*(n===2?1.7:.6),x:g.off[0],y:g.off[1],z:g.off[2]});
      if(calm)first=true;fade.style.opacity=0;busy=false;},480);
  }
  const dots=['','Half is always lit','When the moon is up','Not Earth’s shadow','Solar eclipse','Who sees an eclipse','Real photos','How often eclipses happen','Why we see one side','From north and south','Tonight’s moon','A year around the sun','Why eclipses are rare','Malayalam month and star','Your birth moon'];
  $('dots').innerHTML=ORDER.slice(1).map(n=>`<button aria-label="${dots[n]}" title="${dots[n]}" data-n="${n}"></button>`).join('');
  $('dots').addEventListener('click',ev=>{const x=ev.target.closest('button');if(x)go(+x.dataset.n);});
  $('start').addEventListener('click',()=>go(1));
  const turn=d=>go(ORDER[(ORDER.indexOf(ch)+d)%ORDER.length]);
  $('next').addEventListener('click',()=>turn(1));$('back').addEventListener('click',()=>turn(-1));

  /* ----- Controls ----- */
  for(const id of['d1','d3','d4'])$(id).addEventListener('input',ev=>{hold();dragged=true;s.e=Math.min(ev.target.value/29.5*360,359.9);});
  $('t2').addEventListener('input',ev=>{hold();s.t=+ev.target.value;});
  $('dn').addEventListener('input',()=>to({e:near(s.e,today())},350));
  for(const[id,m]of[['play1','month'],['play2','day'],['play3','month'],['play4','month'],['play8','month'],['play9','walk'],['play11','year'],['play12','seasons'],['play13','ring']])$(id).addEventListener('click',()=>{const was=play;hold();play=was?'':m;if(play==='walk')s.walk=Math.acos(clamp((s.lat-9)/43,-1,1));});
  all('[data-eye]').forEach(x=>x.addEventListener('click',()=>setEye(1-eye)));
  const lit=(e,r)=>{const t=e<=180?1:0,k=Math.cos(e*rad);return`M0 ${-r}A${r} ${r} 0 0 ${t} 0 ${r}A${(r*Math.abs(k)).toFixed(2)} ${r} 0 0 ${k>0?1-t:t} 0 ${-r}Z`;};
  $('moons').innerHTML=NAMES.map((n,i)=>`<button aria-label="${n}" title="${n}" data-e="${i*45}"><svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="10" fill="#45413a"/>${i?`<path d="${lit(i*45,10)}" fill="#f3ecdc"/>`:''}</svg></button>`).join('');
  $('moons').addEventListener('click',ev=>{const x=ev.target.closest('button');if(x){const day=play;to({e:near(s.e,+x.dataset.e)},700);play=day;}});
  function pressMonth(){all('[data-month]').forEach(x=>x.setAttribute('aria-pressed',!!+x.dataset.month===eclipse));}
  /* Solar: a globe with the real tracks. Lunar: the whole night side looking at a red moon. */
  function crowd(on){
    hold();lunar=on;faced=-1;const p=on?NIGHTSIDE:POSE[5];Object.assign(g,p,{off:[...p.off]});rate=1.7;
    if(on){to({e:180},0);s.turn=270;s.dim=0;also(LUNAR,900);}
    else{also(LOOK[5],700);s.head=calm?1:0;s.dim=0;play=calm?'':'track';}
  }
  all('[data-crowd]').forEach(x=>x.addEventListener('click',()=>crowd(!!+x.dataset.crowd)));
  $('d5').addEventListener('input',ev=>{s.track=+ev.target.value;s.head=calm||play!=='track'?1:0;s.dim=0;});
  $('play5').addEventListener('click',()=>{play=play==='track'?'':'track';if(play&&s.head>=1)s.head=0;});
  all('[data-free]').forEach(x=>x.addEventListener('click',()=>{free=!!+x.dataset.free;if(!free){s.slip=near(0,s.slip);also({slip:0},900);}else{const i=extra.findIndex(y=>y.k==='slip');if(i>=0)extra.splice(i,1);if(calm)s.e=mod(s.e+150,360);else play='month';}}));
  $('d11').addEventListener('input',ev=>{hold();s.day=+ev.target.value;});
  for(const id of['bdate','btime'])$(id).addEventListener('change',birth);
  /* Always day/month/year: the browser's own date field follows the phone's language instead. Slashes go in as people type. */
  $('bdate').addEventListener('input',ev=>{
    const x=ev.target,del=/^delete/.test(ev.inputType||'');
    if(!del&&x.selectionStart===x.value.length){
      const p=x.value.replace(/[^\d]+/g,'/').replace(/^\//,'').split('/'),out=[];let k=0;
      for(let i=0;i<p.length&&k<3;i++){let v=p[i];const last=i===p.length-1;
        while(k<2&&v.length>2){out[k++]=v.slice(0,2);v=v.slice(2);}
        if(k<2&&!last&&v.length===1)v='0'+v;
        if(v||last)out[k++]=k===3?v.slice(0,4):v;}
      let s=out.join('/');if(out.length<3&&out[out.length-1].length===2)s+='/';x.value=s;
    }
    if(typedDate()||!x.value||born)birth();
  });
  all('#ch14 [data-moon]').forEach((x,i)=>x.addEventListener('click',()=>show(i)));
  $('d13').addEventListener('input',ev=>{hold();s.day=+ev.target.value;});
  all('[data-feast]').forEach((x,i)=>x.addEventListener('click',()=>{hold();to({day:FEASTS[i].day},2600);}));
  $('d12').addEventListener('input',ev=>{hold();s.day=+ev.target.value;});
  $('d9').addEventListener('input',ev=>{const i=extra.findIndex(y=>y.k==='lat');if(i>=0)extra.splice(i,1);hold();s.lat=-ev.target.value;});
  all('[data-lat]').forEach(x=>x.addEventListener('click',()=>{hold();also({lat:+x.dataset.lat},1300);}));
  /* Real photos, laid over the 3D scene. -1 puts them away. */
  function photo(i){
    $('photos').hidden=i<0;if(i<0)return;
    all('#photos figure').forEach((x,j)=>x.hidden=j!==i);all('[data-shots]').forEach((x,j)=>x.hidden=j!==i);
    all('[data-photo]').forEach((x,j)=>x.setAttribute('aria-pressed',j===i));
  }
  all('[data-photo]').forEach(x=>x.addEventListener('click',()=>photo(+x.dataset.photo)));
  /* Choosing a month also flies the moon up to full (or to new, for the sun), so the hit or the miss is easy to see. */
  function month(on){
    hold();eclipse=on;pressMonth();also({turn:on?270:180},900);
    const mid=ch===4?0:180;if(calm){s.e=mid;return;}
    s.e=mod(s.e,360);const from=near(s.e,mid-32);
    to({e:from},900);play='month';stopAt=from+32;
  }
  all('[data-month]').forEach(x=>x.addEventListener('click',()=>month(!!+x.dataset.month)));

  /* Drag the moon, or drag anywhere else to look around. Pinch or scroll to zoom. */
  const pts=new Map();let mode='',pinch=0,flick=[0,0,0];
  const local=ev=>{const r=gl.getBoundingClientRect();return[ev.clientX-r.left,ev.clientY-r.top];};
  const onMoon=(x,y)=>{if(world!=='space'||s.k>.3||sunny||(ch!==1&&ch!==3&&ch!==4))return false;q.copy(space.moon.position).project(cam);return Math.hypot((q.x+1)/2*W-x,(1-q.y)/2*H-y)<Math.max(34,reach(space.moon.position,s.size)*1.4);};
  function pull(x,y){
    let best=1e9,e=s.e;
    for(let i=0;i<360;i++){space.at(i*rad,s.turn*rad,s.tilt,q).project(cam);const d=((q.x+1)/2*W-x)**2+((1-q.y)/2*H-y)**2;if(d<best){best=d;e=i;}}
    const d=near(s.e,e)-s.e;s.e=mod(s.e+d*.55,360);
  }
  const look=(x,y)=>{g.yaw-=x*.28;if(world==='land')g.yaw=clamp(g.yaw,-75,75);/* from behind the sky, the moon would be upside down */g.pitch=clamp(g.pitch+y*.22,world==='land'?4:ch===5?-60:-20,86);};
  /* Move the person to the side of the globe the finger is on */
  function stroll(x,y){q.set(0,0,0).project(tilt.cam);const l=Math.atan2((1-q.y)/2*H-y,Math.max(1,(q.x+1)/2*W-x))/rad;const i=extra.findIndex(o=>o.k==='lat');if(i>=0)extra.splice(i,1);also({lat:clamp(l,-65,65)},180);}
  gl.addEventListener('pointerdown',ev=>{gl.setPointerCapture(ev.pointerId);const p=local(ev);pts.set(ev.pointerId,p);
    if(pts.size===2){const[a,b]=[...pts.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);mode='pinch';}
    else{mode=world==='tilt'?'walk':onMoon(...p)?'moon':'look';if(mode==='walk'){hold();dragged=true;stroll(...p);}if(mode==='moon'){hold();dragged=true;}gl.classList.add('on');}});
  gl.addEventListener('pointermove',ev=>{
    const p=local(ev);if(!pts.has(ev.pointerId)){gl.style.cursor=world==='tilt'||onMoon(...p)?'pointer':'';return;}
    const o=pts.get(ev.pointerId);pts.set(ev.pointerId,p);
    if(mode==='moon')pull(...p);
    if(mode==='walk')stroll(...p);
    if(mode==='look'&&s.k<.5&&!sunny&&!(ch===12&&eye)){seenIt();rate=9;flick=[p[0]-o[0],p[1]-o[1],ev.timeStamp];look(...flick);}
    if(mode==='pinch'&&pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);zoom(pinch/d);pinch=d;}
  });
  const zoom=f=>{seenIt();rate=9;const m=(ch===5&&lunar?NIGHTSIDE:POSE[ch]).dist;g.dist=clamp(g.dist*f,m*.5,m*1.6);};
  for(const n of['pointerup','pointercancel'])gl.addEventListener(n,ev=>{pts.delete(ev.pointerId);if(pts.size===1&&mode==='pinch')mode='look';
    if(!pts.size){if(mode==='look'&&n==='pointerup'&&!calm&&ev.timeStamp-flick[2]<60){rate=3.2;look(flick[0]*6,flick[1]*4);}mode='';gl.classList.remove('on');}});
  gl.addEventListener('wheel',ev=>{ev.preventDefault();zoom(Math.exp(clamp(ev.deltaY,-120,120)*.0012));},{passive:false});

  /* ----- Loop, easing off the resolution if the device struggles ----- */
  let last=0,slow=0,seen=0;
  function frame(now){
    requestAnimationFrame(frame);
    const ms=last?now-last:16;if(LITE&&last&&now-last<22)return;last=now;if(document.hidden||lost)return;
    const dt=Math.min(.05,ms/1e3);if(!calm)time+=dt;
    if(++seen>40&&ms<150){slow=slow*.95+ms*.05;if(slow>(LITE?55:34)&&quality>(LITE===1?.75:.55)){quality*=.8;slow=16;seen=0;size();}}
    step(dt);sliding(dt);aim(dt);if(ch!==6)draw();labels();words();
  }
  back=()=>{last=0;quality=Math.min(quality,.7);size();};
  $('start').disabled=false;$('start').textContent='Start';
  space.update({...s,e:s.e*rad,turn:Math.PI,spin:s.spin*rad},0);
  if(calm)Object.assign(c,{yaw:g.yaw,pitch:g.pitch,dist:g.dist});
  if(LITE&&!await rehearse())return;
  const hash=HASH.indexOf(location.hash.slice(1));
  if(hash>0){world=HOME(hash);enter(hash);Object.assign(c,{yaw:g.yaw,pitch:g.pitch,dist:g.dist});}
  requestAnimationFrame(t=>{frame(t);fade.style.opacity=0;});
}
run().catch(()=>fail('The 3D scene couldn’t start on this device.'));
}

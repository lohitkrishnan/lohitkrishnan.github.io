/* The two 3D worlds: `makeSpace` (sun, Earth, moon) and `makeLand` (a small island under the sky).
   In space: x points away from the sun, y is north, one unit is Earth's radius. */
{
/* How much to ask of the graphics chip: 0 on computers, 1 on phones and tablets, 2 after a phone's graphics gave up once. */
const LITE=self.LITE=Math.max(matchMedia('(pointer:coarse)').matches?1:0,+(()=>{try{return localStorage.getItem('moon-lite-3');}catch{return 0;}})()||0);
const NOISE=`
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
${LITE>1?'float fbm(vec3 p){return .5;}':`float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<${LITE?3:5};i++){s+=a*noise(p);p=p*2.03+1.7;a*=.5;}return s${LITE?'*1.1':''};}`}`;
const VERT=`varying vec2 vUv;varying vec3 vN,vW,vO;
void main(){vUv=uv;vO=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const shader=(o)=>new THREE.ShaderMaterial(o);
const u=v=>({value:v});
const rng=s=>()=>(s=s*16807%2147483647)/2147483647;

/* Some phone chips (Mali, in Pixels) lose their graphics when asked to make a picture's smaller copies: https://issues.chromium.org/issues/40279678
   On phones, make the copies here instead. */
function copies(t){
  if(!LITE)return t;
  let from=t.image,w=from.width,h=from.height;t.mipmaps=[from];
  while(w>1||h>1){w=Math.max(1,w>>1);h=Math.max(1,h>>1);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(from,0,0,w,h);t.mipmaps.push(c);from=c;}
  t.generateMipmaps=false;return t;
}

function texture(src){return new Promise((ok,no)=>new THREE.TextureLoader().load(src,t=>{
  /* Smaller maps on phones: the full set takes over 100 MB of graphics memory */
  const w=LITE>1?1024:2048;
  if(LITE&&t.image.width>w){const c=document.createElement('canvas');c.width=w;c.height=w/2;c.getContext('2d').drawImage(t.image,0,0,w,w/2);t.image=c;}
  t.wrapS=THREE.RepeatWrapping;t.anisotropy=LITE>1?1:LITE?4:8;ok(copies(t));},undefined,no));}

function glow(stops,size){
  const c=document.createElement('canvas');c.width=c.height=256;
  const g=c.getContext('2d'),r=g.createRadialGradient(128,128,0,128,128,128);
  stops.forEach(s=>r.addColorStop(s[0],s[1]));g.fillStyle=r;g.fillRect(0,0,256,256);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:copies(new THREE.CanvasTexture(c)),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));
  s.scale.setScalar(size);return s;
}

/* Stars, thickened along a band for the Milky Way. */
function stars(radius,n){
  const r=rng(11),p=[],a=[],tilt=new THREE.Euler(1.1,.3,.5);
  const gauss=()=>(r()+r()+r()+r()-2)*.7;
  for(let i=0;i<n;i++){
    const v=new THREE.Vector3(),band=i>n*.35;
    if(band){const t=r()*6.283;v.set(Math.cos(t),gauss()*.32,Math.sin(t)).applyEuler(tilt);}
    else v.set(gauss(),gauss(),gauss());
    v.normalize().multiplyScalar(radius);p.push(v.x,v.y,v.z);
    const big=Math.pow(r(),band?14:7);a.push(1.1+big*2.8,band?.34+big:.55+big*.6,r());
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('a',new THREE.Float32BufferAttribute(a,3));
  const m=shader({uniforms:{uT:u(0),uO:u(1),uPx:u(1)},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   vertexShader:`attribute vec3 a;uniform float uT,uPx;varying float vA;varying vec3 vC;void main(){vA=a.y*(.8+.2*sin(uT*(.6+a.z*2.)+a.z*40.));vC=mix(vec3(1.,.86,.7),vec3(.76,.86,1.),a.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=a.x*1.5*uPx;}`,
   fragmentShader:`uniform float uO;varying float vA;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC,vA*uO*(1.-smoothstep(.1,.5,d)));}`});
  const s=new THREE.Points(g,m);s.frustumCulled=false;return s;
}

/* One moon shader for every view: real relief, optional orange highlight, Earth's shadow. */
function moonMaterial(T){
  return shader({transparent:true,uniforms:{map:u(T.moon),rel:u(T.moonN),uSun:u(new THREE.Vector3(-1,0,0)),uFace:u(0),uShadow:u(0),uAmb:u(.02),uFlat:u(.6),uDay:u(0),uO:u(1),uEarth:u(1)},
  vertexShader:VERT,fragmentShader:`uniform sampler2D map,rel;uniform vec3 uSun;uniform float uFace,uShadow,uAmb,uFlat,uDay,uO,uEarth;varying vec2 vUv;varying vec3 vN,vW,vO;uniform mat4 modelMatrix;
  void main(){
   vec3 o=normalize(vO),e=normalize(cross(vec3(0.,1.,0.),o)+1e-5),n=cross(o,e);
   vec2 s=(texture2D(rel,vUv).xy-.502)*1.;
   vec3 b=normalize(mat3(modelMatrix)*normalize(o+(e*s.x+n*s.y)*1.5));
   float g=dot(normalize(vN),uSun),d=dot(b,uSun);
   float lit=smoothstep(-.03,.05,g)*pow(clamp(d,0.,1.),uFlat);
   vec3 c=texture2D(map,vUv).rgb;c=pow(c,vec3(1.45))*1.55;
   vec3 col=c*lit;
   if(uShadow>0.&&vW.x>0.){
     float r=length(vW.yz)/uEarth,ru=1.-.03*vW.x,k=1.-smoothstep(ru-.05,ru+.03,r);
     float deep=1.-smoothstep(0.,ru,r);
     col=mix(col*mix(1.,smoothstep(ru,ru+.5,r)*.5+.5,uShadow),c*lit*mix(vec3(.75,.27,.12),vec3(.42,.11,.05),deep),k*uShadow);
   }
   col+=c*uAmb*vec3(.8,.9,1.1);
   float f=smoothstep(-.012,.012,dot(normalize(vN),normalize(-vW)))*smoothstep(-.012,.012,g);
   col=mix(col,vec3(1.,.62,.05)*(.45+.75*dot(col,vec3(.4))),f*uFace*.85);
   float a=mix(1.,smoothstep(.03,.4,lit),uDay)*uO;
   col=mix(col,mix(col,vec3(1.),.45),uDay);
   gl_FragColor=vec4(col,a);
  }`});
}

self.loadMaps=async()=>{const k=Object.keys(MAPS),t=await Promise.all(k.map(n=>texture(MAPS[n])));return Object.fromEntries(k.map((n,i)=>[n,t[i]]));};

self.makeSpace=T=>{
  const S=new THREE.Scene(),R=5,TILT=1.75;
  const sky=stars(90,6500);S.add(sky);
  const helper=o=>{o.traverse(x=>x.layers.set(1));S.add(o);return o;};

  /* Sun */
  const sunM=shader({uniforms:{uT:u(0)},vertexShader:VERT,fragmentShader:NOISE+`uniform float uT;varying vec3 vN,vW,vO;
   void main(){vec3 p=normalize(vO);float n=fbm(p*5.+vec3(0.,uT*.06,uT*.04)),m=fbm(p*14.-uT*.08+n*2.);
    float v=dot(normalize(vN),normalize(cameraPosition-vW));
    vec3 c=mix(vec3(1.,.42,.02),vec3(1.,.8,.32),smoothstep(.3,.7,n*.6+m*.45));c=mix(c,vec3(1.,.93,.7),smoothstep(.2,1.,v)*.55);gl_FragColor=vec4(c,1.);}`});
  const sun=new THREE.Group();sun.position.x=-9;
  sun.add(new THREE.Mesh(new THREE.SphereGeometry(1.8,64,48),sunM),glow([[0,'rgba(255,190,90,.95)'],[.2,'rgba(255,165,50,.6)'],[.45,'rgba(255,120,20,.16)'],[1,'rgba(255,90,0,0)']],10.4),glow([[0,'rgba(255,170,70,.28)'],[.5,'rgba(255,130,40,.07)'],[1,'rgba(0,0,0,0)']],38));
  helper(sun);

  /* Earth, with drifting clouds and city lights */
  const earthM=shader({uniforms:{day:u(T.earth),night:u(T.night),uT:u(0),uMoon:u(new THREE.Vector3()),uSolar:u(0),uCore:u(.1),uCrowd:u(0),uDusk:u(0),uSun:u(new THREE.Vector3(-1,0,0))},vertexShader:VERT,fragmentShader:NOISE+`uniform sampler2D day,night;uniform float uT,uSolar,uCore,uCrowd,uDusk;uniform vec3 uMoon,uSun;varying vec2 vUv;varying vec3 vN,vW,vO;
   void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW),L=uSun,p=normalize(vO);
    vec3 c=texture2D(day,vUv).rgb;float sea=smoothstep(1.15,1.7,c.b/(c.r+.02));
    c=pow(c,vec3(.85))*1.35;c=mix(c,c*vec3(.75,1.05,1.25)+vec3(0.,.02,.05),sea);
    float g=dot(n,L),l=smoothstep(-.12,.45,g);
    /* The moon's shadow: a wide soft edge around a small dark centre */
    float q0=length(vW.yz-uMoon.yz),sh=uMoon.x<0.&&vW.x<0.?(1.-smoothstep(.1,.62,q0))*.62+(1.-smoothstep(uCore*.7,uCore*1.3,q0))*.36:0.;l*=1.-sh*uSolar;
    vec3 q=p*vec3(2.6,4.2,2.6)+vec3(uT*.012,0.,0.);float w=fbm(q+fbm(q*1.7)*1.6);
    float cl=smoothstep(.5,.78,w)*.92;
    float sp=pow(max(dot(reflect(-L,n),v),0.),28.)*sea*(1.-cl)*(1.-sh*uSolar);
    vec3 d=mix(c,vec3(1.),cl)*l+vec3(1.,.85,.6)*sp*.55;
    d+=vec3(1.,.4,.15)*smoothstep(-.12,.06,g)*(1.-smoothstep(.06,.28,g))*.16;
    vec3 k=texture2D(night,vUv).rgb;k=pow(k,vec3(1.3))*vec3(1.7,1.3,.8)*(1.-cl*.7)+vec3(.012,.018,.035);
    vec3 col=d+k*(1.-smoothstep(-.15,.1,g))+c*vec3(.2,.27,.42)*uDusk*(1.-smoothstep(-.15,.3,g));
    float f=pow(1.-max(dot(n,v),0.),3.);col+=vec3(.25,.55,1.)*f*(.08+.9*smoothstep(-.2,.5,g))*(1.-sh*uSolar);
    float rim=(smoothstep(uCore*1.2,uCore*1.35,q0)-smoothstep(uCore*1.5,uCore*1.7,q0))*step(vW.x,0.)*step(uMoon.x,0.);col+=vec3(.75,.82,1.)*rim*uSolar*.5;
    /* Everyone with the moon in their sky */
    float crowd=smoothstep(-.01,.03,-g);col=mix(col,texture2D(day,vUv).rgb*vec3(1.5,.8,.55)*.75+vec3(.13,.04,.015),crowd*uCrowd*.8);
    gl_FragColor=vec4(col,1.);}`});
  const earth=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),earthM);S.add(earth);
  const air=new THREE.Mesh(new THREE.SphereGeometry(1.13,64,48),shader({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:VERT,
   fragmentShader:`varying vec3 vN,vW;void main(){vec3 n=normalize(vN);float c=max(-dot(n,normalize(cameraPosition-vW)),0.)/.466;gl_FragColor=vec4(vec3(.3,.6,1.)*pow(min(c,1.),3.2)*(.06+.94*smoothstep(-.35,.5,-n.x)),1.);}`}));
  S.add(air);
  /* A person at 45° north on Earth's 0° meridian, for the view from above */
  const pin=new THREE.Group(),white=new THREE.MeshBasicMaterial({color:0xffffff});
  const leg=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,.62,12),white),head=new THREE.Mesh(new THREE.SphereGeometry(.17,16,12),white);
  leg.rotation.z=-Math.PI/2;leg.position.x=1.25;head.position.x=1.68;pin.add(leg,head);pin.position.y=.3;earth.add(pin);

  /* A marker planted in the middle of the side that faces Earth */
  const flag=new THREE.Group(),amber=new THREE.MeshBasicMaterial({color:0xffa500});
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.8,10),amber);pole.rotation.z=Math.PI/2;pole.position.x=1.4;
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.13,20,14),amber);knob.position.x=1.8;
  flag.add(pole,knob);flag.traverse(o=>o.layers.set(1));

  /* Real solar eclipse paths, lying on the globe */
  const spot=(la,lo,r=1)=>{const a=la*Math.PI/180,o=lo*Math.PI/180;return new THREE.Vector3(Math.cos(a)*Math.cos(o)*r,Math.sin(a)*r,-Math.cos(a)*Math.sin(o)*r);};
  const tracks=TRACKS.map(t=>{
    const L=t.line,pts=L.map(q=>spot(q[1],q[2])),t0=L[0][0],t1=L[L.length-1][0],n=160;
    /* Position and half-width at a moment, smoothly between NASA's rows */
    const at=(k,out)=>{const T=t0+(t1-t0)*k;let i=0;while(i<L.length-2&&L[i+1][0]<T)i++;const f=(T-L[i][0])/(L[i+1][0]-L[i][0]),
      p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];
      const h1=(L[i+1][0]-L[Math.max(0,i-1)][0])||1,h2=(L[Math.min(L.length-1,i+2)][0]-L[i][0])||1,h=L[i+1][0]-L[i][0],f2=f*f,f3=f2*f;
      out.set(0,0,0).addScaledVector(p1,2*f3-3*f2+1).addScaledVector(p2,-2*f3+3*f2).addScaledVector(p2,(f3-2*f2+f)*h/h1).addScaledVector(p0,-(f3-2*f2+f)*h/h1).addScaledVector(p3,(f3-f2)*h/h2).addScaledVector(p1,-(f3-f2)*h/h2).normalize();
      return(L[i][3]+(L[i+1][3]-L[i][3])*f)/2/6371;};
    const P=[],K=[],I=[],a=new THREE.Vector3(),b=new THREE.Vector3(),s=new THREE.Vector3();
    for(let i=0;i<=n;i++){const w=at(i/n,a);at(Math.min(1,i/n+.002),b);if(i===n){at(1-.002,s);b.copy(a).add(a).sub(s);}s.crossVectors(b.sub(a),a).normalize().multiplyScalar(w);
      for(const g of[-1,1]){const p=a.clone().addScaledVector(s,g).normalize().multiplyScalar(1.004);P.push(p.x,p.y,p.z);K.push(i/n);}
      if(i<n){const j=i*2;I.push(j,j+1,j+2,j+1,j+3,j+2);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('k',new THREE.Float32BufferAttribute(K,1));g.setIndex(I);
    const m=shader({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{uHead:u(1),uBase:u(0),uO:u(0)},
      vertexShader:`attribute float k;varying float vK;void main(){vK=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float uHead,uBase,uO;varying float vK;void main(){gl_FragColor=vec4(1.,.62,.05,mix(uBase,1.,1.-smoothstep(uHead-.004,uHead+.004,vK))*uO);}`});
    const o=new THREE.Mesh(g,m);o.layers.set(1);o.frustumCulled=false;earth.add(o);
    return{...t,t0,t1,at,mat:m,mesh:o};});
  earth.rotation.order='ZYX';

  /* Moon */
  const moonM=moonMaterial(T);
  const moon=new THREE.Mesh(new THREE.SphereGeometry(1,128,80),moonM);S.add(moon);

  /* Orbit, brighter just behind the moon */
  const ringG=new THREE.TorusGeometry(R,.017,8,240);ringG.rotateX(Math.PI/2);
  const ringM=shader({uniforms:{uTurn:u(Math.PI),uE:u(0),uTilt:u(TILT),uO:u(1)},transparent:true,depthWrite:false,
   vertexShader:`uniform float uTurn,uTilt;varying float vE;void main(){vec3 p=position;vE=atan(p.z,-p.x);p.y+=uTilt*cos(vE-uTurn);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`uniform float uE,uO;varying float vE;void main(){float b=mod(uE-vE,6.28318);float k=.28+.72*exp(-b*1.1);gl_FragColor=vec4(mix(vec3(.8,.78,.74),vec3(1.,.72,.25),exp(-b*1.1)),k*uO);}`});
  const ring=helper(new THREE.Mesh(ringG,ringM));ring.frustumCulled=false;

  /* Earth's path around the sun, for the year scene */
  const yearM=new THREE.MeshBasicMaterial({color:0xcfc6b8,transparent:true,opacity:0,depthWrite:false});
  const yearRing=helper(new THREE.Mesh(new THREE.TorusGeometry(9,.022,8,240),yearM));yearRing.rotation.x=Math.PI/2;yearRing.position.x=-9;

  /* Sunlight as streaks that stop at whatever they hit */
  const N=1500,r=rng(5),sp=[],sa=[];
  for(let i=0;i<N;i++){const near=i<N*.55,q=near?Math.sqrt(r())*1.9:Math.sqrt(r())*7.5,t=r()*6.283,ph=r();for(const k of[0,1]){sp.push(ph,q*Math.sin(t),q*Math.cos(t));sa.push(k);}}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));sg.setAttribute('k',new THREE.Float32BufferAttribute(sa,1));
  const rayM=shader({uniforms:{uT:u(0),uO:u(1),uMoon:u(new THREE.Vector4())},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   vertexShader:`attribute float k;uniform float uT;uniform vec4 uMoon;varying float vA;void main(){float x=-8.6+23.6*fract(position.x+uT*.06);vec3 p=vec3(x+k*.42,position.yz);
    float a=smoothstep(-8.6,-6.6,x)*(1.-smoothstep(9.,15.,x));float q=length(p.yz);
    if(q<1.-.03*max(x,0.)&&x+.42>-sqrt(max(1.-q*q,0.)))a=0.;
    if(length(p.yz-uMoon.yz)<uMoon.w&&x+.42>uMoon.x)a=0.;
    vA=a*k;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`uniform float uO;varying float vA;void main(){gl_FragColor=vec4(1.,.72,.3,vA*uO);}`});
  const rays=helper(new THREE.LineSegments(sg,rayM));rays.frustumCulled=false;

  /* Earth's shadow */
  const cg=new THREE.CylinderGeometry(.52,1,16,64,1,true);cg.rotateZ(-Math.PI/2);cg.translate(8,0,0);
  const coneM=shader({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{uO:u(0)},vertexShader:VERT,
   fragmentShader:`uniform float uO;varying vec3 vN,vW;void main(){float f=1.-abs(dot(normalize(vN),normalize(cameraPosition-vW)));float a=(.16+.6*pow(f,3.))*(1.-smoothstep(7.,15.,vW.x));gl_FragColor=vec4(mix(vec3(.06,.07,.16),vec3(.52,.6,.98),pow(f,3.)),a*uO);}`});
  const cone=helper(new THREE.Mesh(cg,coneM));

  /* The moon's shadow, reaching toward Earth */
  const tail=(r0,r1,len,c)=>{const g=new THREE.CylinderGeometry(r1,r0,len,48,1,true);g.rotateZ(-Math.PI/2);g.translate(len/2,0,0);
    const m=shader({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{uO:u(0)},vertexShader:VERT,
     fragmentShader:`uniform float uO;varying vec3 vN,vW,vO;void main(){float f=1.-abs(dot(normalize(vN),normalize(cameraPosition-vW)));gl_FragColor=vec4(mix(vec3(.03,.03,.09),vec3(${c}),pow(f,3.)),(.2+.6*pow(f,3.))*(1.-smoothstep(${(len*.55).toFixed(1)},${len.toFixed(1)},vO.x))*uO);}`});
    return helper(new THREE.Mesh(g,m));};
  const wideTail=tail(.32,.92,8.5,'.42,.48,.85'),darkTail=tail(.32,.03,5.2,'.7,.76,1.');

  /* The flat plane Earth moves in, and a stem showing the moon's height off it */
  const planeM=new THREE.MeshBasicMaterial({color:0x8fa3ff,transparent:true,opacity:.05,side:THREE.DoubleSide,depthWrite:false});
  const pg=new THREE.CircleGeometry(R,96);pg.rotateX(-Math.PI/2);const plane=helper(new THREE.Mesh(pg,planeM));
  const stemM=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.5});
  const stem=helper(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,1,0)]),stemM));

  const at=(e,turn,tilt,out=new THREE.Vector3())=>out.set(-R*Math.cos(e),tilt*TILT*Math.cos(e-turn),R*Math.sin(e));
  moon.add(flag);
  return{scene:S,sun,tracks,moon,moonM,earth,air,rays,pin,at,R,
    /* s: e, turn, size, tilt, face, shadow, ray, spin (all smoothed by the app) */
    update(s,time){
      at(s.e,s.turn,s.tilt,moon.position).multiplyScalar(1-.52*s.orb);ring.scale.setScalar(1-.52*s.orb);
      /* The model always keeps the sun on one side. For a year, the camera and the stars go round instead, which looks the same. */
      yearM.opacity=.4*s.orb;yearRing.visible=s.orb>.01;sky.rotation.y=-s.year;moon.scale.setScalar(s.size);
      moon.rotation.y=s.e+s.slip;flag.visible=s.flag>.01;flag.scale.setScalar(Math.max(.01,s.flag));earth.rotation.y=s.spin;earth.rotation.z=s.lean;
      sky.material.uniforms.uT.value=sunM.uniforms.uT.value=earthM.uniforms.uT.value=rayM.uniforms.uT.value=time;
      ringM.uniforms.uTurn.value=s.turn;ringM.uniforms.uE.value=s.e;ringM.uniforms.uTilt.value=TILT*s.tilt;ringM.uniforms.uO.value=s.ring;ring.visible=s.ring>.01;sun.children[1].material.opacity=s.ring*(1-.35*s.solar);sun.children[2].material.opacity=s.ring*(1-.75*s.solar);
      rayM.uniforms.uO.value=s.ray;rayM.uniforms.uMoon.value.set(moon.position.x,moon.position.y,moon.position.z,s.size);rays.visible=s.ray>.01;
      coneM.uniforms.uO.value=s.shadow;cone.visible=s.shadow>.01;moonM.uniforms.uShadow.value=s.shadow;
      earthM.uniforms.uSolar.value=s.solar;earthM.uniforms.uMoon.value.copy(moon.position);
      earthM.uniforms.uCrowd.value=s.crowd;earthM.uniforms.uCore.value=.1-.055*s.globe;
      /* On the globe scenes, the shadow follows a real track instead of the moon in the model */
      tracks.forEach((t,i)=>{const now=i===s.track;t.mesh.visible=s.lines>.01;t.mat.uniforms.uO.value=s.lines;t.mat.uniforms.uHead.value=now?s.head:s.all?1.01:-1;t.mat.uniforms.uBase.value=.34;t.mat.uniforms.uO.value*=now||s.all?1:.9;});
      if(s.globe>.5){const t=tracks[s.track],p=earthM.uniforms.uMoon.value;t.at(Math.min(1,Math.max(0,s.head)),p);earth.updateMatrixWorld();p.applyMatrix4(earth.matrixWorld);p.x=-5;earthM.uniforms.uSolar.value=s.solar*s.dim;}
      for(const t of[wideTail,darkTail]){t.position.copy(moon.position);t.visible=s.solar>.01&&s.globe<.5&&moon.position.x<0;}
      const fadeIn=s.solar*Math.max(0,Math.min(1,(-moon.position.x-2.5)/1.5));wideTail.material.uniforms.uO.value=fadeIn*.6;darkTail.material.uniforms.uO.value=fadeIn;
      const flat=Math.max(s.shadow,s.solar)*(1-s.globe);planeM.opacity=.06*flat;stemM.opacity=.5*flat;plane.visible=stem.visible=flat>.01;
      stem.position.set(moon.position.x,0,moon.position.z);stem.scale.y=moon.position.y||.001;
    },px(v){sky.material.uniforms.uPx.value=v;}};
};

/* ---------- The sun as seen from the middle of the moon's shadow ----------
   One flat picture. Lengths are in sun radii; the moon is drawn a little larger, as in a total eclipse. */
self.makeSunView=()=>{
  const S=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const m=shader({depthTest:false,depthWrite:false,uniforms:{uM:u(new THREE.Vector2(9,0)),uVis:u(1),uT:u(0),uAsp:u(1),uS:u(2.6),uC:u(new THREE.Vector2())},
   vertexShader:`varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:NOISE+`uniform vec2 uM,uC;uniform float uVis,uT,uAsp,uS;varying vec2 vP;
   void main(){
    vec2 p=vec2(vP.x*uAsp,vP.y)*uS+uC;float r=length(p),a=fwidth(r)*1.2,dm=length(p-uM);
    float dark=1.-smoothstep(0.,.32,uVis),tot=1.-smoothstep(0.,.012,uVis);
    vec3 sky=mix(mix(vec3(.2,.43,.72),vec3(.42,.65,.86),(1.-smoothstep(-2.6,2.6,p.y))),vec3(.018,.028,.07),dark*.75+tot*.25);
    vec2 g=floor(p*9.),o=fract(p*9.)-.5;float h=hash(vec3(g,3.));
    sky+=step(.965,h)*(1.-smoothstep(.0,.09,length(o-(vec2(hash(vec3(g,7.)),hash(vec3(g,9.)))-.5)*.7)))*tot*.8;
    /* Corona: soft falloff with streamers combed outward */
    vec2 d=p/max(r,.001);
    float s1=fbm(vec3(d*2.6,r*.35-uT*.015)),s2=fbm(vec3(d*9.,r*.8+uT*.02)),pull=1.+.55*abs(d.x)-.2*abs(d.y);
    float c=pow(1./max(r,1.),4.6/pull)*(.35+1.1*s1*s1*2.2)*(.7+.6*s2);
    vec3 corona=vec3(.86,.92,1.)*c*1.25+vec3(1.,.95,.88)*pow(1./max(r,1.),11.)*.7;
    /* The bright disc */
    float n=fbm(vec3(p*5.,uT*.05));vec3 disc=mix(vec3(1.,.74,.26),vec3(1.,.95,.74),sqrt(max(1.-r*r,0.)))+(n-.5)*.12;
    float glow=exp(-max(r-1.,0.)*2.1)*.75*smoothstep(0.,.5,uVis);
    vec3 col=sky+vec3(1.,.82,.5)*glow+corona*tot;
    col=mix(col,disc,1.-smoothstep(1.-a,1.+a,r));
    float cover=1.-smoothstep(1.1-a,1.1+a,dm);
    col=mix(col,mix(sky+vec3(1.,.82,.5)*glow*.35,vec3(.006,.008,.016),max(dark*.6,tot)),cover);
    /* The last bead of sunlight at the rim */
    vec2 b=length(uM)>.001?-normalize(uM):vec2(1.,0.);float bead=smoothstep(0.,.004,uVis)*(1.-smoothstep(.01,.09,uVis)),q=length(p-b);
    col+=vec3(1.,.95,.82)*bead*(exp(-q*q*26.)*1.6+.05/(q+.05)*.5);
    gl_FragColor=vec4(col,1.);}`});
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);quad.frustumCulled=false;S.add(quad);
  return{scene:S,cam,
    /* The share of the sun's disc still showing, from the overlap of two circles */
    visible(x,y){const d=Math.hypot(x,y),R=1.1;if(d>=1+R)return 1;if(d<=R-1)return 0;
      const a=Math.acos((d*d+1-R*R)/(2*d)),b=Math.acos((d*d+R*R-1)/(2*d*R));
      return 1-(a+R*R*b-.5*Math.sqrt((1+R-d)*(d+1-R)*(d-1+R)*(d+1+R)))/Math.PI;},
    set(x,y,vis,time,asp,half,cx,cy){const n=m.uniforms;n.uM.value.set(x,y);n.uVis.value=vis;n.uT.value=time;n.uAsp.value=asp;n.uS.value=half;n.uC.value.set(cx,cy);}};
};

/* ---------- Why the moon looks tipped ----------
   We look the same way as a person watching the moon set, past the edge of Earth, with north up.
   Everyone who sees it on the horizon stands on that edge, so their "up" turns with latitude and the moon stays put.
   Drawn without perspective, because the moon is far enough away that everyone looks in the same direction. */
self.makeTilt=(T,space)=>{
  const S=new THREE.Scene(),D=Math.PI/180,E=52*D,LEAN=14*D,MX=-2.35,HALF=.68;
  /* The sun is toward -x, as in space, and 52 degrees to the right of the moon */
  const ahead=new THREE.Vector3(-Math.cos(E),0,Math.sin(E)),right=new THREE.Vector3(-Math.sin(E),0,-Math.cos(E)),up=new THREE.Vector3(0,1,0),toUs=ahead.clone().negate();
  const page=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,up,toUs)),turn=new THREE.Quaternion(),Z=new THREE.Vector3(0,0,1);
  const at=(x,y,z,o=new THREE.Vector3())=>o.set(0,0,0).addScaledVector(right,x).addScaledVector(up,y).addScaledVector(toUs,z);
  const sky=stars(90,2600);sky.scale.setScalar(.06);at(-1,0,-20,sky.position);S.add(sky);

  const earthM=space.earth.material.clone();earthM.uniforms.day.value=T.earth;earthM.uniforms.night.value=T.night;earthM.uniforms.uDusk.value=1;
  const earth=new THREE.Mesh(space.earth.geometry,earthM);S.add(earth,new THREE.Mesh(space.air.geometry,space.air.material));

  const moonM=moonMaterial(T);moonM.uniforms.uAmb.value=.06;moonM.uniforms.uFlat.value=.32;
  const moon=new THREE.Mesh(new THREE.SphereGeometry(.4,64,40),moonM);at(MX,0,-3,moon.position);moon.rotation.y=E;S.add(moon);

  /* The person, seen from behind */
  const paint=c=>new THREE.MeshBasicMaterial({color:c}),person=new THREE.Group(),skin=paint(0xf0c9a0),coat=paint(0xffa500),dark=paint(0x39424f);
  const bit=(g,m,x,y,z=0,rz=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.z=rz;person.add(o);};
  bit(new THREE.CylinderGeometry(.021,.021,.14,8),dark,-.029,.07);bit(new THREE.CylinderGeometry(.021,.021,.14,8),dark,.029,.07);
  bit(new THREE.CylinderGeometry(.045,.062,.16,12),coat,0,.21);bit(new THREE.CylinderGeometry(.016,.016,.14,8),coat,-.072,.21,0,-.28);bit(new THREE.CylinderGeometry(.016,.016,.14,8),coat,.072,.21,0,.28);
  bit(new THREE.SphereGeometry(.056,16,12),skin,0,.345);bit(new THREE.SphereGeometry(.059,16,12),dark,0,.357,.012);
  S.add(person);

  /* What they see: a frame around the moon with the ground along its foot. It turns with the person. */
  const frame=new THREE.Group(),line=paint(0xffa500);at(MX,0,-2,frame.position);S.add(frame);
  const flat=(g,m,x,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);frame.add(o);return o;};
  flat(new THREE.PlaneGeometry(2*HALF,2*HALF),shader({transparent:true,depthWrite:false,vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;void main(){float h=clamp((vUv.y-.11)/.89,0.,1.);gl_FragColor=vec4(mix(vec3(.62,.3,.13),vec3(.07,.1,.2),smoothstep(0.,.42,h)),.62);}`}),0,0,-2.5);
  const W=.018;for(const[w,h,x,y]of[[2*HALF+W,W,0,HALF],[2*HALF+W,W,0,-HALF],[W,2*HALF,HALF,0],[W,2*HALF,-HALF,0]])flat(new THREE.PlaneGeometry(w,h),line,x,y,.1);
  const land=paint(0x0c1210);flat(new THREE.PlaneGeometry(2*HALF,.22*HALF),land,0,-.89*HALF,0);
  const rr=rng(9);for(let i=0;i<13;i++){const h=.05+rr()*.07;flat(new THREE.ConeGeometry(h*.34,h,5),land,-HALF+.06+i*(2*HALF-.12)/12,-.78*HALF+h*.42,0);}
  /* "Up", on the frame and on the person */
  const arrow=(o,y,k)=>{const a=new THREE.Mesh(new THREE.ConeGeometry(.055*k,.11*k,16),line),b=new THREE.Mesh(new THREE.PlaneGeometry(.018,.1),line);b.position.set(0,y+.05,.1);a.position.set(0,y+.1+.05*k,.1);o.add(b,a);};
  arrow(frame,HALF,1);arrow(person,.44,.8);

  const cam=new THREE.OrthographicCamera(-1,1,1,-1,1,120),eye=new THREE.OrthographicCamera(-HALF,HALF,HALF,-HALF,1,120);
  at(0,0,50,cam.position);cam.quaternion.copy(page);at(MX,0,50,eye.position);
  /* Longitude for each latitude on a walk through London, Mumbai and Sydney */
  const lon=l=>l>=52?0:l>=19?(52-l)/33*72.9:l>=-34?72.9+(19-l)/53*78.3:151.2;
  const west=Math.atan2(-(-right.z*Math.cos(LEAN)+toUs.z*Math.sin(LEAN)),-right.x*Math.cos(LEAN)+toUs.x*Math.sin(LEAN));
  return{scene:S,cam,eye,person,moon,HALF,px(k){sky.material.uniforms.uPx.value=k;},at,MX,
    update(lat,time){
      const a=lat*D;turn.setFromAxisAngle(Z,Math.PI/2-a);
      at(-Math.cos(a)*Math.cos(LEAN)*1.004,Math.sin(a)*1.004,Math.cos(a)*Math.sin(LEAN)*1.004,person.position);
      person.quaternion.copy(page).multiply(turn);frame.quaternion.copy(person.quaternion);eye.quaternion.copy(person.quaternion);
      earth.rotation.y=west-lon(lat)*D;earthM.uniforms.uT.value=sky.material.uniforms.uT.value=time;
    },
    /* Fit the globe and the moon into the clear part of the picture: `mid` is its middle, w and h its size, H the full height, all in pixels */
    fit(mid,w,h,W,H){const k=Math.min(w/4.35,h/2.95),x=-1.3;cam.left=x-mid/k;cam.right=x+(W-mid)/k;cam.top=h/2/k;cam.bottom=(h/2-H)/k;cam.updateProjectionMatrix();cam.updateMatrixWorld();}};
};

/* ---------- Why most months have no eclipse ----------
   As in space, the sun stays toward -x of Earth and the camera goes round instead.
   The moon's path is a tilted ring whose crossing line keeps pointing the same way among the stars. */
self.makeSeasons=(T,space)=>{
  const S=new THREE.Scene(),P=4.2,R=1.7,A=1,BALL=.3,D=Math.PI/180;
  const sky=stars(90,3500);S.add(sky);
  const sun=space.sun.clone();sun.scale.setScalar(.36);sun.position.set(-P,0,0);S.add(sun);
  const earth=new THREE.Mesh(space.earth.geometry,space.earth.material),air=new THREE.Mesh(space.air.geometry,space.air.material);earth.scale.setScalar(BALL);air.scale.setScalar(BALL);S.add(earth,air);
  const moonM=moonMaterial(T);moonM.uniforms.uAmb.value=.16;moonM.uniforms.uEarth.value=BALL;moonM.uniforms.uShadow.value=1;
  const moon=new THREE.Mesh(new THREE.SphereGeometry(.14,48,32),moonM);S.add(moon);
  const see=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:THREE.DoubleSide,depthWrite:false});
  /* Earth's path, and the flat sheet it lies in */
  const path=new THREE.Mesh(new THREE.TorusGeometry(P,.014,6,200),see(0xcfc6b8,.5));path.rotation.x=Math.PI/2;path.position.x=-P;S.add(path);
  const sheet=new THREE.Mesh(new THREE.CircleGeometry(P+R+.25,96),see(0x5f7dff,.09));sheet.rotation.x=-Math.PI/2;sheet.position.x=-P;S.add(sheet);
  /* The moon's path: bright above the sheet, blue below it */
  const n=160,pos=[],ix=[],W=.022;
  for(let i=0;i<=n;i++){const e=i/n*2*Math.PI;for(const w of[R-W,R+W])pos.push(-w*Math.cos(e),A*Math.cos(e)*w/R,w*Math.sin(e));if(i<n){const j=2*i;ix.push(j,j+1,j+2,j+1,j+3,j+2);}}
  const loop=new THREE.BufferGeometry();loop.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));loop.setIndex(ix);
  const fan=[0,0,0],fx=[];for(let i=0;i<=n;i++){const e=i/n*2*Math.PI;fan.push(-R*Math.cos(e),A*Math.cos(e),R*Math.sin(e));if(i)fx.push(0,i,i+1);}
  const disc=new THREE.BufferGeometry();disc.setAttribute('position',new THREE.Float32BufferAttribute(fan,3));disc.setIndex(fx);
  const loopM=()=>shader({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{uO:u(1)},vertexShader:`varying float vY;void main(){vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uO;varying float vY;void main(){gl_FragColor=vec4(mix(vec3(.42,.56,1.),vec3(1.,.95,.84),smoothstep(-.06,.06,vY)),uO);}`});
  const bar=new THREE.CylinderGeometry(.016,.016,2*R*1.16,8);bar.rotateX(Math.PI/2);
  const orbit=new THREE.Group(),barM=see(0xffa500,1);orbit.add(new THREE.Mesh(loop,loopM()),new THREE.Mesh(disc,see(0xfff0d0,.1)),new THREE.Mesh(bar,barM));S.add(orbit);
  /* The same path at other times of year, to show that its lean never turns */
  const ghosts=[...Array(5)].map((_,i)=>{const g=new THREE.Group(),m=loopM(),b=see(0xffa500,.3);g.add(new THREE.Mesh(loop,m),new THREE.Mesh(bar,b));S.add(g);return{g,m,b,a:(i+1)*60*D};});
  /* Shadows: Earth's, and the moon's when it is on the sun's side */
  const shade=(r0,r1,len)=>{const g=new THREE.CylinderGeometry(r1,r0,len,40,1,true);g.rotateZ(-Math.PI/2);g.translate(len/2,0,0);const o=new THREE.Mesh(g,see(0x7f93ff,.26));S.add(o);return o;};
  const dark=shade(BALL,BALL*.8,2.5),thin=shade(.13,.04,1.95);
  const side=new THREE.OrthographicCamera(-2.6,2.6,2.6,-2.6,.1,60);side.position.set(0,0,30);
  const far=new THREE.PerspectiveCamera(40,1,.05,250);
  return{scene:S,side,far,/* the side view shows only this month's path */only(v){for(const h of ghosts)h.g.visible=!v;path.visible=!v;},px(k){sky.material.uniforms.uPx.value=k;},
    /* e and turn as in space, both in radians; hit is 0 to 1 while an eclipse is on */
    update(e,turn,year,hit,time){
      moon.position.set(-R*Math.cos(e),A*Math.cos(e-turn),R*Math.sin(e));moon.rotation.y=e;orbit.rotation.y=turn;sky.rotation.y=-year;
      earth.rotation.y=space.earth.rotation.y;moonM.uniforms.uShadow.value=1;
      for(const h of ghosts){h.g.position.set(-P+P*Math.cos(h.a),0,-P*Math.sin(h.a));h.g.rotation.y=turn;h.m.uniforms.uO.value=.3;}
      /* How squarely the crossing line points at the sun */
      const line=Math.abs(Math.sin(turn));barM.opacity=.35+.65*Math.max(0,(line-.9)/.1);
      thin.position.copy(moon.position);thin.visible=moon.position.x<-R*.55;
      const near=Math.max(0,(Math.abs(moon.position.x)/R-.8)/.2);
      thin.material.opacity=.15+.3*near;dark.material.opacity=.24;
      for(const o of[thin,dark])o.material.color.set(0x7f93ff);
      if(hit>0)(e>Math.PI/2&&e<Math.PI*1.5?dark:thin).material.color.lerp(new THREE.Color(0xffa500),hit);
      sky.material.uniforms.uT.value=time;
    },
    /* Side-on, filling the clear part of the picture */
    fit(mid,w,h,W,H){const k=Math.min(w/4.7,h/2.9);side.left=-mid/k;side.right=(W-mid)/k;side.top=h/2/k;side.bottom=(h/2-H)/k;side.updateProjectionMatrix();side.updateMatrixWorld();}};
};

/* ---------- The ring of stars, cut into 12 months and 27 nakshatras ----------
   Earth is in the middle, as in the sky we see. Longitude runs anticlockwise from +x, seen from the north. */
self.makeRing=(T,space)=>{
  const S=new THREE.Scene(),SUN=2.95,MOON=1.75,D=Math.PI/180,dir=(a,k,y=0,o=new THREE.Vector3())=>o.set(Math.cos(a*D)*k,y,-Math.sin(a*D)*k);
  const sky=stars(90,5000);S.add(sky);
  const m=shader({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uS:u(0),uM:u(0)},vertexShader:`varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float uS,uM;varying vec2 vP;
    float line(float d,float w){float a=fwidth(d);return 1.-smoothstep(w,w+a*1.5,abs(d));}
    float cut(float t,float r,float n){float f=abs(fract(t*n+.5)-.5)/n*6.28318*r;float a=max(length(fwidth(vP))*.7,.002);return 1.-smoothstep(.012,.012+a,f);}
    void main(){float r=length(vP),t=fract(atan(-vP.y,vP.x)/6.283185+1.);
     float inner=step(3.95,r)*step(r,4.75),outer=step(4.75,r)*step(r,5.4);
     float sunIn=step(floor(uS*12.),t*12.)*step(t*12.,floor(uS*12.)+1.),moonIn=step(floor(uM*27.),t*27.)*step(t*27.,floor(uM*27.)+1.);
     vec4 c=vec4(.55,.6,.75,.1*(inner+outer));
     c=mix(c,vec4(1.,.6,.05,.55),inner*sunIn);c=mix(c,vec4(.6,.76,1.,.7),outer*moonIn);
     if(r<3.95&&r>.5){c=vec4(1.,.6,.05,.13*sunIn);c=mix(c,vec4(.6,.76,1.,.3),moonIn*(sunIn>.5?.8:1.)*step(.5,r));}
     if(r>=3.95&&r<4.75&&moonIn>.5&&sunIn<.5)c=mix(c,vec4(.6,.76,1.,.24),.8);
     float l=max(max(line(r-3.95,.012),line(r-4.75,.012)),line(r-5.4,.012));l=max(l,max(inner*cut(t,r,12.),outer*cut(t,r,27.)));
     c=mix(c,vec4(.86,.84,.8,.75),l);if(r>5.45)discard;gl_FragColor=c;}`});
  const g=new THREE.PlaneGeometry(11,11);g.rotateX(-Math.PI/2);const band=new THREE.Mesh(g,m);S.add(band);
  const sun=space.sun.clone();sun.scale.setScalar(.27);S.add(sun);
  const earthM=space.earth.material.clone();earthM.uniforms.day.value=T.earth;earthM.uniforms.night.value=T.night;earthM.uniforms.uDusk.value=.5;
  const earth=new THREE.Mesh(space.earth.geometry,earthM);earth.scale.setScalar(.46);S.add(earth);
  const moonM=moonMaterial(T);moonM.uniforms.uAmb.value=.1;moonM.uniforms.uFlat.value=.32;
  const moon=new THREE.Mesh(new THREE.SphereGeometry(.34,64,40),moonM);S.add(moon);
  /* The two hands of the clock */
  const hand=(c,from,to)=>{const h=new THREE.CylinderGeometry(.02,.02,to-from,8);h.rotateZ(Math.PI/2);h.translate((from+to)/2,0,0);const o=new THREE.Mesh(h,new THREE.MeshBasicMaterial({color:c}));S.add(o);return o;};
  const slow=hand(0xffa500,.46,4.75),fast=hand(0x9cc0ff,.46,5.4);
  /* Faint hands where the sun and moon were on another day */
  const wasS=hand(0xffa500,.46,4.75),wasM=hand(0x9cc0ff,.46,5.4);for(const h of[wasS,wasM]){h.material.transparent=true;h.material.opacity=.42;h.visible=false;h.position.y=-.03;}
  let was=null;
  const eye=new THREE.PerspectiveCamera(40,1,.02,250);
  return{scene:S,eye,dir,px(k){sky.material.uniforms.uPx.value=k;},before(p){was=p;if(p){wasS.rotation.y=p.sun*D;wasM.rotation.y=p.moon*D;}},
    only(v){for(const o of[band,sun,earth,slow,fast])o.visible=!v;wasS.visible=wasM.visible=!v&&!!was;moonM.uniforms.uAmb.value=v?.03:.1;},
    update(a,b,time){
      m.uniforms.uS.value=a/360;m.uniforms.uM.value=b/360;dir(a,SUN,0,sun.position);dir(b,MOON,0,moon.position);slow.rotation.y=a*D;fast.rotation.y=b*D;
      dir(a,1,0,moonM.uniforms.uSun.value);earthM.uniforms.uSun.value.copy(moonM.uniforms.uSun.value);moon.rotation.y=(b+180)*D;earth.rotation.y=space.earth.rotation.y;
      dir(b,MOON-9,0,eye.position);eye.fov=2*Math.asin(.34/9)/D*1.3;/* from far off, so thin crescents show */eye.lookAt(moon.position);eye.updateProjectionMatrix();
      earthM.uniforms.uT.value=sky.material.uniforms.uT.value=time;
    }};
};

/* ---------- The island ---------- */
self.makeLand=T=>{
  const S=new THREE.Scene(),r=rng(23),RAD=5,ARC=6.9,LEAN=.5;
  const std=(c,o)=>new THREE.MeshStandardMaterial({color:c,flatShading:true,roughness:.95,...o});
  const add=(g,m,x=0,y=0,z=0,p=S)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;};
  const skyM=shader({side:THREE.BackSide,depthWrite:false,uniforms:{top:u(new THREE.Color()),low:u(new THREE.Color()),sunD:u(new THREE.Vector3()),warm:u(0)},vertexShader:VERT,
   fragmentShader:`uniform vec3 top,low,sunD;uniform float warm;varying vec3 vW;void main(){vec3 d=normalize(vW-cameraPosition);float h=clamp((d.y+.55)/.95,0.,1.);vec3 c=mix(low,top,pow(h,.8));
    float s=max(dot(d,sunD),0.);c+=vec3(1.,.5,.18)*(pow(s,5.)*.45+pow(s,30.)*.4)*warm;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/200.;gl_FragColor=vec4(c,1.);}`});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(80,32,24),skyM);S.add(dome);
  const st=stars(70,3500);S.add(st);

  const pond=[1.9,.5,1.15];
  const wob=(x,z)=>Math.sin(x*1.3+z*.7)*.5+Math.sin(z*1.9-x*.6+2.)*.3+Math.sin(x*2.7+1.)*.2;
  const height=(x,z)=>{const d=Math.hypot(x,z),b=Math.max(0,d-1.7)/3.3;let h=.06+.1*wob(x,z)*Math.min(1,d/2)+Math.max(0,wob(x*.8+4,z*.8))*.85*b*(d<4.9?1:.6);
    const p=Math.hypot(x-pond[0],(z-pond[1])*1.25)/pond[2];return p<1.5?h*Math.max(0,p-.85)/.65-.22*Math.max(0,1-p*p):h;};
  const g=new THREE.PlaneGeometry(11,11,74,74);g.rotateX(-Math.PI/2);
  const P=g.attributes.position,col=[],ca=new THREE.Color();
  for(let i=0;i<P.count;i++){let x=P.getX(i)+(r()-.5)*.09,z=P.getZ(i)+(r()-.5)*.09;const d=Math.hypot(x,z);if(d>RAD){x*=RAD/d;z*=RAD/d;}
    const h=height(x,z);P.setXYZ(i,x,d>RAD?-.12:h,z);const p=Math.hypot(x-pond[0],(z-pond[1])*1.25)/pond[2];
    p<1.12?ca.set('#cdb98a'):ca.set('#5f8f3e').lerp(new THREE.Color('#9db04e'),Math.min(1,Math.max(0,h*1.1+r()*.35-.05)));col.push(ca.r,ca.g,ca.b);}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
  const land=add(g,std(0xffffff,{vertexColors:true}));
  /* Rock underneath */
  const pts=[[5,-.05],[4.95,-.35],[4.3,-.9],[3.3,-1.5],[2,-2.2],[.9,-2.8],[0,-3.1]].map(p=>new THREE.Vector2(...p));
  const rock=new THREE.LatheGeometry(pts,40),Q=rock.attributes.position;
  for(let i=0;i<Q.count;i++){const a=Math.atan2(Q.getZ(i),Q.getX(i)),y=Q.getY(i);if(y<-.1){const k=1+.13*Math.sin(a*7+y*3)+.08*Math.sin(a*13-y*5);Q.setX(i,Q.getX(i)*k);Q.setZ(i,Q.getZ(i)*k);Q.setY(i,y*(1+.12*Math.sin(a*5)));}}
  rock.computeVertexNormals();add(rock,std('#7c6350',{side:THREE.DoubleSide}));
  const wg=new THREE.CircleGeometry(pond[2]*1.02,36);wg.rotateX(-Math.PI/2);const water=add(wg,new THREE.MeshStandardMaterial({color:'#3d86a8',roughness:.12,metalness:.25}),pond[0],-.035,pond[1]);water.scale.z=.8;water.castShadow=false;

  /* Trees */
  const spots=[];for(let i=0;i<700&&spots.length<78;i++){const a=r()*6.283,d=1.7+Math.sqrt(r())*3.05,x=Math.cos(a)*d,z=Math.sin(a)*d;
    if(Math.hypot(x-pond[0],z-pond[1])<1.5||(z>1.2&&Math.abs(x)<1.5)||Math.hypot(x+1.6,z-.2)<1.1||(Math.abs(x)<.9&&z<0&&z>-3))continue;
    if(spots.some(s=>Math.hypot(s[0]-x,s[1]-z)<.36))continue;spots.push([x,z,.6+r()*.65]);}
  const inst=(geo,mat,y,sc)=>{const m=new THREE.InstancedMesh(geo,mat,spots.length),o=new THREE.Object3D();
    spots.forEach((s,i)=>{o.position.set(s[0],height(s[0],s[1])+y*s[2],s[1]);o.scale.setScalar(s[2]*sc);o.rotation.y=i*2.4;o.updateMatrix();m.setMatrixAt(i,o.matrix);if(geo.type==='ConeGeometry')m.setColorAt(i,new THREE.Color().setHSL(.27+.08*((i*7%10)/10),.42,.24+.1*((i*3%10)/10)));});
    m.castShadow=m.receiveShadow=true;S.add(m);};
  inst(new THREE.CylinderGeometry(.045,.06,.3,6),std('#6b4a31'),.12,1);
  inst(new THREE.ConeGeometry(.3,.55,7),std(0xffffff),.45,1);inst(new THREE.ConeGeometry(.23,.46,7),std(0xffffff),.75,1);inst(new THREE.ConeGeometry(.15,.36,7),std(0xffffff),1.02,1);

  /* House */
  const H=new THREE.Group();H.position.set(-1.6,height(-1.6,.2)-.03,.2);H.rotation.y=.35;S.add(H);
  add(new THREE.BoxGeometry(1,.62,.8),std('#efe3cd'),0,.31,0,H);
  const roof=new THREE.Shape([new THREE.Vector2(-.52,0),new THREE.Vector2(0,.5),new THREE.Vector2(.52,0)]);
  const rg=new THREE.ExtrudeGeometry(roof,{depth:1.2,bevelEnabled:false});rg.translate(0,0,-.6);rg.rotateY(Math.PI/2);add(rg,std('#b5482f'),0,.6,0,H);
  add(new THREE.BoxGeometry(.14,.42,.14),std('#8d6a55'),.28,.98,.12,H);add(new THREE.BoxGeometry(.2,.38,.03),std('#6a4229'),-.22,.19,.405,H);
  const win=new THREE.MeshStandardMaterial({color:'#4b5a66',emissive:'#ffb347',emissiveIntensity:0});
  for(const[x,y,z,a]of[[.2,.34,.405,0],[.505,.34,0,Math.PI/2],[-.505,.34,0,Math.PI/2],[.1,.34,-.405,0]]){const w=add(new THREE.BoxGeometry(.24,.22,.02),win,x,y,z,H);w.rotation.y=a;w.castShadow=false;}
  const lamp=new THREE.PointLight('#ffa94d',0,4,1.6);lamp.position.set(.25,.4,.85);H.add(lamp);

  /* Someone with a telescope, facing south (away from the default camera) */
  const M=new THREE.Group();M.position.set(0,height(0,.1),.1);S.add(M);M.scale.setScalar(1.25);
  add(new THREE.CapsuleGeometry(.1,.26,4,10),std('#d8662c'),0,.33,0,M);add(new THREE.SphereGeometry(.095,14,10),std('#c98f66'),0,.65,0,M);
  add(new THREE.SphereGeometry(.102,14,10,0,6.3,0,1.6),std('#33241b'),0,.665,.012,M);
  for(const x of[-.05,.05])add(new THREE.CylinderGeometry(.04,.035,.2,8),std('#2f3b4c'),x,.09,0,M);
  const tube=add(new THREE.CylinderGeometry(.055,.045,.5,12),std('#f2efe8'),.27,.52,-.18,M);tube.rotation.x=-.85;
  for(let i=0;i<3;i++){const a=i*2.09,l=add(new THREE.CylinderGeometry(.012,.012,.5,6),std('#33302b'),.27+Math.cos(a)*.09,.23,-.18+Math.sin(a)*.09,M);l.rotation.z=Math.cos(a)*.36;l.rotation.x=-Math.sin(a)*.36;}

  /* Clouds */
  const cloudM=std('#ffffff',{transparent:true,roughness:1}),clouds=[];
  for(let i=0;i<5;i++){const c=new THREE.Group();for(let j=0;j<5;j++){const b=add(new THREE.IcosahedronGeometry(.28+r()*.24,1),cloudM,(j-2)*.33,r()*.14,r()*.3-.15,c);b.receiveShadow=false;b.scale.y=.62;}S.add(c);clouds.push([c,r()*6.28,3.2+r()*1.8,2.5+r()*.9]);}

  /* The shared path of sun and moon */
  const pathM=shader({transparent:true,depthWrite:false,vertexShader:VERT,fragmentShader:`varying vec3 vW;void main(){gl_FragColor=vec4(1.,1.,1.,vW.y>0.?.42:.14);}`});
  const tg=new THREE.TorusGeometry(ARC,.014,6,200);const path=new THREE.Mesh(tg,pathM);path.rotation.x=-LEAN;S.add(path);

  const sunMat=new THREE.MeshBasicMaterial({color:'#ffb020',transparent:true}),sun=new THREE.Mesh(new THREE.SphereGeometry(.52,32,24),sunMat);
  const halo=glow([[0,'rgba(255,225,150,1)'],[.18,'rgba(255,190,80,.6)'],[.5,'rgba(255,140,40,.13)'],[1,'rgba(255,110,0,0)']],4.6);S.add(sun,halo);
  const moonM=moonMaterial(T),moon=new THREE.Mesh(new THREE.SphereGeometry(.62,96,64),moonM);S.add(moon);
  const shine=glow([[0,'rgba(190,210,255,.55)'],[.3,'rgba(150,180,255,.2)'],[1,'rgba(90,120,255,0)']],4.2);S.add(shine);

  const key=new THREE.DirectionalLight('#fff',0);key.castShadow=!LITE;key.shadow.mapSize.set(LITE?1024:2048,LITE?1024:2048);key.shadow.bias=-.0006;key.shadow.normalBias=.03;
  Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:30});
  const hemi=new THREE.HemisphereLight('#bcd8ff','#5d5a3a',1),blue=new THREE.DirectionalLight('#9db8ff',0);S.add(key,key.target,hemi,blue);

  const C=(...a)=>a.map(x=>new THREE.Color().setStyle(x,THREE.LinearSRGBColorSpace));
  const NIGHT=C('#070b1c','#1a2140'),DUSK=C('#35406f','#e88a4e'),DAY=C('#2f77b8','#b9dcec');
  const clamp=v=>Math.max(0,Math.min(1,v));
  const on=(H,o)=>o.set(Math.sin(H)*ARC,Math.cos(H)*ARC*Math.cos(LEAN),-Math.cos(H)*ARC*Math.sin(LEAN));
  const v=new THREE.Vector3(),w=new THREE.Vector3(),up=new THREE.Vector3(),z=new THREE.Vector3(),B=new THREE.Matrix4();
  return{scene:S,sun,moon,
    /* Hs, Hm: hour angles of sun and moon; e: phase angle */
    update(Hs,Hm,e,time,cam){
      on(Hs,sun.position);on(Hm,moon.position);halo.position.copy(sun.position);shine.position.copy(moon.position);
      const s=Math.cos(Hs),m=Math.cos(Hm),day=clamp(s/.32),night=clamp(-s/.28),full=(1-Math.cos(e))/2;
      const a=s>0?DUSK:NIGHT,b=s>0?DAY:DUSK,k=s>0?day:1-night;
      skyM.uniforms.top.value.copy(a[0]).lerp(b[0],k);skyM.uniforms.low.value.copy(a[1]).lerp(b[1],k);
      skyM.uniforms.sunD.value.copy(sun.position).sub(cam.position).normalize();skyM.uniforms.warm.value=clamp((s+.25)/.3)*(1-.55*day);
      st.material.uniforms.uO.value=night;st.material.uniforms.uT.value=time;
      const gs=clamp((s+.1)/.16);sunMat.opacity=.16+.84*gs;halo.material.opacity=gs;
      key.position.copy(sun.position).multiplyScalar(1.7);key.position.y=Math.max(key.position.y,.8);key.intensity=3.1*clamp((s+.03)/.2);key.color.setRGB(1,.62+.36*day,.34+.58*day);
      hemi.intensity=.22+1.25*clamp((s+.25)/.6);hemi.color.setRGB(.55+.2*day,.65+.2*day,1);
      blue.position.copy(moon.position);blue.intensity=1.5*night*full*clamp(m/.15);
      win.emissiveIntensity=2.2*clamp((.18-s)/.2);lamp.intensity=3.2*clamp((.18-s)/.2);
      cloudM.opacity=.25+.65*clamp((s+.3)/.5);clouds.forEach(c=>{const q=c[1]+time*.018;c[0].position.set(Math.cos(q)*c[2],c[3],Math.sin(q)*c[2]);c[0].rotation.y=-q+1.57;});
      /* Turn the moon so we see what the person sees: near side out, bright edge toward the sun's side of the path. */
      v.copy(cam.position).sub(moon.position).normalize();w.set(Math.cos(Hm),-Math.sin(Hm)*Math.cos(LEAN),Math.sin(Hm)*Math.sin(LEAN));
      w.addScaledVector(v,-w.dot(v)).normalize();up.crossVectors(v,w);z.crossVectors(v,up);B.makeBasis(v,up,z);moon.quaternion.setFromRotationMatrix(B);
      moonM.uniforms.uSun.value.copy(v).multiplyScalar(-Math.cos(e)).addScaledVector(w,Math.sin(e));
      moonM.uniforms.uDay.value=clamp((s+.2)/.4);const gm=clamp((m+.1)/.16);moonM.uniforms.uO.value=.16+.84*gm;moonM.uniforms.uAmb.value=.05;moonM.uniforms.uFlat.value=.32;
      shine.material.opacity=night*full*gm;
    },px(v){st.material.uniforms.uPx.value=v;}};
};
}

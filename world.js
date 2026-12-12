import { MAP, PLACES } from './config.js';

// Three.js is loaded only when the island is needed; the invitation works without it.
// Keep 2D map coordinates on the wire for compatibility with the activity protocol.
let engine;
export async function loadWorldEngine(){
  try { engine ??= import('https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js'); return await engine; }
  catch { engine=undefined; throw new Error('The 3D engine could not load. Check your internet connection and reload.'); }
}
const S=.025, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const X=x=>(x-MAP.centerX)*S, Z=y=>(y-MAP.centerY)*S;
const buildings=p=>!['garden','bench','lagoon'].includes(p.icon);
export function walkable(x,y){
  const m=MAP,l=m.lagoon;
  return Number.isFinite(x)&&Number.isFinite(y)&&((x-m.centerX)/m.radiusX)**2+((y-m.centerY)/m.radiusY)**2<=.94 && ((x-l.x)/l.rx)**2+((y-l.y)/l.ry)**2>=1.06 && !PLACES.some(p=>buildings(p)&&Math.abs(x-p.x)<48&&Math.abs(y-(p.y-56))<35);
}
// Breadth-first routing on a small grid, with an extra check for each diagonal/corner.
export function findRoute(x,y,id){
  const p=PLACES.find(p=>p.id===id);if(!p||!walkable(p.x,p.y))return [];
  const cell=16,cols=Math.floor(MAP.width/cell)+1,rows=Math.floor(MAP.height/cell)+1;
  const point=k=>({x:k%cols*cell,y:Math.floor(k/cols)*cell});
  const nearest=(x,y)=>{let best=-1,d=Infinity;for(let k=0;k<cols*rows;k++){const q=point(k),dd=Math.hypot(q.x-x,q.y-y);if(dd<d&&walkable(q.x,q.y)){d=dd;best=k;}}return best;};
  const start=nearest(x,y),end=nearest(p.x,p.y);if(start<0||end<0)return [];
  const queue=[start],parents=new Map([[start,-1]]);
  for(let i=0;i<queue.length&&!parents.has(end);i++){const k=queue[i],xx=k%cols,yy=Math.floor(k/cols);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=xx+dx,b=yy+dy,n=b*cols+a;if(a<0||b<0||a>=cols||b>=rows||parents.has(n)||!walkable(a*cell,b*cell))continue;parents.set(n,k);queue.push(n);}}
  if(!parents.has(end))return [];const route=[];for(let k=end;k!==-1;k=parents.get(k))route.unshift(point(k));route.push({x:p.x,y:p.y});return route;
}
export function createWorld({THREE:T,role,names,onMove,onNear,onInteract}){
  const mount=document.getElementById('game');const other=role==='host'?'guest':'host';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
  const scene=new T.Scene();scene.background=new T.Color(0xf4c7bc);scene.fog=new T.Fog(0xf4c7bc,36,70);
  const camera=new T.PerspectiveCamera(45,1,.1,100);const focus=new T.Vector3();
  let angle=0,zoom=1,frame=0,dead=false,near=null,ride=null,route=[],last=0,prev=0;
  const clean=[],held=new Set(),input={x:0,y:0},labels=[],materialCache=new Map(),geoCache=new Map();
  const local={x:MAP.spawn[role][0],y:MAP.spawn[role][1]},remote={x:MAP.spawn[other][0],y:MAP.spawn[other][1]},remoteTarget={...remote};
  function bind(el,e,fn,options){el.addEventListener(e,fn,options);clean.push(()=>el.removeEventListener(e,fn,options));}
  function material(c){if(!materialCache.has(c))materialCache.set(c,new T.MeshStandardMaterial({color:c,roughness:.88}));return materialCache.get(c);}
  function geometry(kind){if(!geoCache.has(kind)){const g=kind==='box'?new T.BoxGeometry(1,1,1):kind==='ball'?new T.SphereGeometry(1,12,8):kind==='cone'?new T.ConeGeometry(1,1,4):kind==='cylinder'?new T.CylinderGeometry(1,1,1,32):new T.CylinderGeometry(1,1,1,9);geoCache.set(kind,g);}return geoCache.get(kind);}
  function mesh(kind,c,x,y,z,sx,sy,sz,parent=scene){const m=new T.Mesh(geometry(kind),material(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
  const box=(c,x,y,z,w,h,d,p)=>mesh('box',c,x,y,z,w,h,d,p);
  const ball=(c,x,y,z,w,h,d,p)=>mesh('ball',c,x,y,z,w,h,d,p);
  const disk=(c,x,y,z,w,h,d,p)=>mesh('cylinder',c,x,y,z,w,h,d,p);
  function group(x=0,y=0,z=0,p=scene){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
  function shadow(x,z,w,d,p=scene){disk(0xa6ad87,x,.035,z,w,.025,d,p);}
  const light=new T.HemisphereLight(0xffefe3,0xb7c4b2,2.15);scene.add(light);const sun=new T.DirectionalLight(0xffd4a0,2.2);sun.position.set(-12,17,9);scene.add(sun);
  // Layered island, shallows, pastel water, and a softly lit sunset horizon.
  box(0x82c5cb,0,-.8,0,180,.2,180);disk(0xaed9d1,0,-.51,0,MAP.radiusX*S+1,.25,MAP.radiusY*S+1);
  disk(0xe9d3ab,0,-.32,0,MAP.radiusX*S+.18,.40,MAP.radiusY*S+.18);disk(0xc6d9a7,0,-.13,0,MAP.radiusX*S,.28,MAP.radiusY*S);
  const l=MAP.lagoon;disk(0xf3e0b9,X(l.x),.035,Z(l.y),l.rx*S+.14,.06,l.ry*S+.14);disk(0x86c8cc,X(l.x),.075,Z(l.y),l.rx*S,.045,l.ry*S);
  function path(ax,ay,bx,by){const x=X(ax),z=Z(ay),xx=X(bx),zz=Z(by),length=Math.hypot(xx-x,zz-z);const m=box(0xf1e4c5,(x+xx)/2,.045,(z+zz)/2,.55,.045,length);m.rotation.y=Math.atan2(xx-x,zz-z);}
  // Paths, location labels and activity markers all derive from config.js.
  for(const p of PLACES){path(MAP.centerX,MAP.centerY,p.x,p.y);disk(0xeedcc1,X(p.x),.06,Z(p.y),.65,.06,.55);}
  disk(0xe8d4b8,0,.06,0,1.65,.09,1.65);disk(0xf8eed6,0,.12,0,1.4,.08,1.4);disk(0xb5d9d8,0,.17,0,.70,.06,.70);disk(0xe1e9d8,0,.22,0,.16,.30,.16);ball(0xf4e4b5,0,.49,0,.16,.16,.16);
  // The scenery is deterministic and built from lightweight shared geometries. No asset API.
  function tree(x,z,i){const g=group(x,0,z);shadow(0,0,.38,.3,g);box(0x97765f,0,.44,0,.15,.85,.15,g);ball(i%2?0x88ae87:0x9cc394,0,1.10,0,.53,.70,.50,g);ball(0xb5d09d,-.20,1.31,.07,.34,.36,.34,g);}
  function flower(x,z,i,p=scene){box(0x739b70,x,.12,z,.025,.24,.025,p);ball(i%2?0xd995ab:0xf6d98d,x,.25,z,.085,.075,.085,p);}
  for(let i=0;i<105;i++){const x=70+(i*137)%820,y=65+(i*97)%600;if(!walkable(x,y)||Math.hypot(x-MAP.centerX,y-MAP.centerY)<100||PLACES.some(p=>Math.hypot(x-p.x,y-p.y)<90)||PLACES.some(p=>{let dx=p.x-MAP.centerX,dy=p.y-MAP.centerY,t=clamp(((x-MAP.centerX)*dx+(y-MAP.centerY)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-MAP.centerX-t*dx,y-MAP.centerY-t*dy)<22;}))continue;if(i%3===0)tree(X(x),Z(y),i);else flower(X(x),Z(y),i);}
  function lamp(x,z){const g=group(x,0,z);box(0x7d6a66,0,.54,0,.07,1.05,.07,g);ball(0xffe0a1,0,1.09,0,.16,.17,.16,g);box(0x7d6a66,0,1.28,0,.29,.08,.29,g);}
  function cottage(p){const g=group(X(p.x),0,Z(p.y-56));shadow(0,0,1.38,1.03,g);box(0xffead1,0,.61,0,2.20,1.20,1.55,g);const roof=mesh('cone',p.color,0,1.65,0,1.81,1.02,1.35,g);roof.rotation.y=Math.PI/4;box(0x9b7566,0,.35,.79,.42,.70,.055,g);for(const x of [-.69,.69]){box(0x9dcbd5,x,.73,.80,.48,.44,.055,g);box(0xfff3dc,x,.73,.84,.035,.44,.025,g);box(0xfff3dc,x,.73,.84,.48,.035,.025,g);}box(p.color,0,1.24,.84,1.67,.19,.12,g);if(p.icon==='cafe'){const u=group(-1.48,0,.63,g);disk(0xa68770,0,.42,0,.045,.84,.045,u);mesh('cone',0xdca6ad,0,.94,0,.48,.34,.48,u);disk(0xe2bd9d,.56,.35,.24,.24,.07,.24,u);box(0xb88e76,.56,.16,.24,.07,.31,.07,u);}if(p.icon==='cinema'){for(const x of [-.86,.86])ball(0xffd998,x,1.24,.93,.07,.07,.07,g);box(0x6f688e,0,1.36,.91,1.28,.22,.07,g);}if(p.icon==='shops'){for(let j=0;j<8;j++)box(j%2?0xf7d8b9:p.color,-.96+j*.27,.96,1.02,.27,.08,.50,g);}}
  function bench(x,z,p=scene){const g=group(x,0,z,p);box(0xa77865,0,.37,0,1.1,.10,.40,g);box(0xa77865,0,.65,-.18,1.1,.26,.07,g);for(const a of [-.43,.43]){box(0x77665d,a,.17,0,.08,.32,.29,g);box(0x77665d,a,.52,-.18,.06,.35,.06,g);}return g;}
  for(const p of PLACES){const x=X(p.x),z=Z(p.y);if(buildings(p))cottage(p);else if(p.icon==='garden'){disk(0xebc4c4,x,.07,z-.8,1.25,.07,.83);for(let j=0;j<20;j++){const a=j*Math.PI/10;flower(x+Math.cos(a)*1.05,z-.8+Math.sin(a)*.66,j);}bench(x,z-1.04);}else if(p.icon==='bench'){bench(x,z-.7);tree(x-1.35,z-.45,1);}else if(p.icon==='lagoon'){box(0xb58b70,x+.55,.16,z,1.28,.12,.72);for(let j=0;j<5;j++)box(0xdab591,x+j*.25,.235,z,.025,.025,.70);}
    lamp(x-1.05,z+.55);
  }
  // HTML overlays are projected from true 3D positions; text is never injected as HTML.
  const overlay=document.createElement('div');overlay.className='world-overlay';mount.replaceChildren(renderer.domElement,overlay);renderer.domElement.setAttribute('aria-label','3D island');
  const project=new T.Vector3();
  function label(text,point,kind,click){const el=document.createElement(click?'button':'span');el.className=`world-label ${kind}`;el.textContent=text;if(click){el.type='button';bind(el,'click',click);}overlay.append(el);const data={el,point,visible:true};labels.push(data);return data;}
  for(const p of PLACES){label(`${p.emoji} ${p.name}`,()=>[X(p.x),.26,Z(p.y+.0)],'destination',()=>{if(near?.id===p.id&&!ride)onInteract(p.id);else walkTo(p.id);});}
  function avatar(id){const g=group();const skin=0xf3c6a8,shirt=id==='host'?0x8e86bb:0xda91a9,hair=id==='host'?0x57463e:0x795348;
    const legs=[group(-.12,.40,0,g),group(.12,.40,0,g)];for(const leg of legs){box(0x686579,0,-.15,0,.15,.35,.16,leg);box(0xffeedc,0,-.33,.06,.18,.10,.28,leg);}ball(shirt,0,.65,0,.28,.34,.20,g);const arms=[group(-.29,.79,0,g),group(.29,.79,0,g)];for(const a of arms){ball(shirt,0,-.10,0,.10,.17,.10,a);ball(skin,0,-.25,0,.078,.11,.078,a);}ball(skin,0,1.02,0,.23,.25,.22,g);ball(hair,0,1.15,-.035,.25,.18,.23,g);if(id==='guest')ball(hair,0,1.02,-.18,.25,.30,.12,g);for(const x of [-.08,.08])ball(0x4f4148,x,1.03,.204,.023,.028,.02,g);ball(0xd98e8d,0,.95,.208,.045,.014,.018,g);
    const pos=id===role?local:remote;g.position.set(X(pos.x),0,Z(pos.y));const name=label(names[id],()=>[g.position.x,g.position.y+1.49,g.position.z],'player-name');const bubble=label('',()=>[g.position.x,g.position.y+1.95,g.position.z],'chat-bubble');bubble.visible=false;return {g,legs,arms,name,bubble,bubbleUntil:0};}
  const avatars={};avatars[role]=avatar(role);avatars[other]=avatar(other);
  const boat=group(X(l.x),.12,Z(l.y));ball(0xb88263,0,.12,0,.86,.24,.44,boat);ball(0xe5c49b,0,.26,0,.71,.10,.34,boat);for(const x of [-.25,.25])box(0xa9775f,x,.32,0,.13,.07,.58,boat);const oars=[box(0x9a7058,0,.34,-.38,.75,.045,.055,boat),box(0x9a7058,0,.34,.38,.75,.045,.055,boat)];
  const controls=document.createElement('div');controls.className='camera-controls';overlay.append(controls);
  for(const [text,title,fn] of [['↶','Rotate camera left',()=>angle-=Math.PI/4],['↷','Rotate camera right',()=>angle+=Math.PI/4],['−','Zoom out',()=>zoom=clamp(zoom-.18,.65,1.55)],['+','Zoom in',()=>zoom=clamp(zoom+.18,.65,1.55)],['⌂','Reset camera',()=>{angle=0;zoom=1;}]]){const b=document.createElement('button');b.type='button';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);controls.append(b);bind(b,'click',fn);}
  function resize(){const w=mount.clientWidth,h=mount.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  const observer=new ResizeObserver(resize);observer.observe(mount);resize();
  function walkTo(id){if(ride)return;route=findRoute(local.x,local.y,id);held.clear();input.x=input.y=0;}
  function step(dx,dy){if(walkable(local.x+dx,local.y))local.x+=dx;if(walkable(local.x,local.y+dy))local.y+=dy;}
  function animateAvatar(a,dx,dy,t,moving){if(moving)a.g.rotation.y=Math.atan2(dx,dy);const swing=moving&&!reduced?Math.sin(t*.012)*.55:0;a.legs[0].rotation.x=swing;a.legs[1].rotation.x=-swing;a.arms[0].rotation.x=-swing*.7;a.arms[1].rotation.x=swing*.7;}
  function render(t){if(dead)return;frame=requestAnimationFrame(render);const dt=Math.min(50,prev?t-prev:16);prev=t;let dx=input.x+(held.has('right')?1:0)-(held.has('left')?1:0),dy=input.y+(held.has('down')?1:0)-(held.has('up')?1:0);const old={...local},oldR={...remote};
    if(!ride){if(dx||dy){route=[];const vx=dx*Math.cos(angle)+dy*Math.sin(angle),vy=-dx*Math.sin(angle)+dy*Math.cos(angle);dx=vx;dy=vy;}else if(route.length){let q=route[0];dx=q.x-local.x;dy=q.y-local.y;if(Math.hypot(dx,dy)<5){route.shift();dx=dy=0;}}const len=Math.hypot(dx,dy);if(len){const speed=Math.min(MAP.speed*dt/1000,len>1&&route.length?len:Infinity);step(dx/Math.max(1,len)*speed,dy/Math.max(1,len)*speed);}}
    const k=reduced?1:Math.min(1,dt/85);remote.x+=(remoteTarget.x-remote.x)*k;remote.y+=(remoteTarget.y-remote.y)*k;
    const a=avatars[role],b=avatars[other];if(ride){const f=clamp((t-ride.start)/(ride.duration*1000),0,1),wave=reduced?0:Math.sin(f*Math.PI);boat.position.set(X(l.x)-1.65+wave*2.65,.14,Z(l.y)+.55+Math.sin(f*Math.PI*2)*.48);boat.rotation.y=reduced?0:Math.sin(f*Math.PI*2)*.25;for(let i=0;i<2;i++){const av=avatars[i?'guest':'host'];av.g.position.set(boat.position.x+(i?.35:-.35),.32,boat.position.z);av.g.rotation.y=Math.PI/2;animateAvatar(av,0,0,t,false);}oars.forEach((o,i)=>o.rotation.y=reduced?0:Math.sin(t*.005+i*Math.PI)*.35);}else{boat.position.set(X(l.x)-1.65,.12,Z(l.y)+.55);boat.rotation.y=0;a.g.position.set(X(local.x),0,Z(local.y));b.g.position.set(X(remote.x),0,Z(remote.y));animateAvatar(a,local.x-old.x,local.y-old.y,t,Math.hypot(local.x-old.x,local.y-old.y)>.04);animateAvatar(b,remote.x-oldR.x,remote.y-oldR.y,t,Math.hypot(remote.x-oldR.x,remote.y-oldR.y)>.04);}
    const closest=PLACES.reduce((best,p)=>{const d=Math.hypot(local.x-p.x,local.y-p.y);return d<best.d?{p,d}:best;},{p:null,d:Infinity});const next=!ride&&closest.d<MAP.interactRadius?closest.p:null;if(next?.id!==near?.id){near=next;onNear(near);}
    if(t-last>=MAP.syncMs){last=t;onMove(Math.round(local.x),Math.round(local.y));}
    const target=a.g.position;focus.set(target.x,.55,target.z);camera.position.set(focus.x+Math.sin(angle)*9/zoom,focus.y+10/zoom,focus.z+Math.cos(angle)*9/zoom);camera.lookAt(focus);camera.updateMatrixWorld();
    for(const av of Object.values(avatars))if(av.bubbleUntil<t)av.bubble.visible=false;
    for(const item of labels){const p=item.point();project.set(...p).project(camera);const visible=item.visible&&project.z>=-1&&project.z<=1&&Math.abs(project.x)<1.06&&Math.abs(project.y)<1.06;item.el.hidden=!visible;if(visible){item.el.style.left=`${(project.x+1)*50}%`;item.el.style.top=`${(1-project.y)*50}%`;}}
    renderer.render(scene,camera);
  }
  const keys={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
  const isField=e=>e.target instanceof HTMLElement&&(e.target.matches('input,textarea,select,button')||e.target.isContentEditable);
  bind(window,'keydown',e=>{if(isField(e)||e.ctrlKey||e.metaKey||e.altKey)return;const k=keys[e.key]||keys[e.key.toLowerCase()];if(k){e.preventDefault();held.add(k);}if(e.key.toLowerCase()==='e'&&!e.repeat&&near){e.preventDefault();onInteract(near.id);}});
  bind(window,'keyup',e=>{const k=keys[e.key]||keys[e.key.toLowerCase()];if(k)held.delete(k);});bind(window,'blur',()=>{held.clear();input.x=input.y=0;});
  const joy=document.getElementById('joystick'),knob=document.getElementById('joystick-knob');let pointer=null;
  function moveJoy(e){const r=joy.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,len=Math.hypot(x,y),max=r.width*.29,f=Math.min(1,max/Math.max(1,len));input.x=x*f/max;input.y=y*f/max;knob.style.transform=`translate(${x*f}px,${y*f}px)`;}
  bind(joy,'pointerdown',e=>{if(pointer!==null)return;pointer=e.pointerId;joy.setPointerCapture(pointer);moveJoy(e);});bind(joy,'pointermove',e=>{if(e.pointerId===pointer)moveJoy(e);});for(const ev of ['pointerup','pointercancel','lostpointercapture'])bind(joy,ev,e=>{if(e.pointerId!==pointer)return;pointer=null;input.x=input.y=0;knob.style.transform='';});
  document.querySelectorAll('[data-dir]').forEach(b=>{const d=b.dataset.dir;bind(b,'pointerdown',e=>{b.setPointerCapture(e.pointerId);held.add(d);});for(const ev of ['pointerup','pointercancel','lostpointercapture','blur'])bind(b,ev,()=>held.delete(d));bind(b,'keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();held.add(d);}});bind(b,'keyup',e=>{if(e.key===' '||e.key==='Enter')held.delete(d);});bind(b,'click',e=>{if(e.detail===0&&!ride){const [dx,dy]={up:[0,-18],down:[0,18],left:[-18,0],right:[18,0]}[d];step(dx*Math.cos(angle)+dy*Math.sin(angle),-dx*Math.sin(angle)+dy*Math.cos(angle));}});});
  frame=requestAnimationFrame(render);
  return {walkTo,setRemote(x,y){if(walkable(x,y)){remoteTarget.x=x;remoteTarget.y=y;}},bubble(who,text){const a=avatars[who];if(a){a.bubble.el.textContent=text.slice(0,100);a.bubble.visible=true;a.bubbleUntil=performance.now()+4200;}},setRide(v,duration=18){if(Boolean(ride)===Boolean(v))return;ride=v?{start:performance.now(),duration}:null;route=[];held.clear();input.x=input.y=0;},destroy(){dead=true;cancelAnimationFrame(frame);observer.disconnect();clean.forEach(fn=>fn());knob.style.transform='';for(const g of geoCache.values())g.dispose();for(const m of materialCache.values())m.dispose();renderer.dispose();renderer.forceContextLoss();mount.replaceChildren();}};
}

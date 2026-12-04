/* =====================================================================
 *  THREE.JS PIPELINE / ASSEMBLY-LINE EXPLAINER — flow engine
 *  Edit ONLY the CONFIG block below to make a new flow, then run:
 *      npm install     (first time)
 *      node build.mjs  -> writes dist/index.html  (one self-contained file)
 *  Everything under "ENGINE" rarely needs changing.
 *  CONFIG = ROLES (the stations), LOOPS (rework loops), `fwd` (belt paths),
 *           and the layout numbers.  The page title lives in page.html.
 *  Avatars: id maps to assets/<id>.png  (default faces ship in ../assets).
 * ===================================================================== */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const LZ=2.3;
// x = position along the line; side = which belt (spine / back lane / front lane); gate = a decision point a loop returns to
const ROLES = [
 {k:'Intake', id:'po', name:'FNOL Intake', phase:'INTAKE', color:0x378ADD, x:-13, side:'spine', head:'Claims, captured at first notice.', tool:'Agent · FNOL Intake',
   fut:'An agent captures the claim at first notice; the intake rep confirms the facts.', cur:'The rep keys the claim by hand from the call and forms.', curHead:'Every claim, keyed by hand.'},
 {k:'Triage', id:'ba', name:'Triage Analyst', phase:'TRIAGE', color:0x1D9E75, x:-10, side:'spine', head:'Claims, routed by severity.', tool:'Agentic Triage Board',
   fut:'An agent scores severity and routes the claim; the analyst confirms the path.', cur:'Every claim read and routed by hand.', curHead:'Every claim, routed by hand.'},
 {k:'Assess', id:'sa', name:'Damage Assessor', phase:'ASSESS', color:0x1F7EA8, x:-6.5, side:'back', head:'Damage, assessed from photos.', tool:'Agentic Damage Desk',
   fut:'An agent assesses damage from photos; the assessor reviews. Runs in parallel with coverage.', cur:'Every estimate worked up by hand. Runs in parallel with coverage.', curHead:'Every estimate, by hand.'},
 {k:'Coverage', id:'ux', name:'Coverage Checker', phase:'COVERAGE', color:0x7F77DD, x:-6.5, side:'front', head:'Coverage, confirmed from policy.', tool:'Agentic Policy Desk',
   fut:'An agent checks the policy for coverage and limits; the checker signs off. Runs in parallel with assessment.', cur:'Every policy read line by line by hand. Runs in parallel with assessment.', curHead:'Every policy, read by hand.'},
 {k:'Investigate', id:'dev', name:'Investigator', phase:'INVESTIGATE', color:0xD89A2E, x:-3, side:'spine', gate:true, head:'Claims, screened for fraud.', tool:'Agentic Investigation Gate',
   fut:'An agent flags fraud signals; the investigator decides. If information is missing, the claim loops back to triage.', cur:'Every suspicious claim worked by hand; gaps mean re-triage.', curHead:'Every claim, screened by hand.'},
 {k:'Repair', id:'qa', name:'Repair Estimator', phase:'REPAIR', color:0x1F7EA8, x:0.5, side:'back', head:'Repairs, estimated and approved.', tool:'Agentic Repair Desk',
   fut:'An agent prices the repair from the shop network; the estimator approves. Runs in parallel with medical.', cur:'Every repair quoted by hand. Runs in parallel with medical.', curHead:'Every repair, quoted by hand.'},
 {k:'Medical', id:'ops', name:'Medical Reviewer', phase:'MEDICAL', color:0x7F77DD, x:0.5, side:'front', head:'Treatment, reviewed against guidelines.', tool:'Agentic Medical Desk',
   fut:'An agent reviews treatment against guidelines; the nurse reviewer signs off. Runs in parallel with repair.', cur:'Every bill reviewed by hand. Runs in parallel with repair.', curHead:'Every bill, reviewed by hand.'},
 {k:'Adjudicate', id:'po', name:'Adjudicator', phase:'ADJUDICATE', color:0xD89A2E, x:4, side:'spine', gate:true, head:'Claims, decided with the agent.', tool:'Agentic Adjudication Gate',
   fut:'An agent assembles the decision package; the adjudicator approves or denies. A disputed decision loops back to investigation.', cur:'Every file decided by hand; disputes mean a full re-review.', curHead:'Every claim, decided by hand.'},
 {k:'Payment', id:'ba', name:'Payments Officer', phase:'PAYMENT', color:0x639922, x:7.5, side:'spine', head:'Payments, released automatically.', tool:'Agentic Payments Desk',
   fut:'Payment is released automatically once conditions clear; the officer governs the controls.', cur:'Every payment checked and released by hand.', curHead:'Every payment, released by hand.'},
 {k:'Close', id:'sa', name:'Closing Clerk', phase:'CLOSE', color:0xD85A30, x:10.5, side:'spine', head:'Claims, closed and archived.', tool:'Agentic Closeout',
   fut:'An agent closes and archives the claim; the clerk confirms.', cur:'Every claim closed and filed by hand.', curHead:'Every claim, closed by hand.'},
];
// rework loops (belt runs backward, amber): from an x back to an earlier x
const LOOPS = [ {from:-3, to:-10, z:-5.4, label:'missing info → re-triage'},
                {from:4,  to:-3,  z:-6.8, label:'disputed → re-investigate'} ];

const app=document.getElementById('app');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0xe9eef4);
scene.fog=new THREE.Fog(0xe9eef4, 44, 95);
const camera=new THREE.PerspectiveCamera(36, innerWidth/innerHeight, 0.1, 200);
const viewDir=new THREE.Vector3(0.6, 0.52, 1.0).normalize();
const standeeYaw=Math.atan2(viewDir.x, viewDir.z);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace; app.appendChild(renderer.domElement);

// camera starts at a wide isometric shot; OrbitControls gives limited drag + zoom
const HOME=new THREE.Vector3(-0.5,1.0,-2.2);
camera.position.copy(HOME).addScaledVector(viewDir,40); camera.lookAt(HOME);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true; controls.dampingFactor=0.09;
controls.enableRotate=true;             // drag to orbit — view the flow from any angle
controls.enablePan=true; controls.screenSpacePanning=true;  // right-drag pans
controls.mouseButtons={ LEFT:THREE.MOUSE.ROTATE, MIDDLE:THREE.MOUSE.DOLLY, RIGHT:THREE.MOUSE.PAN };
controls.touches={ ONE:THREE.TOUCH.ROTATE, TWO:THREE.TOUCH.DOLLY_PAN };
controls.enableZoom=false;   // custom smooth wheel zoom below
controls.minPolarAngle=0.42; controls.maxPolarAngle=1.47;   // don't go under the floor or fully top-down
controls.minDistance=4; controls.maxDistance=48;
controls.target.copy(HOME); controls.update();
// keep panning within the scene
function clampTarget(){ const t=controls.target; let dx=0,dz=0,dy=0;
  if(t.x<-26)dx=-26-t.x; if(t.x>26)dx=26-t.x; if(t.z<-16)dz=-16-t.z; if(t.z>13)dz=13-t.z;
  if(t.y<-1.5)dy=-1.5-t.y; if(t.y>8)dy=8-t.y;
  if(dx||dz||dy){ t.x+=dx;t.z+=dz;t.y+=dy; camera.position.x+=dx;camera.position.z+=dz;camera.position.y+=dy; } }
// focus animation state
let desTarget=HOME.clone(), desDist=30, animating=false;
// as soon as the user grabs or scrolls, stop the auto zoom/pan so they control it freely
controls.addEventListener('start',()=>{ animating=false; });
// left = rotate, Shift+left or right = pan (move). Also kill the right-click menu so right-drag pans cleanly.
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{ if(e.key==='Shift') controls.mouseButtons.LEFT=THREE.MOUSE.PAN; });
addEventListener('keyup',e=>{ if(e.key==='Shift') controls.mouseButtons.LEFT=THREE.MOUSE.ROTATE; });

scene.add(new THREE.HemisphereLight(0xffffff,0xc4ccd4,1.25));
scene.add(new THREE.AmbientLight(0xffffff,0.5));
const key=new THREE.DirectionalLight(0xffffff,1.5); key.position.set(10,18,10); key.castShadow=true;
key.shadow.mapSize.set(2048,2048); key.shadow.camera.near=1; key.shadow.camera.far=70;
key.shadow.camera.left=-24; key.shadow.camera.right=24; key.shadow.camera.top=18; key.shadow.camera.bottom=-18; scene.add(key);
const spot=new THREE.SpotLight(0xffffff,0,26,Math.PI/7,0.45,1.2); scene.add(spot); scene.add(spot.target);

// ground
const ground=new THREE.Mesh(new THREE.PlaneGeometry(120,70),
  new THREE.MeshStandardMaterial({color:0xd3dae1,roughness:0.98}));
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
const grid=new THREE.GridHelper(120,80,0xb3bdc8,0xc7cfd7); grid.position.y=0.01; scene.add(grid);

const tl=new THREE.TextureLoader();
function tex(p){ const t=tl.load(p); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; }

// ---------- multi-fork conveyor + backward rework loops ----------
const BY=0.36, BW=1.5, HW=BW/2;
function V(x,z){ return new THREE.Vector3(x,BY,z); }
// forward belts: spine segments + a diverge/converge pair at each parallel stage (its own separate lane)
const fwd=[
  [V(-13,0),V(-8,0)],                                  // Intake → Triage → fork1
  [V(-8,0),V(-7,-LZ),V(-5.5,-LZ),V(-4.5,0)],           // Assess lane (back)
  [V(-8,0),V(-7, LZ),V(-5.5, LZ),V(-4.5,0)],           // Coverage lane (front)
  [V(-4.5,0),V(-1,0)],                                 // → Investigate gate → fork2
  [V(-1,0),V(0,-LZ),V(1,-LZ),V(2.5,0)],                // Repair lane (back)
  [V(-1,0),V(0, LZ),V(1, LZ),V(2.5,0)],                // Medical lane (front)
  [V(2.5,0),V(11.5,0)],                                // Adjudicate → Payment → Close
];
const loopPaths=LOOPS.map(L=>[V(L.from,0),V(L.from,L.z),V(L.to,L.z),V(L.to,0)]);
const beltTops=[];
const topMat  =new THREE.MeshStandardMaterial({color:0x6f7a85,roughness:0.72,metalness:0.12});
const reTop   =new THREE.MeshStandardMaterial({color:0xC77F54,roughness:0.8,metalness:0.08}); // rework (terracotta)
const sideMat =new THREE.MeshStandardMaterial({color:0x58626c,roughness:0.82,metalness:0.08});
const reSide  =new THREE.MeshStandardMaterial({color:0x9a5e3a,roughness:0.85,metalness:0.06});
const legMat  =new THREE.MeshStandardMaterial({color:0x5a646e,roughness:0.7,metalness:0.2});
const BH=0.26, TOPY=BY;
const LOOPY=-0.12;   // rework belts sit a little lower, as a separate return line (no z-fighting with the grey)
function buildSeg(a,b,top,sd,yoff){   // oriented box: smooth top, sealed sides, slight overlap so joins seam
  const d=new THREE.Vector3(b.x-a.x,0,b.z-a.z); const len=d.length(); const yaw=Math.atan2(d.x,d.z);
  const mid=a.clone().lerp(b,0.5); const yo=yoff||0;
  const m=new THREE.Mesh(new THREE.BoxGeometry(BW,BH,len+0.3),[sd,sd,top,sd,sd,sd]);
  m.position.copy(mid).setY(TOPY-BH/2+yo); m.rotation.y=yaw; m.castShadow=true; m.receiveShadow=true; scene.add(m);
  const lh=TOPY-0.08+yo; if(lh>0.05){ const leg=new THREE.Mesh(new THREE.BoxGeometry(0.15,lh,0.15),legMat);
    leg.position.set(mid.x,lh/2-0.02,mid.z); scene.add(leg); }
}
function cornerFill(v,top,sd,yo){   // square patch at every vertex so diagonal/straight joins have no missing corner
  const m=new THREE.Mesh(new THREE.BoxGeometry(BW+0.04,BH,BW+0.04),[sd,sd,top,sd,sd,sd]);
  m.position.set(v.x,TOPY-BH/2+(yo||0),v.z); m.receiveShadow=true; scene.add(m);
}
fwd.forEach(pl=>{ for(let i=0;i<pl.length-1;i++) buildSeg(pl[i],pl[i+1],topMat,sideMat,0); pl.forEach(v=>cornerFill(v,topMat,sideMat,0)); });
loopPaths.forEach(pl=>{ for(let i=0;i<pl.length-1;i++) buildSeg(pl[i],pl[i+1],reTop,reSide,LOOPY); pl.forEach(v=>cornerFill(v,reTop,reSide,LOOPY)); });
// loop labels floating over the backward run
LOOPS.forEach(L=>{ const c=document.createElement('canvas'); c.width=420; c.height=64; const x=c.getContext('2d');
  x.fillStyle='rgba(199,127,84,0.94)'; rr(x,4,4,412,56,28); x.fill();
  x.fillStyle='#2a2112'; x.font='bold 26px Segoe UI,sans-serif'; x.textAlign='center'; x.fillText('↩ '+L.label,212,40);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));
  s.scale.set(3.0,0.46,1); s.position.set((L.from+L.to)/2,0.9,L.z); scene.add(s); });
function polyLen(pl){ let L=0; for(let i=0;i<pl.length-1;i++) L+=pl[i].distanceTo(pl[i+1]); return L; }
function polyAt(pl,t){ let d=t*polyLen(pl); for(let i=0;i<pl.length-1;i++){ const s=pl[i].distanceTo(pl[i+1]);
  if(d<=s||i===pl.length-2) return pl[i].clone().lerp(pl[i+1], s?d/s:0); d-=s; } return pl[pl.length-1].clone(); }

// ---------- standee (2D cutout on a stand) ----------
function standee(texMap, w, h, yaw){
  const g=new THREE.Group();
  const base=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.32,0.07,24),
    new THREE.MeshStandardMaterial({color:0x7d8893,roughness:0.6,metalness:0.3}));
  base.position.y=0.035; base.castShadow=true; base.receiveShadow=true; g.add(base);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.42,10),
    new THREE.MeshStandardMaterial({color:0x8d98a3,metalness:0.4})); pole.position.y=0.3; g.add(pole);
  const pl=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
    new THREE.MeshBasicMaterial({map:texMap,transparent:true,alphaTest:0.5,depthWrite:true}));
  pl.position.y=0.5+h/2; g.add(pl);
  // soft contact shadow
  const sh=new THREE.Mesh(new THREE.CircleGeometry(0.34,24),
    new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.2}));
  sh.rotation.x=-Math.PI/2; sh.position.y=0.015; g.add(sh);
  g.userData.plate=pl; g.rotation.y=(yaw===undefined?standeeYaw:yaw); return g;
}
function labelSprite(text,sub){
  const c=document.createElement('canvas'); c.width=320; c.height=120; const x=c.getContext('2d');
  x.fillStyle='rgba(11,35,52,0.9)'; rr(x,4,4,312,112,22); x.fill();
  x.strokeStyle='rgba(255,255,255,0.16)'; x.lineWidth=2; rr(x,4,4,312,112,22); x.stroke();
  x.fillStyle='#EAF1F8'; x.font='bold 52px Segoe UI,sans-serif'; x.textAlign='center'; x.fillText(text,160,60);
  x.fillStyle='#9FB4C8'; x.font='24px Segoe UI,sans-serif'; x.fillText(sub,160,94);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:true})); s.scale.set(1.7,0.64,1); return s;
}
function rr(x,a,b,w,h,r){ x.beginPath(); x.moveTo(a+r,b); x.arcTo(a+w,b,a+w,b+h,r); x.arcTo(a+w,b+h,a,b+h,r);
  x.arcTo(a,b+h,a,b,r); x.arcTo(a,b,a+w,b,r); x.closePath(); }
function monitor(role){
  const c=document.createElement('canvas'); c.width=420; c.height=270; const x=c.getContext('2d');
  x.fillStyle='#f5f7fa'; x.fillRect(0,0,420,270);
  x.fillStyle='#20374e'; x.fillRect(0,0,420,34);
  x.fillStyle='#cfe0f2'; x.font='bold 17px Segoe UI,sans-serif'; x.fillText(role.tool,14,22);
  x.fillStyle='#d7dfe8'; for(let i=0;i<5;i++){ x.fillRect(20,60+i*38,150,12); }
  x.fillStyle='#e6ecf2'; for(let i=0;i<5;i++){ x.fillRect(200,60+i*38,190,12); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1.55,1.0),new THREE.MeshBasicMaterial({map:t}));
  const frame=new THREE.Mesh(new THREE.BoxGeometry(1.7,1.14,0.08),new THREE.MeshStandardMaterial({color:0x0e1f2d}));
  const g=new THREE.Group(); frame.position.z=-0.05; g.add(frame); m.position.z=0.01; g.add(m);
  const stand=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.5,8),new THREE.MeshStandardMaterial({color:0x0e1f2d}));
  stand.position.y=-0.75; g.add(stand); g.rotation.y=standeeYaw; return g;
}

// ---------- stations ----------
const botTex=tex(window.ASSETS.bot);
const stations=[]; const N=ROLES.length;
const billboards=[]; const tmpV=new THREE.Vector3();   // standees that always face the camera
const AV=1.15;  // avatar size (smaller)
ROLES.forEach((r,i)=>{
  // belt z for this station: spine=0, back lane=-LZ, front lane=+LZ. Worker stands OFF the belt, never on it.
  const bz = r.side==='back'? -LZ : r.side==='front'? LZ : 0;
  // a spine station that a rework loop attaches to would have the loop's riser behind it — put its workers in FRONT
  const loopEnd = r.side==='spine' && LOOPS.some(L=>L.from===r.x||L.to===r.x);
  const wz = (r.side==='front'||loopEnd)? bz+1.7 : bz-1.7;
  const charPos=new THREE.Vector3(r.x,0,wz);
  const tg=new THREE.Vector3(1,0,0);
  const grp=new THREE.Group(); grp.position.copy(charPos);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.0,0.055,14,48),
    new THREE.MeshStandardMaterial({color:r.color,emissive:r.color,emissiveIntensity:0.8}));
  ring.rotation.x=-Math.PI/2; ring.position.set(0,0.03,0); ring.visible=false; grp.add(ring);
  const bot=standee(botTex,AV,AV,standeeYaw); bot.position.copy(tg.clone().multiplyScalar(-0.56)); grp.add(bot); billboards.push(bot);
  const hum=standee(tex(window.ASSETS[r.id]),AV,AV,standeeYaw); hum.position.copy(tg.clone().multiplyScalar(0.56)); grp.add(hum); billboards.push(hum);
  const lab=labelSprite(r.k,r.phase); lab.position.set(0,2.25,0); grp.add(lab);
  const hit=new THREE.Mesh(new THREE.BoxGeometry(2.4,2.8,2.0),new THREE.MeshBasicMaterial({visible:false}));
  hit.position.set(0,1.3,0); hit.userData.pick=i; grp.add(hit);
  grp.userData={role:r,index:i,ring,bot,hum,charPos:charPos.clone()};
  scene.add(grp); stations.push(grp);
});

// ---------- plain cardboard packages riding the belts ----------
// a plain manila loan file riding the belt (document folder, no glow/spin)
const folderMat=new THREE.MeshStandardMaterial({color:0xd8bf7e,roughness:0.95,metalness:0.0});
const reworkMat=new THREE.MeshStandardMaterial({color:0xcf7a3a,roughness:0.95,metalness:0.0}); // rework file (amber/red)
const paperMat =new THREE.MeshStandardMaterial({color:0xf2efe6,roughness:0.95,metalness:0.0});
const tabMat   =new THREE.MeshStandardMaterial({color:0xc9ad66,roughness:0.95,metalness:0.0});
function makePackage(loop){
  const g=new THREE.Group();
  const paper=new THREE.Mesh(new THREE.BoxGeometry(0.44,0.085,0.34),paperMat); paper.position.y=0.004; paper.castShadow=true; g.add(paper);
  const folder=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.08,0.4),loop?reworkMat:folderMat); folder.castShadow=true; folder.receiveShadow=true; g.add(folder);
  const tab=new THREE.Mesh(new THREE.BoxGeometry(0.13,0.055,0.06),tabMat); tab.position.set(0.09,0,-0.22); g.add(tab);
  return g;
}
const packets=[];
fwd.forEach((pl,i)=>{ const n=pl.length>2?1:2; for(let j=0;j<n;j++){
  const pk=makePackage(false); scene.add(pk); packets.push({mesh:pk,pl,t:(i*0.37+j/n)%1}); } });
loopPaths.forEach((pl,i)=>{ const pk=makePackage(true); scene.add(pk); packets.push({mesh:pk,pl,t:i*0.5,lo:true}); });

// ---------- interaction ----------
const ray=new THREE.Raycaster(), mouse=new THREE.Vector2();
let active=1, mode='future';
function focusStation(i,snap=false){
  active=i; const s=stations[i]; const cp=s.userData.charPos;
  desTarget.set(cp.x,1.0,cp.z); desDist=9; animating=true;
  stations.forEach((st,idx)=>{ const on=idx===i; st.userData.ring.visible=on; st.scale.setScalar(on?1.06:1.0); });
  const c=new THREE.Color(s.userData.role.color);
  spot.color=c; spot.intensity=120; spot.position.set(cp.x,9,cp.z+0.3); spot.target.position.set(cp.x,0,cp.z);
  updatePanel(i);
  if(snap){ controls.target.copy(desTarget); const off=camera.position.clone().sub(controls.target).setLength(desDist);
    camera.position.copy(controls.target).add(off); controls.update(); animating=false; }
}
function overview(){ desTarget.set(-0.5,1.0,-2.2); desDist=40; animating=true;
  stations.forEach(st=>{ st.userData.ring.visible=false; st.scale.setScalar(1); }); spot.intensity=0; }
function updatePanel(i){ const r=ROLES[i], fut=mode==='future';
  const hex='#'+r.color.toString(16).padStart(6,'0');
  pPhase.textContent=(fut?'FUTURE STATE · ':'CURRENT STATE · ')+r.phase; pPhase.style.color=hex;
  pHead.textContent=fut?r.head:r.curHead; pRole.textContent=r.k+' · '+r.name;
  pDesc.textContent=fut?r.fut:r.cur; pTool.textContent=r.tool;
  [...document.querySelectorAll('.chip')].forEach((ch,idx)=>{ const on=idx===i;
    ch.classList.toggle('active',on); ch.style.color=on?'#fff':''; ch.style.borderColor=on?hex:''; });
}
const pPhase=document.getElementById('pPhase'),pHead=document.getElementById('pHead'),
  pRole=document.getElementById('pRole'),pDesc=document.getElementById('pDesc'),pTool=document.getElementById('pTool');
const chips=document.getElementById('chips');
ROLES.forEach((r,i)=>{ const b=document.createElement('div'); b.className='chip'; b.textContent=r.k; b.onclick=()=>focusStation(i); chips.appendChild(b); });
document.getElementById('next').onclick=()=>focusStation((active+1)%N);
document.getElementById('prev').onclick=()=>focusStation((active-1+N)%N);
document.getElementById('overview').onclick=overview;
const clampD=d=>Math.max(4,Math.min(48,d));
function zoomBy(f){ const d=camera.position.distanceTo(controls.target); desTarget.copy(controls.target); desDist=clampD(d*f); animating=true; }
document.getElementById('zin').onclick=()=>zoomBy(0.86);
document.getElementById('zout').onclick=()=>zoomBy(1.16);
// smooth continuous wheel zoom (proportional to scroll amount, no snapping)
renderer.domElement.addEventListener('wheel',e=>{ e.preventDefault(); animating=false;
  let dy=e.deltaY; if(e.deltaMode===1) dy*=16; else if(e.deltaMode===2) dy*=window.innerHeight;
  const off=camera.position.clone().sub(controls.target);
  off.setLength(clampD(off.length()*Math.exp(dy*0.0011)));
  camera.position.copy(controls.target).add(off); controls.update();
},{passive:false});
let tourTimer=null;
document.getElementById('tour').onclick=e=>{ if(tourTimer){clearInterval(tourTimer);tourTimer=null;e.target.textContent='▶ Tour';}
  else{ e.target.textContent='❚❚ Stop'; focusStation((active+1)%N); tourTimer=setInterval(()=>focusStation((active+1)%N),3400);} };
document.getElementById('toggle').onclick=e=>{ mode=mode==='future'?'current':'future';
  document.getElementById('modeLabel').textContent=mode==='future'?'FUTURE STATE':'CURRENT STATE';
  document.getElementById('subLine').textContent=mode==='future'?'Parallel desks, review gates and rework loops — agent-run, human-governed.':'Parallel desks, review gates and rework loops — all by hand.';
  e.target.textContent=mode==='future'?'Show current state':'Show future state';
  stations.forEach(st=> st.userData.bot.visible = mode==='future');
  updatePanel(active); };
// distinguish a click (select station) from a drag (orbit)
let downXY=null;
renderer.domElement.addEventListener('pointerdown',ev=>{ downXY=[ev.clientX,ev.clientY]; });
renderer.domElement.addEventListener('pointerup',ev=>{
  if(!downXY) return; const moved=Math.hypot(ev.clientX-downXY[0],ev.clientY-downXY[1]); downXY=null;
  if(moved>6) return; // it was a drag, not a click
  mouse.x=(ev.clientX/innerWidth)*2-1; mouse.y=-(ev.clientY/innerHeight)*2+1;
  ray.setFromCamera(mouse,camera); const hits=ray.intersectObjects(scene.children,true);
  for(const h of hits){ if(h.object.userData && h.object.userData.pick!==undefined){ focusStation(h.object.userData.pick); break; } } });
addEventListener('resize',()=>{ camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight); });

const clock=new THREE.Clock();
function animate(){ requestAnimationFrame(animate);
  const dt=clock.getDelta(), t=clock.elapsedTime;
  beltTops.forEach(tx=>{ tx.offset.y -= dt*0.22; });
  packets.forEach(p=>{ p.t+=dt*0.04; if(p.t>1)p.t-=1;
    const pt=polyAt(p.pl,p.t); p.mesh.position.set(pt.x,TOPY+0.045+(p.lo?LOOPY:0),pt.z); });
  // keep every avatar standee facing the camera from whatever angle it's viewed
  billboards.forEach(g=>{ g.getWorldPosition(tmpV); g.rotation.y=Math.atan2(camera.position.x-tmpV.x,camera.position.z-tmpV.z); });
  if(animating){
    controls.target.lerp(desTarget,0.08);
    const off=camera.position.clone().sub(controls.target); const len=off.length();
    off.setLength(len+(desDist-len)*0.08); camera.position.copy(controls.target).add(off);
    if(Math.abs(len-desDist)<0.15 && controls.target.distanceTo(desTarget)<0.08) animating=false;
  }
  controls.update(); clampTarget();
  renderer.render(scene,camera); }
animate(); focusStation(1,true);
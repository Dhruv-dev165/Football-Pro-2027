import * as THREE from 'three';
import './style.css';

const app = document.querySelector('#app');
app.innerHTML = `
  <div class="hud">
    <div class="brand"><span class="mark">FP</span><div><b>FOOTBALL PRO 2027</b><small>3D BROWSER MATCH</small></div></div>
    <div class="score"><span>HOME</span><strong id="score">0 — 0</strong><span>AWAY</span></div>
    <div class="help">WASD / ARROWS MOVE <i>•</i> SPACE KICK <i>•</i> R RESET</div>
  </div>
  <div id="game"></div>
  <div class="bottom"><span id="message">Kick off! Move your player toward the ball.</span><span class="tag">FREE PLAY · DEMO</span></div>
  <div class="touch">
    <div class="pad"><button data-key="ArrowUp">▲</button><div><button data-key="ArrowLeft">◀</button><button data-key="ArrowDown">▼</button><button data-key="ArrowRight">▶</button></div></div>
    <button class="kick" data-key=" ">KICK</button>
  </div>
`;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc9df);
scene.fog = new THREE.Fog(0x9bc9df, 48, 105);
const camera = new THREE.PerspectiveCamera(48, innerWidth/innerHeight, .1, 180);
camera.position.set(0, 18, 25);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.querySelector('#game').appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe8f6ff, 0x355c39, 2.1));
const sun = new THREE.DirectionalLight(0xffffff, 2.6);
sun.position.set(-12, 24, 12); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
scene.add(sun);

const mat=(color,roughness=.8)=>new THREE.MeshStandardMaterial({color,roughness});
const grass=mat(0x176b3b), stripe1=mat(0x1c7843), stripe2=mat(0x176b3b);
const pitch=new THREE.Mesh(new THREE.PlaneGeometry(34,54),grass);
pitch.rotation.x=-Math.PI/2; pitch.receiveShadow=true; scene.add(pitch);
for(let i=0;i<9;i++){
 const z=-24+i*6;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(34,6),i%2?stripe1:stripe2);
 m.rotation.x=-Math.PI/2; m.position.set(0,.012,z); scene.add(m);
}
function line(points,color=0xffffff){
 const g=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p[0],.04,p[1])));
 scene.add(new THREE.Line(g,new THREE.LineBasicMaterial({color})));
}
line([[-17,-27],[17,-27],[17,27],[-17,27],[-17,-27]]);
line([[-17,0],[17,0]]);
const circle=new THREE.Mesh(new THREE.RingGeometry(5.95,6.05,64),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
circle.rotation.x=-Math.PI/2; circle.position.y=.05; scene.add(circle);
function box(w,h,d,x,y,z,material){
 const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material); o.position.set(x,y,z); o.castShadow=true; o.receiveShadow=true; scene.add(o); return o;
}
const white=mat(0xffffff), dark=mat(0x15222b), blue=mat(0x1477df), red=mat(0xe64a43);
function goal(z,dir){
 const gz=z+dir*1.5;
 box(7,.18,.18,0,2.35,gz,white); box(.18,2.4,.18,-3.5,1.2,gz,white); box(.18,2.4,.18,3.5,1.2,gz,white);
 const net=new THREE.Mesh(new THREE.BoxGeometry(7,2.3,2.3),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.18}));
 net.position.set(0,1.15,gz+dir*1.1); scene.add(net);
}
goal(-27,-1); goal(27,1);
// Distant stands
for(const side of [-1,1]){
 box(5,3,58,side*20,1.5,0,mat(0x303d50));
 for(let j=0;j<5;j++) box(5,.16,58,side*20,0.4+j*.55,0,mat(j%2?0x48576b:0x39485c));
}
// Player model
const player=new THREE.Group(); scene.add(player);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.55,.9,5,10),blue); torso.position.y=1.45; torso.castShadow=true; player.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),mat(0xc98d68)); head.position.y=2.35; player.add(head);
const legMat=mat(0x172b55);
for(const x of [-.23,.23]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.7,4,8),legMat);leg.position.set(x,.55,0);player.add(leg);}
player.position.set(0,0,12);
const opponent=new THREE.Group(); scene.add(opponent);
const ot=new THREE.Mesh(new THREE.CapsuleGeometry(.55,.9,5,10),red);ot.position.y=1.45;opponent.add(ot);
const oh=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),mat(0x9d694e));oh.position.y=2.35;opponent.add(oh);
opponent.position.set(0,0,-12);
const ball=new THREE.Mesh(new THREE.SphereGeometry(.42,24,18),white); ball.position.set(1,.42,9);ball.castShadow=true;scene.add(ball);
const seams=new THREE.Mesh(new THREE.SphereGeometry(.425,12,8),new THREE.MeshBasicMaterial({color:0x17212b,wireframe:true,transparent:true,opacity:.35}));ball.add(seams);
let velocity=new THREE.Vector3(), score=[0,0], keys={};
const scoreEl=document.querySelector('#score'), msg=document.querySelector('#message');
function reset(){player.position.set(0,0,12);ball.position.set(1,.42,9);velocity.set(0,0,0);msg.textContent='Kick off! Move your player toward the ball.';}
function kick(){
 const dx=ball.position.x-player.position.x, dz=ball.position.z-player.position.z;
 if(Math.hypot(dx,dz)<2.6){const d=new THREE.Vector3(dx,0,dz).normalize();velocity.add(d.multiplyScalar(13));velocity.y=2.5;msg.textContent='Shot taken!';}
}
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.code==='Space'){e.preventDefault();kick();}if(e.key.toLowerCase()==='r')reset();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key.toLowerCase();b.addEventListener('pointerdown',e=>{e.preventDefault();if(k===' ')kick();else keys[k]=true;});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false));});
const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate); const dt=Math.min(clock.getDelta(),.035);
 const move=new THREE.Vector3((keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),0,(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0));
 if(move.lengthSq()){move.normalize();player.position.addScaledVector(move,8*dt);player.rotation.y=Math.atan2(move.x,move.z);}
 player.position.x=THREE.MathUtils.clamp(player.position.x,-15,15);player.position.z=THREE.MathUtils.clamp(player.position.z,-25,25);
 const dist=player.position.distanceTo(new THREE.Vector3(ball.position.x,0,ball.position.z));
 if(dist<1.15&&move.lengthSq()){velocity.x+=move.x*5*dt;velocity.z+=move.z*5*dt;}
 ball.position.addScaledVector(velocity,dt);velocity.multiplyScalar(Math.pow(.985,dt*60));velocity.y-=9.8*dt;
 if(ball.position.y<.42){ball.position.y=.42;if(velocity.y<0)velocity.y*=-.32;}
 if(ball.position.x<-16||ball.position.x>16){ball.position.x=THREE.MathUtils.clamp(ball.position.x,-16,16);velocity.x*=-.55;}
 if(ball.position.z<-27.4||ball.position.z>27.4){
  const home=ball.position.z>0;
  if(Math.abs(ball.position.x)<3.5){score[home?0:1]++;scoreEl.textContent=score[0]+' — '+score[1];msg.textContent='GOAL! Nice finish.';}
  else msg.textContent='Ball out. Play on!';
  reset();
 }
 ball.rotation.x+=velocity.z*dt;ball.rotation.z-=velocity.x*dt;
 opponent.position.x=Math.sin(performance.now()*.0006)*5;
 opponent.position.z=-12+Math.cos(performance.now()*.0004)*2;
 const target=new THREE.Vector3(player.position.x,0,player.position.z+13);
 camera.position.lerp(new THREE.Vector3(target.x,18,target.z+13),1-Math.pow(.001,dt));
 camera.lookAt(player.position.x,0,player.position.z-3);
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

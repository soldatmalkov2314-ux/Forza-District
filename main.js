import * as THREE from 'three';
import './style.css';

const mount=document.querySelector('#game');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x8db6c6);
scene.fog=new THREE.Fog(0x8db6c6,90,420);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,900);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;mount.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xc9eaff,0x35402f,2));
const sun=new THREE.DirectionalLight(0xffedcf,2.1);sun.position.set(-80,120,60);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const mat=(c,r=.8)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const roadMat=mat(0x252a2d),lineMat=mat(0xd8d8c8),grassMat=mat(0x526d49),buildingMats=[0x69757a,0x8c8173,0x566a70,0x9b9b8b].map(c=>mat(c));
function box(w,h,d,m,x,y,z,cast=true){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;scene.add(o);return o}
box(1000,.2,1000,grassMat,0,-.25,0,false);
box(18,.12,900,roadMat,0,-.08,0,false);
for(let z=-440;z<460;z+=18)box(.18,.02,7,lineMat,0,.0,z,false);
for(let side of [-1,1]){box(.5,.2,900,lineMat,9*side,.02,0,false);for(let z=-420;z<430;z+=35){box(2,.6,3,mat(0x555b5d),side*12,.1,z,false);}}
for(let x=-1;x<=1;x+=2)for(let z=-380;z<400;z+=35){let h=12+Math.random()*30,w=10+Math.random()*8;box(w,h,12,buildingMats[Math.floor(Math.random()*buildingMats.length)],x*(22+Math.random()*12),h/2,z);for(let y=4;y<h-2;y+=5)box(w*.7,.6,.04,mat(0x9ec8cf,.3),x*(22+Math.random()*12),y,z+6.03,false);}
for(let i=0;i<80;i++){let x=(Math.random()-.5)*250,z=(Math.random()-.5)*850;if(Math.abs(x)<15)continue;let trunk=box(.7,4,.7,mat(0x554331),x,2,z);let crown=new THREE.Mesh(new THREE.ConeGeometry(3,8,7),mat(0x31543b));crown.position.set(x,7,z);crown.castShadow=true;scene.add(crown);}
const car=new THREE.Group();scene.add(car);
const bodyMat=new THREE.MeshStandardMaterial({color:0x11a9d0,metalness:.65,roughness:.28});
const body=new THREE.Mesh(new THREE.BoxGeometry(2.15,.62,4.1),bodyMat);body.position.y=.95;body.castShadow=true;car.add(body);
const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.65,.72,1.9),mat(0x172b35,.22));cabin.position.set(0,1.58,-.25);cabin.castShadow=true;car.add(cabin);
const wheels=[];for(let x of [-1.12,1.12])for(let z of [-1.35,1.35]){let w=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.28,16),mat(0x111315));w.rotation.z=Math.PI/2;w.position.set(x,.55,z);w.castShadow=true;car.add(w);wheels.push(w);}
for(let x of [-.72,.72]){box(.24,.18,.12,mat(0xfff0c2),x,1.02,2.08,false);box(.24,.18,.12,mat(0xb51d24),x,1.02,-2.08,false);}
car.position.set(0,0,0);
let speed=0,heading=0,drift=0,score=0,gas=false,brake=false,hand=false,left=false,right=false,playing=false,quality='Высокая',motionBlur=false,day=true;
const hud=document.querySelector('#hud'),menu=document.querySelector('#menu'),panel=document.querySelector('#panel'),panelBody=document.querySelector('#panel-body'),audio=document.querySelector('#audio');
const saved=JSON.parse(localStorage.getItem('fd-save')||'{}');let paint=saved.paint||0;const paints=[0x11a9d0,0xd52c32,0xd5d5d5,0x20252b,0xe5a52b];bodyMat.color.setHex(paints[paint]);
function save(){localStorage.setItem('fd-save',JSON.stringify({paint}));}
function showMenu(){playing=false;hud.classList.add('hidden');panel.classList.add('hidden');menu.classList.remove('hidden');}
function start(){playing=true;menu.classList.add('hidden');panel.classList.add('hidden');hud.classList.remove('hidden');}
function openPanel(title,html){panel.querySelector('h1').textContent=title;panelBody.innerHTML=html;menu.classList.add('hidden');panel.classList.remove('hidden');}
document.querySelector('#drive').onclick=start;
document.querySelector('#garage').onclick=()=>openPanel('ГАРАЖ',`<div class="option"><b>ТЕКУЩАЯ МАШИНА</b><span>District Sport</span></div><div class="option"><b>ЦВЕТ КУЗОВА</b><div class="swatches">${paints.map((c,i)=>`<button class="swatch" data-paint="${i}" style="background:#${c.toString(16).padStart(6,'0')}"></button>`).join('')}</div></div><div class="option"><b>СОСТОЯНИЕ</b><span>готова к заезду</span></div>`),document.querySelector('#settings').onclick=()=>openPanel('НАСТРОЙКИ',`<div class="option"><b>КАЧЕСТВО ГРАФИКИ</b><select id="quality"><option>Высокая</option><option>Средняя</option><option>Низкая</option></select></div><div class="option"><b>РАЗМЫТИЕ В ДВИЖЕНИИ</b><input type="checkbox" id="blur"></div><div class="option"><b>ВРЕМЯ СУТОК</b><select id="time"><option>День</option><option>Вечер</option></select></div><p style="color:#9eafb8">На слабых устройствах выбери низкое качество для более плавной работы.</p>`);
document.querySelector('#music').onclick=()=>document.querySelector('#audio-file').click();
document.querySelector('#audio-file').onchange=e=>{let f=e.target.files[0];if(f){audio.src=URL.createObjectURL(f);audio.play().catch(()=>{});}};
document.querySelector('#back').onclick=()=>{panel.classList.add('hidden');menu.classList.remove('hidden');};
panelBody.addEventListener('click',e=>{let b=e.target.closest('[data-paint]');if(b){paint=+b.dataset.paint;bodyMat.color.setHex(paints[paint]);save();}});
panelBody.addEventListener('change',e=>{if(e.target.id==='quality'){quality=e.target.value;let p=quality==='Низкая'?1:quality==='Средняя'?1.3:1.7;renderer.setPixelRatio(Math.min(devicePixelRatio,p));renderer.shadowMap.enabled=quality!=='Низкая';}if(e.target.id==='time'){day=e.target.value==='День';scene.background.set(day?0x8db6c6:0x151d36);scene.fog.color.copy(scene.background);sun.intensity=day?2.1:.45;}if(e.target.id==='blur')motionBlur=e.target.checked;});
document.querySelector('#pause').onclick=showMenu;
function bind(id,set){let el=document.getElementById(id);el.addEventListener('pointerdown',e=>{e.preventDefault();set(true);});['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,()=>set(false)));}
bind('gas',v=>gas=v);bind('brake',v=>brake=v);bind('handbrake',v=>hand=v);bind('left',v=>left=v);bind('right',v=>right=v);
addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='w')gas=true;if(e.key==='ArrowDown'||e.key==='s')brake=true;if(e.key==='ArrowLeft'||e.key==='a')left=true;if(e.key==='ArrowRight'||e.key==='d')right=true;if(e.code==='Space')hand=true;});
addEventListener('keyup',e=>{if(e.key==='ArrowUp'||e.key==='w')gas=false;if(e.key==='ArrowDown'||e.key==='s')brake=false;if(e.key==='ArrowLeft'||e.key==='a')left=false;if(e.key==='ArrowRight'||e.key==='d')right=false;if(e.code==='Space')hand=false;});
let last=performance.now();
function animate(now){requestAnimationFrame(animate);let dt=Math.min((now-last)/1000,.04);last=now;
if(playing){let accel=gas?24:0;speed+=accel*dt;speed-=speed*(brake?3.8:.65)*dt;if(hand)speed-=speed*1.6*dt;speed=THREE.MathUtils.clamp(speed,0,65);
let steer=(right?1:0)-(left?1:0);let steerPower=(.55+speed/65)*dt;heading+=steer*steerPower*(hand?1.8:1)*(speed>.4?1:0);car.rotation.y=heading;
let slip=hand&&Math.abs(steer)>0&&speed>8;car.position.x+=Math.sin(heading)*speed*dt*.8;car.position.z-=Math.cos(heading)*speed*dt*.8;if(slip){drift+=speed*dt;score+=Math.floor(speed*dt*2);}else{drift=0;}if(Math.abs(car.position.x)>450)car.position.x=0;if(Math.abs(car.position.z)>440)car.position.z=0;
wheels.forEach(w=>w.rotation.x-=speed*dt);let target=new THREE.Vector3(car.position.x-Math.sin(heading)*9,car.position.y+5,car.position.z+Math.cos(heading)*9);camera.position.lerp(target,.09);camera.lookAt(car.position.x,1,car.position.z);
document.querySelector('#speed').textContent=Math.round(speed*3.6)+' KM/H';document.querySelector('#score').textContent='DRIFT '+score;
}else{camera.position.lerp(new THREE.Vector3(12,9,16),.025);camera.lookAt(0,0,0);}
renderer.render(scene,camera);}
camera.position.set(12,9,16);camera.lookAt(0,0,0);requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

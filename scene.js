import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';

// Original illustrative skid model, not a dimensional CAD model or hydraulic simulator.
const color={pump:0x7195a5,valve:0x859299,cooler:0x667f91,accumulator:0x879ba3};
const labels={pump:'Pump',valve:'Valve manifold',cooler:'Cooler',accumulator:'Accumulator'};
const states={healthy:0x7ed9cb,fault:0xf0806e,disagreement:0xe9b66d,neutral:0x748a99};
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
export class HydraulicRig{
 constructor(host,overlay,onSelect){
  this.host=host;this.overlay=overlay;this.onSelect=onSelect;this.parts={};this.selectable=[];this.selected='pump';this.paused=false;
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x14212b);this.scene.fog=new THREE.Fog(0x14212b,24,52);
  this.camera=new THREE.PerspectiveCamera(36,1,.1,90);
  this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.27;this.renderer.outputColorSpace=THREE.SRGBColorSpace;host.prepend(this.renderer.domElement);
  this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.enableDamping=true;this.controls.dampingFactor=.10;this.controls.enablePan=true;this.controls.minDistance=7;this.controls.maxDistance=26;this.controls.maxPolarAngle=Math.PI*.49;this.controls.target.set(0,.8,0);
  this.scene.add(new THREE.HemisphereLight(0xcfe9f8,0x39414a,2.0));
  const key=new THREE.DirectionalLight(0xfff0d7,3.0);key.position.set(-5,10,6);key.castShadow=true;key.shadow.mapSize.set(1536,1536);Object.assign(key.shadow.camera,{left:-10,right:10,top:8,bottom:-8,near:.5,far:27});key.shadow.bias=-.0005;this.scene.add(key);
  const rim=new THREE.DirectionalLight(0x87d7eb,1.2);rim.position.set(6,6,-7);this.scene.add(rim);
  this.mat={
   base:this.material(0x344754,.65,.47),rail:this.material(0x6d7c87,.68,.32),steel:this.material(0xaab6bd,.75,.26),
   dark:this.material(0x1d303b,.45,.46),rubber:this.material(0x20252a,.05,.75),copper:this.material(0xb98757,.66,.32),
   paint:this.material(0x54798b,.34,.43),orange:this.material(0xc9975a,.40,.47),bolt:this.material(0x9eafb7,.8,.25),
   panel:this.material(0x465b69,.55,.43),black:this.material(0x0f1e27,.2,.6)};
  this.makeBase();this.makePump();this.makeValve();this.makeCooler();this.makeAccumulator();this.makeConnections();
  this.setSelected('pump');this.reset();this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(host);this.resize();
  const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();let start=null;
  this.renderer.domElement.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY]});
  this.renderer.domElement.addEventListener('pointerup',e=>{if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>6)return;const r=this.renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,this.camera);const hit=ray.intersectObjects(this.selectable,false)[0];if(hit?.object.userData.part)this.onSelect(hit.object.userData.part);start=null});
  this.tick();
 }
 material(c,m=.5,r=.35){return new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r})}
 mesh(parent,g,mat,x=0,y=0,z=0){const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
 box(p,x,y,z,w,h,d,mat){return this.mesh(p,new THREE.BoxGeometry(w,h,d),mat,x,y,z)}
 cylinder(p,x,y,z,r1,r2,h,mat,axis='y',segments=36){const m=this.mesh(p,new THREE.CylinderGeometry(r1,r2,h,segments),mat,x,y,z);if(axis==='x')m.rotation.z=Math.PI/2;if(axis==='z')m.rotation.x=Math.PI/2;return m}
 sphere(p,x,y,z,r,mat,sx=1,sy=1,sz=1){const m=this.mesh(p,new THREE.SphereGeometry(r,32,16),mat,x,y,z);m.scale.set(sx,sy,sz);return m}
 between(p,a,b,r,mat,segments=24){const from=v(...a),to=v(...b),mid=from.clone().add(to).multiplyScalar(.5),d=to.clone().sub(from);const m=this.mesh(p,new THREE.CylinderGeometry(r,r,d.length(),segments),mat,mid.x,mid.y,mid.z);m.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return m}
 tubing(points,r=.083,mat=this.mat.copper){for(let i=0;i<points.length-1;i++)this.between(this.scene,points[i],points[i+1],r,mat);for(let i=1;i<points.length-1;i++)this.sphere(this.scene,...points[i],r,mat); }
 makeBase(){
  const floor=this.mesh(this.scene,new THREE.PlaneGeometry(70,70),this.material(0x21303b,.20,.9),0,-.26,0);floor.rotation.x=-Math.PI/2;floor.castShadow=false;
  const grid=new THREE.GridHelper(40,40,0x485c67,0x2c414f);grid.position.y=-.244;grid.material.transparent=true;grid.material.opacity=.45;this.scene.add(grid);
  this.box(this.scene,0,.01,0,10.8,.35,6.1,this.mat.base);
  this.box(this.scene,0,.22,0,10.6,.16,5.9,this.mat.panel);
  for(const z of [-2.87,2.87])this.box(this.scene,0,.05,z,10.9,.26,.16,this.mat.rail);
  for(const x of [-5.3,5.3])this.box(this.scene,x,.06,0,.18,.24,5.8,this.mat.rail);
  for(const x of [-4.85,-1.7,1.7,4.85])for(const z of [-2.58,2.58]){this.box(this.scene,x,-.18,z,.53,.22,.55,this.mat.dark);this.cylinder(this.scene,x,.35,z,.10,.10,.08,this.mat.bolt)}
  // Recessed rectangular return-fluid reservoir and service cover, purely illustrative.
  this.box(this.scene,0,.54,-.20,3.2,.38,1.0,this.mat.dark);this.box(this.scene,0,.77,-.20,3.15,.06,.96,this.mat.steel);
  for(const x of [-1.35,1.35])this.cylinder(this.scene,x,.83,-.17,.13,.13,.07,this.mat.bolt);
  // Service equipment plate on the front of the skid.
  this.box(this.scene,0,.15,2.99,2.15,.25,.035,this.mat.black);
 }
 part(id,pos,tag){
  const group=new THREE.Group();group.position.set(...pos);this.scene.add(group);
  const glow=this.material(states.neutral,.1,.35);glow.emissive.setHex(states.neutral);glow.emissiveIntensity=.35;
  const plate=this.box(group,0,.07,0,tag[3]||2.15,.11,tag[4]||1.65,this.mat.rail);
  const lamp=this.box(group,0,.16,(tag[4]||1.65)/2+.03,Math.min(tag[3]||2.15,1.65),.075,.14,glow);
  const label=document.createElement('button');label.className='rig-tag';label.type='button';label.innerHTML='<span>'+labels[id]+'</span><span class="tag-models"><i title="Auto-NAHL">A</i><i title="AdaBoost Fusion">F</i><i title="HELM">H</i></span>';label.addEventListener('click',()=>this.onSelect(id));this.overlay.append(label);
  this.parts[id]={group,anchor:v(tag[0],tag[1],tag[2]),glow,label,state:'neutral',lamp,plate};
  return group;
 }
 finish(id){const part=this.parts[id];part.group.traverse(o=>{if(o.isMesh){o.userData.part=id;this.selectable.push(o)}})}
 makePump(){
  const p=this.part('pump',[-2.95,.31,1.22],[-2.8,2.08,1.25,3.4,1.78]);
  this.box(p,-.74,.27,0,1.9,.27,1.25,this.mat.dark);
  const motor=this.material(color.pump,.52,.34);
  this.cylinder(p,-.89,1.02,0,.59,.59,1.5,motor,'x');
  for(let x=-1.55;x<-.15;x+=.16)this.cylinder(p,x,1.02,0,.64,.64,.065,this.mat.rail,'x',32);
  this.cylinder(p,-1.7,1.02,0,.59,.59,.12,this.mat.dark,'x');
  this.cylinder(p,-.1,1.02,0,.49,.49,.12,this.mat.steel,'x');
  this.cylinder(p,.10,1.02,0,.18,.18,.38,this.mat.copper,'x');
  this.box(p,-.9,1.77,0,.63,.25,.62,this.mat.dark);this.box(p,-.9,1.92,0,.67,.06,.66,this.mat.rail);
  this.box(p,.83,.26,0,1.21,.22,1.10,this.mat.dark);
  this.cylinder(p,.72,1.02,0,.53,.53,.86,this.mat.steel,'x');
  this.cylinder(p,1.19,1.02,0,.57,.57,.12,this.mat.paint,'x');
  this.cylinder(p,.72,1.66,0,.22,.22,.27,this.mat.copper);
  this.cylinder(p,.72,1.83,0,.29,.29,.09,this.mat.steel);
  for(let i=0;i<6;i++){let a=i*Math.PI/3;this.cylinder(p,1.27,1.02+.44*Math.cos(a),.44*Math.sin(a),.056,.056,.09,this.mat.bolt,'x',6)}
  this.finish('pump');
 }
 makeValve(){
  const p=this.part('valve',[1.0,.31,1.52],[1.0,2.1,1.52,2.7,1.55]);
  this.box(p,0,.28,0,2.5,.31,1.17,this.mat.dark);
  this.box(p,0,.74,0,2.35,.62,.96,this.mat.steel);
  for(const x of [-.75,0,.75]){
   this.box(p,x,1.16,0,.52,.35,.76,this.mat.panel);this.cylinder(p,x,1.49,0,.19,.19,.34,this.mat.orange);this.cylinder(p,x,1.70,0,.22,.22,.11,this.mat.dark);
   this.cylinder(p,x,.76,.59,.16,.16,.15,this.mat.copper,'z',12);
   this.cylinder(p,x,.76,-.59,.16,.16,.15,this.mat.copper,'z',12);
   for(const q of [-.28,.28])this.cylinder(p,x+q,1.08,.34,.06,.06,.10,this.mat.bolt,'y',6);
  }
  this.box(p,0,1.03,-.63,2,.20,.22,this.mat.dark);
  this.finish('valve');
 }
 makeCooler(){
  const p=this.part('cooler',[-3.15,.31,-1.58],[-3.15,2.6,-1.58,2.55,1.9]);
  this.box(p,0,.38,0,2.15,.50,1.42,this.mat.dark);
  this.box(p,0,1.28,0,2.1,1.53,.86,this.mat.steel);
  this.box(p,0,1.28,.47,1.88,1.31,.09,this.mat.black);
  for(let i=-.84;i<=.86;i+=.12)this.box(p,i,1.28,.55,.045,1.30,.24,this.mat.rail);
  for(let i=-.55;i<=.55;i+=.18)this.box(p,0,1.28+i,.66,1.9,.03,.04,this.mat.dark);
  for(const x of [-.82,.82]){this.cylinder(p,x,2.15,0,.14,.14,.25,this.mat.copper);this.cylinder(p,x,2.29,0,.20,.20,.08,this.mat.steel)}
  this.box(p,0,2.1,.02,2.17,.12,.92,this.mat.panel);
  for(const x of [-.92,.92])for(const y of [.63,1.93])this.cylinder(p,x,y,.75,.07,.07,.08,this.mat.bolt,'z',6);
  this.finish('cooler');
 }
 makeAccumulator(){
  const p=this.part('accumulator',[3.02,.31,-1.62],[3.12,3.13,-1.62,2.65,1.95]);
  this.box(p,0,.26,0,2.22,.25,1.37,this.mat.dark);
  for(const x of [-.66,.66]){
   const m=this.material(0x698898,.58,.32);
   this.cylinder(p,x,1.35,0,.46,.46,1.65,m);this.sphere(p,x,2.18,0,.46,m,1,.62,1);this.sphere(p,x,.52,0,.46,m,1,.55,1);
   this.cylinder(p,x,.33,0,.17,.17,.35,this.mat.steel);
   this.cylinder(p,x,2.54,0,.15,.15,.20,this.mat.orange);this.cylinder(p,x,2.67,0,.21,.21,.07,this.mat.dark);
   this.cylinder(p,x,1.58,0,.49,.49,.12,this.mat.rail);
   this.box(p,x,1.56,.54,.45,.17,.18,this.mat.dark);
  }
  this.box(p,0,1.52,-.52,2.03,.14,.15,this.mat.rail);
  this.finish('accumulator');
 }
 makeConnections(){
  // Fixed hydraulic circuit routing is illustrative. No animated flow rate or pressure is inferred.
  this.tubing([[-2.23,2.15,1.22],[-2.23,2.51,1.22],[-.83,2.51,1.22],[-.83,1.16,2.1],[.25,1.16,2.1]],.085);
  this.tubing([[.25,1.07,.93],[.25,1.07,.20],[-2.32,1.07,.20],[-2.32,2.93,-1.58],[-2.33,2.60,-1.58]],.083,this.mat.steel);
  this.tubing([[-3.97,2.60,-1.58],[-3.97,2.92,-1.58],[-4.82,2.92,-1.58],[-4.82,.55,-1.58],[-4.82,.55,1.22],[-4.58,.55,1.22]],.078);
  this.tubing([[1.75,1.07,2.12],[2.76,1.07,2.12],[2.76,1.07,.15],[4.25,1.07,.15],[4.25,.63,-1.62],[3.68,.63,-1.62]],.084);
  this.tubing([[3.68,.63,-1.62],[2.36,.63,-1.62]],.082,this.mat.steel);
  // Instrument gauges attached to representative measurement locations.
  for(const [x,y,z] of [[-1.02,2.50,1.22],[2.76,1.08,.36]]){
   this.between(this.scene,[x,y,z],[x,y+.38,z],.05,this.mat.steel);
   this.cylinder(this.scene,x,y+.49,z,.22,.22,.11,this.mat.steel,'z');
   this.cylinder(this.scene,x,y+.49,z+.066,.18,.18,.018,this.material(0xe0e3de,.1,.5),'z');
   const needle=this.box(this.scene,x+.035,y+.53,z+.085,.026,.14,.022,this.mat.dark);needle.rotation.z=-.40;
  }
 }
 resize(){const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false)}
 reset(){const ratio=this.host.clientWidth/Math.max(1,this.host.clientHeight);const dist=ratio<1.15?1.25:1;this.camera.position.set(11.9*dist,10.3*dist,11.4*dist);this.controls.target.set(0,.85,0);this.controls.update()}
 setSelected(id){this.selected=id;for(const [key,p] of Object.entries(this.parts)){p.label.classList.toggle('selected',key===id);p.glow.emissiveIntensity=key===id?.95:.25}}
 setPredictions(pred){for(const [id,p] of Object.entries(this.parts)){const rows=pred?.[id];const terms=rows?['autonahl','fusion','helm'].map(f=>rows[f]?.fault):[];const state=terms.length===3?(terms.every(Boolean)?'fault':terms.every(x=>!x)?'healthy':'disagreement'):'neutral';p.state=state;p.glow.color.setHex(states[state]);p.glow.emissive.setHex(states[state]);[...p.label.querySelectorAll('i')].forEach((el,i)=>{el.className=terms.length===3?(terms[i]?'fault':'healthy'):'';el.title=['Auto-NAHL','AdaBoost Fusion','HELM'][i]+(terms.length===3?(terms[i]?': fault':': no fault'):': awaiting result')})}}
 tick(){requestAnimationFrame(()=>this.tick());if(this.host.offsetWidth===0)return;this.controls.update();const width=this.host.clientWidth,height=this.host.clientHeight;for(const p of Object.values(this.parts)){const projected=p.anchor.clone().project(this.camera);const x=(projected.x*.5+.5)*width,y=(-projected.y*.5+.5)*height;p.label.style.left=Math.min(width-44,Math.max(44,x))+'px';p.label.style.top=Math.min(height-84,Math.max(54,y-7))+'px';p.label.hidden=projected.z>1||projected.z< -1;}this.renderer.render(this.scene,this.camera)}
}

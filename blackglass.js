import * as THREE from 'three'
import {model} from './art.js'
import {ribbonGarden} from './marine.js'

const {sin,cos,PI,hypot}=Math
const vec=(...values)=>new THREE.Vector3(...values)
export const sites={
  lift:['Lock elevator',0,-68,280],
  exchange:['Exchange',0,-102,104],
  foundry:['Ironworks',-235,-121,176],
  wheel:['Tidal engine',-252,-96,-68],
  vent:['Hot springs',212,-128,173],
  lamps:['Lantern farm',237,-83,-58],
  east:['East ear',161,-117,-211],
  west:['West ear',-166,-91,-247],
  tower:['Bell tower',-10,-89,-113],
  vault:['Archive',50,-139,-310]
}
export const deepPoints=Object.fromEntries(Object.entries(sites).map(([key,[name,...coords]])=>[key,vec(...coords)]))
export const ridges=[[-139,70,43,-71],[137,72,47,-69],[82,-154,31,-77],[-109,-143,30,-90],[-67,230,37,-97],[61,196,21,-74],[-264,-258,26,-76],[241,-231,34,-81]]
export function seabed(xx,zz){
  const rim=Math.max(Math.abs(xx)-280,Math.abs(zz)-324,0)
  return -160+sin(xx*.033)*5+cos(zz*.024)*6+sin(zz*.06+xx*.043)*2.6+rim*1.5
}

export function blackglass(){
  const scene=new THREE.Scene(),brass=0xd79245,stone=0x365168,iron=0x1d3448,copper=0x448b87,porcelain=0xd0c8ae
  scene.fog=new THREE.FogExp2(0x073451,.0105);scene.background=scene.fog.color
  let seed=7425,lastPing=-8
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function add(mesh,xx=0,yy=0,zz=0){scene.add(mesh);mesh.position.set(xx,yy,zz);return mesh}
  function lightMesh(draw,tint){const mesh=add(model(draw));mesh.material=new THREE.MeshBasicMaterial({color:tint});return mesh}
  add(new THREE.HemisphereLight(0xb7eaff,0x443959,1.26))
  add(new THREE.DirectionalLight(0x76e9ff,2.35),31,90,-43)
  const beam=add(new THREE.SpotLight(0xffecd0,1250,78,.53,.92,1.6));scene.add(beam.target)
  const rim=add(new THREE.PointLight(0x6dcfff,550,30))
  const floor=new THREE.PlaneGeometry(760,820,172,175).rotateX(-PI/2),coords=floor.attributes.position
  for(let index=0;index<coords.count;index++)coords.setY(index,seabed(coords.getX(index),coords.getZ(index)))
  floor.computeVertexNormals()
  const clock={value:0},origin={value:vec()},radius={value:0}
  const bottom=add(new THREE.Mesh(floor,new THREE.ShaderMaterial({uniforms:{clock,origin,radius},vertexShader:`varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 pos;uniform float clock,radius;uniform vec3 origin;
      void main(){vec2 uv=pos.xz;float lines=sin(uv.y*1.68+sin(uv.x*.45)+sin(uv.y*.31+uv.x*.12));
      float glow=sin(uv.x*.28+uv.y*.09+clock*.28)*cos(uv.y*.17+clock*.13);
      float dist=distance(cameraPosition,pos);vec3 col=mix(vec3(.075,.16,.22),vec3(.24,.55,.55),.4+.31*glow+.11*lines);
      col+=vec3(.38,.35,.19)*exp(-dist*.052);
      col+=vec3(.15,.77,.83)*(1.-smoothstep(.15,1.7,abs(distance(origin,pos)-radius)));
      gl_FragColor=vec4(mix(col,vec3(.027,.20,.32),smoothstep(6.,100.,dist)),1.);}` })))
  bottom.frustumCulled=false
  add(model(part=>{
    for(const [xx,zz,size,top] of ridges){
      for(let column=0;column<42;column++){
        const angle=column*2.4,reach=Math.sqrt(column/42),high=top-19*reach-random()*14
        part('drum',column%3?stone:iron,xx+cos(angle)*size*reach,(high-175)/2,zz+sin(angle)*size*reach,13,175+high,13,0,angle)
      }
    }
    for(let index=0;index<1050;index++){
      const xx=random()*670-335,zz=random()*740-370,yy=seabed(xx,zz),scale=2+random()*12
      part('rock',index%2?stone:copper,xx,yy,zz,scale*2,scale,scale,0,index)
    }
    for(const [key,{x:xx,y:yy,z:zz}] of Object.entries(deepPoints)){
      const base=yy-6
      for(const side of [-1,1])for(const end of [-1,1]){
        part('drum',copper,xx+side*6,(base-175)/2,zz+end*6,2,175+base,2)
        part('drum',brass,xx+side*6,base+1,zz+end*6,2.6,1,2.6)
      }
      part('block',stone,xx,base,zz,17,2,17)
      for(let bar=-3;bar<=3;bar++)part('block',iron,xx+bar*2,base+1.1,zz,1.65,.26,15)
      if(key==='lift'){
        for(let ring=0;ring<5;ring++)part('hoop',ring%2?copper:brass,xx,yy-2+ring*5,zz,12,12,7,PI/2)
        for(const side of [-1,1])part('drum',iron,xx+side*12,yy+12,zz,1.4,38,1.4)
      }else if(key==='tower'){
        for(let tier=0;tier<6;tier++){
          const height=base-tier*12
          part('block',iron,xx,height,zz-17,21,2,22)
          for(const side of [-1,1])for(const end of [-1,1])part('drum',porcelain,xx+side*8,height+6,zz-17+end*8,2,13,2)
        }
        part('block',brass,xx,base+13,zz-17,24,1.5,24);part('cone',copper,xx,base+21,zz-17,31,16,31,0,.4)
        part('drum',brass,xx,base+30,zz-17,.65,12,.65)
        part('ball',brass,xx,base+7,zz-17,8,9,8);part('drum',brass,xx,base+4,zz-17,11,1.5,11)
      }else if(key==='east'||key==='west'){
        for(let ring=1;ring<=9;ring++)part('hoop',ring%2?copper:brass,xx,yy+12,zz-14-ring*.36,ring*1.65,ring*1.65,4,.26)
        part('drum',iron,xx,yy-14,zz-14,4,55,4)
      }else if(key==='wheel'){
        for(const side of [-1,1])part('drum',brass,xx+side*19,yy-12,zz-14,3,85,3)
        part('hoop',iron,xx,yy+6,zz-14,20,20,20)
      }else if(key==='vent'||key==='lamps'){
        for(let stem=0;stem<20;stem++){
          const tall=30+random()*50
          part('drum',stem%2?copper:stone,xx+sin(stem)*24,yy-52+tall*.38,zz+cos(stem)*24,3,tall,3,0,0,sin(stem)*.08)
        }
      }else{
        for(let tier=0;tier<3;tier++){
          part('drum',tier%2?brass:copper,xx,yy+tier*6-8,zz-21,30-tier*5,6,30-tier*5)
          part('drum',iron,xx,yy+tier*6-5,zz-21,32-tier*5,1.4,32-tier*5)
        }
        part('ball',copper,xx,yy+6,zz-21,19,13,19)
        for(let pipe=0;pipe<5;pipe++)part('drum',brass,xx+pipe*3-6,yy-13,zz-23,1.6,60+6*sin(pipe),1.6)
      }
    }
  }))
  const wheel=add(model(part=>{
    for(let blade=0;blade<12;blade++){
      const angle=PI*blade/6
      part('block',blade%2?porcelain:brass,10*cos(angle),10*sin(angle),0,16,3.6,1,.42,0,angle)
    }
    part('drum',copper,0,0,0,8,9,8,PI/2)
  }),-252,-90,-82)
  const cities=[[-90,64],[89,88],[-85,-60],[52,-217],[-235,12],[254,96]]
  const windows=[]
  add(model(part=>{
    for(const [xx,zz] of cities)for(let street=-2;street<=2;street++)for(let row=-2;row<=2;row++){
      if(random()<.23)continue
      const left=xx+street*14,aft=zz+row*19,high=10+random()*32
      part('block',random()>.5?stone:iron,left,-168+high/2,aft,10,high,14)
      for(const side of [-1,1])part('block',copper,left+side*2.8,-167+high,aft,7,.8,16,0,0,-side*.47)
      for(let level=0;level<high-7;level+=5)for(const side of [-1,1])if(random()<.62)windows.push([left+side*2.7,-164+level,aft+7.04])
    }
  }))
  const lights=lightMesh(part=>{for(const window of windows)part('block',brass,...window,1.6,2,.3)},0xffbd6d)
  const hubs=Object.values(deepPoints)
  const marks=lightMesh(part=>{for(const point of hubs){
    for(const side of [-1,1])part('block',brass,point.x+side*6,point.y-3,point.z,1,.36,14)
    part('hoop',brass,point.x,point.y-3.6,point.z,4,4,3,PI/2)
  }},0x8fffe5)
  const cargo=add(model(part=>{
    for(let ring=0;ring<6;ring++)part('drum',ring%2?brass:iron,0,ring*.52-1.3,0,2.9,.53,2.9)
    part('hoop',porcelain,0,1.9,0,.65,.65,1.8)
  }))
  const tracer=add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([vec(),vec()]),new THREE.LineBasicMaterial({color:0xffd39a})));tracer.frustumCulled=false
  const beacon=add(new THREE.Mesh(new THREE.OctahedronGeometry(1.15),new THREE.MeshBasicMaterial({color:0xffda81})))
  const echo=add(new THREE.Mesh(new THREE.SphereGeometry(1,40,24),new THREE.MeshBasicMaterial({color:0x7dffe4,wireframe:true,transparent:true,depthWrite:false})))
  const plankton=new Float32Array(4200)
  for(let index=0;index<plankton.length;index++)plankton[index]=random()*130-65
  const dust=add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(plankton,3)),new THREE.PointsMaterial({color:0xa1faff,size:.14,transparent:true,opacity:.55})))
  const bloom=lightMesh(part=>{
    for(let index=0;index<460;index++){
      const angle=index*2.4,reach=random()*46
      part('rock',brass,sin(angle)*reach,cos(index)*13+sin(index*.53)*7,cos(angle)*reach,.28+random(),.6,.38)
    }
  },0x75ffbd)
  const halo=add(new THREE.PointLight(0x46ffce,850,36))
  const fronds=ribbonGarden(scene,random,hubs.map(point=>[point.x,point.z]),seabed,true)
  const clouds=lightMesh(part=>{
    for(let index=0;index<270;index++)part('rock',brass,random()*26-13,random()*34-12,random()*26-13,.39,.92,.45)
  },0xff9648)
  function ping(time,position){lastPing=time;origin.value.copy(position);echo.position.copy(position)}
  function update(time,sub,progress,goal){
    const pos=sub.position,age=time-lastPing
    fronds(time,true)
    beam.position.set(0,0,-3.5).applyQuaternion(sub.quaternion).add(pos);beam.target.position.set(0,-4,-22).applyQuaternion(sub.quaternion).add(pos)
    rim.position.copy(pos);rim.position.y+=7;rim.position.z+=3
    wheel.rotation.z=time*(progress.engine&&progress.resolved!=='dark'?1.4:.09);lights.visible=progress.grid&&progress.resolved!=='dark'
    marks.material.color.set(progress.grid?0xffd497:0x7ef9ff)
    cargo.visible=!progress.engine;tracer.visible=!!progress.coil
    if(progress.coil){cargo.position.set(0,-.45,7).applyQuaternion(sub.quaternion).add(pos);tracer.geometry.setFromPoints([pos,cargo.position])}
    else cargo.position.copy(deepPoints.foundry)
    beacon.visible=!!goal
    if(goal){beacon.position.copy(goal);beacon.position.y+=2+sin(time*2);beacon.rotation.y=time}
    echo.visible=age<2;echo.scale.setScalar(1+age*52);echo.material.opacity=.21*(1-age/2)
    clock.value=time;radius.value=age*52
    dust.position.copy(pos);dust.position.y+=sin(time*.3)*8;dust.rotation.y=time*.025
    bloom.position.copy(deepPoints.lamps);bloom.rotation.y=time*.071
    halo.position.copy(progress.jar?pos:deepPoints.lamps);halo.intensity=850+sin(time*3)*220
    clouds.position.copy(deepPoints.vent);clouds.rotation.y=-time*.15;clouds.position.y+=4*sin(time)
  }
  return {scene,ping,update}
}

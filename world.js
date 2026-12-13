import * as THREE from 'three'
import {model,landmark,creature} from './art.js'
const {sin,cos,abs,hypot,atan2,PI}=Math
export const clamp=(value,min,max)=>Math.max(min,Math.min(value,max))
export function world(scene,sea,level,code=0){
  let seed=code||level+1234
  const shift=code?randomAngle(code):0
  function randomAngle(value){return (value*2654435761>>>0)/4294967296*PI*2}
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const biome=level%4, size=61+level*2
  const sky=(sea?[0x077b9e,0x126396,0x31458b,0x008884]:[0x89dcff,0xffbf92,0xa9dfff,0x9d9bdf])[biome]
  scene.background=new THREE.Color(sky)
  scene.fog=new THREE.FogExp2(sky,sea?.018:.0078)
  const sun=new THREE.DirectionalLight(biome===1?0xffce99:0xfff4df,2.18)
  sun.position.set(70,104,43)
  scene.add(sun,new THREE.HemisphereLight(sea?0xbfffff:0xffffff,sea?0x448abc:0xc4a4b4,1.95))
  function place(object,xx,yy,zz){
    object.position.set(xx,yy,zz); scene.add(object); return object
  }
  function radius(angle){return size+sin(angle*(3+level%3)+shift)*(6+level*.52)+sin(angle*2+level-shift)*6}
  function ground(xx,zz){
    const angle=atan2(xx,zz), distance=hypot(xx,zz), delta=distance-radius(angle)
    const hill=sin(xx*.07+level)*cos(zz*.067)*4+sin(zz*.045)*2
    if(sea)return -21+hill+Math.max(0,delta-18)*.43
    return 8+hill+clamp((-delta-14)*.34,0,17)*clamp(distance/24,0,1)-Math.max(0,delta-18)*.88
  }
  function route(angle,offset=0){
    const length=radius(angle)+offset, xx=sin(angle)*length,zz=cos(angle)*length
    return new THREE.Vector3(xx,ground(xx,zz)+(sea?9+sin(angle*3)*5:0),zz)
  }
  const divisions=sea?72:128
  const terrain=new THREE.PlaneGeometry(320,320,divisions,divisions).rotateX(-PI/2)
  const vertices=terrain.attributes.position, colors=[], tint=new THREE.Color()
  for(let point=0;point<vertices.count;point++){
    const xx=vertices.getX(point),zz=vertices.getZ(point), height=ground(xx,zz)
    vertices.setY(point,height)
    tint.set(sea?[0x4faaa5,0x5688a8,0x7466a0,0x5aaa82][biome]:height<2.6?0xffda8d:[0x86cb57,0xeab05a,0xb6dfd9,0x79bb88][biome]).multiplyScalar(.9+.15*random())
    colors.push(tint.r,tint.g,tint.b)
  }
  terrain.setAttribute('color',new THREE.Float32BufferAttribute(colors,3)); terrain.computeVertexNormals()
  scene.add(new THREE.Mesh(terrain,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true})))
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(900,900),new THREE.MeshBasicMaterial({color:sea?0x6bebee:0x21bad2,side:THREE.DoubleSide}))
  surface.rotation.x=-PI/2; scene.add(surface)
  if(!sea){
    const road=[], shades=[]
    for(let segment=0;segment<=420;segment++){
      for(const offset of [-6,-5.55,-.14,.14,5.55,6]){
        const point=route(segment*PI/210,offset)
        road.push(point.x,point.y+.19,point.z)
      }
    }
    const strip=new THREE.BufferGeometry(),indices=[]
    strip.setAttribute('position',new THREE.Float32BufferAttribute(road,3))
    for(let index=0;index<420*6;index++){
      if(index%6===5)continue
      indices.push(index,index+1,index+6,index+1,index+7,index+6)
      tint.set(index%6===0||index%6===4?0xfff1c3:index%6===2&&index%48<24?0xffce51:0x596675)
      for(let corner=0;corner<6;corner++)shades.push(tint.r,tint.g,tint.b)
    }
    strip.setIndex(indices)
    const asphalt=strip.toNonIndexed(); asphalt.setAttribute('color',new THREE.Float32BufferAttribute(shades,3)); asphalt.computeVertexNormals()
    scene.add(new THREE.Mesh(asphalt,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})))
  }
  const obstacles=[]
  scene.add(model(add=>{
    for(let index=0;index<14;index++){
      const {x:xx,y:yy,z:zz}=route((index+.5)*PI/7,index%2?15:-19)
      const floor=ground(xx,zz)
      landmark(add,sea,xx,floor,zz,index+level)
      for(const offset of sea?[-6,6]:[0]) obstacles.push({xx:xx+offset,zz,top:floor+(sea?11:22),radius:sea?2.4:5})
    }
    for(let index=0;index<240;index++){
      const angle=random()*PI*2,length=random()*(size+33),xx=length*sin(angle),zz=length*cos(angle),yy=ground(xx,zz)
      const scale=.65+random()*1.45
      if(abs(length-radius(angle))<9||(!sea&&yy<1))continue
      if(index%4===0){
        add('rock',sea?0x33577d:0x8899a0,xx,yy,zz,scale*4,scale*3,scale*4)
      }else if(sea){
        const coral=[0xff5667,0xff9c4a,0x34ddaa,0xca67ee][Math.floor(random()*4)]
        for(let branch=-1;branch<=1;branch++)add('rock',coral,xx+branch*scale,yy+scale,zz,.87*scale,(branch?3:5)*scale,scale,0,0,-branch*.43)
      }else{
        add('block',0x915237,xx,yy+scale,zz,.58*scale,3*scale,.58*scale)
        add('cone',[0x248765,0xdb572a,0x277878,0x32776b][biome],xx,yy+3.3*scale,zz,3.3*scale,5*scale,3.3*scale)
        add('cone',[0x50b953,0xff9136,0xf0ffff,0x54a491][biome],xx,yy+4.9*scale,zz,2.6*scale,3.7*scale,2.6*scale)
      }
    }
    for(let index=0;index<44;index++){
      const angle=random()*PI*2,length=145+random()*55,xx=length*sin(angle),zz=length*cos(angle)
      if(!sea){
        add('cone',0x498496,xx,-4,zz,68,55+random()*96,69)
        add('rock',0xfffaf1,xx,40+random()*23,zz,30+random()*35,10,24)
      }
    }
    for(let index=0;index<440;index++){
      const xx=random()*260-130,zz=random()*260-130,yy=ground(xx,zz)
      if(sea)add('block',0xafeeee,xx,-.16,zz,random()*5,.04,.14)
      else if(yy<0)add('block',0xb7faf4,xx,.09,zz,random()*6,.06,.28)
      else if(abs(hypot(xx,zz)-radius(atan2(xx,zz)))>7)add('rock',index%2?0xfff6bf:0xff8660,xx,yy+.23,zz,.58,.7,.58)
    }
  }))
  const swimmers=[]
  if(sea){
    const fish=creature(true)
    const school=new THREE.InstancedMesh(fish.geometry,fish.material,32)
    school.frustumCulled=false;scene.add(school)
    for(let index=0;index<32;index++)swimmers.push(new THREE.Object3D())
    school.onBeforeRender=()=>{
      swimmers.forEach((fish,index)=>{fish.updateMatrix();school.setMatrixAt(index,fish.matrix)})
      school.instanceMatrix.needsUpdate=true
    }
    const dust=new THREE.BufferGeometry(), points=[]
    for(let index=0;index<4200;index++)points.push(random()*220-110,-random()*24,random()*220-110)
    dust.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
    scene.add(new THREE.Points(dust,new THREE.PointsMaterial({size:.105,color:0xbeffff,transparent:true,opacity:.61})))
  }
  function animate(time){
    swimmers.forEach((fish,index)=>{
      const angle=Math.floor(index/4)*PI/4+time*.104+index%4*.035
      fish.position.copy(route(angle,(index%4-1)*1.8));fish.position.y+=2+sin(time*2+index)
      fish.rotation.y=angle-PI/2
    })
  }
  return {place,ground,route,obstacles,animate,radius,surface}
}

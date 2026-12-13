import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,sin,cos,exp,abs,hypot}=Math
const turn=2*PI,ink=0x14293b,rubber=0x091925,ivory=0xffebbb,bronze=0xd38a45,gold=0xffcd77,steel=0x577789
const point=(...coords)=>new THREE.Vector3(...coords)

function surface(width,height,sample){
  const pixels=new Uint8ClampedArray(width*height*4)
  for(let row=0;row<height;row++)for(let column=0;column<width;column++){
    const rgb=sample(column,row),offset=4*(row*width+column)
    pixels[offset]=rgb[0];pixels[offset+1]=rgb[1];pixels[offset+2]=rgb[2];pixels[offset+3]=255
  }
  const texture=new THREE.DataTexture(new Uint8Array(pixels.buffer),width,height)
  texture.colorSpace=THREE.SRGBColorSpace
  texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter
  texture.needsUpdate=true
  return texture
}

let enamel,reflection
function shellFinish(){
  const stencil=['11110011111','11011000011','11011000110','11011001100','11011001100','11011011000','01110011000']
  let seed=771
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  return surface(512,256,(pixel,line)=>{
    const row=line*2,column=pixel*2,across=512-column,edge=abs(across),grain=random(),salt=random()
    const seam=Math.min(abs(row-72),abs(row-292),abs(row-426),abs(edge-105),abs(edge-296))
    const wear=grain*.65+salt*.25+.1*sin(column*.31+sin(row*.6))
    const shade=246-9*grain-6*sin(row*.13+sin(column*.05))-Math.max(0,edge-285)*.45
    if(wear>.97||seam<5&&wear>.8)return [130,141,143]
    if(seam<2)return [85,85,85]
    if(seam===2)return [255,255,250]
    if((abs(row-72)<8||abs(row-292)<8||abs(row-426)<8)&&column%18<3)return [110,106,98]
    if(row>303&&row<392&&edge<72){
      if(stencil[Math.floor((row-308)/11)]?.[Math.floor((across+61)/11)]==='1')return [24,37,53]
      if(row>383||row<307)return [50,52,56]
    }
    if(edge>109&&edge<144&&row>160&&row<276&&(row+edge*.45)%19<9)return [48,50,56]
    return [shade,shade,shade]
  })
}

function canopyFinish(){
  return surface(256,256,(column,row)=>{
    const horizontal=column/128-1,vertical=row/128-1,radius=hypot(horizontal,vertical)
    const rim=exp(-((radius-.94)**2)*185),sea=exp(-((vertical+.44)**2)*10)
    const sky=Math.max(0,vertical+.23-horizontal*.14),arc=vertical-.64+horizontal**2*.58
    const glint=exp(-((arc/.065)**2+(horizontal+.31)**6*19))*200+exp(-((arc+.13)**2)*1650-horizontal**2*5)*72
    return [7+rim*90+sky*37+glint,27+rim*155+sky*117+sea*50+glint,51+rim*153+sky*135+sea*62+glint]
  })
}

export function bathyscaphe(paint){
  enamel??=shellFinish();reflection??=canopyFinish()
  const sub=new THREE.Group(),rotor=new THREE.Group()
  sub.add(rotor);rotor.position.z=3.27
  const body=[],fittings=[],glass=[],lights=[],blades=[]
  function add(batch,geometry,tint,position,axis){
    if(axis)geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(point(0,0,1),point(...axis).normalize()))
    geometry.translate(...position)
    const colour=new THREE.Color(tint),values=new Float32Array(geometry.attributes.position.count*3)
    for(let index=0;index<values.length;index+=3)colour.toArray(values,index)
    geometry.setAttribute('color',new THREE.BufferAttribute(values,3))
    batch.push(geometry)
    return geometry
  }
  function spin(batch,tint,position,profile,axis,segments=32,flatten=1){
    const shape=new THREE.LatheGeometry(profile.map(([depth,radius])=>new THREE.Vector2(radius,depth)),segments)
    return add(batch,shape.rotateX(PI/2).scale(1,flatten,1),tint,position,axis)
  }
  function rim(tint,position,radius,thickness,axis,batch=fittings,segments=32){
    return add(batch,new THREE.TorusGeometry(radius,thickness,8,segments),tint,position,axis)
  }
  function pipe(tint,radius,coords){
    const path=new THREE.CatmullRomCurve3(coords.map(coord=>point(...coord)))
    add(fittings,new THREE.TubeGeometry(path,coords.length*4,radius,8),tint,[0,0,0])
  }
  function studs(center,radius,count,axis,scale=.046){
    const normal=point(...axis),orientation=new THREE.Quaternion().setFromUnitVectors(point(0,0,1),normal)
    for(let index=0;index<count;index++){
      const angle=index*turn/count,offset=point(radius*cos(angle),radius*sin(angle),0).applyQuaternion(orientation).add(point(...center))
      spin(fittings,gold,offset.toArray(),[[0,scale],[scale*.5,scale],[scale*.7,scale*.75],[scale*.7,0]],axis,6)
    }
  }
  const origin=[0,0,0],up=[0,1,0],forward=[0,0,-1],aft=[0,0,1]
  const profile=[[-1.96,1.42],[-1.8,1.57],[-1.53,1.69],[-1.1,1.77],[-.56,1.81],[0,1.81],[.6,1.76],[1.14,1.65],[1.68,1.48],[2.13,1.26],[2.49,1.02],[2.77,.76],[2.94,.48],[2.99,0]]
  const shell=spin(body,paint,origin,profile,null,64,.91)
  const {uv,position,color}=shell.attributes
  for(let index=0;index<uv.count;index++){
    const depth=position.getZ(index),height=position.getY(index)
    uv.setY(index,(depth+1.96)/4.95)
    if(height<-.64)color.setXYZ(index,.06,.115,.16)
  }
  spin(fittings,ink,origin,[[-2.12,1.49],[-2.07,1.57],[-1.97,1.61],[-1.79,1.62],[-1.73,1.57]],null,64,.93)
  for(const depth of [-2.065,-1.83])rim(bronze,[0,0,depth],1.59,.046,null,fittings,64).scale(1,.93,1)
  spin(glass,0xffffff,origin,[[-3.68,0],[-3.65,.31],[-3.55,.64],[-3.39,.93],[-3.16,1.17],[-2.85,1.36],[-2.5,1.48],[-2.08,1.51]],null,64,.94)
  for(const angle of [0,PI])pipe(ink,.045,[[1.51*cos(angle),0,-2.1],[1.43*cos(angle),-.04,-2.67],[1.2*cos(angle),-.12,-3.1],[.76*cos(angle),-.27,-3.46],[0,-.35,-3.64]])

  spin(fittings,ink,[0,1.36,-.24],[[-.1,1.06],[.12,1.02],[.21,.89],[.23,0]],up,48)
  spin(fittings,ivory,[0,1.51,-.24],[[0,.9],[.1,.88],[.34,.8],[.4,.72],[.4,0]],up,48)
  rim(bronze,[0,1.86,-.24],.77,.069,up)
  spin(fittings,ink,[0,1.9,-.24],[[-.02,.76],[.06,.73],[.11,.61],[.11,0]],up)
  studs([0,1.986,-.24],.66,12,up)
  rim(gold,[0,2.02,-.24],.46,.032,up)
  spin(fittings,bronze,[0,2,-.24],[[0,.24],[.09,.21],[.15,.128],[.68,.128],[.7,0]],up)
  for(const height of [2.19,2.53])rim(ink,[0,height,-.24],.135,.033,up)
  spin(fittings,paint,[0,2.73,-.37],[[-.38,.18],[-.28,.23],[.16,.23],[.27,.16],[.31,0]])
  rim(ink,[0,2.73,-.74],.174,.044)
  spin(glass,0xffffff,[0,2.73,-.74],[[-.062,0],[-.05,.09],[0,.17]])
  spin(lights,0xff6141,[0,2.73,-.1],[[0,.115],[.045,.1],[.064,0]])

  for(const side of [-1,1]){
    const nav=side>0?0x38ffcd:0xff4334,engine=side*1.69
    const wing=new THREE.LatheGeometry([[0,.68],[.43,.82],[1.13,.67],[1.54,.47],[1.69,.31],[1.74,.15],[1.75,0]].map(([span,chord])=>new THREE.Vector2(chord,span)),32)
    wing.scale(1,.99,.19).rotateX(PI/2).rotateY(side*PI/2)
    const vertices=wing.attributes.position
    for(let index=0;index<vertices.count;index++)vertices.setZ(index,vertices.getZ(index)+abs(vertices.getX(index))*.38)
    wing.computeVertexNormals();add(fittings,wing,paint,[engine,-.11,.96])
    const tip=[side*3.31,-.11,1.59]
    spin(fittings,ink,tip,[[-.51,0],[-.34,.112],[.18,.131],[.31,.095],[.32,0]],null,16)
    spin(lights,nav,tip,[[.18,.135],[.32,.121],[.4,.08],[.43,0]],null,16)
    rim(gold,[tip[0],tip[1],1.75],.13,.017)
    const pod=[engine,-.13,0]
    spin(fittings,ivory,pod,[[-1.96,.35],[-1.83,.47],[-1.58,.55],[-1.14,.59],[.58,.62],[1.61,.59],[2.13,.5],[2.27,.44]])
    for(const depth of [-1.21,1.54]){
      spin(fittings,ink,[engine,-.13,depth],[[-.095,.586],[-.071,.612],[.071,.612],[.095,.586]])
      rim(bronze,[engine,-.13,depth],.612,.021)
    }
    rim(ink,[engine,-.13,-1.95],.36,.083)
    rim(gold,[engine,-.13,-2],.322,.038)
    spin(lights,0xfff9ca,pod,[[-2.127,0],[-2.1,.19],[-2.01,.308]])
    spin(fittings,ink,pod,[[2.05,.491],[2.16,.537],[2.29,.523],[2.56,.413],[2.61,.355],[2.61,0]])
    for(let index=0;index<3;index++)rim(index===1?steel:bronze,[engine,-.13,2.24+.135*index],.52-.046*index,.036)
    rim(0x69fff9,[engine,-.13,2.61],.298,.034,null,lights)
    rim(steel,[engine,-.13,2.61],.202,.036)
    spin(fittings,rubber,pod,[[2.61,.17],[2.655,.13],[2.655,0]])
    studs([engine,-.13,2.603],.37,8,aft,.029)
    pipe(bronze,.042,[[engine,.4,-.91],[engine,.56,-.8],[engine,.61,-.56],[engine,.61,.84],[engine,.56,1.1],[engine,.4,1.22]])
    pipe(steel,.075,[[side*.83,-1.08,-1.96],[side*.91,-1.63,-1.45],[side*.91,-1.74,-.93],[side*.91,-1.74,1.28],[side*.83,-1.02,1.81]])
    const normal=[side*.8,.6,0],window=[side*1.367,1.024,-.79]
    spin(fittings,ink,window,[[-.15,.43],[.01,.423],[.059,.36],[.06,0]],normal)
    rim(bronze,[side*1.415,1.06,-.79],.32,.052,normal)
    spin(glass,0xffffff,window,[[.055,.3],[.124,.22],[.157,0]],normal)
    pipe(ivory,.033,[[side*.86,1.35,.07],[side*.86,1.53,.24],[side*.83,1.53,.58],[side*.7,1.36,1.36],[side*.64,1.12,1.58]])
    for(let index=0;index<5;index++){
      const depth=.25+index*.19
      pipe(ink,.045,[[side*1.34,.98-depth*.17,depth],[side*1.16,1.214-depth*.17,depth],[side*1.04,1.3-depth*.17,depth]])
    }
    pipe(ink,.082,[[side*.66,.52,2.49],[side*.68,.59,2.84],[side*.61,.66,3.14]])
  }
  spin(fittings,ink,origin,[[2.81,.85],[2.87,.95],[3.09,.99],[3.38,.961],[3.46,.911],[3.46,.835],[3.39,.81],[2.91,.81],[2.81,.85]],null,56)
  rim(gold,[0,0,3.447],.875,.041,null,fittings,56)
  rim(bronze,[0,0,3.14],.98,.031,null,fittings,56)
  spin(fittings,steel,origin,[[2.88,.27],[3.04,.24],[3.17,.158],[3.28,.15]])
  for(let index=0;index<5;index++){
    const blade=new THREE.LatheGeometry([[.1,.064],[.28,.114],[.55,.167],[.68,.15],[.745,.09],[.769,0]].map(([span,width])=>new THREE.Vector2(width,span)),16)
    const vertices=blade.attributes.position
    for(let vertex=0;vertex<vertices.count;vertex++){
      const span=vertices.getY(vertex),width=vertices.getX(vertex)
      vertices.setXYZ(vertex,width+.34*span**2,span,vertices.getZ(vertex)*.22+width*(.88-span*.67))
    }
    blade.computeVertexNormals();add(blades,blade.rotateZ(index*turn/5),gold,origin)
  }
  spin(blades,bronze,origin,[[-.14,.15],[-.06,.203],[.11,.195],[.2,.115],[.22,0]])
  rim(ink,[0,0,.119],.175,.023,null,blades)
  spin(blades,gold,origin,[[.192,.1],[.244,.082],[.244,0]],null,6)

  function assemble(batch,material,parent=sub){
    const mesh=new THREE.Mesh(mergeGeometries(batch),material)
    mesh.castShadow=mesh.receiveShadow=batch!==lights
    parent.add(mesh)
  }
  const metal=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.27})
  assemble(body,new THREE.MeshStandardMaterial({vertexColors:true,map:enamel,roughness:.29,metalness:.12}))
  assemble(fittings,metal)
  assemble(glass,new THREE.MeshMatcapMaterial({matcap:reflection}))
  assemble(lights,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}))
  assemble(blades,metal,rotor)
  return {sub,rotor}
}

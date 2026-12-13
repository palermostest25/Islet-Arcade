import * as THREE from 'three'

const shapes = {
  block: new THREE.BoxGeometry(),
  ball: new THREE.SphereGeometry(.5,10,7),
  rock: new THREE.IcosahedronGeometry(.55),
  drum: new THREE.CylinderGeometry(.5,.5,1,12),
  cone: new THREE.ConeGeometry(.5,1,8),
  hoop: new THREE.TorusGeometry(1,.065,6,36)
}
const paint = new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true})
const matrix = new THREE.Matrix4(), vertex = new THREE.Vector3(), color = new THREE.Color()
export function model(draw) {
  const positions=[], colors=[]
  function part(shape,tint,xx,yy,zz,width,height,depth,rx=0,ry=0,rz=0){
    matrix.makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).scale(vertex.set(width,height,depth)).setPosition(xx,yy,zz)
    color.set(tint)
    const {index,attributes:{position}}=shapes[shape]
    for(let point=0;point<(index?.count??position.count);point++){
      vertex.fromBufferAttribute(position,index?index.getX(point):point).applyMatrix4(matrix)
      positions.push(vertex.x,vertex.y,vertex.z)
      colors.push(color.r,color.g,color.b)
    }
  }
  draw(part)
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  return new THREE.Mesh(geometry,paint)
}
const ink=0x17334b, cream=0xfff6d6, gold=0xffaa16, glass=0x3faec4, red=0xee4835
export function vehicle(sea,body=sea?gold:red){
  return model(add=>{
    if(sea){
      add('ball',body,0,0,0,3.7,3.3,5.7)
      add('ball',ink,0,0,-1.75,3.15,2.96,2.68)
      add('ball',glass,0,0,-1.93,3,2.78,2.65)
      add('drum',body,0,1.6,0,1.65,.8,1.55)
      add('drum',ink,0,2.04,0,1.78,.15,1.67)
      add('drum',cream,0,2.45,0,.35,.75,.35)
      add('drum',red,0,2.8,-.19,.49,.75,.49,Math.PI/2)
      add('block',red,0,.95,2.25,.22,1.45,1.1,.28)
      add('block',gold,0,0,2,4.7,.15,.9)
      add('hoop',ink,0,0,3,1.05,1.05,2.6)
      add('drum',ink,0,0,2.72,.87,1,.87,Math.PI/2)
      for(const side of [-1,1]){
        add('drum',ink,side*1.76,.12,-.18,1.32,.25,1.32,0,0,Math.PI/2)
        add('drum',glass,side*1.9,.12,-.18,1,.06,1,0,0,Math.PI/2)
        add('drum',ink,side*1.05,-1.32,0,.29,3.6,.29,Math.PI/2)
        add('ball',cream,side*1.2,-.53,-1.81,.58,.58,.58)
        add('ball',red,side*.84,.48,2.15,.45,.45,.38)
      }
    }else{
      add('block',body,0,1.04,0,2.48,1.25,4.4)
      add('block',cream,0,1.7,.32,2.44,.46,3.72)
      add('block',ink,0,2.24,.32,2.3,.94,3.6)
      add('block',cream,0,2.8,.32,2.5,.23,3.84)
      add('block',cream,0,1.55,-1.88,2.47,.21,.67)
      for(const side of [-1,1]){
        for(const end of [-1,1]){
          add('drum',ink,side*1.14,.57,end*1.39,1.14,.47,1.14,0,0,Math.PI/2)
          add('drum',cream,side*1.39,.57,end*1.39,.63,.06,.63,0,0,Math.PI/2)
          add('block',cream,side*1.14,2.29,.32+end*1.74,.14,.9,.15)
          add('block',ink,0,.74,end*2.25,2.63,.25,.2)
        }
        add('block',cream,side*1.16,2.24,-.27,.09,.85,.13)
        add('block',gold,side*.91,1.25,2.22,.36,.33,.08)
        add('block',cream,side*.82,1.22,-2.24,.53,.38,.09)
        add('block',ink,side*1.33,2.07,-1.22,.32,.42,.14)
        add('block',ink,0,3,side*.98,2.18,.15,.2)
        add('block',cream,side*.54,3.36,.32,.1,.57,1.52)
      }
      add('block',gold,0,3.34,.32,1.8,.49,1.47)
      add('block',cream,0,1.07,2.22,.8,.31,.06)
      add('block',glass,0,1.08,2.26,.6,.09,.04)
    }
  })
}
export function creature(sea){
  return model(add=>{
    add('ball',sea?0xff7250:gold,0,.48,0,.87,.85,1.35)
    if(sea){
      add('ball',cream,0,.48,.12,.9,.88,.28)
      add('cone',red,0,.48,.74,.84,.68,.83,-Math.PI/2)
    }else{
      add('ball',gold,0,1,-.39,.87,.87,.87)
      add('block',0xff6622,0,.91,-.83,.4,.15,.35)
    }
    for(const side of [-1,1])add('ball',ink,side*.29,sea?.57:1.12,sea?-.4:-.64,.15,.15,.15)
  })
}
export function landmark(add,sea,xx,yy,zz,variant){
  const tint=[red,0x00b3a0,gold,0xaa70e2][variant%4]
  if(sea){
    for(const side of [-1,1]){
      add('drum',0x79b7ae,xx+side*6,yy+4,zz,2,12,2)
      add('block',0xadd4be,xx+side*6,yy+10,zz,3,1,3)
    }
    add('block',0x8cc6b7,xx,yy+11,zz,16,1.5,3)
    add('rock',tint,xx,yy+12,zz,5,3,3)
  }else if(variant%4===0){
    for(let layer=0;layer<5;layer++)add('drum',layer%2?red:cream,xx,yy+layer*3+1,zz,6-layer*.56,3.1,6-layer*.56)
    add('drum',ink,xx,yy+14.6,zz,5,.6,5)
    add('drum',gold,xx,yy+16,zz,3,2.4,3)
    add('cone',red,xx,yy+18,zz,5,2,5)
  }else{
    add('block',cream,xx,yy+2,zz,7,6,6)
    for(const side of [-1,1]){
      add('block',tint,xx+side*1.99,yy+6,zz,5,.55,7,0,0,-side*.55)
      add('block',glass,xx+side*3.51,yy+2.7,zz,.1,2,2)
      add('block',ink,xx,yy+1.55,zz+side*3.02,1.7,3,.15)
    }
    add('block',cream,xx,yy+5.56,zz,4,1.25,6)
    add('block',red,xx+2,yy+6.5,zz-1,1,3,1)
  }
}

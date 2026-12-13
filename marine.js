import * as THREE from 'three'
import {model} from './art.js'
const {sin,cos,PI}=Math

export function cetacean(){
  const animal=new THREE.Group(),points=[],colors=[],indices=[]
  const profile=[[-6.4,.05,.04,0],[-6.15,1.04,.77,0],[-5.5,1.75,1.32,.16],[-4,2.15,1.78,.21],[-2,2.49,2.09,.18],[0,2.44,2.13,.15],[2,2.04,1.79,.25],[4,1.46,1.21,.38],[6,.82,.68,.42],[8,.48,.45,.46],[9,.37,.32,.51]]
  const curve=new THREE.CatmullRomCurve3(profile.map(([zz,wide,high])=>new THREE.Vector3(wide,high,zz)))
  const tint=new THREE.Color()
  for(let row=0;row<=60;row++){
    const {x:wide,y:high,z:zz}=curve.getPoint(row/60)
    for(let column=0;column<40;column++){
      const angle=column*PI/20,top=sin(angle),stripe=top<-.45&&zz<1&&column%2===0
      points.push(cos(angle)*wide,top*high+(zz+6)*.036,zz)
      tint.set(top<-.33+.13*sin(zz)?stripe?0x99babd:0xd8ecda:top<.09?0x34758a:0x264a66)
      tint.multiplyScalar(.93+.07*sin(column*6+row*3));colors.push(tint.r,tint.g,tint.b)
      if(!row)continue
      const here=row*40+column,next=row*40+(column+1)%40
      indices.push(here-40,next-40,here,here,next-40,next)
    }
  }
  const skin=new THREE.BufferGeometry();skin.setAttribute('position',new THREE.Float32BufferAttribute(points,3));skin.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));skin.setIndex(indices);skin.computeVertexNormals()
  const hide=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,side:THREE.DoubleSide})
  const body=new THREE.Mesh(skin,hide);animal.add(body)
  const fins=model(part=>{
    for(const side of [-1,1]){
      part('ball',0x102133,side*2.08,.14,-4.1,.36,.34,.41)
      part('ball',0xedfbfc,side*2.23,.22,-4.15,.099,.1,.12)
      part('ball',0x366588,side*2.18,.5,9.24,5.9,.48,2.05,0,-side*.4,.11*side)
      part('ball',0x42839e,side*3.36,-1,1.3,5.9,.47,1.68,0,-side*.73,-side*.38)
      part('ball',0xb9dfd5,side*4.96,-1.76,2.81,1.68,.39,.94,0,-side*.73,-side*.38)
      for(let dot=0;dot<10;dot++){
        const zz=dot*.44-1.63
        part('ball',0x97e1e2,side*(2.37-.086*zz-.043*zz*zz),.67+.16*sin(dot),zz,.22,.18,.23)
      }
    }
    part('ball',0x274d68,0,2.05,2,.38,1.37,2.32,-.44)
  })
  animal.add(fins);fins.material=fins.material.clone()
  const phase={value:0}
  for(const material of [fins.material,hide])material.onBeforeCompile=shader=>{
    shader.uniforms.phase=phase
    shader.vertexShader='uniform float phase;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed.y+=sin(phase-position.z*.36)*(.18+1.76*smoothstep(.0,9.,position.z));
      transformed.y+=sin(phase+.4)*smoothstep(2.5,5.,abs(position.x))*.92;`)
  }
  return {animal,phase}
}

export function ribbonGarden(scene,random,patches,ground,deep=false){
  const coords=[],colors=[],indices=[],tint=new THREE.Color()
  for(const [xx,zz] of patches)for(let stem=0;stem<150;stem++){
    const angle=random()*PI*2,range=random()*42,left=xx+cos(angle)*range,aft=zz+sin(angle)*range
    const height=(deep?24:12)*(.29+random()),bottom=ground(left,aft)-.5,offset=coords.length/3
    const direction=random()*PI*2
    tint.set(deep?[0x5f60dc,0x3389ba,0xdb539f][stem%3]:[0x087060,0x25905b,0x427843][stem%3])
    for(let index=0;index<=10;index++){
      const ratio=index/10,width=.035+.57*sin(PI*ratio)**.7,shade=.25+ratio*1.85
      for(const side of [-1,1]){
        coords.push(left+side*width*cos(direction+ratio*3)+sin(direction+ratio*6)*ratio,bottom+height*ratio,aft+side*width*sin(direction+ratio*3)+cos(angle+ratio*5)*ratio)
        colors.push(tint.r*shade,tint.g*shade,tint.b*shade,ratio)
      }
      const start=offset+index*2
      if(index)indices.push(start-2,start-1,start,start,start-1,start+1)
    }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));geometry.setAttribute('blade',new THREE.Float32BufferAttribute(colors,4));geometry.setIndex(indices)
  const clock={value:0},garden=new THREE.Mesh(geometry,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{clock,mist:{value:scene.fog.color}},
    vertexShader:`uniform float clock;attribute vec4 blade;varying vec3 tint;varying float range;void main(){
    vec3 pos=position;pos.x+=blade.w*blade.w*2.3*sin(clock*1.14+pos.y*.33+pos.z*.18);tint=blade.rgb;
    range=distance(cameraPosition,pos);gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:`uniform vec3 mist;varying vec3 tint;varying float range;void main(){gl_FragColor=vec4(mix(tint,mist,smoothstep(5.,${deep?'125.':'67.'},range)),1.);
    #include <colorspace_fragment>
    }`}))
  scene.add(garden)
  return (time,visible)=>{clock.value=time;garden.visible=visible}
}

export function propWash(sub){
  const coords=new Float32Array(420),geometry=new THREE.BufferGeometry(),points=new THREE.BufferAttribute(coords,3)
  geometry.setAttribute('position',points)
  const mist=new THREE.Points(geometry,new THREE.PointsMaterial({color:0xceffff,transparent:true,opacity:.48,size:.1,depthWrite:false,blending:THREE.AdditiveBlending}))
  sub.add(mist);mist.frustumCulled=false
  return (time,speed)=>{
    mist.visible=sub.position.y<-1.5&&Math.abs(speed)>.6
    if(!mist.visible)return
    for(let index=0;index<points.count;index++){
      const age=(time*.85+index*.618)%1,phase=index*7.26+age*5,width=.35+age*.72
      points.setXYZ(index,(index%2?1:-1)*1.57+width*cos(phase),sin(phase)*width+age**2*2.8,2.86+age*(1.4+Math.abs(speed)*.29))
    }
    points.needsUpdate=true
  }
}

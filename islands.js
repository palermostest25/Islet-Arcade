import * as THREE from 'three'
import {model,landmark} from './art.js'
import {clamp} from './world.js'

const {sin,cos,PI,hypot}=Math
const cream=0xfff6d6,ink=0x163653,red=0xff5438,gold=0xffbe31
export const routes={
  sky:['First Class','Parcel Run','Wing Walk','Cloud Census','Air Show','Special Delivery','Puffin Pass','Double Loop','Overnight Mail','High Society','Stamp Rally','Lost Letters','Storm Express','Flying Circus','Polar Post','Around the World'],
  tide:['First Tack','Gone Fishing','Overboard','Harbour Duty','Island Hop','Silver Shoal','Lost Crew','Port to Port','Whitecaps','Tuna Tuesday','Raft Race','Fruit Freight','Wild Waters','Rescue Fleet','Catch of the Day','Regatta']
}
export function craft(air,paint){
  const body=model(add=>{
    if(air){
      add('ball',paint,0,0,0,1.86,1.94,6.9)
      add('drum',ink,0,0,-2.79,1.52,.69,1.52,PI/2)
      add('ball',0x69dceb,0,.68,-.38,1.52,1.5,2.6)
      add('block',paint,0,0,-.55,10,.27,1.74)
      add('block',cream,0,.18,2.65,4.2,.16,1.05)
      add('block',paint,0,.81,2.7,.19,1.75,1.15,.29)
      for(const side of [-1,1]){
        add('block',cream,side*3.82,.01,-.55,.68,.29,1.77)
        add('ball',side===1?red:0x44ffd2,side*5,.03,-.5,.37,.41,1.8)
        add('block',ink,side*.68,-.85,-1.04,.11,1,.15)
        add('drum',ink,side*.68,-1.26,-1,.72,.28,.72,0,0,PI/2)
      }
    }else{
      add('ball',paint,0,.03,0,3.2,2.42,7.4)
      add('ball',cream,0,.61,0,3.14,1.1,7.18)
      add('drum',ink,0,3.78,-.51,.14,6.1,.14)
      add('block',gold,.41,6.47,-.51,.88,.45,.08)
      for(const side of [-1,1]){
        add('block',ink,side*1.31,1.07,.22,.1,.12,3.6)
        add('ball',cream,side*1.47,.7,1,.38,1,.38)
      }
      add('hoop',red,0,.82,3.18,.54,.54,2.4)
    }
  })
  const moving=air?model(add=>{
    add('ball',ink,0,0,0,.27,3.42,.18);add('ball',gold,0,0,0,.68,.68,.68)
  }):sail(paint)
  moving.position.set(0,air?0:1.56,air?-3.18:-.51);body.add(moving)
  return {body,moving}
}
function sail(paint){
  const cloth=new THREE.PlaneGeometry(1,1,8,20),points=cloth.attributes.position,tints=[]
  for(let index=0;index<points.count;index++){
    const across=points.getX(index)+.5,height=points.getY(index)+.5
    points.setXYZ(index,across*(1-height)*3.28,height*4.64,sin(across*PI)*(1-height)*.57)
    const band=Math.floor(index/9)%6
    tints.push(...new THREE.Color(band<2?paint:cream).toArray())
  }
  cloth.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));cloth.computeVertexNormals()
  return new THREE.Mesh(cloth,new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true}))
}
function mountains(random){
  const positions=[],tints=[]
  for(let ridge=0;ridge<2;ridge++){
    const columns=192
    for(let index=0;index<=columns;index++){
      const angle=index*2*PI/columns
      const height=58+ridge*42+sin(angle*7+ridge*27)*26+sin(angle*13)*19+sin(angle*23+1)*10+random()*18
      for(let row=0;row<6;row++){
        const length=305+ridge*93+row*19+random()*17+sin(angle*9)*16
        const bearing=angle+sin(row*.64+angle*6)*.036
        const altitude=row===5?height:row===0?-8:height*(row*.18+random()*.11)
        positions.push(sin(bearing)*length,altitude,cos(bearing)*length)
        const tint=altitude>95?0xfffaff:altitude>64?0x64768b:altitude>32?0x386988:0x278379
        tints.push(...new THREE.Color(tint).multiplyScalar(.75+random()*.35).toArray())
      }
    }
  }
  const geometry=new THREE.BufferGeometry(),indices=[]
  for(let ridge=0;ridge<2;ridge++)for(let index=0;index<192;index++)for(let row=0;row<5;row++){
    const base=(ridge*193+index)*6+row
    indices.push(base,base+1,base+6,base+6,base+1,base+7)
  }
  geometry.setIndex(indices);geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));geometry.computeVertexNormals()
  return new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,flatShading:true}))
}
export function archipelago(scene,air,level,code){
  let seed=code||level+432
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const size=(air?152:94)+level*2,phase=random()*PI*2,sky=[0x8fdfff,0xffc098,0xbecfff,0x7ed6ef][level%4]
  scene.background=new THREE.Color(sky);scene.fog=new THREE.FogExp2(sky,air?.00245:.0035)
  const sun=new THREE.DirectionalLight(0xfff1d2,2.45);sun.position.set(70,110,43)
  scene.add(sun,new THREE.HemisphereLight(0xfffaff,0x82afd8,1.94))
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(1800,1800),new THREE.MeshLambertMaterial({color:0x12b5c9}))
  surface.rotation.x=-PI/2;scene.add(surface)
  const radius=angle=>size+sin(angle*3+phase)*16+cos(angle*5+level)*9
  function route(angle,offset=0){
    const length=radius(angle)+offset
    return new THREE.Vector3(sin(angle)*length,air?37+sin(angle*3+phase)*16+cos(angle*2)*6:0,cos(angle)*length)
  }
  const obstacles=[],balloons=[]
  scene.add(model(add=>{
    for(let index=0;index<24;index++){
      const angle=index*PI/12,inside=index%2===0
      const point=route(angle,inside?-68-random()*14:68+random()*27)
      const {x:xx,z:zz}=point,width=12+random()*16,height=width*(.35+random()*.29)
      obstacles.push({xx,zz,radius:width+2,top:height+17})
      add('drum',0x73eee1,xx,.07,zz,width*2.38,.1,width*2.38)
      add('drum',0xffdf99,xx,.18,zz,width*2,1.2,width*2)
      add('rock',0x44ad81,xx,.4,zz,width*1.93,height*2,width*1.93)
      landmark(add,false,xx,height*.79,zz,index+level)
      for(let tree=0;tree<7;tree++){
        const bearing=tree*.9,tx=xx+width*.78*sin(bearing),tz=zz+width*.78*cos(bearing)
        add('drum',0xb66a3d,tx,3,tz,.66,6,.66)
        for(let leaf=0;leaf<3;leaf++)add('rock',leaf===1?0x81d84d:0x16a579,tx,6,tz,8,1.5,2,0,leaf*1.04,.26)
      }
    }
    for(let index=0;index<26;index++){
      const angle=random()*PI*2,dist=290+random()*135
      for(let puff=-2;puff<=2;puff++)add('rock',cream,sin(angle)*dist+puff*16,111+12*cos(puff),cos(angle)*dist,44,15+random()*11,30)
    }
    for(let index=0;index<850;index++)add('block',0x8eedeb,random()*600-300,.08,random()*600-300,1+random()*5,.03,.23)
  }))
  scene.add(mountains(random))
  for(let index=0;index<9;index++){
    const balloon=model(add=>{
      add('ball',[red,gold,0xb678ed][index%3],0,0,0,11,14,11)
      add('drum',cream,0,0,0,11.17,1.9,11.17)
      add('block',0xac6232,0,-8,0,2.5,2,2.5)
    })
    balloon.position.copy(route(index*.72,-38));scene.add(balloon);balloons.push(balloon)
  }
  const wind=time=>phase+.7*sin(time*.08)+.4*sin(time*.19)
  function animate(time){balloons.forEach((balloon,index)=>{balloon.position.y=49+sin(time*.29+index)*12})}
  return {surface,route,ground:()=>0,obstacles,radius,animate,wind}
}

export function navigate({air,player,prop,map,heading,speed,lift,turn,throttle,rise,dive,delta,time,boost,handling,pace}){
  const pos=player.position,wind=map.wind(time),relative=wind-heading
  heading-=turn*delta*(air?1.33:1.47)*handling
  const trim=rise?1:dive?-1:0,ideal=Math.abs(sin(relative))>.48?Math.sign(sin(relative)):0
  const power=(trim===ideal?1:.62)*(.79+.21*cos(relative))
  const target=air?17+throttle*16:throttle*(throttle<0?7:21*power)
  speed+=((target*pace+(boost>0?air?14:9:0))-speed)*Math.min(1,delta*(air?1.42:1.8))
  pos.x+=sin(heading)*speed*delta;pos.z+=cos(heading)*speed*delta
  if(air){
    lift+=(trim*18-lift)*Math.min(1,delta*4.5);pos.y=clamp(pos.y+lift*delta,5,108)
    prop.rotation.z+=delta*39
  }else{
    pos.y=.22+.15*sin(time*2.8);prop.rotation.y+=(-trim*.93-prop.rotation.y)*delta*4
  }
  for(const island of map.obstacles){
    const dx=pos.x-island.xx,dz=pos.z-island.zz,range=hypot(dx,dz)
    if(range<island.radius&&pos.y<island.top){
      if(air)pos.y=island.top
      else{pos.x=island.xx+dx*island.radius/(range||1);pos.z=island.zz+dz*island.radius/(range||1);speed*=.8}
    }
  }
  if(hypot(pos.x,pos.z)>295){pos.multiplyScalar(.98);heading=Math.atan2(-pos.x,-pos.z);speed=5}
  player.rotation.set(air?lift*.023:.035*sin(time*2),heading+PI,air?-turn*.85:-trim*.15+.055*sin(time*2.3),'YXZ')
  return {heading,speed,lift,trim:ideal===0?'Centre':ideal>0?'Port':'Starboard',perfect:ideal===trim}
}

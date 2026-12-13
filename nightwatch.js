import * as THREE from 'three'
import {model} from './art.js'
import {floor,points} from './soundings.js'
import {settings} from './crew.js'

const {sin,cos,hypot,atan2,PI}=Math
const names=['Cormorant','Teacup','Anemone','Marigold','Mackerel','Nightingale','Pennyroyal','Dandelion']
const quadrants=['northwest','northeast','southwest','southeast']
export function nightWatch(scene,islands){
  const drone=model(part=>{
    part('ball',0xf99923,0,0,0,2.5,1.9,4.7)
    part('ball',0x143444,0,.05,-1.52,2.23,1.8,2.31)
    part('drum',0x083342,0,1.1,0,.21,1.36,.21)
    for(const side of [-1,1]){
      part('block',0xffe8a6,side*1.5,-.25,0,1.8,.21,1.05)
      part('drum',0x173346,side*2.15,-.22,0,.81,2.6,.81,PI/2)
      part('hoop',0xffb036,side*2.15,-.22,1.3,.41,.41,.94)
    }
  })
  const beacon=new THREE.Mesh(new THREE.SphereGeometry(.3,12,8),new THREE.MeshBasicMaterial({color:0xffeb8d}))
  beacon.position.y=1.8;drone.add(beacon)
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:0xffd390}))
  line.frustumCulled=false;scene.add(line,drone);drone.visible=line.visible=false
  function launch(state){
    const number=state.recovered??0
    let seed=(number+3)*9917
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    let xx,zz
    do{
      xx=random()*410-205;zz=random()*364-230
    }while(islands.some(([left,aft,radius])=>hypot(xx-left,zz-aft)<radius+26)||Object.values(points).some(point=>hypot(xx-point.x,zz-point.z)<32))
    const yy=floor(xx,zz)+6+random()*19
    state.watch={xx,yy,zz,name:names[number%names.length]+' '+String(number+1).padStart(2,'0'),scans:0,sector:quadrants[+(zz>0)*2+ +(xx>0)]}
    drone.position.set(xx,yy,zz)
  }
  function update(time,sub,watch){
    drone.visible=!!watch;line.visible=!!watch?.attached
    if(!watch)return
    if(watch.attached){
      drone.position.set(0,-1.5,8.5).applyQuaternion(sub.quaternion).add(sub.position)
      drone.quaternion.copy(sub.quaternion);line.geometry.setFromPoints([sub.position,drone.position])
    }else{
      drone.position.set(watch.xx,watch.yy+.54*sin(time),watch.zz);drone.rotation.set(.13*sin(time),time*.19,0)
    }
    beacon.visible=sin(time*6)>.2
  }
  function close(position,watch){return watch&&!watch.attached&&drone.position.distanceTo(position)<[14,10,8][settings.difficulty]}
  function signal(position,heading,watch,tone){
    const dx=watch.xx-position.x,dz=watch.zz-position.z,dy=watch.yy-position.y
    const distance=hypot(dx,dz,dy),angle=atan2(dx,-dz)-heading
    const sector=(Math.round(angle*4/PI)%8+8)%8
    const side=['ahead','ahead right','right','behind right','behind','behind left','left','ahead left'][sector]
    const change=watch.last==null?'':watch.last>distance?'Closer · ':'Farther · '
    watch.scans++;watch.last=distance
    tone(230+480*Math.exp(-distance/66),.7,.26+distance*.002)
    const depth=Math.abs(dy)<5?'level':dy>0?'rise':'dive'
    return `${change}${Math.round(distance)} m · ${side} · ${depth}`
  }
  return {launch,update,close,signal}
}

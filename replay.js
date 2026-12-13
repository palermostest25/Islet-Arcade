import * as THREE from 'three'

export function replay(scene,player,previous){
  const samples=[]
  let ghost,cursor=0
  if(previous?.length>1){
    ghost=player.clone()
    const glass=new THREE.MeshBasicMaterial({color:0x83fffc,opacity:.26,transparent:true,depthWrite:false})
    ghost.traverse(part=>{if(part.isMesh)part.material=glass})
    ghost.visible=false;scene.add(ghost)
  }
  const endRotation=new THREE.Quaternion(),endPosition=new THREE.Vector3()
  function update(time){
    if(!samples.length||time-samples[samples.length-1][0]>=.095){
      samples.push([time,...player.position.toArray(),...player.quaternion.toArray()])
    }
    if(!ghost)return
    while(cursor+1<previous.length&&previous[cursor+1][0]<time)cursor++
    const start=previous[cursor],end=previous[cursor+1]
    if(!end){ghost.visible=false;return}
    const fraction=THREE.MathUtils.clamp((time-start[0])/(end[0]-start[0]),0,1)
    ghost.position.fromArray(start,1).lerp(endPosition.fromArray(end,1),fraction)
    ghost.quaternion.fromArray(start,4).slerp(endRotation.fromArray(end,4),fraction)
    ghost.visible=ghost.position.distanceToSquared(player.position)>5
  }
  return {samples,update}
}

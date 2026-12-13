import {model,creature} from './art.js'

const reef=[
  ['Crab Caper','Wake the lookout','Sneak up on the egg','Snatch the egg','Lose the crab','Hide it in the arch'],
  ['False Alarm','Distract the guard','Lift the decoy','Race to the west vent','Plant the decoy','Slip into the nursery','Wake the hatchlings'],
  ['Sunken Bell','Find the silent bell','Ring it twice','Take its clapper','Reach the ruins','Return the clapper','Ring the reef awake'],
  ['Night Shift','Disable the siren','Take the night light','Shake the sentry','Light the east tower','Pass the sleeping guard','Steal the moon','Escape to the trench','Launch the moon']
]
const island=[
  ['Pie Heist','Honk at the baker','Creep past the geese','Steal the pie','Outrun the goose','Deliver the pie'],
  ['Special Post','Call the postman','Grab the parcel','Jump the roadblock','Mail the parcel','Sneak to the doorstep','Honk and run'],
  ['Alarm Clock','Creep up to the coop','Honk twice','Steal the alarm','Jump the fence','Hide the alarm','Wake the village'],
  ['Wedding Crash','Call the getaway van','Take the cake','Jump the barricade','Drop the cake','Sneak past the guests','Steal the presents','Escape over the ramp','Deliver the loot']
]
const sequences=['signal sneak grab race drop','signal grab race drop sneak signal','sneak twice grab race drop signal','signal grab race drop sneak grab race drop']
export const stories=sea=>sea?reef:island
export function caper(sea,index,scene,map,player,marker,sound,toast,difficulty=1){
  const script=stories(sea)[index],actions=sequences[index].split(' ')
  const guard=creature(sea)
  guard.scale.setScalar(sea?5:3.8)
  guard.add(model(add=>{
    if(sea)for(const side of [-1,1]){
      add('ball',0xef422d,side*.63,.52,-.48,.6,.52,.55)
      for(let leg=0;leg<3;leg++)add('block',0xff6a49,side*.46,.25,leg*.23-.21,.84,.12,.12,0,0,-side*.52)
    }
    else add('cone',0xe74020,0,1.54,-.4,.74,.66,.74)
  }))
  scene.add(guard);guard.visible=false
  const loot=model(add=>{
    add(sea?'ball':'drum',0xffc941,0,0,0,1.9,sea?2:1,1.9)
    add('block',0xf94c51,0,0,0,.38,sea?2.1:1.1,1.96)
    add('ball',0xff5654,0,sea?1.1:.7,0,.71,.62,.71)
  })
  loot.position.y=sea?3.6:4.1;loot.visible=false;player.add(loot)
  const stations=actions.map((action,number)=>{
    const angle=.46+number*2*Math.PI/actions.length,point=map.route(angle),next=map.route(angle+.015)
    const object=marker(action==='race'?sea?0:3:'base')
    object.position.copy(point);object.rotation.y=Math.atan2(point.x-next.x,point.z-next.z)
    if(action==='grab'){
      const prize=loot.clone();prize.visible=true;prize.position.y=1.6;object.add(prize)
    }
    object.visible=number===0;scene.add(object);return object
  })
  let step=0,signals=0,stun=0,rest=0,warning=''
  function advance(){
    const action=actions[step]
    if(action==='grab'){
      loot.visible=guard.visible=true;guard.position.copy(player.position);guard.position.z+=14;stun=1.8
      toast('Chase! '+(sea?'Ping':'Honk')+' to stun')
    }else if(action==='drop'){loot.visible=guard.visible=false;toast('Safe delivery!')}
    else toast(script[step+1]+' ✓')
    stations[step++].visible=false;signals=0;warning='';sound(460,.32,920)
    if(stations[step])stations[step].visible=true
  }
  function tick(delta,speed,launch){
    if(!stations[step])return true
    rest=Math.max(0,rest-delta);stun-=delta
    const pos=player.position,range=pos.distanceTo(stations[step].position),action=actions[step]
    warning=''
    if(guard.visible){
      const gap=guard.position.distanceTo(pos)
      guard.lookAt(pos);guard.rotateY(Math.PI)
      if(stun<=0){
        guard.position.lerp(pos,Math.min(1,delta*(sea?11:15)*[.61,1,1.27][difficulty]/Math.max(.1,gap)))
        if(!sea)guard.position.y=map.ground(guard.position.x,guard.position.z)+.4
        if(gap<4){
          stations[step].visible=false
          while(actions[step]!=='grab')step--
          stations[step].visible=true;guard.visible=loot.visible=false;toast('Caught! Grab it again');return false
        }
      }
      warning=` · ${stun>0?'Stunned':Math.round(gap)+' m behind'}`
    }
    if(range<[8,5.5,4][difficulty]){
      if(action==='sneak'&&Math.abs(speed)>4){warning=' · Slow down!'}
      else if(action==='race'&&!sea&&speed<11){warning=' · Boost!'}
      else if(action!=='signal'&&action!=='twice'){
        if(action==='race'&&!sea)launch()
        advance()
      }
    }
    return step===actions.length
  }
  function signal(){
    if(guard.visible){
      if(rest>0){toast('Recharging…');return}
      stun=3;rest=6;toast('Stunned for 3 s');return
    }
    if(!['signal','twice'].includes(actions[step]))return
    if(stations[step].position.distanceTo(player.position)>12){toast('Get within 12 m');return}
    if(actions[step]==='twice'&&++signals<2){toast('Once more!');return}
    advance()
  }
  return {tick,signal,get goal(){return stations[step]},get label(){return (script[step+1]||'Done')+warning},get step(){return step},count:actions.length}
}

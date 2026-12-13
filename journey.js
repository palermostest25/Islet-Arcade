import {model,creature} from './art.js'

export const jobs={
  sky:['Fly through rings','Drop the mail','Roll at the ribbons','Photograph balloons'],
  tide:['Round the buoys','Reel in fish','Rescue swimmers','Dock for cargo'],
  reef:['Swim through rings','Scan the wreck','Rescue reef fish','Survey the bottom'],
  rally:['Cross the flags','Call the ducklings','Clear the road','Drift the bends']
}
export const instructions={
  sky:['Match the height of the gold rings.','Fly over the floating postbox. Tap Drop inside the delivery zone.','Tap Roll at the striped rings to perform a barrel roll.','Approach a balloon and tap Photo within range.'],
  tide:['Trim the sail to the wind for more speed. Follow the gold buoys.','Slow down near the fish, tap Cast, then tap Reel when it bites.','Get close and tap Rescue to bring each swimmer aboard.','Stop at the floating crates to load your freight.'],
  reef:['Swim through each hoop.','Use sonar near the crate.','Use sonar to release the fish.','Stop by the pearl for a survey.'],
  rally:['Drive between the flags.','Honk to gather the flock.','Hit each cone.','Hold Slide and turn at speed near the flags.']
}
export function routePlan(code,mode,level,difficulty){
  let state=(code||level+1)*31+mode.charCodeAt(0)
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const count=code?8+Math.floor(random()*6)+difficulty*2:5+Math.floor(level/3)
  const direction=code&&random()<.5?-1:1
  let angle=0
  return Array.from({length:count},(_,index)=>{
    angle+=direction*(code?.38+random()*.68:index===0?.38:Math.PI*2/count)
    const type=code||level>=12?Math.floor(random()*4):level%4
    const offset=code?(random()-.5)*(mode==='sky'?46:mode==='tide'?24:9):0
    return {angle,type,offset}
  })
}
function beacon(mode,type,marker){
  if(mode==='rally')return type===1?creature(false):marker(type===2?2:0)
  if(mode==='reef')return marker([0,1,3,2][type])
  if(mode==='tide'&&type===1){const fish=creature(true);fish.scale.setScalar(3);return fish}
  return model(add=>{
    if(mode==='sky'){
      if(type===3){
        add('ball',0xff5262,0,0,0,8,10,8);add('drum',0xffd840,0,0,0,8.2,2,8.2);add('block',0xb65226,0,-6,0,2,2,2)
      }else if(type===1){
        add('hoop',0xffd13b,0,0,0,12,12,8,Math.PI/2)
        add('block',0xff4940,0,1,0,5,4,3);add('block',0x152e42,0,2,1.6,4,.5,.1)
      }else{
        add('hoop',type===2?0xff5578:0xffce23,0,0,0,9,9,10)
        if(type===2)for(let band=0;band<8;band++)add('ball',0xfff9dc,9*Math.cos(band*.7854),9*Math.sin(band*.7854),0,1.9,1.9,1.9)
      }
    }else if(type===0){
      for(const side of [-1,1]){
        add('cone',0xff6029,side*7,1.6,0,3,5,3);add('drum',0xffe459,side*7,1.8,0,1.9,1,1.9)
      }
    }else if(type===2){
      add('hoop',0xff6534,0,.64,0,1.7,1.7,6,Math.PI/2);add('ball',0xffd394,0,1.39,0,1.4,1.6,1.4)
      add('drum',0xffd83b,0,2,0,1.9,.42,1.9)
    }else{
      add('block',0xc26534,0,1,0,4,3,4);add('block',0xffdc5d,0,1,0,1,3.1,4.1)
    }
  })
}
export function journey({scene,map,player,mode,code,level,difficulty,marker,toast,sound,reach,perform}){
  const air=mode==='sky',boat=mode==='tide',scale=[1.45,1,.77][difficulty]*reach
  const plan=routePlan(code,mode,level,difficulty)
  const stops=plan.map(({angle,type,offset},index)=>{
    const point=map.route(angle,offset),next=map.route(angle+.035,offset),object=beacon(mode,type,marker)
    if(air&&type===1)point.y=6
    if(mode==='rally'&&type===1)object.scale.setScalar(2.5)
    object.position.copy(point);object.rotation.y=Math.atan2(next.x-point.x,next.z-point.z);object.visible=index<2
    scene.add(object);return object
  })
  let step=0,bite=0,hold=0,warning='',lastSpeed=0
  const type=()=>plan[step]?.type,goal=()=>stops[step]
  function range(){
    const pos=player.position,dest=goal().position
    return air&&type()===1?Math.hypot(pos.x-dest.x,pos.z-dest.z):pos.distanceTo(dest)
  }
  function advance(){
    goal().visible=false;step++;bite=hold=0;warning=''
    if(stops[step+1])stops[step+1].visible=true
    sound(450+step*38);toast(`${step} / ${stops.length}`)
  }
  function signal(){
    if(!goal())return
    const task=type(),distance=range(),limit=Math.round((air?[10,16,14,32][task]:boat?14:13)*scale)
    if(!task||!air&&task===3||mode==='rally'&&task===2)return
    if(distance>limit){toast(`Get within ${limit} m`);return}
    if(boat&&task===1){
      if(Math.abs(lastSpeed)>5){toast('Slow down to cast');return}
      if(!bite){bite=.01;toast('Wait for a bite…');return}
      if(bite<1.3){bite=0;toast('Too soon! Cast again');return}
    }
    if(air)perform(task)
    advance()
  }
  function tick(delta,speed,launch,sliding){
    if(!goal())return true
    const task=type(),distance=range();warning='';lastSpeed=speed
    if(bite>0){
      bite+=delta
      if(bite>1.3+1.9*scale||distance>14*scale){bite=0;toast('It got away!')}
      else if(bite>=1.3)warning=' · Reel now!'
    }
    if(task===0&&distance<(air?9:boat?7:5)*scale)advance()
    else if(mode==='rally'&&task===2&&distance<3.4*scale)advance()
    else if(task===3&&!air&&distance<10*scale){
      if(mode==='rally'){
        if(sliding&&Math.abs(speed)>6)advance();else warning=' · Turn + Slide'
      }else{
        hold=Math.abs(speed)<3?hold+delta:0;warning=hold?' · Hold still':' · Stop here'
        if(hold>.85)advance()
      }
    }
    return !goal()
  }
  return {tick,signal,get goal(){return goal()},get flat(){return air&&type()===1},get label(){return (jobs[mode][type()]||'Done')+warning},get action(){return air?['Turbo','Drop','Roll','Photo'][type()]:boat?['Gust',bite?'Reel':'Cast','Rescue','Gust'][type()]:mode==='reef'?'Sonar':'Honk'},get step(){return step},count:plan.length}
}

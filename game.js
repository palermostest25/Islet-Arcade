import * as THREE from 'three'
import {world,clamp} from './world.js'
import {model,vehicle,creature} from './art.js'
import {caper,stories} from './capers.js'
import {archipelago,craft,navigate,routes} from './islands.js'
import {jobs,instructions,journey} from './journey.js'
import {crew,pilot,colours,settings,preferences,difficulties,load,save} from './crew.js'
import {cinema} from './graphics.js'
import {replay} from './replay.js'
import {multiplayer} from './online.js'
import {pad} from './controller.js'

export function launch(mode,arcade){
const sea=mode==='reef',air=mode==='sky',boat=mode==='tide',isles=air||boat,get=id=>document.getElementById(id)
const verb=air?'Fly':boat?'Sail':sea?'Dive':'Drive'
let code=0,duel=false,firstTime=null,boost=0,roll=0,trim='',effects,pace,handling,reach,precision
let race,firstRun,condition=0
const conditions=['Calm',sea?'Crosscurrents':mode==='rally'?'Slippery roads':'Crosswinds',sea?'Murky depths':'Mist','Speed surge']
const {sin,cos,abs,atan2,hypot,PI}=Math
const names=sea?['Bubble Run','Lost Cargo','Echo Garden','Cut Loose','Pearl Bank','Cold Storage','Blue Slalom','Ghost Nets','Heavy Lifting','Star Nursery','Deep Current','Last Light']:['First Lap','Duck Crossing','Cone Zone','Air Mail','Yolk Patrol','Flying Picnic','Hairpin Bay','Road Works','Flock Party','Big Bounce','Orange Crush','Victory Lap']
const kinds=sea?[0,1,2,3,2,1,0,3,1,3,2,0]:[0,1,2,3,1,3,0,2,1,3,2,0]
names.push(...stories(sea).map(script=>script[0]))
kinds.push(4,4,4,4)
const tasks=sea?['Swim through the hoops','Tow crates to gold buoys','Ping for hidden pearls','Ping to break the nets']:['Pass the flags','Honk ducks home','Knock over the cones','Launch off striped ramps']
const tips=sea?['Follow the arrow. Rise or dive until the hoop is level.','Move close and tap Hook. Tow the crate to the gold buoy.','Use sonar within 35 m to reveal a pearl, then touch it.','Get within 12 m of each cage and pulse sonar to free the fish.']:['Drive between each pair of flags. Cut across the grass if you like.','Honk within 12 m of each duckling. Lead the flock to the gold circle.','Bump the orange cones in any order. Reverse if you overshoot.','Approach the yellow stripes at 40 km/h or faster. Hold Boost on the run-up.']
tasks.push('Story caper')
tips.push(`Follow the gold markers. ${sea?'Ping':'Honk'} within 12 m to signal or stun a pursuer. Stop to sneak. ${sea?'Swim through escape hoops.':'Boost onto escape ramps.'} If caught, only the stolen item resets.`)
if(isles){
  names.splice(0,names.length,...routes[mode]);kinds.splice(0,kinds.length,...names.map((name,index)=>index>=12?4:index%4))
  tasks.splice(0,tasks.length,...jobs[mode],'Mixed voyage');tips.splice(0,tips.length,...instructions[mode],'Watch the objective and action button. Each stop brings a new task.')
}
const controls=air?'Auto-cruise. Steer with the stick, up for speed, back to slow. Rise / Dive change altitude. E / Q on keyboard.':boat?'Push up to sail. Hold Port or Starboard to match the trim hint; release both for Centre. E / Q on keyboard.':'Drag the left stick up to go, down to reverse, sideways to turn. '+(sea?'Rise / Dive adjust depth (E / Q).':'Shift boosts. Hold Slide (Space) to drift.')
const help=`${controls}<br>WASD or arrows · F for action · Esc pauses.<br>Xbox · LS steer · RT / LT go / reverse · RB / LB ${air||sea?'rise / dive':boat?'port / starboard':'boost / slide'} · RS look · A action · Menu pause`
let story
let orbit=0,pan=null,visitors=[]
const prefix=mode
const recordKey=()=>settings.difficulty===1?prefix:`${prefix}.${settings.difficulty}`
let records=load(recordKey(),{})
const completed=()=>names.filter((name,index)=>records[index]).length
const runName=()=>code?`Route ${code}`:names[level]
let level=0,free=false,kind=0,phase='home',scene,map,targets,home,player,shadow,prop,pulse,rope,goal,animals
let speed,heading,lift,turn,slide,elapsed,done,cargo,clock=0,until=0,lastSafe,quality=1,frames=0,stamp=0,fps=0
const keys=new Set(), stick={horizontal:0,vertical:0}, forward=new THREE.Vector3(), look=new THREE.Vector3(), eye=new THREE.Vector3()
const renderer=new THREE.WebGLRenderer({canvas:get('view'),powerPreference:'high-performance',antialias:false})
const camera=new THREE.PerspectiveCamera(58,1,.15,450)
function resize(){
  camera.aspect=innerWidth/innerHeight;camera.fov=settings.fov;camera.updateProjectionMatrix()
  const limit=settings.auto?1550000:12500000
  renderer.setPixelRatio(Math.min(devicePixelRatio*settings.resolution/100,Math.sqrt(limit/(innerWidth*innerHeight)))*quality)
  renderer.setSize(innerWidth,innerHeight)
  effects?.resize()
}
onresize=resize;resize()
let audio
function sound(pitch,duration=.19,end=pitch*1.45){
  if(!audio)return
  const wave=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
  wave.frequency.setValueAtTime(pitch,now);wave.frequency.exponentialRampToValueAtTime(end,now+duration)
  if(!settings.volume)return
  gain.gain.setValueAtTime(.0016*settings.volume,now);gain.gain.exponentialRampToValueAtTime(.001,now+duration)
  wave.connect(gain).connect(audio.destination);wave.start();wave.stop(now+duration)
}
function toast(text){get('toast').textContent=text;until=clock+1.7}
function marker(type){
  return model(add=>{
    if(type==='base'){
      add('hoop',0xffce26,0,.45,0,6,6,4,PI/2)
      add('cone',0xffbf28,0,5,0,2,2,2,PI)
    }else if(type===0){
      if(sea)add('hoop',0xffce2c,0,0,0,4.4,4.4,4.4)
      else for(const side of [-1,1]){
        add('drum',0xfffbe0,side*5,.8,0,.24,8,.24)
        add('block',0xff532e,side*5,4,0,.83,3,.5)
        add('block',0xffce21,side*5,4,0,.85,.6,.54)
      }
    }else if(type===1){
      add('block',0xe07830,0,0,0,2.5,2.5,2.5)
      for(const side of [-1,1])add('block',0xffd663,side*.83,0,0,.26,2.62,2.62)
    }else if(type===2){
      if(sea){add('ball',0xffe4ff,0,0,0,2.4,2.4,2.4);add('hoop',0xff99ec,0,0,0,1.7,1.7,1.7,PI/2)}
      else{
        add('block',0x253347,0,.28,0,1.8,.23,1.8)
        add('cone',0xff581c,0,1.61,0,1.7,2.6,1.7)
        add('drum',0xfff9eb,0,1.47,0,1,.45,1)
      }
    }else if(sea){
      for(let index=-2;index<=2;index++){
        add('hoop',0xf77950,0,index,0,2.1,2.1,2.1,PI/2)
        add('drum',0xffb951,2.1*cos(index*1.257),0,2.1*sin(index*1.257),.17,4,.17)
      }
    }else{
      for(let index=0;index<8;index++)add('block',index%2?0x293545:0xffca1f,0,.34+index*.21,3.5-index,8,.32,1.1,.2)
    }
  })
}
function setup(index,roam=false){
  effects?.dispose();effects=null
  condition=code?Math.floor(code/17)%4:0
  const member=crew[settings.pilot]
  pace=member[4]*[.86,1,1.06][settings.difficulty];handling=member[5];reach=member[6];precision=reach*[1.4,1,.78][settings.difficulty]
  boost=roll=0;trim=''
  if(scene)scene.traverse(object=>{object.geometry?.dispose();if(object.isInstancedMesh)object.dispose();if(object.material&&!object.material.vertexColors)object.material.dispose()})
  level=index;free=roam;kind=free&&kinds[index]===4?3:kinds[index];scene=new THREE.Scene();map=isles?archipelago(scene,air,index,code):world(scene,sea,index,code)
  speed=lift=turn=slide=elapsed=done=orbit=0;cargo=null;goal=null;targets=[];animals=[];visitors=[]
  const origin=map.route(0)
  const paint=colours[settings.paint]
  if(isles){const built=craft(air,paint);player=built.body;prop=built.moving}else player=vehicle(sea,paint)
  const buddy=pilot(settings.pilot);buddy.position.set(sea?.9:0,air?1.38:boat?1.82:sea?1.77:3.39,boat?1.31:air?.21:sea?.83:-1.04);player.add(buddy)
  scene.add(player);player.position.copy(origin);lastSafe=origin.clone()
  race=duel?replay(scene,player,firstTime===null?null:firstRun):null
  heading=atan2(map.route(.05).x,map.route(.05).z-origin.z)
  if(sea){
    prop=model(add=>{for(let blade=0;blade<3;blade++){
      const angle=blade*PI*2/3
      add('ball',0xffce52,-sin(angle)*.52,cos(angle)*.52,0,.34,.94,.14,0,0,angle)
    }})
    prop.position.z=3.2;player.add(prop)
  }
  shadow=new THREE.Mesh(new THREE.CircleGeometry(1,20),new THREE.MeshBasicMaterial({color:0x0a2839,opacity:.28,transparent:true,depthWrite:false}))
  shadow.rotation.x=-PI/2;shadow.scale.set(1.7,2.68,1);scene.add(shadow)
  pulse=new THREE.Mesh(new THREE.SphereGeometry(1,24,14),new THREE.MeshBasicMaterial({color:0xc3ffff,wireframe:true,transparent:true,depthWrite:false}));pulse.visible=false;scene.add(pulse)
  rope=new THREE.Line(new THREE.BufferGeometry().setFromPoints([origin,origin]),new THREE.LineBasicMaterial({color:0xffea77}));rope.visible=false;scene.add(rope)
  home=marker('base');home.position.copy(map.route(.01));scene.add(home);home.visible=false
  story=!free&&(isles||code)?journey({scene,map,player,mode,code,level,difficulty:settings.difficulty,marker,toast,sound,reach,perform}):!isles&&kind===4?caper(sea,index-12,scene,map,player,marker,sound,toast,settings.difficulty):null
  if(code&&story.goal)heading=atan2(story.goal.position.x-origin.x,story.goal.position.z-origin.z)
  const count=story||isles?0:(kind===1?(sea?1:3):kind===0?7:5)+Math.floor(index/4)*(kind===1?1:2)
  const template=!sea&&kind===1?creature(false):marker(kind)
  for(let number=0;number<count;number++){
    const angle=.41+number*(PI*2-.75)/count,offset=kind===1||kind===2?sin(number*4+index)*(5+index*.32):0
    const point=map.route(angle,offset),next=map.route(angle+.03,offset),object=template.clone()
    object.position.copy(point);object.rotation.y=atan2(point.x-next.x,point.z-next.z)
    if(!sea&&kind===1){object.scale.setScalar(1.72);object.position.y+=.24}
    if(sea&&kind===3)object.add(creature(true))
    if(sea&&kind===2)object.visible=false
    if(!free||(!sea&&kind!==0))scene.add(object)
    targets.push({object,point,hit:false,found:false})
  }
  if(free&&sea)targets=[]
  if(free&&!isles){
    const visitor=creature(sea)
    for(let index=0;index<8;index++){
      const friend=visitor.clone();friend.scale.setScalar(1.65)
      friend.position.copy(map.route(index*PI/4+.19,4));scene.add(friend);visitors.push(friend)
    }
  }
  get('toast').textContent='';get('guide').hidden=free
  get('up').textContent=boat?'Port':sea||air?'Rise':'Boost';get('down').textContent=boat?'Starboard':sea||air?'Dive':'Slide'
  get('action').textContent=air?'Turbo':boat?'Gust':sea?kind===1&&!free&&!code?'Hook':'Sonar':'Honk'
  effects=cinema(renderer,scene,camera,map,settings,mode,level,condition)
  update(0);follow(true)
}
function hit(target){
  target.hit=true;done++;sound(410+done*45);toast(`${done} / ${targets.length}`)
  if(!sea&&kind===1)animals.push(target.object)
  else if(!sea&&kind===2||sea&&kind===3){target.flying=clock}
  else target.object.visible=false
}
function perform(task){
  if(task===2)roll=1
  if(task===3)toast('Photo taken!')
  if(task===1){
    const parcel=marker(1);parcel.position.copy(player.position);scene.add(parcel);parcel.userData.fall=true
  }
}
function act(){
  if(phase!=='play')return
  const pos=player.position
  sound(sea?910:235,sea?.68:.33,sea?500:190)
  pulse.visible=true;pulse.position.copy(pos);pulse.userData.start=clock
  if(free){
    for(const friend of visitors){
      if(friend.position.distanceTo(pos)<36){friend.userData.follow=true;toast(sea?'A fish joined you!':'A new passenger!')}
    }
  }
  if(isles&&(!story||['Turbo','Gust'].includes(story.action))){if(boost<=0)boost=1.7;return}
  if(story){story.signal();return}
  if(sea&&kind===1&&!free){
    if(cargo){toast('Tow to the gold buoy');return}
    if(goal&&goal.position.distanceTo(pos)<7*precision){
      cargo=targets.find(target=>target.object===goal);home.visible=true
      const angle=atan2(goal.position.x,goal.position.z)+.56
      home.position.copy(map.route(angle));toast('Tow to the gold buoy')
    }else toast('Move within 7 m')
    return
  }
  let found=0
  for(const target of targets){
    if(target.hit)continue
    const range=pos.distanceTo(target.object.position)
    if(sea&&kind===2&&range<35){target.object.visible=true;target.found=true;found++}
    if((sea&&kind===3||!sea&&kind===1)&&range<12*precision){hit(target);found++}
  }
  if(sea&&kind===2&&!free)toast(found?'Pearl detected!':'No pearls within 35 m')
  if((sea&&kind===3||!sea&&kind===1)&&!found&&!free)toast('Get within 12 m')
}
function objectives(delta){
  visitors.forEach((friend,index)=>{
    if(!friend.userData.follow)return
    const angle=heading+(index%2?1:-1)*(.5+.1*sin(clock+index)),gap=6+index*1.7
    const point=player.position.clone();point.x-=sin(angle)*gap;point.z-=cos(angle)*gap
    point.y=sea?point.y+sin(clock+index):map.ground(point.x,point.z)+.38
    friend.lookAt(player.position);friend.rotateY(PI);friend.position.lerp(point,Math.min(1,delta*2.5))
  })
  if(story){
    if(story.tick(delta,speed,()=>{lift=11},abs(slide)>.19)&&phase==='play')finish()
    goal=story.goal;return
  }
  const pos=player.position
  let nearest=Infinity;goal=null
  for(const target of targets){
    const object=target.object
    if(target.hit){
      if(target.flying!==undefined){
        const age=clock-target.flying
        if(sea){object.children[0].position.y+=delta*6;object.position.y-=delta*2}
        else{object.rotation.x+=delta*9;object.position.y=target.point.y+age*(12-9*age);object.position.x+=delta*6}
        if(age>1.5)object.visible=false
      }
      continue
    }
    const range=object.position.distanceTo(pos)
    if(kind===0&&target!==targets[done])continue
    if(range<nearest){nearest=range;goal=object}
    if(kind===0&&range<(sea?4.5:5.3)*precision||kind===2&&(!sea||target.found)&&range<2.96*precision)hit(target)
    if(!sea&&kind===3&&range<4.2*precision){
      if(speed>=11){lift=11;hit(target);toast('Air time!')}
      else toast('More speed! Hold Boost')
    }
  }
  if(cargo){
    goal=home
    const crate=cargo.object.position
    if(crate.distanceTo(pos)>5)crate.lerp(pos,1-5/crate.distanceTo(pos))
    const line=rope.geometry.attributes.position
    line.setXYZ(0,pos.x,pos.y,pos.z);line.setXYZ(1,crate.x,crate.y,crate.z);line.needsUpdate=true;rope.frustumCulled=false
    if(crate.distanceTo(home.position)<6||pos.distanceTo(home.position)<4){hit(cargo);cargo=null;home.visible=false}
  }
  rope.visible=!!cargo
  animals.forEach((duck,index)=>{
    const leader=index?animals[index-1].position:pos,range=leader.distanceTo(duck.position)
    duck.lookAt(leader);duck.rotateY(PI)
    if(range>(index?2.6:4.5))duck.position.lerp(leader,Math.min(1,delta*4))
    duck.position.y=map.ground(duck.position.x,duck.position.z)+.45+.17*sin(clock*10+index)
  })
  if(!free&&done===targets.length){
    if(!sea&&kind===1){home.visible=true;goal=home;if(pos.distanceTo(home.position)>6)return}
    if(phase==='play')finish()
  }
}
function update(delta){
  const pos=player.position,pressed=(...codes)=>Number(codes.some(code=>keys.has(code)))
  const throttle=clamp(pad.power+stick.vertical+pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown'),-1,1)
  const steer=clamp(pad.steer+stick.horizontal+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),-1,1)
  const rise=pad.rise||pressed('up',sea||isles?'KeyE':'ShiftLeft','ShiftRight'),dive=pad.dive||pressed('down',sea||isles?'KeyQ':'Space')
  const surge=condition===3&&elapsed%12<4?1.28:1
  if(condition===1&&(sea||isles)){
    pos.x+=delta*sin(elapsed*.77)*2.9;pos.z+=delta*cos(elapsed*.32)*2.6
  }
  turn+=(steer-turn)*Math.min(1,delta*7)
  if(isles){
    boost=Math.max(0,boost-delta);roll=Math.max(0,roll-delta)
    const result=navigate({air,player,prop,map,heading,speed,lift,turn,throttle,rise,dive,delta,time:elapsed,boost,handling,pace:pace*surge})
    heading=result.heading;speed=result.speed;lift=result.lift;trim=result.trim+(result.perfect?' ✓':'')
    if(air)player.rotation.z+=roll*PI*2
    shadow.position.set(pos.x,.14,pos.z);pulse.visible=false
    scene.children.forEach(object=>{if(object.userData.fall){object.position.y-=delta*27;if(object.position.y<0)object.visible=false}})
    map.animate(clock);objectives(delta);return
  }
  const road=abs(hypot(pos.x,pos.z)-map.radius(atan2(pos.x,pos.z)))<6
  const top=sea?cargo?10:16:(road?24:17)+rise*10
  const targetSpeed=throttle*(throttle<0?top*.55:top)*pace*surge
  speed+=(targetSpeed-speed)*Math.min(1,delta*(sea?1.55:throttle*speed<0?4:1.95))
  heading-=turn*delta*handling*(sea?1.78:1.72+dive*.84)*(sea?1:clamp(abs(speed)/5,.45,1))
  slide+=((sea?0:turn*(dive?.84:condition===1?.47:.14))-slide)*Math.min(1,delta*4)
  forward.set(sin(heading+slide),0,cos(heading+slide))
  pos.addScaledVector(forward,speed*delta)
  for(const obstacle of map.obstacles){
    const dx=pos.x-obstacle.xx,dz=pos.z-obstacle.zz,range=hypot(dx,dz)
    if(range<obstacle.radius&&pos.y<obstacle.top){
      pos.x=obstacle.xx+dx*obstacle.radius/(range||1);pos.z=obstacle.zz+dz*obstacle.radius/(range||1);speed*=.91
    }
  }
  let floor=map.ground(pos.x,pos.z)
  if((sea?floor>-5:floor<.5)||hypot(pos.x,pos.z)>137){
    pos.copy(lastSafe);speed=0;lift=0;floor=map.ground(pos.x,pos.z);toast(sea?'Edge of the reef':'Back on dry land!')
  }else if(road)lastSafe.copy(pos)
  if(sea){
    lift+=((rise-dive)*9-lift)*Math.min(1,delta*5)
    pos.y=clamp(pos.y+lift*delta,floor+1.9,-2)
  }else{
    lift-=delta*26;pos.y+=lift*delta
    if(pos.y<=floor+.24){pos.y=floor+.24;lift=0}
  }
  player.rotation.order='YXZ';player.rotation.y=heading+PI
  player.rotation.x=sea?lift*.028:lift>0?.25:lift<-5?-.16:(map.ground(pos.x+forward.x,pos.z+forward.z)-floor)*.78
  player.rotation.z=turn*(sea?.17:.059)
  shadow.position.set(pos.x,floor+.27,pos.z);shadow.rotation.order='YXZ';shadow.rotation.y=heading
  if(sea)prop.rotation.z+=delta*(3+abs(speed)*2)
  if(pulse.visible){const age=clock-pulse.userData.start;pulse.scale.setScalar(1+age*(sea?42:18));pulse.material.opacity=.36*(1-age);pulse.visible=age<1}
  map.animate(clock);objectives(delta)
}
function follow(snap=false){
  const pos=player.position,menu=phase==='home',portrait=camera.aspect<1
  const angle=heading+(menu?2.25+.15*sin(clock*.33):orbit),distance=(menu?(portrait?13:10):sea?12:13)*(air?1.55:boat?1.33:1)
  eye.set(pos.x-sin(angle)*distance,pos.y+(menu?sea?2.2:3.9:sea?3.6:6.7),pos.z-cos(angle)*distance)
  eye.y=Math.max(eye.y,map.ground(eye.x,eye.z)+2)
  if(sea)eye.y=Math.min(-.55,eye.y)
  camera.position.lerp(eye,snap||menu?1:.3)
  look.copy(pos);look.y+=boat?2.8:menu?(sea?.4:1.5):sea?.28:1.35
  if(menu){
    if(portrait)look.y-=3.2
    else look.addScaledVector(forward.set(-cos(angle),0,sin(angle)),-distance*camera.aspect*.214)
  }else look.addScaledVector(forward.set(sin(angle),0,cos(angle)),4.8)
  camera.lookAt(look)
}
function hud(){
  const pos=player.position
  get('task').innerHTML=`<small>${free?'FREE ROAM':`${story?.step??done} / ${story?.count??targets.length} · ${elapsed.toFixed(1)} s${code?' · '+conditions[condition]:''}`}</small>${free?names[level]:story?story.label:goal===home?(sea?'Deliver to buoy':'Return to the nest'):tasks[kind]}`
  if(goal&&!free){
    const dest=goal.position,dy=dest.y-pos.y
    get('arrow').style.transform=`rotate(${heading-atan2(dest.x-pos.x,dest.z-pos.z)}rad)`
    const distance=story?.flat?hypot(dest.x-pos.x,dest.z-pos.z):dest.distanceTo(pos)
    get('distance').textContent=`${Math.round(distance)} m`+((sea||air)&&!story?.flat&&abs(dy)>2?dy>0?' · Rise':' · Dive':'')
  }
  if(story?.action)get('action').textContent=story.action
  get('meter').textContent=(boat?`Trim: ${trim} · `:air?`${Math.round(pos.y)} m · `:'')+(sea?`${Math.round(-pos.y)} m deep`:`${Math.round(abs(speed)*3.6)} km/h`)+`  ·  ${fps} fps`
  if(clock>until)get('toast').textContent=''
}
function screen(next){
  phase=next;keys.clear();release()
  get('title').hidden=next!=='home';get('menu').hidden=next==='home'||next==='play';get('hud').hidden=next!=='play'
}
function panel(next,label,title,body,choices){
  screen(next);get('heading').textContent=title;get('label').textContent=label;get('content').innerHTML=body
  get('options').replaceChildren(...choices.map(([text,click],index)=>{
    const button=document.createElement('button');button.textContent=text;button.onclick=click;if(!index)button.className='sun';return button
  }))
}
function play(){
  if(!audio&&window.AudioContext)audio=new AudioContext()
  audio?.resume();screen('play');follow(true);hud();sound(330);previous=performance.now()
}
function endless(){
  const daily=Number(new Date().toISOString().slice(0,10).replaceAll('-',''))
  panel('routes','Fresh every day · UTC','Endless trips',`<p>Share a number and difficulty to race the same route. In Pass & play, player two races player one’s ghost.</p><div class="choices"><button id="daily">Daily · ${daily}</button><button id="shuffle">Shuffle</button></div><label>Route code<input id="code" inputmode="numeric" maxlength="9" value="${code||daily}"></label><small id="record"></small>`,[['Solo',()=>begin(false)],['Pass & play',()=>begin(true)],['Home',title]])
  const input=get('code')
  function show(){
    const best=records['route'+Number(input.value)]
    get('record').textContent=`${difficulties[settings.difficulty]} · ${best?'Best '+best+' s':'No time yet'}`
  }
  function begin(pair){
    if(!/^\d{1,9}$/.test(input.value)||!Number(input.value)){get('record').textContent='Enter a number from 1 to 999999999';return}
    code=Number(input.value);duel=pair;firstTime=null;start(code%16)
  }
  input.oninput=show;show()
  get('daily').onclick=()=>{input.value=daily;show()}
  get('shuffle').onclick=()=>{input.value=1+Math.floor(Math.random()*999999999);show()}
}
function hint(){
  if(free)return `No timer, no route. Drag the scenery to look around. ${isles?'Tap the action button for a speed burst.':sea?'Ping near fish to make friends.':'Honk near ducks to make friends.'}`
  if(code||isles&&kind===4)return (code?`${conditions[condition]} · `:'')+instructions[mode].join(' ')
  return tips[kind]
}
function start(index,roam=false){
  screen('brief');setup(index,roam)
  const label=roam?'Free roam':code?duel?`Player ${firstTime===null?1:2}`:'Endless':`Trip ${index+1} / ${names.length}`
  panel('brief',`${label} · ${difficulties[settings.difficulty]} · ${crew[settings.pilot][0]}`,runName(),`<p>${hint()}</p><p>${help}</p>`,[[verb,play],code?['Routes',endless]:['Trips',()=>browse(roam)],['Home',title]])
}
function title(){
  code=0;duel=false;firstTime=firstRun=null;records=load(recordKey(),{});quality=1;resize()
  const next=names.findIndex((name,index)=>!records[index]);screen('home');setup(next<0?0:next)
  get('start').textContent=`${verb}  ·  ${names[level]}`
  get('genre').textContent=`${crew[settings.pilot][0]} · ${difficulties[settings.difficulty]} · ${completed()}/16`
}
function browse(roam=false){
  code=0;duel=false
  panel('list',roam?'Explore without objectives':`${completed()} / ${names.length} complete`,roam?'Free roam':'Choose a trip','<div id="levels"></div>',[['Home',title]])
  names.forEach((name,index)=>{
    const button=document.createElement('button');button.innerHTML=`${index+1}. ${name}<small>${records[index]?`Best ${records[index]} s`:roam?'Explore':tasks[kinds[index]]}</small>`
    button.onclick=()=>start(index,roam);get('levels').append(button)
  })
}
function pause(){
  if(online.connected){online.exit();return}
  if(phase==='pause')return play()
  if(phase!=='play')return
  panel('pause','Paused',runName(),`<p>${hint()}</p><p>${help}</p>`,[['Resume',play],['Restart',()=>start(level,free)],code?['Routes',endless]:['Trips',()=>browse(free)],['Home',title]])
}
function finish(){
  if(online.connected){online.finish();return}
  const key=code?'route'+code:level,time=elapsed.toFixed(2)
  const best=!records[key]||Number(time)<Number(records[key]);if(best)records[key]=time
  save(recordKey(),records)
  sound(540,.55,1180)
  if(duel&&firstTime===null){firstTime=time;firstRun=race.samples;panel('finish','Pass the controls','Player 2',`<p>Time to beat: ${time} s<br>Follow the cyan ghost or find your own line.</p>`,[['Your turn',()=>start(level)],['Home',title]]);return}
  const result=duel?`${firstTime===time?'Draw':Number(firstTime)<Number(time)?'Player 1 wins':'Player 2 wins'} · ${firstTime} vs ${time} s`:`${time} seconds · Best ${records[key]} s`
  const next=()=>{if(code){code=code%999999999+1;firstTime=null;start(code%16)}else start((level+1)%names.length)}
  panel('finish',best?'New best time!':'Trip complete',runName(),`<p>${result}<br>${completed()} of ${names.length} trips complete</p>`,[['Next trip',next],['Replay',()=>{firstTime=null;start(level)}],['Home',title]])
}
function release(){stick.id=null;stick.horizontal=stick.vertical=0;get('knob').style.transform='';document.querySelectorAll('.held').forEach(button=>button.classList.remove('held'))}
function drag(event){
  if(stick.id!==event.pointerId)return
  const box=get('stick').getBoundingClientRect(),dx=event.clientX-box.left-box.width/2,dy=event.clientY-box.top-box.height/2
  const length=Math.max(box.width*.32,hypot(dx,dy))
  stick.horizontal=clamp(dx/length*1.25,-1,1);stick.vertical=clamp(-dy/length*1.3,-1,1)
  get('knob').style.transform=`translate(${dx/length*box.width*.3}px,${dy/length*box.height*.3}px)`
}
get('stick').onpointerdown=event=>{stick.id=event.pointerId;event.currentTarget.setPointerCapture(event.pointerId);drag(event)}
get('stick').onpointermove=drag;get('stick').onlostpointercapture=release
get('view').onpointerdown=event=>{
  if(phase!=='play')return
  pan={id:event.pointerId,left:event.clientX,angle:orbit};event.currentTarget.setPointerCapture(event.pointerId)
}
get('view').onpointermove=event=>{
  if(pan?.id===event.pointerId)orbit=pan.angle+(event.clientX-pan.left)*PI*2/innerWidth
}
get('view').onlostpointercapture=()=>{pan=null}
for(const id of ['up','down','action']){
  const button=get(id)
  button.onpointerdown=event=>{button.setPointerCapture(event.pointerId);button.classList.add('held');keys.add(id);if(id==='action')act()}
  button.onlostpointercapture=()=>{button.classList.remove('held');keys.delete(id)}
}
onkeydown=event=>{if(event.repeat||phase!=='play'&&phase!=='pause')return;keys.add(event.code);if(event.code==='KeyF')act();if(event.code==='Escape')pause()}
onkeyup=event=>keys.delete(event.code)
const online=multiplayer(mode,panel,title,route=>{
  code=route;duel=false;setup(code%16);return {scene,player,hint:hint()}
},play)
get('online').onclick=()=>online.lobby()
onblur=()=>{keys.clear();release();if(phase==='play'&&!online.connected)pause()}
document.onvisibilitychange=()=>{if(document.hidden&&phase==='play'&&!online.connected)pause()}
Object.assign(pad,{pause,act,ping:act,chart:null,camera:null,view:null})
get('pause').onclick=pause;get('start').onclick=()=>start(level);get('browse').onclick=()=>browse();get('free').onclick=()=>browse(true)
get('endless').onclick=endless;get('settings').onclick=()=>preferences(panel,title)
get('arcade').hidden=!arcade&&!sea;get('arcade').onclick=()=>location.reload()
if(sea&&!arcade)get('arcade').textContent='‹ The Bell Below'
get('logo').innerHTML=air?'Sky<span>Post</span>':boat?'Tide<span>Club</span>':sea?'Reef<span>Runner</span>':'Pocket<span>Rally</span>'
title()
let previous=0,lastHud=0
function frame(now){
  requestAnimationFrame(frame)
  if(phase!=='play'&&phase!=='home'){previous=now;stamp=now;frames=0;return}
  const interval=Math.max(0,(now-previous)/1000),delta=clamp(interval,0,.12);previous=now;clock+=delta
  if(phase==='play'){
    if(!pan)orbit+=(pad.look*2.9-orbit)*(1-Math.exp(-delta*5))
    elapsed+=interval
    const steps=Math.ceil(delta*60);for(let step=0;step<steps&&phase==='play';step++)update(delta/steps)
    race?.update(elapsed)
    online.update(player,story?.step??done,now)
    if(now-lastHud>90){hud();lastHud=now}
  }else{map.animate(clock);if(sea||air)prop.rotation.z+=delta*2}
  follow();effects.render(clock,player);frames++
  if(now-stamp>1000){fps=Math.round(frames*1000/(now-stamp));stamp=now;frames=0
    if(settings.auto&&fps<52&&quality>.61){quality-=.1;resize()}
    else if(fps>=59&&quality<.99){quality+=.025;resize()}
  }
}
requestAnimationFrame(frame)
}

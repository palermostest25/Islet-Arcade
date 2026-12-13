import * as THREE from 'three'
import {soundings,stations,points,floor} from './soundings.js'
import {load,save,preferences,settings,crew} from './crew.js'
import {pad} from './controller.js'
import {score} from './score.js'
import {blackglass,sites,deepPoints,ridges,seabed} from './blackglass.js'
import {assignment,exchange} from './exchange.js'
import {helmsman} from './helm.js'
import {nightWatch} from './nightwatch.js'

const {sin,cos,atan2,hypot,PI,abs}=Math
const clamp=THREE.MathUtils.clamp
const get=id=>document.getElementById(id)
const slot='reef.bell.1'
const fresh=()=>({logs:[],position:[0,.14,8],heading:0,calf:[10,-33,-186],pressure:[3,1,3],visited:[]})
const discoveries={
  garden:['Pressed flowers','Under the violet fans, a lunch tin. A photo inside shows two girls in matching oilskins. On the back: “Mara and Kit, before we knew that sound could travel through stone.”','Quiet drive · towing at cruise speed'],
  bones:['An old road','A brass tag on a rib: 1948. The whales were using this channel long before the lock. A hydrophone is still bolted to the tag.','Long call · twice the range when guiding the calf'],
  camp:['A second key','Kit left a spare drum for the weather recorder. The last strip of paper reads: “If Mara calls again, tell her I kept the promise.”','Field recorder · unlock a third broadcast']
}
const tones=['Low','Middle','High'],pitches=[196,246.94,329.63]
const help='Steer with the left stick or WASD. RT / LT for forward and reverse. RB / LB or E / Q to rise and dive. A / F to interact, X / Space to call, Y / M for your chart, Menu / Esc to pause. Click the right stick or press V for Helm. B / C opens the lens. Aim with the right stick, arrows or a drag, then A / F to photograph wildlife.'

export function voyage(arcade,trips){
  const renderer=new THREE.WebGLRenderer({canvas:get('view'),antialias:true,powerPreference:'high-performance'})
  const camera=new THREE.PerspectiveCamera(settings.fov,1,.1,900)
  let scene,ocean,position,state=load(slot,null)??fresh(),screen,time=0,previous=0,frameId,quality=1,frames=0,stamp=0
  let speed=0,lift=0,heading=0,orbit=0,pitch=0,manual='',messageEnd=0,callUntil=0,saveAt=0,pan,audio,music,basin,watch
  const progress=()=>state.below??={}
  const chapter=()=>state.ending?7:progress().resolved?6:state.deep?5:state.home?4:state.open?3:state.song?2:state.power?1:0
  const targets=()=>state.deep?deepPoints:points
  function mix(){music?.update({time,depth:-position.y,speed,volume:settings.volume,chapter:chapter(),playing:screen==='play'})}
  const stick={horizontal:0,vertical:0},keys=new Set(),eye=new THREE.Vector3(),target=new THREE.Vector3()
  let lens=false,expose=false,subject=null,inside=false
  const bridge=helmsman(get('hud'))
  function view(){
    if(lens)lensMode(false)
    inside=!inside;orbit=pitch=0;pan=null
    bridge.frame.hidden=!inside;ocean.sub.visible=!inside
    document.body.classList.toggle('inside',inside)
    get('helm').textContent=inside?'Chase':'Helm'
  }
  const focus=new THREE.Vector3(),direction=new THREE.Vector3()
  const photoKey=index=>`reef.plate.${index}`
  function lensMode(value){
    if(value&&state.deep){say('The survey lens is rated to 50 m');return}
    if(value&&inside)view()
    lens=value;orbit=pitch=0;expose=false;pan=null;subject=null
    ocean.sub.visible=!lens;get('finder').hidden=!lens;get('photo').textContent=lens?'Exit':'Lens'
    camera.fov=lens?42:settings.fov;camera.updateProjectionMatrix()
  }
  function album(){
    const plates=ocean.wildlife.map(([name,hint],index)=>{
      const shot=load(photoKey(index),null)
      return `<div>${typeof shot==='string'&&shot.startsWith('data:image/jpeg;base64,')?`<img src="${encodeURI(shot)}">`:`<small>${hint}</small>`}${name}</div>`
    })
    panel('album','Field camera · B / C','Wildlife survey',`<div id="plates">${plates.join('')}</div><p>Find the animal, open Lens and frame it in the centre. Drag to aim or use the right stick or arrows. Take a photo when its name appears. Photos stay in this album across voyages.</p>`,[['Back',chart],['Resume',resume]])
  }
  function photograph(){
    camera.getWorldDirection(direction);subject=null
    let score=.91
    ocean.wildlife.forEach(([name,hint,animal,limit],index)=>{
      if(!animal.visible||index===5&&!state.open||(camera.position.y<0)!==(animal.position.y<0))return
      focus.copy(animal.position)
      if(index===1)focus.add(new THREE.Vector3(7,3,5))
      if(!index)focus.z+=15
      focus.sub(camera.position)
      if(focus.length()>limit)return
      const dot=direction.dot(focus.normalize())
      if(dot>score){score=dot;subject=index}
    })
    get('finder').textContent=subject===null?'Aim at wildlife':ocean.wildlife[subject][0]
    if(!expose)return
    expose=false
    if(subject===null){say('Centre the animal or move closer');return}
    const plate=document.createElement('canvas');plate.width=400;plate.height=225
    const source=renderer.domElement,scale=Math.min(source.width/400,source.height/225)
    plate.getContext('2d').drawImage(source,(source.width-400*scale)/2,(source.height-225*scale)/2,400*scale,225*scale,0,0,400,225)
    const image=plate.toDataURL('image/jpeg',.84);save(photoKey(subject),image);music?.cue('shutter')
    say(load(photoKey(subject),null)===image?`${ocean.wildlife[subject][0]} · saved to Chart → Album`:'Photo storage unavailable')
  }
  const difficulty=()=>[1.45,1,.73][settings.difficulty]
  const write=()=>{state.position=position.toArray();state.heading=heading;state.calf=ocean.whale.position.toArray();save(slot,state)}
  const range=key=>position.distanceTo(targets()[key])
  const nearby=()=>Object.keys(targets()).find(key=>range(key)<11*difficulty()&&(targets()[key].y!==0||position.y>-.65))
  function course(){
    if(state.deep)return assignment(progress())
    if(!state.met)return ['lamp','Surface at Needle Light']
    if(!state.power)return state.tow?['lamp','Tow it to Needle Light']:['wreck','Salvage the battery']
    if(!state.song)return ['relay','Tune the surface radio']
    if(!state.tuned)return ['organ','Play the answering call']
    if(!state.open)return ['gate','Open the listening lock']
    if(!state.home)return ['nursery','Call the calf to Quiet Sound']
    if(!progress().resolved)return ['gate','Descend at the lock']
    if(!state.ending)return ['relay','Make the last broadcast']
    if(state.watch)return state.watch.attached?['lamp','Tow the drone to the light']:['',`Sonar search · ${state.watch.sector}`]
    return ['','Explore the sound']
  }
  const objective=()=>course()[0],task=()=>course()[1]
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.fov=settings.fov;camera.updateProjectionMatrix()
    renderer.setPixelRatio(quality*Math.min(devicePixelRatio*settings.resolution/100,Math.sqrt((settings.auto?1400000:12000000)/(innerWidth*innerHeight))))
    renderer.setSize(innerWidth,innerHeight)
  }
  function dispose(){
    for(const area of [scene,basin?.scene])area?.traverse(object=>{
      object.geometry?.dispose();object.shadow?.dispose();object.material?.map?.dispose();object.material?.dispose()
    })
    basin=null
  }
  function rebuild(){
    dispose();scene=new THREE.Scene();ocean=soundings(scene,camera);position=ocean.sub.position
    watch=nightWatch(scene,ocean.islands)
    renderer.shadowMap.enabled=!!settings.shadows;renderer.shadowMap.type=THREE.PCFSoftShadowMap
    quality=1;resize();title()
  }
  function tone(frequency,duration=.45,delay=0,end=frequency){
    if(!audio||!settings.volume)return
    const wave=audio.createOscillator(),gain=audio.createGain(),start=audio.currentTime+delay
    wave.frequency.value=frequency;wave.frequency.exponentialRampToValueAtTime(end,start+duration)
    gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(.0014*settings.volume,start+.04);gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
    wave.connect(gain).connect(audio.destination);wave.start(start);wave.stop(start+duration)
  }
  function listen(){
    if(!window.AudioContext)return
    if(!audio){
      audio=new AudioContext();music=score(audio);mix()
    }
    audio.resume()
  }
  function show(next){
    if(lens&&next!=='play')lensMode(false)
    screen=next;keys.clear();stick.horizontal=stick.vertical=0;stick.id=pan=null;get('knob').style.transform=''
    get('voyage').hidden=next!=='title';get('hud').hidden=next!=='play';get('menu').hidden=['play','title'].includes(next)
    document.body.dataset.screen=next;mix()
  }
  function panel(next,label,heading,body,choices){
    show(next);get('label').textContent=label;get('heading').textContent=heading;get('content').innerHTML=body
    get('options').replaceChildren(...choices.map(([text,click],index)=>{
      const button=document.createElement('button');button.textContent=text;button.onclick=click;if(!index)button.className='sun';return button
    }))
  }
  function title(){
    if(inside)view()
    scene.add(ocean.sub);manual=''
    show('title');speed=0;position.set(0,.18,8);ocean.whale.position.fromArray(state.calf)
    get('embark').textContent=state.started?'Continue voyage':'Begin voyage'
    get('chapter').textContent=state.started?task():'Needle Sound  /  58° N'
    get('newvoyage').hidden=!state.started
  }
  function resume(){listen();show('play');previous=performance.now();hud()}
  function entry(label,name,text,choices=[['Continue',resume]]){
    music?.cue(label.startsWith('Epilogue')?'ending':label.includes('Mara')?'radio':'discovery')
    if(!state.logs.some(log=>log[0]===name))state.logs.push([name,text])
    manual='';write();panel('entry',label,name,`<p>${text}</p>`,choices)
  }
  function embark(){
    listen();position.fromArray(state.position);heading=state.heading;speed=lift=orbit=pitch=0;ocean.whale.position.fromArray(state.calf)
    if(state.deep)enterBasin()
    if(state.started)return resume()
    state.started=true
    entry('01  /  Distress channel · 18:42','One bell too many','“Skipper? Mara, up at the light. I took the bell out of this tower eleven years ago. So tell me why I can hear it ringing under my feet.”<br><br>Bring your boat alongside the red hut. Stay on the surface to use the radio.',[['Take the helm',resume],['Controls',controls]])
  }
  function enterBasin(){
    basin??=blackglass();basin.scene.add(ocean.sub);ocean.wake.visible=false
  }
  function transfer(deep){
    state.deep=deep;manual='';speed=lift=orbit=pitch=messageEnd=0;heading=deep?0:PI
    if(deep){
      enterBasin();position.copy(deepPoints.lift);music?.cue('dive')
      if(!progress().arrived){
        progress().arrived=true
        return entry('Act II  /  Blackglass','Under the valley','A second town hangs under the ocean. A cable drops from the lift to a relay building marked EXCHANGE. The bell sounds again. The calf is safe, so who is calling?<br><br>Find the night ledger. You can return to the shallows from this lift at any time.')
      }
    }else{scene.add(ocean.sub);position.copy(points.gate)}
    write();resume()
  }
  function controls(){panel('help','Pilot handbook','At the helm',`<p>${help}</p><p>Stop pushing forward to brake. You can turn in place. Use the chart to plot a course or re-read transmissions.</p>`,[['Resume',resume]])}
  function pause(){
    if(screen!=='play')return
    const shifts=state.ending&&!state.deep?[[state.watch?'Shift log':'Night watch',shift]]:[]
    write();panel('pause','The Bell Below · autosave','Engines idle',`<p>${task()}</p><p>${help}</p>`,[['Resume',resume],['Chart',chart],...shifts,['Title',title]])
  }
  function shift(){
    if(!state.watch){watch.launch(state);manual='';write()}
    const current=state.watch
    const report=current.attached?'Surface by the red hut at Needle Light and hand over the tow.':`Last heard in the ${current.sector}. Use sonar to get a bearing relative to the bow, range and depth direction. Compare echoes as you move. Find the blinking yellow drone and use Hook.`
    panel('shift',`Night watch · ${state.recovered??0} recovered`,current.name,`<p>${report}</p><small>Sonar calls · ${current.scans}</small>`,[['Resume',resume],['Stand down',()=>{delete state.watch;manual='';write();resume()}]])
  }
  function journal(){
    panel('book','Ship’s log',`${state.logs.length} entries`,state.logs.map(([name,text])=>`<p><small>${name}</small>${text}</p>`).reverse().join(''),[['Back',chart],['Resume',resume]])
    get('content').parentElement.scrollTop=0
  }
  function chart(){
    const active=manual||objective()
    const deep=state.deep,chartPoints=targets(),names=deep?sites:stations,scale=deep?1.55:1
    const list=Object.entries(names).filter(([key])=>key!=='vault'||progress().west&&progress().east)
    const markers=list.map(([name,[label,xx,,zz]],index)=>`<g transform="translate(${xx} ${zz}) scale(${scale})"><circle r="14" fill="${name===active?'#ffcf86':state.visited.includes(name)?'#76dec5':'#cadfe6'}"/><text y="5" fill="#071b28" font-size="15" text-anchor="middle">${index+1}</text></g>`).join('')
    const islands=(deep?ridges:ocean.islands).map(([xx,zz,radius])=>`<g transform="translate(${xx} ${zz})"><circle r="${radius+12}" fill="none" stroke="#417280" stroke-dasharray="2 4"/><circle r="${radius}" fill="#2c5960" stroke="#699481"/></g>`).join('')
    const route=active?`<path d="M${position.x} ${position.z} L${chartPoints[active].x} ${chartPoints[active].z}" stroke="#ffd48e" stroke-width="2" stroke-dasharray="6 5"/>`:''
    const calf=state.open&&!deep?`<circle cx="${ocean.whale.position.x}" cy="${ocean.whale.position.z}" r="6" fill="#f99beb"/>`:''
    const fixes=deep?['west','east'].filter(key=>progress()[key]).map(key=>`<path d="M${deepPoints[key].x} ${deepPoints[key].z} L50 -310" stroke="#66ede0" stroke-width="3"/>`).join(''):''
    panel('chart',deep?'Blackglass  /  Lower basin':'Needle Sound  /  Upper basin',task(),`<div class="atlas"><svg class="chart" viewBox="${deep?'-360 -380 720 730':'-250 -285 500 475'}">${islands}${fixes}${route}${markers}${calf}<path transform="translate(${position.x} ${position.z}) rotate(${heading*180/PI}) scale(${scale})" d="M0 -16L10 11L0 6L-10 11Z" fill="#ff734a" stroke="#fff" stroke-width="2"/></svg><div id="bearings"></div></div>`,[['Resume',resume],['Log',journal],['Album',album],['Story course',()=>{manual='';resume()}]])
    for(const [index,[key,[name,,depth]]] of list.entries()){
      const button=document.createElement('button');button.textContent=`${index+1}. ${name} · ${-depth} m`;button.classList.toggle('tracked',key===active);button.onclick=()=>{manual=key;resume()};get('bearings').append(button)
    }
  }
  function say(text){get('toast').textContent=text;messageEnd=time+3.6}
  function ping(){
    if(screen!=='play')return
    music?.cue('sonar')
    if(state.deep){
      basin.ping(time,position)
      if(progress().dormant&&position.y<=-100){progress().dormant=false;return say('Sample awake · stay below 100 m until close')}
      const goal=manual||objective()
      return say(`${sites[goal][0]} · ${Math.round(range(goal))} m · ${-deepPoints[goal].y} m deep`)
    }
    ocean.ping(time)
    if(state.watch&&!state.watch.attached)return say(watch.signal(position,heading,state.watch,tone))
    const calf=ocean.whale.position.distanceTo(position),reach=(state.visited.includes('bones')?104:52)*difficulty()
    if(state.open&&!state.home){
      if(calf>reach){say(`Calf ${Math.round(calf)} m away · close to ${Math.round(reach)} m`);return}
      callUntil=time+12;music?.cue('call');say('She heard you · keep her close');return
    }
    const closest=Object.keys(points).sort((left,right)=>range(left)-range(right))[0]
    say(`${stations[closest][0]} · ${Math.round(range(closest))} m · ${-points[closest].y} m deep`)
    tone(330,.56,Math.min(1.6,range(closest)/100))
  }
  function radio(channel=4){
    const signal=[7,19,32,48,62,79,100,74,46][channel]
    const adjust=step=>()=>{tone(85+channel*23,.18);radio((channel+step+9)%9);get('options').children[step===1?2:0].focus()}
    function receive(){
      if(signal<100){tone(86);get('transcript').textContent=signal<50?'Wind and static.':'“… high … can you …”  Find a stronger signal.';return}
      state.song=true;[2,0,1,0].forEach((note,index)=>tone(pitches[note],.8,index*.51))
      entry('04  /  Kit · archive 11 years ago','A voice in the cable','“Mara, if a calf slips past the lock again, play her mother’s answer on the pipes. High, low, middle, low. Don’t let them sell the recording. It’s a map to the nursery.”<br><br>The tape ends. Something very much alive answers it.')
    }
    panel('radio','Cable House · VHF','Find the carrier',`<p>${(81+channel*.4).toFixed(1)} MHz · ${signal}%</p><meter min="0" max="100" value="${signal}"></meter><p id="transcript">Turn the dial until the voice is clear.</p>`,[['−',adjust(-1)],['Listen',receive],['+',adjust(1)],['Back',resume]])
  }
  function organ(){
    const sequence=[2,0,1,0],notes=[]
    function strike(note){
      tone(pitches[note],1.1)
      if(sequence[notes.length]!==note){notes.length=0;get('melody').textContent='The pipes fall quiet. Try from the beginning.';return}
      notes.push(note);get('melody').textContent=notes.map(index=>tones[index]).join('  ·  ')
      if(notes.length===sequence.length){state.tuned=true;entry('05  /  Resonance','The missing note','The copper pipes shiver. A latch turns far to the west. Mara comes on the line. “That’s my sister. I thought she took that tape with her.”<br><br>Dive to the lock and release the grille.')}
    }
    panel('organ','The Organ · acoustic key','Answer her',`<p id="melody">${settings.difficulty===0?'High · Low · Middle · Low':'Recall Kit’s four notes. The chart log holds her message.'}</p>`,[...tones.map((name,index)=>[name,()=>strike(index)]),['Back',resume]])
  }
  function lock(){
    const gauges=state.pressure??=[3,1,3]
    const draw=()=>{
      get('gauges').innerHTML=gauges.map(value=>`<span style="color:${value?'#ffcb81':'#78ffca'}">${'↑→↓←'[value]}</span>`).join('　')
      if(!settings.difficulty)get('assist').textContent=`Try valve ${gauges.findIndex(value=>value!==0)+1} next.`
    }
    function turn(index){
      for(let dial=index;dial<Math.min(index+2,3);dial++)gauges[dial]=(gauges[dial]+1)%4
      tone(115+index*40,.23);draw();write()
      if(gauges.some(Boolean))return
      state.open=true;tone(94,2.5,0,42);tone(210,2,.7,324)
      entry('06  /  Listening Lock','Not a bell','The grille rises. A small scarred whale squeezes out. She nudges the hull twice, then waits.<br><br>Call with X, Space or the Call button. Swim ahead in short bursts and call again when she stops. Lead her to her mother at Quiet Sound. Pink marks her on the chart.')
    }
    panel('lock','Listening Lock · hydraulics','Equalise pressure','<p>Point all three needles up. Each valve turns its needle and the one to its right a quarter turn clockwise.</p><div id="gauges" style="font-size:2em"></div><small id="assist"></small>',[['Valve 1',()=>turn(0)],['Valve 2',()=>turn(1)],['Valve 3',()=>turn(2)],['Back',resume]])
    draw()
  }
  function broadcast(){
    const end=(name,text)=>()=>{
      state.ending=name;tone(196,3);tone(293.66,3,.36);tone(392,3,.84)
      const letter=progress().resolved==='bell'?'A letter arrives at Needle Light: “I heard you put the bell back. I’m on the next ferry. — Kit”':'Two weeks later Mara boards the ferry with both tickets. This time, she goes looking for Kit.'
      entry('Epilogue  /  The Bell Below',name,text+'<br><br>'+letter+'<br><br>Both basins remain open. Night watch is available from pause in the upper sound.',[['Keep sailing',resume],['Night watch',shift],['Title',title]])
    }
    const options=[['Erase',end('A private sea','Mara spools the old tape into the tide. At dawn, the ferry takes the long way round. Two dark backs rise in the channel. Nobody on deck knows to look.')],['Transmit',end('All ships, stand by','You send the recording to every wheelhouse. One by one the engines fall silent. A week later the first sightseeing boat arrives. Mara nails a speed limit to the jetty.')]]
    if(state.visited.includes('camp'))options.push(['Edit',end('A little white noise','With Kit’s spare recorder you cut the coordinates out. The ferry learns the warning call. The nursery stays off the charts. Mara finally makes a call of her own.')])
    panel('ending','10  /  Cable House','Who gets to hear?',`<p>“The ferry needs to know when they cross. But that tape gives away their home. What should I do?”</p><small>${options.length===2?'A field recorder at Weather Camp could give you another way.':'The field recorder can strip out the location.'}</small>`,[...options,['Back',resume]])
  }
  function act(){
    if(screen!=='play')return
    if(lens){expose=true;return}
    const key=nearby()
    if(!state.deep&&watch.close(position,state.watch)){
      state.watch.attached=true;manual='';write();music?.cue('discovery');return say('Cable secured · bring her to the lighthouse')
    }
    if(state.watch?.attached&&key==='lamp'){
      const {name,scans}=state.watch;delete state.watch;state.recovered=(state.recovered??0)+1;manual='';write();music?.cue('discovery')
      return panel('shift',`Night watch · ${state.recovered} recovered`,`${name} is home`,`<p>Mara has the tow. ${scans} sonar calls on this search.</p>`,[['Resume',resume],['Another shift',shift]])
    }
    if(state.watch&&key==='gate')return shift()
    if(!key)return ping()
    if(!state.visited.includes(key))state.visited.push(key)
    if(state.deep){
      if(manual===key)manual=''
      return exchange({progress:progress(),entry,panel,resume,ascend:()=>transfer(false),write,say,tone,speed,lift})(key)
    }
    if(key==='gate'&&state.home)return panel('descent','Listening Lock  /  Lift 02','Below the sound','<p>The shaft leads into Blackglass. The lift works in both directions.</p>',[['Descend',()=>transfer(true)],['Back',resume]])
    if(discoveries[key]){
      const [name,text,bonus]=discoveries[key];return entry(stations[key][0],name,`${text}<br><br>${bonus}`)
    }
    if(key!==objective()){if(manual===key)manual='';if(state.open&&!state.home)return ping();say(`${stations[key][0]} · ${task()}`);return}
    if(!state.met){state.met=true;return entry('02  /  Mara · Needle Light','Dead current','“Last night the cable snapped. The lamp went dark. Down in the wreck there’s a sealed battery, still good. Bring it up and I can switch the cable house back on.”<br><br>Dive to 33 m. Get close to the yellow drum and take it in tow.')}
    if(!state.tow&&!state.power){state.tow=true;return entry('03  /  The Kestrel','Handle with care','The winch catches. Someone scratched a warning into the lid: “THE BELL IS A DOOR.”<br><br>Surface at Needle Light. The battery slows your boat, but the line will hold.')}
    if(!state.power){state.tow=false;state.power=true;return entry('Needle Light · on air','A light to steer by','The lantern flashes. Below it, the cable begins to hum. “Head east to Cable House. Stay topside and find the strongest frequency. I need to know who’s calling.”')}
    if(!state.song)return radio()
    if(!state.tuned)return organ()
    if(!state.open)return lock()
    if(!state.home)return ping()
    broadcast()
  }
  function move(delta){
    const held=code=>+keys.has(code),arrow=code=>lens?0:held('Arrow'+code)
    const turn=clamp(pad.steer+stick.horizontal+held('KeyD')+arrow('Right')-held('KeyA')-arrow('Left'),-1,1)
    const power=clamp(pad.power+stick.vertical+held('KeyW')+arrow('Up')-held('KeyS')-arrow('Down'),-1,1)
    const pilot=crew[settings.pilot],top=state.deep?progress().coil?11:19:(state.tow||state.watch?.attached)&&!state.visited.includes('garden')?12:state.open&&!state.home?14:24
    speed+=(power*pilot[4]*(power<0?9:top)-speed)*(1-Math.exp(-delta*2.2))
    lift+=((Math.max(pad.rise,held('KeyE'))-Math.max(pad.dive,held('KeyQ')))*12-lift)*(1-Math.exp(-delta*4.3))
    heading+=turn*delta*1.63*pilot[5];position.x+=sin(heading)*speed*delta;position.z-=cos(heading)*speed*delta
    for(const [xx,zz,radius,top] of state.deep?ridges:ocean.islands){
      if(state.deep&&position.y>top+2)continue
      const dx=position.x-xx,dz=position.z-zz,distance=hypot(dx,dz)
      if(distance<radius+2){const angle=atan2(dx,dz);position.x=xx+sin(angle)*(radius+2);position.z=zz+cos(angle)*(radius+2)}
    }
    const wasAbove=position.y>-.65
    if(state.deep){
      const current=Math.exp(-Math.pow((position.z-33)/30,2))*(settings.difficulty+1)
      position.x=clamp(position.x+delta*current*1.4,-306,306);position.z=clamp(position.z,-340,322)
      position.y=clamp(position.y+lift*delta,seabed(position.x,position.z)+3,-57)
      const below=progress()
      if(below.jar&&!below.dormant&&position.y>-100&&hypot(position.x-237,position.z+58)>25){
        below.dormant=true;say('Sample asleep · dive below 100 m and pulse sonar')
      }
    }else{
      position.x=clamp(position.x,-239,239);position.z=clamp(position.z,-275,185)
      position.y=clamp(position.y+lift*delta,floor(position.x,position.z)+1.9,.16)
      if(position.y>=.16&&lift>0)lift=0
    }
    const surfaced=position.y>-.65
    if(wasAbove!==surfaced)music?.cue(surfaced?'surface':'dive')
    ocean.sub.rotation.set((surfaced?.036*sin(time*1.65):lift*.016),-heading,-turn*.14+.025*sin(time*1.2),'YXZ')
    if(lens){orbit+=(pad.look+held('ArrowRight')-held('ArrowLeft'))*delta*1.8;pitch=clamp(pitch+(pad.tilt+held('ArrowDown')-held('ArrowUp'))*delta*1.3,-1.5,1.5)}
    else if(!pan){orbit+=(pad.look*2.95-orbit)*(1-Math.exp(-delta*4));pitch+=(pad.tilt*5-pitch)*(1-Math.exp(-delta*4))}
    mix()
    const calf=ocean.whale,dist=calf.position.distanceTo(position)
    if(state.open&&!state.home&&time<callUntil&&dist>6){
      calf.lookAt(position);calf.rotateY(PI);calf.position.lerp(position,Math.min(1,delta*12/dist));calf.position.y=Math.min(-3,calf.position.y)
    }
    if(state.open&&!state.home&&calf.position.distanceTo(points.nursery)<19&&range('nursery')<24){
      if(!state.visited.includes('nursery'))state.visited.push('nursery')
      state.home=true;entry('07  /  Quiet Sound · 19:08','Two bells','The calf dives. A second, deeper sound rolls through the hull. Mara laughs. Then a third voice joins in. The same four notes, every eleven seconds.<br><br>“That’s a recording. The old lift at the Listening Lock should work now. Take it down. I need to know who turned that thing back on.”')
    }
    if(time>saveAt){write();saveAt=time+3}
  }
  function hud(){
    const goal=manual||objective(),near=nearby(),escort=state.open&&!state.home,dist=ocean.whale.position.distanceTo(position)
    const lost=escort&&!manual&&dist>(state.visited.includes('bones')?104:52)*difficulty()
    const location=state.deep?'Blackglass':position.y>-.65?'Needle Sound':'Hydrophone'
    const title=manual?(state.deep?sites:stations)[manual][0]:task()
    const display=`<small>${location}  /  ${String(Math.round((heading*180/PI%360+360)%360)%360).padStart(3,'0')}°</small>${title}`
    if(get('task').innerHTML!==display)get('task').innerHTML=display
    get('guide').hidden=!goal||lens
    get('fix').hidden=true
    if(goal){
      const point=lost?ocean.whale.position:targets()[goal],dy=point.y-position.y
      get('arrow').style.transform=`rotate(${atan2(point.x-position.x,position.z-point.z)-heading}rad)`
      get('distance').textContent=`${lost?'Calf ':''}${Math.round(point.distanceTo(position))} m · ${point.y===0?'Surface':abs(dy)<2?'Level':(dy>0?'↑ ':'↓ ')+Math.round(abs(dy))+' m'}`
      focus.copy(point);focus.y+=3;focus.project(camera)
      if(!lens&&focus.z<1&&focus.z>0&&abs(focus.x)<.92&&abs(focus.y)<.65){
        const marker=get('fix');marker.hidden=false;marker.style.left=`${50+50*focus.x}%`;marker.style.top=`${50-50*focus.y}%`
      }
    }
    const hook=watch.close(position,state.watch)
    const verb=lens?'Snap':hook?'Hook':near&&(!escort||discoveries[near])?near==='lift'||near==='gate'&&state.home?'Lift':'Inspect':escort?'Call':'Sonar'
    get('action').textContent=verb
    get('action').classList.toggle('ready',!!near||!!hook)
    const status=escort?`Calf ${Math.round(dist)} m ${time<callUntil?'↝':'•'}`:state.deep&&progress().jar?progress().dormant?'Dormant':'Warm flask':state.tow||state.deep&&progress().coil?'Towing':''
    get('meter').textContent=`${Math.max(0,Math.round(-position.y))} m ↓  ·  ${Math.round(abs(speed)*1.94)} kn${status?'  ·  '+status:''}`
    get('prompt').textContent=`A  ${verb}     B  ${lens?'Exit':'Lens'}     X  Call     Y  Chart     RS  View     RB / LB  Rise / Dive`
    if(inside)bridge.update(time,position,heading,speed,state.deep?ridges:ocean.islands,targets()[goal],escort?ocean.whale.position:null)
    if(time>messageEnd)get('toast').textContent=''
  }
  function frame(now){
    frameId=requestAnimationFrame(frame)
    const delta=Math.min(.1,(now-previous)/1000);previous=now
    if(screen!=='title'&&screen!=='play'){stamp=now;frames=0;return}
    time+=delta
    if(screen==='title'){
      ocean.sub.rotation.set(.035*sin(time),-.98+.1*sin(time*.28),.05*sin(time*.93));position.y=.22+.11*sin(time)
      camera.position.set(-3,3.7+sin(time*.25)*.4,19.6);camera.lookAt(camera.aspect<1?0:-8,2,-3)
    }else{
      move(delta)
      const angle=heading+orbit,distance=camera.aspect<1?17:12
      eye.set(position.x-sin(angle)*distance,position.y+4.3+pitch,position.z+cos(angle)*distance)
      eye.y=Math.max((state.deep?seabed:floor)(eye.x,eye.z)+1.2,position.y<-1.55?Math.min(-.52,eye.y):Math.max(.55,eye.y))
      if(lens||inside){
        camera.position.copy(position);if(position.y>-.65)camera.position.y=1.6
        camera.rotation.set(lens?-pitch:pitch*.17+lift*.014,-angle,inside?ocean.sub.rotation.z*.25:0,'YXZ')
      }else{camera.position.copy(eye);target.copy(position);target.y+=position.y>-.65?1.85:.88;camera.lookAt(target)}
    }
    if(state.deep&&screen!=='title'){
      ocean.rotor.rotation.z=time*(1.6+abs(speed)*1.8);ocean.wash(time,speed)
      basin.update(time,ocean.sub,progress(),deepPoints[manual||objective()]);renderer.render(basin.scene,camera)
    }else{watch.update(time,ocean.sub,screen==='title'?null:state.watch);ocean.animate(time,speed,state);renderer.render(scene,camera)}
    frames++
    if(screen==='play')hud()
    if(lens)photograph()
    if(now-stamp>1200){
      const rate=frames*1000/(now-stamp);frames=0;stamp=now
      if(settings.auto&&rate<51&&quality>.66){quality-=.09;resize()}
      else if(settings.auto&&rate>58&&quality<.99){quality=Math.min(1,quality+.03);resize()}
    }
  }
  document.body.classList.add('sound')
  get('hud').insertAdjacentHTML('beforeend','<button id="chart">Chart</button><button id="photo">Lens</button><div id="finder" hidden></div><div id="prompt"></div><div id="fix" hidden></div>')
  get('hud').insertAdjacentHTML('beforeend','<button id="helm">Helm</button>')
  get('helm').onclick=view;get('photo').onclick=()=>lensMode(!lens)
  get('chart').onclick=chart;get('pause').onclick=pause;get('action').onclick=act
  get('up').textContent='Rise';get('down').textContent='Dive'
  for(const [id,code] of [['up','KeyE'],['down','KeyQ']]){
    const button=get(id);button.onpointerdown=event=>{button.setPointerCapture(event.pointerId);keys.add(code)};button.onlostpointercapture=()=>keys.delete(code)
  }
  const control=get('stick')
  control.onpointerdown=event=>{stick.id=event.pointerId;control.setPointerCapture(event.pointerId);control.onpointermove(event)}
  control.onpointermove=event=>{
    if(event.pointerId!==stick.id)return
    const box=control.getBoundingClientRect(),dx=event.clientX-box.left-box.width/2,dy=event.clientY-box.top-box.height/2,length=Math.max(box.width*.31,hypot(dx,dy))
    stick.horizontal=dx/length;stick.vertical=-dy/length;get('knob').style.transform=`translate(${stick.horizontal*box.width*.3}px,${-stick.vertical*box.width*.3}px)`
  }
  control.onlostpointercapture=()=>{stick.id=null;stick.horizontal=stick.vertical=0;get('knob').style.transform=''}
  get('view').onpointerdown=event=>{pan=[event.clientX,event.clientY,orbit,pitch];get('view').setPointerCapture(event.pointerId)}
  get('view').onpointermove=event=>{if(pan){
    orbit=pan[2]+(event.clientX-pan[0])*(lens?2:6)/innerWidth
    pitch=lens?clamp(pan[3]+(event.clientY-pan[1])*1.6/innerHeight,-1.5,1.5):clamp((event.clientY-pan[1])*12/innerHeight,-5,6)
  }}
  get('view').onlostpointercapture=()=>{pan=null}
  onkeydown=event=>{
    if(event.repeat)return
    if(screen==='play'){
      keys.add(event.code)
      if(event.code==='KeyF')act()
      if(event.code==='Space'){event.preventDefault();ping()}
      if(event.code==='Escape')pause()
      if(event.code==='KeyM')chart()
      if(event.code==='KeyC')lensMode(!lens)
      if(event.code==='KeyV')view()
    }else if(['Escape','KeyM'].includes(event.code)&&['chart','pause','book','album','organ','radio','lock','ending'].includes(screen))resume()
  }
  onkeyup=event=>keys.delete(event.code);onblur=pause;onresize=resize
  document.onvisibilitychange=()=>{if(document.hidden)pause()}
  Object.assign(pad,{act,pause,chart,ping,view,camera:()=>lensMode(!lens)})
  get('embark').onclick=embark;get('outfit').onclick=()=>preferences(panel,rebuild)
  get('newvoyage').onclick=()=>panel('reset','Start over','Replace your log?','<p>This will erase this voyage and its discoveries.</p>',[['Cancel',title],['Replace',()=>{state=fresh();manual='';embark()}]])
  get('returnHub').hidden=!arcade;get('returnHub').onclick=()=>location.reload()
  get('trips').onclick=()=>{
    cancelAnimationFrame(frameId);music?.dispose();audio?.close();dispose();renderer.dispose();document.body.classList.remove('sound')
    get('voyage').hidden=true;for(const id of ['prompt','chart','photo','finder','fix','helm','bridge'])get(id).remove();get('action').onclick=null;trips()
  }
  rebuild();frameId=requestAnimationFrame(frame)
}

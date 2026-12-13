import {deepPoints,sites} from './blackglass.js'

export function assignment(progress){
  if(!progress.brief)return ['exchange','Read the night ledger']
  if(!progress.engine&&(!progress.jar||progress.coil))return progress.coil?['wheel','Fit the armature']:['foundry','Recover the armature']
  if(!progress.light)return progress.jar?['lamps','Release the bloom']:['vent','Collect a thermal sample']
  if(!progress.grid)return ['exchange','Reconnect the town']
  if(!progress.west)return ['west','Trace the western signal']
  if(!progress.east)return ['east','Trace the eastern signal']
  if(!progress.tape)return ['vault','Recover the lost tape']
  if(!progress.resolved)return ['tower','Silence the false call']
  return ['lift','Ascend to Needle Sound']
}

const directions=['N','NE','E','SE','S','SW','W','NW']
const bearing=key=>{
  const offset=deepPoints.vault.clone().sub(deepPoints[key])
  return Math.round(Math.atan2(offset.x,-offset.z)*4/Math.PI+8)%8
}
const glyphs=['┗','┏','┓','┛','┃','━']
const ports=[[0,1],[1,2],[2,3],[3,0],[0,2],[1,3]]
function path(tiles){
  let index=0,from=3
  const live=new Set()
  while(!live.has(index)&&ports[tiles[index]]?.includes(from)){
    live.add(index)
    const exit=ports[tiles[index]].find(side=>side!==from)
    if(exit===1&&index%4===3)return {live,solved:index===11}
    if(exit===3&&index%4===0)break
    index+=[-4,1,4,-1][exit];from=(exit+2)%4
  }
  return {live,solved:false}
}

export function exchange({progress,entry,panel,resume,ascend,write,say,tone,speed,lift}){
  const get=id=>document.getElementById(id)
  function board(){
    const tiles=progress.board??=[4,0,2,4,1,0,2,3,4,2,1,4]
    const draw=()=>{
      const {live,solved}=path(tiles)
      for(const [index,button] of [...get('switchboard').children].entries()){
        button.textContent=glyphs[tiles[index]];button.classList.toggle('lit',live.has(index))
      }
      if(solved){
        progress.grid=true
        entry('Switchboard  /  22:10','All the windows','Light spills out of hundreds of empty rooms. Two listening dishes swivel in the dark. One catches a broken fragment of Kit’s voice.<br><br>Turn both dishes toward the strongest echo. Their bearings will cross at the source.')
      }
    }
    panel('board','Exchange · power routing','A path for the current','<p>Rotate each junction to connect the top left inlet to the bottom right outlet. A gold pipe carries power.</p><div id="switchboard"></div>',[['Back',resume]])
    tiles.forEach((tile,index)=>{
      const button=document.createElement('button');button.setAttribute('aria-label',`Rotate tile ${index+1}`)
      button.onclick=()=>{tiles[index]=tiles[index]>3?9-tiles[index]:(tiles[index]+1)%4;tone(160+index*19,.15);draw();write()}
      get('switchboard').append(button)
    });draw()
  }
  function dish(key){
    let dial=0,strength=0
    const turn=step=>{
      dial=(dial+step+8)%8
      strength=Math.round(50+50*Math.cos((dial-bearing(key))*Math.PI/4))
      get('dial').style.transform=`rotate(${45*dial}deg)`
      get('signal').textContent=`${directions[dial]}   /   ${dial*45}°   ·   ${strength}%`
      get('strength').value=strength;tone(110+strength*3,.19)
    }
    const fix=()=>{
      if(strength!==100){get('signal').textContent='Weak echo · turn towards the peak';return}
      progress[key]=true
      entry(sites[key][0],`${sites[key][0]} · ${dial*45}°`,progress.east&&progress.west?'The two lines cross at the municipal archive, 139 metres down. The sound is coming from a machine.':'A carrier wave. Under it, three little clicks. Mara recognises the sound of a tape reaching the end of its spool. Get a second bearing.')
    }
    panel('dish','Hydrophone · directional','Pin the echo','<div class="azimuth"><span id="dial">↑</span></div><meter id="strength" max="100"></meter><p id="signal"></p>',[['− 45°',()=>turn(-1)],['Fix',fix],['+ 45°',()=>turn(1)],['Back',resume]]);turn(0)
  }
  function samples(){
    const correct=[2,0,1],labels=['Rain on the roof','Ferry departing','The first bell']
    const order=[]
    const play=index=>{
      if(correct[order.length]!==index){order.length=0;tone(82,.36);get('reels').textContent='The tape runs backwards. Try the first sound again.';return}
      order.push(index);tone([294,392,220][index]);get('reels').textContent=order.map(track=>labels[track]).join(' → ')
      if(order.length===3){progress.tape=true;entry('Kit  /  Last shift','Keep the brass','“Mara, they’re playing a calf in distress to pull mothers off the ferry lane. It works. They wait at the tower for a baby that isn’t there. I disconnected the recorder. If the mains ever come back, take out the drum. Leave them the real bell.”<br><br>At the bottom of the case is an unposted ferry ticket. Two seats.')}
    }
    panel('reels','Archive · three splices','Rebuild the tape','<p>“The bell woke me. It started raining while I packed. The last boat left in the downpour.”</p><small id="reels">Pick the sounds in the order Kit heard them.</small>',[...labels.map((label,index)=>[label,()=>play(index)]),['Back',resume]])
  }
  function inspect(key){
    if(key==='lift')return panel('ascent','Lock elevator','Return to the sound?','<p>Your work below is saved. You can come back through the Listening Lock.</p>',[['Ascend',ascend],['Back',resume]])
    if(!progress.brief){
      if(key!=='exchange')return say('Read the ledger at the Exchange first')
      progress.brief=true
      return entry('08  /  The drowned borough','Last shift at Blackglass','Mara reads the initials at the bottom. “K. Vale. My sister kept this exchange running until the day the valley flooded.”<br><br>Restore both circuits, in either order. Tow the spindle from Ironworks to the tidal engine. Then collect warm water at Hot Springs for the living lamps. Use your chart to change course.')
    }
    if(key==='foundry'&&!progress.coil&&!progress.engine){
      progress.coil=true
      return entry('Ironworks','A heavy heart','The brass spindle lifts out of the ashes. It pulls your stern down. Keep clear of the basalt ridges and bring it close to the centre of the tidal engine. Stop before you fit it.')
    }
    if(key==='wheel'&&progress.coil){
      if(Math.abs(speed)>2||Math.abs(lift)>2)return say('Release the controls to steady the winch')
      progress.coil=false;progress.engine=true
      return entry('West circuit','Twelve white blades',`A shower of rust falls from the axle. The wheel turns for the first time in eleven years. ${progress.light?'Both circuits are live. Return to the Exchange.':'The second circuit needs heat. Take a sample from the springs.'}`)
    }
    if(key==='vent'&&!progress.jar&&!progress.light){
      if(Math.abs(speed)>2||Math.abs(lift)>2)return say('Stop here to fill the sample flask')
      progress.jar=true
      return entry('Hot springs','One little sun','Tiny specks of green fire crowd the warm glass. Deliver the flask to the Lantern Farm. Keep the sample at a depth of 100 m or more until the last 25 metres, or the plankton will go dormant. Sonar wakes them.')
    }
    if(key==='lamps'&&progress.jar){
      if(progress.dormant)return say('Dormant sample · pulse sonar below 100 m first')
      progress.light=true;progress.jar=false
      return entry('East circuit','A field of stars',`The little lights escape into the hanging garden. The copper lines beneath them start to glow. ${progress.engine?'Take both lines back to the Exchange.':'Restore the west circuit from the Ironworks.'}`)
    }
    if(key==='exchange'&&progress.light&&progress.engine&&!progress.grid)return board()
    if((key==='east'||key==='west')&&progress.grid&&!progress[key])return dish(key)
    if(key==='vault'&&progress.west&&progress.east&&!progress.tape)return samples()
    if(key==='tower'&&progress.tape&&!progress.resolved){
      const resolve=choice=>{
        progress.resolved=choice
        entry('09  /  The real bell',choice==='bell'?'One honest note':'The end of the line',choice==='bell'?'You pull out the tape drum and let the tide swing the clapper. The note travels up the lift shaft. Mara rings a spoon against her mug in reply.<br><br>Ascend in the south and call Cable House.':'You open the breaker. The town goes dark for the last time. In the quiet you hear two whales breathing above the valley.<br><br>Ascend in the south and call Cable House.')
      }
      return panel('tower','Bell tower · live circuit','What should remain?','<p>The wheel drives both the distress recording and the original fog bell. You can remove just the recording, or cut power to the whole valley.</p>',[['Keep bell',()=>resolve('bell')],['Cut power',()=>resolve('dark')],['Back',resume]])
    }
    say(`${sites[key][0]} · ${assignment(progress)[1]}`)
  }
  return inspect
}

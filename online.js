import * as THREE from 'three'
import {settings,difficulties} from './crew.js'

const games={rally:'Pocket Rally',reef:'Reef Runner',sky:'Sky Post',tide:'Tide Club'}
const hosted=location.protocol==='https:'||location.protocol==='http:'
const get=id=>document.getElementById(id)
export function multiplayer(mode,panel,title,prepare,play){
  let socket,slot,rival,lastSent=0,timeout,countdown,finished=false
  let difficulty
  const position=new THREE.Vector3(),rotation=new THREE.Quaternion()
  let endpoint=hosted?location.origin:'https://arcade.denby.dev'
  function send(data){if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(data))}
  function leave(){
    clearTimeout(timeout);clearInterval(countdown)
    if(socket){socket.onclose=socket.onmessage=socket.onopen=null;socket.close();socket=null}
    get('opponent').hidden=true;get('pause').textContent='❚❚'
    if(difficulty!==undefined)settings.difficulty=difficulty
    difficulty=undefined
  }
  function exit(){leave();title()}
  function lobby(message=''){
    leave();finished=false;difficulty=settings.difficulty
    panel('online',games[mode],'Online race',`<p>Create a room, or enter a friend’s six-character code in the same game. The host sets the difficulty.</p><label>Room code<input id="room" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="ABC234"></label>${hosted?'':'<label>Server<input id="endpoint" type="url"></label>'}<small id="status"></small>`,[['Create room',()=>connect(true)],['Join',()=>connect(false)],['Home',exit]])
    if(!hosted)get('endpoint').value=endpoint
    get('status').textContent=message||`Your difficulty: ${difficulties[difficulty]}`
  }
  function connect(create){
    const id=get('room').value.toUpperCase().trim()
    if(!create&&!/^[A-Z2-9]{6}$/.test(id)){get('status').textContent='Enter the six-character room code.';return}
    try{
      const url=new URL(hosted?endpoint:get('endpoint').value.trim())
      if(!['http:','https:'].includes(url.protocol)||url.username||url.password||!hosted&&url.protocol==='http:'&&!['localhost','127.0.0.1'].includes(url.hostname))throw Error()
      endpoint=url.origin
      socket=new WebSocket(`${endpoint.replace(/^http/,'ws')}/race`)
    }catch{lobby('Use a valid HTTPS server address.');return}
    panel('online','Online race','Connecting…','',[['Cancel',exit]])
    timeout=setTimeout(()=>lobby('Connection timed out. Check the server and try again.'),12000)
    socket.onopen=()=>send({type:create?'create':'join',mode,id,difficulty,version:1})
    socket.onclose=event=>{
      const reason=event.reason
      if(event.code===4003&&Object.keys(games).includes(reason))lobby(`Open ${games[reason]} to join this room.`)
      else lobby(({unavailable:'Room not found or already full.',expired:'This room expired.',left:'The other player left the room.',version:'Update the game and try again.'})[reason]||'Server unavailable. Check the connection or play offline.')
    }
    socket.onmessage=event=>{
      let data
      try{data=JSON.parse(event.data)}catch{return}
      if(!data)return
      clearTimeout(timeout)
      if(data.type==='waiting'&&/^[A-Z2-9]{6}$/.test(data.id)){
        panel('online','Share this room code',data.id,`<p>Waiting for a friend in ${games[mode]}…</p><small>${difficulties[difficulty]} · Room expires in 10 minutes</small>`,[['Cancel',exit]])
      }else if(data.type==='paired'&&Number.isInteger(data.route)&&data.route>0&&data.route<=999999999&&[0,1,2].includes(data.difficulty)){
        settings.difficulty=data.difficulty;slot=data.slot
        const {player,scene,hint}=prepare(data.route)
        rival=player.clone();rival.visible=false
        const glass=new THREE.MeshBasicMaterial({color:0x40ffff,opacity:.48,transparent:true,depthWrite:false})
        rival.traverse(part=>{if(part.isMesh)part.material=glass});scene.add(rival)
        position.copy(player.position);rotation.copy(player.quaternion)
        panel('online',`${difficulties[settings.difficulty]} · Route ${data.route}`,'Opponent joined',`<p>${hint}</p><small>Your opponent appears in cyan. Online races don’t pause.</small>`,[['Ready',()=>{
          send({type:'ready'});panel('online','Ready','Waiting for rival','',[['Leave',exit]])
        }],['Leave',exit]])
      }else if(data.type==='countdown'){
        let seconds=3
        panel('online','Both players ready','3','',[['Leave',exit]])
        countdown=setInterval(()=>{get('heading').textContent=String(Math.max(1,--seconds))},1000)
      }else if(data.type==='go'){
        clearInterval(countdown);get('pause').textContent='Leave';get('opponent').hidden=false;get('opponent').textContent='Rival · 0';play()
      }else if(data.type==='move'&&Array.isArray(data.pose)&&data.pose.length===7&&data.pose.every(Number.isFinite)){
        position.fromArray(data.pose);rotation.fromArray(data.pose,3);get('opponent').textContent=`Rival · ${data.step}`
      }else if(data.type==='result'&&Array.isArray(data.times)&&data.times.length===2&&data.times.every(value=>value===null||Number.isFinite(value))){
        const mine=data.times[slot],theirs=data.times[1-slot]
        if(mine===null){get('opponent').textContent=`Rival · ${theirs} s`;return}
        if(theirs===null){panel('online','You finished first',`${mine} s`,'<p>Waiting for your rival to finish…</p>',[['Leave',exit]]);return}
        leave();panel('finish','Online results',mine===theirs?'Tie!':mine<theirs?'You won!':'Rival wins',`<p>You · ${mine} s &nbsp; Rival · ${theirs} s</p>`,[['New race',()=>lobby()],['Home',title]])
      }
    }
  }
  return {lobby,exit,get connected(){return !!socket},finish(){finished=true;send({type:'finish'});panel('online','Finish line','Timing…','',[['Leave',exit]])},
    update(player,step,now){
      if(!socket||finished||!rival)return
      rival.position.lerp(position,.45);rival.quaternion.slerp(rotation,.45);rival.visible=rival.position.distanceToSquared(player.position)>4
      if(now-lastSent>=65){lastSent=now;send({type:'move',step,pose:[...player.position.toArray(),...player.quaternion.toArray()]})}
    }
  }
}

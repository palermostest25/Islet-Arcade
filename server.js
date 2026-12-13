import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {randomInt} from 'node:crypto'
import {WebSocketServer,WebSocket} from 'ws'

const assets=new Map()
for(const name of ['IsletArcade.html','PocketRally.html','ReefRunner.html','TideClub.html','SkyPost.html','manifest.webmanifest','icon-192.png','icon-512.png','sw.js']){
  const type={html:'text/html; charset=utf-8',png:'image/png',webmanifest:'application/manifest+json',js:'text/javascript'}[name.split('.').pop()]
  assets.set('/'+name,{type,body:readFileSync(new URL('./dist/'+name,import.meta.url))})
}
assets.set('/',assets.get('/IsletArcade.html'))
assets.set('/healthz',{type:'text/plain',body:'ok'})
const server=createServer((request,response)=>{
  const asset=assets.get(request.url.split('?')[0])
  if(!asset||!['GET','HEAD'].includes(request.method)){response.writeHead(404);response.end();return}
  response.writeHead(200,{'Content-Type':asset.type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'})
  response.end(asset.body)
})
const sockets=new WebSocketServer({noServer:true,maxPayload:512,perMessageDeflate:false})
const rooms=new Map(),alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const modes=['rally','reef','sky','tide']
const origin=process.env.PUBLIC_ORIGIN
server.on('upgrade',(request,socket,head)=>{
  const from=request.headers.origin
  if(request.url!=='/race'||sockets.clients.size>=256||origin&&from&&!['null','file://',origin].includes(from))return socket.destroy()
  sockets.handleUpgrade(request,socket,head,client=>sockets.emit('connection',client))
})
function send(client,payload){
  if(client.readyState===WebSocket.OPEN&&client.bufferedAmount<32768)client.send(JSON.stringify(payload))
}
function broadcast(room,payload){for(const client of room.players)send(client,payload)}
function closeRoom(room,reason){
  if(!rooms.delete(room.id))return
  clearTimeout(room.timer)
  for(const client of room.players)client.close(1000,reason)
}
function enter(client,data){
  if(!modes.includes(data.mode)||data.version!==1)return client.close(4001,'version')
  let room
  if(data.type==='create'&&[0,1,2].includes(data.difficulty)){
    let id
    do{id=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')}while(rooms.has(id))
    room={id,players:[],mode:data.mode,difficulty:data.difficulty,route:randomInt(1,1000000000),expires:Date.now()+600000}
    rooms.set(id,room)
  }else if(data.type==='join'){
    room=rooms.get(data.id)
    if(!room||room.players.length!==1)return client.close(4002,'unavailable')
    if(room.mode!==data.mode)return client.close(4003,room.mode)
  }else return client.close(4001,'invalid')
  client.room=room;client.slot=room.players.length;room.players.push(client)
  if(client.slot===0)send(client,{type:'waiting',id:room.id})
  else for(const peer of room.players)send(peer,{type:'paired',slot:peer.slot,route:room.route,difficulty:room.difficulty})
}
function handle(client,data){
  if(!data||typeof data!=='object')return client.close(4001,'invalid')
  const room=client.room
  if(!room)return enter(client,data)
  if(room.players.length!==2)return
  if(data.type==='ready'&&!client.ready){
    client.ready=true
    if(room.players.every(peer=>peer.ready)){
      room.expires=Date.now()+1800000
      broadcast(room,{type:'countdown'})
      room.timer=setTimeout(()=>{room.start=performance.now();broadcast(room,{type:'go'})},3000)
    }
  }
  if(!room.start||client.time!==undefined)return
  if(data.type==='move'){
    const pose=data.pose
    if(!Array.isArray(pose)||pose.length!==7||!pose.every(value=>Number.isFinite(value)&&Math.abs(value)<=400))return
    if(Math.abs(Math.hypot(...pose.slice(3))-1)>.01||!Number.isInteger(data.step)||data.step<0||data.step>18)return
    send(room.players[1-client.slot],{type:'move',pose,step:data.step})
  }else if(data.type==='finish'){
    client.time=Number(((performance.now()-room.start)/1000).toFixed(2))
    const times=room.players.map(peer=>peer.time??null)
    broadcast(room,{type:'result',times})
    if(!times.includes(null))closeRoom(room,'complete')
  }
}
sockets.on('connection',client=>{
  client.alive=true;client.allowance=40;client.window=Date.now()
  client.on('error',()=>client.terminate())
  client.on('pong',()=>{client.alive=true})
  client.on('close',()=>{if(client.room)closeRoom(client.room,'left')})
  client.on('message',(raw,binary)=>{
    if(Date.now()-client.window>=1000){client.window=Date.now();client.allowance=40}
    if(binary||--client.allowance<0)return client.close(4001,'invalid')
    let data
    try{data=JSON.parse(raw)}catch{return client.close(4001,'invalid')}
    handle(client,data)
  })
})
setInterval(()=>{
  for(const room of rooms.values())if(Date.now()>room.expires)closeRoom(room,'expired')
  for(const client of sockets.clients){
    if(!client.alive||!client.room&&Date.now()-client.window>=10000){client.terminate();continue}
    client.alive=false;client.ping()
  }
},20000).unref()
server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1',()=>console.log(`Islet Arcade listening on port ${server.address().port}`))

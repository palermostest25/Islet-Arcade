const limit=value=>Math.max(0,Math.min(1,value))
const hz=note=>440*2**((note-69)/12)
const chords=[
  [43,50,59,64],[38,45,54,64],[40,47,55,62],[36,43,52,59],
  [45,52,60,67],[35,42,50,57],[36,43,55,62],[38,45,55,62]
]
const routes=[
  [0,1,2,3,0,4,6,7], [2,6,5,3,4,2,7,1],
  [4,2,5,2,3,4,7,7], [0,3,2,1,6,4,7,0]
]
const phrases=[
  [[2,71],[5,74],[6,76],[10,74]],[[0,69],[4,66]],
  [[3,67],[6,71],[8,74]],[[0,71],[3,67],[7,64]],
  [[0,76],[4,79],[6,76]],[[1,74],[5,71],[8,69]],
  [[0,67],[3,69],[4,71],[9,64]],[]
]

export function score(audio){
  const sources=new Map(),lastCue=new Map()
  let disposed=false,active=false,level=-1,nextMix=0,nextBeat=0,step=0
  function gain(output,value=1){
    const node=audio.createGain()
    node.gain.value=value;node.connect(output)
    return node
  }
  function filter(output,type,frequency,resonance=0){
    const node=audio.createBiquadFilter()
    node.type=type;node.frequency.value=frequency;node.Q.value=resonance;node.connect(output)
    return node
  }
  function start(source,output,when,end){
    sources.set(source,end)
    source.onended=()=>{sources.delete(source);source.disconnect()}
    source.connect(output);source.start(when)
    if(end!==undefined)source.stop(end)
  }
  const master=gain(audio.destination,0),sea=gain(master,0)
  const music=filter(sea,'lowpass',3200),bells=gain(music)
  const echo=audio.createDelay(1),right=audio.createStereoPanner()
  echo.delayTime.value=.54;right.pan.value=.48
  bells.connect(echo).connect(right).connect(gain(music,.26))

  const noise=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate)
  const samples=noise.getChannelData(0)
  for(let index=0;index<samples.length;index++)samples[index]=2*Math.random()-1
  const wash=audio.createBufferSource(),surf=gain(sea,0),water=gain(sea,0)
  const foam=filter(surf,'bandpass',950,.65)
  wash.buffer=noise;wash.loop=true
  wash.connect(filter(water,'lowpass',170))
  start(wash,foam,audio.currentTime)
  const motor=gain(sea,0),shaft=audio.createOscillator(),prop=audio.createOscillator()
  shaft.type='triangle';shaft.frequency.value=38;prop.frequency.value=76
  start(shaft,motor,audio.currentTime);start(prop,gain(motor,.34),audio.currentTime)

  function envelope(output,when,peak,attack,length){
    const node=gain(output,0)
    node.gain.setValueAtTime(0,when)
    node.gain.linearRampToValueAtTime(peak,when+attack)
    node.gain.exponentialRampToValueAtTime(.00001,when+length)
    return node
  }
  function voice(output,when,pitch,peak,attack,length,end=pitch,type='sine'){
    const wave=audio.createOscillator()
    wave.type=type;wave.frequency.setValueAtTime(pitch,when)
    if(end!==pitch)wave.frequency.exponentialRampToValueAtTime(end,when+length)
    start(wave,envelope(output,when,peak,attack,length),when,when+length)
  }
  function bell(output,when,note,peak,length){
    const pitch=hz(note)
    voice(output,when,pitch,peak,.018,length)
    voice(output,when,pitch*2.012,peak*.22,.006,length*.31)
  }
  function burst(when,frequency,end,peak,length,attack=.004){
    const source=audio.createBufferSource(),band=filter(master,'bandpass',frequency,1.3)
    source.buffer=noise
    band.frequency.setValueAtTime(frequency,when)
    band.frequency.exponentialRampToValueAtTime(end,when+length)
    start(source,envelope(band,when,peak,attack,length),when,when+length)
  }
  function playBeat(when,chapter,deep){
    const bar=Math.floor(step/12)%8,pulse=step%12,cycle=Math.floor(step/96)
    const route=routes[chapter===7?3:chapter>=4?2:chapter>=1?1:0]
    const chord=chords[route[bar]]
    if(!pulse){
      voice(music,when,hz(chord[0]),.046+deep*.019,.68,6.8,hz(chord[0]),'triangle')
      voice(music,when+.12,hz(chord[2]),.031,1.15,5.9,hz(chord[2])*1.003)
    }
    if(pulse===6||(chapter>=3&&pulse===9&&bar%2===0)){
      voice(music,when,hz(chord[pulse===6?1:3]),.029,.14,3.2)
    }
    const phrase=phrases[(bar+2*(cycle%3))%8]
    if(cycle%3===2&&bar<4)return
    for(const [beat,note] of phrase){
      if(beat!==pulse)continue
      const pitch=note-(deep>.55||chapter===4?12:0)
      bell(bells,when,pitch,(pulse%3===0?.046:.033)*(1-deep*.26),2.85)
    }
  }
  function update({time,depth,speed,volume,chapter,playing}){
    if(disposed)return
    const now=audio.currentTime
    if(volume!==level){
      level=volume;master.gain.setTargetAtTime(limit(volume/100),now,.025)
    }
    const audible=playing&&volume>0
    if(active!==audible){
      active=audible;sea.gain.setTargetAtTime(active?1:0,now,active?.14:.04)
      nextBeat=now+.04;nextMix=now
    }
    if(!active||now<nextMix)return
    nextMix=now+.05
    const submerged=limit(depth/3),deep=limit(depth/40),power=limit(Math.abs(speed)/24)
    const swell=.5+.32*Math.sin(time*.91)+.18*Math.sin(time*1.61)
    const rpm=37+power*47+Math.sin(time*7)*.65
    surf.gain.setTargetAtTime((1-submerged)*(.042+.072*swell+.07*power),now,.21)
    foam.frequency.setTargetAtTime(550+880*swell+480*power,now,.22)
    water.gain.setTargetAtTime(.13+.28*submerged+.21*power,now,.22)
    music.frequency.setTargetAtTime(3500-1750*submerged-990*deep,now,.35)
    motor.gain.setTargetAtTime((.007+.041*power)*(1-.45*submerged),now,.14)
    shaft.frequency.setTargetAtTime(rpm,now,.13)
    prop.frequency.setTargetAtTime(rpm*2.026,now,.14)
    if(nextBeat<now)nextBeat=now+.01
    if(nextBeat<now+.15){
      playBeat(nextBeat,chapter,deep);step++;nextBeat+=.315+.055*deep
    }
  }
  function cue(name){
    const now=audio.currentTime
    if(disposed||level===0||now-lastCue.get(name)<(name==='radio'?.09:.38))return
    lastCue.set(name,now)
    switch(name){
      case 'surface':
        burst(now,330,3400,.23,1.45,.12)
        bell(master,now+.15,74,.049,2);bell(master,now+.34,79,.036,2.3)
        break
      case 'dive':
        burst(now,1900,100,.19,1.2,.06)
        voice(master,now,294,.073,.08,1.65,73.5)
        break
      case 'radio':
        burst(now,2350,1100,.18,.26);burst(now+.042,800,2900,.22,.068)
        burst(now+.13,3100,1900,.11,.14)
        voice(master,now+.052,1060,.021,.009,.12,990,'triangle')
        break
      case 'discovery':
        [67,74,71,76].forEach((note,index)=>bell(master,now+[0,.16,.33,.66][index],note,.072,3))
        break
      case 'sonar':
        voice(master,now,880,.09,.01,1.04,848)
        voice(master,now+.46,855,.03,.028,1.25,830)
        break
      case 'ending':
        [43,50,59,64,67,71,74,79].forEach((note,index)=>{
          const when=now+[0,.3,.72,1.2,1.92,2.32,2.72,3.6][index]
          if(index<3)voice(master,when,hz(note),.078,.45,7)
          else bell(master,when,note,.07,5.8)
        })
        break
      case 'shutter':
        burst(now,3600,900,.24,.055);burst(now+.075,1800,550,.2,.095)
        voice(master,now+.072,220,.063,.004,.085,92,'triangle')
        break
      case 'call':
        voice(master,now,196,.078,.25,2.6,330)
        voice(master,now,392,.026,.32,2.2,655)
        voice(master,now+1.32,294,.061,.32,3.25,123.47)
        break
    }
  }
  function dispose(){
    if(disposed)return
    disposed=true
    for(const [source,end] of sources){
      source.onended=null;source.disconnect()
      if(end===undefined)source.stop()
    }
    sources.clear();master.disconnect()
  }
  return {update,cue,dispose}
}

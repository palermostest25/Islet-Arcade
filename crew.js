import {model} from './art.js'

export const crew=[
  ['Pip','Fox','Balanced',0xfb7d32,1,1,1],
  ['Bean','Bear','Wide reach',0x985a3f,.93,1,1.22],
  ['Miso','Cat','Tight turns',0xc09bfa,.98,1.28,1],
  ['Scout','Rabbit','Fast cruise',0xffdfeb,1.16,.9,1],
  ['Ollie','Panda','Precise handling',0xfff9eb,.9,1.14,1.13],
  ['Sunny','Duck','Quick all-rounder',0xffce28,1.07,1.08,.92]
]
export const colours=[0xff5b39,0xffb31e,0x22bea6,0x5396fd,0xb47af4,0xff77b3,0xfff4d2,0x233951]
export const difficulties=['Easy','Normal','Hard']
export function pilot(index){
  const fur=crew[index][3],black=0x162539
  return model(add=>{
    add('ball',fur,0,0,0,1.35,1.17,1.17)
    for(const side of [-1,1]){
      if(index!==5){
        const pointed=index===0||index===2
        add(pointed?'cone':'ball',index===4?black:fur,side*.42,index===3?.77:.47,0,.47,index===3?1.16:pointed?.66:.49,.37,0,0,-side*.26)
      }
      if(index===4)add('ball',black,side*.27,.05,-.49,.38,.41,.15)
      add('ball',index===4?0xffffff:black,side*.27,.07,-.55,.126,.17,.12)
    }
    add('ball',index===5?0xff7729:0xffedd5,0,-.14,-.54,.57,.29,.37)
    if(index!==5)add('ball',black,0,-.07,-.74,.17,.13,.11)
    add('drum',0xf3494e,0,-.48,0,.9,.23,.87)
  })
}
export const presets={
  Battery:{resolution:65,range:75,shadows:0,bloom:0,water:false,auto:true},
  Balanced:{resolution:100,range:100,shadows:0,bloom:0,water:true,auto:true},
  High:{resolution:100,range:130,shadows:1024,bloom:14,water:true,auto:false},
  'PC Ultra':{resolution:125,range:165,shadows:2048,bloom:24,water:true,auto:false}
}
export function load(key,fallback){
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
export function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
export const settings={...presets.Balanced,volume:65,fov:58,difficulty:1,pilot:0,paint:0,light:0,...load('islet.options',{})}
export function preferences(panel,apply){
  const draft={...settings}
  function page(tab){
    const buttons=(key,labels)=>`<div class="choices">${labels.map((label,index)=>`<button data-key="${key}" data-index="${index}" class="${draft[key]===index?'sun':''}">${label}</button>`).join('')}</div>`
    const slider=(name,key,min,max,unit='%')=>`<label>${name}<input type="range" min="${min}" max="${max}" value="${draft[key]}" id="${key}"><output>${draft[key]}${unit}</output></label>`
    const check=(name,key)=>`<label>${name}<input type="checkbox" id="${key}" ${draft[key]?'checked':''}></label>`
    const graphics=tab===1
    const body=graphics?`<div class="choices">${Object.keys(presets).map(name=>`<button data-preset="${name}">${name}</button>`).join('')}</div>
      ${slider('Resolution','resolution',50,160)}${slider('View distance','range',65,200)}${slider('Field of view','fov',45,85,'°')}${slider('Bloom','bloom',0,60)}${slider('Sound','volume',0,100)}
      <label>Shadows<select id="shadows">${[0,512,1024,2048,4096].map(value=>`<option ${draft.shadows===value?'selected':''} value="${value}">${value||'Off'}</option>`).join('')}</select></label>
      <div class="choices">${check('Adaptive resolution','auto')}${check('Water effects','water')}</div>${buttons('light',['Route light','Day','Sunset','Moonlight'])}`:
      `${buttons('difficulty',difficulties)}<p>${['Generous targets, relaxed chases and lower speed.','Standard targets, speed and chases.','Tighter targets, faster chases and extra stops on generated trips.'][draft.difficulty]}</p>
      <div class="roster">${buttons('pilot',crew.map(([name,animal,trait])=>`${name} · ${animal}<small>${trait}</small>`))}</div>
      <div class="choices">${colours.map((value,index)=>`<button aria-label="Paint ${index+1}" data-key="paint" data-index="${index}" style="background:#${value.toString(16).padStart(6,'0')};height:2.6em;${index===draft.paint?'outline:3px solid white':''}"></button>`).join('')}</div>`
    panel('options','Garage',graphics?'Graphics & sound':'Choose your crew',`<div id="prefs">${body}</div>`,[['Save',()=>{Object.assign(settings,draft);save('islet.options',settings);apply()}],[graphics?'Crew':'Graphics',()=>page(1-tab)],['Cancel',apply]])
    document.querySelectorAll('#prefs button').forEach(button=>button.onclick=()=>{
      const {key,index,preset}=button.dataset
      if(preset)Object.assign(draft,presets[preset]);else draft[key]=Number(index)
      page(tab)
    })
    document.querySelectorAll('#prefs input,#prefs select').forEach(input=>input.oninput=()=>{
      draft[input.id]=input.type==='checkbox'?input.checked:Number(input.value)
      if(input.type==='range')input.nextElementSibling.textContent=input.value+(input.id==='fov'?'°':'%')
    })
  }
  page(0)
}

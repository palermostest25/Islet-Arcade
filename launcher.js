import {launch as classic} from './game.js'
import {voyage} from './voyage.js'

function launch(mode,arcade){
  if(mode==='reef')voyage(arcade,()=>classic(mode,arcade))
  else classic(mode,arcade)
}

if(EDITION==='arcade'&&/^https?:$/.test(location.protocol)){
  document.head.insertAdjacentHTML('beforeend','<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-192.png"><meta name="theme-color" content="#163856">')
  navigator.serviceWorker?.register('/sw.js').catch(()=>{})
}

const shelf=document.getElementById('shelf'),hub=document.getElementById('hub')
const games={
  rally:['Pocket Rally','ISLAND DRIVING','#76d4ff','#ade478',`<path d="M0 94L121 24 210 106 306 48 400 134V190H0" fill="#21877c"/><path d="M0 132Q200 92 400 133V200H0" fill="#94d766"/><path d="M120 200L302 111 400 179V200" fill="#586379"/><g transform="translate(288,102) rotate(-8)"><rect x="-74" y="-48" width="138" height="95" rx="13" fill="#ff603b"/><path fill="#fff8cf" d="M-74-42H64V1H-74Z"/><path d="M-68-36H-26V-5H-68ZM-19-36H23V-5H-19ZM30-36H58V-5H30Z" fill="#235271"/><rect x="-47" y="-67" width="80" height="22" rx="6" fill="#ffbd27"/><g stroke="#142f4b" stroke-width="12" fill="#ffedbb"><circle cx="-45" cy="44" r="15"/><circle cx="36" cy="44" r="15"/></g></g>`],
  reef:['Reef Runner','SUBMARINE RESCUE','#3ddbd5','#103679',`<path d="M0 185L183 136 261 179 371 139 400 163V200H0" fill="#26467c"/><g fill="none" stroke="#d2ffff" opacity=".74" stroke-width="3"><circle cx="237" cy="36" r="9"/><circle cx="212" cy="17" r="4"/><circle cx="379" cy="57" r="12"/></g><g transform="translate(295,107) rotate(-10)"><path d="M-82 0L-102-32V32Z" fill="#ff6741"/><path d="M-12-44V-68H15" stroke="#153450" stroke-width="12" fill="none"/><ellipse rx="78" ry="51" fill="#ffbc27"/><circle cx="31" r="34" fill="#59defb" stroke="#16364c" stroke-width="10"/><circle cx="40" cy="-11" r="8" fill="white"/><rect x="-78" y="4" width="49" height="14" rx="7" fill="#ff652e"/></g>`],
  sky:['Sky Post','AIR MAIL & STUNTS','#8579dc','#ffb580',`<circle cx="342" cy="49" r="32" fill="#ffe5a0"/><path fill="#fff1cd" d="M0 140Q165 100 197 151Q232 112 290 159Q346 115 400 134V190H0"/><g transform="translate(287 93) rotate(-15)"><ellipse cy="-10" rx="26" ry="27" fill="#325781"/><path d="M-79 6L-97-29H-75L-46-9Q12-29 71-14V17Q31 40-79 6" fill="#ff513d"/><path d="M-7 10L-56 68H-17L35 10" fill="#ffca3e"/><rect x="65" y="-19" width="14" height="40" rx="6" fill="#17314a"/><ellipse cx="85" rx="5" ry="49" fill="#fef0bc"/></g>`],
  tide:['Tide Club','SAILING & FISHING','#28bace','#f8e1a1',`<path d="M0 153L122 59 215 160 400 98V190H0" fill="#379e84"/><path fill="#0a94ae" d="M0 141Q117 123 254 146T420 128V198H0"/><path d="M209 132H370L339 164H243Z" fill="#ff6338"/><path d="M282 129V16" stroke="#203c58" stroke-width="6"/><path d="M290 27L363 121H290Z" fill="#fff9da"/><path d="M272 56V121H214Z" fill="#ffbf26"/><path d="M285 14L325 25 285 36Z" fill="#fe533a"/><path d="M160 173Q250 152 308 172T412 156" stroke="#99f5eb" stroke-width="7" fill="none"/>`]
}
if(EDITION!=='arcade')launch(EDITION,false)
else{
  hub.hidden=false
  for(const [mode,[name,subtitle,top,bottom,art]] of Object.entries(games)){
    const button=document.createElement('button')
    button.innerHTML=`<svg viewBox="0 0 400 190" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${mode}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="400" height="190" fill="url(#${mode})"/>${art}</svg><strong>${name.replace(' ','<br>')}<small>${subtitle}</small></strong>`
    button.onclick=()=>{hub.hidden=true;launch(mode,true)};shelf.append(button)
  }
}

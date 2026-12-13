const {sin,cos,PI,hypot}=Math

function dial(id,label,max){
  const ticks=Array.from({length:31},(_,index)=>{
    const rotation=index*8-120,angle=rotation*PI/180,value=Math.round(index*max/30)
    const scale=index%5===0?`<text x="${sin(angle)*28}" y="${-cos(angle)*28+2}">${value}</text>`:''
    return `<path transform="rotate(${rotation})" d="M0 -40v${index%5===0?7:3}" stroke="#203342"/>${scale}`
  }).join('')
  return `<g transform="translate(${id==='depth'?-144:144},23)"><circle r="56" fill="url(#bronze)"/><circle r="50" fill="#051a26"/><circle r="45" fill="url(#dial)"/><g fill="#1a3245" text-anchor="middle" font-size="6.5">${ticks}<text y="22" font-size="5.5" letter-spacing="1">${label}</text></g><path id="needle-${id}" d="M0 -37L2.2 9H-2.2Z" fill="#ba3828"/><circle r="4" fill="#203143"/></g>`
}

export function helmsman(hud){
  const frame=document.createElement('div');frame.id='bridge';frame.hidden=true
  frame.innerHTML=`<svg viewBox="-240 -110 480 202" aria-hidden="true">
  <defs>
  <linearGradient id="bronze" x2=".24" y2="1"><stop stop-color="#fff3cc"/><stop offset=".22" stop-color="#ac6225"/><stop offset=".56" stop-color="#eabf76"/><stop offset="1" stop-color="#582e19"/></linearGradient>
  <linearGradient id="console" x2="0" y2="1"><stop stop-color="#415362"/><stop offset=".22" stop-color="#132839"/><stop offset="1" stop-color="#020d15"/></linearGradient>
  <radialGradient id="dial"><stop stop-color="#fffadd"/><stop offset=".8" stop-color="#f4d7a6"/><stop offset="1" stop-color="#9a7645"/></radialGradient>
  <radialGradient id="ping-glass"><stop stop-color="#115d57"/><stop offset="1" stop-color="#061e25"/></radialGradient>
  <clipPath id="range"><circle r="76"/></clipPath></defs>
  <path d="M-240 100L-213 -6Q-195 -56 -108 -43L-62 -65H62L108 -43Q195 -56 213 -6L240 100Z" fill="url(#console)" stroke="#07141d" stroke-width="6"/>
  ${dial('depth','DEPTH · M',180)}${dial('speed','SPEED · KN',60)}
  <circle r="94" fill="url(#console)" stroke="#091926" stroke-width="5"/><circle r="84" stroke="url(#bronze)" stroke-width="7" fill="url(#ping-glass)"/>
  <g clip-path="url(#range)"><g fill="none" stroke="#98ffe4" opacity=".32"><circle r="76"/><circle r="51"/><circle r="25"/><path d="M-76 0H76M0 -76V76"/></g>
  <g id="contacts"></g><path id="sweep" d="M0 0L-31 -72L0 -78Z" fill="#6efacf" opacity=".13"/><path id="scan" d="M0 0V-77" stroke="#87ffdf" stroke-width="1.5"/><path d="M0 -6L4 4L0 2L-4 4Z" fill="white"/></g>
  <text x="0" y="64" font-size="7" text-anchor="middle" letter-spacing="1" fill="#9fffe3">150 M</text></svg>`
  hud.prepend(frame)
  const get=id=>frame.querySelector('#'+id),rotate=(id,value)=>get(id).setAttribute('transform',`rotate(${value})`)
  let stamp=-1
  function update(time,pos,heading,speed,obstacles,goal,calf){
    if(frame.hidden||time-stamp<.066)return
    stamp=time;rotate('needle-depth',-120+Math.max(0,-pos.y)*240/180);rotate('needle-speed',-120+Math.abs(speed)*1.94*4)
    rotate('scan',time*88);rotate('sweep',time*88)
    const blips=[]
    function contact(xx,zz,radius,color,edge){
      const dx=xx-pos.x,dz=zz-pos.z,length=hypot(dx,dz)
      if(length>150+radius&&!edge)return
      const scale=edge?Math.min(.5,70/Math.max(length,1)):.5
      const left=(dx*cos(heading)+dz*sin(heading))*scale,top=(-dx*sin(heading)+dz*cos(heading))*scale
      blips.push(`<circle cx="${left.toFixed(1)}" cy="${top.toFixed(1)}" r="${radius*.5}" fill="${color}"/>`)
    }
    for(const [xx,zz,radius,top] of obstacles)if(pos.y<top+2)contact(xx,zz,radius,'#419583',false)
    if(calf)contact(calf.x,calf.z,6,'#ffa4f2',true)
    if(goal)contact(goal.x,goal.z,9,'#ffcc72',true)
    get('contacts').innerHTML=blips.join('')
  }
  return {frame,update}
}

export const pad={steer:0,power:0,look:0,tilt:0,rise:0,dive:0}
let held=[],direction='',repeat=0,connected=false
let nativePad
window.isletPad=(mask,axes)=>{
  if(mask===null){nativePad=null;return}
  const hat=[-axes[7],axes[7],-axes[6],axes[6]]
  const buttons=Array.from({length:16},(_,index)=>{
    const analog=index===6||index===7?axes[index-2]:0
    const value=analog>0?analog:Number(Boolean(mask&1<<index)||hat[index-12]>.5)
    return {value,pressed:value>.5}
  })
  nativePad={axes,buttons}
}
const axis=value=>Math.abs(value)>.16?Math.sign(value)*(Math.abs(value)-.16)/.84:0
const mode=active=>document.body.classList.toggle('gamepad',active)
addEventListener('pointerdown',()=>mode(false))
addEventListener('keydown',()=>mode(false))

function navigate(move,accept,back){
  const items=[...document.querySelectorAll('section:not([hidden]) :is(button,input,select):enabled')].filter(item=>item.getClientRects().length)
  if(!items.length)return
  const current=items.includes(document.activeElement)?document.activeElement:items.find(item=>item.id!=='arcade')
  if(!current)return
  if(back){
    const exit=items.find(item=>/^(Resume|Back|Cancel|Return|Close|Home|‹ Arcade)$/.test(item.textContent))
    exit?.click();return
  }
  current.focus({preventScroll:true})
  if(accept){current.click();return}
  if(!move)return
  const horizontal=move==='left'||move==='right',sign=move==='right'||move==='down'?1:-1
  if(horizontal&&(current.type==='range'||current.tagName==='SELECT')){
    if(current.type==='range')current.stepUp(sign)
    else current.selectedIndex=Math.max(0,Math.min(current.length-1,current.selectedIndex+sign))
    current.dispatchEvent(new Event('input'));return
  }
  const center=item=>{const rect=item.getBoundingClientRect();return [rect.left+rect.width/2,rect.top+rect.height/2]}
  const [left,top]=center(current)
  let target=current,best=Infinity
  for(const item of items){
    const [xx,yy]=center(item),along=sign*(horizontal?xx-left:yy-top),across=Math.abs(horizontal?yy-top:xx-left)
    const cost=along+across*2.2
    if(along>5&&cost<best){best=cost;target=item}
  }
  target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})
}

function poll(now){
  requestAnimationFrame(poll)
  let device=nativePad
  if(!device)try{device=[...navigator.getGamepads?.()??[]].find(item=>item?.connected!==false&&item?.buttons.length>=10)}catch{return}
  if(!device&&!connected)return
  const buttons=device?.buttons??[],axes=device?.axes??[],down=index=>!!buttons[index]?.pressed,hit=index=>down(index)&&!held[index]
  Object.assign(pad,{steer:axis(axes[0]),power:(buttons[7]?.value||0)-(buttons[6]?.value||0)-axis(axes[1]),look:axis(axes[2]),tilt:axis(axes[3]),rise:+down(5),dive:+down(4)})
  const move=down(12)||axes[1]<-.55?'up':down(13)||axes[1]>.55?'down':down(14)||axes[0]<-.55?'left':down(15)||axes[0]>.55?'right':''
  if(!device)mode(false)
  else if(!connected||move||buttons.some(button=>button.pressed)||pad.steer||pad.look)mode(true)
  if(!document.hidden&&document.hasFocus()){
    if(!document.getElementById('hud').hidden){
      if(!device||hit(9))pad.pause?.()
      else if(hit(0))pad.act?.()
      else if(hit(3))pad.chart?.()
      else if(hit(2))pad.ping?.()
      else if(hit(1))pad.camera?.()
      else if(hit(11))pad.view?.()
    }else if(device&&document.body.classList.contains('gamepad')){
      const step=move&&(move!==direction||now>repeat)
      if(step)repeat=now+(move===direction?130:360)
      navigate(step?move:'',hit(0),hit(1)||hit(9))
    }
  }
  direction=move;connected=!!device;held=buttons.map(button=>button.pressed)
}
requestAnimationFrame(poll)

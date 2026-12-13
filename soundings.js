import * as THREE from 'three'
import {model} from './art.js'
import {settings,colours} from './crew.js'
import {bathyscaphe} from './bathyscaphe.js'
import {headlands,beacon} from './coastal.js'
import {cetacean,ribbonGarden,propWash} from './marine.js'

const {sin,cos,PI}=Math
const vector=(...values)=>new THREE.Vector3(...values)
export const stations={
  lamp:['Needle Light',0,0,-65],wreck:['The Kestrel',-110,-33,-12],
  relay:['Cable House',84,0,25],organ:['The Organ',135,-31,-100],
  gate:['Listening Lock',10,-36,-175],nursery:['Quiet Sound',-130,-7,-202],
  garden:['Glass Garden',-165,-29,-122],bones:['Whalefall',38,-40,114],
  camp:['Weather Camp',173,0,99]
}
export const points=Object.fromEntries(Object.entries(stations).map(([key,[name,...coords]])=>[key,vector(...coords)]))
export const floor=(xx,zz)=>-46+3*sin(xx*.07)+3*cos(zz*.08)+2*sin(xx*.13+zz*.05)
const noise=`float hash(vec2 grid){vec3 walk=fract(grid.xyx*.1031);walk+=dot(walk,walk.yzx+33.33);return fract((walk.x+walk.y)*walk.z);}
float noise(vec2 uv){vec2 cell=floor(uv),blend=fract(uv);blend=blend*blend*(3.-2.*blend);
return mix(mix(hash(cell),hash(cell+vec2(1,0)),blend.x),mix(hash(cell+vec2(0,1)),hash(cell+1.),blend.x),blend.y);}`
const sky=`uniform float night,day;
vec3 horizon(){return mix(mix(vec3(1.,.65,.49),vec3(.8,.92,.95),day),vec3(.29,.28,.49),night);}
vec3 sky(vec3 ray){
  float height=max(.0,ray.y),gap=length(ray-sun);
  vec3 middle=mix(mix(vec3(.28,.53,.71),vec3(.21,.68,.85),day),vec3(.062,.14,.31),night);
  vec3 col=mix(horizon(),middle,smoothstep(.015,.42,height));
  col=mix(col,mix(vec3(.035,.21,.45),vec3(.012,.027,.13),night),smoothstep(.34,.93,height));
  vec3 light=mix(vec3(1.,.57,.2),vec3(.43,.66,1.),night);
  col+=light*(.47*exp(-3.7*gap)+.82*exp(-17.*gap));
  vec2 stars=ray.xz/(height+.4)*148.;
  col+=night*step(.995,hash(floor(stars)))*(1.-smoothstep(.0,.21,length(fract(stars)-.5)));
  col=mix(col,vec3(1.,1.,.87),1.-smoothstep(.046,.048,gap));
  vec2 cloud=ray.xz/(height+.088)*vec2(1.42,2.2)+vec2(.019,-.006)*time;
  float bank=noise(cloud)+.45*noise(cloud*2.53+.016*time)+.19*noise(cloud*6.4);
  if(detail>.5)bank+=.09*noise(cloud*15.7-time*.035)+.04*noise(cloud*32.);
  float base=.82+.13*night+.14*exp(-9.*gap);
  vec3 shade=mix(mix(vec3(.64,.46,.56),vec3(.64,.79,.9),day),vec3(.14,.15,.34),night);
  vec3 edge=mix(mix(vec3(1.,.81,.61),vec3(1.),day),vec3(.55,.49,.7),night);
  vec3 mist=mix(edge,shade,smoothstep(base,base+.31,bank-.14*height));
  mist+=light*.47*exp(-4.*gap);
  return mix(col,mist,smoothstep(base-.075,base+.06,bank)*smoothstep(.01,.105,height)*.94);
}`

export function soundings(scene,camera){
  let seed=517
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const put=(object,xx=0,yy=0,zz=0,parent=scene)=>{object.position.set(xx,yy,zz);parent.add(object);return object}
  const build=(draw,...coords)=>put(model(draw),...coords)
  const islands=[[-19,-96,25,18],[49,-121,15,23],[108,24,13,10],[-162,30,23,19],[-182,-248,32,27],[197,115,19,16],[181,-156,31,38],[-53,153,28,19]]
  const sun=vector(.18,.18,-1).normalize(),uniforms={time:{value:0},sun:{value:sun},submerged:{value:0},detail:{value:+settings.water},boat:{value:vector()},
    night:{value:0},day:{value:+(settings.light===1)},land:{value:islands.map(coords=>new THREE.Vector4(...coords))}}
  function painted(geometry,fragment,offset=''){
    const shared=`varying vec3 world;uniform float time;${offset?'varying vec4 waves;':''}`
    return put(new THREE.Mesh(geometry,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms,
      vertexShader:`${shared}uniform vec4 land[8];void main(){world=(modelMatrix*vec4(position,1.)).xyz;${offset}gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader:`${shared}uniform float submerged,detail;uniform vec3 sun,boat;${noise}${sky}void main(){vec3 ray=normalize(world-cameraPosition);${fragment}}`})))
  }
  const dome=painted(new THREE.SphereGeometry(795,36,20),`
    vec3 deep=mix(vec3(.012,.085,.19),vec3(.036,.45,.54),smoothstep(-.68,.76,ray.y));
    gl_FragColor=vec4(submerged>.5?deep:sky(ray),1.);`)
  dome.material.side=THREE.BackSide;dome.renderOrder=2
  const divisions=settings.water?132:84
  const sea=painted(new THREE.PlaneGeometry(2,2,divisions,divisions).rotateX(-PI/2),`
    float dist=length(world-cameraPosition);
    vec2 uv=world.xz*vec2(.48,1.19);
    float rolls=noise(uv+vec2(time*.36,-time*.7))-.5;
    float chop=noise(uv*2.7+time*.84)-.5;
    if(detail>.5)chop+=.51*(noise(uv*6.4-time*1.39)-.5);
    float ripple=rolls+.58*chop;
    if(submerged>.5){
      float pool=smoothstep(.49,.83,ray.y+.24*ripple);
      vec3 ceiling=mix(vec3(.018,.21,.32),vec3(.44,.92,.87),pool);
      ceiling+=vec3(.38,.38,.24)*smoothstep(.81,1.,ray.y+.22*ripple);
      gl_FragColor=vec4(mix(ceiling,vec3(.02,.27,.36),smoothstep(40.,125.,dist)),1.);return;
    }
    vec3 slope=normalize(vec3(waves.x+.11*chop,1.,waves.y+.21*ripple));
    vec3 refl=reflect(ray,slope);float rim=pow(1.-clamp(dot(-ray,slope),0.,1.),3.);
    float shoal=1.-smoothstep(.0,15.,waves.z+3.*ripple);
    vec3 ocean=mix(vec3(.012,.22,.32),vec3(.03,.58,.59),clamp(.42+world.y+.45*ripple,0.,1.));
    ocean=mix(ocean,vec3(.16,.76,.69),shoal*.65);
    ocean*=mix(vec3(1.),vec3(.29,.37,.53),night);
    vec3 reflected=mix(horizon(),mix(vec3(.13,.52,.73),vec3(.08,.14,.32),night),smoothstep(.0,.52,refl.y));
    float shadow=smoothstep(.04,.76,waves.w+.56*ripple);
    reflected=mix(reflected,vec3(.018,.14,.21),shadow);
    ocean=mix(ocean,reflected,.13+.73*rim);
    float glint=max(dot(refl,sun),0.);
    ocean+=mix(vec3(1.,.61,.26),vec3(.44,.77,1.),night)*(pow(glint,38.)*.46+pow(glint,580.)*2.)*(1.-shadow);
    float local=length(world.xz-boat.xz);
    float foam=(1.-smoothstep(.04,.56,abs(local-2.41-ripple*.8)))*smoothstep(-1.2,0.,boat.y);
    float wash=waves.z+1.7*ripple+sin(time*1.74+waves.z*1.36);
    foam+=1.-smoothstep(.4,3.2,wash);
    foam+=smoothstep(.66,.89,ripple+world.y*.81);
    ocean=mix(ocean,vec3(.82,1.,.95),clamp(foam*(.51+ripple)*detail,0.,.92)*(1.-night*.46));
    ocean=mix(ocean,horizon(),smoothstep(110.,470.,dist));
    float window=smoothstep(-.2,1.25,-boat.y)*(1.-smoothstep(3.,9.,local));
    gl_FragColor=vec4(ocean,1.-window*.67);`, `
    vec2 grid=position.xz;
    world.xz=cameraPosition.xz+grid*(40.+grid*grid*550.);
    vec2 phase=vec2(dot(world.xz,vec2(.26,.31))+time*1.46,dot(world.xz,vec2(-.13,.52))-time*1.21);
    float fade=1.-smoothstep(39.,145.,length(world.xz-cameraPosition.xz));
    world.y+=dot(sin(phase),vec2(.22,.14))*fade;
    waves.xy=-(cos(phase.x)*vec2(.057,.068)+cos(phase.y)*vec2(-.018,.073))*fade;
    waves.zw=vec2(300.,0.);
    if(cameraPosition.y>0.){
    vec2 sight=world.xz-cameraPosition.xz;
    float reach=max(length(sight),.01);sight/=reach;
    for(int index=0;index<8;index++){
      vec4 island=land[index];vec2 delta=island.xy-world.xz;
      waves.z=min(waves.z,length(delta)-island.z*.93);
      float along=dot(delta,sight),across=abs(dot(delta,vec2(-sight.y,sight.x)));
      float height=along*cameraPosition.y/reach;
      float cover=1.-smoothstep(.48,1.08,across/island.z+height/(island.w+6.)*.76);
      waves.w=max(waves.w,step(0.,along)*cover);
    }}`)
  sea.frustumCulled=false;sea.renderOrder=1;sea.material.forceSinglePass=true
  const shafts=painted(new THREE.SphereGeometry(32,24,16),`
    vec2 coord=(world.xz+world.y*vec2(-.18,.39))*vec2(.26,.087);
    float width=noise(coord+time*.055)+.44*noise(coord*3.7-time*.065);
    float glow=smoothstep(.72,1.32,width)*(.058+.17*smoothstep(-.42,.65,ray.y));
    gl_FragColor=vec4(.31,.86,.89,glow);`)
  Object.assign(shafts.material,{transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending})
  const bed=new THREE.PlaneGeometry(700,700,145,145).rotateX(-PI/2),vertices=bed.attributes.position
  for(let index=0;index<vertices.count;index++)vertices.setY(index,floor(vertices.getX(index),vertices.getZ(index)))
  const sand=painted(bed,`vec2 uv=world.xz*.32;float ripple=noise(uv*.6)+noise(uv*2.1)*.25;
    float ridges=sin(world.z*3.3+world.x*.69+6.*ripple);
    vec3 col=mix(vec3(.024,.19,.27),vec3(.49,.71,.58),ripple*.78+.051*ridges);
    if(detail>.5){
      vec2 cell=uv+.4*vec2(sin(uv.y*2.3+time*.49),cos(uv.x*1.9-time*.41));
      float web=abs(noise(cell+time*.14)-noise(cell.yx*.89-time*.12));
      col+=vec3(.25,.44,.36)*(.51+.43*sin(world.x*.37+time*.56))*(1.-smoothstep(.0,.083,web));
    }
    col*=1.-.53*exp(-.07*dot(world.xz-boat.xz,world.xz-boat.xz))*(1.-smoothstep(0.,20.,boat.y-world.y));
    gl_FragColor=vec4(mix(col,vec3(.02,.25,.34),smoothstep(8.,75.,distance(cameraPosition,world))),1.);`)
  const fill=put(new THREE.HemisphereLight(0xfff5df,0x7696ae,1.75)),key=put(new THREE.DirectionalLight(0xffd4a2,2.35),-50,80,28)
  scene.fog=new THREE.FogExp2(0xffc19e,.005)
  const slate=0x37495b,cream=0xffebc3,red=0xe95335,brass=0xffad36,ink=0x102a3b,glass=0x6bebe7
  const cliffs=put(headlands(islands,random))
  const coast=build(add=>{
    for(const [xx,zz,radius,height] of islands)for(let index=0;index<40;index++){
      const angle=index*2.4,range=radius*(.85+random()*.12),width=1+random()*radius*.23
      add('rock',[0x4e4551,0x77656a,0x364456][index%3],xx+range*cos(angle),-.52,zz+range*sin(angle),width,width*(.72+random()*height*.036),width*1.4,random()*.6,-angle)
    }
    add('drum',slate,-12,15,-93,10,10,10)
    for(let band=0;band<7;band++){
      const width=8-band*.52
      add('drum',band%2?red:cream,-12,21+band*3.3,-93,width,3.36,width)
      if(!(band%2))add('block',ink,-12,21+band*3.3,-93+width*.49,.95,1.75,.22)
    }
    add('hoop',ink,-12,43.7,-93,4,4,3,PI/2)
    for(let post=0;post<16;post++)add('drum',ink,-12+4*cos(post*PI/8),43,-93+4*sin(post*PI/8),.14,1.5,.14)
    for(const high of [42,47])add('drum',ink,-12,high,-93,8,.8,8)
    add('drum',brass,-12,44,-93,4.7,6,4.7);add('cone',red,-12,49,-93,9,4,9)
    add('drum',ink,-12,52,-93,.3,5,.3)
    for(let index=0;index<10;index++)add('drum',ink,-12+3*cos(index*.628),44,-93+3*sin(index*.628),.25,5,.25)
    for(const [xx,zz] of [[0,-69],[84,21],[173,95]]){
      for(const side of [-1,1])for(const end of [-1,1])add('drum',slate,xx+side*4,-21,zz+end*3,.69,49,.69)
      for(let plank=-7;plank<=7;plank++)add('block',plank%2?0x925538:0xad724a,xx+plank*.74,2,zz,.72,.8,9)
      add('block',red,xx,4.5,zz-1,7,4,5)
      add('block',ink,xx,4.04,zz+1.59,1.46,3.22,.2)
      add('block',cream,xx-2.6,7.35,zz-2,.8,3,.8)
      add('block',slate,xx-2.6,8.9,zz-2,1,.33,1)
      for(const side of [-1,1]){
        add('block',ink,xx+side*2,7,zz-1,4.8,.55,6,0,0,-side*.42)
        add('block',cream,xx+side*2,5,zz+1.58,1.9,1.8,.2)
        add('block',brass,xx+side*2,5,zz+1.71,1.55,1.46,.1)
        add('block',ink,xx+side*2,5,zz+1.79,.12,1.46,.1)
        add('block',cream,xx+side*3.46,4.5,zz+1.51,.24,4.1,.3)
        add('hoop',red,xx+side*4,1.65,zz+4.58,.82,.82,2)
        add('drum',ink,xx+side*4,2.81,zz+3,.76,.24,.76)
      }
      add('drum',ink,xx+4,8,zz,.21,13,.21);add('block',brass,xx+5.5,13,zz,3,1.5,.2)
    }
  })
  const lamp=put(new THREE.Mesh(new THREE.SphereGeometry(2.69),new THREE.MeshBasicMaterial({color:0xfff5ac})),-12,44.6,-93)
  const beam=put(beacon(),-12,44.6,-93)
  const below=build(add=>{
    for(let index=0;index<1050;index++){
      const xx=random()*480-240,zz=random()*430-260,yy=floor(xx,zz),size=1+random()*5
      add('rock',index%2?0x227477:0x284b69,xx,yy,zz,size*1.7,size,size*1.36,0,index)
      if(index%5===0){
        for(let tier=0;tier<4;tier++){
          const spread=size*(1.28-tier*.21)
          add('rock',tier%2?0xf79644:0xe35358,xx+sin(tier)*.65,yy+size*(.4+tier*.15),zz+cos(tier)*.69,spread,.72,spread,.1,tier)
        }
      }else if(index%3){
        const kelp=index%2,tint=kelp?0x48b599:index%4?0xf57277:0xbc72dc
        for(let arm=-1;arm<2;arm++){
          const reach=size*(kelp?2.4:1.25)*(.8+random()*.44)
          add('rock',tint,xx+arm*.65,yy+reach*.65,zz,.68,reach,.46,.15*cos(index),0,-arm*.32)
          if(!kelp)for(const side of [-1,1])add('rock',0xffb293,xx+arm*(.65+reach*.1)+side*.49,yy+reach*.96,zz,.36,reach*.58,.39,0,0,-side*.53)
        }
      }
    }
    for(const [name,point] of Object.entries(points)){
      if(point.y===0)continue
      const {x:xx,y:yy,z:zz}=point
      add('drum',slate,xx,yy-9,zz,2.6,14,2.6);add('drum',brass,xx,yy-2,zz,3,1,3)
      add('hoop',glass,xx,yy,zz,2,2,2)
      if(name==='bones')for(let rib=0;rib<11;rib++)add('hoop',cream,xx,yy-3,zz-rib*1.6,6-rib*.27,7-rib*.3,4)
      if(name==='garden')for(let stem=0;stem<54;stem++)add('rock',stem%2?glass:0xdb7cff,xx+sin(stem)*11,yy-7,zz+cos(stem)*11,2,random()*18,2,.23,0,cos(stem)*.3)
      if(name==='organ')for(let pipe=-4;pipe<=4;pipe++){
        add('drum',brass,xx+pipe*3,yy-6,zz-6,2.6,17+pipe*2,2.6)
        add('drum',ink,xx+pipe*3,yy+2.6+pipe,zz-6,1.94,.25,1.94)
      }
    }
    for(const side of [-1,1])add('block',slate,10+side*10,-33,-180,8,28,14)
    add('block',slate,10,-21,-180,28,5,14)
    for(let index=0;index<17;index++)add('rock',0x23475d,10+cos(index*.196)*25,-45+sin(index*.196)*30,-185,15,15,14)
  })
  const wreck=build(add=>{
    for(let plank=0;plank<6;plank++){
      add('ball',plank<2?0x663b38:plank===5?0xb47443:0x253651,0,plank*.89,0,30+plank*1.54,2.7,7+plank*.96)
    }
    add('block',0xd5ad87,2,7,0,11,4,7.4);add('block',slate,2,9.16,0,12,.51,8.2)
    add('drum',0xa94734,5,11,0,2.7,5,2.7);add('drum',ink,5,13.3,0,2.91,.88,2.91)
    for(const side of [-1,1]){
      for(let port=0;port<5;port++)add('block',ink,-2+port*2,7.4,side*3.72,1.54,1.6,.25)
      for(let rail=-6;rail<=6;rail++){
        const depth=5.2-.041*rail*rail
        add('drum',0xb58050,rail*2,6,side*depth,.15,1.95,.15)
        add('block',0xc69569,rail*2,7,side*depth,2.13,.13,.14,0,side*rail*.041)
      }
      add('block',ink,-10.5,13,side*1.7,.12,17,.12,side*.21,0,.38)
    }
    add('drum',0x916148,-7,13,0,.68,19,.68,0,0,.12)
    add('block',cream,-7.6,18,0,12,.44,.45,0,0,.12)
    for(let strand=0;strand<21;strand++)add('rock',0x4d9982,-3+random()*10,8-random(),4,.35,random()*5,.36,0,0,.21)
  },-112,-41,-22)
  wreck.rotation.set(.1,.2,-.19)
  const bars=build(add=>{for(let index=-2;index<=2;index++)add('drum',brass,index*2.5,0,0,.69,20,.69)},10,-34,-180)
  const gauges=[-1,0,1].map(offset=>build(add=>{
    add('hoop',brass,0,0,0,1.8,1.8,3);add('block',cream,0,.76,0,.19,1.6,.21)
    add('drum',red,0,0,0,.62,.4,.62,PI/2)
  },10+offset*5,-29,-172))
  const cell=build(add=>{add('drum',brass,0,0,0,2,3,2);for(const side of [-1,1])add('drum',ink,0,side*1.4,0,2.2,.42,2.2)},-110,-33,-12)
  const cable=put(new THREE.Line(new THREE.BufferGeometry().setFromPoints([vector(),vector()]),new THREE.LineBasicMaterial({color:0xffe694})))
  const {animal:whale,phase}=cetacean();put(whale,10,-33,-186)
  const kelp=ribbonGarden(scene,random,[[-109,-15],[36,-45],[78,21],[-117,-208],[130,-108],[-160,-125]],floor)
  whale.scale.setScalar(.68)
  const mother=whale.clone();mother.scale.setScalar(1.65);put(mother,-139,-7,-210)
  const fish=build(add=>{for(let index=0;index<27;index++){
    const xx=random()*14,yy=random()*6,zz=random()*10
    add('rock',index%2?brass:glass,xx,yy,zz,1.8,.83,.4);add('cone',red,xx-.94,yy,zz,.87,.7,.32,0,0,-PI/2)
  }})
  const schools=Array.from({length:12},()=>put(fish.clone()))
  const shoals=[fish,...schools]
  const manta=build(add=>{
    add('ball',0x173952,0,0,0,3.4,.93,4.6);add('ball',0xc2fff5,0,-.23,-.21,3.2,.66,4.2)
    add('cone',ink,0,0,4,.31,6,.31,PI/2)
    for(const side of [-1,1]){
      add('ball',slate,side*1.1,0,-2,.56,.55,2.3,0,-side*.3);add('ball',glass,side*1.25,.18,-1.12,.18,.17,.19)
    }
  })
  const fins=[-1,1].map(side=>build(add=>{
    add('rock',0x21465e,side*1.7,0,.21,6,.47,3.6,0,-side*.37)
    for(let dot=0;dot<5;dot++)add('ball',0xb9ffff,side*(.9+dot*.45),.19,dot*.15-.48,.21,.12,.19)
  },0,0,0,manta))
  const jellies=build(add=>{
    for(let index=0;index<15;index++){
      const xx=sin(index*1.57)*index*.65,zz=cos(index*1.57)*index*.65,yy=sin(index*4)*3
      add('ball',index%2?0xff8abd:0xcb90ff,xx,yy,zz,2.4,1.72,2.4)
      add('drum',0xffdad1,xx,yy-.38,zz,2.46,.22,2.46)
      for(let arm=0;arm<6;arm++)add('rock',0xfeb4e6,xx+.72*cos(arm),yy-1.7,zz+.72*sin(arm),.17,3.3+.6*sin(arm),.17,.19*sin(arm))
    }
  })
  jellies.material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.76})
  const birds=build(add=>{for(let index=0;index<17;index++)for(const side of [-1,1])add('rock',cream,sin(index*7)*21+side,cos(index)*4,index*2,2.6,.21,.72,0,0,side*.29)})
  const {sub,rotor}=bathyscaphe(colours[settings.paint]);scene.add(sub)
  const wash=propWash(sub)
  if(settings.shadows){
    key.castShadow=true;key.shadow.mapSize.setScalar(settings.shadows)
    Object.assign(key.shadow.camera,{left:-58,right:58,top:58,bottom:-58,near:1,far:225});key.shadow.camera.updateProjectionMatrix()
    key.shadow.normalBias=.13;scene.add(key.target)
    for(const group of [coast,cliffs,sub,below,wreck,whale,mother])group.traverse(mesh=>{if(mesh.isMesh)mesh.castShadow=mesh.receiveShadow=true})
  }
  const light=put(new THREE.PointLight(0x86ffff,100,24),0,0,-4,sub)
  const wake=build(add=>{for(let index=0;index<90;index++){
    const range=random()*11
    add('rock',0xd1fffa,(index%2?1:-1)*(1.6+range*.39+random()),random()*.39,range+1,.38+random(),.17,1.4)
  }},0,0,0,sub)
  const dust=new Float32Array(3600)
  for(let index=0;index<dust.length;index++)dust[index]=random()*95-47.5
  const particles=put(new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(dust,3)),new THREE.PointsMaterial({color:0xb8fff3,size:.096,transparent:true,opacity:.57})))
  const pulse=put(new THREE.Mesh(new THREE.SphereGeometry(1,32,18),new THREE.MeshBasicMaterial({wireframe:true,transparent:true,depthWrite:false,color:0x75fff4})))
  const dusk=new THREE.Color(0x4a477d),moon=new THREE.Color(0x91beff),twilight=new THREE.Color(0x7283d7)
  let pingTime=-10,lastTime
  function ping(time){pingTime=time;pulse.position.copy(sub.position)}
  function animate(time,speed,state){
    const under=camera.position.y<0,position=sub.position
    const target=settings.light===3?1:settings.light?0:state.home ? .94:state.tuned ? .68:state.power ? .32:0
    uniforms.night.value+=(target-uniforms.night.value)*(lastTime===undefined?1:1-Math.exp(-Math.max(0,time-lastTime)*.48))
    lastTime=time
    const night=uniforms.night.value,day=uniforms.day.value
    sun.set(.18,.18+day*.33+night*.092,-1).normalize()
    uniforms.time.value=time;uniforms.submerged.value=+under;uniforms.boat.value.copy(position);dome.position.copy(camera.position)
    sea.material.transparent=!under&&position.y<0
    sea.renderOrder=sea.material.transparent?-1:1
    if(settings.shadows){key.position.set(position.x-50,position.y+80,position.z+28);key.target.position.copy(position)}
    shafts.visible=under&&settings.water;shafts.position.copy(camera.position)
    scene.fog.color.set(under?0x064457:day?0xccebf2:0xffaa80);scene.fog.density=(under?.023:.00355)*100/settings.range
    fill.color.set(under?0x64e8ff:0xfff5df);key.color.set(under?0x9de4ff:day?0xfff6dd:0xffd4a2)
    if(!under){scene.fog.color.lerp(dusk,night);fill.color.lerp(twilight,night);key.color.lerp(moon,night)}
    key.intensity=under?2.35:2.35-night*1.15
    sand.visible=below.visible=wreck.visible=particles.visible=light.visible=fish.visible=under
    particles.position.copy(position);particles.position.y+=sin(time*.5)*2
    birds.position.set(-30+sin(time*.15)*49,22+sin(time*.7)*3,-77+cos(time*.15)*45)
    manta.position.set(-108+cos(time*.22)*24,-19+sin(time*.46)*5,-22+sin(time*.22)*24);manta.rotation.y=PI-time*.22
    fins.forEach((fin,index)=>fin.rotation.z=(index?1:-1)*.37*sin(time*2.16))
    jellies.position.set(-159+sin(time*.24)*6,-15+sin(time*.47)*3,-121+cos(time*.24)*6)
    for(const [index,school] of shoals.entries()){
      const angle=time*.21+index
      school.visible=under;school.position.set(100*sin(index*2.4)+32*sin(angle),-17+sin(index*4)*11+sin(time+index),-18*index+30*cos(angle));school.rotation.y=angle
    }
    rotor.rotation.z=time*(1.3+Math.abs(speed)*1.8);kelp(time,under);wash(time,speed);phase.value=time*1.83
    wake.visible=position.y>-.85&&Math.abs(speed)>2;wake.position.y=-position.y+.12;wake.scale.z=.5+Math.abs(speed)/32
    lamp.visible=beam.visible=!!state.power&&!under;beam.rotation.y=time*.63
    bars.position.y=state.open?-12:-34
    gauges.forEach((gauge,index)=>gauge.rotation.z=-(state.pressure??[3,1,3])[index]*PI*.5)
    cell.visible=!state.power;cable.visible=!!state.tow
    if(state.tow){
      cell.position.copy(position).add(vector(0,-1,7).applyQuaternion(sub.quaternion))
      cable.geometry.setFromPoints([position,cell.position]);cable.frustumCulled=false
    }else cell.position.copy(points.wreck)
    mother.position.x=-137+sin(time*.13)*13;mother.position.z=-215+cos(time*.13)*13;mother.rotation.y=-time*.13-PI/2
    const age=time-pingTime;pulse.visible=age<1.65;pulse.scale.setScalar(.1+age*34);pulse.material.opacity=.24*(1-age/1.65)
  }
  const wildlife=[['Needle gulls','Above the lighthouse',birds,125],['Lantern shoal','Under the shipping lanes',fish,40],['Inkwing ray','Circling the Kestrel',manta,39],['Rose bells','Above Glass Garden',jellies,36],['Sound whale','In Quiet Sound',mother,48],['Young whale','After the lock opens',whale,32]]
  return {sub,whale,animate,ping,islands,wildlife,rotor,wake,wash}
}

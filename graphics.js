import * as THREE from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'

const vertexShader=`varying vec3 place;
void main(){
  vec4 point=modelMatrix*vec4(position,1.);
  place=point.xyz;
  gl_Position=projectionMatrix*viewMatrix*point;
}`
const common=`varying vec3 place;
uniform vec3 horizon,zenith,sun,light;
uniform float time,night,haze;
float hash(vec2 point){return fract(sin(dot(point,vec2(41.31,97.54)))*43175.23);}
float noise(vec2 point){
  vec2 cell=floor(point),part=fract(point);part=part*part*(3.-2.*part);
  return mix(mix(hash(cell),hash(cell+vec2(1.,0.)),part.x),mix(hash(cell+vec2(0.,1.)),hash(cell+1.),part.x),part.y);
}
vec3 sky(vec3 ray){
  float facing=max(dot(ray,sun),0.);
  vec3 tint=mix(horizon,zenith,pow(clamp(ray.y*1.3,0.,1.),.55));
  return tint+light*(pow(facing,14.)*.26+pow(facing,350.)*.65+smoothstep(.9982,.9986,facing)*2.);
}`
const skyShader=common+`
void main(){
  vec3 ray=normalize(place-cameraPosition);
  vec3 tint=sky(ray);
  if(ray.y>.01){
    vec2 coord=ray.xz/(ray.y+.08);
    vec2 drift=coord*1.95+vec2(time*.016,0.);
    float clouds=noise(drift)*.56+noise(drift*2.2)*.28+noise(drift*5.2)*.16;
    tint=mix(tint,light+.22,smoothstep(.55,.8,clouds)*.55*(1.-night));
    tint+=night*step(.996,hash(floor(coord*105.)))*.94;
  }
  gl_FragColor=vec4(tint,1.);
  #include <colorspace_fragment>
}`
const waterShader=common+`
uniform vec3 deep,foam;
void main(){
  vec2 point=place.xz;
  float waves=sin(point.x*.76+point.y*.48+time*1.8)+sin(point.y*1.8-time*1.3);
  vec2 ripple=vec2(noise(point*vec2(.14,.67)+time*.32),noise(point*vec2(.24,.51)-time*.21))-.5;
  vec3 normal=normalize(vec3(ripple.x*.12+.018*waves,1.,ripple.y*.17));
  vec3 ray=normalize(place-cameraPosition),bounce=reflect(ray,normal);
  float fresnel=pow(1.-abs(dot(ray,normal)),3.);
  vec3 tint=mix(deep,foam,.21+.022*waves+.07*ripple.y+.26*noise(point*.046));
  tint=mix(tint,sky(bounce),.08+.68*fresnel);
  tint+=light*pow(max(0.,dot(bounce,sun)),340.)*2.6;
  float distanceFog=length(place-cameraPosition)*haze;
  gl_FragColor=vec4(mix(horizon,tint,exp(-distanceFog*distanceFog)),1.);
  #include <colorspace_fragment>
}`

function trail(scene,mode){
  const sea=mode==='reef',boat=mode==='tide',air=mode==='sky'
  const material=new THREE.MeshBasicMaterial({color:sea?0x9afaff:air?0xffffff:boat?0xeaffff:0xffe2aa,transparent:true,depthWrite:false,opacity:sea?.42:.54})
  const particles=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1),material,80)
  particles.frustumCulled=false;scene.add(particles)
  const samples=[],dummy=new THREE.Object3D(),last=new THREE.Vector3()
  let stamp=-1
  return (time,player)=>{
    if(time-stamp>.038&&last.distanceToSquared(player.position)>.12){
      for(const side of [-1,1]){
        const point=new THREE.Vector3(side*(air?4.85:sea?.25:1.14),air?0:sea?.4:boat?.02:.41,air?.24:sea?3.2:1.95)
        point.applyQuaternion(player.quaternion).add(player.position)
        samples.unshift({point,time,heading:player.rotation.y,side})
      }
      last.copy(player.position);stamp=time;samples.splice(80)
    }
    let count=0
    for(const sample of samples){
      const age=(time-sample.time)/(air||boat?1.54:sea?1.22:.58)
      if(age>=1)break
      dummy.position.copy(sample.point)
      if(boat){
        dummy.position.y=.16;dummy.position.x+=Math.cos(sample.heading)*sample.side*age*3
        dummy.position.z-=Math.sin(sample.heading)*sample.side*age*3
      }else if(!air)dummy.position.y+=age*(sea?3:1)
      dummy.rotation.y=sample.heading
      const scale=(1-age)*(boat?.6:air?.15:.26)
      dummy.scale.set(scale,boat?.05:scale,scale*(air?6:boat?2:1))
      dummy.updateMatrix();particles.setMatrixAt(count++,dummy.matrix)
    }
    particles.count=count;particles.instanceMatrix.needsUpdate=true
  }
}
export function cinema(renderer,scene,camera,map,settings,mode,level,condition){
  const sea=mode==='reef'
  const sun=scene.children.find(item=>item.isDirectionalLight),ambient=scene.children.find(item=>item.isHemisphereLight)
  const light=settings.light||[1,2,1,3][level%4],night=light===3,dusk=light===2
  const colour=value=>new THREE.Color(value)
  const horizon=colour(sea?night?0x0b234e:dusk?0x23648b:0x0a86a7:night?0x425688:dusk?0xffb07e:0xb5ebff)
  scene.fog.color.copy(horizon);scene.background.copy(horizon);scene.fog.density*=(condition===2?184:100)/settings.range
  camera.far=850;camera.updateProjectionMatrix()
  sun.position.set(.94,dusk?.29:.76,.46).normalize().multiplyScalar(164)
  sun.color.set(night?0x99bcff:dusk?0xffb96b:0xfff3da);sun.intensity=night?1.32:dusk?2.95:2.42
  ambient.intensity=night?1.05:dusk?1.75:1.99
  if(night)ambient.color.set(0x7896ff)
  const uniforms={time:{value:0},sun:{value:sun.position.clone().normalize()},light:{value:sun.color.clone()},
    horizon:{value:horizon},zenith:{value:colour(night?0x03062a:dusk?0x894594:0x1675d5)},night:{value:Number(night)},
    haze:{value:scene.fog.density},deep:{value:colour(night?0x061748:sea?0x267ca6:0x006289)},foam:{value:colour(night?0x226990:0x35fce0)}}
  if(!sea){
    const dome=new THREE.Mesh(new THREE.SphereGeometry(690,32,20),new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader:skyShader,side:THREE.BackSide,depthWrite:false}))
    dome.renderOrder=-5;scene.add(dome)
  }
  if(settings.water){
    map.surface.material.dispose()
    map.surface.material=new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader:waterShader,side:THREE.DoubleSide})
  }
  if(sea&&settings.water){
    const bed=scene.children.find(object=>object.geometry?.type==='PlaneGeometry'&&object!==map.surface)
    bed.material.onBeforeCompile=shader=>{
      shader.uniforms.waveTime=uniforms.time
      shader.vertexShader='varying vec3 seabed;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nseabed=position;')
      shader.fragmentShader='uniform float waveTime; varying vec3 seabed;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 point=seabed.xz*.81;
        float caustic=sin(point.x+sin(.6*point.y+waveTime))+cos(point.y+sin(point.x*.65+waveTime*.72));
        outgoingLight+=vec3(.05,.26,.31)*pow(1.-min(abs(caustic),1.),5.);
        #include <opaque_fragment>`)
    }
  }
  renderer.shadowMap.enabled=!!settings.shadows;renderer.shadowMap.type=THREE.PCFSoftShadowMap
  if(settings.shadows){
    sun.castShadow=true;sun.shadow.mapSize.set(settings.shadows,settings.shadows)
    Object.assign(sun.shadow.camera,{left:-75,right:75,bottom:-75,top:75,near:1,far:330});sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias=.085;sun.shadow.bias=-.00022;scene.add(sun.target)
    scene.traverse(object=>{
      if(!object.isMesh||!object.material.vertexColors)return
      object.castShadow=object.geometry.type!=='PlaneGeometry';object.receiveShadow=true
    })
  }
  let composer,bloom,output
  const size=new THREE.Vector2()
  const wake=trail(scene,mode)
  if(settings.bloom&&renderer.extensions.has('EXT_color_buffer_float')){
    renderer.getDrawingBufferSize(size)
    const target=new THREE.WebGLRenderTarget(size.x,size.y,{type:THREE.HalfFloatType})
    composer=new EffectComposer(renderer,target)
    bloom=new UnrealBloomPass(size,settings.bloom/100,.38,.76);output=new OutputPass()
    composer.addPass(new RenderPass(scene,camera));composer.addPass(bloom);composer.addPass(output)
  }
  return {
    render(time,player){
      wake(time,player)
      uniforms.time.value=time
      if(settings.shadows){sun.target.position.copy(player.position);sun.position.copy(player.position).addScaledVector(uniforms.sun.value,164)}
      if(composer)composer.render();else renderer.render(scene,camera)
    },
    resize(){renderer.getDrawingBufferSize(size);composer?.setSize(size.x,size.y)},
    dispose(){composer?.dispose();output?.dispose();bloom?.dispose();sun.shadow.dispose()}
  }
}

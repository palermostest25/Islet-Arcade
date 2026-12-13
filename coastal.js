import * as THREE from 'three'

const {sin,cos,PI}=Math

export function headlands(islands,random){
  const vertices=[],colours=[],tint=new THREE.Color()
  function facet(first,second,third,colour){
    vertices.push(...first,...second,...third)
    tint.set(colour).multiplyScalar(.83+random()*.32)
    for(let corner=0;corner<3;corner++)colours.push(tint.r,tint.g,tint.b)
  }
  function join(lower,upper,colour){
    lower.forEach((point,index)=>{
      const next=(index+1)%lower.length
      facet(point,upper[index],lower[next],colour)
      facet(lower[next],upper[index],upper[next],colour)
    })
  }
  function ring(count,point){return Array.from({length:count},(_,index)=>point(index*2*PI/count,index))}
  function spruce([xx,yy,zz],size){
    const lean=size*(random()*.18-.04)
    for(let tier=0;tier<4;tier++){
      const top=.47+tier*.18,width=size*(.27-tier*.045)
      const edge=ring(7,angle=>{
        const span=width*(.58+.62*random())
        return [xx+top*lean+span*cos(angle+tier),yy+size*(top-.38+random()*.13),zz+span*sin(angle+tier)]
      })
      const peak=[xx+lean*(top+.25),yy+size*top,zz]
      edge.forEach((point,index)=>facet(point,peak,edge[(index+1)%7],[0x123841,0x18514e,0x26695c,0x438064][tier]))
    }
  }
  for(const [xx,zz,radius,height] of islands){
    const phase=random()*6,span=angle=>.91+.052*sin(3*angle+phase)+.05*cos(5*angle-phase)+.029*sin(11*angle)
    const rise=(angle,range)=>height*(1.09-.78*range**1.65+range*(.17*cos(2*angle+phase)+.085*sin(5*angle)))
    const point=(angle,range,altitude)=>[xx+radius*range*cos(angle),altitude,zz+radius*range*sin(angle)]
    let previous
    for(const [scale,offset,colour] of [[1.03,-55,0x183a4d],[1,-2,0x25475b],[.99,1,0x434554],[.94,null,0x665864],[.89,null,0x97816d],[.86,null,0x9fa856],[.64,null,0x708e48],[.4,null,0x548454],[.18,null,0x649653],[0,null,0x89a55c]]){
      const edge=ring(42,angle=>{
        const range=scale*span(angle)
        return point(angle,range,offset??rise(angle,range)+random()*.68)
      })
      if(previous)join(previous,edge,colour)
      previous=edge
    }
    for(let index=0;index<radius*3;index++){
      const angle=index*2.4,range=span(angle)*(.19+.65*Math.sqrt(random()))
      const root=point(angle,range,rise(angle,range)-1)
      if(Math.hypot(root[0]+12,root[2]+93)>6&&sin(angle*4+phase)<.78)spruce(root,3+random()*8)
    }
  }
  for(let layer=0;layer<2;layer++){
    const ridge=ring(172,angle=>{
      const radius=350+layer*98+random()*45
      return [radius*cos(angle),32+layer*46+28*sin(7*angle)+17*cos(15*angle)+random()*42,radius*sin(angle)]
    })
    join(ridge.map(([xx,,zz])=>[xx*.81,-8,zz*.81]),ridge,layer?0x756388:0x354461)
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3))
  return new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide}))
}

export function beacon(){
  const geometry=new THREE.CylinderGeometry(15,1.7,156,24,1,true).translate(0,78,0).rotateX(PI/2)
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`varying vec3 local;void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 local;void main(){float fade=1.-smoothstep(0.,156.,local.z);
      float core=1.-smoothstep(.0,1.,abs(local.y)/(1.7+.085*local.z));
      gl_FragColor=vec4(1.,.83,.43,fade*(.055+.29*core));}`})
  const beam=new THREE.Mesh(geometry,material)
  beam.rotation.order='YXZ';beam.rotation.x=.15
  return beam
}

import * as T from './vendor/three.module.min.js'
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js'

const PI = Math.PI, TAU = PI * 2
const colors = [0xe34b3b, 0x289888, 0xf79c2a]
const clamp = v => Math.max(0, Math.min(1, v))
const ease = v => { v = clamp(v); return v * v * (3 - 2 * v) }
const finish = (color, metalness = .2, roughness = .36, opts = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...opts })

function add(parent, object, x = 0, y = 0, z = 0) {
  parent.add(object)
  object.position.set(x, y, z)
  return object
}
function part(parent, geo, mat, ...pos) {
  const m = add(parent, new T.Mesh(geo, mat), ...pos)
  m.castShadow = !mat.transparent
  m.receiveShadow = true
  return m
}
function box(parent, mat, w,h,d, x,y,z, bevel=.006) {
  const geo = bevel ? new RoundedBoxGeometry(w,h,d,2,bevel) : new T.BoxGeometry(w,h,d)
  return part(parent,geo,mat,x,y,z)
}
function disc(parent, mat, r,h, x,y,z, front=false, rBottom=r) {
  const m = part(parent,new T.CylinderGeometry(r,rBottom,h,r<.02 ? 16 : 56),mat,x,y,z)
  if(front) m.rotation.x = PI/2
  return m
}
function bead(parent, mat, r,t, x,y,z, front=false) {
  const m = part(parent,new T.TorusGeometry(r,t,8,56),mat,x,y,z)
  if(!front) m.rotation.x = PI/2
  return m
}

// A folded sheet with a real aperture. The capsule can roll through it.
function panel(parent,mat, w,h,centerY, radius, backZ, frontZ, opening, bevel) {
  function path(shape, w,h,y,r) {
    const a=w/2, b=y-h/2, t=y+h/2
    shape.moveTo(-a+r,b)
    shape.lineTo(a-r,b); shape.quadraticCurveTo(a,b,a,b+r)
    shape.lineTo(a,t-r); shape.quadraticCurveTo(a,t,a-r,t)
    shape.lineTo(-a+r,t); shape.quadraticCurveTo(-a,t,-a,t-r)
    shape.lineTo(-a,b+r); shape.quadraticCurveTo(-a,b,-a+r,b)
    return shape
  }
  const shape = path(new T.Shape(),w,h,centerY,radius)
  if(opening) shape.holes.push(path(new T.Path(), ...opening))
  const g = new T.ExtrudeGeometry(shape, {
    depth: frontZ-backZ-2*bevel, curveSegments:6, bevelThickness:bevel,
    bevelSize:bevel, bevelSegments:3, bevelEnabled:!!bevel
  })
  return part(parent,g,mat,0,0,backZ+bevel)
}

// Static hardware is grouped by material once, preserving the movable pivots.
function bake(group) {
  const sets = new Map()
  for(const child of group.children) {
    if(!child.isMesh || child.material.transparent) continue
    const a = sets.get(child.material) || []
    a.push(child)
    sets.set(child.material,a)
  }
  for(const [material,pieces] of sets) {
    if(pieces.length < 2) continue
    const merged = new T.BufferGeometry()
    const geometries = pieces.map(m=>{
      m.updateMatrix()
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      return g.applyMatrix4(m.matrix)
    })
    for(const key of ['position','normal','uv']) {
      const data = new Float32Array(geometries.reduce((n,g)=>n+g.attributes[key].array.length,0))
      let offset = 0
      for(const g of geometries) {
        data.set(g.attributes[key].array,offset)
        offset+=g.attributes[key].array.length
      }
      merged.setAttribute(key,new T.BufferAttribute(data,geometries[0].attributes[key].itemSize))
    }
    for(const m of pieces) {
      group.remove(m)
      m.geometry.dispose()
    }
    for(const g of geometries) g.dispose()
    part(group,merged,material)
  }
}

function drawn(w,h,draw) {
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  draw(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

function paintedEnamel() {
  // Fixed speckle pattern, independent of cabinet placement and frame rate.
  const map=drawn(512,512,(c,w,h)=>{
    let seed=13456
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    c.fillStyle='#fbfaf7'; c.fillRect(0,0,w,h)
    for(let i=0;i<180;i++){
      const x=w*random(),y=h*random(),r=4+36*random()
      const wash=c.createRadialGradient(x,y,0,x,y,r)
      wash.addColorStop(0,'rgba(75,34,14,.07)')
      wash.addColorStop(1,'rgba(75,34,14,0)')
      c.fillStyle=wash; c.fillRect(x-r,y-r,2*r,2*r)
    }
    for(let i=0;i<5200;i++){
      const x=w*random(),y=h*random(),s=random()**4
      c.fillStyle=i%5 ? 'rgba(87,54,41,.23)' : 'rgba(255,222,176,.54)'
      c.fillRect(x,y,.4+s*1.9,.36+random())
      if(i%183===0){
        c.strokeStyle='rgba(96,58,43,.30)'; c.lineWidth=.8
        c.beginPath(); c.moveTo(x,y); c.lineTo(x+3+random()*7,y+random()*6-3); c.stroke()
      }
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}

function tag(parent, x,y,z, width,height, name, sub, background, ink) {
  const map=drawn(512, Math.round(512*height/width), (c,w,h)=>{
    c.fillStyle=background; c.fillRect(0,0,w,h)
    c.strokeStyle=ink; c.lineWidth=5
    c.strokeRect(11,11,w-22,h-22)
    c.fillStyle=ink; c.textAlign='center'; c.textBaseline='middle'
    c.font='bold '+Math.min(h*(sub ? .41 : .61),400/name.length)+'px "Songti SC",serif'
    c.fillText(name,w/2,h*(sub ? .37 : .53))
    if(sub) {
      c.font='bold '+Math.min(h*.19,630/sub.length)+'px "Avenir Next",sans-serif'
      c.fillText(sub,w/2,h*.73)
    }
  })
  return part(parent,new T.PlaneGeometry(width,height),finish(0xffffff,.16,.4,{map}), x,y,z)
}

// A small printer's mark above the title, on a 32 × 32 grid.
const marks = {
  biskery: 'M26 14A13 13 0 1 1 16 3Q15 11 21 10Q21 16 26 14ZM10 12h1M17 18h1M10 22h1M21 23h1M25 6h1',
  luozi: 'M4 4H28V28H4ZM12 4V28M20 4V28M4 12H28M4 20H28M8 12A4 4 0 1 1 16 12A4 4 0 1 1 8 12M16 20A4 4 0 1 1 24 20A4 4 0 1 1 16 20',
  insightloop: 'M16 16C22 5 30 7 30 16S22 27 16 16S2 5 2 16S10 27 16 16M23 5L28 8L24 12',
  house: 'M2 15L16 3L30 15M6 12V28H26V12M13 28V18H19V28M23 9V4H26V12',
  zeekr: 'M4 14L8 6H24L28 14M3 14H29V24H3ZM6 24V27H9V24M23 24V27H26V24M7 19H10M22 19H25',
  rush: 'M2 27L13 7L24 27ZM21 21L25 14L31 27H21M9 15L13 18L17 15M21 7A3 3 0 1 0 27 7A3 3 0 1 0 21 7'
}

function printCard(map,project,theme) {
  const c=map.image.getContext('2d')
  const ink=['#9f3025','#125144','#8a411a'][theme]
  const paper=c.createLinearGradient(300,0,700,576)
  paper.addColorStop(0,'#fff9e4');paper.addColorStop(1,'#ffe6b5')
  c.fillStyle=paper
  c.fillRect(0,0,1024,576)
  c.strokeStyle=ink;c.fillStyle=ink;c.lineWidth=8
  c.strokeRect(18,18,988,540)
  c.fillRect(62,111,339,6);c.fillRect(623,111,339,6)
  c.save()
  c.translate(448,50);c.scale(4,4)
  c.lineWidth=2.7;c.lineJoin='round';c.lineCap='round'
  c.stroke(new Path2D(marks[project.id]))
  c.restore()
  c.textAlign='center';c.textBaseline='middle'
  const font='px Georgia, "Songti SC", "Noto Serif CJK SC", serif'
  c.font='bold 190'+font
  const size=190*Math.min(1,904/c.measureText(project.title).width)
  c.font='bold '+size+font
  c.fillText(project.title,512,305)
  c.fillRect(16,430,992,130)
  c.fillStyle='#fff7db';c.font='bold 71px "Avenir Next",sans-serif'
  c.fillText('L I L Y   Y A N G',512,498)
  map.needsUpdate=true
}

// A clear, single-pass glass layer with reflected window panes and a warm ceiling strip.
// No offscreen transmission pass is required on integrated GPUs.
function dome() {
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.FrontSide,
    vertexShader:`
      varying vec3 N;
      varying vec3 E;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        N = normalize(normalMatrix * normal);
        E = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader:`
      varying vec3 N;
      varying vec3 E;
      float stripe(float value, float radius) {
        return 1.-smoothstep(radius*.7,radius,abs(value));
      }
      void main() {
        vec3 n=normalize(N), e=normalize(E);
        vec3 ray=reflect(-e,n);
        float rim=pow(1.-max(0.,dot(n,e)),2.15);
        vec2 p=vec2(atan(ray.x,ray.z),asin(clamp(ray.y,-1.,1.)));
        float panes=(stripe(p.x+.95,.065)+stripe(p.x+1.08,.028)+.3*stripe(p.x+.71,.125))
          *stripe(p.y-.39,.52);
        float bar=stripe(p.y-.89,.034)*stripe(p.x-.44,.83);
        float warm=bar+.32*stripe(p.x-1.52,.045)*stripe(p.y-.19,.4);
        vec3 color=mix(vec3(.30,.54,.54),vec3(.95,.98,1.),min(1.,panes+rim));
        color=mix(color,vec3(1.,.77,.44),min(1.,warm));
        gl_FragColor=vec4(color,min(.90,.044+.69*rim+.62*panes+.67*warm));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}

function fillGlobe(body) {
  const capsules=[]
  const spacing=.139
  // Staggered close-pack layers keep adjacent shells apart even while mixing.
  for(let layer=0;layer<4;layer++) {
    const y=.725+layer*spacing*Math.sqrt(2/3)
    for(let i=-3;i<=3;i++) for(let j=-3;j<=3;j++) {
      const x=(i+j*.5+(layer%2)*.5)*spacing
      const z=(j+(layer%2)/3)*spacing*Math.sqrt(3)/2
      if(Math.hypot(x,y-.884,z)>.255 || (layer===3 && x<.04)) continue
      const seed=capsules.length*2.39996
      capsules.push({x,y,z,seed,orientation:new T.Quaternion().setFromEuler(
        new T.Euler(Math.sin(seed)*.84,seed,Math.cos(seed*1.3)*.96)
      )})
    }
  }
  const n=capsules.length
  const instances=(geo,mat)=>{
    const m=add(body,new T.InstancedMesh(geo,mat,n))
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.boundingSphere=new T.Sphere(new T.Vector3(0,.884,0),.336)
    m.castShadow=true
    m.receiveShadow=true
    return m
  }
  const bottom=instances(new T.SphereGeometry(.065,24,11,0,TAU,PI/2,PI/2),finish(0xffffff,.07,.24))
  const lid=instances(new T.SphereGeometry(.0647,24,11,0,TAU,0,PI/2),finish(0xffffff,.09,.19))
  const seam=instances(new T.TorusGeometry(.064,.0028,6,24).rotateX(PI/2),finish(0xffefd1,.24,.25))
  const lip=instances(new T.TorusGeometry(.0638,.0015,6,24).rotateX(PI/2).translate(0,-.005,0),finish(0x754b31,.26,.33))
  const palette=[...colors,0xeeb655,0x428aa2,0xe97858,0x6bafa1]
  for(let i=0;i<n;i++) {
    const base=new T.Color(palette[(i*5+Math.floor(i/3))%palette.length])
    bottom.setColorAt(i,base)
    lid.setColorAt(i,base.clone().lerp(new T.Color(0xffefd2),i%4===0 ? .78 : .39))
  }
  const dummy=new T.Object3D()
  let lastAngle
  return angle=>{
    if(angle===lastAngle) return
    lastAngle=angle
    const spin=.47*Math.sin(angle)-.13*Math.sin(3*angle)
    const cos=Math.cos(spin), sin=Math.sin(spin)
    const shift=Math.sin(angle*.5)
    for(let i=0;i<n;i++) {
      const {x,y,z,seed,orientation}=capsules[i]
      dummy.position.set(x*cos+z*sin,y+.0025*shift*Math.sin(7*angle+seed),z*cos-x*sin)
      dummy.quaternion.copy(orientation)
      dummy.rotateZ(.48*shift*Math.sin(seed+angle*4))
      dummy.rotateX(.33*shift*Math.cos(seed+angle*3))
      dummy.updateMatrix()
      for(const m of [bottom,lid,seam,lip]) m.setMatrixAt(i,dummy.matrix)
    }
    for(const m of [bottom,lid,seam,lip]) m.instanceMatrix.needsUpdate=true
  }
}

export function createMachine() {
  const root=new T.Group()
  root.name='西湖报亭 · 扭蛋机'
  const shell=add(root,new T.Group())
  const red=finish(0xb32b22,.29,.26,{map:paintedEnamel()})
  const cherry=finish(0xd3402e,.25,.24)
  const wine=finish(0x6f211c,.31,.39)
  const black=finish(0x241d1a,.19,.46)
  const brass=finish(0xb37a37,.56,.32)
  const gold=finish(0xf4be67,.46,.25)
  const nickel=finish(0xe2d5bd,.49,.25)
  const steel=finish(0x897969,.52,.31)
  const ivory=finish(0xffe0a2,.11,.33)
  const ink=finish(0x264942,.21,.36)
  const slot=[.202,.192,.176,.021]

  // The door, chute and tray are hollow, including the back of the fascia.
  for(const x of [-.22,.22]) for(const z of [-.18,.18]) disc(shell,black,.042,.034,x,.017,z)
  box(shell,wine,.633,.054,.562,0,.053,0,.022)
  box(shell,brass,.632,.010,.561,0,.064,0,.004)
  panel(shell,red,.596,.523,.321,.039,-.266,.271,slot,.011)
  box(shell,wine,.629,.037,.552,0,.578,0,.017)
  box(shell,cherry,.633,.030,.561,0,.596,0,.013)
  box(shell,gold,.627,.008,.558,0,.586,0,.004)
  for(const s of [-1,1]) {
    // Recessed service panels down the sides.
    box(shell,wine,.006,.319,.349,s*.310,.324,-.018,.003)
    box(shell,red,.006,.309,.341,s*.313,.324,-.018,.003)
    for(let j=0;j<5;j++) {
      const y=.243+j*.031
      box(shell,black,.007,.014,.211,s*.315,y,-.016,.003)
      box(shell,cherry,.011,.01,.211,s*.318,y+.006,-.016,.004)
    }
    for(const y of [.19,.459]) for(const z of [-.164,.13]) {
      disc(shell,brass,.008,.006,s*.318,y,z).rotation.z=PI/2
    }
    for(const y of [.106,.526]) {
      disc(shell,brass,.01,.006,s*.261,y,.272,true)
      box(shell,black,.012,.0025,.002,s*.261,y,.2755,.0007).rotation.z=y*6*s
    }
    box(shell,brass,.005,.423,.004,s*.281,.319,.271,.001)
  }
  // Deep, unlit throat with a curved brass surround and padded catcher.
  box(shell,black,.21,.204,.011,0,.176,.023,.003)
  for(const s of [-1,1]) box(shell,black,.007,.176,.25,s*.09,.176,.15,.003)
  box(shell,black,.184,.009,.257,0,.259,.151,.003)
  const trim=[.181,.17,.176,.016]
  panel(shell,steel,.237,.199,.176,.031,.269,.287,trim,.003)
  panel(shell,gold,.217,.191,.176,.026,.284,.294,trim,.003)
  box(shell,brass,.245,.034,.418,0,.075,.271,.014)
  box(shell,black,.208,.008,.401,0,.091,.26,.003)
  for(const s of [-1,1]) {
    box(shell,brass,.021,.038,.207,s*.112,.103,.37,.010)
    box(shell,gold,.019,.009,.203,s*.112,.122,.37,.004)
  }
  box(shell,nickel,.237,.032,.026,0,.103,.465,.011)

  // Knob escutcheon. The engraved scale is fixed while the grip turns.
  const k=.410
  for(const [r,d,z,mat] of [
    [.125,.016,.277,wine],[.119,.021,.286,brass],[.11,.016,.302,nickel],
    [.096,.013,.312,steel],[.085,.009,.322,black]
  ]) disc(shell,mat,r,d,0,k,z,true)
  bead(shell,gold,.117,.004,0,k,.3,true)
  bead(shell,black,.107,.002,0,k,.310,true)
  for(let i=0;i<28;i++){
    const a=i*TAU/28
    box(shell,i%7===0?red:steel,i%7===0?.005:.0025,.008,.0015,
      .101*Math.sin(a),k+.101*Math.cos(a),.3104,0).rotation.z=-a
  }

  const knob=add(root,new T.Group(),0,k,.352)
  knob.name='旋钮'
  disc(knob,brass,.080,.032,0,0,-.016,true)
  disc(knob,nickel,.076,.012,0,0,.004,true)
  bead(knob,gold,.073,.003,0,0,.01,true)
  box(knob,steel,.164,.052,.046,0,0,.024,.016)
  box(knob,nickel,.163,.046,.043,0,0,.030,.016)
  box(knob,gold,.138,.012,.004,0,0,.052,.002)
  disc(knob,brass,.021,.008,0,0,.056,true)
  disc(knob,gold,.016,.006,0,0,.06,true)
  box(knob,steel,.019,.003,.002,0,0,.063,.001).rotation.z=-.6
  disc(knob,red,.009,.003,.056,0,.055,true)
  bake(knob)

  // Illustrated instructions, coin slot and maker's plates.
  const dial=drawn(320,368,(c,w,h)=>{
    c.fillStyle='#ffe3a7'; c.fillRect(0,0,w,h)
    c.strokeStyle='#985227'; c.lineWidth=6; c.strokeRect(10,10,w-20,h-20)
    c.lineCap='round'; c.lineWidth=18; c.strokeStyle='#b33e20'
    c.beginPath(); c.arc(156,149,85,.8*PI,2.13*PI); c.stroke()
    c.beginPath(); c.moveTo(184,169); c.lineTo(234,193); c.lineTo(266,151); c.stroke()
    c.fillStyle='#265046'; c.textAlign='center'
    c.font='bold 73px "Songti SC",serif'; c.fillText('转一圈',160,307)
  })
  box(shell,brass,.103,.117,.012,-.199,k,.275,.006)
  part(shell,new T.PlaneGeometry(.090,.1035),finish(0xffffff,.05,.4,{map:dial}),-.199,k,.282)
  tag(shell,0,.551,.272,.180,.032,'西 湖 报 亭','','#ffdf9e','#843524')
  box(shell,wine,.095,.127,.012,.199,k,.274,.006)
  box(shell,brass,.087,.118,.012,.199,k,.283,.006)
  box(shell,nickel,.079,.111,.009,.199,k,.291,.004)
  disc(shell,steel,.031,.007,.199,k+.012,.298,true)
  box(shell,black,.011,.049,.006,.199,k+.012,.303,.003)
  box(shell,brass,.045,.011,.007,.199,k-.034,.298,.003)

  // Turned collar, glass hopper and matching enamel lid.
  disc(shell,wine,.250,.021,0,.616,0)
  disc(shell,red,.219,.034,0,.635,0,false,.251)
  bead(shell,gold,.23,.005,0,.642,0)
  bead(shell,black,.218,.005,0,.650,0)
  disc(shell,ink,.22,.012,0,.649,0)
  const radius=.33, cy=.884
  const start=Math.acos((1.137-cy)/radius)
  const end=Math.acos((.644-cy)/radius)
  const glass=part(root,new T.SphereGeometry(radius,64,40,0,TAU,start,end-start),dome(),0,cy,0)
  glass.name='玻璃球罩'
  glass.renderOrder=3
  glass.receiveShadow=false
  disc(shell,brass,.219,.007,0,1.139,0)
  bead(shell,gold,.217,.005,0,1.133,0)
  const profile=[[.221,1.139],[.223,1.151],[.220,1.16],[.208,1.17],
    [.172,1.18],[.112,1.191],[.06,1.196],[.0,1.197]]
  part(shell,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),64),red)
  bead(shell,cherry,.220,.003,0,1.154,0)
  disc(shell,brass,.044,.009,0,1.199,0)
  disc(shell,gold,.029,.022,0,1.213,0)
  disc(shell,nickel,.022,.004,0,1.226,0)
  box(shell,black,.024,.002,.006,0,1.228,0,.001)
  bake(shell)
  const agitate=fillGlobe(root)

  const prize=add(root,new T.Group())
  prize.name='落出的胶囊'
  const half=finish(colors[0],.08,.21,{side:T.DoubleSide})
  const top=finish(0xffe0c1,.09,.18,{side:T.DoubleSide})
  part(prize,new T.SphereGeometry(.068,36,16,0,TAU,PI/2,PI/2),half)
  bead(prize,half,.066,.0038,0,-.003,0)
  bead(prize,ivory,.0655,.0024,0,0,0)
  const cap=add(prize,new T.Group())
  part(cap,new T.SphereGeometry(.067,36,16,0,TAU,0,PI/2),top)
  bead(cap,top,.066,.0033,0,.002,0)
  const card=add(prize,new T.Group())
  box(card,ivory,.296,.168,.004,0,0,0,.002)
  // Reuse the canvas, material and geometry across all six projects.
  const print=drawn(1024,576,()=>{})
  const paper=new T.MeshBasicMaterial({map:print,toneMapped:false})
  part(card,new T.PlaneGeometry(.292,.164),paper,0,0,.0024)
  let printed=null
  const shadowMap=drawn(128,128,c=>{
    const shade=c.createRadialGradient(64,64,3,64,64,63)
    shade.addColorStop(0,'rgba(0,0,0,.84)'); shade.addColorStop(1,'rgba(0,0,0,0)')
    c.fillStyle=shade;c.fillRect(0,0,128,128)
  })
  const shadow=part(root,new T.PlaneGeometry(.16,.148),new T.MeshBasicMaterial({
    map:shadowMap, transparent:true,depthWrite:false
  }),0,.096,.384)
  shadow.rotation.x=-PI/2
  let lastTheme=-1
  function update({angle=0,drop=-1,open=0,theme=0,project=null}={}) {
    knob.rotation.z=.30-angle
    agitate(angle)
    prize.visible=shadow.visible=drop>=0
    card.visible=prize.visible && open>.16 && !!project
    if(!prize.visible) return
    if(lastTheme!==theme) {
      half.color.setHex(colors[theme]??colors[0])
      top.color.copy(half.color).lerp(new T.Color(0xffebcc),.55)
      lastTheme=theme
    }
    const d=clamp(drop)
    const o=ease(open)
    const bounce=(u,h)=>u>0 && u<1 ? 4*h*u*(1-u) : 0
    // Gravity in the throat, a roll down the chute, then two small rebounds.
    const rise=.026*(1-clamp(d/.24)**2)
      +bounce((d-.24)/.26,.018)+bounce((d-.50)/.19,.006)
    const z=.113+.276*ease(d/.87)-.004*ease((d-.87)/.13)
    prize.position.set(.005*Math.sin(TAU*d),.163+rise+.094*o,z+.09*o)
    prize.rotation.set((z-.385)/.068,.095*Math.sin(TAU*d),-.11*(1-o))
    shadow.position.z=Math.min(.391,z)
    shadow.material.opacity=clamp(1-14*rise-.87*o)
    cap.position.set(.133*o,.1*o,.009*o)
    cap.rotation.z=-1.08*o
    if(!card.visible) return
    if(printed!==project){
      printCard(print,project,theme)
      printed=project
    }
    // Unfold the slip once its top edge has cleared the moving lid.
    const lift=ease((open-.16)/.71), unfold=ease((open-.43)/.53)
    card.position.set(-.062*unfold,.109*lift,.034*unfold)
    card.scale.set(.28*lift+.72*unfold,lift,1)
    card.rotation.set(-.19*lift,0,.065*lift)
  }
  update()
  return {root,knob,prize,update}
}

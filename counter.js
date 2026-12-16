import * as T from './vendor/three.module.min.js'
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js'

// The artwork on the labels shares one small atlas. Cylindrical labels and flat
// wrappers use the same print, but follow the actual surface of each product.
function printShop(rand) {
  const sheet = document.createElement('canvas')
  sheet.width = 2560
  sheet.height = 1280
  const c = sheet.getContext('2d')
  const stock = new Map()
  const paper = '#ffe5ab', ink = '#412414', gold = '#ecb962'
  function oval(x,y,w,h,color,angle=0) {
    c.beginPath(); c.ellipse(x,y,w,h,angle,0,Math.PI*2)
    c.fillStyle=color; c.fill()
  }
  function word(t,x,y,size,color=ink) {
    c.fillStyle=color; c.textAlign='center'; c.textBaseline='middle'
    c.font='bold '+size+'px "STKaiti","Kaiti SC","KaiTi","Songti SC",serif'
    c.fillText(t,x,y,286)
  }
  function leaf(x,y,n) {
    oval(x,y,33,10,'#334d2b',n)
    oval(x,y,26,3,'#72914c',n)
  }
  function spray(x,y,a,scale=1) {
    c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale)
    for (let i=-2;i<=2;i++) leaf(i*16,-Math.abs(i)*9, i*.62)
    for (let k=0;k<3;k++) {
      const px=k*30-30, py=k%2 ? -34 : 5
      for(let i=0;i<5;i++) oval(px+Math.cos(i*1.257)*12,py+Math.sin(i*1.257)*12,10,7,k===1?'#ffb01e':'#fff1c9',i*1.257)
      oval(px,py,6,6,'#bf5820')
    }
    c.restore()
  }
  function make(id,bg,paint) {
    const i=stock.size,x=i%8,y=i>>3
    stock.set(id,[x,y])
    c.save(); c.translate(x*320,y*320)
    c.beginPath();c.rect(0,0,320,320);c.clip()
    c.fillStyle=bg; c.fillRect(0,0,320,320)
    c.strokeStyle='#8d542d'; c.lineWidth=6; c.strokeRect(7,7,306,306)
    c.strokeStyle=gold; c.lineWidth=2;c.strokeRect(16,16,288,288)
    paint()
    for(let j=0;j<2800;j++) {
      c.fillStyle=rand()<.6?'#552c161a':'#fff6ba24'
      c.fillRect(rand()*320,rand()*320,rand()*3,rand()*3)
    }
    c.restore()
  }
  const teaColors=['#813422','#315336','#a86424','#245050','#802521','#39594a']
  ;['龙井茶','碧螺春','桂花茶','茉莉花茶','九曲红梅','杭白菊'].forEach((t,i)=>{
    make('tea'+i,teaColors[i],()=>{
      c.fillStyle=paper;c.fillRect(97,20,126,258)
      c.strokeStyle='#743c25';c.strokeRect(103,25,114,247)
      ;[...t].forEach((v,j)=>word(v,160,34+(j+.5)*224/t.length,226/t.length))
      spray(61,260,.8,.88);spray(254,259,-.5,1)
    })
  })
  ;['汽水','橘子','桂花','杨梅','龙井'].forEach((t,i)=>make('soda'+i,paper,()=>{
    c.fillStyle=['#b5361e','#b5361e','#9c5d16','#8c2428','#26604c'][i]
    c.fillRect(0,0,320,17); c.fillRect(0,301,320,19)
    word('杭 州',160,51,32,'#9b4625');word(t,160,136,108)
    if (i>=2) spray(160,255,0,1.3)
    else {
      leaf(105,234,-.25);leaf(110,266,.45)
      oval(187,240,70,42,'#cc4a0d',-.35)
      oval(191,234,65,37,'#fcaa13',-.35)
      c.strokeStyle='#fff0bd';c.lineWidth=3
      for(let j=0;j<9;j++){
        const a=j*Math.PI*2/9
        c.beginPath();c.moveTo(191,234);c.lineTo(191+60*Math.cos(a),234+31*Math.sin(a)-17*Math.cos(a));c.stroke()
      }
    }
  }))
  ;['汽水 3元','桂花糕 5元','花生酥','芝麻糖','山楂片','龙井茶','桂花糖'].forEach((t,i)=>{
    make('ticket'+i,paper,()=>{
      for(const x of [18,302])for(const y of [18,302])oval(x,y,7,10,'#854c2c')
      c.save();c.translate(160,166);c.rotate(-.055);c.scale(1,2.28);word(t,0,0,94);c.restore()
    })
  })
  ;['花生酥','芝麻糖','山楂片'].forEach((t,i)=>make('snack'+i,paper,()=>{
    c.fillStyle=['#9d3921','#234340','#a42724'][i]; c.fillRect(0,0,320,37)
    word('西 湖  ·  点 心',160,20,22,paper);word(t,160,90,75)
    for(let j=0;j<(i===1?76:9);j++){
      const x=160+Math.cos(j*2.4)*Math.sqrt(rand())*87,y=216+Math.sin(j*2.4)*Math.sqrt(rand())*51
      if (i===1)oval(x,y,10,6,j%2===0?'#392721':'#eed196',j)
      else {
        oval(x,y,29,i?28:19,i?'#a73325':'#b56a21',j)
        oval(x-6,y-7,12,6,i?'#ec8158':'#edaa3e',j)
      }
    }
    if(i===2)leaf(214,161,-.4)
  }))
  ;['西湖画报','旅行'].forEach((t,i)=>make('mag'+i,paper,()=>{
    word(t,160,47,59,i?'#143834':'#9f2c1e')
    c.fillStyle=i?'#97b5ad':'#edb773';c.fillRect(22,84,276,213)
    oval(182,150,25,25,'#fff2b8')
    for(let k=0;k<3;k++){
      c.fillStyle=['#af9982','#688373','#264e48'][k]
      c.beginPath();c.moveTo(22,236)
      for(let x=22;x<=299;x+=3)c.lineTo(x,174+15*k+Math.cos(x*.04-k)*13+Math.cos(x*.08-k)*3)
      c.lineTo(298,244); c.fill()
    }
    const px=i?194:103
    c.fillStyle='#503628';c.fillRect(px-2,105,4,106)
    for(let j=0;j<5;j++){
      let w=17+j*3,h=127+15*j
      c.fillStyle='#833d20'; c.fillRect(px-w*.65,h,w*1.3,16)
      c.fillStyle='#202f28'; c.beginPath();c.moveTo(px-w,h);c.lineTo(px,h-10);c.lineTo(px+w,h);c.lineTo(px,h+4);c.fill()
    }
    c.fillStyle=i?'#467878':'#766f5a';c.fillRect(22,221,276,76)
    for(let j=0;j<80;j++){c.fillStyle=j%3?'#ffe5a7':'#fec184';c.fillRect(146+rand()*69,223+rand()*68,rand()*22,2)}
    for(let j=0;j<8;j++)for(let k=0;k<Math.sin(j)*3+6;k++)oval(36+j*8+k*3,90+k*12,2,9,'#294c33',.3)
  }))
  make('blossom','#25615b',()=>{spray(92,130,.28,1.32);spray(215,209,-.3,1.36)})
  make('cake','#edba75',()=>spray(161,190,.08,1.8))
  make('wood','#724425',()=>{
    for(let i=0;i<650;i++){
      c.strokeStyle=rand()<.42?'#60240442':'#ffa43f36';c.lineWidth=rand()*4
      const y=rand()*320,x=rand()*336-78
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+41,y-3,x+74,y+7,x+rand()*148,y+2);c.stroke()
    }
  })
  const texture=new T.CanvasTexture(sheet)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  return {stock,texture,teaColors}
}

export function createCounter(){
  const group=new T.Group()
  group.name='湖畔报亭 · 售货窗'
  let state=1871
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const {stock,texture,teaColors}=printShop(rand)
  const batches=new Map()
  const paper=new T.MeshLambertMaterial({map:texture,emissiveMap:texture,emissive:0xb59c80})
  const matte=new T.MeshLambertMaterial({emissive:0x311907})
  const gloss=new T.MeshPhongMaterial({shininess:48,specular:0xbfa474,emissive:0x462809})
  const brass=new T.MeshPhongMaterial({shininess:20,specular:0xffcf80,emissive:0x59310c})
  // Thin glass. The edge and two window highlights respond to camera movement.
  const glass=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 N,V;
      void main(){
        mat4 model=modelViewMatrix*instanceMatrix;
        vec4 p=model*vec4(position,1.);
        mat3 m=mat3(model);
        vec3 d=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
        N=normalize(m*(normal/d)); V=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 N,V;
      void main(){
        vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
        float fr=pow(1.-clamp(dot(v,n),0.,1.),2.8);
        float spec=pow(max(0.,dot(r,normalize(vec3(-.56,.31,.9)))),45.);
        float bar=pow(max(0.,1.-abs(r.x+.73)),34.)*.4+pow(max(0.,1.-abs(r.x-.47)),52.)*.26;
        gl_FragColor=vec4(1.,.93,.72,min(.88,.056+fr*.69+spec*.8+bar));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const unit=new T.BoxGeometry(),soft=new RoundedBoxGeometry(1,1,1,1,.077)
  const tube=new T.CylinderGeometry(1,1,1,12),ball=new T.SphereGeometry(1,8,5)
  const tiny=new T.IcosahedronGeometry(1,0)
  const ring=new T.TorusGeometry(1,.049,4,18)
  const plane=new T.PlaneGeometry(),curve=new T.CylinderGeometry(1,1,1,20,1,true,-1.15,2.3)
  const lathe=(pts,n=18)=>new T.LatheGeometry(pts.map(([r,h])=>new T.Vector2(r,h)),n)
  const color=new T.Color(),obj=new T.Object3D()
  const matrix=(x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0)=>{
    obj.position.set(x,y,z); obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix()
    return obj.matrix.clone()
  }
  function put(shape,mat,tint,m) {
    const k=shape.id+'-'+mat.id
    if(!batches.has(k))batches.set(k,{shape,mat,items:[]})
    batches.get(k).items.push([m,tint])
  }
  const box=(x,y,z,w,h,d,t,mat=matte,rx=0,ry=0,rz=0)=>put(unit,mat,t,matrix(x,y,z,w,h,d,rx,ry,rz))
  const bevel=(x,y,z,w,h,d,t,mat=matte,rx=0)=>put(soft,mat,t,matrix(x,y,z,w,h,d,rx))
  const cyl=(x,y,z,r,h,t,mat=gloss)=>put(tube,mat,t,matrix(x,y,z,r,h,r))
  const bead=(x,y,z,r,t,mat=gloss)=>put(r<.01?tiny:ball,mat,t,matrix(x,y,z,r,r,r))
  const rim=(x,y,z,r,t=0xffcc77)=>put(ring,brass,t,matrix(x,y,z,r,r,r,-Math.PI/2))
  const art={positions:[],normals:[],uv:[],indices:[]}
  function label(id,x,y,z,w,h,rx=0,ry=0,round=false){
    const [u,v]=stock.get(id)
    const g=(round?curve:plane).clone().applyMatrix4(matrix(x,y,z,w,h,round?w:1,rx,ry))
    const base=art.positions.length/3
    art.positions.push(...g.attributes.position.array);art.normals.push(...g.attributes.normal.array)
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)art.uv.push((u+.009+.982*uv.getX(i))/8,(3-v+.009+.982*uv.getY(i))/4)
    for(const i of g.index.array)art.indices.push(base+i)
    g.dispose()
  }

  const amber=0xd6913e,copper=0xb17131,bronze=0x6c3e1e,walnut=0x4a2815,cord=0x875225
  const wood=(x,y,z,w,h,d,t=bronze)=>{
    box(x,y,z,w,h,d,t)
    label('wood',x,y,z+d/2+.001,w,h)
    box(x,y+h/2-.003,z+d/2+.002,w,.006,.005,0xc48947)
  }
  // Broad planked back, shadow lines at the upright joints and rubbed brass rails.
  box(0,1.695,-.706,4.952,1.37,.048,0x331a10)
  for(let i=0;i<23;i++){
    const x=-2.365+i*.215
    box(x,1.695,-.68,.211,1.365,.025,[0x51331f,0x683920,0x5d381e,0x4d2f1c][i%4])
  }
  const walls=[-2.449,-.804,.966,2.449],tiers=[1.054,1.405,1.78,2.361]
  for(const x of walls){
    wood(x,1.695,-.54,.054,1.364,.307)
    box(x-.016,1.695,-.382,.006,1.355,.005,copper,brass)
    for(const y of tiers)bead(x,y,-.383,.008,amber,brass)
  }
  for(let level=0;level<tiers.length;level++){
    const h=tiers[level]
    for(let i=0;i<3;i++){
      const x=(walls[i]+walls[i+1])*.5,w=walls[i+1]-walls[i]-.054
      wood(x,h-.019,-.544,w,.038,.276)
      box(x,h-.032,-.404,w,.005,.006,walnut)
      box(x,h-.006,-.399,w,.006,.007,copper,brass)
      if(level!==3){
        box(x,h+.053,-.424,w,.008,.009,copper,brass)
        for(const dx of [-.46,-.15,.15,.46])cyl(x+w*dx,h+.027,-.424,.006,.056,bronze,brass)
      }
    }
  }
  function tin(x,y,z,s,h,i){
    const t=teaColors[i]
    bevel(x,y+h*.48,z,s,h*.96,s*.86,t,gloss)
    bevel(x,y+h-.022,z,s+.009,.042,s*.86+.009,t,gloss)
    bevel(x,y+h-.041,z,s+.01,.009,s*.86+.01,amber,brass)
    bevel(x,y+.009,z,s,.018,s*.865,copper,brass)
    label('tea'+i,x,y+h*.473,z+s*.43+.001,s*.93,h*.805)
    for(const side of [-1,1])box(x+side*s*.467,y+h*.477,z+s*.409,.004,h*.81,.006,amber,brass)
  }
  function biscuit(x,y,z,w,h,d,id='blossom'){
    const clr=id==='blossom'?0x265346:0xb77535
    bevel(x,y+h*.47,z,w,h*.94,d,clr,gloss)
    bevel(x,y+h*.82,z,w+.003,.008,d+.003,amber,brass)
    bevel(x,y+h*.915,z,w+.005,h*.16,d+.005,clr,gloss)
    box(x,y+.006,z+d*.5,.95*w,.008,.003,amber,brass)
    label(id,x,y+.415*h,z+d/2+.001,w*.91,h*.72)
  }
  const bottleBody=lathe([[0,.012],[.84,.012],[.97,.025],[1,.055],[1,.55],[.976,.589],[.911,.633],[.73,.701],[.535,.784],[0,.784]])
  const bottleGlass=lathe([[0,0],[.88,0],[1.01,.022],[1.037,.065],[1.037,.56],[1.01,.602],[.94,.644],[.76,.714],[.56,.792],[.47,.854],[.443,.928],[.52,.937],[.52,.96],[.43,.97],[.43,1],[0,1]])
  const sodaFoam=lathe([[0,0],[.95,0],[1,.4],[.95,1],[0,1]])
  function soda(x,y,z,r,h,id,front=false){
    const body=[0xec790c,0xe47911,0xab6016,0x842414,0xb5952e][id]
    put(bottleBody,gloss,body,matrix(x,y,z,r,h,r))
    put(bottleGlass,glass,0xffffff,matrix(x,y,z,r,h,r))
    put(sodaFoam,gloss,id===0?0xffac1f:0x9c691a,matrix(x,y+.781*h,z,r*.486,.017*h,r*.486))
    const lid=id%3===0?0xffbd51:0xd68343
    cyl(x,y+h*.977,z,r*.56,.046*h,lid,brass)
    rim(x,y+.956*h,z,.565*r,lid)
    rim(x,y+.04*h,z,.984*r,0xb56a21)
    if (front){
      for(let k=0;k<17;k++){
        const a=k*6.283/17
        cyl(x+r*.55*Math.sin(a),y+h*.974,z+r*.55*Math.cos(a),r*.042,h*.035,0xce8b4c,brass)
      }
      for(let j=0;j<42;j++){
        const a=(rand()-.5)*2.88,v=.073+rand()*.49
        if(v>.207&&v<.51&&Math.abs(a)<1.14)continue
        const rad=.994*r
        bead(x+rad*Math.sin(a),y+v*h,z+rad*Math.cos(a),r*(.009+rand()*.022),0xffc83f)
      }
      // Long tapered glints against the curved amber liquid.
      for(const side of [-1,1]){
        const a=side*1.31
        put(ball,gloss,0xffbb47,matrix(x+r*Math.sin(a),y+.34*h,z+r*Math.cos(a),.0024,.206*h,.0024))
      }
    }
    label('soda'+id,x,y+h*.354,z,1.018*r,h*.298,0,(rand()-.5)*.29,true)
  }
  const jarCurve=lathe([[0,0],[.88,0],[.99,.04],[1,.13],[1,.69],[.97,.74],[.85,.79],[.78,.814],[.82,.836],[.82,.87],[.75,.89],[0,.89]])
  const jarLid=lathe([[0,.85],[.87,.85],[.93,.866],[.925,.885],[.84,.91],[.35,.952],[.2,.976],[0,.98]])
  function jar(x,y,z,r,h,kind){
    const sweets=[[0xd95331,0xeb8a54,0xf49760],[0x763615,0x993f19,0xb26b1e],[0xf7bc4a,0xdf9630,0xffd276],[0x88ad5b,0x507e49,0xe6c066]]
    put(jarCurve,glass,0xffffff,matrix(x,y,z,r,h,r))
    put(jarLid,glass,0xffffff,matrix(x,y,z,r,h,r))
    for(const [u,v] of [[.04,.954],[.83,.817],[.865,.935],[.896,.894],[.95,.36]])rim(x,y+h*u,z,r*v,0xe2b66e)
    const radius=r*.25
    bead(x,y+h*.991,z,r*.184,0xfed594,glass)
    rim(x,y+h*.991,z,r*.184)
    const step=radius*1.89
    for(let k=0;k*step+radius*2<h*.76;k++){
      const y0=y+radius*1.27+k*step
      const n=k%2?8:9
      for(let j=0;j<n+1;j++){
        const a=(j+(k%2)*.5)*6.283/n
        const ringR=j===n?r*.18:r*.715
        bead(x+ringR*Math.sin(a),y0+(rand()-.5)*radius*.31,z+ringR*Math.cos(a),radius*(.91+.08*rand()),sweets[kind][Math.floor(rand()*3)])
      }
    }
  }
  for(let i=0;i<6;i++)tin(-2.275+i*.259,1.78,-.55,.235,.472+rand()*.058,i)
  for(let i=0;i<12;i++)soda(-.685+i*.137,1.78,-.53,.057,.393+rand()*.085,Math.floor(i/3)+1)
  for(let i=0;i<6;i++)soda(1.077+i*.124,1.78,-.543,.054,.416+rand()*.053,i%2+2)
  for(let j=0;j<2;j++)jar(1.897+.309*j,1.78,-.551,.113,.355+j*.064,j+1)
  for(let k=0;k<2;k++)
    for(let section=0;section<3;section++){
      const n=section===1?8:7
      const step=(walls[section+1]-walls[section]-.077)/n
      for(let j=0;j<n;j++){
        const x=walls[section]+.038+step*(j+.5),y=tiers[k]
        const mode=((j>>1)+section+k)%4
        if(mode===0)tin(x,y,-.536,step*.83,.284+rand()*.023,(section+j)%6)
        if(mode===1)jar(x,y,-.54,.088,.286+rand()*.022,(j+k)%4)
        if(mode===2)for(let i=0;i<2;i++)biscuit(x,y+i*.132,-.54,step*.91,.131,.17,j%3?'blossom':'cake')
        if(mode===3)for(let i=0;i<2;i++)soda(x+step*(i-.5)*.46,y,-.538,.044,.252+rand()*.038,2+j%3)
      }
    }

  // Front merchandise stands free of the back shelving. All sizes are metres.
  for(let i=0;i<5;i++){
    soda(-2.277+i*.267,1.01,-.212,.112,.732+rand()*.051,0,true)
    soda(-2.308+i*.258,1.01,.039,.116,.688+rand()*.073,0,true)
  }
  for(let i=0;i<3;i++)jar(-.862+i*.389,1.01,-.219,.172,.553-i*.048,i)
  for(let i=0;i<2;i++)jar(.322+i*.31,1.01,-.23,.143,.458-i*.058,2+i)
  biscuit(-2.321,1.01,.169,.218,.113,.076,'cake')
  biscuit(-2.106,1.01,.169,.186,.168,.076)
  function bun(x,y,z,w,h,d){
    bevel(x,y+h*.5,z,w,h,d,0xe8b670)
    label('cake',x,y+h*.48,z+d*.5+.001,w*.48,h*.77)
    for(let s of [-1,1]){
      box(x+s*w*.29,y+h*.5,z,.006,h+.003,d+.004,cord)
      box(x+s*w*.374,y+h*.54,z+d/2,.002,h*.69,.002,0xb8854c,matte,0,0,s*.51)
    }
    box(x,y+h+.002,z,w*.998,.005,.007,cord)
    for(let k of [-1,1]){
      put(ring,matte,cord,matrix(x+.031*k,y+h+.011,z,.036,.018,.034,-1.4,.3*k,0))
      box(x+k*.022,y+h+.005,z+.016,.004,.004,.056,cord,matte,0,.79*k)
    }
    bead(x,y+h+.014,z,.009,cord)
  }
  wood(-.323,1.028,.05,1.269,.036,.279)
  for(let i=0;i<4;i++)bun(-.787+i*.31,1.046,.045,.298,.126,.228)
  for(let i=0;i<3;i++)bun(-.632+i*.31,1.178,.03,.298,.126,.228)
  // The snack packets and magazines lean back against stepped wooden stands.
  function rack(x,width,h){
    wood(x,1.035,-.016,width,.05,.409)
    wood(x,1.073,.162,width,.116,.059)
    for(const side of [-1,1]){
      wood(x+side*(width-.025)*.5,1.12,-.026,.025,.22,.36)
      box(x+side*(width-.025)*.5,1.115+h*.43,-.147,.024,h*.89,.065,bronze,matte,-.22)
      for(const y of [1.042,1.115])bead(x+side*(width-.052)*.5,y,.192,.006,amber,brass)
    }
    box(x,1.056+h*.46,-.233,width,.954*h,.046,walnut,matte,-.13)
  }
  rack(.887,1.084,.371)
  for(let i=0;i<3;i++){
    const x=.562+i*.325
    for(let j=0;j<4;j++){
      const y=1.244+j*.026+rand()*.011,z=.039-j*.075,tilt=-.285
      bevel(x,y,z,.314,.348,.063,[0xd07735,0x776839,0xc44a29][i],matte,tilt)
      label('snack'+i,x,y+.009,z+.032,.296,.329,tilt)
      box(x,y+.169,z-.048,.309,.018,.051,[0x9b361d,0x4e4b2e,0xb23718][i],matte,tilt)
      for(let a=0;a<10;a++)box(x-.136+a*.03,y+.17,z-.021,.003,.017,.004,amber,matte,tilt)
    }
  }
  rack(1.956,.982,.637)
  for(let i=0;i<2;i++){
    const x=1.731+i*.448
    for(let j=0;j<6;j++){
      const y=1.368+.009*j-.027*i,z=.006-j*.033,tilt=-.314
      const w=.413,h=.625-.061*i
      box(x,y,z,w,h,.029,0xeac992,matte,tilt)
      box(x-w*.49,y,z,.014,h,.032,0x93441e,matte,tilt)
      label('mag'+i,x,y+.005,z+.015,w*.98,h*.996,tilt)
    }
  }
  function price(x,y,z,id,w,h){
    const tilt=-.22
    bevel(x,y,z,w,h,.013,0xb5844b,matte,tilt)
    label('ticket'+id,x,y+.002,z+.007,w-.006,h-.006,tilt)
    box(x,1.018,z+.006,.142,.015,.044,bronze,brass)
    for(const dx of [-.044,.044])box(x+dx,1.042,z+.027,.006,.049,.006,copper,brass)
    box(x,1.066,z+.027,.094,.006,.006,amber,brass)
  }
  price(-1.417,1.109,.174,0,.425,.17)
  price(.031,1.106,.177,1,.466,.165)

  const labels=new T.BufferGeometry()
  labels.setAttribute('position',new T.Float32BufferAttribute(art.positions,3))
  labels.setAttribute('normal',new T.Float32BufferAttribute(art.normals,3))
  labels.setAttribute('uv',new T.Float32BufferAttribute(art.uv,2))
  labels.setIndex(art.indices)
  const covers=new T.Mesh(labels,paper)
  covers.name='印刷包装、刊物与价签'
  group.add(covers)
  for(const {shape,mat,items} of batches.values()){
    const mesh=new T.InstancedMesh(shape,mat,items.length)
    items.forEach(([m,tint],i)=>{
      mesh.setMatrixAt(i,m)
      if(mat!==glass)mesh.setColorAt(i,color.set(tint))
    })
    mesh.name=mat===glass?'瓶罐玻璃':'陈列架与商品'
    mesh.receiveShadow=true
    group.add(mesh)
  }
  return group
}

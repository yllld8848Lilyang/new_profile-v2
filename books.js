import * as T from './vendor/three.module.min.js'
import {group,mesh,paint} from './craft.js'

// Single print sheet for the cloth bindings, paper stock, stained pine and
// postcards. The geometry, including all spine bevels, can share one draw.
const size=2048
const wall=[0,1152,2048,512], grain=[0,1664,896,160], pages=[0,1824,896,80]
const side=[0,1904,896,144], cards=[[896,1664,576,384],[1472,1664,576,384]]
const binding=i=>[(i%16)*128,Math.floor(i/16)*384,128,384]

function makeSheet(random){
  return paint(size,size,c=>{
    const rect=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
    function shade(x0,y0,x1,y1,stops){
      const g=c.createLinearGradient(x0,y0,x1,y1)
      for(const [at,col] of stops)g.addColorStop(at,col)
      return g
    }
    const ellipse=(col,x,y,w,h,r=0)=>{
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,r,0,Math.PI*2);c.fill()
    }
    const line=(col,x,y,a,b,s=1)=>{
      c.strokeStyle=col;c.lineWidth=s;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
    }
    const local=([x,y,w,h],fn)=>{
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();fn(w,h);c.restore()
    }
    const type=(str,x,y,font,color,width)=>{
      c.font=font;c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y,width)
    }
    const flecks=(w,h,n)=>{
      for(let i=0;i<n;i++)rect(random()<.56?'#f5d1a52e':'#32190432',random()*w,random()*h,1+random()*4,1+random()*2)
    }
    const hues=['#49635a','#9b5a44','#bb9966','#48555c','#b89c7b','#7e3f30','#9b7e52','#556957','#5d4540','#a5a083','#767b76','#456563']
    const names=['西湖画报','四季','杭州旧影','山水','江南','钱塘记','旅行','花木','散文','古城','湖山集','春秋','摄影','西泠','人间','茶事']
    const cloth=shade(0,0,128,0,[[0,'#160e0b99'],[.11,'#190d055c'],[.27,'#ffe5af2b'],[.4,'#ffe6b303'],[.78,'#3218050d'],[1,'#210f089c']])
    const contact=shade(0,0,0,384,[[0,'#29110a8a'],[.07,'#36241c3e'],[.34,'#22191305'],[.74,'#55362308'],[.98,'#21110677'],[1,'#170b03a1']])
    for(let i=0;i<48;i++)local(binding(i),(w,h)=>{
      const cover=hues[(i*5+Math.floor(i/16))%hues.length]
      const text=names[i%16],style=i%5
      const cream='#dfc59a',dark='#412e23',gilt='#cb9c5f'
      const ink=[2,4,6,9,10].includes(hues.indexOf(cover))?dark:cream
      rect(cover,0,0,w,h)
      for(let j=0;j<38;j++)rect(j%2?'#fff5c909':'#2814080c',0,random()*h,w,random()*3+1)
      if(style===0||style===2){
        rect('#d9c5a0',19,39,90,197)
        rect('#6e463a',24,43,80,2);rect('#6e463a',24,229,80,2)
      } else if(style===4) {
        rect('#3a392b40',0,0,w,63);rect(cream,21,246,86,64)
      }
      for(const y of [16,25,328,335,363])rect(y===25||y===335?gilt:ink,4,y,120,y===25||y===335?4:2)
      const step=Math.min(53,166/text.length)
      for(let j=0;j<text.length;j++){
        c.save();c.translate(64,140+(j-(text.length-1)*.5)*step)
        c.scale(1.37,1)
        type(text[j],0,0,'bold '+Math.floor(step*.9)+'px "Songti SC","STSong",serif',style===0||style===2?dark:ink,55)
        c.restore()
      }
      if(style===1||style===3){
        ellipse('#edd4a45e',65,270,30,19)
        line(ink,28,279,53,262,3);line(ink,53,262,95,282,3);line(ink,19,286,110,286,2)
      }else type(String(1978+(i*7)%25),64,274,'bold 23px Georgia',style===4?dark:ink,82)
      type(String(i%12+1).padStart(2,'0'),64,350,'bold 18px Georgia',ink,66)
      for(let j=0;j<30;j++)rect('#e8cb9c56',random()*w,random()*(j%2?19:-18)+(j%2?0:h),1+random()*17,2+random()*3)
      flecks(w,h,420)
      rect(cloth,0,0,w,h);rect(contact,0,0,w,h)
    })
    function timber(w,h,base,lines){
      rect(base,0,0,w,h)
      for(let j=0;j<lines;j++){
        const x=random()*w-w*.29,y=random()*h
        c.strokeStyle=j%3===0?'#edc18b21':'#23150f22'
        c.lineWidth=1+random()*2;c.beginPath();c.moveTo(x,y)
        c.bezierCurveTo(x+70,y-1,x+95,y-1+random()*5,x+65+random()*w*.46,y+5*random());c.stroke()
      }
      rect(shade(0,0,0,h,[[0,'#f8be734a'],[.09,'#d78a3b11'],[.72,'#23170c15'],[1,'#1f11086b']]),0,0,w,h)
      for(let i=0;i<120;i++)rect('#d3ad7d80',random()*w,random()*h*.055,random()*16,random()*2)
    }
    local(grain,(w,h)=>timber(w,h,'#865335',850))
    local(side,(w,h)=>timber(w,h,'#513425',520))
    local(pages,(w,h)=>{
      rect('#b09875',0,0,w,h)
      for(let j=0;j<68;j++)rect(j%3?'#472d1c42':'#e1ba8651',0,random()*h,w,1)
      rect(shade(0,0,w,0,[[0,'#210f0891'],[.74,'#361f0f27'],[1,'#3c281632']]),0,0,w,h)
    })
    // The back of the counter is timber, not an illuminated second window.
    local(wall,(w,h)=>{
      timber(w,h,'#73472e',3200)
      for(let i=1;i<16;i++){
        let x=i*w/16
        rect('#27181180',x,0,3,h);rect('#eeb57436',x+3,0,2,h)
        for(const y of [23,h-20])ellipse('#271608aa',x+15,y,2.7,2.9)
      }
      rect(shade(0,0,0,h,[[0,'#281205a3'],[.23,'#3b130500'],[.86,'#48281811'],[1,'#1e0f05a5']]),0,0,w,h)
      rect(shade(0,0,w,0,[[0,'#2d1209b9'],[.4,'#2d120900'],[1,'#2c170ba9']]),0,0,w,h)
    })

    cards.forEach((area,i)=>local(area,(w,h)=>{
      const ink=i?'#50493b':'#303f39',border='#dfcba4'
      rect(border,0,0,w,h)
      c.save();c.beginPath();c.rect(17,17,w-34,h-80);c.clip()
      rect(shade(0,20,0,227,[[0,i?'#658786':'#ae7361'],[1,i?'#ddd0a0':'#f5cd86']]),0,0,w,h)
      ellipse('#ffe199',i?186:349,105,52,52)
      for(let k=0;k<3;k++){
        c.fillStyle=['#877a64','#60736a','#43594e'][k];c.beginPath();c.moveTo(0,241)
        for(let x=0;x<=w;x+=3)c.lineTo(x,148+k*28+Math.sin(x/55+k+i)*19+Math.sin(x/28+k)*9+random()*6)
        c.lineTo(w,240);c.fill()
      }
      rect(i?'#758f88':'#9b8769',0,218,w,h)
      for(let j=0;j<390;j++)rect(j%4?'#ddcd9955':'#45332452',random()*w,218+random()*120,random()*27,1+random()*3)
      if(!i){
        rect(ink,166,41,4,168)
        for(let j=0;j<5;j++){
          const y=66+j*25,r=26+4*j
          rect(ink,168-r*.62,y,r*1.24,26)
          c.beginPath();c.moveTo(168-r,y);c.lineTo(168,y-13);c.lineTo(168+r,y);c.lineTo(168,y+7);c.fill()
          for(let n=-1;n<=1;n++)rect('#dcad6e',166+n*11,y+9,4,7)
        }
        for(let j=0;j<38;j++)rect('#ffe2adcd',325+random()*45,221+random()*103,random()*36,3)
      } else {
        c.fillStyle=ink;c.beginPath();c.moveTo(56,234);c.quadraticCurveTo(290,82,535,234)
        c.lineTo(350,234);c.bezierCurveTo(348,137,234,137,230,234);c.closePath();c.fill()
        for(let j=0;j<11;j++){
          let x=110+j*36,y=164+Math.pow((x-290)/30,2)
          rect(ink,x,y-12,5,18)
        }
      }
      for(let j=0;j<20;j++){
        const x=530-random()*111,n=1+random()*10
        line('#394830',x,0,x-20,12*n,2)
        for(let k=0;k<n;k++)ellipse('#414d37',x-20*k/n,12*k,4,10,.5)
      }
      c.restore()
      type(i?'断 桥 · 春 色':'雷 峰 · 夕 照',w*.5,h-32,'bold 28px "Songti SC",serif',ink,360)
      c.strokeStyle='#994a35a0';c.lineWidth=3;c.beginPath();c.arc(493,313,43,0,7);c.stroke()
      c.beginPath();c.arc(493,313,35,0,7);c.stroke()
      type('杭州',493,315,'bold 22px serif','#994a35bb',66)
      flecks(w,h,2100)
    }))
  })
}

export function addBooks(interior){
  let seed=5421
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const map=makeSheet(random)
  const ink=new T.MeshLambertMaterial({map,color:0xe0dbd0})
  const shelves=group(interior,-2.405,0,-1.9965)
  shelves.rotation.y=Math.PI/2
  shelves.name='湖畔旧书架'
  function region(uv,i,area,rotate=false){
    const [x,y,w,h]=area
    let u=uv.getX(i),v=uv.getY(i)
    if(rotate)[u,v]=[v,1-u]
    uv.setXY(i,(x+2+(w-4)*u)/size,1-(y+2+(h-4)*(1-v))/size)
  }
  function block(p,x,y,z,w,h,d,front,other=side,end=other,vertical=false){
    const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv
    for(let i=0;i<uv.count;i++){
      const face=i>>2
      region(uv,i,face===4?front:face===2||face===3?end:other,face===4&&vertical)
    }
    return mesh(p,g,ink,x,y,z)
  }
  function panel(p,x,y,z,w,h,area,bulge=0){
    const g=new T.PlaneGeometry(w,h,bulge?8:1,1),a=g.attributes
    for(let j=0;j<a.uv.count;j++){
      const t=a.uv.getX(j)*2-1
      a.position.setZ(j,bulge*(1-t*t))
      region(a.uv,j,area)
    }
    if(bulge)g.computeVertexNormals()
    return mesh(p,g,ink,x,y,z)
  }

  const occluded=[28,1988,794,56]
  block(shelves,0,1.43,-.234,1.853,2.451,.031,occluded)
  for(const x of [-.9495,.9495]){
    block(shelves,x,1.43,0,.046,2.453,.5,grain,side,side,true)
    block(shelves,x,1.43,.251,.034,2.444,.006,grain,grain,side,true)
  }
  for(let row=0;row<5;row++){
    const y=.392+row*.456
    block(shelves,0,y,.001,1.853,.055,.502,grain,side,side)
    block(shelves,0,y+.019,.254,1.85,.009,.005,[0,1664,882,22])
    block(shelves,0,y-.032,.225,1.85,.01,.041,occluded)
  }
  block(shelves,0,2.63,0,1.853,.052,.502,grain)
  block(shelves,0,.348,.181,1.85,.038,.043,side)

  function volume(x,y,z,w,h,d,index,angle=0){
    const p=group(shelves,x,y,z)
    p.rotation.z=angle
    const cover=binding(index)
    const edge=[cover[0]+15,cover[1]+123,9,79]
    // Recessed paper block, two cloth boards and the separately curved spine.
    block(p,0,0,-d*.5,w-.006,h-.011,d-.006,edge,edge,pages)
    for(const s of [-1,1])block(p,s*(w*.5-.002),0,-d*.5,.004,h,d,edge,edge,edge)
    panel(p,0,0,.0007,w,h,cover,Math.min(.007,w*.105))
  }
  function upright(start,end,base,lean){
    let x=start,serial=0
    while(end-x>.045){
      const h=.271+random()*.112
      const a=serial===2?lean:0
      const dx=Math.abs(Math.sin(a)*h)
      const free=end-x-dx
      if(free<.037)break
      let w=Math.min(free-.004,.054+random()*.052)
      if(free-w<.044)w=Math.min(.112,free-.004)
      const span=w*Math.cos(a)+dx
      const height=h*Math.cos(a)+w*Math.abs(Math.sin(a))
      volume(x+span/2,base+height/2,.144+random()*.061,w,h,.281+random()*.052,Math.floor(random()*48),a)
      x+=span+.003+random()*.005
      serial++
    }
  }
  function stack(center,y,n){
    for(let j=0;j<n;j++){
      const w=.047+random()*.021
      volume(center+random()*.026-.013,y+w*.5,.169+random()*.025,w,.307+random()*.055,.284,Math.floor(random()*48),Math.PI*.5)
      y+=w+.001
    }
  }
  for(let i=0;i<5;i++){
    const base=.4195+i*.456
    if(i===1||i===4){
      const mid=i===1?.578:-.461
      upright(-.92,mid-.203,base,i===1?-.114:0)
      stack(mid,base,i===1?5:4)
      upright(mid+.203,.92,base,i===1?0:.125)
    }else{
      upright(-.92,.253,base,i===2?.146:0)
      upright(.255,.92,base,i===2?-.212:i===3?.121:0)
    }
  }

  // The rear of the sales cabinet faces towards the inside of the kiosk.
  const board=group(interior,0,1.695,-.7318)
  board.rotation.y=Math.PI
  board.name='售货柜背板 · 杭州明信片'
  panel(board,0,0,0,4.945,1.363,wall)
  for(let i=0;i<2;i++){
    const w=i?.402:.489,h=w*2/3
    const p=group(board,i?.953:.428,i?-.111:.026,.004)
    p.rotation.z=i?-.084:.068
    panel(p,.005,-.012,0,w+.009,h+.009,occluded)
    panel(p,0,0,.003,w,h,cards[i],.0032)
    const tape=block(p,-.012,h*.5,.008,.125,.039,.002,[925,1992,78,42])
    tape.rotation.z=i?.037:-.056
  }
  return shelves
}

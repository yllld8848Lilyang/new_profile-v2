import * as T from './vendor/three.module.min.js';
import {pi,V,add,mesh,plaque,box,cyl,rod,orb,group,material,basic,spot,halo,bake,paper,paint} from './craft.js';
import {createCounter} from './counter.js';
import {addBooks} from './books.js';
import {createMachine} from './machine.js';

function book(i) {
 return paint(256,346,(c,w,h)=>{
   const palettes=[['#deab71','#fceed2','#527264','#254e48'],['#bfd0cd','#f9f5d6','#c26455','#394d51'],['#f7d4bc','#fcf6dc','#cb7848','#433a38'],['#90bbb7','#fff0bf','#527372','#12443d']];
   const [sky,sun,mount,ink]=palettes[i%4];
   c.fillStyle='#f0e4c9';c.fillRect(0,0,w,h);
   c.fillStyle=sky;c.fillRect(10,12,236,294);
   c.fillStyle=sun;c.beginPath();c.arc(156,139,48,0,7);c.fill();
   for(let j=0;j<3;j++){
    c.fillStyle=j<1?mount:ink;c.globalAlpha=.5+j*.24;
    c.beginPath();c.moveTo(10,290);
    for(let x=10;x<=246;x++)c.lineTo(x,177+Math.sin(x/48+j+i)*39+j*37+Math.sin(x/12)*5);
    c.lineTo(246,306);c.lineTo(10,306);c.fill()
   }
   c.globalAlpha=1;c.fillStyle=ink;c.textAlign='center';c.font='bold 44px "Songti SC",serif';
   c.fillText(['西湖画报','湖 畔','旅 行','春 风','映 像','山 茶','灵 感','杭 州'][i%8],128,68);
   c.font='bold 13px serif';c.fillText('H A N G Z H O U    ·    0 '+(i+1),128,334);
 });
}
export function buildShop(scene,tex){
 const root=group(scene), interior=group(scene), exterior=group(scene);
 const face=(map)=>material('#fff4dc',{map,roughness:.6});
 const patina=material(0x78c8ff,{map:tex.enamel,bumpMap:tex.enamel,bumpScale:.013});
 const trim=material(0x134445,{metalness:.32,roughness:.53}),green=material(0x22605a,{roughness:.52}),edge=material(0x438378);
 const brass=material(0xc7904d,{roughness:.32,metalness:.63}),coal=material(0x312e27),amber=basic(0xffebaa),rack=material(0x624331);
 const panels=Array.from({length:8},(_,i)=>face(book(i)));
 const grain=paint(512,512,(c,w,h)=>{
  c.fillStyle='#af7044';c.fillRect(0,0,w,h);
  for(let i=0;i<2300;i++){
   c.strokeStyle=i%3?'#49281923':'#f5c48233';c.lineWidth=Math.random()*2;
   const x=Math.random()*820-350,y=Math.random()*h;
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+160,y+Math.random()*17,x+Math.random()*475,y+Math.random()*5);c.stroke();
  }
 });
 const wood=material(0xc89566,{map:grain,bumpMap:grain,bumpScale:.008}),oak=material(0xfff0cd,{map:grain});
 const board=(...a)=>box(root,...a);
 // Open walls with rebates and a real side doorway. Facade faces +Z.
 board(trim,0,.07,-1.9,5.7,.14,3.83);
 for(let i=0;i<16;i++)board(i%4?wood:rack,0,.146,-.165-.23*i,5.53,.035,.226);
 for(const x of [-2.75,2.75])for(const z of [-3.73,-.04]){
  board(trim,x,1.54,z,.19,3.09,.19,.025);
  board(brass,x,1.46,z+.1,.028,2.8,.02);
  board(green,x,.175,z,.234,.29,.24,.014);
 }
 board(patina,0,.54,-.4,5.39,.86,.89);
 board(trim,0,.952,-.339,5.36,.1,1.16,.016);
 board(oak,0,.989,-.333,5.33,.042,1.15,.009);
 board(brass,0,.937,.244,5.34,.022,.012);
 for(let i=0;i<6;i++){
   let x=(i-2.5)*.84;
   board(green,x,.526,.047,.79,.74,.033);
   board(patina,x,.526,.068,.743,.691,.02);
   for(const d of [-1,1])board(trim,x+d*.375,.53,.083,.024,.708,.02)
 }
 for(let s of [-1,1]){
   board(patina,s*2.58,1.7,-.36,.175,1.57,.82);
   board(brass,2.48*s,1.68,.073,.034,1.43,.035);
   board(trim,2.6*s,1.71,.07,.145,1.45,.05);
 }
 board(patina,0,2.743,-.23,5.58,.748,.55);
 board(trim,0,2.40,.071,5.51,.075,.12);
 board(patina,-2.716,1.617,-1.91,.12,2.93,3.69);
 for(const z of [-.38,-1.93,-3.44])board(trim,-2.806,1.61,z,.09,2.44,.104);
 for(const y of [.63,2.59])board(edge,-2.8,y,-1.93,.084,.088,3.2);
 for(let i=0;i<23;i++)board(i%4?green:trim,-2.795,.738+i*.081,-1.912,.055,.093,2.98).rotation.z=-.38;
 // Side door clear opening z=-2.45…-1.00.
 for(const [z,d] of [[-.52,.96],[-3.12,1.34]])board(patina,2.72,1.59,z,.13,3,d);
 for(const z of [-2.476,-.97]){
   board(trim,2.745,1.352,z,.25,2.7,.12,.02);
   board(brass,2.878,1.31,z,.021,2.57,.033);
 }
 board(patina,2.72,2.81,-1.73,.15,.57,1.6);board(trim,2.755,2.52,-1.73,.206,.102,1.66);
 board(oak,2.72,.125,-1.736,.42,.081,1.5);
 board(coal,2.985,.046,-1.736,.35,.084,1.67);
 // The leaf slides outside the rear wall, clear of the walking surface.
 board(trim,2.91,2.529,-2.45,.194,.122,3.0);
 board(brass,3.014,2.481,-2.45,.015,.019,2.99);
 const door=group(scene,2.952,.174,-2.415);
 box(door,trim,0,.533,.69,.08,1.065,1.38);
 box(door,green,.055,.545,.69,.04,.89,1.17);
 for(const z of [.043,1.356])box(door,trim,0,1.145,z,.099,2.29,.11);
 box(door,trim,0,2.237,.69,.108,.11,1.46);
 box(door,brass,0,1.061,.695,.103,.038,1.455);
 box(door,material(0x96d8cf,{transparent:true,opacity:.16,roughness:.14,metalness:.4,depthWrite:false}),0,1.62,.69,.036,1.12,1.28);
 box(door,trim,0,1.655,.685,.091,1.09,.033);
 for(const s of [-1,1]){
  rod(door,brass,V(0,.895,1.27),V(s*.133,.895,1.27),.022);
  orb(door,brass,s*.124,.895,1.27,.052)
 }
 const doorSign=basic('#ffe2a9',{map:paper('营 业 中',512,195,'#9a3024')});
 plaque(door,doorSign,.067,1.57,.69,.58,.205,pi/2);
 for(const x of [-1,1])rod(door,brass,V(.052,1.68,.69+x*.27),V(.052,1.973,.69),.006);
 // Roof, overhanging eaves and the long picture window behind the desk.
 board(patina,0,.561,-3.76,5.48,.997,.15);
 board(patina,0,2.871,-3.76,5.48,.5,.13);
 board(trim,0,1.04,-3.71,5.48,.094,.252);
 board(oak,0,1.092,-3.676,5.48,.037,.297);
 for(const x of [-2.23,2.23]){
   board(patina,x,1.795,-3.75,.95,1.73,.143);
   board(green,Math.sign(x)*1.77,1.82,-3.736,.102,1.64,.215);
 }
 board(trim,0,2.601,-3.72,5.53,.09,.2);
 for(let i=0;i<17;i++)board(wood,0,3.06,-.111-i*.231,5.5,.1,.227);
 board(trim,0,3.17,-1.85,6.31,.18,4.54,.065);
 board(edge,0,3.263,-1.85,6.327,.049,4.56,.021);
 board(brass,0,3.124,.424,6.17,.026,.012);
 board(trim,0,2.81,.121,3.21,.549,.15,.032);
 board(brass,0,2.81,.206,3.14,.488,.045,.018);
 const signMap=paper('西 湖 报 亭',1440,216,'#183a33','#ffebbd');
 plaque(root,basic('#fff2d6',{map:signMap}),0,2.812,.231,3.061,.44);
 for(const x of [-2.05,2.05])for(const y of [2.72,2.79,2.86])board(brass,x,y,.067,.711,.019,.028);
 const petrol=material(0x2d746d,{side:T.DoubleSide}),cream=material(0xf2deae,{side:T.DoubleSide});
 // Sewn scallops and a curved, striped awning.
 for(let i=0;i<21;i++){
   const mat=i%2?cream:petrol, w=5.48/21,x=(i-10)*w;
   const cloth=new T.PlaneGeometry(w,1,8,8),a=cloth.attributes.position;
   for(let k=0;k<a.count;k++){
    const f=.5-a.getY(k),u=a.getX(k)/w;
    a.setXYZ(k,u*w,2.55-f*.266-Math.sin(f*pi)*.044+.011*Math.cos(u*2*pi),.08+f*.844)
   }
   cloth.computeVertexNormals();mesh(root,cloth,mat,x,0,0);
   const end=new T.Shape();end.moveTo(-w/2,.02);end.lineTo(w/2,.02);end.lineTo(w/2,-.094);
   end.bezierCurveTo(w/2,-.225,-w/2,-.225,-w/2,-.094);end.closePath();
   mesh(root,new T.ShapeGeometry(end),mat,x,2.28,.924);
 }
 for(const side of [-1,1])rod(root,brass,V(side*2.62,1.85,.08),V(side*2.62,2.26,.915),.016);
 rod(root,coal,V(-2.71,2.285,.911),V(2.71,2.285,.911),.019);
 const arrow=basic(0xffebc8,{map:paper('简历 →',480,222)});
 box(root,brass,2.656,1.638,.146,.413,.219,.067,.015);
 plaque(root,arrow,2.656,1.638,.182,.394,.198);
 // Paper resume notice on the pier beside the door.
 const stand=group(exterior,2.84,1.53,-.498);stand.rotation.y=pi/2;
 box(stand,oak,0,0,0,.608,.771,.081,.021);
 const cv=paint(512,650,(c,w,h)=>{
  c.fillStyle='#ffedbc';c.fillRect(0,0,w,h);
  c.strokeStyle='#25483a';c.lineWidth=3;c.strokeRect(15,15,w-30,h-30);
  c.fillStyle='#264337';c.textAlign='center';c.font='bold 61px "Songti SC"';c.fillText('个 人 简 历',256,128);
  c.font='italic 57px Georgia';c.fillText('Lily Yang',256,213);
  c.font='bold 40px "Songti SC"';c.fillText('杨 莉',256,294);
  c.fillRect(63,336,386,2);c.font='31px "PingFang SC",sans-serif';c.fillText('AI 产品  ·  营销与运营',256,416);
  c.font='bold 25px Georgia';c.fillStyle='#b35533';c.fillText('H A N G Z H O U',256,557);
 });
 plaque(stand,basic('#fff4d6',{map:cv}),0,0,.044,.555,.701);
 // Newspaper rack under the willow, with individually illustrated covers.
 const news=group(exterior,-3.64,0,.479);news.rotation.y=-.24;
 for(const s of [-1,1]){
   rod(news,rack,V(s*.65,.031,.24),V(s*.65,1.846,-.17),.039);
   rod(news,rack,V(s*.65,.025,-.387),V(s*.65,1.38,-.095),.032)
 }
 for(let i=0;i<3;i++){
   const z=.165-.118*i;
   box(news,wood,0,.29+i*.47,z,1.35,.087,.212,.015);
   for(let j=0;j<4;j++){
     const book=group(news,(j-1.5)*.305,.521+i*.47,z-.068);
     book.rotation.x=-.23;book.rotation.z=Math.sin(6*i+j)*.053;
     box(book,sandpaper,0,0,0,.284,.41,.066);
     plaque(book,panels[(i*4+j+i)%8],0,0,.035,.283,.409);
   }
   rod(news,brass,V(-.646,.374+i*.47,z+.063),V(.646,.374+i*.47,z+.063),.009)
 }
 plaque(news,basic('#ffdfad',{map:paper('湖 畔 报 刊',640,96)}),0,1.792,-.153,1.318,.187);
 spot(news,0,.01,0,2,.92);
 // Work surface, folders, pencil cup, task lamp and capsule cabinet.
 box(interior,oak,.45,.903,-3.168,3.83,.11,1.036,.03);
 for(const x of [-1.326,2.22])for(const z of [-3.52,-2.83])box(interior,rack,x,.532,z,.11,.745,.11);
 for(const i of [0,1]){
  const file=group(interior,.151+i*.791,.974,-3.066);
  file.rotation.y=i?.095:-.121;
  box(file,sandpaper,0,0,0,.68,.022,.491,.009);
  box(file,folder,0,.015,0,.704,.01,.49,.008);
  const cover=plaque(file,face(paper(i?'InsightLoop':'滴 滴',640,186,'#3b3428',i?'#b6c782':'#f3995d',false)),0,.022,-.131,.47,.117);
  cover.rotation.x=-pi/2;
  for(let j=0;j<3;j++){
    const o=box(file,i?sandpaper:coupon,(j-1)*.139,.022+j*.002,.05,.23,.002,.124);
    o.rotation.y=(j-1)*.18;
  }
  spot(file,0,-.013,0,.974,.751)
 }
 const lamp=group(interior,1.819,.963,-3.294);
 cyl(lamp,brass,0,.021,0,.192,.21,.036);cyl(lamp,green,0,.052,0,.12,.184,.046);
 const elbow=V(.151,.5,-.03),tip=V(-.182,.78,0);
 rod(lamp,brass,V(0,0,0),elbow,.025);rod(lamp,brass,elbow,tip,.025);
 orb(lamp,brass,...elbow.toArray(),.063);
 const shade=group(lamp,...tip.toArray());shade.rotation.z=-.38;
 cyl(shade,green,0,-.082,0,.071,.215,.183,36);cyl(shade,brass,0,-.171,0,.218,.218,.015,36);
 cyl(shade,amber,0,-.181,0,.205,.205,.009,36);orb(shade,amber,0,-.176,0,.059);halo(shade,0,-.24,0,.474);
 cyl(interior,green,-.496,1.076,-3.213,.084,.079,.234);
 for(let i=0;i<8;i++)rod(interior,i%2?brass:coal,V(-.496,1.123,-3.213),V(-.49+Math.sin(i)*.112,1.326+.066*Math.cos(i*25),-3.213+Math.cos(i)*.091),.009);
 for(let i=0;i<5;i++)box(interior,i%2?trim:sandpaper,-.938,.992+.049*i,-3.1,.437,.046,.36).rotation.y=.22*Math.sin(i);
 for(const i of [-1,1])for(const j of [-1,1])rod(interior,wood,V(.3+i*.209,.181,-2.325+j*.209),V(.3+i*.135,.655,-2.325+j*.135),.03);
 cyl(interior,oak,.3,.667,-2.325,.28,.269,.088,36);
 const standX=-.262,standZ=-1.51;
 box(interior,trim,standX,.455,standZ,.95,.679,1.01,.03);
 box(interior,oak,standX,.805,standZ,1.119,.096,1.113,.019);
 box(interior,brass,.29,.789,standZ,.016,.022,1.111);
 spot(interior,standX+.082,.856,standZ,1.21,1.13);
 const machine=createMachine();
 add(scene,machine.root,standX,.854,standZ);machine.root.rotation.y=pi/2+.113;
 addBooks(interior);
 // Sockets, glass bulbs and warm reflected light.
 for(const [x,z] of [[0,.05],[-1.705,.05],[1.705,.05]]){
  rod(root,coal,V(x,2.41,z),V(x,2.245,z),.012);
  cyl(root,brass,x,2.219,z,.054,.168,.092);cyl(root,amber,x,2.169,z,.158,.158,.012);
  orb(root,amber,x,2.145,z,.063);halo(root,x,2.12,z+.067,.67,'#ffac3e',.78);
  add(scene,new T.PointLight(0xffbd6d,x?1.48:2.12,2.16,1.55),x,2.043,.1);
 }
 for(let i=0;i<13;i++){
  const x=(i-6)*.424,y=2.07+.082*(x/2.56)**2;
  if(i)rod(root,coal,V(x-.424,2.075+.082*((x-.424)/2.56)**2,.772),V(x,y,.772),.005);
  cyl(root,coal,x,y-.019,.772,.018,.018,.041,8);orb(root,amber,x,y-.067,.772,.039);halo(root,x,y-.073,.795,.305,'#ff9c38',.83)
 }
 add(scene,new T.PointLight(0xffb253,1.65,3.37,1.84),1.423,1.564,-3.113);
 add(scene,new T.PointLight(0xffd2a2,2.72,3.92,1.68),.65,2.3,-1.89);
 add(scene,new T.PointLight(0xffb564,2.52,3.6,1.45),3.27,2.17,-1.657);
 add(scene,new T.PointLight(0xffb559,3.7,4.51,1.78),-.32,1.21,1.074);
 orb(root,amber,2.985,2.67,-1.743,.092);halo(root,3.035,2.67,-1.744,.72);
 rod(root,brass,V(2.77,2.84,-1.744),V(2.985,2.84,-1.744),.02);
 cyl(root,trim,2.985,2.784,-1.744,.048,.182,.102);
 for(const [x,z,w,d] of [[0,-.51,10,3.4],[-2.69,-1.9,1.7,7],[2.7,-1.89,1.7,7],[-4.51,-.64,3.83,3.43]])spot(scene,x,.012,z,w,d);
 spot(scene,0,.017,.687,7.79,3.57,0xffac49,.34,true);
 spot(scene,1.5,.962,-3.14,1.45,.963,0xffb456,.3,true);
 for(const part of [root,exterior,interior,door]){
  part.traverse(o=>{if(o.isMesh&&!o.material.transparent&&!o.material.isMeshBasicMaterial){o.castShadow=true;o.receiveShadow=true}});
  bake(part);
 }
 scene.add(createCounter());
 return {door,machine}
}
const sandpaper=material(0xefdcb2),folder=material(0xb8854e),coupon=material(0xc96e47);

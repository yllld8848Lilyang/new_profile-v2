import {Raycaster,Box3,Vector3,Plane} from './vendor/three.module.min.js';
import {V} from './craft.js';
import {world} from './world.js';
import {visibleFloor} from './walk.js';
import {route} from './route.js';
import {createGacha} from './gacha.js';
import {createPaper} from './paper.js';
import {createSound} from './sound.js';

const $=s=>document.querySelector(s);
const body=document.body,canvas=$('#world'),dialog=$('dialog');
const paper=createPaper(),sound=createSound();
function openSharedProject(){
  if(location.hash==='#fusion')paper.show('fusion');
}
openSharedProject();
window.addEventListener('hashchange',openSharedProject);
for(const page of ['index','cv','guide']) $('#'+page).onclick=()=>paper.show(page);
const mute=$('#sound');
mute.onclick=()=>{
  const on=sound.toggle();
  mute.setAttribute('aria-pressed',String(on));
  mute.title=on?'关闭环境声':'开启环境声';
  mute.setAttribute('aria-label',mute.title);
  mute.querySelector('use').setAttribute('href',on?'#music':'#silent');
};
$('#full').hidden=!document.fullscreenEnabled;
$('#full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{$('#full').hidden=true}
};

function start(scene){
  const path=route(scene.camera,sound),gacha=createGacha(scene,sound,paper);
  const advance=$('#advance'),pad=$('#pad'),stick=$('#stick');
  const pins=[$('#target'),$('#extra'),$('#extra').cloneNode(true),$('#extra').cloneNode(true)];
  pins[2].id='file';pins[3].id='exit';pins[1].after(...pins.slice(2));
  const keys=new Set(),eye=scene.camera.position;
  const caps=[...document.querySelectorAll('kbd')];
  let time=0,previous=0,drag=null,joystick=null,walkX=0,walkY=0,lastUI='';
  let targets=[],next=1;
  function releasePad(){
    joystick=null;walkX=walkY=0;
    stick.style.transform='';pad.classList.remove('held');
  }
  function resetInput(){
    keys.clear();releasePad();drag=null;
    caps.forEach(el=>el.classList.remove('held'));
    canvas.style.cursor='';
  }
  function go(i){
    if(dialog.open)return;
    resetInput();
    gacha.focus(false);
    path.go(i,time);
  }
  function leave(){
    resetInput();gacha.focus(false);path.leave(time);
  }
  function hold(){
    resetInput();path.stop();
    $('#live').textContent='已停下，可以拖动环顾';
  }
  function hit(label,point,action,box){
    return {label,point,action,bounds:new Box3(V(...box.slice(0,3)),V(...box.slice(3)))};
  }
  const front=[-2.84,.06,-.04,2.84,3.27,.39];
  const shop=hit('走近报亭',V(0,1.42,.2),()=>go(1),front);
  const around=hit('绕到门口',V(1.94,1.53,.17),()=>go(2),front);
  const rack=hit('作品目录',V(-3.64,1.12,.53),()=>paper.show('index'),[-4.42,.08,.18,-2.88,2,.9]);
  const door=hit('进店看看',V(3.06,1.32,-1.72),()=>go(3),[2.7,.16,-2.46,3.02,2.5,-.995]);
  const cv=hit('个人简历',V(2.9,1.362,-.495),()=>paper.show('cv'),[2.77,1.12,-.82,2.93,1.96,-.176]);
  const inside=[
    hit('试试扭蛋机',scene.machine.knob,()=>go(4),[-.73,.81,-2.01,.32,2.27,-1.02]),
    hit('滴滴',V(.151,1,-3.066),()=>paper.show('didi'),[-.198,.958,-3.35,.517,1.12,-2.76]),
    hit('InsightLoop',V(.942,1,-3.066),()=>paper.show('insightloop'),[.58,.958,-3.35,1.3,1.12,-2.76]),
    hit('走出报亭',V(2.81,1.32,-1.72),()=>go(2),[2.7,.16,-2.46,3.02,2.5,-.995])
  ];
  const ray=new Raycaster(),intersection=new Vector3(),ground=new Plane(V(0,1,0),0);
  function pick(e){
    if(path.moving||gacha.active)return;
    ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},scene.camera);
    let nearest=null,distance=Infinity;
    for(const item of targets){
      if(!ray.ray.intersectBox(item.bounds,intersection))continue;
      const d=intersection.distanceToSquared(ray.ray.origin);
      if(d<distance){distance=d;nearest=item}
    }
    return nearest;
  }
  function clickScene(e){
    const object=pick(e);
    if(object){object.action();return}
    ground.constant=path.indoors?-.165:0;
    if(ray.ray.direction.y>=0||!ray.ray.intersectPlane(ground,intersection))return;
    const {x,z}=intersection;
    if(visibleFloor(eye,{x,z}))path.walkTo({x,z},time);
  }
  function updateUI(){
    const station=path.station,indoors=path.indoors;
    const side=eye.x>2.89&&eye.z<1.15;
    const frontView=eye.z>.31;
    next=indoors?4:side&&Math.abs(eye.z+1.72)<2.3&&eye.x<6.2?3:
      (eye.z<4.45||eye.x>3.38)?2:1;
    const state=[station,indoors,side,frontView,next,path.moving,path.machine].join('/');
    if(lastUI===state)return;
    lastUI=state;
    body.dataset.station=String(station);
    body.classList.toggle('moving',path.moving);
    if(gacha.active!==path.machine){resetInput();gacha.focus(path.machine)}
    const label=path.moving?'停在这里':['','走近报亭','绕到门口','进店看看','试试扭蛋机'][next];
    advance.querySelector('span').textContent=label;
    advance.querySelector('use').setAttribute('href',path.moving?'#pause':'#arrow');
    targets=path.moving||path.machine?[]:indoors?inside:
      side?[door,cv]:frontView?[next===1?shop:around,rack]:[];
    pins.forEach((pin,i)=>{
      const item=targets[i];pin.hidden=!item;
      if(!item)return;
      pin.querySelector('span').textContent=item.label;
      pin.setAttribute('aria-label',item.label);
      pin.onclick=item.action;
    });
  }
  function place(){
    const used=[];
    targets.forEach((item,i)=>{
      if(item===around)item.point.x=Math.min(1.94,1.48*innerWidth/innerHeight);
      const {x,y,visible}=scene.project(item.point),pin=pins[i];
      pin.hidden=!visible||y<65||y>innerHeight-76||x<20||x>innerWidth-20||
        used.some(([u,v])=>Math.hypot(u-x,v-y)<52);
      if(!pin.hidden){
        used.push([x,y]);
        pin.style.left=x+'px';pin.style.top=y+'px';
      }
    });
    gacha.place();
  }
  $('#home').onclick=()=>go(0);
  $('#leave').onclick=leave;
  advance.onclick=()=>path.moving?hold():go(next);

  // A drag rotates the view, even when another finger is on the thumbstick.
  canvas.onpointerdown=e=>{
    if(gacha.active||e.button!==0||drag)return;
    const stopped=path.moving;
    if(stopped)hold();
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false,stopped};
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor='grabbing';
  };
  canvas.onpointermove=e=>{
    if(!drag){
      canvas.style.cursor=gacha.active?'default':path.moving||pick(e)?'pointer':'';
      return;
    }
    if(e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<4)return;
    drag.moved=true;drag.x=e.clientX;drag.y=e.clientY;
    path.pan(dx,dy);
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return;
    const click=e.type==='pointerup'&&!drag.moved&&!drag.stopped;
    drag=null;canvas.style.cursor='';
    if(click)clickScene(e);
  };
  function steer(e){
    if(joystick!==e.pointerId)return;
    const r=pad.getBoundingClientRect(),reach=r.width*.342;
    const dx=e.clientX-r.left-r.width*.5,dy=e.clientY-r.top-r.height*.5;
    const size=Math.hypot(dx,dy),scale=Math.max(size,reach);
    walkX=size>3?dx/scale:0;walkY=size>3?-dy/scale:0;
    stick.style.transform='translate('+walkX*reach+'px,'+(-walkY*reach)+'px)';
  }
  pad.onpointerdown=e=>{
    if(joystick!==null||e.button!==0)return;
    e.preventDefault();path.stop();joystick=e.pointerId;
    pad.setPointerCapture(joystick);pad.classList.add('held');steer(e);
  };
  pad.onpointermove=steer;
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
    if(e.pointerId===joystick)releasePad();
  };
  window.addEventListener('wheel',e=>{
    if(dialog.open||e.ctrlKey||gacha.active)return;
    e.preventDefault();
    const unit=e.deltaMode===1?22:e.deltaMode===2?220:1;
    const scale=unit*(path.indoors?.0027:.0052);
    path.wheel(e.deltaX*scale,e.deltaY*scale);
  },{passive:false});
  const movement=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  function lightKeys(){
    for(const el of caps)el.classList.toggle('held',keys.has('Key'+el.textContent));
  }
  window.addEventListener('keydown',e=>{
    if(dialog.open||e.metaKey||e.altKey||e.ctrlKey)return;
    if((e.code==='Space'&&path.moving)||e.code==='Escape'){
      if(e.repeat)return;
      e.preventDefault();
      if(gacha.active)leave();else hold();
      return;
    }
    if(/^Digit[1-5]$/.test(e.code)||e.code==='Home'){
      if(!e.repeat)go(e.code==='Home'?0:Number(e.code.at(-1))-1);
      return;
    }
    if(!movement.includes(e.code)||gacha.active)return;
    e.preventDefault();
    if(!e.repeat){path.stop();keys.add(e.code);lightKeys()}
  });
  window.addEventListener('keyup',e=>{if(keys.delete(e.code))lightKeys()});
  window.addEventListener('blur',resetInput);
  const down=code=>keys.has(code)?1:0;
  function render(now){
    const dt=previous?Math.min(.18,(now-previous)/1000):0;
    previous=now;
    if(!document.hidden&&(!dialog.open||!body.classList.contains('loaded'))){
      time+=dt;
      const input={
        forward:walkY+Math.max(down('KeyW'),down('ArrowUp'))-Math.max(down('KeyS'),down('ArrowDown')),
        right:walkX+down('KeyD')-down('KeyA'),
        turn:down('ArrowRight')-down('ArrowLeft'),
        tilt:down('KeyE')-down('KeyQ')
      };
      const opening=path.tick(time,dt,input);
      updateUI();
      scene.frame(time,opening,gacha.update(dt),path.target);
      place();
      if(!body.classList.contains('loaded'))body.classList.add('loaded');
    }else if(keys.size||joystick!==null||drag)resetInput();
    requestAnimationFrame(render);
  }
  document.addEventListener('visibilitychange',()=>{previous=0;resetInput()});
  render(performance.now());
}
world(canvas).then(start).catch(err=>{
  console.error(err);
  const screen=$('#loading');
  screen.querySelector('p').textContent='无法载入 3D 场景，请使用支持 WebGL 2 的浏览器。';
  const browse=document.createElement('button');
  browse.className='cta';browse.textContent='直接看作品目录';
  browse.onclick=()=>paper.show('index');
  screen.append(browse);
});

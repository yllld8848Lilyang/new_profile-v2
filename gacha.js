// The 3D mechanism drives the hit targets too. No fixed screen coordinates.
const $ = selector => document.querySelector(selector);
const tau = Math.PI * 2;
const clamp = x => Math.min(1,Math.max(0,x));
const ease = x => x*x*(3-2*x);
const sets = [['biskery','luozi'],['insightloop','house'],['zeekr','rush']];
const labels = {
  idle: ['顺时针拖动机器上的旋钮，或点击下方按钮。','转动旋钮'],
  turning: ['旋钮在转，玻璃罐里的胶囊也跟着动了。','转动中…'],
  falling: ['有一颗胶囊正滚向托盘。','出蛋中…'],
  ready: ['扭到了！点一下托盘里的胶囊，揭开它。','打开胶囊'],
  opening: ['看看里面藏着什么。','打开中…']
};

export function createGacha(scene, sound, paper){
  const ticket=$('#gacha'), dial=$('#dialHit'), egg=$('#egg'), button=$('#spin');
  const choices=[...document.querySelectorAll('[data-theme]')];
  const params={angle:0,drop:-1,open:0,theme:0,project:null};
  const recent=[];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let active=false,phase='idle',elapsed=0,drag=null,from=0;
  function change(next){
    elapsed=0;
    phase=next;
    ticket.dataset.phase=phase;
    const result=phase==='result';
    $('#before').hidden=result;
    $('#after').hidden=!result;
    dial.hidden=!active||phase!=='idle';
    egg.hidden=!active||phase!=='ready';
    choices.forEach((b,i)=>{
      b.disabled=phase!=='idle';
      b.setAttribute('aria-pressed',String(params.theme===i));
    });
    button.disabled=phase!=='idle'&&phase!=='ready';
    if(result){
      const {id,title,tagline}=params.project;
      $('#after h2').textContent=title;
      const cover=$('#after img');
      cover.src='./art/'+id+'.jpg';
      cover.alt=title+' · 作品画面';
      $('#after p').textContent=tagline;
      ticket.setAttribute('aria-label','抽到的作品 · '+title);
      ticket.removeAttribute('aria-labelledby');
      $('#live').textContent='抽到了'+title;
    }else{
      ticket.setAttribute('aria-labelledby','gTitle');
      $('#prompt').textContent=labels[phase][0];
      $('#spin span').textContent=labels[phase][1];
    }
  }
  function reset() {
    drag=null;
    Object.assign(params,{angle:0,drop:-1,open:0,project:null});
    change('idle');
  }
  function setAngle(a){
    const teeth=x=>Math.floor(x*15/tau);
    if (teeth(a)>teeth(params.angle))sound.play('tick');
    params.angle=Math.min(a,tau);
  }
  function spin(){
    if(!active||phase!=='idle')return;
    drag=null;
    const options=sets[params.theme].filter(id=>id!==recent[params.theme]);
    // The printed card and the article share this draw until the next reset.
    const id=options[Math.floor(Math.random()*options.length)];
    const {title,tagline}=paper.works[id];
    params.project={id,title,tagline};
    from=params.angle;
    change('turning');
  }
  function open(){
    if(!active || phase!=='ready')return;
    sound.play('pop');
    change('opening');
  }
  button.onclick=()=>phase==='ready'?open():spin();
  egg.onclick=open;
  $('#again').onclick=()=>{reset();choices[params.theme].focus({preventScroll:true})};
  $('#read').onclick=()=>{if(phase==='result')paper.show(params.project.id)};
  choices.forEach((choice,i)=>choice.onclick=()=>{
    if(!active||phase!=='idle')return;
    params.theme=i;reset();sound.play('tick');
  });
  // Measure angles about the projected axis in screen space. Unwrap at ±π.
  dial.onpointerdown=e=>{
    if(!active||phase!=='idle'||e.button!==0||drag)return;
    const rect=dial.getBoundingClientRect();
    const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    const dx=e.clientX-cx,dy=e.clientY-cy;
    drag={id:e.pointerId,cx,cy,startX:e.clientX,startY:e.clientY,moved:false,
      prev:Math.hypot(dx,dy)>6?Math.atan2(dy,dx):null};
    dial.setPointerCapture(e.pointerId);
    dial.classList.add('gripped');
    e.preventDefault();
  };
  dial.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4)drag.moved=true;
    if(!drag.moved)return;
    const x=e.clientX-drag.cx,y=e.clientY-drag.cy;
    if(Math.hypot(x,y)<6){drag.prev=null;return}
    const cur=Math.atan2(y,x);
    if(drag.prev!==null){
      const d=cur-drag.prev;
      setAngle(Math.max(0,params.angle+Math.atan2(Math.sin(d),Math.cos(d))));
    }
    drag.prev=cur;
    $('#prompt').textContent=params.angle>.02?'旋钮已转过 '+Math.round(360*params.angle/tau)+'°，松手后自动转完。':'沿圆环顺时针转动旋钮。';
    if(params.angle>=tau-.025)spin();
  };
  function release(e){
    dial.classList.remove('gripped');
    if(!drag||e.pointerId!==drag.id)return;
    const complete=(!drag.moved||params.angle>.11)&&e.type==='pointerup';
    drag=null;
    if(complete)spin();
    else {params.angle=0;change('idle')}
  }
  dial.onpointerup=dial.onpointercancel=dial.onlostpointercapture=release;
  dial.onclick=e=>{if(!e.detail)spin()};
  function update(dt){
    if(!active)return params;
    elapsed+=dt*(motion.matches?3:1);
    if(phase==='turning'){
      const f=clamp(elapsed/(.16+1.06*(1-from/tau)));
      setAngle(from+(tau-from)*ease(f));
      if(f>=1){params.drop=0;change('falling')}
    }else if(phase==='falling'){
      const f=clamp(elapsed/1.4);
      if(params.drop<.46&&f>=.46)sound.play('drop');
      params.drop=f;
      if(f>=1)change('ready');
    }else if(phase==='opening'){
      params.open=clamp(elapsed);
      if(params.open>=1){recent[params.theme]=params.project.id;change('result')}
    }
    return params;
  }
  function place(){
    const node=phase==='idle'?dial:phase==='ready'?egg:null;
    if(!active||!node)return;
    const p=scene.project(node===dial?scene.machine.knob:scene.machine.prize);
    const size=Math.max(46,innerHeight*(node===dial?.203:.134)/clampZoom());
    node.style.cssText='left:'+p.x+'px;top:'+p.y+'px;width:'+size+'px;height:'+size+'px';
  }
  function clampZoom(){
    return Math.min(1.4,Math.max(1,1.46*innerHeight/innerWidth));
  }
  function focus(on){
    if(active===on)return;
    active=on;
    ticket.hidden=$('#leave').hidden=!on;
    document.body.classList.toggle('machine',on);
    dial.classList.remove('gripped');
    reset();
  }
  return {focus,place,update,get active(){return active},get busy(){return !!drag||['turning','falling','opening'].includes(phase)}};
}

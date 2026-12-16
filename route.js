import {canStand,clear,findPath,gate,inside,length,stride} from './walk.js';

const rad=Math.PI/180;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const lerp=(a,b,f)=>a+(b-a)*f;
const ease=f=>clamp(f)**2*(3-2*clamp(f));
const blendAngle=(a,b,f)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
const between=(a,b,t)=>({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t)});

// Optional destinations, never a restriction on the player's position.
const views=[
  [-5.95,8.84,17.1,0],[.02,3.12,0,6.8],[4.87,-1.54,-86,-3],
  [1.77,-1.18,-44,-5],[1.68,-1.74,-96.48,-3]
].map(([x,z,yaw,pitch],i)=>({x,z,yaw:yaw*rad,pitch:pitch*rad,focus:i===4?1:0}));

// Round a corner only when the whole curve stays within the walkable area.
function smoothPath(nodes){
  const points=[nodes[0]];
  for(let i=1;i<nodes.length-1;i++){
    const a=nodes[i-1],b=nodes[i],c=nodes[i+1],da=length(a,b),dc=length(b,c);
    let r=Math.min(.62,da*.44,dc*.44);
    while(r>.04){
      const l=between(b,a,r/da),h=between(b,c,r/dc);
      const arc=Array.from({length:15},(_,j)=>{
        const t=j/14;
        return between(between(l,b,t),between(b,h,t),t);
      });
      if(arc.every((p,i)=>canStand(p.x,p.z)&&(!i||clear(arc[i-1],p)))){
        points.push(...arc);break;
      }
      r*=.48;
    }
    if(r<=.04)points.push(b);
  }
  points.push(nodes.at(-1));
  let total=0;
  const distances=points.map((p,i)=>i?(total+=length(points[i-1],p)):0);
  return {total,at(d){
    let i=1;
    while(i<points.length-1&&d>distances[i])i++;
    return between(points[i-1],points[i],clamp((d-distances[i-1])/(distances[i]-distances[i-1]||1)));
  }};
}

export function route(camera,sound){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let pose={...views[0]},trip=null,view=0,returnPose=null;
  let walk=0,lastStep=0,door=0,doorOpen=false,sway=0;
  let scrollX=0,scrollZ=0;
  const isInside=()=>inside(pose.x,pose.z);
  function zone(){
    if(view!==null)return view;
    if(isInside())return 3;
    if(pose.x>2.8&&pose.z<.5)return 2;
    return pose.z<4.45?1:0;
  }
  function stop(){
    trip=null;scrollX=scrollZ=0;
    if(view!==4)view=null;
  }
  function begin(to,index,time,instant=false){
    const from={...pose};
    const crossing=isInside()!==inside(to.x,to.z);
    const points=[from];
    function via(target){
      const segment=findPath(points.at(-1),target);
      if(!segment)return false;
      points.push(...segment.slice(1));return true;
    }
    // Approach the middle of the threshold if the destination lies beyond it.
    if(crossing&&length(from,gate)>1.18&&length(to,gate)>.7){
      const outer={x:4.36,z:-1.69},inner={x:2.19,z:-1.7};
      const portal=isInside()?[inner,outer]:[outer,inner];
      if(length(from,portal[0])>.6)via(portal[0]);
      via(portal[1]);
    }
    if(!via(to))return false;
    const path=smoothPath(points);
    const turn=Math.abs(blendAngle(from.yaw,to.yaw,1)-from.yaw);
    const speed=path.total<2.5?1.72:Math.min(3.6,2.1+path.total*.16);
    const duration=instant||reduced.matches?0:Math.max(.23,path.total/speed+.22,turn*.54,
      Math.abs(from.pitch-to.pitch)*.88,Math.abs(from.focus-to.focus)*.88);
    scrollX=scrollZ=0;
    trip={path,from,to,index,time,duration,crossing,progress:0};
    view=null;
    return true;
  }
  function go(i,time,instant=false){
    if(!views[i])return false;
    if(i===4&&view!==4){
      returnPose=isInside()&&pose.focus<.1?{...pose}:views[3];
    }
    return begin(views[i],i,time,instant);
  }
  function leave(time){
    const to=returnPose||views[3];returnPose=null;
    return begin(to,to===views[3]?3:null,time);
  }
  function walkTo(point,time){
    if(!canStand(point.x,point.z)||length(pose,point)<.09)return false;
    return begin({...pose,x:point.x,z:point.z,focus:0},null,time);
  }
  function pan(dx,dy){
    stop();
    pose.yaw-=dx*.0042;
    pose.pitch=clamp(pose.pitch+dy*.0042,-1.23,1.13);
  }
  function wheel(right,forward){
    if(trip)stop();
    view=null;
    scrollX=clamp(scrollX+right,-.86,.86);
    scrollZ=clamp(scrollZ+forward,-.86,.86);
  }
  function travel(time){
    const {path,from,to,index,duration,crossing}=trip;
    const f=duration?clamp((time-trip.time)/duration):1;
    if(f>=1){pose={...to};view=index;trip=null;return}
    const t=f<.16?f*f/.2688:f>.84?1-(1-f)*(1-f)/.2688:(f-.08)/.84;
    const p=path.at(t*path.total);
    pose.x=p.x;pose.z=p.z;
    pose.pitch=lerp(from.pitch,to.pitch,ease(f));
    const end=blendAngle(from.yaw,to.yaw,1);
    let aim=lerp(from.yaw,end,ease(f));
    if(index!==null&&path.total>3.3){
      // Keep the shop in view when walking a long way round to the door.
      const focal=index===0?{x:0,z:0}:index===1?{x:0,z:-.4}:gate;
      const look=Math.atan2(focal.x-p.x,p.z-focal.z);
      const influence=ease(t/.21)*ease((1-t)/.34);
      const weight=crossing?ease((p.x-gate.x)/1.32):ease(length(p,focal)/1.4);
      aim+=Math.sin(look-aim)*influence*weight;
    }
    // Budget enough of the turn for the arrival. Starting with one's back to
    // the shop must not cause a 180° jump when the heading wraps around.
    const rate=2.14*duration;
    const step=rate*(t-trip.progress),remaining=rate*(1-t);
    pose.yaw=clamp(clamp(aim,pose.yaw-step,pose.yaw+step),end-remaining,end+remaining);
    trip.progress=t;
    pose.focus=lerp(from.focus,to.focus,ease(to.focus>from.focus?(t-.6)/.4:t/.42));
  }
  function tick(time,dt,input={}){
    const {forward=0,right=0,turn=0,tilt=0}=input;
    const before={x:pose.x,z:pose.z};
    const manual=forward||right||turn||tilt;
    if(manual)stop();
    const instant=trip?.duration===0;
    if(trip)travel(time);
    else if(view!==4){
      pose.focus=Math.max(0,pose.focus-dt*3);
      pose.yaw+=turn*dt*1.85;
      pose.pitch=clamp(pose.pitch+tilt*dt*1.22,-1.23,1.13);
      const step=Math.min(dt,.095)*(isInside()?1.32:2.52)/Math.max(1,Math.hypot(forward,right));
      const k=reduced.matches?1:1-Math.exp(-dt*24);
      const fw=forward*step+scrollZ*k,side=right*step+scrollX*k;
      scrollZ=Math.abs(scrollZ*(1-k))<.0004?0:scrollZ*(1-k);
      scrollX=Math.abs(scrollX*(1-k))<.0004?0:scrollX*(1-k);
      if(fw||side){
        const sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw);
        stride(pose,fw*sin+side*cos,-fw*cos+side*sin);
      }
    }
    const distance=instant?0:length(before,pose);
    walk+=distance;
    if(walk-lastStep>.69){lastStep=walk;sound.play('step')}
    const bob=reduced.matches?0:Math.sin(walk*9.1)*.011*clamp(distance/Math.max(.001,dt));
    sway=lerp(sway,bob,1-Math.exp(-dt*19));
    const {x,z,yaw,pitch,focus}=pose;
    const gateDistance=length(pose,gate);
    if(!doorOpen&&gateDistance<1.68){
      doorOpen=true;if(!instant)sound.play('door');
    }else if(doorOpen&&gateDistance>2.0){
      doorOpen=false;if(!instant)sound.play('door');
    }
    const d=doorOpen?1:0;
    door=instant||reduced.matches?d:clamp(door+clamp(d-door,-dt*1.62,dt*2.25));
    // A quick trackpad swipe can cross the threshold faster than the motor.
    if(gateDistance<1.45)door=Math.max(door,clamp((1.45-gateDistance)/.65));
    const room=ease((3.2-x)/.87)*ease((x+3.12)/.63)*ease((-.62-z)/.45)*ease((z+3.94)/.53);
    const near=ease((9.1-Math.hypot(x,z))/5.9);
    const side=ease((x-2)/2.3)*ease((2.2-z)/3.4);
    const fov=lerp(lerp(46+8*near+7*side,70,room),47,focus);
    const aspect=innerWidth/innerHeight,portrait=aspect<=.8;
    const scale=clamp(1.46/aspect,1,1.4),narrow=clamp((.94-aspect)/.47);
    const offset=narrow*(.17*(1-near)-.147*Math.max(side,room))*(1-focus);
    camera.position.set(x,lerp(1.61-.03*near+.11*room+sway,1.549,focus),z);
    camera.rotation.set(pitch,-yaw,0,'YXZ');
    camera.fov=2*Math.atan(Math.tan(fov*rad/2)*scale)/rad;
    camera.setViewOffset(innerWidth,innerHeight,innerHeight*offset+(portrait?0:innerWidth*.165*focus),portrait?innerHeight*.145*focus:0,innerWidth,innerHeight);
    sound.room(room);
    return ease(door);
  }
  return {go,leave,tick,pan,wheel,walkTo,stop,
    get station(){return zone()},get moving(){return !!trip},
    get machine(){return view===4&&!trip},get indoors(){return isInside()},
    get target(){return trip?.index===null?trip.to:null}
  };
}

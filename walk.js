// Floor plan in world metres, including shoulder clearance for a walking visitor.
// The same boundaries are used by the joystick, keys and click-to-walk.
const radius=.215;
const solids=[
  [-2.87,-.92,2.86,.27],                  // counter and glass bottles
  [-2.9,-3.84,-2.6,.1],[-2.86,-3.86,2.86,-3.6],
  [2.6,-3.84,3.05,-2.41],[2.6,-1.035,2.91,.12],
  [-4.38,.005,-2.89,.91],                // newspaper rack
  [-2.62,-3.60,.05,-.92],               // enclosed stock area behind the machine
  [-1.48,-3.7,2.37,-2.64],               // desk
  [-.83,-2.07,.32,-.94],                 // capsule stand
  [5.42,-3.68,7.89,-3.01],[5.42,-2.12,7.89,-1.46]
].map(([a,b,c,d])=>[a-radius,b-radius,c+radius,d+radius]);
const trunks=[[-4.45,-.64,.56],[6.5,-2.6,.38],[-5.37,.04,.32],[2.95,.42,.28],[.30,-2.325,.28]]
  .map(([x,z,r])=>[x,z,r+radius]);
const bank=[[-9,19],[-8.29,8],[-7.34,4.5],[-6.50,.6],[-5.84,-2.3],[-4.47,-3.9],[-2.82,-4.72]];
function edge(z){
  let i=1;
  while(i<bank.length-1&&z<bank[i][1])i++;
  const [x0,z0]=bank[i-1],[x1,z1]=bank[i];
  const slope=(x1-x0)/(z1-z0);
  return x0+(z-z0)*slope;
}
export function canStand(x,z){
  if(!Number.isFinite(x+z)||x>10||z>10.6||z< -4.29||x<edge(z))return false;
  for(const [a,b,c,d] of solids)if(x>a&&x<c&&z>b&&z<d)return false;
  for(const [u,v,r] of trunks)if((x-u)**2+(z-v)**2<r*r)return false;
  return true;
}
export const length=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z);
export const inside=(x,z)=>x> -2.8&&x<2.81&&z<-.85&&z> -3.8;
export const gate={x:2.81,z:-1.72};

// Small substeps prevent tunnelling on a slow frame. At an obstruction the
// unblocked component still moves, so walking along a wall feels natural.
export function stride(p,dx,dz){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.035));
  dx/=n;dz/=n;
  for(let i=0;i<n;i++){
    if(canStand(p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz}
    else if(canStand(p.x+dx,p.z))p.x+=dx;
    else if(canStand(p.x,p.z+dz))p.z+=dz;
  }
}
export function clear(p,q){
  const dx=q.x-p.x,dz=q.z-p.z;
  for(const [x,z] of bank){
    if((p.z-z)*(q.z-z)<0&&p.x+dx*(z-p.z)/dz<edge(z))return false;
  }
  for(const [a,b,c,d] of solids){
    if((p.x<=a&&q.x<=a)||(p.x>=c&&q.x>=c)||(p.z<=b&&q.z<=b)||(p.z>=d&&q.z>=d))continue;
    const t0=dx?(dx>0?a-p.x:c-p.x)/dx:0,t1=dx?(dx>0?c-p.x:a-p.x)/dx:1;
    const u0=dz?(dz>0?b-p.z:d-p.z)/dz:0,u1=dz?(dz>0?d-p.z:b-p.z)/dz:1;
    if(Math.max(0,t0,u0)<Math.min(1,t1,u1))return false;
  }
  const dd=dx*dx+dz*dz;
  for(const [x,z,r] of trunks){
    const t=dd?Math.min(1,Math.max(0,((x-p.x)*dx+(z-p.z)*dz)/dd)):0;
    if((p.x+t*dx-x)**2+(p.z+t*dz-z)**2<r*r)return false;
  }
  return true;
}

// Corners form a visibility graph only for automatic walks. A player walking
// by hand never snaps to a graph node, even at the door.
const corners=[];
function corner(x,z){if(canStand(x,z))corners.push({x,z})}
for(const [a,b,c,d] of solids){
  for(const x of [a-.075,c+.075])for(const z of [b-.075,d+.075])corner(x,z);
}
for(const [x,z,r] of trunks){
  for(let j=0;j<12;j++){
    const angle=j*Math.PI/6;
    corner(x+Math.cos(angle)*(r+.088),z+Math.sin(angle)*(r+.088));
  }
}
corner(3.42,-1.71);corner(2.22,-1.71);corner(3.68,1.2);corner(.87,-1.46);
const paths=corners.map(()=>[]);
for(let i=0;i<corners.length;i++)for(let j=0;j<i;j++){
  if(clear(corners[i],corners[j])){
    const d=length(corners[i],corners[j]);
    paths[i].push([j,d]);paths[j].push([i,d]);
  }
}
export function findPath(from,to){
  if(!canStand(to.x,to.z))return null;
  if(clear(from,to))return [from,to];
  const nodes=[...corners,from,to],start=nodes.length-2,end=start+1;
  const cost=nodes.map(()=>Infinity),prev=[],done=[];
  cost[start]=0;
  const edges=[...paths,corners.map((p,i)=>[i,length(from,p)]).filter(([i])=>clear(from,nodes[i]))];
  for(;;){
    let i=-1,best=Infinity;
    for(let j=0;j<nodes.length;j++)if(!done[j]&&cost[j]<best){best=cost[j];i=j}
    if(i<0)return null;
    if(i===end)break;
    done[i]=true;
    const tryNext=(j,d)=>{
      if(cost[i]+d<cost[j]){cost[j]=cost[i]+d;prev[j]=i}
    };
    for(const [j,d] of edges[i])tryNext(j,d);
    if(i!==start&&clear(nodes[i],to))tryNext(end,length(nodes[i],to));
  }
  const result=[];
  for(let i=end;i!==undefined;i=prev[i])result.unshift(nodes[i]);
  return result;
}

// Avoid starting a walk by clicking through the shop or out into the lake.
// Low objects such as benches can still be walked around automatically.
export function visibleFloor(from,to){
  if(!canStand(to.x,to.z))return false;
  const dx=to.x-from.x,dz=to.z-from.z;
  const count=Math.ceil(length(from,to)/.08);
  for(let i=1;i<count;i++){
    const t=i/count,x=from.x+t*dx,z=from.z+t*dz;
    for(let j=0;j<6;j++){
      const [a,b,c,d]=solids[j];
      if(x>a+.1&&x<c-.1&&z>b+.1&&z<d-.1)return false;
    }
  }
  return true;
}

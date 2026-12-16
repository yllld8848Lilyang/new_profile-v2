import * as T from './vendor/three.module.min.js';
import {pi,V,add,mesh,plaque,box,cyl,rod,orb,group,material,basic,spot,halo,bake} from './craft.js';

// Both the sky dome and the water read the same distant ridge. Ripples are
// sampled in world space, so the viewpoint can move independently of them.
const panorama=`
uniform sampler2D hills;
varying vec3 world;
uniform float clock;
vec3 shore(vec3 dir) {
  // The painted skyline spans 133 degrees. The two angular charts put
  // each other's longitude seam outside their visible arc.
  float front=.396+atan(dir.x,-dir.z)/2.32;
  float v=.181+asin(clamp(dir.y,-1.,1.)) * 1.86;
  float blend=smoothstep(.422,.498,abs(front-.5));
  vec3 col=texture2D(hills,vec2(front,clamp(v,.01,.995))).rgb;
  if(blend>0.){
    float theta=atan(-dir.x,dir.z);
    float u=.47+.219*theta;
    float h=clamp(.181+(v-.181)*(.80+.085*sin(4.*theta)),.01,.995);
    vec3 rear=texture2D(hills,vec2(u,h)).rgb;
    // Continue the ridge through the pagoda's footprint only on the far side.
    float patchWeight=1.-smoothstep(.026,.056,abs(u-.356));
    vec3 ridge=texture2D(hills,vec2(u+.29,h)).rgb;
    rear=mix(rear,ridge,patchWeight);
    col=mix(col,rear*vec3(.72,.83,.96),blend);
  }
  return mix(col,vec3(.077,.177,.36),smoothstep(.875,1.26,v));
}
`;
const water=`
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p) {
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec3 ray=normalize(world-cameraPosition);
 vec2 p=world.xz;
 float t=clock*.27;
 float dist=length(world-cameraPosition);
 float r=noise(p*vec2(1.6,8.)+vec2(t,t*.8))-.5;
 float a=noise(p*vec2(3.,19.)+vec2(-t,t*2.))-.5;
 float b=noise(p*vec2(8.,52.)+vec2(0,t*2.3))-.5;
 float f=r+.60*a+.28*b;
 vec3 d=normalize(vec3(ray.x+.018*f,abs(ray.y+(.018+.15*sqrt(-ray.y))*f),ray.z+.04*b));
 vec3 reflected=shore(d);
 vec3 base=vec3(.021,.095,.121)+vec3(.02,.041,.07)*f;
 vec3 col=mix(base,reflected,clamp(.8+ray.y*1.5,.28,.77));
 float gleam=pow(max(0.,1.-abs(d.x+.113)),24.)*max(0.,f*1.7+.1);
 col+=vec3(.94,.46,.18)*gleam*.58*smoothstep(.1,.7,-d.z);
 col+=vec3(1.,.68,.23)*smoothstep(.57,.69,f)*.48;
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`;
const vertex=`varying vec3 world;
void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;

// A low border behind the starting point and beyond the bench side.
// Keep the stone paths clear and the opposite shore visible above the plants.
function garden(root,stone,sand,iron) {
 const beds=[[-5.38,11.92],[-1.2,11.92],[2.98,11.92],[7.16,11.92],
             [11.48,10.5],[11.48,6.32],[11.48,2.14],[11.48,-2.04]];
 let seed=127;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const light=basic('#ffdf9e'),tm=new T.Object3D();
 const count=beds.length*9;
 const shrubs=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),material(0xffffff),count);
 const leaf=new T.OctahedronGeometry(1);
 const tips=new T.InstancedMesh(leaf,material(0xffffff),count*56);
 const green=['#285344','#3a5941','#3d6552','#476143'].map(c=>new T.Color(c));
 const colors=['#73834b','#819562','#46664c','#6b9268','#d88b83','#efd2ab'].map(c=>new T.Color(c));
 let s=0,k=0;
 for(const [x,z] of beds){
  const side=x>11,bed=group(root,x,0,z);
  if(side)bed.rotation.y=pi/2;
  box(bed,stone,0,.14,0,3.60,.28,.82,.04);
  box(bed,sand,0,.28,0,3.68,.10,.89,.028);
  box(bed,iron,0,.33,0,3.50,.03,.73);
  spot(bed,0,.01,0,5.6,1.88);
  for(let i=-4;i<=4;i++){
   const a=i*.372,b=(rand()-.5)*.24;
   const px=x+(side?b:a),pz=z+(side?-a:b),r=.30+.108*rand();
   const tint=green[Math.floor(rand()*green.length)];
   tm.position.set(px,.387,pz);tm.scale.set(.34,r,.34);
   tm.rotation.set(0,rand()*pi,0);tm.updateMatrix();
   shrubs.setMatrixAt(s,tm.matrix);shrubs.setColorAt(s++,tint);
   const blooms=rand()>.45;
   for(let n=0;n<56;n++){
    const t=rand()*pi*2,h=rand(),q=Math.sqrt(1-h*h);
    tm.position.set(px+.333*q*Math.sin(t),.387+r*h,pz+.333*q*Math.cos(t));
    const flower=blooms&&h>.36&&rand()<.16;
    if(flower)tm.scale.set(.033,.041,.034);
    else tm.scale.set(.035,.021,.064+rand()*.022);
    tm.rotation.set(-h, t,rand()*pi,'YXZ');tm.updateMatrix();
    tips.setMatrixAt(k,tm.matrix);tips.setColorAt(k++,colors[(flower?4:0)+Math.floor(rand()*(flower?2:4))]);
   }
  }
  const lamp=group(bed,2.09,0,0);
  box(lamp,iron,0,.41,0,.122,.82,.122);
  box(lamp,stone,0,.10,0,.232,.20,.232,.014);
  box(lamp,light,0,.96,0,.171,.28,.171);
  for(const y of [.812,1.11])box(lamp,iron,0,y,0,.24,.044,.24,.012);
  for(const i of [-.084,.084])for(const j of [-.084,.084])box(lamp,iron,i,.96,j,.013,.28,.013);
  halo(lamp,0,.96,0,.77,'#ffae54',.6);
  spot(lamp,0,.015,0,1.95,2.2,0xffac57,.38,true);
 }
 root.add(shrubs,tips);
}

export function buildLake(scene,textures){
 const hills=textures.hills;
 const uniforms={clock:{value:0},hills:{value:hills}};
 const shader=src=>new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:panorama+src,side:T.DoubleSide});
 const dome=mesh(scene,new T.SphereGeometry(150,48,24),shader(`void main(){
 gl_FragColor=vec4(shore(normalize(world-cameraPosition)),1.);
 #include <colorspace_fragment>
 }`));
 const lake=mesh(scene,new T.PlaneGeometry(420,420),shader(water),0,-.41,0);lake.rotation.x=-pi/2;
 const root=group(scene),rail=material(0x313633,{metalness:.45}),stone=material(0x817d77),sand=material(0xa9a299);
 const slab=textures.stone;slab.wrapS=slab.wrapT=T.RepeatWrapping;slab.repeat.set(1/3.25,1/3.25);
 const path=[[-9.4,19],[-8.7,8],[-7.75,4.5],[-6.9,.6],[-6.3,-2.3],[-5.35,-3.9],[-3.7,-4.72],[4.45,-4.72],[7,-5.3],[12,-5.6],[19,-5.6],[19,19]];
 const floorShape=new T.Shape(path.map(([x,z])=>new T.Vector2(x,-z)));
 const floor=mesh(root,new T.ShapeGeometry(floorShape),material(0xa19ca5,{map:slab,bumpMap:slab,bumpScale:.042,roughness:.72}));
 floor.rotation.x=-pi/2;floor.receiveShadow=true;
 const chainMat=material(0x393833,{metalness:.42,roughness:.47});
 for(let i=1;i<=path.length;i++){
  const [bx,bz]=path[i%path.length];
  const a=V(path[i-1][0],0,path[i-1][1]),b=V(bx,0,bz),d=a.distanceTo(b);
  const edge=box(root,stone,(a.x+b.x)/2,-.255,(a.z+b.z)/2,.26,.6,d+.06,.024);
  edge.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
  let last;
  const n=Math.max(1,Math.round(d/2.65));
  if(i===7)continue;
  for(let j=0;j<=n;j++){
   const v=a.clone().lerp(b,j/n);
   if((j||i===1||i===8)&&!(i===path.length&&j===n)){
    const post=group(root,v.x,0,v.z);post.rotation.y=edge.rotation.y;
    box(post,stone,0,.32,0,.21,.6,.21,.024);box(post,sand,0,.631,0,.245,.078,.245,.023);
    box(post,rail,0,.526,0,.224,.04,.224);
   }
   if(last&&i>=path.length-1){
    const m=last.clone().lerp(v,.5);
    for(const y of [.246,.51])box(root,rail,m.x,y,m.z,.062,.083,d/n).rotation.y=edge.rotation.y;
   }else if(last){
    const mid=last.clone().lerp(v,.5);mid.y=.28;
    const curve=new T.QuadraticBezierCurve3(last.clone().setY(.53),mid.setY(.0),v.clone().setY(.53));
    mesh(root,new T.TubeGeometry(curve,24,.011,5,false),rail);
    for(let k=1;k<25;k++){
      const pt=curve.getPoint(k/25);
      const ring=mesh(root,new T.TorusGeometry(.026,.006,4,8),chainMat,...pt.toArray());
      ring.rotation.y= -Math.atan2(v.z-last.z,v.x-last.x);ring.rotation.x=k%2?1.18:0;
    }
   }
   last=v;
  }
 }
 garden(root,stone,sand,rail);
 // The little stone lantern out in the water.
 const lantern=group(root,-7.28,-.41,-8.8);
 lantern.scale.setScalar(.8);const grey=material(0x595953);
 for(const [y,t,b,h] of [[.13,.34,.42,.26],[.31,.26,.33,.13],[.55,.36,.28,.4],[.8,.24,.37,.16],[.9,.35,.3,.07],[1,.09,.22,.17],[1.13,.24,.24,.07],[1.27,.07,.2,.22]]){
   cyl(lantern,grey,0,y,0,t,b,h,24)
 }
 for(let k=0;k<5;k++){let a=k*pi*.4;orb(lantern,basic('#ffdf96'),.317*Math.sin(a),.58,.317*Math.cos(a),.074)}
 orb(lantern,grey,0,1.45,0,.09);halo(lantern,0,.58,.31,.5);
 const boat=group(scene,-11.85,-.36,-20),wood=material(0x583828),dark=material(0x323939),straw=material(0xb57543);
 box(boat,wood,0,.14,0,3.7,.28,1.12,.12);
 for(const s of [-1,1]){
  box(boat,wood,s*1.99,.24,0,.79,.18,.87,.07).rotation.z=s*.22;
  for(const x of [-1,0,1])rod(boat,dark,V(x,.22,s*.53),V(x,1.27,s*.53),.032);
  box(boat,dark,0,.37,s*.54,3.48,.065,.072)
 }
 for(let i=-5;i<=5;i++)box(boat,straw,0,1.42-.012*i*i,.145*i,2.61,.082,.16).rotation.x=.15*i;
 rod(boat,wood,V(1.85,.84,0),V(3.25,-.12,.91),.039);
 halo(boat,.46,1,.34,.9,'#ffc058',.9);orb(boat,basic('#ffd38e'),.46,.99,.18,.119);
 spot(boat,0,-.045,0,6,2.5);spot(lantern,0,.007,0,2,2);
 // Two short rows of benches point towards the lake.
 for(const z of [-3.35,-1.8]){
  for(const x of [5.65,7.64]){
   box(root,rail,x,.236,z,.095,.47,.48);
   box(root,rail,x,.675,z+.204,.065,.53,.08).rotation.x=.15
  }
  for(let j=-2;j<=2;j++)box(root,straw,6.65,.47,z+j*.105,2.45,.05,.1,.009);
  for(let j=0;j<3;j++)box(root,wood,6.65,.67+j*.117,z+.2+j*.022,2.45,.1,.05,.009).rotation.x=.15;
  spot(root,6.65,.009,z,4,1.64)
 }
 // A scatter of fallen blossom and willow leaves catches the light.
 const seed=(()=>{let s=421;return ()=>((s=s*16807%2147483647)/2147483647)})();
 const leaves=new T.InstancedMesh(new T.CircleGeometry(1,5),material(0xffffff,{side:T.DoubleSide}),380);
 const tmp=new T.Object3D();
 for(let i=0;i<380;i++){
  const s=i<145?1:-1;
  tmp.position.set(s*4.58+(seed()-.5)*4.25,.007,seed()*8-1.7);
  tmp.rotation.set(-pi/2+.04*seed(),0,seed()*6.28);
  tmp.scale.set(s<0?.017:.026,.03+seed()*.037,1);tmp.updateMatrix();leaves.setMatrixAt(i,tmp.matrix);
  leaves.setColorAt(i,new T.Color((s>0?[0xdfa08f,0xf0c3b6,0xd47665]:[0x879464,0xaa8c41,0x5f6732])[i%3]));
 }
 scene.add(leaves);bake(root);bake(boat);
 return (t,camera)=>{
  uniforms.clock.value=t;dome.position.copy(camera.position);
  boat.position.y=-.36+.021*Math.sin(t*1.2);boat.position.x=-11.85+1.2*Math.sin(t*.086);
  boat.rotation.set(.023*Math.sin(t),.21,.012*Math.cos(1.3*t))
 }
}

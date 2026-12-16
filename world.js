import * as T from './vendor/three.module.min.js';
import {pi,V,paint,add} from './craft.js';
import {buildLake} from './lake.js';
import {buildShop} from './shop.js';
import {createTrees} from './trees.js';

export async function world(el) {
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.026,260);
 const renderer=new T.WebGLRenderer({canvas:el,alpha:false,antialias:true,powerPreference:'high-performance'});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const resize=()=>{
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio,1920/innerWidth));
  renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 };
 resize();window.addEventListener('resize',resize);
 const loader=new T.TextureLoader(),tex={};
 await Promise.all(['hills','enamel','stone'].map(async name=>{
  const map=await loader.loadAsync('./art/'+name+'.png');
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;tex[name]=map;
 }));
 scene.fog=new T.FogExp2(0x9faac0,.016);
 const domeLight=new T.HemisphereLight(0xe5edff,0x967d71,1.1);
 scene.add(domeLight);
 const sun=add(scene,new T.DirectionalLight(0xffcf9d,2.3),-9,12,-6);
 sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.2,far:35});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.012;sun.shadow.bias=-.00022;
 const env=paint(512,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h);
  ['#57709c','#bbd8f9','#f7a76f','#564039','#44332d'].forEach((s,i)=>g.addColorStop(i/4,s));
  c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff4d8';
  for(let i=0;i<7;i++) c.fillRect(80*i+8,63,26,66)
 });
 env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;scene.environmentIntensity=.32;
 const water=buildLake(scene,tex),trees=createTrees();scene.add(trees.root);
 const {door,machine}=buildShop(scene,tex);
 const destination=new T.Group();
 for(const [a,b] of [[.16,.177],[0,.032]]){
   const ring=new T.Mesh(new T.RingGeometry(a,b,64),new T.MeshBasicMaterial({
     color:0xffeac3,transparent:true,opacity:.95,depthWrite:false,toneMapped:false
   }));
   ring.rotation.x=-Math.PI/2;destination.add(ring);
 }
 scene.add(destination);
 const temp=V(0,0,0);
 function project(object){
  if(object.isObject3D)object.getWorldPosition(temp);else temp.copy(object);
  temp.project(camera);return {x:(1+temp.x)*innerWidth/2,y:(1-temp.y)*innerHeight/2,visible:Math.abs(temp.z)<1&&Math.abs(temp.x)<1&&Math.abs(temp.y)<1}
 }
 function frame(t,doorProgress,params,point) {
  door.position.z=-2.415-1.435*doorProgress;
  destination.visible=!!point;
  if(point){
   const y=point.x<3.1&&point.z<-.9&&point.z> -3.76&&point.x> -2.8?.19:.022;
   destination.position.set(point.x,y,point.z);
   destination.scale.setScalar(1+.09*Math.sin(t*5));
  }
  machine.update(params);trees.update(t);water(t,camera);
  renderer.render(scene,camera)
 }
 return {camera,project,machine,frame};
}

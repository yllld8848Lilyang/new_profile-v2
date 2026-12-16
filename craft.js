import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';

export const pi=Math.PI, V=(x,y,z)=>new T.Vector3(x,y,z);
export const material=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.75,...options});
export const basic=(color,options={})=>new T.MeshBasicMaterial({color,...options});
export function add(parent,child,x=0,y=0,z=0){
  child.position.set(x,y,z);parent.add(child);return child;
}
export function group(parent,...xyz){return add(parent,new T.Group(),...xyz)}
export function mesh(parent,geo,mat,...xyz){return add(parent,new T.Mesh(geo,mat),...xyz)}
const unit=new T.BoxGeometry(), plane=new T.PlaneGeometry();
export function box(p,m,x,y,z,w,h,d,r=0){
  const o=mesh(p,r?new RoundedBoxGeometry(w,h,d,1,r):unit,m,x,y,z);
  if(!r)o.scale.set(w,h,d);return o;
}
export function plaque(p,m,x,y,z,w,h,angle=0){
  const o=mesh(p,plane,m,x,y,z);o.scale.set(w,h,1);o.rotation.y=angle;return o;
}
export function cyl(p,m,x,y,z,top,bottom,h,n=20){return mesh(p,new T.CylinderGeometry(top,bottom,h,n),m,x,y,z)}
export function rod(p,m,a,b,r,n=10){
  const c=a.clone().lerp(b,.5),o=cyl(p,m,...c.toArray(),r,r,a.distanceTo(b),n);
  o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return o
}
export function orb(p,m,x,y,z,r){return mesh(p,new T.SphereGeometry(r,20,14),m,x,y,z)}
export function paint(w,h,fn){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  fn(c.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
export function paper(text,w=768,h=192,fg='#20413b',bg='#f6e3ae',border=true){
 return paint(w,h,(c,w,h)=>{
  const size=Math.min(h*.72,w/(text.length+1));
  c.fillStyle=bg;c.fillRect(0,0,w,h);
  if(border){c.lineWidth=h*.013;c.strokeStyle=fg;c.strokeRect(8,8,w-16,h-16);c.strokeRect(13,13,w-26,h-26)}
  c.font='900 '+size+'px "Songti SC","STSong",serif';c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
  c.fillText(text,w/2,h*.54,w*.89);
  for(let j=0;j<4200;j++){
    c.fillStyle='rgba(77,43,26,'+Math.random()*.14+')';c.fillRect(Math.random()*w,Math.random()*h,Math.random()*5,Math.random()*3)
  }
 });
}
const radial=paint(128,128,(c)=>{
 const g=c.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'white');g.addColorStop(.25,'rgba(255,255,255,.58)');g.addColorStop(.6,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');
 c.fillStyle=g;c.fillRect(0,0,128,128)
});
export function spot(p,x,y,z,w,d,color=0x130b09,opacity=.66,glow=false){
 const o=plaque(p,basic(color,{map:radial,transparent:true,opacity,depthWrite:false,blending:glow?T.AdditiveBlending:T.NormalBlending}),x,y,z,w,d);
 o.rotation.x=-pi/2;return o;
}
export function halo(p,x,y,z,w,color='#ffa854',opacity=.6){
 const o=add(p,new T.Sprite(new T.SpriteMaterial({color,map:radial,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending})),x,y,z);
 o.scale.setScalar(w);return o
}
// Batch fixed meshes by material. Moving pieces stay separate.
export function bake(root) {
  const cache=new Map();
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert();
  root.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||o.material.transparent||o.morphTargetInfluences)return;
    const key=o.material;
    if(!cache.has(key))cache.set(key,[]);
    cache.get(key).push(o)
  });
  for(const [mat,items] of cache){
    if(items.length<3)continue;
    const out=new T.BufferGeometry(), matrix=new T.Matrix4(), nmat=new T.Matrix3(), vec=new T.Vector3();
    const pos=[],normal=[],uv=[],idx=[];
    for(const o of items){
      const g=o.geometry, a=g.attributes;matrix.multiplyMatrices(inv,o.matrixWorld);nmat.getNormalMatrix(matrix);
      const offset=pos.length/3;
      for(let j=0;j<a.position.count;j++){
        vec.fromBufferAttribute(a.position,j).applyMatrix4(matrix);pos.push(vec.x,vec.y,vec.z);
        vec.fromBufferAttribute(a.normal,j).applyNormalMatrix(nmat);normal.push(vec.x,vec.y,vec.z);
        uv.push(a.uv?.getX(j)||0,a.uv?.getY(j)||0)
      }
      if(g.index)for(const v of g.index.array) idx.push(offset+v);
      else for(let j=0;j<a.position.count;j++)idx.push(offset+j);
      o.removeFromParent()
    }
    out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('normal',new T.Float32BufferAttribute(normal,3));out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));out.setIndex(idx);
    const obj=mesh(root,out,mat);obj.castShadow=items.some(o=>o.castShadow);obj.receiveShadow=items.some(o=>o.receiveShadow);
  }
}

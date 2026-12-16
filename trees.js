import * as T from './vendor/three.module.min.js';

const tau = 2 * Math.PI;
const V = (x, y, z) => new T.Vector3(x, y, z);
const C = hex => new T.Color(hex);
const clamp = T.MathUtils.clamp;
const mix = T.MathUtils.lerp;

// A height field for the bark. The long channels split and rejoin
// over the length of a limb. UVs follow each bent branch rather than world Y.
function barkRelief(rand) {
  const n = 256;
  const data = new Uint8Array(n * n * 4);
  const noise = Float32Array.from({length: n * n}, rand);
  const at = (x, y) => noise[(x & 255) + ((y & 255) << 8)];
  function sample(x, y) {
    const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
    return mix(mix(at(i, j), at(i + 1, j), a),
      mix(at(i, j + 1), at(i + 1, j + 1), a), b);
  }
  for (let j = 0; j < n; ++j) {
    for (let i = 0; i < n; ++i) {
      const x = i + 11 * sample(i / 32, j / 32) + 4 * sample(i / 8, j / 12);
      const k = sample(x / 6, j / 42) * .55 + sample(x / 2.8, j / 14) * .32 + sample(x / 2, j / 4) * .13;
      const l = Math.min(255, 70 + k * 160 + rand() * 42 - (k < .39 ? 40 : 0));
      const offset = (j * n + i) * 4;
      data[offset] = l;
      data[offset + 1] = l;
      data[offset + 2] = l;
      data[offset + 3] = 255;
    }
  }
  const tex = new T.DataTexture(data, n, n);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Two indexed meshes for both trees. All geometry is generated once.
function batch(wood) {
  const pos = [], col = [], aux = [], ix = [];
  return {
    vertex(p, color, a, b) {
      pos.push(p.x, p.y, p.z);
      col.push(color.r, color.g, color.b);
      aux.push(a, b);
      return pos.length / 3 - 1;
    },
    face(...ids) { ix.push(...ids); },
    mesh(mat) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      geo.setAttribute(wood ? 'uv' : 'sway', new T.Float32BufferAttribute(aux, 2));
      geo.setIndex(ix);
      geo.computeVertexNormals();
      const result = new T.Mesh(geo, mat);
      result.castShadow = result.receiveShadow = true;
      return result;
    }
  };
}

export function createTrees() {
  const root = new T.Group();
  root.name = '垂柳与桃花';
  let seed = 9280787;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const range = (a, b) => mix(a, b, rand());
  const pick = a => a[Math.floor(rand() * a.length)];
  const wood = batch(true), leaves = batch(false);
  const vertical = V(0, 1, 0);
  const clock = {value: 0};
  const bark = barkRelief(rand);
  const barkMat = new T.MeshStandardMaterial({
    vertexColors: true, map: bark, bumpMap: bark, bumpScale: .018,
    roughness: .94, side: T.DoubleSide
  });
  const foliageMat = new T.MeshLambertMaterial({
    vertexColors: true, side: T.DoubleSide, emissive: 0x070b07
  });

  // Adjacent leaves share the stem's phase, with more travel at the tip.
  // The depth pass uses the same displacement as the colour pass.
  function addBreeze(shader) {
    shader.uniforms.willowTime = clock;
    shader.vertexShader = 'uniform float willowTime; attribute vec2 sway;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float phase = willowTime * 1.04 + sway.y - position.y * .35;
        float breeze = sin(phase) * .70 + .30 * sin(phase * 1.94 + position.z);
        transformed.x += sway.x * breeze;
        transformed.z += sway.x * .43 * sin(phase + .92);
        transformed.y += sway.x * (.14 * breeze * breeze);
      `);
  }
  foliageMat.onBeforeCompile = addBreeze;

  const willowBark = C('#645543'), peachBark = C('#644d42');
  // Parallel-transported section rings, with helical ridges and a flared foot.
  function bough(points, radii, steps, sides, tone = willowBark) {
    const curve = new T.CatmullRomCurve3(points);
    const frames = curve.computeFrenetFrames(steps, false);
    const tint = tone.clone().multiplyScalar(range(.81, 1.13));
    const angle = range(0, tau);
    const rough = sides >= 12 ? .085 : .035;
    const length = curve.getLength();
    const repeat = Math.max(1, Math.round(radii[0] * 4));
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const center = curve.getPointAt(t);
      const scaled = t * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(scaled));
      const radius = mix(radii[k], radii[k + 1], scaled - k);
      const n = frames.normals[j], b = frames.binormals[j];
      for (let i = 0; i <= sides; i++) {
        const f = i / sides, a = f * tau + t * .78 + angle;
        const rib = Math.cos(f * 7 * tau + t * 2.2) + .58 * Math.sin(f * 13 * tau - t * 3.5);
        const r = radius * (1 + rough * (rib + .43 * Math.cos(a * 3 + 11 * t)));
        const p = center.clone().addScaledVector(n, r * Math.cos(a)).addScaledVector(b, r * Math.sin(a));
        const color = tint.clone().multiplyScalar(1 + rib * rough * 2.5);
        if (sides > 11 && p.y < 1.7) color.lerp(C('#516242'), Math.max(0, .52 - p.y * .35) * (.5 + .5 * Math.sin(a * 4 + t * 3)));
        const h = wood.vertex(p, color, repeat * f, length * t / 1.45);
        if (j && i) {
          const u = h - sides - 1;
          wood.face(u - 1, u, h, u - 1, h, h - 1);
        }
      }
    }
    return curve;
  }

  function ribs(base, radius, count, tone) {
    for (let i = 0; i < count; i++) {
      const a = tau * (i + rand() * .5) / count;
      const rootLength = radius * range(1.7, 2.4);
      const p = (r, h, bend) => V(base.x + Math.cos(a + bend) * r, h, base.z + Math.sin(a + bend) * r);
      bough([p(radius * .35, radius * 1.7, .48), p(radius * .8, radius * .7, .15),
        p(radius * 1.3, radius * .21, -.05), p(rootLength, -.055, range(-.35, .35))],
        [radius * .45, radius * .44, radius * .23, .015], 8, 8, tone);
    }
  }

  const W = (x, y, z) => V(-4.52 + x, y, -.65 + z);
  ribs(W(0, 0, 0), .455, 10, willowBark);
  bough([
    W(-.04,-.13,0),W(0,.27,0),W(.13,.8,-.06),W(.16,1.38,.025),
    W(.015,1.84,.07),W(-.12,2.17,.04),W(-.075,2.59,.005),
    W(.29,3.05,-.06),W(.93,3.39,-.12),W(1.51,3.76,-.15),
    W(2.41,4.19,-.16),W(3.64,4.68,-.07),W(4.77,4.89,-.43)
  ],[.62,.49,.407,.38,.42,.358,.342,.325,.276,.235,.19,.109,.026],56,40);

  // A scar and two knuckles break up the outline of the old willow.
  for (const [x, y, z, sign] of [[.19,1.64,.17,1],[-.19,2.01,.09,-1],[-.1,.64,.2,-1]]) {
    bough([W(x,y-.27,z),W(x+sign*.083,y,z+.04),W(x+sign*.06,y+.19,z+.06),W(x-.04*sign,y+.48,z-.09)],
      [.105,.19,.138,.058],12,13);
  }

  const greens = ['#284638','#345643','#4b6846','#55734d','#3b644f','#607c56','#79935c','#486b56'].map(C);
  const shoots = ['#47583a','#656437','#42543d'].map(C);

  // Each narrow blade is creased along the midrib and tapers to a point.
  function blade(origin, vector, width, color, strength, phase, twist) {
    const half = V(Math.cos(twist), range(-.24,.24), Math.sin(twist)).multiplyScalar(width);
    const middle = origin.clone().addScaledVector(vector,.39);
    const high = middle.clone().addScaledVector(vertical, width * .56);
    const tip = origin.clone().add(vector);
    const h = leaves.vertex(origin, color, strength, phase);
    leaves.vertex(middle.clone().sub(half), color, strength+.003, phase);
    leaves.vertex(high, color.clone().multiplyScalar(1.36), strength+.004, phase);
    leaves.vertex(middle.clone().add(half), color, strength+.003, phase);
    leaves.vertex(tip, color.clone().multiplyScalar(1.18), strength+.013, phase);
    leaves.face(h,h+1,h+2,h+2,h+1,h+4,h,h+2,h+3,h+3,h+2,h+4);
  }

  function curtain(start, length, dir, vigor) {
    const phase = start.x*.59 + start.z*.53 + range(-.36,.36);
    const arch = range(.11,.35);
    const stemColor = pick(shoots);
    const alpha = range(0,tau), hue = pick(greens);
    const n = Math.max(6, Math.floor(length * range(8.6,12.2)));
    // Prune whole sprays above Leifeng Pagoda, keeping their attachments and
    // taper. The individual tips vary in height near the edges of the gap.
    const azimuth = Math.atan2(start.x+dir.x*arch+5.95, 8.84-start.z-dir.z*arch);
    const crown = 1 - T.MathUtils.smoothstep(Math.abs(azimuth + .092), .051, .105);
    const trim = Math.min(length*.79, (.725 + .025 * Math.cos(alpha)) * crown);
    let prev;
    for (let i=0; i<=n; i++) {
      const t = i/n;
      const drift = arch*(1-Math.exp(-t*6)) + .037*Math.sin(9*t+alpha);
      const point = start.clone().addScaledVector(dir, drift);
      point.y -= (length-trim)*t*(.58+.42*t);
      point.x += .034*Math.sin(8*t+phase);
      point.x += .18 * t*t * crown * Math.tanh((azimuth + .092)*99);
      const sway = .064*length*t*t;
      const w = .009*(1-.76*t);
      const ix = leaves.vertex(point.clone().add(V(-w,0,-w*.45)),stemColor,sway,phase);
      leaves.vertex(point.clone().add(V(w,0,w*.45)),stemColor,sway,phase);
      if (i) leaves.face(prev,prev+1,ix,prev+1,ix+1,ix);
      prev = ix;
      if (i < 1 || rand()<.035) continue;
      const rotation = alpha + i*2.91 + Math.sin(t*6);
      const radial = range(.05,.139) * vigor;
      const dx = Math.cos(rotation)*radial, dz = Math.sin(rotation)*radial;
      const size = vigor * (1 - .3*t*t) * range(.88,1.18);
      const color = hue.clone().multiplyScalar(range(.78,1.3) * (.76 + t*.38));
      blade(point,V(dx,-range(.18,.295)*size,dz),.026*size,color,sway,phase,rotation+range(-1.7,1.7));
      if (rand() < .55) blade(point,V(-dz,-range(.16,.26)*size,dx),.023*size,color,sway,phase,rotation+.61);
    }
  }

  // The lower envelope stays above the lake sight line and the shop fascia.
  function spray(tip, dir, count, scale) {
    const side = V(-dir.z,0,dir.x);
    const family = range(1.25,2.65);
    for (let k=0; k<count; k++) {
      const v = range(-.67,.67);
      const pt = tip.clone().addScaledVector(side,v).addScaledVector(dir, range(-.39,.5));
      pt.y += range(-.22,.22) - v*v*.27;
      bough([tip,tip.clone().lerp(pt,.58).add(V(0,.08,0)),pt],[.016,.011,.004],3,3);
      let floor = 3.43;
      if (pt.x > -3.1) floor = 3.83;
      if (pt.x < -7.0 && pt.z > .12) floor = 3.3;
      if (pt.x > -5.02 && pt.x < -3.8 && pt.z > -.5) floor = 2.92;
      const len = Math.max(.38, Math.min(family*range(.67,1.24),pt.y-floor-range(-.04,.42)));
      curtain(pt,len,dir,scale);
    }
  }

  // Deliberate major forks, then smaller fans growing in separate planes.
  const forks = [
    [[-.08,2.63,0],[-.26,3.37,.04],[-.75,4.02,.14],[-1.89,4.45,.37],[-3.25,4.86,.5]],
    [[-.22,3.36,.04],[-.08,4.1,.16],[-.62,4.73,.41],[-1.63,5.28,1.24],[-2.95,5.58,1.65]],
    [[-.78,4.05,.14],[-1.45,4.43,-.74],[-2.37,4.86,-1.36],[-3.34,4.97,-1.89],[-4.7,5.18,-2.22]],
    [[.08,2.87,-.03],[.11,3.83,-.68],[.38,4.38,-1.65],[-.07,4.76,-2.7],[-.35,5.1,-3.9]],
    [[.85,3.4,-.12],[1.28,3.73,-.65],[1.96,4.42,-1.62],[3.45,5.05,-2.82],[4.87,5.25,-3.29]],
    [[1.56,3.79,-.15],[2.35,4.2,-.18],[3.64,4.68,-.07],[4.77,4.89,-.43],[6.06,5.31,.06]],
    [[.46,3.15,-.08],[.9,3.62,.81],[1.23,4.36,1.26],[2.2,4.86,1.47],[4.08,5.21,1.94]],
    [[-.2,3.52,.09],[-.22,3.92,.77],[.12,4.6,1.42],[.18,5.13,1.95],[.85,5.32,2.51]]
  ];
  for (const [index, coords] of forks.entries()) {
    const fork = bough(coords.map(q=>W(...q)),index===0 ? [.27,.207,.16,.1,.041] : [.165,.137,.102,.073,.024],17,11);
    for (let i=0; i<6; i++) {
      const t = .39 + i*.119;
      const p = fork.getPointAt(t);
      const dir = fork.getTangentAt(t);
      dir.y=0;
      dir.normalize().applyAxisAngle(vertical,(i%2===0 ? 1 : -1)*range(.56,1.33));
      const q = p.clone().addScaledVector(dir,range(.7,1.48));
      q.y = Math.max(4.61,q.y+range(.12,.86));
      const mid = p.clone().lerp(q,.53).add(V(range(-.18,.18),.22,range(-.18,.18)));
      bough([p,mid,q],[.055,.036,.01],6,6);
      spray(q,dir,10,range(1.08,1.39));
    }
  }

  // Long, separate tresses read against the sky. Keep their lowest points
  // above the sightline except where the trunk itself forms the backdrop.
  function tress(a,b,c,low,n){
    const stem=bough([a,b,c],[.043,.022,.009],9,6);
    const dir=new T.Vector3().subVectors(c,b);
    dir.y=0;
    dir.normalize();
    for (let i=0; i<n; ++i) {
      const t=.34+.66*i/(n-1);
      const point=stem.getPointAt(t);
      const bottom=low+range(0,.39)+1.14*(1-t);
      curtain(point,Math.max(.45,point.y-bottom),dir.clone().applyAxisAngle(vertical,range(-.78,.78)),range(1.12,1.54));
    }
  }
  tress(W(-2.37,4.86,-1.36),W(-3.11,4.56,-2.13),W(-4.41,4.65,-3.41),3.32,18);
  tress(W(-1.45,4.43,-.74),W(-1.02,4.14,-1.26),W(-.61,4.42,-2.21),3.52,12);
  tress(W(-.75,4.02,.14),W(-.52,4.24,.47),W(-.70,4.35,.76),2.18,10);
  tress(W(.90,3.62,.81),W(.61,3.81,1.06),W(.44,3.73,1.23),2.87,8);
  tress(W(4.77,4.89,-.43),W(5.23,4.88,-.19),W(6.4,4.56,-.42),3.62,15);

  // Peach blossoms. Petals cup toward their centres and have rosy throats.
  const P = (x,y,z) => V(6.5 + x,y,-2.6+z);
  const blossomColors = ['#fed6bd','#f49e91','#ebb0a0','#ffa69b','#f7c5bb'].map(C);
  const calyx = C('#bc5f57'), gold = C('#ffcc79');
  function flower(p,scale) {
    const axis = V(range(-1.15,.85),range(-1,.92),range(.33,1)).normalize();
    const u = axis.clone().cross(vertical).normalize();
    const v = u.clone().cross(axis);
    const hue = pick(blossomColors);
    const phase = p.x*.6+p.z*.2;
    const start = range(0,tau);
    for (let j=0;j<5;j++) {
      const angle = start + j*tau/5 + range(-.08,.08);
      const c = Math.cos(angle), s = Math.sin(angle);
      const a = u.clone().multiplyScalar(c).addScaledVector(v,s);
      const b = u.clone().multiplyScalar(-s).addScaledVector(v,c);
      const point = (x,y,z) => p.clone().addScaledVector(a,scale*x).addScaledVector(b,scale*y).addScaledVector(axis,scale*z);
      const k = leaves.vertex(p,calyx,.009,phase);
      leaves.vertex(point(.58,-.41,.24),hue,.009,phase);
      leaves.vertex(point(.92,-.19,.37),hue,.011,phase);
      leaves.vertex(point(.97,.19,.39),hue,.011,phase);
      leaves.vertex(point(.53,.39,.19),hue,.009,phase);
      leaves.face(k,k+1,k+2,k,k+2,k+3,k,k+3,k+4);
      if (j===0) {
        leaves.vertex(point(-.21,-.14,.13),gold,.009,phase);
        leaves.vertex(point(.27,0,.13),gold,.009,phase);
        leaves.vertex(point(-.12,.26,.13),gold,.009,phase);
        leaves.face(k+5,k+6,k+7);
      }
    }
  }
  ribs(P(0,0,0),.24,6,peachBark);
  const peach = bough([P(0,-.08,0),P(.1,.78,0),P(.04,1.6,.11),P(-.28,2.23,.18),P(-.19,3.22,.27),P(.33,4.07,.54)],
    [.34,.225,.187,.161,.11,.05],27,15,peachBark);
  for (let i=0; i<13; i++) {
    const base = peach.getPointAt(Math.min(.99,.41 + i*.061));
    const angle = i * 2.4;
    const end = P(Math.cos(angle)*range(1.52,3.16),range(3.38,5.03),Math.sin(angle)*range(1.58,3.21)+.36);
    if (i>=10) end.set(5.6+(i-10)*1.38,range(5.22,6.15),range(-1.7,-.05));
    const control = base.clone().lerp(end,.51).add(V(range(-.38,.38),range(.03,.54),range(-.25,.24)));
    const branch = bough([base,control,end],[.092,.056,.015],11,8,peachBark);
    for (let j=0; j<8; j++) {
      const stem = branch.getPointAt(.34+j*.093);
      const finish = stem.clone().add(V(range(-.95,.96),range(-.18,.69),range(-.92,.96)));
      const twig = bough([stem,stem.clone().lerp(finish,.47).add(V(-.091,.08,.065)),finish],[.023,.015,.004],5,5,peachBark);
      for (let h=0; h<7; h++) {
        const pos = twig.getPointAt(range(.17,1));
        pos.add(V(range(-.044,.044),range(-.053,.053),range(-.047,.047)));
        flower(pos,range(.041,.094));
        if (rand()>.48) blade(pos,V(range(-.16,.16),range(-.13,.09),range(-.11,.13)),range(.022,.052),pick(greens),.01,0,range(0,tau));
      }
    }
  }

  // Two little wheel-thrown planters. The rolled rim, foot, soil, foliage,
  // and petals use the existing batches rather than individual scene objects.
  function planter(x,z,s,clay,flowers) {
    const local=(a,b,c) => V(x+s*a,s*b,z+s*c);
    const profile=[
      [.143,.002,.44],[.151,.013,.78],[.151,.034,.72],[.159,.042,1],
      [.185,.119,1.04],[.207,.212,.93],[.209,.23,.69],[.211,.237,1.24],
      [.213,.25,1.1],[.216,.272,.72],[.226,.277,.93],[.23,.289,1.23],
      [.23,.309,1.18],[.22,.317,1.25],[.198,.313,.82],[.194,.28,.4],
      [.193,.269,0],[.001,.27,0]
    ];
    const sides=36;
    for (const [row,[r,h,tint]] of profile.entries()) {
      for (let i=0;i<=sides;i++){
        const a=i*tau/sides;
        const rr=r*(1+.007*Math.sin(a*3+.42)+.008*Math.sin(a*11));
        const col=tint ? C(clay).multiplyScalar(tint*range(.91,1.1)) : C('#39261b');
        const k=wood.vertex(local(rr*Math.cos(a), h+.001*Math.sin(6*a),rr*Math.sin(a)),col,h*1.54,i/sides);
        if(i && row) {
          const p=k-sides-1;
          wood.face(p-1,k-1,p,p,k-1,k);
        }
      }
    }
    const shades=['#376757','#4c865d','#407461','#66894c','#6d985d','#46775f'].map(C);
    const phase=x*.43;
    // Alternating pairs of broad, folded hydrangea leaves with a pale vein.
    for(let j=0;j<42;j++){
      const a=2.39996*j, dir=V(Math.cos(a),0,Math.sin(a));
      const across=V(-dir.z,0,dir.x);
      const size=s*range(.22,.36);
      const height=range(.31,.56);
      const base=local(.05*dir.x,height,.05*dir.z);
      const shape=pick(shades).clone().multiplyScalar(.84+height*.47);
      const slope=range(-.31,.39);
      for(let i=0;i<=7;i++){
        const t=i/7;
        const point=base.clone().addScaledVector(dir,t*size);
        point.y+=size*(slope*t+.31*Math.sin(t*Math.PI));
        const width=size*(.285+(i%2)*.025)*Math.sin(Math.pow(t,.82)*Math.PI);
        for(let side=-1;side<=1;side++){
          const p=point.clone().addScaledVector(across,width*side);
          p.y-=width*Math.abs(side)*.42;
          const k=leaves.vertex(p,side?shape:shape.clone().multiplyScalar(1.54),.009*t,phase);
          if(i&&side>-1) leaves.face(k-4,k-1,k,k,k-3,k-4);
        }
      }
    }
    for(const [dx,dy,dz,r,tone] of flowers) {
      const centre=local(dx,dy,dz);
      bough([local(0,.245,0),local(dx*.61,dy*.73,dz*.62),centre],[.011,.008,.005],4,5,C('#4f6e41'));
      const base=C(tone),radius=r*s;
      // Distribute four-sepal florets over a softly flattened dome.
      for(let j=0;j<62;j++) {
        const a=j*2.39996, e=1-1.65*(j+.5)/62;
        const w=Math.sqrt(1-e*e);
        const normal=V(w*Math.cos(a),e,w*Math.sin(a));
        const u=normal.clone().cross(vertical).normalize();
        const v=u.clone().cross(normal);
        const p=centre.clone().addScaledVector(normal,radius*range(.77,.94));
        const florets=base.clone().multiplyScalar(range(.75,1.21)*(.97+e*.2));
        const throat=florets.clone().lerp(C('#fff4c9'),.42);
        const radiusPetal=radius*range(.193,.282);
        const spin=rand()*tau;
        for(let i=0;i<4;i++){
          const angle=spin+i*tau/4;
          const d=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
          const b=normal.clone().cross(d);
          const point=(l,breadth,curl)=>p.clone().addScaledVector(d,radiusPetal*l)
            .addScaledVector(b,radiusPetal*breadth).addScaledVector(normal,radiusPetal*curl);
          const k=leaves.vertex(p,throat,.005,phase);
          leaves.vertex(point(.61,-.48,.18),florets,.005,phase);
          leaves.vertex(point(1,-.09,.37),florets,.005,phase);
          leaves.vertex(point(.65,.46,.26),florets,.005,phase);
          leaves.face(k,k+1,k+2,k,k+2,k+3);
        }
      }
    }
  }
  planter(-5.37,.04,1.06,'#be805c',[
    [-.17,.61,.11,.127,'#c9b5fa'],[.017,.73,-.043,.142,'#ffdfed'],
    [.18,.59,.11,.126,'#fff5db'],[.01,.54,.23,.112,'#a999df'],[-.15,.56,-.12,.12,'#fac3cf']
  ]);
  planter(2.95,.42,.83,'#bd7450',[
    [-.16,.57,.073,.14,'#f6bace'],[.015,.7,-.035,.139,'#f8f0db'],
    [.163,.56,.104,.135,'#c6b7f6'],[.02,.54,.22,.105,'#fac9d6']
  ]);

  const trunks = wood.mesh(barkMat);
  const foliage = leaves.mesh(foliageMat);
  trunks.name = '树干、枝条和粗陶花盆';
  foliage.name = '柳叶、桃花与绣球';
  foliage.customDepthMaterial = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking, side: T.DoubleSide});
  foliage.customDepthMaterial.onBeforeCompile = addBreeze;
  root.add(trunks, foliage);
  return {root, update(time) { clock.value = time; }};
}

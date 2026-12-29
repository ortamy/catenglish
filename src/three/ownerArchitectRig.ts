import * as THREE from 'three';
export interface OwnerArchitectParts {
  crown:THREE.Group; mantle:THREE.Group; aura:THREE.Group; glyph:THREE.Group; orbit:THREE.Group;
  leftPanel:THREE.Group; rightPanel:THREE.Group;
  auraMaterial:THREE.MeshBasicMaterial; mintMaterial:THREE.MeshStandardMaterial;
  setVisible:(visible:boolean)=>void; dispose:()=>void;
}
/** Original regalia, allocated only when the role-derived primary appearance is equipped. */
export function buildOwnerArchitectParts(head:THREE.Group,body:THREE.Group,root:THREE.Group):OwnerArchitectParts {
  const gs:THREE.BufferGeometry[]=[],ms:THREE.Material[]=[];
  const geo=<T extends THREE.BufferGeometry>(g:T):T=>{gs.push(g);return g;};
  const mat=<T extends THREE.Material>(m:T):T=>{ms.push(m);return m;};
  const gold=mat(new THREE.MeshStandardMaterial({color:0xcfa75c,roughness:.58,metalness:.34}));
  const graphite=mat(new THREE.MeshStandardMaterial({color:0x242b35,roughness:.94,metalness:.02,side:THREE.DoubleSide}));
  const mint=mat(new THREE.MeshStandardMaterial({color:0x69dbba,roughness:.62,metalness:.08,emissive:0x3ea98c,emissiveIntensity:.12}));
  const lining=mat(new THREE.MeshStandardMaterial({color:0x527e79,roughness:.89,metalness:.02}));
  const auraMaterial=mat(new THREE.MeshBasicMaterial({color:0x78e4c7,transparent:true,opacity:.24,side:THREE.DoubleSide,depthWrite:false}));
  const mesh=(g:THREE.BufferGeometry,m:THREE.Material,parent:THREE.Group,x=0,y=0,z=0)=>{const a=new THREE.Mesh(g,m);a.position.set(x,y,z);a.castShadow=true;parent.add(a);return a;};
  const tube=(points:THREE.Vector3[],radius:number,m:THREE.Material,parent:THREE.Group,closed=false,segments=24)=>mesh(geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,closed),segments,radius,6,closed)),m,parent);
  const crown=new THREE.Group();crown.name='OwnerArchitectCrown';crown.position.set(0,.423,.025);head.add(crown);
  mesh(geo(new THREE.CylinderGeometry(.184,.168,.065,32,1,true)),graphite,crown,0,.025,0);
  for(const [y,r] of [[-.002,.168],[.063,.184]] as const){const a=mesh(geo(new THREE.TorusGeometry(r,.013,8,32)),gold,crown,0,y,0);a.rotation.x=Math.PI/2;}
  const peak=geo(new THREE.OctahedronGeometry(.055,0));for(let i=0;i<5;i++){const t=i/5*Math.PI*2+Math.PI/2;const p=mesh(peak,mint,crown,Math.cos(t)*.15,.091,Math.sin(t)*.15);p.scale.set(.47,.8,.47);p.rotation.y=-t;}
  const glyph=new THREE.Group();glyph.name='OwnerArchitectInfinity';glyph.position.set(0,.118,.184);crown.add(glyph);
  mesh(geo(new THREE.SphereGeometry(.11,20,12)),graphite,glyph).scale.set(1.18,.63,.18);
  function infinity(parent:THREE.Group,scale:number,m:THREE.Material){
    const points:THREE.Vector3[]=[];for(let i=0;i<40;i++){const t=i/40*Math.PI*2;points.push(new THREE.Vector3(Math.sin(t)*.092*scale,Math.sin(2*t)*.037*scale,.023*scale+Math.cos(t)*.006*scale));}
    tube(points,.0095*scale,m,parent,true,40);
  }
  infinity(glyph,1,gold);
  const orbit=new THREE.Group();orbit.name='OwnerArchitectOrbit';orbit.position.set(0,.149,0);crown.add(orbit);
  mesh(geo(new THREE.TorusGeometry(.228,.005,6,36)),mint,orbit).rotation.x=Math.PI/2;
  const bead=geo(new THREE.OctahedronGeometry(.021,0));mesh(bead,mint,orbit,-.228);mesh(bead,gold,orbit,.228);
  const mantle=new THREE.Group();mantle.name='OwnerArchitectMantle';body.add(mantle);
  const profile=[[.82,.34,.31],[.72,.40,.36],[.58,.45,.414],[.34,.49,.451],[.28,.48,.443]] as const;
  function radii(y:number){for(let k=0;k<profile.length-1;k++){const a=profile[k],b=profile[k+1];if(y<=a[0]&&y>=b[0]){const t=(a[0]-y)/(a[0]-b[0]);return [THREE.MathUtils.lerp(a[1],b[1],t),THREE.MathUtils.lerp(a[2],b[2],t)];}}return [.48,.443];}
  function panel(side:number){
    const pivot=new THREE.Group();pivot.name=side<0?'OwnerArchitectCapeL':'OwnerArchitectCapeR';pivot.position.y=.82;mantle.add(pivot);
    const rows=12,cols=8,positions:number[]=[],indices:number[]=[];
    const sample=(t:number,u:number)=>{const y=.82-.54*t,[rx,rz]=radii(y);const x=THREE.MathUtils.lerp(.13+.10*t,.32+.135*t,u);const z=-Math.max(.19,rz*Math.sqrt(Math.max(0,1-(x/rx)**2))+.065+.015*t);return new THREE.Vector3(side*x,y-.82,z-Math.sin(u*Math.PI*3)*.014*t);};
    for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){const v=sample(r/rows,c/cols);positions.push(v.x,v.y,v.z);}
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const i=r*(cols+1)+c;indices.push(i,i+1,i+cols+1,i+1,i+cols+2,i+cols+1);}
    const cloth=geo(new THREE.BufferGeometry());cloth.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));cloth.setIndex(indices);cloth.computeVertexNormals();mesh(cloth,graphite,pivot);
    tube(Array.from({length:13},(_,i)=>sample(i/12,1)),.010,gold,pivot);
    tube(Array.from({length:9},(_,i)=>sample(1,i/8)),.009,gold,pivot);
    const inset=Array.from({length:13},(_,i)=>sample(i/12,.90));inset.forEach(p=>p.z-=.008);tube(inset,.006,lining,pivot);return pivot;
  }
  const leftPanel=panel(-1),rightPanel=panel(1);
  for(const side of [-1,1])tube([new THREE.Vector3(side*.27,.82,-.18),new THREE.Vector3(side*.30,.83,.02),new THREE.Vector3(side*.23,.75,.28),new THREE.Vector3(0,.665,.405)],.016,gold,mantle);
  const brooch=new THREE.Group();brooch.position.set(0,.66,.403);mantle.add(brooch);mesh(geo(new THREE.SphereGeometry(.085,16,10)),graphite,brooch).scale.set(1.06,.73,.2);infinity(brooch,.67,mint);
  const aura=new THREE.Group();aura.name='OwnerArchitectGroundAura';aura.position.y=.03;root.add(aura);
  const ground=mesh(geo(new THREE.RingGeometry(.735,.76,48)),auraMaterial,aura);ground.rotation.x=-Math.PI/2;ground.castShadow=false;
  const setVisible=(v:boolean)=>{crown.visible=v;mantle.visible=v;aura.visible=v;};setVisible(false);
  return {crown,mantle,aura,glyph,orbit,leftPanel,rightPanel,auraMaterial,mintMaterial:mint,setVisible,dispose:()=>{crown.removeFromParent();mantle.removeFromParent();aura.removeFromParent();gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}};
}
/** Existing frame loops: no RAF or allocation. */
export function updateOwnerArchitectAnimation(p:OwnerArchitectParts,elapsed:number,dt:number,moving:boolean,reduced:boolean):void {
  if(!p.crown.visible)return;const t=reduced?0:elapsed;
  p.orbit.rotation.y=reduced?0:t*.62;p.glyph.rotation.y=reduced?0:Math.sin(t*1.1)*.16;
  p.glyph.position.y=.118+(reduced?0:Math.sin(t*1.4)*.005);
  p.auraMaterial.opacity=reduced ? .24 : .24+Math.sin(t*1.8)*.055;p.mintMaterial.emissiveIntensity=reduced ? .12 : .12+Math.sin(t*2.1)*.055;
  const delta=Math.min(.05,Math.max(0,dt)),lag=moving ? .035 : 0;
  const lx=reduced?0:-.025-lag+Math.sin(t*2.4-.5)*.012,rx=reduced?0:-.025-lag+Math.sin(t*2.4+.5)*.012,sway=reduced?0:Math.sin(t*1.9)*.012;
  p.leftPanel.rotation.x=reduced?0:THREE.MathUtils.damp(p.leftPanel.rotation.x,lx,8,delta);p.rightPanel.rotation.x=reduced?0:THREE.MathUtils.damp(p.rightPanel.rotation.x,rx,8,delta);
  p.leftPanel.rotation.z=reduced?0:THREE.MathUtils.damp(p.leftPanel.rotation.z,-sway,8,delta);p.rightPanel.rotation.z=reduced?0:THREE.MathUtils.damp(p.rightPanel.rotation.z,sway,8,delta);
}

// Original offline mesh gate. Bloodshot sim QA / QEM are design references only.
// No runtime dependencies, schema changes or use of the Helium draft.
const finite = Number.isFinite;
export function auditStaticMesh({positions, indices}, {expectedGroundY=0, minGap=-.002, maxGap=.025, maxTriangles=2000} = {}) {
  if (![expectedGroundY,minGap,maxGap,maxTriangles].every(finite) || minGap > maxGap || !Number.isInteger(maxTriangles) || maxTriangles < 1) throw new RangeError('invalid audit policy');
  const errors=new Set(); const vertices=positions?.length/3, triangles=indices?.length/3;
  if (!Number.isInteger(vertices)||vertices<3||!Number.isInteger(triangles)||triangles<1) return {ok:false,issues:['shape']};
  if (triangles>maxTriangles) errors.add('triangle-budget');
  if (!Array.from(positions).every(finite)) return {ok:false,issues:['nonfinite-position']};
  const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
  for(let i=0;i<positions.length;i++){let k=i%3;bounds.min[k]=Math.min(bounds.min[k],positions[i]);bounds.max[k]=Math.max(bounds.max[k],positions[i]);}
  const used=new Set(), faces=new Set();
  for(let i=0;i<indices.length;i+=3){
    const tri=Array.from(indices.slice(i,i+3));
    if(tri.some(x=>!Number.isInteger(x)||x<0||x>=vertices)){errors.add('index-range');continue;}
    tri.forEach(x=>used.add(x));
    const key=tri.slice().sort((a,b)=>a-b).join('/');
    if(faces.has(key))errors.add('duplicate-face');faces.add(key);
    const [a,b,c]=tri.map(v=>Array.from(positions.slice(v*3,v*3+3)));
    const u=b.map((x,k)=>x-a[k]),v=c.map((x,k)=>x-a[k]);
    const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    if(!finite(Math.hypot(...cross))||Math.hypot(...cross)<1e-10)errors.add('degenerate-face');
  }
  if(used.size!==vertices)errors.add('unused-vertex');
  const gap=bounds.min[1]-expectedGroundY;
  if(gap<minGap||gap>maxGap)errors.add('ground-gap');
  return {ok:!errors.size,issues:[...errors].sort(),triangles,vertices,bounds,gap};
}
export function createCrateFixture() {
  return {positions:[-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5,-.5,1,-.5,.5,1,-.5,.5,1,.5,-.5,1,.5],
    indices:[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]};
}

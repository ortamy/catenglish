import test from 'node:test'; import assert from 'node:assert/strict';
import {auditStaticMesh,createCrateFixture} from './mesh.mjs';
test('grounded 12-triangle crate deterministic pass',()=>{let a=auditStaticMesh(createCrateFixture());assert.equal(a.ok,true);assert.equal(a.triangles,12);assert.equal(a.gap,0);assert.deepEqual(a,auditStaticMesh(createCrateFixture()));});
test('accepts typed arrays',()=>{let m=createCrateFixture();assert.equal(auditStaticMesh({positions:new Float32Array(m.positions),indices:new Uint16Array(m.indices)}).ok,true);});
test('rejects budgets and displaced ground',()=>{let m=createCrateFixture();assert.ok(auditStaticMesh(m,{maxTriangles:11}).issues.includes('triangle-budget'));assert.ok(auditStaticMesh(m,{expectedGroundY:1}).issues.includes('ground-gap'));});
test('rejects malformed position and invalid index',()=>{let m=createCrateFixture();m.positions[0]=NaN;assert.deepEqual(auditStaticMesh(m).issues,['nonfinite-position']);m=createCrateFixture();m.indices[0]=99;assert.ok(auditStaticMesh(m).issues.includes('index-range'));});
test('rejects duplicate/degenerate faces and unused vertex',()=>{let m=createCrateFixture();m.indices.push(1,0,2,0,0,1);m.positions.push(0,0,0);let q=auditStaticMesh(m);for(let i of ['duplicate-face','degenerate-face','unused-vertex'])assert.ok(q.issues.includes(i));});
test('validates policy',()=>assert.throws(()=>auditStaticMesh(createCrateFixture(),{maxTriangles:-1}),RangeError));

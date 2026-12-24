import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { evaluateGiftBoxPose } from './giftBox3D.ts';

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

test('evaluateGiftBoxPose returns bounded finite values and responds to hover', () => {
  const idle = evaluateGiftBoxPose(0.8, 0, false);
  const hovered = evaluateGiftBoxPose(0.8, 1, false);

  for (const val of Object.values(idle)) {
    assert.ok(Number.isFinite(val), `Expected finite idle value, got ${val}`);
  }
  for (const val of Object.values(hovered)) {
    assert.ok(Number.isFinite(val), `Expected finite hover value, got ${val}`);
  }

  assert.ok(hovered.lidLiftY > idle.lidLiftY, 'Hover should lift gift lid slightly');
  assert.ok(hovered.scale > idle.scale, 'Hover should scale gift box subtly');
  assert.ok(hovered.bobY > idle.bobY, 'Hover should lift gift box slightly');
});

test('evaluateGiftBoxPose freezes oscillation when reducedMotion is enabled', () => {
  const a = evaluateGiftBoxPose(0.25, false, true);
  const b = evaluateGiftBoxPose(4.75, false, true);

  assert.deepEqual(a, b, 'Reduced motion must keep pose identical regardless of elapsed time');
  assert.equal(a.rotZ, 0);
  assert.equal(a.lidTiltZ, 0);
});

test('GiftIcon3D lazy-loads giftBox3D without statically importing three', () => {
  const source = readProjectFile('src/components/GiftIcon3D.tsx');
  assert.ok(!/from\s+['"]three['"]/.test(source), 'GiftIcon3D must not statically import three');
  assert.ok(
    /import\(['"]\.\.\/three\/giftBox3D['"]\)/.test(source),
    'GiftIcon3D must dynamically import ../three/giftBox3D'
  );
  assert.ok(source.includes('IntersectionObserver'), 'GiftIcon3D should observe visibility');
  assert.ok(source.includes('CssFallbackGiftCube'), 'GiftIcon3D should provide CSS 3D fallback');
  assert.ok(!source.includes('<svg'), 'GiftIcon3D must not render a 2D SVG gift icon');
});

test('giftBox3D pool implements visibility, context loss/restore, software GL, and full dispose', () => {
  const source = readProjectFile('src/three/giftBox3D.ts');
  assert.ok(source.includes('visibilitychange'), 'Pool must pause/resume on visibilitychange');
  assert.ok(source.includes('webglcontextlost'), 'Pool must handle webglcontextlost');
  assert.ok(source.includes('webglcontextrestored'), 'Pool must handle webglcontextrestored');
  assert.ok(source.includes('staticSceneMode'), 'Pool must respect staticSceneMode');
  assert.ok(source.includes('reducedMotion'), 'Pool must respect reducedMotion');
  assert.ok(source.includes('RoomEnvironment'), 'Pool should reuse RoomEnvironment lighting');
  assert.ok(source.includes('disposeAllResources'), 'Pool must dispose all resources when idle');
  assert.ok(source.includes('probeWebGLCapability'), 'Pool must detect software WebGL renderers via webglLifecycle');
  assert.ok(readProjectFile('src/three/webglLifecycle.ts').includes('SwiftShader'), 'webglLifecycle must detect SwiftShader software WebGL renderers');
});

test('DashboardView Refer & Earn banner is solid emerald green with 3D gift and no via-white fade', () => {
  const source = readProjectFile('src/components/DashboardView.tsx');
  const start = source.indexOf('data-testid="dashboard-invite-teaser"');
  assert.ok(start !== -1, 'Missing dashboard-invite-teaser');
  const end = source.indexOf('</section>', start);
  assert.ok(end !== -1, 'Missing closing </section> for dashboard-invite-teaser');
  const snippet = source.slice(start, end);

  assert.ok(snippet.includes('bg-emerald-700'), 'Banner must use solid deep emerald background');
  assert.ok(snippet.includes('dark:bg-[#161c24]'), 'Banner must use calm solid dark surface in dark mode');
  assert.ok(!snippet.includes('via-white'), 'Banner must not include washed-out via-white gradient');
  assert.ok(!snippet.includes('<svg'), 'Banner must not contain legacy inline 2D gift SVG');
  assert.ok(!snippet.includes('<Gift '), 'Banner CTA must not duplicate 2D Gift icon');
  assert.ok(snippet.includes('<GiftIcon3D'), 'Banner must render pooled 3D GiftIcon3D');
  assert.ok(snippet.includes('data-testid="dashboard-open-invite-btn"'), 'Preserve CTA testid');
  assert.ok(
    snippet.includes('data-testid="dashboard-dismiss-earn-card-btn"'),
    'Preserve dismiss testid'
  );
});

test('TopNav invite menu item uses pooled 3D GiftIcon3D with solid emerald theme and header Earn pill is removed', () => {
  const source = readProjectFile('src/components/TopNav.tsx');
  assert.equal(source.includes('data-testid="topnav-earn-coins-btn"'), false, 'Header Earn pill must be removed');
  const pillStart = source.indexOf('data-testid="nav-tab-invite"');
  assert.ok(pillStart !== -1, 'Missing nav-tab-invite');
  const pillSnippet = source.slice(pillStart, pillStart + 1100);

  assert.ok(pillSnippet.includes('<GiftIcon3D'), 'TopNav invite item must render GiftIcon3D');
  assert.ok(pillSnippet.includes('bg-emerald-700'), 'TopNav invite item must use solid emerald');
  assert.ok(!pillSnippet.includes('<Gift '), 'TopNav invite item must not render 2D Gift icon');
  assert.ok(!source.includes("from 'lucide-react'") || !/\bGift\b/.test(source), 'Remove unused Gift import from TopNav');
});

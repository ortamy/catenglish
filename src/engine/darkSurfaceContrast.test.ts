import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

test('dark theme tokens pin opaque #161e24 card surfaces and crisp hairlines', () => {
  const css = readProjectFile('src/index.css');
  assert.match(css, /\.dark\s*\{[\s\S]*--surface-card:\s*#161e24;/);
  assert.match(css, /\.dark\s*\{[\s\S]*--border-hairline:\s*rgba\(255,\s*255,\s*255,\s*0\.1\);/);
  assert.match(css, /\.dark\s+\.catenglish-shimmer-bar::after\s*\{/);
});

test('CatOutfitShopView has zero unpaired bright preview or banner glare backdrops', () => {
  const src = readProjectFile('src/components/CatOutfitShopView.tsx');
  const lines = src.split('\n');
  const riskyPattern = /from-\[#e2ebe5\]|from-\[#e4ede7\]|from-amber-50\/70 via-white/;

  lines.forEach((line, idx) => {
    if (!riskyPattern.test(line)) return;
    assert.match(
      line,
      /dark:(?:bg-none|bg-|from-)/,
      `Unpaired light backdrop at CatOutfitShopView.tsx:${idx + 1}: ${line.trim()}`
    );
  });
});

test('RARITY_META uses opaque #161e24 dark card frames without milky washes', () => {
  const src = readProjectFile('src/engine/catOutfitShopEngine.ts');
  const start = src.indexOf('export const RARITY_META');
  const end = src.indexOf('export const ', start + 1);
  assert.ok(start !== -1 && end > start, 'RARITY_META block must exist');

  const block = src.slice(start, end);
  const frameMatches = block.match(/cardFrameClass:\s*'[^']+'/g) ?? [];
  assert.equal(frameMatches.length, 5, 'Expected 5 rarity tiers in RARITY_META');
  for (const entry of frameMatches) {
    assert.match(entry, /dark:bg-\[#161e24\]/, `Missing opaque dark card bg in ${entry}`);
    assert.doesNotMatch(entry, /dark:from-[a-z]+-950\/20/, `Milky dark wash found in ${entry}`);
  }
});

test('game mode portrait frames and halo stay dark-mode safe without white haze', () => {
  const specSrc = readProjectFile('src/three/gameModePortraitSpec.ts');
  const frameMatches = specSrc.match(/frameClassName:\s*\n?\s*'[^']+'/g) ?? [];
  assert.ok(frameMatches.length >= 9, 'Expected at least 9 game mode portrait frame specs');
  for (const entry of frameMatches) {
    assert.match(entry, /dark:bg-\[#161e24\]/, `Missing dark card bg in ${entry}`);
  }

  const portraitSrc = readProjectFile('src/components/GameModePortrait3D.tsx');
  assert.match(portraitSrc, /bg-white\/55\s+dark:bg-transparent/);
});

test('Platega chest preview, Invite banner, and Share QR surface honor contrast rules', () => {
  const plategaSrc = readProjectFile('src/components/PlategaTariffsSection.tsx');
  assert.match(plategaSrc, /dark:from-\[#1d252b\] dark:via-\[#161e24\] dark:to-\[#11171c\]/);
  assert.match(plategaSrc, /dark:bg-\[#241e13\]/);

  const inviteSrc = readProjectFile('src/components/InviteEarnView.tsx');
  for (const [idx, line] of inviteSrc.split('\n').entries()) {
    if (/(?<![a-z-]:)(?:bg-white|from-amber-50\/70)(?![a-z0-9-])/.test(line)) {
      assert.match(
        line,
        /dark:(?:bg-|from-|bg-none)/,
        `Unpaired light surface at InviteEarnView.tsx:${idx + 1}: ${line.trim()}`
      );
    }
  }

  const shareSrc = readProjectFile('src/components/ShareCatCardPanel.tsx');
  assert.match(shareSrc, /bg-white border border-slate-200 dark:border-white\/20/);
  assert.match(shareSrc, /dark:border-white\/10/);
});

test('studio and widget 3D renderers keep ACES exposure <= 1.0 to prevent glare', () => {
  const files = [
    'src/three/shopInteractive3D.ts',
    'src/three/outfitThumbnailRenderer.ts',
    'src/three/InviteCatChest3D.tsx',
    'src/three/CatStage.tsx',
    'src/three/giftBox3D.ts',
    'src/three/badgeMedallion3D.ts',
    'src/three/gameModePortraitEngine.ts',
    'src/three/FooterCatPerched3D.tsx',
  ];

  for (const file of files) {
    const src = readProjectFile(file);
    const match = src.match(/renderer\.toneMappingExposure\s*=\s*([0-9.]+)/);
    assert.ok(match, `Missing toneMappingExposure assignment in ${file}`);
    const exposure = Number(match[1]);
    assert.ok(
      Number.isFinite(exposure) && exposure <= 1.0,
      `Expected ${file} toneMappingExposure <= 1.0, got ${exposure}`
    );
  }
});

test('legendary outfit materials keep emissive intensities restrained', () => {
  const src = readProjectFile('src/three/catMaterials.ts');
  const checks: Array<[string, number]> = [
    ['cinderLavaCloakMat', 0.85],
    ['cinderEmberMat', 1.1],
    ['lilyWaterRippleMat', 0.5],
    ['lilyFireflyMat', 1.05],
  ];

  for (const [matName, maxVal] of checks) {
    const blockMatch = src.match(new RegExp(`const ${matName}[\\s\\S]{0,360}?emissiveIntensity:\\s*([0-9.]+)`));
    assert.ok(blockMatch, `Missing emissiveIntensity for ${matName}`);
    const val = Number(blockMatch[1]);
    assert.ok(val <= maxVal, `Expected ${matName}.emissiveIntensity <= ${maxVal}, got ${val}`);
  }
});

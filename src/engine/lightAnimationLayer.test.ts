import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, '..', '..');

function read(rel: string): string {
  return fs.readFileSync(path.join(WORKSPACE_ROOT, rel), 'utf8');
}

function walkTsx(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walkTsx(p, out);
    else if (entry.name.endsWith('.tsx')) out.push(p);
  }
  return out;
}

test('App wraps the root in a single LazyMotion boundary with the domAnimation bundle', () => {
  const appSource = read('src/App.tsx');
  assert.equal((appSource.match(/<LazyMotion\b/g) ?? []).length, 1, 'exactly one LazyMotion boundary');
  assert.ok(appSource.includes('<LazyMotion features={domAnimation}>'));
  assert.ok(appSource.includes('</LazyMotion>'));
  assert.ok(appSource.includes('MotionConfig reducedMotion={motionConfigMode}'));
  assert.ok(appSource.indexOf('<LazyMotion') > appSource.indexOf('<MotionConfig'), 'LazyMotion stays inside MotionConfig');
});

test('Every UI component migrated from motion to m has no leftover motion.* JSX and no motion binding import', () => {
  const files = walkTsx(path.join(WORKSPACE_ROOT, 'src')).filter((f) =>
    fs.readFileSync(f, 'utf8').includes("from 'motion/react'")
  );
  assert.ok(files.length >= 24, `expected migrated UI components, got ${files.length}`);
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    const rel = path.relative(WORKSPACE_ROOT, file);
    assert.equal(/<motion\.|<\/motion\./.test(src), false, `${rel} still renders motion.* JSX`);
    assert.equal(/import \{[^}]*\bmotion\b[^}]*\} from 'motion\/react'/.test(src), false, `${rel} still imports motion`);
  }
});

test('NumberTicker stays dependency-free, honors reducedMotion and cleans up animation frames', () => {
  const ticker = read('src/components/NumberTicker.tsx');
  assert.ok(ticker.includes('reducedMotion'));
  assert.ok(ticker.includes('prefers-reduced-motion'));
  assert.ok(ticker.includes('requestAnimationFrame'));
  assert.ok(ticker.includes('cancelAnimationFrame'));
  assert.ok(ticker.includes('document.hidden'));
  assert.equal(/from '(framer-motion|motion|gsap|animejs|lottie-web)'/.test(ticker), false, 'no animation runtime dependency');
});

test('Skeleton shimmer sweep is pure CSS and disabled under reduced motion', () => {
  const skeleton = read('src/components/Skeleton.tsx');
  const css = read('src/index.css');
  assert.ok(skeleton.includes('catenglish-shimmer-bar'));
  assert.ok(css.includes('@keyframes catenglish-shimmer-sweep'));
  const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.ok(reduced.includes('.catenglish-shimmer-bar::after'));
});

test('No new animation dependencies or 2D illustration packs were added', () => {
  const pkg = JSON.parse(read('package.json'));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const banned of ['animejs', 'anime', 'konva', 'two.js', 'tw.js', 'lottie-web', 'gifenc']) {
    assert.equal(banned in deps, false, `${banned} must not be added`);
  }
  assert.ok(deps.motion, 'existing motion dependency stays');
});

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TopNav, type AppTab } from '../components/TopNav.tsx';

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, '..', '..');

const noop = () => {};

function renderTopNavForView(opts: { activeTab: AppTab; isLandingActive?: boolean; showVocabDeck?: boolean }): string {
  return renderToStaticMarkup(
    React.createElement(TopNav, {
      activeTab: opts.activeTab,
      isLandingActive: Boolean(opts.isLandingActive),
      showVocabDeck: Boolean(opts.showVocabDeck),
      onSelectTab: noop,
      onQuickPractice: noop,
      onOpenOutfitShop: noop,
      onOpenSettings: noop,
      onOpenLanding: noop,
      xp: 0,
      coins: 60,
      streakDays: 0,
    })
  );
}

test('TopNav Navigation drawer defaults strictly closed across Landing, Dashboard, Lessons, Dictionary, and Games', () => {
  const views: Array<{ name: string; activeTab: AppTab; isLandingActive?: boolean; showVocabDeck?: boolean }> = [
    { name: 'Landing', activeTab: 'dashboard', isLandingActive: true },
    { name: 'Dashboard', activeTab: 'dashboard' },
    { name: 'Lessons', activeTab: 'learn' },
    { name: 'Dictionary', activeTab: 'dictionary' },
    { name: 'Games', activeTab: 'games' },
    { name: 'VocabDeck', activeTab: 'learn', showVocabDeck: true },
  ];

  for (const view of views) {
    const html = renderTopNavForView(view);
    assert.ok(html.includes('data-testid="topnav-burger-btn"'), `${view.name}: burger button must render`);
    assert.ok(html.includes('aria-expanded="false"'), `${view.name}: drawer must report aria-expanded="false"`);
    assert.equal(
      html.includes('data-testid="topnav-burger-menu"'),
      false,
      `${view.name}: closed drawer panel must not render in DOM`
    );
    assert.equal(
      html.includes('data-testid="topnav-burger-backdrop"'),
      false,
      `${view.name}: closed drawer backdrop must not render in DOM`
    );
    assert.equal(
      html.includes('fixed inset-0'),
      false,
      `${view.name}: closed drawer must not render any blocking fixed inset-0 layer`
    );
  }
});

test('TopNav source enforces non-persisted state, route/history auto-close, immediate unmount, Escape/backdrop close, and zero scroll lock leaks', () => {
  const topNavSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/TopNav.tsx'),
    'utf8'
  );

  // Strictly non-persisted closed default
  assert.ok(topNavSrc.includes('useState(false)'));
  assert.equal(topNavSrc.includes('localStorage'), false);
  assert.equal(topNavSrc.includes('sessionStorage'), false);
  assert.equal(topNavSrc.includes('URLSearchParams'), false);

  // Auto-close on active screen/route/history/bfcache changes
  assert.ok(topNavSrc.includes('[activeTab, showVocabDeck, isLandingActive]'));
  assert.ok(topNavSrc.includes("window.addEventListener('popstate', closeMenu)"));
  assert.ok(topNavSrc.includes("window.addEventListener('hashchange', closeMenu)"));
  assert.ok(topNavSrc.includes("window.addEventListener('pageshow', closeMenu)"));
  assert.ok(topNavSrc.includes("event.key === 'Escape'"));
  assert.ok(topNavSrc.includes('e.target === e.currentTarget'));

  // Immediately unmounts backdrop & menu when closed (no lingering AnimatePresence exit overlay)
  assert.equal(topNavSrc.includes('<AnimatePresence'), false);

  // TopNav itself never locks body scroll
  assert.equal(topNavSrc.includes('document.body.style.overflow'), false);

  // Fullscreen 3D views never restore a sticky 'hidden' body scroll lock on unmount
  for (const relPath of [
    'src/components/CatTownView.tsx',
    'src/components/SleuthpawyFullscreenShell.tsx',
  ]) {
    const src = fs.readFileSync(path.join(WORKSPACE_ROOT, relPath), 'utf8');
    assert.ok(
      src.includes("prevOverflow === 'hidden' ? '' : prevOverflow"),
      `${relPath} must clear sticky hidden body overflow on unmount`
    );
  }
});

test('Dictionary Word Anatomy and visual cues use flat calm dark surfaces without bright gradients or radial glows', () => {
  const dictViewSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/DictionaryView.tsx'),
    'utf8'
  );
  const dictCueSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/DictionaryVisualCue.tsx'),
    'utf8'
  );

  // Zero neon radial glows or bright pastel gradients in Word Anatomy chips
  assert.equal(dictViewSrc.includes('bg-radial'), false);
  assert.equal(dictViewSrc.includes('bg-gradient-to-br'), false);
  assert.equal(dictViewSrc.includes('shadow-[0_12px_28px_'), false);
  assert.equal(dictViewSrc.includes('shadow-[0_10px_24px_'), false);
  assert.equal(dictViewSrc.includes('via-amber-50 to-white'), false);
  assert.equal(dictViewSrc.includes('via-emerald-50 to-white'), false);

  // Explicit flat dark surfaces for every morpheme kind & nuance callout
  assert.ok(dictViewSrc.includes('dark:bg-[#1e2124] dark:text-amber-100'));
  assert.ok(dictViewSrc.includes('dark:bg-[#152420] dark:text-emerald-100'));
  assert.ok(dictViewSrc.includes('dark:bg-[#16212b] dark:text-sky-100'));
  assert.ok(dictViewSrc.includes('dark:bg-[#1d1c29] dark:text-violet-100'));
  assert.ok(dictViewSrc.includes('dark:bg-[#1f1c18]'));

  // Every visual cue motif has a flat dark background
  assert.equal(dictCueSrc.match(/dark:bg-\[#[0-9a-f]{6}\]/g)?.length, 10);
});

test('TopNav header row elements share uniform fixed h-9 sm:h-10 box-border heights and calm dark SiteFooter avoids bright gradients', () => {
  const html = renderTopNavForView({ activeTab: 'dashboard' });
  assert.equal(html.includes('data-testid="topnav-earn-coins-btn"'), false, 'Earn pill should be removed from TopNav header');
  for (const testId of [
    'topnav-streak-btn',
    'topnav-xp-btn',
    'topnav-coins-btn',
    'topnav-burger-btn',
  ]) {
    const idx = html.indexOf(`data-testid="${testId}"`);
    assert.ok(idx !== -1, `TopNav missing ${testId}`);
    const tagStart = html.lastIndexOf('<button', idx);
    const tagEnd = html.indexOf('>', idx);
    const openTag = html.slice(tagStart, tagEnd);
    assert.ok(openTag.includes('h-9'), `${testId} must use h-9 on mobile`);
    assert.ok(openTag.includes('sm:h-10'), `${testId} must use sm:h-10 on desktop`);
    assert.ok(openTag.includes('box-border'), `${testId} must use box-border`);
    assert.ok(openTag.includes('leading-none'), `${testId} must use leading-none`);
    assert.equal(openTag.includes('h-11'), false, `${testId} must not mix h-11`);
    assert.equal(openTag.includes('min-h-[44px]'), false, `${testId} must not mix min-h-[44px]`);
  }

  const footerSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/SiteFooter.tsx'),
    'utf8'
  );
  assert.ok(footerSrc.includes('bg-[#0f1419]'), 'SiteFooter should use calm dark #0f1419 surface');
  assert.equal(footerSrc.includes('bg-gradient-to-r'), false, 'SiteFooter must not use bright gradient brand text');
});


test('admin QA infinity is display-only and requires a linked account plus verified capability', () => {
  const common = {activeTab:'dashboard' as const, xp:335, coins:210, streakDays:2, onSelectTab:()=>{},onQuickPractice:()=>{},onOpenOutfitShop:()=>{},onOpenSettings:()=>{}};
  const linked = {email:'example@example.invalid',playerId:'qa-test',nickname:'Test',linkedAt:'',lastSyncedAt:''};
  const render=(extra:object)=>renderToStaticMarkup(React.createElement(TopNav,{...common,...extra}));
  assert.doesNotMatch(render({ownerQaEnabled:true}),/topnav-qa-infinity/);
  assert.doesNotMatch(render({linkedAccount:linked}),/topnav-qa-infinity/);
  assert.match(render({linkedAccount:linked,ownerQaEnabled:true}),/data-testid="topnav-qa-infinity"[^>]*>∞/);
});

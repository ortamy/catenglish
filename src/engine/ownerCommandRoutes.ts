export const OWNER_QA_TABS = ['catalog', 'games', 'audience', 'arcade', 'kids', 'lessons'] as const;
export type OwnerQaTab = typeof OWNER_QA_TABS[number];
export const OWNER_STUDIO_TABS = ['overview', 'product', 'payments', 'users', 'analytics', 'settings'] as const;
export type OwnerStudioTab = typeof OWNER_STUDIO_TABS[number];

export function ownerQaTabFromSearch(search: string): OwnerQaTab {
  const tab = new URLSearchParams(search).get('tab');
  return OWNER_QA_TABS.find(value => value === tab) ?? 'catalog';
}
export function ownerStudioTabFromSearch(search: string): OwnerStudioTab {
  const tab = new URLSearchParams(search).get('tab');
  return OWNER_STUDIO_TABS.find(value => value === tab) ?? 'overview';
}

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OWNER_QA_TABS, OWNER_STUDIO_TABS, ownerQaTabFromSearch, ownerStudioTabFromSearch } from './ownerCommandRoutes.ts';

test('owner action routes accept only known internal view names', () => {
  for (const tab of OWNER_QA_TABS) assert.equal(ownerQaTabFromSearch('?tab='+tab), tab);
  for (const tab of OWNER_STUDIO_TABS) assert.equal(ownerStudioTabFromSearch('?tab='+tab), tab);
  for (const invalid of ['', '?tab=https://example.com', '?tab=delete', '?tab=admin', '?tab=__proto__']) {
    assert.equal(ownerQaTabFromSearch(invalid),'catalog');
    assert.equal(ownerStudioTabFromSearch(invalid),'overview');
  }
});

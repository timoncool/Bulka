import test from 'node:test';
import assert from 'node:assert/strict';
import { trackQuery } from './trackQuery.mjs';

test('short links survive campaign parameters on either side', () => {
  for (const link of ['?J01s5i1J0200', '?J01s5i1J0200&utm_medium=chat', '?utm_source=tg&J01s5i1J0200']) {
    assert.equal(trackQuery(link), 'J01s5i1J0200');
  }
  assert.equal(trackQuery('?-a_bC012'), '-a_bC012');
});

test('ordinary query parameters are not song IDs', () => {
  for (const link of ['', '?new', '?utm_campaign=demo', '?utm_source=tg&lang=en', '?foo=J01s5i1J0200', '?a/b/cd123', '?012345678901234567890']) {
    assert.equal(trackQuery(link), null);
  }
});

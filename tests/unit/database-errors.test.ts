import assert from 'node:assert/strict';
import test from 'node:test';

import { isMissingTableError } from '../../src/server/db/database-errors';

test('recognises Prisma missing-table errors and wrapped causes', () => {
  assert.equal(isMissingTableError({ code: 'P2021' }), true);
  assert.equal(
    isMissingTableError({
      message:
        'The table `public.UserPreference` does not exist in the current database.',
    }),
    true,
  );
  assert.equal(
    isMissingTableError({
      code: 'P2010',
      meta: { code: '42P01' },
    }),
    true,
  );
  assert.equal(
    isMissingTableError({
      message: 'query failed',
      cause: { code: '42P01', message: 'relation "UserPreference" does not exist' },
    }),
    true,
  );
});

test('does not treat unrelated database errors as missing tables', () => {
  assert.equal(isMissingTableError(null), false);
  assert.equal(isMissingTableError({ code: 'P2002' }), false);
  assert.equal(
    isMissingTableError({ message: 'Can’t reach database server' }),
    false,
  );
});

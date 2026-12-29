type DatabaseErrorLike = {
  code?: unknown;
  meta?: unknown;
  message?: unknown;
  cause?: unknown;
};

const MISSING_TABLE_CODES = new Set(['P2021', '42P01']);

function codeOf(value: unknown) {
  return typeof value === 'string' ? value : undefined;
}

/**
 * Recognises Prisma and PostgreSQL errors for a table or relation that has not
 * been created yet (for example, when a deployment runs before its migration).
 */
export function isMissingTableError(
  error: unknown,
  seen = new Set<unknown>(),
): boolean {
  if (!error || typeof error !== 'object' || seen.has(error)) {
    return false;
  }

  seen.add(error);
  const candidate = error as DatabaseErrorLike;

  if (MISSING_TABLE_CODES.has(codeOf(candidate.code) ?? '')) {
    return true;
  }

  if (candidate.meta && typeof candidate.meta === 'object') {
    const meta = candidate.meta as { code?: unknown; message?: unknown };

    if (MISSING_TABLE_CODES.has(codeOf(meta.code) ?? '')) {
      return true;
    }

    if (typeof meta.message === 'string' && /does not exist/i.test(meta.message)) {
      return true;
    }
  }

  if (
    typeof candidate.message === 'string' &&
    /(relation|table).+does not exist/i.test(candidate.message)
  ) {
    return true;
  }

  if ('cause' in candidate) {
    return isMissingTableError(candidate.cause, seen);
  }

  return false;
}

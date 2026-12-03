'use client';

import Link from 'next/link';
import { AccessBoundary } from '@/features/auth/components/AuthShell';
import { buttonClasses } from '@/components/ui/Button';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // The digest is the only handle that ties this screen to the server log line
  const description = error.digest
    ? `A temporary application fault interrupted this screen. Your signed-in session is unaffected. If the fault repeats, give the administrator this reference: ${error.digest}.`
    : 'A temporary application fault interrupted this screen. Your signed-in session is unaffected. Try the request again; if the fault repeats, give the administrator the time it occurred.';

  return (
    <AccessBoundary
      code="500 · runtime"
      title="The request stopped before it finished."
      description={description}
    >
      <button
        type="button"
        onClick={() => reset()}
        className={buttonClasses({ size: 'md' })}
      >
        Try this request again
      </button>
      <Link
        href="/dashboard"
        className={buttonClasses({ variant: 'outline', size: 'md' })}
      >
        Return to dashboard
      </Link>
    </AccessBoundary>
  );
}

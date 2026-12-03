'use client';

// Replaces the root layout when it fails, so it cannot rely on globals.css or the shell.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f8fafc',
          color: '#0f172a',
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
        }}
      >
        <main
          style={{
            width: '100%',
            maxWidth: '32rem',
            margin: '1.5rem',
            padding: '2rem',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            background: '#ffffff',
            boxShadow: '0 30px 80px -40px rgba(15, 23, 42, 0.35)',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '9px',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#64748b',
            }}
          >
            MedOrch · 500 · application fault
          </p>

          <h1
            style={{
              margin: '0.75rem 0 0',
              fontSize: '1.6rem',
              lineHeight: 1.25,
              letterSpacing: '-0.01em',
            }}
          >
            The application could not render this page.
          </h1>

          <p
            style={{
              margin: '0.75rem 0 0',
              fontSize: '0.875rem',
              lineHeight: 1.6,
              color: '#475569',
            }}
          >
            Something failed before the workspace loaded. Reload the page; if it
            happens again, give the administrator the reference below.
          </p>

          {error.digest ? (
            <p
              style={{
                margin: '1rem 0 0',
                fontSize: '0.75rem',
                color: '#334155',
              }}
            >
              Reference:{' '}
              <code style={{ fontFamily: 'ui-monospace, monospace' }}>
                {error.digest}
              </code>
            </p>
          ) : null}

          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: '1.5rem',
              padding: '0.6rem 1rem',
              border: '1px solid #0f172a',
              borderRadius: '8px',
              background: '#0f172a',
              color: '#ffffff',
              fontSize: '0.875rem',
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}

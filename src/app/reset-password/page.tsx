'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useState } from 'react';
import { AuthShell } from '@/features/auth/components/AuthShell';
import {
  authButtonClass,
  authFieldClass,
  authLabelClass,
  authLinkClass,
  authNoticeClass,
} from '@/features/auth/components/auth-styles';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get('email') ?? '';

  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter the email address that received the reset code.');
      return;
    }

    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit code from your email.');
      return;
    }

    if (password.length < 12 || password.length > 128) {
      setError('Your password must contain between 12 and 128 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          code: code.trim(),
          password,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || result?.success === false) {
        throw new Error(
          result?.message || 'Unable to reset your password. Please try again.',
        );
      }

      setMessage(
        result?.data?.message || 'Your password has been reset successfully.',
      );
      setCompleted(true);
      setCode('');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      plate="Credential recovery · 02"
      title={
        <>
          Confirm and set a new <em className="text-pine italic">password</em>.
        </>
      }
      description="Enter the 6-digit code sent to your email, then choose a password between 12 and 128 characters. Completing this step replaces the previous credential immediately."
      asideNote="The code proves you own the email address on this account. It is single-use, expires after 15 minutes and is never shown again."
      footer={
        <>
          Need a fresh code?{' '}
          <Link href="/forgot-password" className={authLinkClass}>
            Request another
          </Link>
          .
        </>
      }
    >
      {!completed ? (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label htmlFor="email" className={authLabelClass}>
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={loading}
              placeholder="you@example.com"
              className={authFieldClass}
            />
          </div>

          <div>
            <label htmlFor="code" className={authLabelClass}>
              6-digit reset code
            </label>
            <input
              id="code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              pattern="\d{6}"
              maxLength={6}
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
              }
              disabled={loading}
              placeholder="000000"
              className={`${authFieldClass} tracking-[0.32em]`}
            />
          </div>

          <div>
            <label htmlFor="password" className={authLabelClass}>
              New password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={loading}
              placeholder="12 characters minimum"
              className={authFieldClass}
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" className={authLabelClass}>
              Confirm new password
            </label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              maxLength={128}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              disabled={loading}
              placeholder="Re-enter your new password"
              className={authFieldClass}
            />
          </div>

          {error ? (
            <p
              role="alert"
              className={`${authNoticeClass} border-danger-border bg-danger-soft text-danger`}
            >
              {error}
            </p>
          ) : null}

          <button type="submit" disabled={loading} className={authButtonClass}>
            {loading ? 'Updating credential…' : 'Reset password'}
          </button>
        </form>
      ) : null}

      {message ? (
        <p
          role="status"
          className={`${authNoticeClass} border-success/25 bg-success-soft text-success ${completed ? '' : 'mt-5'}`}
        >
          {message}
        </p>
      ) : null}

      {completed ? (
        <Link href="/login" className={`${authButtonClass} mt-5`}>
          Continue to sign in
        </Link>
      ) : null}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="bg-paper text-ink-muted flex min-h-screen items-center justify-center text-sm">
          Loading password reset…
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}

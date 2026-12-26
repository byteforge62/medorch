'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ArrowsOut, Camera, X } from '@phosphor-icons/react';
import type { DocAnnotation } from '../docs-types';

export interface DocScreenshotProps {
  /** Public path of the screenshot, for example `/docs/dashboard-overview.png`. */
  src: string;
  /** Accessible description and capture brief when the image is missing. */
  alt: string;
  caption: string;
  annotations?: DocAnnotation[];
}

function publicPathOf(src: string) {
  if (src.startsWith('/public/')) return src;
  return `/public${src.startsWith('/') ? src : `/${src}`}`;
}

function AnnotationBadges({
  annotations,
  large = false,
}: {
  annotations: DocAnnotation[];
  large?: boolean;
}) {
  if (annotations.length === 0) return null;

  return (
    <>
      {annotations.map((annotation, index) => (
        <span
          key={`${annotation.label}-${index}`}
          title={annotation.label}
          aria-label={`Callout ${index + 1}: ${annotation.label}`}
          className={`pointer-events-none absolute z-10 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-cobalt font-mono font-bold text-white shadow-md ${
            large ? 'h-7 w-7 text-[12px]' : 'h-6 w-6 text-[11px]'
          }`}
          style={{ left: `${annotation.x}%`, top: `${annotation.y}%` }}
        >
          {index + 1}
        </span>
      ))}
    </>
  );
}

function AnnotationLegend({ annotations }: { annotations: DocAnnotation[] }) {
  if (annotations.length === 0) return null;

  return (
    <ol className="mt-3 space-y-1.5">
      {annotations.map((annotation, index) => (
        <li
          key={`${annotation.label}-${index}`}
          className="text-ink-muted flex items-start gap-2 text-[12.5px] leading-relaxed"
        >
          <span className="bg-cobalt mt-0.5 grid h-4.5 min-w-4.5 shrink-0 place-items-center rounded-full font-mono text-[10px] font-bold text-white">
            {index + 1}
          </span>
          <span>{annotation.label}</span>
        </li>
      ))}
    </ol>
  );
}

export function DocScreenshot({
  src,
  alt,
  caption,
  annotations = [],
}: DocScreenshotProps) {
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const publicPath = publicPathOf(src);

  return (
    <figure className="my-7 not-prose">
      <div className="overflow-hidden rounded-[var(--radius-panel)] border border-rule bg-sheet shadow-sm">
        {/* Subtle browser frame so screenshots read as captured screens. */}
        <div className="border-rule-soft bg-surface-subtle flex items-center gap-3 border-b px-3.5 py-2.5">
          <span className="flex items-center gap-1.5" aria-hidden="true">
            <span className="bg-danger/45 h-2.5 w-2.5 rounded-full" />
            <span className="bg-warning/55 h-2.5 w-2.5 rounded-full" />
            <span className="bg-success/50 h-2.5 w-2.5 rounded-full" />
          </span>
          <span className="border-rule-soft bg-sheet text-ink-subtle min-w-0 flex-1 truncate rounded-full border px-3 py-1 font-mono text-[11px]">
            medorch.app{src}
          </span>
        </div>

        {failed ? (
          <div className="border-ink/10 bg-surface-subtle/70 flex flex-col items-center justify-center gap-2 border-2 border-dashed px-6 py-10 text-center">
            <span className="bg-sheet text-ink-muted border-rule flex h-11 w-11 items-center justify-center rounded-full border shadow-xs">
              <Camera size={20} aria-hidden="true" />
            </span>
            <p className="text-ink text-[13.5px] font-semibold">
              Screenshot placeholder
            </p>
            <p className="text-ink-secondary max-w-[48ch] text-[12.5px] leading-relaxed">
              Add this PNG later at{' '}
              <code className="bg-sheet text-primary border-rule rounded border px-1.5 py-0.5 font-mono text-[11.5px] break-all">
                {publicPath}
              </code>
            </p>
            <p className="text-ink-muted mt-1 max-w-[52ch] text-[12.5px] leading-relaxed">
              <span className="text-ink-secondary font-semibold">
                What to capture:{' '}
              </span>
              {alt}
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`Open larger preview: ${alt}`}
            className="group relative block w-full cursor-zoom-in bg-sheet text-left focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary"
          >
            <span className="relative block">
              <Image
                src={src}
                alt={alt}
                width={1280}
                height={800}
                unoptimized
                loading="eager"
                onError={() => setFailed(true)}
                className="h-auto w-full"
              />
              <AnnotationBadges annotations={annotations} />
            </span>
            <span className="bg-ink/70 text-chalk pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <ArrowsOut size={13} weight="bold" aria-hidden="true" />
              Zoom
            </span>
          </button>
        )}
      </div>

      {annotations.length > 0 ? (
        <AnnotationLegend annotations={annotations} />
      ) : null}

      <figcaption className="text-ink-muted mt-3 text-center text-[12.5px] leading-relaxed italic">
        {caption}
      </figcaption>

      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/80 p-4 sm:p-8"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            className="border-rule bg-sheet modal-panel-enter flex max-h-[92dvh] w-full max-w-[76rem] flex-col overflow-hidden rounded-[var(--radius-panel)] border shadow-xl"
          >
            <div className="border-rule-soft flex items-center justify-between gap-3 border-b px-4 py-3">
              <p className="text-ink min-w-0 truncate text-[13px] font-semibold">
                {alt}
              </p>
              <button
                type="button"
                autoFocus
                onClick={() => setOpen(false)}
                aria-label="Close screenshot preview"
                className="border-rule bg-sheet text-ink-muted hover:text-ink hover:border-rule-strong flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors"
              >
                <X size={15} weight="bold" aria-hidden="true" />
              </button>
            </div>

            <div className="thin-scroll min-h-0 flex-1 overflow-auto bg-ink/5 p-3 sm:p-5">
              <div className="relative mx-auto w-fit max-w-full">
                <Image
                  src={src}
                  alt={alt}
                  width={1600}
                  height={1000}
                  unoptimized
                  className="h-auto max-h-[72dvh] w-auto max-w-full rounded-[var(--radius-control)] border border-rule"
                />
                <AnnotationBadges annotations={annotations} large />
              </div>
              {annotations.length > 0 ? (
                <div className="bg-sheet border-rule mx-auto mt-4 max-w-3xl rounded-[var(--radius-control)] border px-4 py-3">
                  <AnnotationLegend annotations={annotations} />
                </div>
              ) : null}
            </div>

            <p className="border-rule-soft text-ink-muted border-t px-4 py-2.5 text-center text-[12px] italic">
              {caption}
            </p>
          </div>
        </div>
      ) : null}
    </figure>
  );
}

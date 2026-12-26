'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Info,
  Lightbulb,
  Warning,
  type IconProps,
} from '@phosphor-icons/react';
import { DocScreenshot } from './DocScreenshot';
import type { DocBlock, DocCalloutTone } from '../docs-types';

const INLINE_PATTERN = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

function renderInline(text: string): React.ReactNode[] {
  return text.split(INLINE_PATTERN).map((part, index) => {
    if (!part) return null;

    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="text-ink font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={index}
          className="bg-surface-muted text-ink rounded-[6px] px-1.5 py-0.5 font-mono text-[0.85em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);

    if (link) {
      const [, label, href] = link;
      const className =
        'text-primary font-semibold underline decoration-primary/35 decoration-1 underline-offset-[3px] transition-colors hover:decoration-primary';

      if (href.startsWith('/') || href.startsWith('#')) {
        return (
          <Link key={index} href={href} className={className}>
            {label}
          </Link>
        );
      }

      return (
        <a
          key={index}
          href={href}
          target="_blank"
          rel="noreferrer"
          className={className}
        >
          {label}
        </a>
      );
    }

    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

const CALLOUT_STYLES: Record<
  DocCalloutTone,
  {
    wrapper: string;
    iconWrap: string;
    Icon: React.ComponentType<IconProps>;
    label: string;
  }
> = {
  tip: {
    wrapper: 'border-teal/30 bg-teal-soft/55',
    iconWrap: 'bg-sheet text-teal-ink border-teal/20',
    Icon: Lightbulb,
    label: 'Tip',
  },
  warning: {
    wrapper: 'border-warning/35 bg-warning-soft/70',
    iconWrap: 'bg-sheet text-warning border-warning/20',
    Icon: Warning,
    label: 'Warning',
  },
  note: {
    wrapper: 'border-primary/25 bg-primary-soft/45',
    iconWrap: 'bg-sheet text-primary border-primary/20',
    Icon: Info,
    label: 'Note',
  },
};

export function DocBlocks({
  blocks,
  headingIds,
}: {
  blocks: DocBlock[];
  headingIds: Map<number, string>;
}) {
  return (
    <>
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading': {
            const id = headingIds.get(index) ?? `section-${index + 1}`;

            if (block.level === 2) {
              return (
                <h2
                  key={index}
                  id={id}
                  className="font-display text-midnight scroll-mt-24 border-rule border-t pt-8 text-[1.55rem] leading-tight font-bold tracking-[-0.025em] first:border-t-0 first:pt-0"
                >
                  {block.text}
                </h2>
              );
            }

            return (
              <h3
                key={index}
                id={id}
                className="font-display text-ink scroll-mt-24 pt-2 text-[1.1rem] leading-snug font-bold tracking-[-0.015em]"
              >
                {block.text}
              </h3>
            );
          }

          case 'paragraph':
            return (
              <p key={index} className="text-ink-secondary text-[15px] leading-7">
                {renderInline(block.text)}
              </p>
            );

          case 'list': {
            const ListTag = block.ordered ? 'ol' : 'ul';

            return (
              <ListTag
                key={index}
                className={`text-ink-secondary space-y-2 pl-5 text-[14.5px] leading-7 ${
                  block.ordered ? 'list-decimal' : 'list-disc'
                } marker:text-ink-subtle`}
              >
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{renderInline(item)}</li>
                ))}
              </ListTag>
            );
          }

          case 'steps':
            return (
              <ol key={index} className="my-6 space-y-5">
                {block.items.map((item, stepIndex) => (
                  <li key={stepIndex} className="flex items-start gap-3.5">
                    <span className="bg-primary-soft text-primary border-primary/15 font-display mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[13px] font-bold">
                      {stepIndex + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-ink text-[14.5px] leading-relaxed font-semibold">
                        {renderInline(item.title)}
                      </p>
                      <p className="text-ink-secondary mt-1 text-[14px] leading-7">
                        {renderInline(item.body)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            );

          case 'callout': {
            const style = CALLOUT_STYLES[block.tone];
            const Icon = style.Icon;

            return (
              <aside
                key={index}
                role="note"
                aria-label={block.title ?? style.label}
                className={`my-6 flex items-start gap-3 rounded-[var(--radius-panel)] border px-4 py-3.5 ${style.wrapper}`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${style.iconWrap}`}
                  aria-hidden="true"
                >
                  <Icon size={15} weight="bold" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-ink text-[12px] font-semibold tracking-[0.05em] uppercase">
                    {block.title ?? style.label}
                  </p>
                  <p className="text-ink-secondary mt-1 text-[14px] leading-7">
                    {renderInline(block.body)}
                  </p>
                </div>
              </aside>
            );
          }

          case 'screenshot':
            return (
              <DocScreenshot
                key={`${block.src}-${index}`}
                src={block.src}
                alt={block.alt}
                caption={block.caption}
                annotations={block.annotations}
              />
            );

          case 'table':
            return (
              <div
                key={index}
                className="border-rule bg-sheet my-6 overflow-x-auto rounded-[var(--radius-panel)] border shadow-xs"
              >
                <table className="w-full min-w-[34rem] border-collapse text-left text-[13px]">
                  <thead className="bg-surface-subtle">
                    <tr>
                      {block.headers.map((header, headerIndex) => (
                        <th
                          key={headerIndex}
                          scope="col"
                          className="text-ink border-rule-soft border-b px-4 py-2.5 text-[12px] font-semibold"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rowIndex) => (
                      <tr
                        key={rowIndex}
                        className="border-rule-soft not-last:border-b"
                      >
                        {row.map((cell, cellIndex) => (
                          <td
                            key={cellIndex}
                            className="text-ink-secondary px-4 py-2.5 align-top leading-relaxed"
                          >
                            {renderInline(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case 'cards':
            return (
              <div key={index} className="my-6 grid gap-3 sm:grid-cols-2">
                {block.items.map((item, cardIndex) => {
                  const body = (
                    <>
                      <span className="font-display text-ink block text-[15px] leading-snug font-bold">
                        {item.title}
                      </span>
                      <span className="text-ink-secondary mt-1.5 block text-[13px] leading-relaxed">
                        {renderInline(item.body)}
                      </span>
                      {item.href ? (
                        <span className="text-primary mt-3 inline-flex items-center gap-1 text-[12px] font-semibold">
                          Open guide
                          <ArrowUpRight size={13} weight="bold" aria-hidden="true" />
                        </span>
                      ) : null}
                    </>
                  );

                  if (item.href) {
                    return (
                      <Link
                        key={cardIndex}
                        href={item.href}
                        className="panel panel-hover group block p-4"
                      >
                        {body}
                      </Link>
                    );
                  }

                  return (
                    <div key={cardIndex} className="panel p-4">
                      {body}
                    </div>
                  );
                })}
              </div>
            );

          default:
            return null;
        }
      })}
    </>
  );
}

'use client';

import { useEffect, useState } from 'react';
import type { DocTocItem } from '../docs-types';

export function DocToc({ items }: { items: DocTocItem[] }) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? '');

  useEffect(() => {
    if (items.length === 0) return;

    let frame = 0;

    const update = () => {
      frame = 0;
      let current = items[0]?.id ?? '';

      for (const item of items) {
        const element = document.getElementById(item.id);
        if (!element) continue;

        if (element.getBoundingClientRect().top <= 150) {
          current = item.id;
        } else {
          break;
        }
      }

      setActiveId((previous) => (previous === current ? previous : current));
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [items]);

  if (items.length === 0) return null;

  return (
    <nav aria-label="On this page">
      <p className="eyebrow mb-3">On this page</p>
      <ul className="border-rule border-l">
        {items.map((item) => {
          const active = activeId === item.id;

          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={() => setActiveId(item.id)}
                aria-current={active ? 'location' : undefined}
                className={`-ml-px block border-l-2 py-1.5 text-[12.5px] leading-snug transition-colors ${
                  item.level === 3 ? 'pl-6' : 'pl-3'
                } ${
                  active
                    ? 'border-primary text-primary font-semibold'
                    : 'text-ink-muted hover:text-ink border-transparent'
                }`}
              >
                {item.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

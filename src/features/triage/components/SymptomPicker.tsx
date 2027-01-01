'use client';

import { useEffect, useMemo, useState } from 'react';
import { MagnifyingGlass, Question, X } from '@phosphor-icons/react';

import { apiClient } from '@/lib/api/client';

export type SymptomTagOption = {
  id: string;
  keyword: string;
  bodyArea: string;
  departmentId: string;
  departmentName: string;
};

export type SymptomSelection = {
  tagIds: string[];
  notSure: boolean;
};

export function SymptomPicker({
  value,
  onChange,
}: {
  value: SymptomSelection;
  onChange: (next: SymptomSelection) => void;
}) {
  const [tags, setTags] = useState<SymptomTagOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadTags() {
      try {
        const data = await apiClient.get<SymptomTagOption[]>(
          '/api/triage/symptoms',
        );
        if (!cancelled) {
          setTags(Array.isArray(data) ? data : []);
          setFailed(false);
        }
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadTags();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedTags = useMemo(
    () => tags.filter((tag) => value.tagIds.includes(tag.id)),
    [tags, value.tagIds],
  );

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const match = tags.filter(
      (tag) =>
        !needle ||
        tag.keyword.toLowerCase().includes(needle) ||
        tag.bodyArea.toLowerCase().includes(needle),
    );
    const map = new Map<string, SymptomTagOption[]>();
    for (const tag of match) {
      const list = map.get(tag.bodyArea) ?? [];
      list.push(tag);
      map.set(tag.bodyArea, list);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [tags, query]);

  function toggleTag(tagId: string) {
    const active = value.tagIds.includes(tagId);
    onChange({
      tagIds: active
        ? value.tagIds.filter((id) => id !== tagId)
        : [...value.tagIds, tagId],
      notSure: false,
    });
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">
            Search symptoms or body parts
          </span>
          <MagnifyingGlass
            size={14}
            className="text-ink-subtle pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a symptom or body part"
            className="control text-ink placeholder:text-ink-subtle h-9 w-full pr-3 pl-8 text-[12px] outline-none"
          />
        </label>
        <button
          type="button"
          aria-pressed={value.notSure}
          onClick={() =>
            onChange({ tagIds: [], notSure: !value.notSure })
          }
          className={`inline-flex items-center gap-1.5 rounded-[var(--radius-control)] border px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
            value.notSure
              ? 'border-primary/35 bg-primary-soft text-primary'
              : 'border-border text-ink-secondary hover:bg-surface-subtle'
          }`}
        >
          <Question size={13} aria-hidden="true" />
          I&apos;m not sure
        </button>
      </div>

      {value.notSure ? (
        <p className="border-border bg-surface-subtle text-ink-secondary rounded-[var(--radius-md)] border px-3 py-2 text-[11.5px]">
          No problem. Your request goes to the General Medicine department.
        </p>
      ) : null}

      {selectedTags.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Selected symptoms">
          {selectedTags.map((tag) => (
            <li key={tag.id}>
              <button
                type="button"
                onClick={() => toggleTag(tag.id)}
                className="bg-primary-soft text-primary inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
              >
                {tag.keyword}
                <X size={11} aria-hidden="true" />
                <span className="sr-only">Remove {tag.keyword}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {loading ? (
        <div className="bg-surface-muted h-16 animate-pulse rounded" />
      ) : failed ? (
        <p className="text-danger text-[11.5px]">
          The symptom list did not load. You can still describe your problem.
        </p>
      ) : groups.length === 0 ? (
        <p className="text-ink-muted text-[11.5px]">
          No symptom matches &ldquo;{query.trim()}&rdquo;. Describe your problem
          below and the triage team will route it.
        </p>
      ) : (
        <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
          {groups.map(([bodyArea, items]) => (
            <div key={bodyArea}>
              <p className="text-ink-subtle mb-1 text-[10.5px] font-semibold tracking-[0.08em] uppercase">
                {bodyArea}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {items.map((tag) => {
                  const selected = value.tagIds.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleTag(tag.id)}
                      className={`rounded-full border px-2.5 py-1 text-[11.5px] transition-colors ${
                        selected
                          ? 'border-primary/35 bg-primary-soft text-primary font-semibold'
                          : 'border-border text-ink-secondary hover:bg-surface-subtle'
                      }`}
                    >
                      {tag.keyword}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

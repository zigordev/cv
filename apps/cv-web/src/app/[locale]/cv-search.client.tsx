'use client';

import { recordInteraction } from '@zigordev/rum';
import { type IconName, SearchBar, type SearchGroup, SearchMatch } from '@zigordev/ui';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import type { EntryKind, SearchSetup } from './cv.ts';
import { findEntries, termsOf } from './search.ts';

const icons: Readonly<Record<EntryKind, IconName>> = {
  experience: 'briefcase',
  projects: 'layers',
  skills: 'wrench',
  education: 'graduation-cap',
};

const kindOrder: readonly EntryKind[] = ['experience', 'projects', 'skills', 'education'];

export function jumpTo(id: string, home: string, go: (address: string) => void): void {
  const target = document.getElementById(id);
  if (target === null) {
    go(`${home}#${id}`);
    return;
  }
  window.history.replaceState(window.history.state, '', `#${id}`);
  target.scrollIntoView({ block: 'start' });
  target.focus({ preventScroll: true });
}

export interface CvSearchProps extends SearchSetup {
  readonly field?: boolean;
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
}

export function CvSearch({
  home,
  texts,
  entries,
  kinds,
  places,
  field = true,
  open,
  onOpenChange,
}: CvSearchProps) {
  const router = useRouter();
  const [value, setValue] = useState('');
  const groups = useMemo<SearchGroup[]>(() => {
    if (value.trim() === '') {
      return [
        {
          label: texts.goTo,
          results: places.map((place) => ({ id: place.id, label: place.label, icon: place.icon })),
        },
      ];
    }
    const terms = termsOf(value);
    const found = findEntries(entries, value);
    return kindOrder
      .map((kind) => ({
        label: kinds[kind],
        results: found
          .filter((entry) => entry.kind === kind)
          .map((entry) => ({
            id: entry.id,
            label: <SearchMatch text={entry.label} terms={terms} />,
            description: <SearchMatch text={entry.description} terms={terms} />,
            icon: icons[kind],
          })),
      }))
      .filter((group) => group.results.length > 0);
  }, [value, entries, kinds, places, texts.goTo]);
  return (
    <SearchBar
      label={texts.label}
      placeholder={texts.placeholder}
      shortPlaceholder={texts.shortPlaceholder}
      closeLabel={texts.close}
      emptyLabel={texts.empty}
      value={value}
      onValueChange={setValue}
      groups={groups}
      onSelect={(result) => {
        const kind = entries.find((entry) => entry.id === result.id)?.kind ?? 'section';
        recordInteraction('search.result_chosen', { kind });
        setValue('');
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() =>
            jumpTo(result.id, home, (address) => router.push(address))
          );
        });
      }}
      size={field ? 'lg' : 'md'}
      field={field}
      switchAt={900}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
}

'use client';

import { AppNav, type Place } from '@zigordev/ui';
import { useEffect, useState } from 'react';
import type { SearchSetup } from './cv.ts';
import { CvSearch } from './cv-search.client.tsx';

export const watchedSections = ['experience', 'projects', 'skills', 'more', 'contact'] as const;

export function useSectionInView(ids: readonly string[]): string | undefined {
  const [inView, setInView] = useState<string>();
  const key = ids.join(' ');
  useEffect(() => {
    const sections = key
      .split(' ')
      .map((id) => document.getElementById(id))
      .filter((section) => section !== null);
    const crossing = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (records) => {
        for (const record of records) {
          crossing.set(record.target.id, record.isIntersecting);
        }
        setInView(sections.find((section) => crossing.get(section.id))?.id);
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    for (const section of sections) {
      observer.observe(section);
    }
    return () => observer.disconnect();
  }, [key]);
  return inView;
}

export interface BottomBarProps {
  readonly label: string;
  readonly places: readonly Place[];
  readonly search: SearchSetup;
}

export function BottomBar({ label, places, search }: BottomBarProps) {
  const [open, setOpen] = useState(false);
  const inView = useSectionInView(watchedSections);
  return (
    <>
      <AppNav
        floating
        switchAt={900}
        label={label}
        places={places}
        pathname={search.home}
        inView={places.find((place) => place.href.endsWith(`#${inView}`))?.href}
        action={{
          label: search.texts.button,
          icon: 'search',
          onClick: () => setOpen(true),
          popup: 'dialog',
        }}
      />
      <CvSearch {...search} field={false} open={open} onOpenChange={setOpen} />
    </>
  );
}

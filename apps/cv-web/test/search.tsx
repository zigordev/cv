import type { SearchSetup } from '../src/app/[locale]/cv.ts';
import type { Locale } from '../src/i18n/locales.ts';
import { textsIn } from './texts.ts';

export function setupIn(locale: Locale, askable = false): SearchSetup {
  const t = textsIn(locale);
  return {
    home: locale === 'en' ? '/' : `/${locale}`,
    askable,
    texts: {
      label: t('search.label'),
      placeholder: askable ? t('search.ask.placeholder') : t('search.placeholder'),
      shortPlaceholder: askable ? t('search.ask.shortPlaceholder') : t('search.shortPlaceholder'),
      button: t('search.button'),
      close: t('search.close'),
      empty: askable ? t('search.ask.empty') : t('search.empty'),
      goTo: t('search.goTo'),
    },
    entries: [
      {
        id: 'experience-dehn',
        kind: 'experience',
        label: `${t('cv.experience.dehn.role')} · DEHN digital solutions GmbH`,
        description: t('cv.experience.dehn.dates'),
        words: t('cv.experience.dehn.summary'),
      },
      {
        id: 'projects-notifications',
        kind: 'projects',
        label: t('cv.projects.notifications.title'),
        description: 'Fastify · Kafka · PostgreSQL',
        words: `${t('cv.projects.notifications.title')} Fastify Kafka PostgreSQL`,
      },
      {
        id: 'skills-backend',
        kind: 'skills',
        label: t('cv.skills.backend.name'),
        description: t('cv.skills.backend.items'),
        words: t('cv.skills.backend.items'),
      },
    ],
    kinds: {
      experience: t('cv.experience.title'),
      projects: t('cv.projects.title'),
      skills: t('cv.skills.title'),
      education: t('cv.education.title'),
    },
    places: [
      { id: 'experience', label: t('cv.nav.experience'), icon: 'briefcase' },
      { id: 'contact', label: t('cv.nav.contact'), icon: 'mail' },
    ],
  };
}

export function Targets() {
  return (
    <>
      <div id="experience" tabIndex={-1} style={{ blockSize: '1200px' }} />
      <div id="projects-notifications" tabIndex={-1} style={{ blockSize: '1200px' }} />
      <div id="contact" tabIndex={-1} style={{ blockSize: '1200px' }} />
    </>
  );
}

export function startingWith(text: string): RegExp {
  return new RegExp(`^${text.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
}

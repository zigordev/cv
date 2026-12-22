import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Mode } from '@zigordev/tokens';
import { type NativeTokens, nativeTheme } from '@zigordev/tokens/native';
import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import { isLocale, type Locale } from '../../i18n/locales.ts';
import { getConfig } from '../../lib/config.ts';
import { type Cv, cvOf } from './cv.ts';
import { caseStudyOf, caseStudyTextsOf } from './projects/[project]/case-studies.ts';

export const shareMode: Mode = 'light';

export const shareId = 'share';

export const shareSize = { width: 1200, height: 630 } as const;

export const shareType = 'image/png';

export const shareWeights = [500, 600, 700] as const;

export type SharePage = 'home' | 'contact' | 'privacy' | { readonly project: string };

export interface ShareCard {
  readonly label: string;
  readonly title: string;
  readonly name: string;
  readonly site: string;
  readonly language: string;
}

export interface ShareImageMetadata {
  readonly id: string;
  readonly alt: string;
  readonly size: typeof shareSize;
  readonly contentType: string;
}

async function languageOf(locale: Locale): Promise<string> {
  const t = await getTranslations({ locale, namespace: 'language' });
  return { en: t('en'), es: t('es'), eu: t('eu') }[locale];
}

async function titleOf(
  locale: Locale,
  page: SharePage,
  cv: Cv
): Promise<{ readonly label?: string; readonly title: string } | undefined> {
  if (page === 'home') {
    return { title: cv.hero.title };
  }
  if (page === 'contact') {
    return { title: cv.contact.title };
  }
  if (page === 'privacy') {
    const privacy = await getTranslations({ locale, namespace: 'privacy' });
    return { title: privacy('title') };
  }
  const t = await getTranslations({ locale, namespace: 'caseStudy' });
  const caseStudy = caseStudyOf(
    page.project,
    cv.projects.title,
    cv.projects.items,
    caseStudyTextsOf(t)
  );
  if (caseStudy === undefined) {
    return undefined;
  }
  return { label: t('label', { kind: caseStudy.project.kind }), title: caseStudy.project.title };
}

export async function shareCardOf(locale: string, page: SharePage): Promise<ShareCard | undefined> {
  if (!isLocale(locale)) {
    return undefined;
  }
  const cv = cvOf(await getTranslations({ locale, namespace: 'cv' }));
  const own = await titleOf(locale, page, cv);
  if (own === undefined) {
    return undefined;
  }
  return {
    label: own.label ?? cv.hero.label,
    title: own.title,
    name: cv.name,
    site: new URL(getConfig().APP_URL).host,
    language: await languageOf(locale),
  };
}

export function altOf(card: ShareCard): string {
  return `${card.title}. ${card.label}. ${card.name}`;
}

export function shareImageMetadataOf(card: ShareCard | undefined): ShareImageMetadata[] {
  if (card === undefined) {
    return [];
  }
  return [{ id: shareId, alt: altOf(card), size: shareSize, contentType: shareType }];
}

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter((part) => part !== '')
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function statementSizeOf(title: string): number {
  return title.length > 44 ? 60 : 70;
}

export function ShareCardView({
  card,
  theme,
}: {
  readonly card: ShareCard;
  readonly theme: NativeTokens;
}) {
  const muted = theme['color-fg-muted'];
  const statementSize = statementSizeOf(card.title);
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: '100%',
        height: '100%',
        padding: '64px 72px',
        backgroundColor: theme['color-bg-page'],
        color: theme['color-fg-default'],
        fontFamily: 'Mona Sans',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: theme['color-accent-solid'],
            color: theme['color-accent-on'],
            fontSize: 28,
            fontWeight: Number(theme['font-weight-bold']),
          }}
        >
          {initialsOf(card.name)}
        </div>
        <div
          style={{
            display: 'flex',
            color: muted,
            fontSize: 26,
            fontWeight: Number(theme['font-weight-medium']),
          }}
        >
          {card.site}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            display: 'flex',
            marginBottom: 16,
            color: muted,
            fontSize: 30,
            fontWeight: Number(theme['font-weight-medium']),
          }}
        >
          {card.label}
        </div>
        <div
          style={{
            display: 'flex',
            maxWidth: 860,
            fontSize: statementSize,
            fontWeight: Number(theme['font-display-weight']),
            lineHeight: theme['font-line-height-tight'],
            letterSpacing: theme['font-tracking-tight'] * statementSize,
          }}
        >
          {card.title}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div
          style={{
            display: 'flex',
            fontSize: 30,
            fontWeight: Number(theme['font-weight-semibold']),
          }}
        >
          {card.name}
        </div>
        <div
          style={{
            display: 'flex',
            color: muted,
            fontSize: 26,
            fontWeight: Number(theme['font-weight-medium']),
          }}
        >
          {card.language}
        </div>
      </div>
    </div>
  );
}

export function fontFileOf(folder: string, weight: (typeof shareWeights)[number]): string {
  return join(
    folder,
    'node_modules',
    '@fontsource',
    'mona-sans',
    'files',
    `mona-sans-latin-${weight}-normal.woff`
  );
}

export async function shareImage(card: ShareCard, mode: Mode = shareMode): Promise<ImageResponse> {
  const fonts = await Promise.all(
    shareWeights.map(async (weight) => ({
      name: 'Mona Sans',
      data: await readFile(fontFileOf(process.cwd(), weight)),
      weight,
      style: 'normal' as const,
    }))
  );
  return new ImageResponse(
    <ShareCardView card={card} theme={nativeTheme({ mode, product: 'cv' })} />,
    { ...shareSize, fonts, headers: { 'cache-control': 'public, max-age=3600' } }
  );
}

export async function shareImageOf(locale: string, page: SharePage): Promise<Response> {
  const card = await shareCardOf(locale, page);
  if (card === undefined) {
    return new Response(null, { status: 404 });
  }
  return shareImage(card);
}

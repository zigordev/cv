import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type NativeTokens, nativeTheme } from '@zigordev/tokens/native';
import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import type { Layer } from '../../drawings/stack.ts';
import { StackPicture } from '../../drawings/stack-picture.tsx';
import { isLocale, type Locale } from '../../i18n/locales.ts';
import { getConfig } from '../../lib/config.ts';
import { cobalt } from './cobalt.ts';
import { type Cv, cvOf } from './cv.ts';
import { layerFor } from './layers.ts';
import { projectWithPage } from './projects/[project]/project-pages.ts';

export const shareId = 'share';

export const shareSize = { width: 1200, height: 630 } as const;

export const shareType = 'image/png';

export const shareWeights = [400, 500, 600, 700] as const;

export type SharePage = 'home' | 'contact' | 'privacy' | { readonly project: string };

export interface ShareCard {
  readonly title: string;
  readonly label: string;
  readonly text: string;
  readonly site: string;
  readonly layers: readonly Layer[];
  readonly chosen: string;
}

export interface ShareImageMetadata {
  readonly id: string;
  readonly alt: string;
  readonly size: typeof shareSize;
  readonly contentType: string;
}

type Words = Pick<ShareCard, 'title' | 'label' | 'text'>;

async function wordsOf(locale: Locale, page: SharePage, cv: Cv): Promise<Words | undefined> {
  if (page === 'home') {
    return { title: cv.name, label: cv.hero.label, text: cv.hero.title };
  }
  if (page === 'contact') {
    return { title: cv.contact.title, label: cv.name, text: cv.hero.label };
  }
  if (page === 'privacy') {
    const privacy = await getTranslations({ locale, namespace: 'privacy' });
    return { title: privacy('title'), label: cv.name, text: cv.hero.label };
  }
  const project = projectWithPage(page.project, cv.projects.items);
  return project && { title: project.title, label: project.kind, text: cv.name };
}

export async function shareCardOf(locale: string, page: SharePage): Promise<ShareCard | undefined> {
  if (!isLocale(locale)) {
    return undefined;
  }
  const cv = cvOf(await getTranslations({ locale, namespace: 'cv' }));
  const words = await wordsOf(locale, page, cv);
  if (words === undefined) {
    return undefined;
  }
  const layers = cv.projects.items.map(layerFor);
  return {
    ...words,
    site: new URL(getConfig().APP_URL).host,
    layers,
    chosen: typeof page === 'string' ? (layers[0]?.id ?? '') : page.project,
  };
}

export function altOf(card: ShareCard): string {
  return `${card.title}. ${card.label}. ${card.text}`;
}

export function shareImageMetadataOf(card: ShareCard | undefined): ShareImageMetadata[] {
  if (card === undefined) {
    return [];
  }
  return [{ id: shareId, alt: altOf(card), size: shareSize, contentType: shareType }];
}

export function titleSizeOf(title: string): number {
  return title.length > 12 ? 84 : 92;
}

export const shareTheme: NativeTokens = {
  ...nativeTheme({ mode: 'light', product: 'cv' }),
  ...cobalt,
};

export function ShareCardView({ card }: { readonly card: ShareCard }) {
  const titleSize = titleSizeOf(card.title);
  const line = { display: 'flex', fontSize: 28, lineHeight: 1.45 } as const;
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        padding: '56px 68px 52px',
        backgroundColor: shareTheme['color-bg-page'],
        color: shareTheme['color-fg-default'],
        fontFamily: 'Mona Sans',
      }}
    >
      <div
        style={{
          display: 'flex',
          marginBottom: 24,
          marginLeft: -0.05 * titleSize,
          fontSize: titleSize,
          fontWeight: 700,
          letterSpacing: -0.045 * titleSize,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {card.title}
      </div>
      <div style={{ ...line, fontWeight: 500 }}>{card.label}</div>
      <div
        style={{
          ...line,
          maxWidth: 560,
          color: shareTheme['color-fg-muted'],
          fontWeight: 400,
          textWrap: 'balance',
        }}
      >
        {card.text}
      </div>
      <div style={{ ...line, marginTop: 'auto', fontSize: 24, fontWeight: 500 }}>{card.site}</div>
      <StackPicture
        layers={card.layers}
        chosen={card.chosen}
        width={464}
        theme={shareTheme}
        style={{ position: 'absolute', top: 34, right: 68 }}
      />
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

export async function shareImage(card: ShareCard): Promise<ImageResponse> {
  const fonts = await Promise.all(
    shareWeights.map(async (weight) => ({
      name: 'Mona Sans',
      data: await readFile(fontFileOf(process.cwd(), weight)),
      weight,
      style: 'normal' as const,
    }))
  );
  return new ImageResponse(<ShareCardView card={card} />, {
    ...shareSize,
    fonts,
    headers: { 'cache-control': 'public, max-age=3600' },
  });
}

export async function shareImageOf(locale: string, page: SharePage): Promise<Response> {
  const card = await shareCardOf(locale, page);
  if (card === undefined) {
    return new Response(null, { status: 404 });
  }
  return shareImage(card);
}

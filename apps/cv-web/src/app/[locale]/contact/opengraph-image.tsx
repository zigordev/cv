import { shareCardOf, shareImageMetadataOf, shareImageOf } from '../share.tsx';

export const dynamic = 'force-dynamic';

export interface ContactImageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

export async function generateImageMetadata({
  params,
}: {
  readonly params: { readonly locale: string };
}) {
  return shareImageMetadataOf(await shareCardOf(params.locale, 'contact'));
}

export default async function Image({ params }: ContactImageProps): Promise<Response> {
  const { locale } = await params;
  return shareImageOf(locale, 'contact');
}

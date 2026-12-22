import { shareCardOf, shareImageMetadataOf, shareImageOf } from '../share.tsx';

export const dynamic = 'force-dynamic';

export interface PrivacyImageProps {
  readonly params: Promise<{ readonly locale: string }>;
}

export async function generateImageMetadata({
  params,
}: {
  readonly params: { readonly locale: string };
}) {
  return shareImageMetadataOf(await shareCardOf(params.locale, 'privacy'));
}

export default async function Image({ params }: PrivacyImageProps): Promise<Response> {
  const { locale } = await params;
  return shareImageOf(locale, 'privacy');
}

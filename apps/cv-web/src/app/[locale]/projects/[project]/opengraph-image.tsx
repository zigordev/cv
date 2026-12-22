import { shareCardOf, shareImageMetadataOf, shareImageOf } from '../../share.tsx';

export const dynamic = 'force-dynamic';

export interface CaseStudyImageProps {
  readonly params: Promise<{ readonly locale: string; readonly project: string }>;
}

export async function generateImageMetadata({
  params,
}: {
  readonly params: { readonly locale: string; readonly project: string };
}) {
  return shareImageMetadataOf(await shareCardOf(params.locale, { project: params.project }));
}

export default async function Image({ params }: CaseStudyImageProps): Promise<Response> {
  const { locale, project } = await params;
  return shareImageOf(locale, { project });
}

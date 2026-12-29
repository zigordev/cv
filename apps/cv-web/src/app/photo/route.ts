import { readFile } from 'node:fs/promises';
import { getConfig } from '../../lib/config.ts';
import { getLogger } from '../../lib/logger.ts';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  const file = getConfig().PHOTO_FILE;
  if (file === undefined) {
    return new Response(null, { status: 404 });
  }
  try {
    const photo = await readFile(file);
    return new Response(new Uint8Array(photo), {
      headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=3600' },
    });
  } catch (error) {
    getLogger().warn({
      event: 'photo.unreadable',
      code: (error as NodeJS.ErrnoException).code ?? 'unknown',
    });
    return new Response(null, { status: 404 });
  }
}

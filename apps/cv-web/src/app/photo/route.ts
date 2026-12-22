import { readFile } from 'node:fs/promises';
import { getConfig } from '../../lib/config.ts';
import { getLogger } from '../../lib/logger.ts';

export const dynamic = 'force-dynamic';

export const standIn = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192">',
  '<rect width="192" height="192" fill="#d4d4d8"/>',
  '<circle cx="96" cy="78" r="34" fill="#a1a1aa"/>',
  '<path d="M32 192c4-40 30-62 64-62s60 22 64 62z" fill="#a1a1aa"/>',
  '</svg>',
].join('');

function standInPicture(): Response {
  return new Response(standIn, {
    headers: { 'content-type': 'image/svg+xml', 'cache-control': 'no-cache' },
  });
}

export async function GET(): Promise<Response> {
  const file = getConfig().PHOTO_FILE;
  if (file === undefined) {
    return standInPicture();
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
    return standInPicture();
  }
}

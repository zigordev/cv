import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const logged = vi.hoisted(() => ({ warn: vi.fn() }));

vi.mock('../../lib/logger.ts', () => ({ getLogger: () => logged }));

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cv-photo-'));
  vi.stubEnv('OTEL_SERVICE_NAME', 'cv-web');
  vi.stubEnv('APP_URL', 'http://cv.localhost');
  vi.stubEnv('API_URL', 'http://cv-api:3000');
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
  vi.unstubAllEnvs();
  vi.resetModules();
  logged.warn.mockReset();
});

async function photo(): Promise<Response> {
  const { GET } = await import('./route.ts');
  return GET();
}

describe('the photo', () => {
  it('is missing where no photo file is set, and that is no fault', async () => {
    const response = await photo();
    expect(response.status).toBe(404);
    expect(await response.text()).toBe('');
    expect(logged.warn).not.toHaveBeenCalled();
  });

  it('is the file the deploy put on the server, as WebP that browsers keep for an hour', async () => {
    const file = join(folder, 'photo.webp');
    await writeFile(file, Buffer.from([82, 73, 70, 70]));
    vi.stubEnv('PHOTO_FILE', file);
    const response = await photo();
    expect(response.headers.get('content-type')).toBe('image/webp');
    expect(response.headers.get('cache-control')).toBe('public, max-age=3600');
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([82, 73, 70, 70]);
    expect(logged.warn).not.toHaveBeenCalled();
  });

  it('is missing and warns when a photo file is set but not there', async () => {
    vi.stubEnv('PHOTO_FILE', join(folder, 'missing.webp'));
    const response = await photo();
    expect(response.status).toBe(404);
    expect(logged.warn).toHaveBeenCalledWith({ event: 'photo.unreadable', code: 'ENOENT' });
  });
});

import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubAppEnv } from '../../test/env.ts';
import { appFolder } from '../../test/folder.ts';

const { askFlag, isAskOn, stopWebFlags, webFlags } =
  await vi.importActual<typeof import('./flags.ts')>('./flags.ts');

const ownFile = join(appFolder, 'flags.json');
const apiFile = join(appFolder, '..', 'cv-api', 'flags.json');

function askIn(file: string): unknown {
  return JSON.parse(readFileSync(file, 'utf8')).flags[askFlag];
}

function fileWithAsk(variant: 'on' | 'off'): string {
  const flags = JSON.parse(readFileSync(ownFile, 'utf8'));
  flags.flags[askFlag].defaultVariant = variant;
  const file = join(mkdtempSync(join(tmpdir(), 'cv-web-flags-')), 'flags.json');
  writeFileSync(file, JSON.stringify(flags));
  return file;
}

afterEach(async () => {
  await stopWebFlags();
  vi.unstubAllEnvs();
});

describe('the flags of the web app', () => {
  it('turns Ask on in its own file', async () => {
    await webFlags({ OTEL_SERVICE_NAME: 'cv-web', FLAGS_FILE: ownFile });

    expect(await isAskOn()).toBe(true);
  });

  it('holds cv-ask exactly as the API holds it, so that one pull request turns both on', () => {
    expect(askIn(ownFile)).toEqual(askIn(apiFile));
  });

  it('turns Ask off once its file switches cv-ask off', async () => {
    await webFlags({ OTEL_SERVICE_NAME: 'cv-web', FLAGS_FILE: fileWithAsk('off') });

    expect(await isAskOn()).toBe(false);
  });

  it('reads the file that FLAGS_FILE names when a page asks before the start', async () => {
    stubAppEnv();
    vi.stubEnv('FLAGS_FILE', fileWithAsk('off'));

    expect(await isAskOn()).toBe(false);
  });

  it('starts once, however often it is asked', async () => {
    const first = webFlags({ OTEL_SERVICE_NAME: 'cv-web', FLAGS_FILE: fileWithAsk('off') });

    expect(webFlags({ OTEL_SERVICE_NAME: 'cv-web', FLAGS_FILE: fileWithAsk('on') })).toBe(first);
    await first;
    expect(await isAskOn()).toBe(false);
  });

  it('refuses a file it cannot read, and reads again on the next ask', async () => {
    const missing = join(tmpdir(), 'cv-web-no-flags', 'flags.json');

    await expect(webFlags({ OTEL_SERVICE_NAME: 'cv-web', FLAGS_FILE: missing })).rejects.toThrow(
      `The flags file ${missing} cannot be read`
    );
    await webFlags({ OTEL_SERVICE_NAME: 'cv-web', FLAGS_FILE: fileWithAsk('on') });
    expect(await isAskOn()).toBe(true);
  });
});

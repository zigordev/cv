import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { ConfigError } from '@zigordev/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runInAppFolder } from '../../test/env.ts';
import { appFolder } from '../../test/folder.ts';
import { environmentOf, readConfig } from './config.ts';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('readConfig', () => {
  it('needs the name of the service, its own address and the address of the API', () => {
    expect(
      readConfig({
        OTEL_SERVICE_NAME: 'cv-web',
        APP_URL: 'https://cv.zigordev.com',
        API_URL: 'http://cv-api:3000',
      })
    ).toEqual({
      LOG_LEVEL: 'info',
      OTEL_SERVICE_NAME: 'cv-web',
      APP_URL: 'https://cv.zigordev.com',
      API_URL: 'http://cv-api:3000',
      FLAGS_FILE: join(process.cwd(), 'flags.json'),
    });
  });

  it("reads the flags from the app's own file, or from the one FLAGS_FILE names", () => {
    const base = {
      OTEL_SERVICE_NAME: 'cv-web',
      APP_URL: 'http://cv.localhost',
      API_URL: 'http://cv-api:3000',
    };
    vi.spyOn(process, 'cwd').mockReturnValue('/app');

    expect(readConfig(base).FLAGS_FILE).toBe(join('/app', 'flags.json'));
    expect(readConfig({ ...base, FLAGS_FILE: '/tmp/flags.json' }).FLAGS_FILE).toBe(
      '/tmp/flags.json'
    );
    expect(readConfig({ ...base, FLAGS_FILE: '' }).FLAGS_FILE).toBe(join('/app', 'flags.json'));
  });

  it('takes its own address only as an http or https address', () => {
    const base = { OTEL_SERVICE_NAME: 'cv-web', API_URL: 'http://cv-api:3000' };

    expect(readConfig({ ...base, APP_URL: 'http://cv.localhost' }).APP_URL).toBe(
      'http://cv.localhost'
    );
    expect(() => readConfig({ ...base, APP_URL: 'cv.zigordev.com' })).toThrow(ConfigError);
    expect(() => readConfig({ ...base, APP_URL: 'ftp://cv.zigordev.com' })).toThrow(ConfigError);
  });

  it('refuses to start without them, and names all three', () => {
    let error: unknown;
    try {
      readConfig({});
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(ConfigError);
    expect((error as ConfigError).issues.map((issue) => issue.variable)).toEqual([
      'OTEL_SERVICE_NAME',
      'APP_URL',
      'API_URL',
    ]);
  });
});

describe('browser monitoring', () => {
  it("takes a path on the app's own address, and refuses another origin", () => {
    const base = {
      OTEL_SERVICE_NAME: 'cv-web',
      APP_URL: 'http://cv.localhost',
      API_URL: 'http://cv-api:3000',
    };

    expect(readConfig({ ...base, RUM_URL: '/rum' }).RUM_URL).toBe('/rum');
    expect(() => readConfig({ ...base, RUM_URL: 'https://collector.example.com' })).toThrow(
      ConfigError
    );
    expect(() => readConfig({ ...base, RUM_URL: '//collector.example.com' })).toThrow(ConfigError);
  });

  it('names the environment that OpenTelemetry names, or none', () => {
    expect(environmentOf('service.namespace=zigordev,deployment.environment.name=local')).toBe(
      'local'
    );
    expect(environmentOf('deployment.environment.name=')).toBeUndefined();
    expect(environmentOf('service.namespace=zigordev')).toBeUndefined();
    expect(environmentOf(undefined)).toBeUndefined();
  });
});

describe('the settings of pnpm dev', () => {
  it('pass the same check as in the container, answer where the dev server listens, and reach the API through the ingress', () => {
    const development = parseEnv(
      readFileSync(new URL('../../.env.development', import.meta.url), 'utf8')
    );
    runInAppFolder();

    expect(readConfig(development)).toEqual({
      LOG_LEVEL: 'info',
      OTEL_SERVICE_NAME: 'cv-web',
      OTEL_SERVICE_VERSION: 'dev',
      APP_URL: 'http://localhost:3001',
      API_URL: 'http://cv.localhost',
      FLAGS_FILE: join(appFolder, 'flags.json'),
    });
  });
});

describe('getConfig', () => {
  it('reads the environment of the process once', async () => {
    vi.stubEnv('OTEL_SERVICE_NAME', 'cv-web');
    vi.stubEnv('APP_URL', 'http://cv.localhost');
    vi.stubEnv('API_URL', 'http://cv-api:3000');
    const { getConfig } = await import('./config.ts');

    const first = getConfig();
    vi.stubEnv('API_URL', 'http://elsewhere:3000');

    expect(getConfig()).toBe(first);
    expect(first.API_URL).toBe('http://cv-api:3000');
  });
});

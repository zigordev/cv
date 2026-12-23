import { afterEach, describe, expect, it, vi } from 'vitest';

const otel = vi.hoisted(() => ({ logProcessCrashes: vi.fn(), logStarted: vi.fn() }));
const settings = vi.hoisted(() => ({ failure: undefined as unknown }));
const flags = vi.hoisted(() => ({ webFlags: vi.fn(async () => ({})) }));
const logger = { name: 'logger', error: vi.fn() };

vi.mock('@zigordev/otel', () => ({
  logProcessCrashes: otel.logProcessCrashes,
  logStarted: otel.logStarted,
}));
vi.mock('./flags.ts', () => ({ webFlags: flags.webFlags }));
vi.mock('./logger.ts', () => ({
  getLogger: () => {
    if (settings.failure !== undefined) {
      throw settings.failure;
    }
    return logger;
  },
}));

const { start } = await import('./start.ts');

function stopped(): { exit: ReturnType<typeof vi.spyOn>; written: () => string } {
  let written = '';
  vi.spyOn(process.stderr, 'write').mockImplementation((text) => {
    written += String(text);
    return true;
  });
  const exit = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
  return { exit, written: () => written };
}

afterEach(() => {
  settings.failure = undefined;
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('start', () => {
  it('watches for crashes, reads its flags, and only then writes service.started', async () => {
    await start();

    expect(otel.logProcessCrashes).toHaveBeenCalledWith(logger);
    expect(flags.webFlags).toHaveBeenCalledTimes(1);
    expect(otel.logStarted).toHaveBeenCalledWith(logger);
    expect(flags.webFlags.mock.invocationCallOrder[0]).toBeLessThan(
      otel.logStarted.mock.invocationCallOrder[0] ?? 0
    );
  });

  it('stops the process, and logs why, when its flags file cannot be read', async () => {
    const failure = new Error('The flags file /app/flags.json cannot be read');
    flags.webFlags.mockRejectedValueOnce(failure);
    const exit = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);

    await start();

    expect(logger.error).toHaveBeenCalledWith({ event: 'service.start_failed', error: failure });
    expect(exit).toHaveBeenCalledWith(1);
  });

  it('stops the process at once, and says why, when a setting is missing', async () => {
    settings.failure = new Error('Invalid configuration:\n- API_URL: is missing');
    const { exit, written } = stopped();

    await start();

    expect(written()).toBe('Invalid configuration:\n- API_URL: is missing\n');
    expect(exit).toHaveBeenCalledWith(1);
  });

  it('stops the process as well when what went wrong is no error', async () => {
    settings.failure = 'no settings';
    const { exit, written } = stopped();

    await start();

    expect(written()).toBe('no settings\n');
    expect(exit).toHaveBeenCalledWith(1);
  });
});

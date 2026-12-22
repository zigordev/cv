import { afterEach, describe, expect, it, vi } from 'vitest';
import { testLocale } from '../../test/locale.ts';
import { getNextAuth, requireUser, signedInUser } from './auth.ts';

const auth = vi.hoisted(() => ({
  getUser: vi.fn(),
  made: [] as { readonly signInPath?: string }[],
  requireUser: vi.fn(),
}));
const log = vi.hoisted(() => ({ warn: vi.fn() }));

vi.mock('@zigordev/auth/next', () => ({
  createNextAuth: (options: { readonly signInPath?: string }) => {
    auth.made.push(options);
    return {
      getUser: auth.getUser,
      requireUser: (returnTo: string) => auth.requireUser(options.signInPath, returnTo),
    };
  },
}));
vi.mock('./config.ts', () => ({ getConfig: () => ({ API_URL: 'http://cv-api:3000' }) }));
vi.mock('./logger.ts', () => ({ getLogger: () => log }));

afterEach(() => {
  auth.getUser.mockReset();
  log.warn.mockClear();
});

describe('the person signed in', () => {
  it('is the user of the session, or nobody', async () => {
    auth.getUser.mockResolvedValueOnce({ name: 'Ada Lovelace', email: 'ada@example.com' });
    await expect(signedInUser()).resolves.toEqual({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
    });

    auth.getUser.mockResolvedValueOnce(null);
    await expect(signedInUser()).resolves.toBeNull();
    expect(log.warn).not.toHaveBeenCalled();
  });

  it('is nobody while the API cannot say, and the log says why', async () => {
    const failure = new Error('connect ECONNREFUSED');
    auth.getUser.mockRejectedValueOnce(failure);

    await expect(signedInUser()).resolves.toBeNull();

    expect(log.warn).toHaveBeenCalledWith({ event: 'api.unreachable', error: failure });
  });
});

describe('the sign-in check of a page', () => {
  it("sends a person who is not signed in to the sign-in page in the page's language", async () => {
    testLocale.current = 'es';

    await requireUser('/notes?status=open');

    expect(auth.requireUser).toHaveBeenLastCalledWith('/es/sign-in', '/notes?status=open');
  });

  it('makes one sign-in check per language, with English at the address without one', () => {
    expect(getNextAuth()).toBe(getNextAuth('en'));
    expect(getNextAuth('es')).not.toBe(getNextAuth('en'));
    expect(auth.made).toHaveLength(2);
    expect(new Set(auth.made.map((options) => options.signInPath))).toEqual(
      new Set(['/sign-in', '/es/sign-in'])
    );
  });
});

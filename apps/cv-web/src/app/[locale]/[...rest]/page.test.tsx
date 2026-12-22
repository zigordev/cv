import { describe, expect, it } from 'vitest';
import Rest from './page.tsx';

describe('an address no page answers', () => {
  it("shows the language's not-found page", () => {
    expect(() => Rest()).toThrow(
      expect.objectContaining({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' })
    );
  });
});

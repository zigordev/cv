import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { documentFile, renderOpenapi } from './openapi.ts';

describe('the committed OpenAPI file', () => {
  it('is the document the code describes. Run pnpm --dir apps/cv-api run openapi after a change', async () => {
    const committed: unknown = JSON.parse(readFileSync(documentFile, 'utf8'));

    expect(committed).toEqual(JSON.parse(await renderOpenapi()));
  });

  it("describes one endpoint, the contact form's, which needs no credentials", async () => {
    const document = JSON.parse(await renderOpenapi()) as {
      paths: Record<string, Record<string, { operationId: string; security: unknown[] }>>;
    };

    expect(Object.keys(document.paths)).toEqual(['/api/v1/contact-messages']);
    expect(document.paths['/api/v1/contact-messages']).toEqual({
      post: expect.objectContaining({ operationId: 'sendContactMessage', security: [] }),
    });
  });
});

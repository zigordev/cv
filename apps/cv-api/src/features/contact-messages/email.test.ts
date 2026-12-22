import { placeholdersOf } from '@zigordev/email';
import { describe, expect, it } from 'vitest';
import { contactMessage } from '../../generated/emails.ts';
import { renderContactMessage } from './email.ts';

describe('the email of a contact message', () => {
  it('is saved as it renders now, so that a change of React Email or of the tokens shows in review', async () => {
    expect(await renderContactMessage()).toEqual(contactMessage);
  });

  it("has places for the visitor's name, address and words, the page's language and the reference", () => {
    expect(placeholdersOf(contactMessage)).toEqual([
      'email',
      'language',
      'message',
      'name',
      'reference',
    ]);
  });

  it('names no visitor in the subject, which the notifications service keeps after the bodies', () => {
    expect(contactMessage.subject).toBe('New message from your CV ({{reference}})');
  });
});

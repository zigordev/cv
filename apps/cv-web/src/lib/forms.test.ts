import { describe, expect, it } from 'vitest';
import { contactFields, contactLength, zodResolver } from './forms.ts';

type Resolve = (values: unknown) => Promise<{ values: unknown; errors: unknown }>;

function resolve(values: unknown) {
  return (zodResolver(contactFields) as unknown as Resolve)(values);
}

const message = {
  name: 'Ane Etxeberria',
  email: 'ane@example.org',
  message: 'Kaixo!',
  website: '',
};

describe('the fields of the contact form', () => {
  it('give the values, trimmed, when every field holds', async () => {
    expect(
      await resolve({ ...message, name: '  Ane Etxeberria ', email: ' ane@example.org ' })
    ).toEqual({ values: message, errors: {} });
  });

  it('name the first problem of each field, as a code the page puts into words', async () => {
    expect(await resolve({ name: ' ', email: 'not an address', message: '', website: '' })).toEqual(
      {
        values: {},
        errors: {
          name: { type: 'too_small', message: 'required' },
          email: { type: 'invalid_format', message: 'email' },
          message: { type: 'too_small', message: 'required' },
        },
      }
    );
    expect((await resolve({ ...message, email: '' })).errors).toEqual({
      email: { type: 'too_small', message: 'required' },
    });
  });

  it('hold each field to the length the API takes', async () => {
    const longest = {
      name: 'a'.repeat(contactLength.name),
      email: `${'a'.repeat(contactLength.email - '@example.org'.length)}@example.org`,
      message: 'a'.repeat(contactLength.message),
      website: '',
    };
    expect((await resolve(longest)).errors).toEqual({});
    expect(
      (
        await resolve({
          name: `${longest.name}a`,
          email: `a${longest.email}`,
          message: `${longest.message}a`,
          website: '',
        })
      ).errors
    ).toEqual({
      name: { type: 'too_big', message: 'name-too-long' },
      email: { type: 'too_big', message: 'email-too-long' },
      message: { type: 'too_big', message: 'message-too-long' },
    });
    expect(contactLength).toEqual({ name: 200, email: 254, message: 5000 });
  });

  it('keep what a bot typed in the hidden field, so the API can tell it apart', async () => {
    expect((await resolve({ ...message, website: 'https://spam.example' })).values).toEqual({
      ...message,
      website: 'https://spam.example',
    });
  });
});

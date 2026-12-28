import type { Messages } from './messages.ts';

export const browserNamespaces = [
  'contact',
  'failure',
  'fields',
  'search',
] as const satisfies readonly (keyof Messages)[];

export type BrowserMessages = Pick<Messages, (typeof browserNamespaces)[number]>;

export function browserMessagesOf({ contact, failure, fields, search }: Messages): BrowserMessages {
  return { contact, failure, fields, search };
}

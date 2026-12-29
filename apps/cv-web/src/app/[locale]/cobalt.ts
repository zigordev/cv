import type { NativeTokens } from '@zigordev/tokens/native';

export const cobalt = {
  'color-bg-page': '#f9f9f9',
  'color-bg-pressed': '#e3e4e6',
  'color-border-field': '#878a8f',
  'color-fg-default': '#25262a',
  'color-fg-muted': '#6a6d74',
  'color-accent-solid': '#104aee',
  'color-accent-soft': '#ecf3ff',
  'color-accent-text': '#255ced',
  'color-accent-on': '#fdfdfd',
} as const satisfies Partial<NativeTokens>;

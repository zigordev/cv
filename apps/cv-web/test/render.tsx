import { NextIntlClientProvider } from 'next-intl';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { page, userEvent } from 'vitest/browser';
import { type Locale, timeZone } from '../src/i18n/locales.ts';
import { messagesOf } from '../src/i18n/messages.ts';

Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);

let mounted: { readonly root: Root; readonly container: HTMLElement }[] = [];

async function parkTheMouse(): Promise<void> {
  const corner = document.createElement('div');
  corner.style.cssText = 'position: fixed; inset: auto 0 0 auto; width: 2px; height: 2px';
  document.body.append(corner);
  await userEvent.hover(page.elementLocator(corner));
  corner.remove();
}

export async function render(node: ReactNode, locale: Locale = 'en'): Promise<HTMLElement> {
  await parkTheMouse();
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <NextIntlClientProvider locale={locale} messages={messagesOf(locale)} timeZone={timeZone}>
        {node}
      </NextIntlClientProvider>
    );
  });
  mounted.push({ root, container });
  return container;
}

export function cleanup(): void {
  for (const { root, container } of mounted) {
    act(() => root.unmount());
    container.remove();
  }
  mounted = [];
}

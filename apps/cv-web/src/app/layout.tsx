import type { Metadata } from 'next';
import { connection } from 'next/server';
import type { ReactNode } from 'react';
import { getConfig } from '../lib/config.ts';

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return { metadataBase: new URL(getConfig().APP_URL) };
}

export default function RootLayout({ children }: { readonly children: ReactNode }): ReactNode {
  return children;
}

import type { ComponentStatus } from '@zigordev/otel';

export async function pingApi(url: string): Promise<ComponentStatus> {
  const response = await fetch(new URL('/health', url));
  await response.arrayBuffer();
  return response.ok ? 'up' : 'down';
}

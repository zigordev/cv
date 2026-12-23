import { startFlags } from '@zigordev/flags';
import { type Config, getConfig } from './config.ts';

export const askFlag = 'cv-ask';

export type WebFlags = Awaited<ReturnType<typeof startFlags>>;

export type FlagsSettings = Pick<Config, 'OTEL_SERVICE_NAME' | 'FLAGS_FILE'>;

const holder = '__cvWebFlags';

function running(): Promise<WebFlags> | undefined {
  const found: unknown = Reflect.get(globalThis, holder);
  return found instanceof Promise ? (found as Promise<WebFlags>) : undefined;
}

export function webFlags(settings?: FlagsSettings): Promise<WebFlags> {
  const found = running();
  if (found !== undefined) {
    return found;
  }
  const { OTEL_SERVICE_NAME, FLAGS_FILE } = settings ?? getConfig();
  const starting = startFlags({ app: OTEL_SERVICE_NAME, file: FLAGS_FILE });
  Reflect.set(globalThis, holder, starting);
  starting.catch(() => Reflect.deleteProperty(globalThis, holder));
  return starting;
}

export async function isAskOn(): Promise<boolean> {
  const flags = await webFlags();
  return flags.client.getBooleanValue(askFlag, false);
}

export async function stopWebFlags(): Promise<void> {
  const found = running();
  Reflect.deleteProperty(globalThis, holder);
  if (found !== undefined) {
    await (await found).stop();
  }
}

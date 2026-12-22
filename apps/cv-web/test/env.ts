import { vi } from 'vitest';
import { appFolder } from './folder.ts';

export function stubAppEnv(): void {
  vi.stubEnv('OTEL_SERVICE_NAME', 'cv-web');
  vi.stubEnv('APP_URL', 'http://cv.localhost');
  vi.stubEnv('API_URL', 'http://cv-api:3000');
}

export function runInAppFolder(): void {
  vi.spyOn(process, 'cwd').mockReturnValue(appFolder);
}

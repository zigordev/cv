import { fileURLToPath } from 'node:url';

export const appFolder = fileURLToPath(new URL('..', import.meta.url));

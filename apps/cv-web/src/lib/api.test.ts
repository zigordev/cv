import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { pingApi } from './api.ts';

let server: Server;
let status: number;
let paths: string[];

beforeEach(async () => {
  status = 200;
  paths = [];
  server = createServer((request, response) => {
    paths.push(request.url ?? '');
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end('{}');
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
});

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
});

function url(): string {
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

describe('pingApi', () => {
  it('finds the API up when its health route answers 200', async () => {
    expect(await pingApi(url())).toBe('up');
    expect(paths).toEqual(['/health']);
  });

  it('finds the API down when its health route answers anything else', async () => {
    status = 503;

    expect(await pingApi(url())).toBe('down');
  });
});

// With a built frontend every non-API address gets index.html, so React Router can show the page.

import fs from 'node:fs/promises';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../server/app.ts';
import { dataPath } from '../helpers/dataFolder.ts';

let server: Server;
let url: string;
beforeAll(async () => {
  const distDir = path.join(dataPath(), 'dist');
  await fs.mkdir(distDir);
  await fs.writeFile(path.join(distDir, 'index.html'), '<!doctype html><title>App</title>');
  server = await new Promise<Server>((resolve) => {
    const s = createApp({ distDir }).listen(0, '127.0.0.1', () => resolve(s));
  });
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(
  () =>
    new Promise((resolve) => {
      server.closeAllConnections();
      server.close(resolve);
    }),
);

describe('createApp with a built frontend', () => {
  it.each(['/', '/entry/20261128-090000-k4fe', '/irgendwas/ganz/anderes'])('answers %s with index.html', async (p) => {
    const response = await fetch(url + p);
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('<title>App</title>');
  });

  it('keeps answering unknown API addresses with JSON 404', async () => {
    const response = await fetch(`${url}/api/gibtsnicht`);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: { code: 'request.notFound' } });
  });

  it('does not reveal the framework', async () => {
    expect((await fetch(`${url}/api/gibtsnicht`)).headers.get('x-powered-by')).toBeNull();
  });
});

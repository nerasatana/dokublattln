import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestServer, type TestServer } from '../helpers/testServer.ts';

let server: TestServer;
let port: string;

beforeAll(async () => {
  server = await startTestServer();
  port = new URL(server.url).port;
});
afterAll(() => server.close());

const request = (method: string, path: string, headers: Record<string, string> = {}, body?: string) => {
  return new Promise<number | undefined>((resolve, reject) => {
    const req = http.request(
      { host: '127.0.0.1', port, method, path, agent: false, headers: { host: `127.0.0.1:${port}`, ...headers } },
      (res) => {
        res.resume();
        res.on('end', () => resolve(res.statusCode));
      },
    );
    req.on('error', reject);
    req.end(body);
  });
};

const json = { 'content-type': 'application/json' };
const similar = (headers: Record<string, string>) =>
  request('POST', '/api/similar', { ...json, ...headers }, JSON.stringify({ title: 'Test' }));

describe('Host check (DNS rebinding)', () => {
  it.each(['localhost', '127.0.0.1', '[::1]'])('accepts %s', async (name) => {
    expect(await request('GET', '/api/tags', { host: `${name}:${port}` })).toBe(200);
  });

  it.each(['evil.example', 'evil.example:80', 'localhost.evil.example', '192.168.1.10'])(
    'rejects the foreign host %s',
    async (host) => {
      expect(await request('GET', '/api/tags', { host: host.includes(':') ? host : `${host}:${port}` })).toBe(403);
    },
  );
});

describe('Origin check (CSRF)', () => {
  it('accepts requests from the app itself and without Origin', async () => {
    expect(await similar({ origin: `http://127.0.0.1:${port}` })).toBe(200);
    expect(await similar({})).toBe(200);
  });

  it('accepts the Vite dev server, which forwards its own host', async () => {
    expect(await similar({ host: 'localhost:5173', origin: 'http://localhost:5173' })).toBe(200);
  });

  it.each([
    ['another website', 'https://evil.example'],
    ['another local port', 'http://127.0.0.1:8080'],
    ['a sandboxed page', 'null'],
  ])('rejects changes from %s', async (_, origin) => {
    expect(await similar({ origin })).toBe(403);
  });

  it('rejects a simple form POST without JSON', async () => {
    const headers = { origin: 'https://evil.example', 'content-type': 'text/plain' };
    expect(await request('POST', '/api/reindex', headers, 'x')).toBe(403);
  });

  it('lets reading requests through, the browser keeps their answers from other sites', async () => {
    expect(await request('GET', '/api/tags', { origin: 'https://evil.example' })).toBe(200);
  });
});

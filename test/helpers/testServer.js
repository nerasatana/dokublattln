// A real API server on a free port, working on the temp data folder of the test file.
//
//   const server = await startTestServer({ samples: true });
//   const { status, data } = await server.api.get('/entries/…');
//   await server.close();

import { copySamples, dataPath } from './dataFolder.js';

export async function startTestServer({ samples = false } = {}) {
  dataPath(); // throws if DOKU_DATA isn't a temp folder
  if (samples) await copySamples();

  // Imported only now, so the modules see the temp data folder
  const { createDirs } = await import('../../server/config.js');
  const { reindex } = await import('../../server/reindex.js');
  const { createApp } = await import('../../server/app.js');

  createDirs();
  await reindex();
  const server = await new Promise((resolve) => {
    const s = createApp().listen(0, '127.0.0.1', () => resolve(s));
  });
  const url = `http://127.0.0.1:${server.address().port}`;

  return {
    url,
    api: apiClient(`${url}/api`),
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections(); // fetch keeps connections open – close would wait for them
        server.close(resolve);
      }),
  };
}

/** Small fetch wrapper: always returns { status, data } (data = parsed JSON, or text, or null). */
function apiClient(base) {
  async function call(method, path, body) {
    const response = await fetch(base + path, {
      method,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let data = text || null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      // not JSON – keep the text
    }
    return { status: response.status, data };
  }
  return {
    get: (path) => call('GET', path),
    post: (path, body) => call('POST', path, body),
    put: (path, body) => call('PUT', path, body),
    delete: (path) => call('DELETE', path),
  };
}

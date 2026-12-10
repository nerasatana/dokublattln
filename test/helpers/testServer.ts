// A real API server on a free port, working on the temp data folder of the test file.

import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { copySamples, dataPath } from './dataFolder.ts';
import type {
  CategoryWithCount,
  Entry,
  EntryPage,
  Neighbors,
  RemovalImpact,
  SearchResponse,
  TagGroup,
  TagInfo,
  TrashContents,
} from '#shared/types.ts';
import type { ServerError } from '#shared/errors.ts';

/** Success body with the error code an error answer has instead. */
export type ApiData<T> = T & { error?: ServerError };

type Deleted = { deletedFiles: number };

// The answer type follows from method and path, like the routes in server/routes.ts
type GetAnswer<P extends string> = P extends `/entries/${string}/neighbors${string}`
  ? Neighbors
  : P extends '/entries' | `/entries?${string}`
    ? EntryPage
    : P extends `/entries/${string}` | `/trash/${string}`
      ? Entry
      : P extends `/search${string}`
        ? SearchResponse
        : P extends '/tags'
          ? TagInfo[]
          : P extends `/tag-groups/${string}/impact`
            ? RemovalImpact & { tags: number }
            : P extends '/tag-groups'
              ? TagGroup[]
              : P extends '/trash'
                ? TrashContents
                : P extends '/categories'
                  ? CategoryWithCount[]
                  : P extends '/review-count'
                    ? { count: number }
                    : object;
type ChangeAnswer<P extends string> = P extends `/entries${string}` | `/trash/${string}/restore`
  ? Entry
  : P extends `/tags${string}` | `/tag-groups${string}`
    ? TagGroup[]
    : P extends `/categories${string}`
      ? CategoryWithCount[]
      : P extends `/trash${string}`
        ? Deleted
        : object;

export interface ApiResponse<T> {
  status: number;
  data: ApiData<T>;
}

export const startTestServer = async ({ samples = false } = {}) => {
  dataPath();
  if (samples) await copySamples();

  // Imported only now, so the modules see the temp data folder
  const { createDirs } = await import('../../server/config.ts');
  const { reindex } = await import('../../server/reindex.ts');
  const { createApp } = await import('../../server/app.ts');

  createDirs();
  await reindex();
  const server = await new Promise<Server>((resolve) => {
    const s = createApp().listen(0, '127.0.0.1', () => resolve(s));
  });
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  return {
    url,
    api: apiClient(`${url}/api`),
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections(); // fetch keeps connections open
        server.close(resolve);
      }),
  };
};

const apiClient = (base: string) => {
  const call = async <T>(method: string, path: string, body?: unknown): Promise<ApiResponse<T>> => {
    const response = await fetch(base + path, {
      method,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let data: unknown = text || null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      // not JSON – keep the text
    }
    return { status: response.status, data: data as ApiData<T> };
  };
  return {
    get: <P extends string>(path: P) => call<GetAnswer<P>>('GET', path),
    post: <P extends string>(path: P, body?: unknown) => call<ChangeAnswer<P>>('POST', path, body),
    put: <P extends string>(path: P, body?: unknown) => call<ChangeAnswer<P>>('PUT', path, body),
    delete: <P extends string>(path: P, body?: unknown) => call<ChangeAnswer<P>>('DELETE', path, body),
  };
};

export type TestServer = Awaited<ReturnType<typeof startTestServer>>;
export type TestApi = TestServer['api'];

# Tests

```bash
npm test                # all tests once
npm run test:watch      # re-run on every change
npm run test:coverage   # plus a coverage report in coverage/index.html
npx vitest run test/server/search.test.ts   # a single file
npx vitest run -t "restore"                  # only tests whose name contains "restore"
```

Runner: [Vitest](https://vitest.dev). Configuration: `vitest.config.ts` with two projects:

| Project  | Files                       | Runs in                   | Setup                  |
| -------- | --------------------------- | ------------------------- | ---------------------- |
| `server` | `test/server/**/*.test.ts`  | Node                      | `test/setup/server.ts` |
| `client` | `test/client/**/*.test.tsx` | simulated browser (jsdom) | `test/setup/client.ts` |

A new file only needs to match the pattern – it is picked up automatically.

## Layout

```
test/
  setup/      runs before every test file (temp data folder, browser stand-ins)
  helpers/    reusable building blocks – use them instead of writing your own
  fixtures/   test data shared by several test files
  server/     server, scripts and shared rules (shared/)
  client/     frontend: functions, hooks and components
```

## Real data is safe

Every server test file gets its **own empty temp data folder** (`DOKU_DATA`, set in `test/setup/server.ts`
before any server code loads) which is deleted afterwards. `dataPath()` refuses anything outside the
system temp folder. So nothing ever touches `data/`.

## Helpers

| Helper                                | Purpose                                                                 |
| ------------------------------------- | ----------------------------------------------------------------------- |
| `entryInput({ … })`                   | valid form data for `POST/PUT /api/entries`; override only what matters |
| `storedEntry({ … })`                  | a complete stored entry (for Markdown tests)                            |
| `startTestServer({ samples })`        | real API server on a free port → `{ api, url, close }`                  |
| `api.get/post/put/delete(path, body)` | always resolves to `{ status, data }` – also for 4xx/5xx                |
| `dataPath()`, `dataDir('trash')`      | the temp data folder and its subfolders                                 |
| `filesIn('entries')`                  | sorted file names in a subfolder                                        |
| `copySamples()`                       | copies `sample-data/` into the temp data folder                         |
| `SEARCH_CASES` (fixtures)             | search rules checked by **both** the server search and the highlighting |

## Adding tests

**A new rule or edge case:** most tests are tables (`it.each`). Add a row – done. Examples:

```js
// test/server/validation.test.ts – one more invalid input
['tag with only spaces', { tags: ['   '] }, /mindestens einen Tag/],

// test/fixtures/searchCases.ts – one more search rule, checked on server AND in the browser
{ rule: 'finds hyphenated words', query: 'e-mail', text: 'Per E-Mail senden', found: true },
```

**An API flow:**

```js
import { afterAll, beforeAll, expect, it } from 'vitest';
import { startTestServer } from '../helpers/testServer.ts';
import { entryInput } from '../helpers/factories.ts';

let server;
beforeAll(async () => (server = await startTestServer()));
afterAll(() => server.close());

it('…', async () => {
  const { data: entry } = await server.api.post('/entries', entryInput({ title: 'X' }));
  const { status } = await server.api.get(`/entries/${entry.id}`);
  expect(status).toBe(200);
});
```

All tests in a file share one server and data folder – create the entries a test needs in the test
itself and don't rely on others.

**A component:** render it with `@testing-library/react`, find elements like a user would
(`screen.getByRole('button', { name: 'Nächster Treffer' })`). Replace the API with `vi.mock` (see
`missing-entry.test.tsx`). jsdom has no layout: `scrollIntoView` and `matchMedia` are stubbed in the
setup; `getClientRects` per test where needed (see `hit-navigator.test.tsx`).

**A bug fix:** first write a test that fails because of the bug, then fix it – so the test is proven to
catch exactly this bug.

## Pitfalls

- `beforeEach(() => mock.mockReset())` returns the mock, and Vitest runs a returned function as cleanup.
  Use braces: `beforeEach(() => { mock.mockReset(); })`.
- Server modules read `DOKU_DATA` when they are first imported. Import server code normally (the setup
  already ran) – but never set `DOKU_DATA` yourself inside a test.
- Does a test really check something? Break the code on purpose and watch it fail.

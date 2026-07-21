# Integration Test Plan

This plan covers black-box integration checks for the Express API and the Vite + React frontend in `web/`. The examples avoid relying on route handlers, storage modules, generated IDs, or React component internals. They exercise observable behavior through HTTP and browser-visible UI.

## Scope

- API validation for URL creation requests.
- Redirect behavior for generated short links.
- Frontend interaction for creating and using a short link.
- Response shape consistency: successful JSON responses should use `{ "data": ... }`, and error responses should use `{ "error": ... }`.

## Assumptions

- The backend can be started with `npm start` from the repository root.
- Tests run with Node's built-in test runner: `node --test`.
- The API exposes URL creation at `POST /api/shorten`.
- The redirect route is reachable from a short URL returned by the API.
- The frontend app is served from `web/` during development or from a production build.

If route names differ, keep the same assertions and update only the endpoint configuration in the tests.

## Recommended Environment Variables

- `API_BASE_URL`: base URL for a running Express API, for example `http://127.0.0.1:3000`.
- `CREATE_LINK_PATH`: create-link endpoint path, for example `/api/shorten`.
- `WEB_BASE_URL`: base URL for the running frontend, for example `http://127.0.0.1:5173`.
- `RUN_INTEGRATION_TESTS=1`: enables the example API integration tests.
- `RUN_FRONTEND_TESTS=1`: enables the example frontend interaction tests.
- `RUN_FRONTEND_BROWSER_TESTS=1`: enables the optional browser automation example when Playwright is installed.
- `FRONTEND_URL_INPUT_NAME`: accessible name pattern for the URL input, for example `URL|Link|Destination`.
- `FRONTEND_SUBMIT_NAME`: accessible name pattern for the submit button, for example `Shorten|Create|Generate`.

The example tests are skipped by default so `node --test` remains safe before the app and local services are available.

## API Validation Cases

| Case | Example input | Expected behavior |
| --- | --- | --- |
| Missing URL | `{}` | Non-2xx response with `{ "error": ... }` |
| Empty URL | `{ "url": "" }` or `{ "originalUrl": "" }` | Non-2xx response with `{ "error": ... }` |
| Invalid URL | `{ "url": "not-a-url" }` | Non-2xx response with `{ "error": ... }` |
| Unsupported scheme | `{ "url": "javascript:alert(1)" }` | Non-2xx response with `{ "error": ... }` |
| Valid URL | `{ "url": "https://example.com/path" }` | 2xx response with `{ "data": ... }` |

Prefer assertions on response status classes and JSON shape instead of exact error text.

## Redirect Cases

| Case | Setup | Expected behavior |
| --- | --- | --- |
| Existing short link | Create a link through the public API | `GET` on short URL returns a 3xx status and `Location` header with the original URL |
| Unknown code | Request a definitely unknown short path | Non-2xx response with `{ "error": ... }` or a documented not-found page |
| Query preservation | Shorten a URL with query parameters | Redirect `Location` preserves the query string |

Use `fetch(url, { redirect: "manual" })` so the test can inspect the redirect status and `Location` header directly.

## Frontend Interaction Cases

| Case | User action | Expected behavior |
| --- | --- | --- |
| Empty submit | Submit the form with no URL | User sees validation feedback and no short link is shown |
| Valid submit | Enter a valid URL and submit | User sees a generated short link or copyable result |
| Copy action | Click the copy control when available | Clipboard contains the short URL or a success message appears |

Keep selectors resilient by preferring accessible labels, roles, and visible text. Avoid querying React component names, CSS module output, or implementation-specific DOM nesting.

The browser interaction example in `tests/integration/frontend.browser-example.test.js` uses `node --test` and dynamically imports Playwright only when explicitly enabled. This keeps the default test command dependency-free while giving the team an executable template once browser automation is added.

## Test Data

- Use stable public URLs such as `https://example.com/`.
- Include at least one URL with path and query parameters, such as `https://example.com/articles/intro?ref=integration`.
- Generate unique inputs when the implementation might reject duplicates, for example by adding a timestamp query parameter.

## CI Notes

- Run fast unit tests with the default `npm test` command.
- Run API integration examples only after starting the Express server and setting `RUN_INTEGRATION_TESTS=1`.
- Run frontend examples only after starting both the Express API and the `web/` app, then set `RUN_FRONTEND_TESTS=1`.
- Run optional browser interaction examples after installing Playwright and setting `RUN_FRONTEND_BROWSER_TESTS=1`.
- If Playwright or another browser driver is introduced permanently, add it as a dev dependency intentionally and document the command in the root README.

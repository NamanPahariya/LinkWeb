# LinkWeb URL Shortener

A full-stack URL shortener built with **Express** and **React**. The backend creates short links and redirects visitors, while the Vite frontend provides a responsive interface for creating, copying, and reviewing recent links.

## Features

- Shorten valid `http` and `https` URLs
- Redirect short codes to their original URLs
- View the latest created links
- Copy short links from the UI
- JSON API responses shaped as `{ "data": ... }` or `{ "error": ... }`
- Node built-in backend tests and skipped-by-default integration examples

## Project Structure

```text
.
├── server/                  # Express API and in-memory link store
│   ├── src/server.js
│   ├── src/store.js
│   └── test/app.test.js
├── web/                     # Vite + React frontend
│   └── src/
├── docs/                    # Test and integration notes
├── tests/integration/       # Black-box integration examples
├── package.json             # Root convenience scripts
├── AGENTS.md                # Contributor guidance
└── Readme.md
```

## Getting Started

Install dependencies for both apps:

```bash
npm install --prefix server
npm install --prefix web
```

Run the full development stack from the repository root:

```bash
npm run dev
```

The API runs on `http://localhost:3000`. The React app runs on Vite's default dev server, usually `http://localhost:5173`, and proxies API and short-code requests to the backend.

## Commands

- `npm run dev` - starts the Express API and Vite frontend together
- `npm run dev:server` - starts the backend with `node --watch`
- `npm run dev:web` - starts only the Vite frontend
- `npm start` - starts the Express API
- `npm test` - runs backend unit tests and skipped integration examples
- `npm run build` - builds the frontend for production

## API

Create a short link:

```http
POST /api/shorten
Content-Type: application/json

{
  "originalUrl": "https://example.com/articles/intro?ref=readme"
}
```

Example response:

```json
{
  "data": {
    "originalUrl": "https://example.com/articles/intro?ref=readme",
    "code": "abc123Z",
    "shortPath": "/abc123Z",
    "shortUrl": "http://localhost:3000/abc123Z"
  }
}
```

Other endpoints:

- `GET /api/links` - returns recent links
- `DELETE /api/links/:code` - deletes a short link
- `GET /:code` - redirects to the original URL
- `GET /health` - returns API health status

## Configuration

Optional backend environment variables:

```env
PORT=3000
BASE_URL=http://localhost:3000
```

The current storage is in-memory, so links reset when the server restarts.

# URL Shortener

A full-stack URL shortener built with **Express** on the backend and **React.js** on the frontend. The app lets users create shortened links, manage them, and redirect visitors from the short URL to the original destination.

## Features

- Create short links from long URLs
- Redirect users from short links to original URLs
- Copy shortened links quickly
- Basic form validation and error handling
- Separate Express API and React client

## Tech Stack

- **Frontend:** React.js
- **Backend:** Express.js
- **Runtime:** Node.js
- **Storage:** Configure with your preferred database or in-memory store

## Project Structure

```text
.
├── client/        # React app
├── server/        # Express API
└── Readme.md
```

> If your project uses different folder names, update this section to match the repo.

## Getting Started

### Prerequisites

- Node.js 18+ recommended
- npm or yarn

### Installation

Clone the repository and install dependencies for both client and server.

```bash
cd server
npm install

cd ../client
npm install
```

### Environment Variables

Create a `.env` file for the backend if your app uses environment variables.

Example:

```env
PORT=5000
BASE_URL=http://localhost:5000
```

If you use a database, add the required connection variables as well.

## Running the App

### Start the backend

```bash
cd server
npm start
```

### Start the frontend

```bash
cd client
npm start
```

If your project uses a single command to run both apps, you can replace the commands above with your preferred workflow.

## Usage

1. Open the React app in your browser.
2. Paste a long URL into the form.
3. Generate a shortened link.
4. Copy and share the short link.
5. Visiting the short link redirects to the original URL.

## API Example

A typical API request might look like this:

```http
POST /api/shorten
Content-Type: application/json

{
  "originalUrl": "https://example.com/some/very/long/link"
}
```

Example response:

```json
{
  "shortUrl": "http://localhost:5000/abc123"
}
```

## Notes

- Add your real API routes here if they differ from the example above.
- Document database setup, redirects, analytics, or custom features as needed.

## License

Add your preferred license here.

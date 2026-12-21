# Repository Guidelines

## Project Structure

- `Backend/index.js` starts the Express API and Socket.IO server. Add endpoints in `Backend/route/`, request handlers in `Backend/controller/`, and Mongoose schemas in `Backend/model/`. Book seed data lives in `Backend/inti/`.
- `Frontend/src/main.jsx` starts the React app, and `Frontend/src/App.jsx` defines routes. Put reusable UI in `Frontend/src/components/` and shared authentication state in `Frontend/src/context/`. Imported assets live in `Frontend/src/assets/`, and static files such as `Banner.png` live in `Frontend/public/`.

## Build and Development

Run these commands from the repository root. Start the API and Vite in separate terminals.

- `npm ci --prefix Backend` and `npm ci --prefix Frontend` install each app’s locked dependencies.
- `npm start --prefix Backend` starts the API with Nodemon on port 4000 by default.
- `npm run dev --prefix Frontend` starts the Vite development server with hot reload.
- `npm run build --prefix Frontend` creates the production bundle. `npm run preview --prefix Frontend` serves that bundle locally.
- `npm run lint --prefix Frontend` runs ESLint on JavaScript and JSX and fails on warnings.

Set `MongoDBURI` and `JWT_SECRET` in `Backend/.env` for local development. Keep credentials out of commits. For local integration checks, point the relevant frontend requests at your local API because many components use the deployed URL directly.

## Coding Style

Use ES modules and match the surrounding file’s indentation and quote style. Use PascalCase for React component files and camelCase for functions and variables. Follow backend filenames such as `book.route.js`, `book.controller.js`, and `book.model.js`. Reuse existing Tailwind and DaisyUI patterns for UI changes.

## Testing

The repository currently has no automated test suite or coverage threshold. The backend’s `npm test` is a failing placeholder. Run frontend lint and build checks, then manually exercise the changed flow and its relevant error states. For API changes, verify responses against a local development database.

## Commits and Pull Requests

Use short, imperative commit subjects. Recent history commonly uses prefixes such as `feat:`, `fix:`, `refactor:`, and `style:`. In pull requests, summarize the change, document verification steps, link any related issue, and include screenshots for visible UI changes.

# Portalverse

Fan encyclopedia of the Rick and Morty universe: characters, episodes, locations,
community fan art, episode ratings and comments.

## Applications

- `app` — React 19 + React Router 7 frontend and a small Node web server with React SSR (`server.mjs`).
- `api` — NestJS REST API with Prisma and PostgreSQL.
- `app/public/lab2` — standalone HTML/CSS/JS pages (laboratory works 2–3), linked from the site footer.

## Run locally

Requirements: Node.js, PostgreSQL.

### API (`api`)

```bash
cd api
npm install
# create .env with DATABASE_URL, e.g.
# DATABASE_URL="postgresql://postgres:PASSWORD@localhost:5432/rick-and-morty"
npx prisma generate --schema prisma/schema.prisma --config prisma7.config.ts
npx prisma db push --schema prisma/schema.prisma --config prisma7.config.ts
npm run start:dev
```

The API listens on `http://localhost:3000`.
API documentation (Swagger UI): `http://localhost:3000/api-docs` (after `npm install @nestjs/swagger`).

New accounts are regular users. To make an account an administrator, run once in `psql`:

```sql
UPDATE "User" SET "isAdmin" = TRUE WHERE "name" = 'your-username';
```

### Frontend (`app`)

```bash
cd app
npm install
npm run dev
```

Open `http://localhost:4173`. Set `VITE_API_URL` if the API uses another address.
For production: `npm run build`, then `npm run preview`.

## Features

- Characters with search, status filter and infinite scroll; links to their origin/current location.
- Episodes with cast, 1–5 star ratings and comments (loaded in pages: `?page=N`).
- Locations on an interactive map, search by name, residents of each location.
- Registration and login (passwords hashed with scrypt), profile with avatar and name change.
- Public user profiles with their fan art, ratings and comments.
- Fan art upload, gallery and download; administrators manage users and fan art.

## Server-side rendering

The frontend server renders a React request panel on `/` and `/characters` before sending HTML.
It depends on the `portalverse_name` cookie (set after login) and the current server time.

## REST API overview

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Profile | `GET /profile`, `PATCH /profile/name`, `PUT/DELETE /profile/avatar`, `GET /users/:id`, `GET /users/:id/avatar` |
| Fan art | `GET/POST /fanarts`, `GET /fanarts/:id/image`, `DELETE /fanarts/:id` |
| Episodes | `GET /episodes/ratings?ids=`, `GET/POST /episodes/:id/comments`, `DELETE /episodes/comments/:id`, `GET /episodes/:id/rating/me`, `PUT /episodes/:id/rating` |
| Admin | `GET /admin/users`, `GET /admin/fanarts`, `DELETE /admin/users/:id`, `DELETE /admin/fanarts/:id` |
| Rick and Morty proxy | `GET /rick-and-morty/:resource`, `/:resource/:id`, `/:resource/by-ids/:ids` (cached, rate-limit safe) |

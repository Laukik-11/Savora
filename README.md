# SAVORA — learning one feature at a time

## Current step

Next.js renders a restaurant list by fetching a separate Express API. Express now reads PostgreSQL through Prisma 7 instead of reading an in-memory array. The frontend's restaurant response shape stays the same.

Each physical outlet has its own ID. Restaurant information is illustrative learning data, not verified business information.

## First setup

Use Node.js 22.12+ (Node 22 LTS recommended), npm, and Docker with Compose.

```sh
cp .env.example .env
npm ci
docker-compose up -d --wait postgres
npm run db:deploy
npm run db:seed
```

If Docker supports the integrated Compose command, use `docker compose` instead of `docker-compose`.

The example password is for local learning only. To change it for a new local database, update both `POSTGRES_PASSWORD` and the password in `DATABASE_URL`. An existing PostgreSQL volume retains the password it was initialized with; editing the environment does not rotate that password.

Generated Prisma code is created during `npm ci`. The `.env` file must exist before installation so Prisma can load its configuration. `db:deploy` applies the checked-in migration; `db:seed` inserts the sample outlets and cuisine relationships. Repeating the seed does not duplicate them or overwrite edited outlet fields.

The database binds to loopback port 5432. A named Docker volume preserves records across container restarts. `docker-compose stop postgres` stops it without deleting records.

## Run

Terminal 1:

```sh
npm run dev:api
```

API: http://127.0.0.1:4000/restaurants

Terminal 2:

```sh
npm run dev
```

Open http://127.0.0.1:3001 for the Next.js development app.

`API_BASE_URL` tells the Next.js server where Express runs. `DATABASE_URL` tells Express/Prisma where PostgreSQL runs. Neither uses a `NEXT_PUBLIC_` prefix. Express and Prisma scripts load `.env` with dotenv; Next.js also loads `.env` and can override it with `.env.local`. `API_PORT` can override Express's default port 4000.

For the built frontend, use `npm run build` and `npm start`. Express still needs to run separately using `npm run start:api`. Production packaging is a later discussion.

## Checks and database commands

```sh
npm run lint
npm run typecheck
npm run test:api
npm run build
```

The API integration test needs a running, migrated PostgreSQL database. It creates and cleans up its own temporary records; it does not depend on the sample seed or clear your existing data.

```sh
npm run db:generate
npm run db:migrate -- --name describe_your_change --create-only
npm run db:deploy
npm run db:seed
npm run db:studio
```

`db:generate` creates the TypeScript client. `db:migrate` generates development migrations for schema changes. `db:deploy` applies checked-in pending migrations. `db:studio` opens a database editor for inspection; remember that edits there change persisted data.

## Read the code in this order

1. `prisma/schema.prisma`: Restaurant, Cuisine, and the explicit RestaurantCuisine join table.
2. `prisma/migrations/*/migration.sql`: the actual SQL creating tables, keys, and constraints.
3. `prisma/seed.ts` and `prisma/seed-data.ts`: repeatable insertion of illustrative outlets.
4. `server/db.ts`: one database client and connection pool per API process.
5. `server/restaurant-repository.ts`: selects database fields and maps the relation rows into the frontend's restaurant shape.
6. `server/app.ts`: GET /restaurants returns JSON or a controlled HTTP 503 when the database read fails.
7. `src/lib/restaurants.ts`: the Next.js server makes the HTTP call, validates response shape, and handles failures.
8. `src/app/page.tsx`: renders cards or a friendly message. `src/app/error.tsx` handles unexpected rendering failures.

See [the join and database learning notes](docs/DATABASE_LEARNING.md) for SQL examples, design alternatives, migration concepts, and current limits.

## Try the complete flow

Visit the API URL to see JSON, then load the frontend. Stop PostgreSQL and reload: the API returns HTTP 503 and the UI shows its error message. Start PostgreSQL again and reload: the same persisted records return. Stopping only Express also produces the frontend's service-unavailable message.

The page uses `await connection()` before its uncached fetch, so it reads at request time. A client state change alone does not rerun a parent Server Component. The browser does not directly call Express in this flow, so browser CORS permission is not required for the Next.js-to-Express request.

## Learning agreement

Discuss each feature and its design before implementing it. Review the learner's approach, explain concepts and tradeoffs, agree on a small step, implement, then verify. Do not build ahead into later milestones.

Discover supports keyword and neighbourhood search. Use **Save place** to bookmark a restaurant with a note, then open **Saved** to organize the library into playlists. Discover searches both kinds of note and shows the text when it matches. Discover and playlists can map outlets with known locations using Leaflet and OpenStreetMap tiles. The seed contains illustrative entries alongside a small set of named Bengaluru outlets with listing sources. The library is shared by this local app instance and requires no login. Authentication and AI recommendations are future slices.

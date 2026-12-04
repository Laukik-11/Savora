# SAVORA — learning one feature at a time

## Current step

Discover reads a paginated Bengaluru catalog from Express and supports search, filters, sorting, outlet details, and a map for the current page. Savora uses Next.js, Express, Prisma, and PostgreSQL. Docker Compose runs PostgreSQL locally. The catalog includes illustrative rows alongside sourced listings.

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

## Restaurant API

| Request | Response |
|---|---|
| `GET /restaurants` | All outlets in a JSON array ordered by name, then ID |
| `GET /restaurants/:id` | One outlet, including cuisine names and optional map coordinates |
| `GET /restaurants/localities` | Unique `{ city, locality }` pairs for filter options |
| `GET /cuisines` | Alphabetical array of `{ id, name }` |

List parameters can be combined.

| Parameter | Behavior |
|---|---|
| `search` | Case-insensitive terms across outlet name, type, description, city, neighbourhood, and cuisine names |
| `city`, `locality`, `cuisine` | Case-insensitive exact filters |
| `sort`, `order` | `name` or `createdAt`, with `asc` or `desc`. ID breaks ties. |
| `page`, `limit` | Either opts into a paginated response. Defaults are page 1 and 20 results, with a limit of 100. |
| `includeSavedNotes` | Opts into matching the local library and playlist notes. Paginated Discover also puts saved outlets first when no explicit sort is selected. |

Example when the filters match no outlets:

```sh
curl 'http://127.0.0.1:4000/restaurants?search=coffee&city=Bengaluru&cuisine=Italian&page=1&limit=10'
```

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "totalPages": 0,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

Without `page` or `limit`, filtered results still use the existing array response. Invalid inputs return HTTP 400, unknown outlet IDs return 404, database read failures return 503, and unexpected errors return 500. Restaurant errors use `{ "error": { "message": "..." } }`. Validation errors can also include an `error.details` array. The local library retains its existing API format.

## Backend architecture

```text
server/
├── app.ts
├── index.ts
├── db.ts
├── library.ts
├── middleware/
│   └── api-error.ts
└── modules/
    └── restaurants/
        ├── restaurant.routes.ts
        ├── restaurant.controller.ts
        ├── restaurant.schema.ts
        ├── restaurant.service.ts
        └── restaurant.repository.ts
shared/
└── restaurant.ts
```

`index.ts` starts Express and closes the Prisma connection on shutdown. `app.ts` mounts routers and the API error handler. The restaurant controller validates request inputs using Zod schemas, delegates listing policy to the service, and translates outcomes into HTTP responses. The repository owns Prisma filters, projections and ordering. Restaurant detail and lookup reads use the repository directly. Both apps import the same API contract from `shared/restaurant.ts`.

Next.js reads URL filters in the server-rendered Discover page. The filter form debounces text input and resets the page when a filter changes. The catalog API performs the filtering and pagination, while the browser owns the List/Map toggle. Existing saves and playlists continue to use their local library routes.

## Pagination and query performance

Offset pagination supports numbered pages and a total count. Costs grow with deeper offsets, and inserts between separate requests can shift page boundaries. A cursor tied to the sort key and ID would suit long scrolling lists, with less direct support for arbitrary page jumps. Counts and rows for a single response use a repeatable-read transaction. Restaurant reads select cuisine relationships in the Prisma query shape and avoid per-outlet lookups.

This milestone requires no database migration. Existing primary keys, the unique cuisine name index, and the restaurant/cuisine join key remain in use. The starter catalog is too small to justify extra indexes. To evaluate them with realistic data, compare `EXPLAIN (ANALYZE, BUFFERS)` for common filters and a deep offset. A B-tree may help a selective exact filter or sort when its index expression matches the query. A leading-wildcard case-insensitive search is a candidate for PostgreSQL trigram indexing if measurements justify it. [Database learning notes](docs/DATABASE_LEARNING.md)

## Try the complete flow

1. Run PostgreSQL, Express, and Next.js using the setup above.
2. Open Discover, type a search, and check that the URL updates after you pause. Try a cuisine, neighbourhood, and sort together.
3. Open a restaurant by clicking its name. Save it with a distinctive note and search for that note back in Discover.
4. Use `limit=1` in the API URL to exercise pagination against the starter catalog. Try `limit=101` for the validation response or an unknown outlet ID for a 404.
5. Run the PostgreSQL-backed API suite, lint, type checking, and the production build using the commands above.

## Learning agreement

Discuss each feature and its design before implementing it. Review the learner's approach, explain concepts and tradeoffs, agree on a small step, implement, then verify. Do not build ahead into later milestones.

Discover supports keyword and neighbourhood search. Use **Save place** to bookmark a restaurant with a note, then open **Saved** to organize the library into playlists. Discover searches both kinds of note and shows the text when it matches. Discover and playlists can map outlets with known locations using Leaflet and OpenStreetMap tiles. The seed contains illustrative entries alongside a small set of named Bengaluru outlets with listing sources. The library is shared by this local app instance and requires no login. Authentication and AI recommendations are future slices.

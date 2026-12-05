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
npm run test:frontend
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

## Savora’s interface

| Route | What you can do |
|---|---|
| `/` | Start with the conversational search box, get a recommendation, browse cravings and revisit your library. |
| `/search` | Review matches, edit the search, apply filters and switch between list and map. |
| `/explore` | Browse the whole catalogue and filter by city, neighbourhood or cuisine. |
| `/recommend` | Get personalized recommendations and use the existing Decision Mode. |
| `/saved` | Manage your bookmarks, experience history, discovery links and collections. |
| `/places/new` | Check for an existing outlet, review a Geoapify import or add a restaurant manually. |
| `/places/[id]` | Open restaurant details, add a visit or source, and manage notes and collection membership. |
| `/places/[id]/edit` | Edit or enrich a restaurant’s objective information. |

Old Discover URLs with search or filter parameters forward to Search or Explore. Search interprets supported shortcuts such as “Somewhere new” and “Show restaurants I liked”. A query such as “pizza near Indiranagar” uses the location when the catalogue can resolve it to one area. Other text goes through the existing catalogue and saved-note search. Nearby suggestions ask for location after an explicit click. Opening the homepage requests recommendations from the local catalogue only.

`src/app/globals.css` defines the palette and shared controls. The app shell uses Space Grotesk, outline Lucide icons and the Savora wordmark. `src/components/food-art.tsx` holds the original decorative SVG scenes, and `src/components/search-box.tsx` keeps search presentation separate from query interpretation in `src/lib/search-intent.ts`. Restaurant cards use category artwork. The generated burger cutout in `public/food-artwork/burger.webp` appears only in the generic Burgers category.

The burger cutout was created with the built-in image generator and optimized as WebP. The generation prompt was “Use case: photorealistic-natural. Asset: a transparent food cutout for the Burgers category in Savora. Photograph one real-looking double cheeseburger with a toasted sesame bun, crinkled lettuce, pickles, melted cheddar and neatly stacked patties, isolated on true transparent alpha. Commercial food editorial shot, straight-on three-quarter angle with natural texture and warm side light, compact centered silhouette with a little breathing room around the entire burger, no plate, props, text, branding, solid backdrop or drop shadow. Square composition, crisp clean cut edges.”

After building, set `SAVORA_SCREENSHOT_DIR` when running `npm run test:e2e` to capture desktop, tablet and mobile screenshots in that directory. The browser tests use a disposable database. They check the layout at 1440, 1280, 1024, 768, 390 and 360 px, along with keyboard navigation and reduced-motion support.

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

Without `page` or `limit`, filtered results still use the existing array response. Invalid inputs return HTTP 400, unknown outlet IDs return 404, database read failures return 503, and unexpected errors return 500. Restaurant errors use `{ "error": { "message": "..." } }`. Validation errors can also include an `error.details` array. The local library retains its success response shapes and uses the shared error envelope.

## Backend architecture

```text
server/
├── app.ts
├── index.ts
├── db.ts
├── middleware/
│   └── api-error.ts
└── modules/
    ├── library/
    └── restaurants/
        ├── restaurant.routes.ts
        ├── restaurant.controller.ts
        ├── restaurant.schema.ts
        ├── restaurant.service.ts
        ├── restaurant.repository.ts
        └── restaurant-write.repository.ts
shared/
└── restaurant.ts
```

`index.ts` starts Express and closes the Prisma connection on shutdown. `app.ts` mounts routers and the API error handler. The restaurant controller validates request inputs using Zod schemas, delegates listing policy to the service, and translates outcomes into HTTP responses. The repository owns Prisma filters, projections and ordering. Restaurant detail and lookup reads use the repository directly. Both apps import the same API contract from `shared/restaurant.ts`.

Next.js reads URL filters in the server-rendered Discover page. The filter form debounces text input and resets the page when a filter changes. The catalog API performs the filtering and pagination, while the browser owns the List/Map toggle. Existing saves and playlists continue to use their local library routes.

## Pagination and query performance

Offset pagination supports numbered pages and a total count. Costs grow with deeper offsets, and inserts between separate requests can shift page boundaries. A cursor tied to the sort key and ID would suit long scrolling lists, with less direct support for arbitrary page jumps. Counts and rows for a single response use a repeatable-read transaction. Restaurant reads select cuisine relationships in the Prisma query shape and avoid per-outlet lookups.

Catalog search required no schema changes. The personal library milestone adds a migration. Existing primary keys, the unique cuisine name index, and the restaurant/cuisine join key remain in use. The starter catalog is too small to justify extra indexes. To evaluate them with realistic data, compare `EXPLAIN (ANALYZE, BUFFERS)` for common filters and a deep offset. A B-tree may help a selective exact filter or sort when its index expression matches the query. A leading-wildcard case-insensitive search is a candidate for PostgreSQL trigram indexing if measurements justify it. [Database learning notes](docs/DATABASE_LEARNING.md)

## Try the complete flow

1. Run PostgreSQL, Express, and Next.js using the setup above.
2. Open Discover, type a search, and check that the URL updates after you pause. Try a cuisine, neighbourhood, and sort together.
3. Open a restaurant by clicking its name. Save it with a distinctive note and search for that note back in Discover.
4. Use `limit=1` in the API URL to exercise pagination against the starter catalog. Try `limit=101` for the validation response or an unknown outlet ID for a 404.
5. Run the PostgreSQL-backed API suite, lint, type checking, and the production build using the commands above.

## Add a place and manage your library

1. In Discover, choose **Add a place** and search the catalog. Open an existing outlet or enter the details for a different branch. Coordinates are optional. An outlet needs both to appear on the map.
2. Open the outlet and **Save place**. In **Your library**, edit your visit status, rating, favourite dishes and note. Add original links under **Discovery sources**.
3. In **Saved**, create a playlist and add the place with an optional playlist note. You can rename or delete the playlist, and edit or remove a membership. An outlet can appear in multiple playlists.
4. **Unsave place** archives the bookmark. Restore it from **Unsaved places**. Its notes, sources and playlist memberships remain available. Link-only saves can be attached to an existing outlet using **Link to a restaurant**.

`POST /restaurants` creates an outlet, and `PATCH /restaurants/:id` edits its catalog fields. A conflict returns HTTP 409 with the existing outlet ID when available. The duplicate key is based on the name, city, neighbourhood and address after case and punctuation normalization. The write checks legacy rows too. Different addresses can represent different branches. Address abbreviations and approximate spellings still require a manual check.

`GET /library` returns the single local library. Create saves with `POST /library/places` and edit or archive them with `PATCH /library/places/:id`. Add sources with `POST /library/places/:id/sources`, and edit or delete individual sources using their IDs. Playlist names are editable, and deleting a playlist cascades only to its memberships. No write path deletes a restaurant as part of a library operation.

Run `npm run db:deploy` to add the library fields and backfill existing original links into the new sources table. Existing saves and playlists were already PostgreSQL-backed, so there is no browser storage import step. Links are stored as HTTP(S) URLs and are not fetched by Savora. Keep the Next.js and Express servers on loopback or behind a private network boundary because these write routes have no login.

## Learning agreement

Discuss each feature and its design before implementing it. Review the learner's approach, explain concepts and tradeoffs, agree on a small step, implement, then verify. Do not build ahead into later milestones.

Discover supports keyword and neighbourhood search. Use **Save place** to bookmark a restaurant with a note, then open **Saved** to organize the library into playlists. Discover searches both kinds of note and shows the text when it matches. Discover and playlists can map outlets with known locations using Leaflet and OpenStreetMap tiles. The seed contains illustrative entries alongside a small set of named Bengaluru outlets with listing sources. The library is shared by this local app instance and requires no login. Authentication and AI recommendations are future slices.

## Search and import real places

1. Create a free [Geoapify API key](https://www.geoapify.com/get-started-with-maps-api/), put it in `.env` as `GEOAPIFY_API_KEY`, and restart Express. The Next.js client never receives the key.
2. In [Add a Place](http://127.0.0.1:3001/places/new), open **Search outside Savora** and enter a name, city, or neighbourhood. Search can be left blank by name to explore an area. **Use my location** is optional and requires browser permission. Coordinates are sent to Geoapify only when you submit the nearby search. Savora does not persist your position. Distances are straight-line estimates.
3. Select a result, check the branch on the map, and correct the fields before importing. **Save to my library** is selected by default. You can also select a playlist. Import, provenance, and any save and playlist membership are written in one transaction.
4. For an existing outlet, open **Edit restaurant information → Find missing information**. Pick the same physical outlet and review the proposed fields. Enrichment fills blank catalog fields only. Existing edits and personal notes are preserved.

| Express endpoint | Request and response |
|---|---|
| `POST /external-places/search` | `{ city, name?, locality?, nearby?: { latitude, longitude } }` returns up to 20 normalized results with optional distance and local outlet ID. |
| `POST /external-places/import` | `{ providerPlaceId, restaurant, save?, playlistId? }` imports the reviewed fields and returns `{ id }`. Repeat imports return HTTP 409 with the linked outlet ID. |
| `POST /external-places/enrich/:id` | `{ providerPlaceId }` links the source and fills missing fields, returning HTTP 204. An identity conflict returns 409. |

The additive migration adds an optional catalog website and a provenance table keyed by provider and provider place ID. Existing catalog and personal records are preserved. Run `npm run db:deploy` after updating.

Geoapify primarily uses OpenStreetMap. Coverage, cuisine, website, and address detail vary by outlet in India. The free plan includes 3,000 credits per day. A capped Places search costs one credit, plus a geocode call for an uncached city or neighbourhood. Nearby searches use one Places call. Savora uses an in-memory cache for resolved search areas and keeps reviewed import previews for 15 minutes. A server restart clears previews. There is no background refresh or autocomplete. Requests time out, and rate limits and missing credentials surface in the form. Manual entry is available with or without the key. Duplicate checks use provider IDs, the local outlet identity, and a near-identical pin check for the same name and city. Different spellings and inconsistent mapping can still require manual verification.

[Geoapify documents storage and attribution for Places results](https://www.geoapify.com/places-api/). Savora displays Geoapify and OpenStreetMap attribution. If distributing a derived places database, review the [OpenStreetMap ODbL terms](https://www.openstreetmap.org/copyright) first. Google Places has broader storage and map-display restrictions. Public Overpass is keyless, but is a shared service intended for modest OSM queries. The API tests mock Geoapify and do not use real credits.

## Reactions, visits, and quick feedback

Discover, restaurant details, and Saved show **Like** and **Dislike**. Select an active reaction again to clear it. A reaction belongs to the local personal record and does not bookmark the outlet or create a visit. In Saved, use **Liked**, **Disliked**, **Visited**, or **Want to visit** to browse matching entries, including visits and reactions for unbookmarked restaurants.

**Mark visited** records the first confirmation and opens optional quick feedback. Open the outlet or its library entry to log another visit, edit feedback, or remove an accidental visit. Removing the last active visit restores **Want to visit** for a bookmarked restaurant and clears visit status for an unbookmarked restaurant. Existing visited statuses were migrated with an undated visit because their confirmation times were unknown. Unsaving retains active visits and feedback. The existing 1–5 personal rating remains an overall rating, independent of any visit's experience or return intent.

| Endpoint | Contract |
|---|---|
| `PUT /library/restaurants/:id/reaction` | `{ reaction: "LIKE" \| "DISLIKE" \| null }` returns 204. |
| `POST /library/restaurants/:id/visits` | `{ requestId, repeat? }` returns a visit. Use a UUID per explicit confirmation and reuse it on retry. The default first confirmation returns an existing active visit if one exists. |
| `PATCH /library/restaurants/:id/visits/:visitId` | Accepts any of `experience`, `revisit`, `standouts`, and short `feedback`. Omitted fields are preserved. |
| `DELETE /library/restaurants/:id/visits/:visitId` | Removes the visit from active history and updates the existing status, returning 204. The request ID remains reserved so a late replay cannot recreate it. |

Apply the additive visit migration with `npm run db:deploy`. `saved_places` keeps the bookmark flag, visit summary, reaction, notes and rating. The `visits` table holds confirmation times and structured feedback. Visit writes lock the personal row so initial confirmations and corrections stay consistent. Future consumers should exclude corrected rows with `voided_at IS NOT NULL`.

To check manually, like an unsaved restaurant in Discover and find it under **Saved → Liked**. Mark it visited, leave one optional answer, and refresh. Log a repeat visit from the detail page and remove it from the history. Confirm the first visit remains and the bookmark and rating still have their previous values.

## Personalized recommendations

Open [Recommend](http://127.0.0.1:3001/recommend) and choose **Recommend something for me**. Craving, cuisine, occasion, budget, location, distance, and mode are optional. A distance limit requires an explicitly selected browser location. Local recommendations work without Geoapify. **Include Geoapify** can supplement a short shortlist or one with few explicit craving and occasion matches when an area or location is available. Nearby requests use the selected radius, or 3 km by default, without supplying a city when none was selected. Provider fields stay blank when unavailable. Geoapify results stay previews until imported. Coordinates are shared with Geoapify only for an opted-in nearby lookup. [Geoapify Places API documentation](https://apidocs.geoapify.com/docs/places/places/)

`POST /recommendations` takes an optional JSON body with `craving`, `cuisine`, `avoidCuisine`, `occasion`, `budget` (INR per person), `city`, `locality`, `nearby: { latitude, longitude }`, `maxDistanceKm` (0.1–100), `mode: "mix" | "explore" | "revisit" | "favourites"`, `includeExternal`, and an `exclude` list of recommendation keys. It returns `{ recommendations, warnings }`. Each item has a catalog-shaped restaurant, optional external preview and distance, reasons, and a component breakdown for debugging. Empty results return HTTP 200, and a provider failure retains local results with a warning. The external search route accepts an optional `radiusKm` for nearby lookups.

The service reads locally eligible catalogue rows and relevant personal signals in parallel. It uses the catalogue and Geoapify adapters, while `ranking.ts` contains pure filtering, scoring and diversity logic. An explicit dislike or sample provenance excludes an outlet. **Explore** requires no recorded visit. **Revisit** requires a visit and positive evidence, and respects the most recent explicit refusal to return. **My favourites** can also include an unvisited liked or highly rated place. A maximum distance requires a known outlet position. Food terms match whole normalized words, with diacritic and simple plural handling. Cravings may narrow the external request to a supported category and cuisine is checked against the available provider tags. The catalogue has no reliable budget fields or structured ambience tags, so budget remains unverified and occasion only boosts an explicit description match.

Default weights are in `server/modules/recommendations/ranking.ts`. The engine sums the normalized component scores multiplied by these weights:

| Component | Weight | Rationale |
|---|---:|---|
| Current craving | 4 | Gives the current request priority. Matches catalog text or known favourite dishes. |
| Personal experience | 3 | Lets explicit feedback dominate passive interest. |
| Description matches the occasion | 2 | Boosts available evidence without inferring ambience. |
| Cuisine affinity | 2 | Transfers positive and negative preferences across outlets. |
| Distance | 1.5 | Decays as `1 / (1 + kilometres)` when coordinates are available. |
| Category affinity | 1 | Gives a smaller weight to similar restaurant types. |
| Saved or playlist interest | 0.75 | Caps both behaviours together. |
| No confirmed visit | 0.5 | A small novelty preference. |

A like or dislike takes precedence over an outlet’s other history. Otherwise each visit contributes at most one value, preferring the return decision over the experience answer. Those values are averaged, with the overall rating used when visit feedback is absent. Repeat visits add only a small capped boost to existing positive evidence. Cuisine and category affinities shrink sparse evidence toward zero. During selection, repeated chain names and cuisines receive diversity penalties of 1.5 and 0.35 respectively. Ties use stable candidate keys. Dismissals and requests for other suggestions only affect the current page session.

## Smart Decision Mode

1. In **Recommend**, shortlist places you could go. Select **Compare** on up to three cards to see their cuisine, distance, recommendation reasons, library status, personal rating, visit history and latest feedback.
2. Choose **Pick for me** to try the highest-ranked unused option. **Suggest another** keeps rotating through the shortlist. **Surprise me** chooses among up to three of the highest-ranked remaining options. Use **Show other suggestions** to look beyond the current shortlist, or start a new search to reset the decision session.
3. Refine the current search with **Something closer**, **Somewhere new**, **My favourites**, or **Different cuisine**. Closer requires a search using your location. Different cuisine excludes the reference cuisine and requires a known cuisine on the result.
4. Choose **Let’s go here** to save a dining intention. For an external result, review and import the outlet first. Import and plan creation commit together. Saving the outlet to your library or a playlist is optional.
5. Open **Discover** or **Recommend** two hours or more after making the plan. **Yes** records an explicit visit and offers optional feedback. **Not yet** snoozes the prompt for 12 hours. **Changed plans** closes it. One due plan appears per page and plans expire after 48 hours.

Apply the additive migration with `npm run db:deploy`. It labels the four known sample rows in `restaurants.is_illustrative` and creates `dining_intentions`. An intention references one restaurant and links to at most one visit. Confirmation locks the intention, records the visit through the existing visit repository and links both within one transaction. Retrying an accepted confirmation returns the same visit. A plan by itself creates no visit or reaction.

| Endpoint | Contract |
|---|---|
| `POST /dining-intentions` | `{ restaurantId, requestId }` returns `{ id }`. Use one request UUID per plan and reuse it on retry. |
| `GET /dining-intentions/prompt` | Returns the newest due, unexpired plan as `{ id, restaurantId, restaurant: { name, locality } }` or `null`. |
| `PATCH /dining-intentions/:id` | `{ answer: "yes" \| "not-yet" \| "changed-plans" }` returns `{ restaurantId, visitId }` after confirmation or `null` otherwise. |
| `POST /external-places/import` | The existing reviewed import accepts an optional `planId` UUID to create an intention in the import transaction. |

### Verification and performance

```sh
npm run lint
npm run typecheck
npm run test:api
npm run build
npx playwright install chromium
npm run test:e2e
SAVORA_LIVE_GEOAPIFY=1 npm run test:e2e -- --grep @live
```

Playwright starts its own Next.js and Express servers on ports 3101 and 4100 and uses a fresh PostgreSQL database for each run. The configured local PostgreSQL role needs permission to create a database. The regular suite mocks Geoapify, while the optional Pune nearby and import check uses the configured `GEOAPIFY_API_KEY` and consumes live credits. Both runs clean up their test database. [Playwright installation documentation](https://playwright.dev/docs/intro)

With 20,000 synthetic outlets, 4,000 personal rows and 2,000 visits on local PostgreSQL, seven warm service calls per scenario measured median times of 554 ms unfiltered, 52 ms for a city with 1,000 outlets and 39 ms for a 3 km radius. The measurements include database reads and ranking and exclude provider latency. The service filters by city, neighbourhood and cuisine in SQL and applies a latitude prefilter before exact geographic distance. It skips personal rows without useful signals. An unrestricted search still reads all eligible outlets. No candidate cap or additional recommendation index was needed at this scale.

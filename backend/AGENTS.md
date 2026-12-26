# backend/AGENTS.md

Guidance for coding agents working in `backend/`.

## Quick Start

```bash
# From repo root
npm run dev:backend          # start backend only on :3000
npm run dev:full             # start frontend + backend together

# From backend/ directly
NODE_ENV=development node index.js
```

## Commands

```bash
# ── Development ───────────────────────────────────────────────
npm run dev:backend          # nodemon watch mode (run from repo root)

# ── Verify environment ────────────────────────────────────────
node backend/test-env.js     # prints loaded env vars and flags missing ones

# ── Code quality ──────────────────────────────────────────────
npm run format               # Prettier fix (covers backend/**/*.js)
npm run format:check         # Prettier check (used in CI)
npm run lint                 # ESLint

# ── Testing (requires Docker) ─────────────────────────────────
npm run test:dev             # integration tests against dev containers
npm run test:prod            # integration tests against prod containers
```

## Overview

Express.js API, port 3000, ES Modules (`"type": "module"` in `backend/package.json`). Entry point is `backend/index.js`.

The only other "backend" in the repo is `src/app/api/contact/route.ts` — a single Next.js route that handles the contact form. It is completely separate from this Express server and shares no code with it.

---

## Folder Structure

```
backend/
├── index.js                    — App setup: middleware stack, rate limiter wiring, route mounting, server start
├── test-env.js                 — Dev utility: prints loaded env vars, flags missing required ones
├── config/
│   ├── cloudinary.js           — Cloudinary SDK init (imported for side-effects only in index.js)
│   ├── corsOptions.js          — CORS policy: allowedOrigins list + Vercel preview wildcard
│   ├── database.js             — connectDatabase(): mongoose.connect with retry (5 attempts, 5s delay)
│   ├── environment.js          — Loads .env file, normalizes all env vars, exports environment object + allowedOrigins + isProduction
│   └── rateLimiters.js         — All express-rate-limit instances (standardLimiter, postLimiter, likeLimiter, registrationLimiter, authLimiter, secretLimiter)
├── controllers/
│   ├── analyticsController.js  — trackVisit, getPageViewSummary, getRecentVisitEntries, getVisitorSummary, getVisitorDetailsInfo, getHealthStatus, getSystemStats
│   ├── gameController.js       — getLeaderboardHandler, updateScoreHandler, getUserStatsHandler
│   ├── postController.js       — createPostHandler, getPostsHandler, getSinglePostHandler, toggleLikeHandler, addCommentHandler
│   ├── secretEnvController.js  — storeSecretMessage, retrieveSecretMessageHandler
│   └── userController.js       — getCurrentUser, registerUser, loginUser, refreshToken
├── middleware/
│   ├── authMiddleware.js       — Re-export shim pointing to verifyToken.js; kept for backwards compat — import from verifyToken.js directly
│   ├── errorHandler.js         — Global Express error handler; reads err.statusCode, strips stack in production, forwards optimisticId for UI rollback
│   ├── verifyToken.js          — JWT auth: default + protect = strict (401/403), optional = guest-friendly, admin = isAdmin guard
│   └── visitorIdentifier.js    — Builds req.visitor: hashes cookie + fingerprint + IP → stable visitorId; sets adorio_vid cookie (2yr)
├── models/
│   ├── index.js                — Barrel: re-exports all named exports from every model file
│   ├── Post.js                 — Post model + DB ops: createPost, countPosts, findPostsPaginated, findPostById, findPostLikesById, updatePostById, pushCommentToPost
│   ├── SecretEnv.js            — SecretEnv model + DB ops: createSecretEnv, findSecretByPasswordHash, findSecretByName, upsertSecretByName
│   ├── User.js                 — User model + DB ops: findUserById, findUserByEmail, findUserByEmailOrUsername, createUser, findUsersWithScore, updateUserRhythm, findUsersByIds
│   └── Visit.js                — Visit model + DB ops: createVisit, aggregateVisits, findRecentVisits, findVisitsByVisitorId
├── routes/
│   ├── analyticsRoutes.js      — /api/stats/* routes
│   ├── gameRoutes.js           — /api/game/* routes
│   ├── postRoutes.js           — /api/posts/* routes
│   ├── secretEnvRoutes.js      — /api/secretenv/* routes
│   └── userRoutes.js           — /api/users/* routes
├── schemas/
│   ├── index.js                — Barrel: re-exports everything from schemas/validation/index.js
│   ├── db/
│   │   ├── index.js            — Barrel: re-exports all Mongoose schema defaults
│   │   ├── imageSchema.js      — Mongoose sub-document schema for post images (strict: false for legacy snake_case fields)
│   │   ├── postSchema.js       — Mongoose schema for Post collection; uses imageSchema; date transform on toJSON/toObject
│   │   ├── secretEnvSchema.js  — Mongoose schema for SecretEnv collection; indexes on userId, legacy passwordHash, and unique name
│   │   ├── userSchema.js       — Mongoose schema for User collection; rhythmGame sub-doc; timestamps: true
│   │   └── visitSchema.js      — Mongoose schema for Visit collection; screen/browser/network fingerprint sub-docs; compound indexes
│   └── validation/
│       ├── index.js            — Barrel: re-exports all Zod schemas
│       ├── analyticsSchemas.js — pageViewsQuerySchema, recentVisitsQuerySchema, visitorStatsQuerySchema
│       ├── gameSchemas.js      — updateScoreSchema
│       ├── postSchemas.js      — createPostSchema, addCommentSchema, getPostsQuerySchema
│       ├── secretEnvSchemas.js — createSecretSchema, secretNameSchema
│       └── userSchemas.js      — registerSchema, loginSchema
├── services/
│   ├── analyticsService.js     — recordVisit, getPageViewStats, getRecentVisits, getVisitorStats, getVisitorDetails; runs MongoDB aggregation pipelines; generates deterministic visitor nicknames
│   ├── authService.js          — createAuthTokens (JWT access 15m + refresh 7d), verifyRefreshToken
│   ├── gameService.js          — getLeaderboard, updateUserScore, getUserStats
│   ├── postService.js          — createPost, getPaginatedPosts, getPostById, togglePostLike, addCommentToPost; normalizePost converts DB doc → response shape
│   ├── secretEnvService.js     — createSecretMessage (AES-256-GCM named envs + legacy CBC), retrieveSecretMessage, retrieveNamedSecretMessage
│   └── userService.js          — createUserAccount, findUserById, authenticateUser, sanitizeUser
└── utils/
    ├── ApiError.js             — Error class; static factories: badRequest (400), unauthorized (401), forbidden (403), notFound (404), tooManyRequests (429), internalServerError (500)
    ├── asyncHandler.js         — Wraps async controller, catches thrown errors and forwards to Express next()
    ├── cloudinaryUpload.js     — multer + multer-storage-cloudinary; uploads to feelio/posts folder; 10 MB limit; JPEG/PNG/WEBP only
    ├── fingerprinting.js       — createVisitorFingerprint (hashes screen+locale+browser+network+IP), createStableVisitorId; used by visitorIdentifier middleware
    ├── imageFormatter.js       — extractUploadedImageMetadata (multer req.file → DB shape), normalizeExistingImage (DB doc → camelCase response with regenerated CDN URLs)
    ├── monitoring.js           — AnalyticsMonitor singleton (tracks timing + error metrics), validateFingerprint, validateVisitorId, monitoredFunction wrapper, in-memory RateLimiter class
    ├── validate.js             — Calls schema.safeParse(data); throws ApiError.badRequest with the first Zod issue message on failure; returns parsed data on success
    └── visitorMatching.js      — calculateFingerprintSimilarity, isSameVisitor, deduplicateVisitors, createFingerprintHash; used by analytics admin views for visitor de-duplication
```

---

## Architecture

Four layers, strict top-down dependency flow:

```
schemas/      defines all data shapes
    ↓
models/       registers mongoose.model() from schemas/db/; exports named DB operation functions
    ↓
services/     calls model functions for DB access; validates inputs via schemas/validation/; all business logic
    ↓
controllers/  calls services; pure HTTP — parse req, call service, send res
```

**Rules — enforce these every time:**

- Controllers never touch Mongoose, Zod, or business logic. Only `req`/`res`/`next`.
- Services never call Mongoose directly — always go through a model function.
- Models never contain business logic or Zod.
- Utils never import from models (prevents circular deps; monitoring.js uses `mongoose.connection.db.command` instead).
- All errors must use `ApiError` static factories. Never `new ApiError(...)` directly, never raw `new Error(...)`.
- Every controller must be wrapped in `asyncHandler`. No manual try-catch in controllers.
- Zod validation lives in services only, via `validate(schema, rawBody)`. Never in controllers or models.

---

## Routes

### All endpoints

| Method | Path                            | Auth                 | Handler                                                                       |
| ------ | ------------------------------- | -------------------- | ----------------------------------------------------------------------------- |
| GET    | `/api/users/me`                 | required             | getCurrentUser                                                                |
| GET    | `/api/users/search`             | required             | searchUsersHandler (mention autocomplete)                                     |
| POST   | `/api/users/register`           | none                 | registerUser                                                                  |
| POST   | `/api/users/login`              | none                 | loginUser                                                                     |
| POST   | `/api/users/refresh-token`      | none                 | refreshToken                                                                  |
| POST   | `/api/posts`                    | required             | createPostHandler (+ multer upload)                                           |
| GET    | `/api/posts`                    | none                 | getPostsHandler                                                               |
| GET    | `/api/posts/:id`                | none                 | getSinglePostHandler                                                          |
| PUT    | `/api/posts/:id/like`           | required             | toggleLikeHandler                                                             |
| POST   | `/api/posts/:id/comment`        | required             | addCommentHandler                                                             |
| GET    | `/api/game/leaderboard`         | none                 | getLeaderboardHandler                                                         |
| POST   | `/api/game/update-score`        | optional             | updateScoreHandler                                                            |
| GET    | `/api/game/user-stats`          | optional             | getUserStatsHandler                                                           |
| POST   | `/api/secretenv`                | required             | storeSecretMessage                                                            |
| GET    | `/api/secretenv`                | **none** (by design) | retrieveSecretMessageHandler                                                  |
| GET    | `/api/secretenv/:name`          | **none** (by design) | retrieveSecretMessageHandler                                                  |
| POST   | `/api/stats/track`              | optional             | trackVisit (+ visitorIdentifier middleware)                                   |
| GET    | `/api/stats/page-views`         | required             | getPageViewSummary                                                            |
| GET    | `/api/stats/recent`             | required             | getRecentVisitEntries                                                         |
| GET    | `/api/stats/visitor-stats`      | required             | getVisitorSummary                                                             |
| GET    | `/api/stats/visitor/:visitorId` | required             | getVisitorDetailsInfo                                                         |
| GET    | `/api/stats/health`             | none                 | getHealthStatus                                                               |
| GET    | `/api/stats/stats`              | required             | getSystemStats                                                                |
| POST   | `/api/coding/run`               | required             | runCodingSubmissionHandler (409 if the runner is not ready)                   |
| GET    | `/api/coding/runner`            | required             | getCodeRunnerStatusHandler                                                    |
| POST   | `/api/coding/runner/sessions`   | required             | requestCodeRunnerSessionHandler (keeps the runner on, starts it if off)       |
| POST   | `/api/coding/runner/holds`      | required + admin     | holdCodeRunnerHandler (keep on for 15 to 240 minutes)                         |
| POST   | `/api/hosted/presign`           | required             | presign (reserves storage, checks Turnstile, returns an R2 presigned PUT URL) |
| POST   | `/api/hosted/confirm`           | required             | confirm (checks the object, settles the reservation, publishes it)            |
| GET    | `/api/hosted`                   | required             | listMine                                                                      |
| GET    | `/api/hosted/usage`             | required             | usage (storage meter, uploadsEnabled, Turnstile site key)                     |
| GET    | `/api/hosted/all`               | required + admin     | listAll                                                                       |
| GET    | `/api/hosted/:slug`             | none                 | serveFile (302 to R2, or old inline HTML, sandboxed)                          |
| DELETE | `/api/hosted/:slug`             | required             | deleteFile (removes the R2 object first)                                      |
| GET    | `/api/health`                   | none                 | getHealthStatus (inline in index.js)                                          |
| GET    | `/api/test-env`                 | none (dev only)      | inline in index.js                                                            |

### Auth middleware variants (`verifyToken.js`)

- `verifyToken` / `protect` — strict; 401 if no token, 403 if invalid
- `optional` — attaches `req.user` if token is valid, proceeds as guest if not
- `admin` — must run after `verifyToken`; 403 if `req.user.isAdmin` is false
- Import from `verifyToken.js` directly — `authMiddleware.js` is just a shim

### Rate limiters (`rateLimiters.js`)

| Limiter               | Window | Max | Applied to                                    |
| --------------------- | ------ | --- | --------------------------------------------- |
| `standardLimiter`     | 15 min | 300 | all routes (global)                           |
| `registrationLimiter` | 1 hour | 10  | POST /api/users/register                      |
| `authLimiter`         | 15 min | 10  | POST /api/users/login + refresh-token         |
| `postLimiter`         | 10 min | 30  | POST /api/posts                               |
| `likeLimiter`         | 1 min  | 60  | PUT /api/posts/:id/like                       |
| `secretLimiter`       | 5 min  | 20  | GET /api/secretenv                            |
| `searchLimiter`       | 1 min  | 60  | GET /api/users/search                         |
| `codingLimiter`       | 5 min  | 20  | POST /api/coding/run                          |
| `codeRunnerLimiter`   | 1 min  | 30  | `/api/coding/runner/*` (per user, not per IP) |
| `hostedUploadLimiter` | 1 hour | 10  | POST /api/hosted/presign (per user)           |

`app.set('trust proxy', 1)` is set in `index.js` — Northflank sits behind one Cloudflare hop.

---

## Key Packages

| Package                                | Purpose                                            |
| -------------------------------------- | -------------------------------------------------- |
| `express`                              | HTTP server                                        |
| `mongoose`                             | MongoDB ODM                                        |
| `zod`                                  | Request validation (v4.x — `z.coerce.*` available) |
| `jsonwebtoken`                         | JWT sign + verify                                  |
| `bcryptjs`                             | Password hashing (salt rounds: 10)                 |
| `multer` + `multer-storage-cloudinary` | Image upload to Cloudinary                         |
| `cloudinary`                           | Cloudinary SDK for image URL generation            |
| `express-rate-limit`                   | Per-IP rate limiting                               |
| `cors`                                 | CORS middleware                                    |
| `compression`                          | gzip response compression                          |
| `cookie-parser`                        | Parse `req.cookies` (visitor ID cookie)            |
| `unique-names-generator`               | Deterministic visitor nicknames in analytics       |

---

## Analytics System

Three components work together:

1. **`visitorIdentifier` middleware** — runs on `POST /api/stats/track` before auth. Reads fingerprint data from request body, hashes (cookie + fingerprint + IP) → SHA-256 → stable 16-char visitor ID. Sets `adorio_vid` cookie (2yr). Attaches `req.visitor`.

2. **`analyticsController.js`** — extracts real client IP from `cf-connecting-ip` → `x-real-ip` → `x-forwarded-for` → `req.ip`. Validates visitor ID format. Wraps service calls in `monitoredFunction` to record timing metrics.

3. **`analyticsService.js`** — stores visits in the `Visit` collection. Stats queries use MongoDB aggregation pipelines. Visitor display names are generated with `uniqueNamesGenerator` using a deterministic seed (fingerprint or `ipAddress-visitorId`) so the same visitor always gets the same nickname across requests.

`monitoring.js` exports `monitor` (AnalyticsMonitor singleton — tracks avg processing time, error rate, health) and `rateLimiter` (in-memory per-IP rate limiter for the track endpoint, separate from `express-rate-limit`).

---

## Code runner logs

`services/codeRunnerService.js` writes one JSON line per event, all with `"scope":"code-runner"`. Use them to see how the on-demand runner behaves and where it needs tuning.

| Event                                                     | Fields                                            | Tells you                                                                              |
| --------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `start_requested`                                         | `trigger` (`session`, `run`, `hold`), `userId`    | How often the VM starts, and what woke it                                              |
| `ready`                                                   | `startupSeconds`                                  | How long people wait on a start                                                        |
| `run_rejected`                                            | `userId`, `state`, `dailyLimitReached`            | Runs that were told to wait (should be rare)                                           |
| `hold`                                                    | `userId`, `minutes`, `keepUntil`                  | Admin holds                                                                            |
| `stopped`                                                 | `reason`, `onSeconds`, `usageDay`, `usageMinutes` | How long each session ran, and the day's total on-time                                 |
| `daily_limit_blocked`                                     | `trigger`, `userId`, `usageMinutes`               | The daily cap is being hit, raise it or look for abuse                                 |
| `start_failed`, `power_state_failed`, `stop_check_failed` | `message`                                         | Azure calls failing                                                                    |
| `auth_failed`                                             | `status` (401 or 403)                             | `PISTON_TOKEN` doesn't match the VM's token. Logged once until Piston accepts it again |

Two log alerts in `infra/main.bicep` email the owner: `code-runner-token-rejected` on any `auth_failed`, and `code-runner-stuck-starting` when a `start_requested` has no `ready` after it for 10 minutes. The stop check probes Piston every minute while the VM runs, so `ready` gets logged even when nobody has the page open.

In Log Analytics (`adorio-prod-env-logs`):

```kusto
ContainerAppConsoleLogs_CL
| where Log_s startswith '{"scope":"code-runner"'
| extend e = parse_json(Log_s)
| project TimeGenerated, event = tostring(e.event), e
| order by TimeGenerated desc
```

The VM's own idle backstop logs to its journal: `journalctl -u piston-idle-stop.service` through `az vm run-command invoke`.

---

## SecretEnv

A personal encrypted env/message vault. Authenticated users POST `{ name, message, password }`; the message is encrypted with AES-256-GCM using an async scrypt-derived key, and the passphrase is verified by the GCM auth tag. Named passphrases must be at least 8 printable ASCII characters and must not end with whitespace. `name` is a globally unique project slug, so the same user can rotate a named env by posting again. The older `{ message, password }` shape is still accepted and keeps the legacy AES-256-CBC + `password + user.email` hash path for existing records.

**`GET /api/secretenv` and `GET /api/secretenv/:name` are intentionally unauthenticated** — designed for `curl` retrieval. For a named env the `Authorization` header carries `Bearer <passphrase>`; for a legacy record it carries the raw retrieval password (not a JWT). `secretLimiter` (20 req/5 min) prevents brute force, and a wrong passphrase/unknown name both return 404. Do not add JWT auth middleware to these routes.

---

## Hosted Files (R2)

`/api/hosted` hosts any file up to 100 MB. Files never pass through the backend: the browser asks `POST /api/hosted/presign` for a presigned R2 PUT URL, uploads straight to R2 (which gets around Cloudflare's 100 MB request limit), then calls `POST /api/hosted/confirm`.

- `utils/r2.js` builds the `S3Client` (region `auto`, `forcePathStyle`). `requestChecksumCalculation`/`responseChecksumValidation: 'WHEN_REQUIRED'` stop @aws-sdk v3 from adding `x-amz-checksum-*` to the signature, which a browser PUT can't reproduce. The bucket's CORS rule allows PUT with `content-type` from oakar.dev, adorio.space and localhost.
- Objects live under `h/` in the bucket (`h/<slug>.<ext>`). The bucket also holds `learn-korean.html` and its audio, and the prefix keeps an upload from overwriting them.
- Presign creates the record with `pending: true`. Pending files are hidden from the lists and `GET /api/hosted/:slug` answers 404 for them. Confirm HEADs the object, rejects anything over 100 MB (a presigned PUT can't bind the size), and publishes it with its real size. Upload URLs last 15 minutes.
- `GET /api/hosted/:slug` (no auth) counts a view and 302s to `R2_PUBLIC_URL/<key>`. Files from before R2 keep their HTML in `content` and are served inline with a `sandbox` CSP, so their scripts can't read oakar.dev storage. `src/app/h/[slug]/route.ts` sets the same header.
- R2 is optional as a group: without the account id, both keys, the bucket and the public URL, `r2Configured` is false, `/usage` returns `uploadsEnabled: false` and the page says uploads are off.
- **Never 5xx from hosting.** "Not configured" and R2 errors answer 409 with `details.code` (`HOSTING_NOT_CONFIGURED`, `STORAGE_UNAVAILABLE`), because the failover worker reads two 5xx in a row as the backend being down.

**Storage cap.** One `HostedStorage` ledger row (`models/HostedStorage.js`) holds the bytes reserved across all files, and `HOSTED_STORAGE_LIMIT_BYTES` (default 9 GiB, under R2's 10 GB free tier) is the hard stop. Presign reserves the declared size with one atomic `findOneAndUpdate` (an `$expr` filter `totalBytes + size <= limit` with the `$inc`), so parallel uploads can't overshoot. Every other change to the ledger is tied to a database write the request actually won: confirm settles the size only if it flips `pending: true` to false, delete releases bytes only if it removed the record, and the stale sweep (anything pending over 2 hours, run at presign) only releases what it deleted while still pending. Delete removes the R2 object first and keeps the record if R2 refuses, so bytes are never released while the object still exists. The ledger seeds itself from existing R2 records on first use.

**Bot check.** `utils/turnstile.js` verifies a Cloudflare Turnstile token at presign when `TURNSTILE_SITE_KEY`/`TURNSTILE_SECRET_KEY` are set, with a 5 second timeout that fails closed. The page gets the site key from `/api/hosted/usage` and only shows the widget when it's there.

---

## Image Handling

Uploads go through `utils/cloudinaryUpload.js` (multer + multer-storage-cloudinary) to Cloudinary folder `feelio/posts`. On success `req.file` contains Cloudinary's snake_case response fields.

`imageFormatter.js` handles two directions:

- `extractUploadedImageMetadata(req.file)` — converts Cloudinary's snake_case to camelCase for DB storage
- `normalizeExistingImage(dbImage)` — reads a DB image doc (may have legacy snake_case fields), regenerates optimized + thumbnail CDN URLs via SDK transforms, returns a consistent camelCase shape for API responses

`imageSchema.js` uses `strict: false` so legacy documents with `public_id`/`secure_url` fields still pass through `imageFormatter.js` without requiring a data migration.

---

## Error Handling

`ApiError` (`utils/ApiError.js`) is the single error class. Use its static factories everywhere:

```js
// Correct
throw ApiError.badRequest('Title is required');
throw ApiError.notFound('Post not found');
throw ApiError.unauthorized();

// Wrong — never do these
throw new ApiError('msg', 400);
throw new Error('Post not found');
```

`asyncHandler` wraps every controller. Thrown `ApiError` instances propagate to `errorHandler.js` which reads `err.statusCode`. In production the stack trace is stripped from the response but still logged to `console.error`.

`errorHandler.js` also checks `req.body.optimisticId` — if present, it echoes it back in the error response so the frontend can roll back an optimistic UI update.

---

## Patterns to Avoid

- Calling Mongoose directly from a service (`Post.find(...)` in a service is wrong — use `findPostsPaginated(...)` from the model)
- Calling `validate()` in a controller — belongs in the service
- Adding try-catch inside controllers — `asyncHandler` handles it
- Importing from `authMiddleware.js` — import from `verifyToken.js` directly
- Using `mongoose.model('Post')` anywhere outside `models/Post.js` — import the named function instead
- Adding a `GET /api/secretenv` or `GET /api/secretenv/:name` auth middleware — the no-auth design is intentional
- Section comment dividers (`// ─────────`) or obvious comments (`// find the user`)
- Duplicating helper logic — check `utils/` before writing a new helper

---

## Environment Variables

Loaded by `config/environment.js`, which resolves the repo root from its own file location (works regardless of CWD) and reads `../../.env.development` in dev. In production, Cloud Run mounts one Secret Manager file that `scripts/hosting/load-env.sh` exports at startup, and the Northflank failover copy injects env vars directly. See the root `AGENTS.md`'s Environment Files section for the full picture across all local env files.

| Variable                                         | Purpose                                                                                                                      |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                                           | Express listen port (default 3000)                                                                                           |
| `MONGO_URI`                                      | MongoDB Atlas connection string                                                                                              |
| `JWT_SECRET`                                     | Signs 15-min access tokens; also the HMAC key for legacy SecretEnv lookup                                                    |
| `REFRESH_TOKEN_SECRET`                           | Signs 7-day refresh tokens (falls back to `JWT_SECRET`)                                                                      |
| `CLIENT_URL`                                     | Dynamically added to CORS allowed origins                                                                                    |
| `LEADERBOARD_MAX_AGE_DAYS`                       | Leaderboard only shows scores played within this window (default 30)                                                         |
| `TEST_USER_TTL_MINUTES`                          | Janitor deletes test-pattern accounts older than this (default 60)                                                           |
| `PISTON_URL` / `PISTON_TOKEN` / `PISTON_CA_CERT` | Piston endpoint, shared auth token, pinned TLS cert                                                                          |
| `PISTON_VM_RESOURCE_ID`                          | Azure resource id of the Piston VM. Set only on the Azure Container App; when set, the backend starts and deallocates the VM |
| `PISTON_CONTROL_CLIENT_ID`                       | Client id of the managed identity allowed to do that                                                                         |
| `PISTON_IDLE_MINUTES`                            | How long the VM stays on after the last run (default 30)                                                                     |
| `PISTON_DAILY_LIMIT_MINUTES`                     | Most minutes per UTC day the VM may be on without an admin hold (default 480)                                                |
| `CLOUDINARY_NAME`                                | Cloudinary cloud name                                                                                                        |
| `CLOUDINARY_KEY`                                 | Cloudinary API key                                                                                                           |
| `CLOUDINARY_SECRET`                              | Cloudinary API secret                                                                                                        |
| `R2_ACCOUNT_ID` / `R2_BUCKET` / `R2_PUBLIC_URL`  | Cloudflare R2 account, bucket and public base URL for hosted files                                                           |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY`      | R2 API token (S3) used to sign upload URLs and delete objects. All five R2 values must be set or hosting reports as off      |
| `HOSTED_STORAGE_LIMIT_BYTES`                     | Hard cap on total hosted-file storage, in bytes (default 9 GiB)                                                              |
| `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY`    | Cloudflare Turnstile keys for the upload bot check. Blank turns the check off                                                |
| `NODE_ENV`                                       | `development` or `production`                                                                                                |

Run `node backend/test-env.js` to verify all required vars are set before starting.

# Tambola

Real-time multiplayer Tambola (Housie/Bingo). Next.js 16 App Router, React 19, Prisma 7 + Postgres, Better Auth, Pusher realtime, Upstash Redis, Zustand.

A detailed structural map lives in `CODEBASE_INDEX.md` — API tables, per-component complexity, traced flows. Read it before large changes. Regenerate with `index_repository` (codebase-memory-mcp) after significant refactors.

## Commands

```bash
pnpm dev            # next dev
pnpm build          # next build
pnpm test           # vitest
pnpm test <file>    # single file
pnpm lint           # eslint (flat config)
npx prisma migrate dev --name <name>   # new migration
npx prisma generate                    # regenerate client → src/generated/prisma
```

pnpm is the package manager (`pnpm-lock.yaml`). No Prettier — ESLint only.

## Architecture

Layering, strictly enforced by fan-in/fan-out:

- `src/lib` — leaf utilities. Fan-out **0**; keep it that way. `cn`, prisma singleton, auth, pusher-server/client, redis.
- `src/features` — domain core. Pure logic in `features/game/lib`, Zustand store in `game-store.ts`, shared types in `features/game/types/`.
- `src/app` — routes, pages, API handlers.
- `src/components` — `ui/` (shadcn primitives), `layouts/`, `navigation/`.

Feature components should not import from `src/app`. There are ~11 existing violations; don't add more.

Domain logic belongs in `features/game/lib`, not in route handlers or components:

| Concern | Module |
|---|---|
| Ticket generation | `features/game/lib/ticket-generator.ts` |
| Number draw / completion | `features/game/lib/number-generator.ts` |
| Claim verification | `features/game/lib/claim-verifier.ts` |
| Zod schemas | `features/game/lib/validation.ts` |
| Pattern constants, `CLAIM_PATTERN_TO_DB_PATTERN` | `features/game/types/claims.ts` |

## Auth: two schemes

Know which one a route needs before writing it.

1. **Host / session routes** — `auth.api.getSession({ headers })` via Better Auth. Everything under dashboard, plus game create/config/start/end/call-number.
2. **Player routes** — `Bearer <Player.token>` header, parsed inline. Only `ticket/mark` and `verify-player`. `Player.token` is a unique cuid issued at join; players may be guests with no `User`.

The parsing is currently duplicated per route. If you touch both, consider extracting — but don't silently change one scheme to the other; they guard different things.

## API conventions

All 17 routes under `src/app/api` follow the same shape. Match it:

```
params → auth (session or player token) → Zod validate → Prisma → Pusher trigger → NextResponse.json({ data }) | ({ error }, { status })
```

Pusher is triggered from the route handler, not the client. Events: `player-joined`, `game-started`, `number-called`, `claim-accepted`, `game-ended`.

## Data model

`Game` (unique 6-char `gameCode`, `calledNumbers Int[]`, `currentSequence`, `numberInterval`) → `GamePattern` (`points1st/2nd/3rd`; null 2nd/3rd = untiered), `Player` (guest-capable, unique `token`), `Ticket` (`grid` Json 3x9, `markedNumbers Int[]`), `Claim` (`rank` 1–3, `points`). All game relations cascade on delete.

Prisma client is generated to `src/generated/prisma` (gitignored) — import from `@/generated/prisma/client`, not `@prisma/client`.

## Testing

Vitest + Testing Library + jsdom. Tests sit beside source (`*.test.ts[x]`). Covered: claim-verifier, six route handlers, eight components, docs pages.

Uncovered and worth adding to when you touch them: `PlayPageClient` (526 lines, cognitive complexity 30) and the claim `POST` handler (270 lines, complexity 18). These are the two hotspots — prefer extracting logic into `features/game/lib` (testable) over growing them.

## Secrets

`.env`, `.env.local`, `.env.production` hold live Pusher, Upstash, and database credentials. All gitignored. A PreToolUse hook in `.claude/settings.json` blocks Claude from editing them — that's intentional; ask the user to make env changes themselves.

## Process

BMAD workflow repo. Planning artifacts in `_bmad-output/planning-artifacts/` (prd, architecture, epics). Stories and retros in `_bmad-output/implementation-artifacts/`, epics 1–7. Current branch `dev/epic-7`; main branch is `main`.

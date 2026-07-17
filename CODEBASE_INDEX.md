# Tambola — Codebase Index

Generated from the `codebase-memory-mcp` knowledge graph (project `Users-mac-Desktop-femil-tambola`).
Graph size: **7,019 nodes / 8,024 edges** — 143 TypeScript files, 537 modules, 276 functions, 134 classes, 58 interfaces.

Real-time multiplayer Tambola (Housie/Bingo) built on Next.js 16 App Router, React 19, Prisma 7 + Postgres, Better Auth, Pusher for realtime, Upstash Redis for claim locking, and Zustand for client game state.

---

## 1. Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16.1.1 (App Router), React 19.2.3 |
| Language | TypeScript 5 |
| DB / ORM | PostgreSQL via Prisma 7 (`@prisma/adapter-pg`, client generated to `src/generated/prisma`) |
| Auth | Better Auth 1.4 (`prismaAdapter`), Resend for transactional email |
| Realtime | Pusher (server `pusher`, client `pusher-js`) |
| Cache / locks | Upstash Redis (claim locks, `CLAIM_LOCK_TTL_SECONDS`) |
| Client state | Zustand 5 (`src/features/game/game-store.ts`) |
| Forms / validation | react-hook-form + Zod 4 |
| UI | Tailwind 4, shadcn/Radix primitives, lucide-react, sonner, next-themes |
| Tests | Vitest 4 + Testing Library + jsdom |

Scripts: `dev`, `build`, `start`, `lint` (eslint), `test` (vitest).

---

## 2. Architecture layers

The graph's layer analysis over call/import edges:

| Package | Layer | Fan-in / Fan-out |
|---|---|---|
| `src/lib` | core | 64 in / 0 out — leaf utilities (`cn`, prisma, pusher, redis, auth) |
| `src/features` | core | 18 in / 17 out — game + auth domain logic |
| `src/app` | internal | 14 in / 18 out — routes, pages, API handlers |
| `src/components` | internal | 1 in / 62 out — UI primitives and layouts |

Boundary call counts: `components → lib` (56), `app → features` (15), `features → app` (11), `features → lib` (5).

De-facto clusters (Leiden community detection, cohesion in parens):
- **UI primitives** (0.89) — `cn`, `SheetContent`, `DialogContent`, `AlertDialogContent`
- **API handlers** (0.80) — the `POST`/`GET` route family
- **Store + fetchers** (0.70) — `setError`, `fetchGames`, `fetchHistory`, `setLoading`
- **Play screen** (0.57) — `PlayPageClient`, `useNumberAnnouncer`, `addClaimedPattern`
- **Lobby** (0.75) — `GameLobbyClient`, `fetchPlayerData`, `setCurrentPlayer`
- **Ticket generation** (0.80) — `tryGenerateTicket`, `generateTicket`, `place`, `shuffleArray`
- **Claim verification** (0.80) — `getNumbersForPattern`, `getValidNumbers`, `getRowCornerNumbers`, `checkPattern`

**Hotspots** (highest fan-in): `cn` (64), `game-store.setError` (12), `PlayerJoinForm.handleSubmit` (5), `useFormField` (4), `game-store.setLoading` (4).

---

## 3. Data model (`prisma/schema.prisma`)

Auth models (Better Auth): `User`, `Session`, `Account`, `Verification`.

Game models:

```
Game            id, title(≤100), hostId→User, status:GameStatus=CONFIGURING,
                gameCode(unique, 6 chars), numberInterval=10s, minPlayers=2, maxPlayers=75,
                calledNumbers Int[], currentSequence=0, startedAt?, completedAt?
                → patterns[], players[], tickets[], claims[]

GamePattern     gameId→Game, pattern:Pattern, enabled=true,
                points1st=100, points2nd?, points3rd?   (null = no tiered scoring)

Player          gameId→Game, userId? (guest allowed), name,
                token (unique cuid — used as bearer for player-scoped APIs), socketId?, joinedAt

Ticket          playerId, gameId, grid Json (3x9), markedNumbers Int[]

Claim           gameId, playerId, pattern, rank=1 (1st/2nd/3rd), points, claimedAt
```

Enums: `GameStatus`, `Pattern`. All game relations cascade on delete.

Migrations (7): `init_game_schema` → `add_player_and_ticket` → `add_game_loop_fields` → `add_claim_model` → `add_marked_numbers_to_ticket` → `add_token_to_player`.

---

## 4. API surface (`src/app/api`)

Each row is an entry point in the graph. Complexity/cognitive from static analysis.

| Route | Method | File | Lines | Cx | Notes |
|---|---|---|---|---|---|
| `/api/auth/[...all]` | ALL | `auth/[...all]/route.ts` | — | — | Better Auth catch-all |
| `/api/games` | GET | `games/route.ts` | 40 | 3 | Host's games, session-scoped |
| `/api/games` | POST | `games/route.ts` | 87 | 7 | Creates game; `generateGameCode` with uniqueness retry loop (`MAX_RETRIES`), seeds patterns |
| `/api/games/history` | GET | `games/history/route.ts` | 94 | 5 | Games where user is host or player; aggregates points |
| `/api/games/lookup` | POST | `games/lookup/route.ts` | 68 | 7 | Resolve game by `gameCode` (case-insensitive), returns playerCount vs maxPlayers |
| `/api/games/[gameId]` | GET | `games/[gameId]/route.ts` | 44 | 5 | Host-only game fetch |
| `/api/games/[gameId]` | PATCH | `games/[gameId]/route.ts` | 81 | 6 | Update settings via `gameSettingsSchema`; triggers Pusher |
| `/api/games/[gameId]/patterns` | PUT | `games/[gameId]/patterns/route.ts` | 108 | 8 | Replaces pattern config in a `$transaction` (deleteMany + createMany) |
| `/api/games/[gameId]/join` | POST | `games/[gameId]/join/route.ts` | 119 | 8 | Capacity check, `generateTicket`, `$transaction` creates Player+Ticket, returns player `token`, Pusher broadcast |
| `/api/games/[gameId]/start` | POST | `games/[gameId]/start/route.ts` | 123 | 9 | Host-only; enforces `minPlayers`; sets `startedAt`; Pusher |
| `/api/games/[gameId]/call-number` | POST | `games/[gameId]/call-number/route.ts` | 126 | 10 | `getNextNumber` / `getRemainingCount` / `isGameComplete`; auto-ends game; Pusher `number-called` |
| `/api/games/[gameId]/claim` | POST | `games/[gameId]/claim/route.ts` | **270** | **18** | Highest-complexity handler: `checkPattern` verification, `CLAIM_PATTERN_TO_DB_PATTERN` mapping, rank/points tiering, existing-claim dedupe |
| `/api/games/[gameId]/claim` | GET | `games/[gameId]/claim/route.ts` | 52 | 4 | Claims grouped by pattern with rank |
| `/api/games/[gameId]/end` | POST | `games/[gameId]/end/route.ts` | 94 | 6 | Host force-stop; sets `completedAt`; Pusher |
| `/api/games/[gameId]/state` | GET | `games/[gameId]/state/route.ts` | **196** | 7 | Full state rehydration for reconnect (game + patterns + claims) |
| `/api/games/[gameId]/ticket/mark` | POST | `games/[gameId]/ticket/mark/route.ts` | 64 | 7 | Player-token auth; toggles `markedNumbers` |
| `/api/games/[gameId]/verify-player` | GET | `games/[gameId]/verify-player/route.ts` | 76 | 5 | Player-token auth; returns player + ticket |

**Two auth schemes coexist:** host/session routes use `auth.api.getSession(headers)`; player routes (`ticket/mark`, `verify-player`) use a `Bearer <player.token>` header parsed inline.

Route tests exist for: `games`, `games/history`, `games/lookup`, `[gameId]/start`, `[gameId]/call-number`, `[gameId]/join`.

---

## 5. Pages (`src/app`)

**`(auth)` group** — `login`, `signup`, `forgot-password`, `reset-password` (each `page.tsx`; `ResetPasswordForm` is a nested entry point).

**`(docs)` group** — `layout.tsx` (`DocsLayout`), `docs/page.tsx` (overview), `docs/host/page.tsx`, `docs/player/page.tsx`.
- `_components/`: `DocsSidebar`, `MobileSidebar`, `PatternVisual`, `ThemeToggle` (all with tests)
- `_hooks/useScrollSpy.ts`

**`dashboard`** — `layout.tsx`, `page.tsx` (host game list), `create/page.tsx`, `game/[gameId]/config/page.tsx`.

**`game/[gameId]`** — `page.tsx` + `game-lobby-client.tsx` (`GameLobbyClient`), `play/page.tsx`, `results/page.tsx` + `results-page-client.tsx`.

**`join`** — `page.tsx`, `_components/JoinForm.tsx` (tested).

Root: `layout.tsx`, `page.tsx`, `globals.css`. Middleware-equivalent: `src/proxy.ts`.

---

## 6. Features (`src/features`)

### `features/auth/components`
`LoginForm` (117L) + `LoginFormValues`, `SignupForm` (172L) + `SignupFormValues`.

### `features/game/lib` — pure domain logic

| Module | Exports |
|---|---|
| `ticket-generator.ts` | `generateTicket` (27L, cx=5), `generateUniqueRandoms`; internal `tryGenerateTicket`, `place`, `shuffleArray` |
| `number-generator.ts` | `getNextNumber` (23L, cx=4), `getRemainingCount`, `isGameComplete`, `TOTAL_NUMBERS` |
| `claim-verifier.ts` | `checkPattern` (54L, cx=5), `getNumbersForPattern` (37L, **cx=9**), `getRowCornerNumbers`, `getValidNumbers`, `areAllNumbersCalled` |
| `validation.ts` | Zod: `createGameSchema`, `gamePatternSchema`, `gameSettingsSchema`, `PatternEnum`; types `CreateGameInput`, `GamePatternsInput`, `GameSettingsInput`, `PatternType` |
| `constants.ts` | `GAME_INTERVALS`, `MIN_PLAYERS`, `MAX_PLAYERS` |
| `utils.ts` | `generateGameCode`, `ALPHABET`, `generateCode` (nanoid) |

### `features/game/types`
- `types.ts` — `Ticket`, `TicketRow`, `TicketCell`, `GAME_CONSTANTS`, `TICKET_COLUMN_RANGES`
- `types/claims.ts` — `ClaimPattern` (enum), `ClaimResult`, `DbPattern`, `CLAIM_PATTERN_TO_DB_PATTERN`, `PATTERN_DISPLAY_INFO`, `CLAIM_LOCK_TTL_SECONDS`, and pattern number-sets `TOP_ROW`, `MIDDLE_ROW`, `BOTTOM_ROW`, `FOUR_CORNERS`, `EARLY_FIVE`, `FULL_HOUSE`

### `features/game/game-store.ts` — Zustand store
State interfaces: `GameStore`, `GameDetails`, `Player`, `CurrentPlayer`, `ClaimedPattern`, `HydrateState`, `initialState`.
Actions: `hydrateFromServer` (37L, cx=5 — reconnect path), `addCalledNumber`, `addClaimedPattern`, `addPlayer`, plus `setError`/`setLoading`/`setCurrentPlayer`/`setGame` (top fan-in nodes).

### `features/game/hooks`
`useNumberAnnouncer.ts` — speech synthesis announcer, `MUTE_PREFERENCE_KEY` (localStorage); test uses `MockSpeechSynthesisUtterance`.

### `features/game/components`

| Component | Lines | Cx | Role |
|---|---|---|---|
| `PlayPageClient` | **526** | **30** | Largest/most complex node. Orchestrates play screen: `initializeGame`, `handleStateChange`, `handleConnected`, `ClaimAcceptedEvent` |
| `ClaimModal` | 252 | 8 | `handleSubmit` (65L), `handleClose` |
| `PatternConfigForm` | 242 | 3 | `PatternNames` |
| `PatternStatusList` | 235 | 12 | `getStatusBadge`, `getCardClasses`, `PatternStatus` |
| `GameSettingsForm` | 163 | 5 | |
| `HostStartButton` | 150 | 6 | `handleStartGame` |
| `GameInfo` | 148 | 4 | `handleCopyCode`, `handleCopyLink`, `formatPatternName` |
| `GameHistoryCard` | 120 | 5 | `getStatusDisplay`, `getOrdinalSuffix`, `formatDate` |
| `InviteGame` | 111 | 2 | `copyToClipboard` |
| `CreateGameForm` | 106 | 3 | |
| `GameList` | 104 | 6 | `fetchGames`, `StatusBadge` |
| `PlayerJoinForm` | 95 | 5 | `handleSubmit` |
| `GameHistoryList` | 84 | 7 | `fetchHistory` |
| `TicketDisplay` | 74 | 1 | |
| `Leaderboard` | 72 | 1 | |
| `Ticket` | 71 | 2 | `handleCellClick` |
| `LobbyPlayerList` | 67 | 0 | `formatJoinTime` |
| `NumberHistory` | 44 | 0 | |
| `NumberDisplay` / `AllNumbersGrid` | 32 | 0/1 | |
| `DashboardTabs` | 28 | 0 | |

Component tests: `GameList`, `HostStartButton`, `LobbyPlayerList`, `NumberDisplay`, `NumberHistory`, `PlayerJoinForm`, `Ticket`, `TicketDisplay`.

---

## 7. Shared modules

**`src/lib`** (leaf layer, 64 fan-in):
- `utils.ts` — `cn` (clsx + tailwind-merge), the single most-depended-on symbol
- `prisma.ts` — singleton `PrismaClient` via `PrismaPg` adapter, globalThis-cached
- `auth.ts` — Better Auth + `prismaAdapter` + Resend
- `auth-client.ts` — `createAuthClient` (`BETTER_AUTH_URL`)
- `pusher-server.ts` / `pusher-client.ts` — `PUSHER_APP_ID`, `PUSHER_SECRET`, `NEXT_PUBLIC_PUSHER_KEY`, `NEXT_PUBLIC_PUSHER_CLUSTER`
- `redis.ts` — Upstash (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`)

**`src/types`**: `events.ts` (`NumberCalledEvent{number, sequence, timestamp, remaining}` and siblings), `game-history.ts`.

**`src/components`**:
- `ui/` (17 shadcn primitives): alert, alert-dialog, badge, button, card, dialog, form, input, label, radio-group, scroll-area, sheet, skeleton, sonner, switch, tabs, tooltip
- `layouts/`: `BaseLayout`, `GameLayout`, `HostLayout`, `PlayerLayout`, `PageContent`, `PageHeader`
- `navigation/`: `AppHeader`, `BackButton`, `GameCodeDisplay`, `LeaveGameButton`
- `theme-provider.tsx` (next-themes), `LogoutButton.tsx`

---

## 8. Core flows

**Create → configure → invite**
`CreateGameForm` → `POST /api/games` (`createGameSchema`, `generateGameCode` retry loop) → `dashboard/game/[gameId]/config` → `PatternConfigForm` → `PUT /api/games/[gameId]/patterns` ($transaction replace) and `GameSettingsForm` → `PATCH /api/games/[gameId]`.

**Join**
`join/page` → `JoinForm` → `POST /api/games/lookup` (code → gameId, capacity) → `PlayerJoinForm` → `POST /api/games/[gameId]/join` → `generateTicket` + $transaction Player/Ticket → returns `token` → Pusher `player-joined` → `GameLobbyClient` / `LobbyPlayerList`.

**Start → number loop**
`HostStartButton` → `POST /api/games/[gameId]/start` (minPlayers gate) → `POST /api/games/[gameId]/call-number` per `numberInterval` → `getNextNumber` → Pusher `number-called` → `PlayPageClient` → `game-store.addCalledNumber` → `NumberDisplay` / `NumberHistory` / `AllNumbersGrid` + `useNumberAnnouncer` (speech). `isGameComplete` auto-ends.

**Mark ticket**
`Ticket.handleCellClick` → `POST /api/games/[gameId]/ticket/mark` (Bearer player token) → toggles `Ticket.markedNumbers`.

**Claim**
`ClaimModal.handleSubmit` → `POST /api/games/[gameId]/claim` → Redis lock (`CLAIM_LOCK_TTL_SECONDS`) → `checkPattern` against `calledNumbers` + ticket grid → rank/points from `GamePattern.points1st/2nd/3rd` → `Claim` row → Pusher `claim-accepted` → `game-store.addClaimedPattern` → `PatternStatusList` / `Leaderboard`.

**Reconnect**
`GET /api/games/[gameId]/state` (196L, full snapshot) + `GET /api/games/[gameId]/verify-player` → `game-store.hydrateFromServer`.

**End / results**
`POST /api/games/[gameId]/end` (host force-stop) or auto full-house → `results-page-client` → `GET /api/games/[gameId]/claim`; `GET /api/games/history` → `GameHistoryList` / `GameHistoryCard`.

---

## 9. Tests

Vitest (`vitest.config.ts`, `vitest.setup.ts`, jsdom). 26 `TESTS_FILE` edges in the graph. Coverage skews to domain logic and route handlers; `PlayPageClient` (the 526L/cx=30 hotspot) has no direct test.
- Domain: `claim-verifier.test.ts` (fixtures `MOCK_TICKET_GRID`, `ROW_1..3_NUMS`, `CORNER_NUMS`, `ALL_NUMS`)
- Routes: games, history, lookup, start, call-number, join
- Components: 8 (listed §6); docs: `DocsSidebar`, `PatternVisual`, `ThemeToggle`, all three docs pages
- `tests/verify-schema.ts` — schema check script

---

## 10. Non-code assets

- `_bmad/` — BMAD agent/workflow definitions (9 agents, 10 workflow groups)
- `_bmad-output/planning-artifacts/` — `prd.md`, `architecture.md`, `epics.md`, product briefs (incl. manual-number-control, 2026-01-21)
- `_bmad-output/implementation-artifacts/` — 31 story files across epics 1–7, 6 epic retros, `sprint-status.yaml`
- `.agent/workflows/bmad/` — 44 flattened workflow docs
- Config: `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`, `components.json`, `prisma.config.ts`

Excluded from index: `node_modules`, `.next`, `.git`, `.vercel`, `.claude`, `src/generated`.

---

## 11. Observations from the graph

- `PlayPageClient` (526L, cognitive complexity 30) and the claim `POST` handler (270L, cx=18) are the two clear refactor candidates — both concentrate realtime, verification, and UI concerns in one node.
- Dual auth (session vs. player bearer token) is re-implemented inline per route rather than extracted; `verify-player` and `ticket/mark` each parse the header themselves.
- `src/lib` has fan-out 0 — clean leaf layer, no cycles.
- `features → app` (11 calls) is the one inverted boundary: feature components import from app routes/pages.
- Only 1 `SIMILAR_TO` and 185 `SEMANTICALLY_RELATED` edges — low structural duplication overall.

---

## Querying this index

```
search_graph(project="Users-mac-Desktop-femil-tambola", query="claim verification")
trace_path(project=..., function_name="checkPattern", mode="calls")
get_code_snippet(qualified_name="Users-mac-Desktop-femil-tambola.src.features.game.lib.claim-verifier.checkPattern")
get_architecture(project=..., aspects=["all"])
```

Re-index after significant changes: `index_repository(repo_path="/Users/mac/Desktop/femil/tambola", mode="full", persistence=true)`.

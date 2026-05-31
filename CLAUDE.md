# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build
npm run lint     # ESLint
```

## Architecture

**Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4

**Game flow:**
1. Player 1 visits `/`, clicks "Create New Game" → POST `/api/game` → redirected to `/game/[id]`; their `playerId` is saved in `localStorage` as `player_<gameId>`
2. Player 1 shares the URL with Player 2
3. Player 2 opens the link → the game page calls POST `/api/game/[id]` with `action: join` → gets their own `playerId` saved to localStorage
4. Both players poll GET `/api/game/[id]` every 1.5 s for state updates
5. Moves are POST `/api/game/[id]` with `action: move`, `playerId`, and `cell` (0–8)

**Key files:**
- `lib/store.ts` — in-memory `Map<gameId, GameState>` stored on `globalThis` (survives Next.js HMR). **Not suitable for multi-instance/Vercel production** — swap to Redis (e.g. Upstash) for that.
- `lib/game.ts` — win detection and winning-cell lookup
- `app/api/game/route.ts` — POST: create game
- `app/api/game/[id]/route.ts` — GET: state; POST: join or move
- `app/game/[id]/page.tsx` — client component; handles init (restore/join), polling, and moves
- `components/Board.tsx` — 3×3 grid; highlights winning cells; disabled when not your turn

**Player identity:** Each player gets a random UUID stored in `localStorage`. A visitor with no stored ID for a game is treated as a spectator if both slots are taken, or auto-joined as O if the O slot is open.

**Production note:** The in-memory store resets on server restart and doesn't work across multiple instances. To scale, replace `lib/store.ts` with Upstash Redis (`@upstash/redis`) and use the same `getGame`/`setGame`/`createGame` interface.

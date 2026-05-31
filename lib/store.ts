export interface GameState {
  id: string;
  board: ('' | 'X' | 'O')[];
  currentTurn: 'X' | 'O';
  players: { X: string | null; O: string | null };
  winner: 'X' | 'O' | 'draw' | null;
  status: 'waiting' | 'playing' | 'finished';
  createdAt: number;
}

const TTL = 60 * 60 * 24; // 24 hours

// --- Redis (production) ---

async function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.game1_KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.game1_KV_REST_API_TOKEN;
  if (!url || !token) return null;
  const { Redis } = await import('@upstash/redis');
  return new Redis({ url, token });
}

// --- In-memory fallback (local dev) ---

const g = globalThis as typeof globalThis & { __games?: Map<string, GameState> };
if (!g.__games) g.__games = new Map();
const memStore = g.__games;

// --- Public API ---

export async function getGame(id: string): Promise<GameState | undefined> {
  const redis = await getRedis();
  if (redis) return (await redis.get<GameState>(`game:${id}`)) ?? undefined;
  return memStore.get(id);
}

export async function setGame(id: string, state: GameState): Promise<void> {
  const redis = await getRedis();
  if (redis) {
    await redis.set(`game:${id}`, state, { ex: TTL });
  } else {
    memStore.set(id, state);
  }
}

export async function createGame(id: string, player1Id: string): Promise<GameState> {
  const state: GameState = {
    id,
    board: Array(9).fill(''),
    currentTurn: 'X',
    players: { X: player1Id, O: null },
    winner: null,
    status: 'waiting',
    createdAt: Date.now(),
  };
  await setGame(id, state);
  return state;
}

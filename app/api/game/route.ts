import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { createGame } from '@/lib/store';

export async function POST() {
  const gameId = randomUUID().slice(0, 8);
  const playerId = randomUUID();
  await createGame(gameId, playerId);
  return NextResponse.json({ gameId, playerId });
}

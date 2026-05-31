import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getGame, setGame } from '@/lib/store';
import { checkWinner } from '@/lib/game';

type Params = Promise<{ id: string }>;

export async function GET(_req: NextRequest, { params }: { params: Params }) {
  const { id } = await params;
  const game = await getGame(id);
  if (!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 });
  return NextResponse.json(game);
}

export async function POST(req: NextRequest, { params }: { params: Params }) {
  const { id } = await params;
  const game = await getGame(id);
  if (!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 });

  const body = await req.json();
  const { action, playerId, cell } = body;

  if (action === 'join') {
    if (game.players.O) {
      return NextResponse.json({ error: 'Game is full' }, { status: 400 });
    }
    const newPlayerId = randomUUID();
    game.players.O = newPlayerId;
    game.status = 'playing';
    await setGame(id, game);
    return NextResponse.json({ playerId: newPlayerId });
  }

  if (action === 'move') {
    if (game.status !== 'playing') {
      return NextResponse.json({ error: 'Game not active' }, { status: 400 });
    }
    const mark =
      game.players.X === playerId ? 'X' : game.players.O === playerId ? 'O' : null;
    if (!mark) return NextResponse.json({ error: 'Not your game' }, { status: 403 });
    if (mark !== game.currentTurn) {
      return NextResponse.json({ error: 'Not your turn' }, { status: 400 });
    }
    if (cell < 0 || cell > 8 || game.board[cell] !== '') {
      return NextResponse.json({ error: 'Invalid move' }, { status: 400 });
    }

    game.board[cell] = mark;
    const result = checkWinner(game.board);
    if (result) {
      game.winner = result;
      game.status = 'finished';
    } else {
      game.currentTurn = game.currentTurn === 'X' ? 'O' : 'X';
    }
    await setGame(id, game);
    return NextResponse.json(game);
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Board from '@/components/Board';
import type { GameState } from '@/lib/store';

export default function GamePage() {
  const params = useParams();
  const gameId = params.id as string;
  const router = useRouter();

  const [game, setGame] = useState<GameState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [myMark, setMyMark] = useState<'X' | 'O' | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancelRef = useRef(false);

  const fetchGame = useCallback(async (): Promise<GameState | null> => {
    const res = await fetch(`/api/game/${gameId}`);
    if (!res.ok) {
      setError('Game not found');
      return null;
    }
    const data: GameState = await res.json();
    setGame(data);
    return data;
  }, [gameId]);

  // On mount: restore session or join as player 2
  useEffect(() => {
    async function init() {
      const stored = localStorage.getItem(`player_${gameId}`);
      const gameData = await fetchGame();
      if (!gameData) return;

      if (stored) {
        const mark =
          gameData.players.X === stored
            ? 'X'
            : gameData.players.O === stored
              ? 'O'
              : null;
        if (mark) {
          setPlayerId(stored);
          setMyMark(mark);
          return;
        }
      }

      // New visitor — try to join as O
      if (!gameData.players.O) {
        const res = await fetch(`/api/game/${gameId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'join' }),
        });
        if (res.ok) {
          const { playerId: newId } = await res.json();
          localStorage.setItem(`player_${gameId}`, newId);
          setPlayerId(newId);
          setMyMark('O');
          await fetchGame();
        }
      }
      // Otherwise: spectator (no playerId set)
    }
    init();
  }, [gameId, fetchGame]);

  // Polling
  useEffect(() => {
    cancelRef.current = false;
    async function poll() {
      if (cancelRef.current) return;
      await fetchGame();
      if (!cancelRef.current) setTimeout(poll, 1500);
    }
    const t = setTimeout(poll, 1500);
    return () => {
      cancelRef.current = true;
      clearTimeout(t);
    };
  }, [fetchGame]);

  async function makeMove(cell: number) {
    if (!playerId || !game || game.status !== 'playing') return;
    if (myMark !== game.currentTurn) return;
    if (game.board[cell] !== '') return;

    const res = await fetch(`/api/game/${gameId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'move', playerId, cell }),
    });
    if (res.ok) {
      const data: GameState = await res.json();
      setGame(data);
    }
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  if (error) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center p-6 bg-gradient-to-br from-violet-50 via-white to-indigo-100">
        <div className="text-center space-y-4">
          <p className="text-2xl font-semibold text-red-500">Game not found</p>
          <button
            onClick={() => router.push('/')}
            className="text-indigo-600 underline underline-offset-2"
          >
            Back to home
          </button>
        </div>
      </main>
    );
  }

  if (!game) {
    return (
      <main className="flex-1 flex items-center justify-center bg-gradient-to-br from-violet-50 via-white to-indigo-100">
        <p className="text-gray-400 text-lg animate-pulse">Loading…</p>
      </main>
    );
  }

  const isMyTurn = !!myMark && game.currentTurn === myMark && game.status === 'playing';
  const isSpectator = !myMark;

  return (
    <main className="flex-1 flex flex-col items-center justify-center bg-gradient-to-br from-violet-50 via-white to-indigo-100 p-4">
      <div className="w-full max-w-xs space-y-5">

        {/* Header */}
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-indigo-950">Tic-Tac-Toe</h1>
          {myMark && (
            <p className="text-sm text-gray-500">
              You are{' '}
              <span
                className={`font-bold text-base ${myMark === 'X' ? 'text-rose-500' : 'text-sky-500'}`}
              >
                {myMark}
              </span>
            </p>
          )}
          {isSpectator && (
            <p className="text-sm text-gray-400 italic">Spectating</p>
          )}
        </div>

        {/* Status banner */}
        <div className="rounded-xl bg-white/80 backdrop-blur px-4 py-3 shadow-sm text-center">
          {game.status === 'waiting' && (
            <p className="text-gray-600 text-sm">
              Waiting for opponent to join…
            </p>
          )}
          {game.status === 'playing' && (
            <>
              {isMyTurn ? (
                <p className="font-semibold text-indigo-700">Your turn!</p>
              ) : (
                <p className="text-gray-600 text-sm">
                  Waiting for{' '}
                  <span
                    className={`font-semibold ${game.currentTurn === 'X' ? 'text-rose-500' : 'text-sky-500'}`}
                  >
                    {game.currentTurn}
                  </span>{' '}
                  to move…
                </p>
              )}
            </>
          )}
          {game.status === 'finished' && (
            <p className="font-bold text-lg">
              {game.winner === 'draw' ? (
                <span className="text-gray-700">Draw!</span>
              ) : game.winner === myMark ? (
                <span className="text-emerald-600">You won! 🎉</span>
              ) : isSpectator ? (
                <span className="text-gray-700">{game.winner} wins!</span>
              ) : (
                <span className="text-red-500">You lost!</span>
              )}
            </p>
          )}
        </div>

        {/* Board */}
        <Board
          board={game.board}
          onCellClick={makeMove}
          disabled={!isMyTurn}
          winner={game.winner}
        />

        {/* Share link */}
        {game.status !== 'finished' && (
          <div className="space-y-1.5">
            <p className="text-xs text-gray-400 text-center">
              Share with your opponent:
            </p>
            <button
              onClick={copyLink}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 active:scale-95 text-indigo-700 text-sm font-medium transition-all"
            >
              {copied ? '✓ Link copied!' : '🔗 Copy game link'}
            </button>
          </div>
        )}

        {/* Play again */}
        {game.status === 'finished' && (
          <button
            onClick={() => router.push('/')}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-semibold rounded-xl transition-all shadow-md"
          >
            Play Again
          </button>
        )}
      </div>
    </main>
  );
}

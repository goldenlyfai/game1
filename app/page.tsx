'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function createGame() {
    setLoading(true);
    try {
      const res = await fetch('/api/game', { method: 'POST' });
      const { gameId, playerId } = await res.json();
      localStorage.setItem(`player_${gameId}`, playerId);
      router.push(`/game/${gameId}`);
    } catch {
      setLoading(false);
    }
  }

  return (
    <main className="flex-1 flex flex-col items-center justify-center bg-gradient-to-br from-violet-50 via-white to-indigo-100 p-6">
      <div className="text-center space-y-8">
        <div className="space-y-3">
          <div className="text-7xl">⭕❌</div>
          <h1 className="text-5xl font-bold text-indigo-950 tracking-tight">
            Tic-Tac-Toe
          </h1>
          <p className="text-lg text-indigo-500">
            Play with a friend — anywhere, any device
          </p>
        </div>

        <button
          onClick={createGame}
          disabled={loading}
          className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-semibold px-10 py-4 rounded-2xl text-xl shadow-lg transition-all hover:shadow-xl disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? 'Creating game…' : 'Create New Game'}
        </button>

        <p className="text-sm text-gray-400 max-w-xs mx-auto">
          You&apos;ll get a shareable link to send your opponent
        </p>
      </div>
    </main>
  );
}

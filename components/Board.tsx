'use client';

import { getWinningCells } from '@/lib/game';

interface BoardProps {
  board: ('' | 'X' | 'O')[];
  onCellClick: (index: number) => void;
  disabled: boolean;
  winner: 'X' | 'O' | 'draw' | null;
}

export default function Board({ board, onCellClick, disabled, winner }: BoardProps) {
  const winningCells =
    winner && winner !== 'draw' ? getWinningCells(board) : [];

  return (
    <div className="grid grid-cols-3 gap-3 w-full">
      {board.map((cell, i) => {
        const isWinning = winningCells.includes(i);
        const canClick = cell === '' && !disabled;

        return (
          <button
            key={i}
            onClick={() => onCellClick(i)}
            disabled={!canClick}
            aria-label={cell || `Cell ${i + 1}`}
            className={[
              'aspect-square rounded-2xl text-5xl font-bold transition-all duration-150 select-none',
              isWinning
                ? 'bg-emerald-100 ring-2 ring-emerald-400 shadow-md'
                : 'bg-white shadow-sm',
              canClick
                ? 'hover:bg-indigo-50 hover:shadow-md active:scale-95 cursor-pointer'
                : 'cursor-default',
              cell === 'X' ? 'text-rose-500' : 'text-sky-500',
            ].join(' ')}
          >
            {cell}
          </button>
        );
      })}
    </div>
  );
}

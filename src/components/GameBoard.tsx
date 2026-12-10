import React from 'react';
import { motion } from 'framer-motion';
import { Star, Flag } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { QuestionLevel } from '../types/game';
import { sound } from '../utils/sound';
import { Scoreboard } from './Scoreboard';

interface GameBoardProps {
  onTriggerFinal: () => void;
}

const LevelIndicator: React.FC<{ level: QuestionLevel; used: boolean }> = ({
  level,
  used,
}) => {
  if (level === 'Spesial') {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
          used ? 'bg-zinc-200 text-zinc-400' : 'bg-[#FFE8EB] text-[#FF1A33]'
        }`}
      >
        <Star className="w-3.5 h-3.5 fill-current" />
        Spesial
      </span>
    );
  }

  const count = level === 'Mudah' ? 1 : level === 'Sedang' ? 2 : 3;
  return (
    <div className="flex items-center gap-1" title={level}>
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={`w-2 h-2 rounded-full ${
            used ? 'bg-zinc-300' : 'bg-[#121214]/40 group-hover:bg-[#FF1A33]'
          } transition-colors`}
        />
      ))}
    </div>
  );
};

export const GameBoard: React.FC<GameBoardProps> = ({ onTriggerFinal }) => {
  const { categories, openQuestion, hostPanelVisible } = useGameStore();

  const maxRows = Math.max(1, ...categories.map((c) => c.questions.length));
  const totalTiles = categories.reduce((acc, c) => acc + c.questions.length, 0);
  const usedTiles = categories.reduce(
    (acc, c) => acc + c.questions.filter((q) => q.used).length,
    0
  );
  const allDone = totalTiles > 0 && usedTiles === totalTiles;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] justify-between bg-white">
      {/* Main Grid */}
      <div className="flex-1 px-4 sm:px-6 pt-4 pb-2 flex flex-col min-h-0 max-w-7xl w-full mx-auto">
        {allDone && (
          <div className="mb-3 rounded-2xl bg-[#FFE8EB] border border-[#FF1A33]/30 px-5 py-3 flex items-center justify-between">
            <span className="font-extrabold text-sm sm:text-base text-[#121214]">
              Semua kotak soal telah dimainkan!
            </span>
            <button
              onClick={onTriggerFinal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FF1A33] hover:bg-[#D90E26] text-white font-bold text-sm transition shadow-xs"
            >
              <Flag className="w-4 h-4" />
              Lanjut ke Final Jeopardy
            </button>
          </div>
        )}

        <div
          className="grid gap-3 flex-1 min-h-0"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, categories.length)}, minmax(0, 1fr))`,
            gridTemplateRows: `auto repeat(${maxRows}, minmax(0, 1fr))`,
          }}
        >
          {/* Category Headers */}
          {categories.map((cat) => (
            <div
              key={cat.name}
              className="rounded-2xl bg-[#121214] text-white px-3 py-3 flex items-center justify-center text-center shadow-xs"
            >
              <h2 className="font-extrabold text-sm sm:text-base lg:text-lg leading-tight line-clamp-2">
                {cat.name}
              </h2>
            </div>
          ))}

          {/* Question Tiles */}
          {Array.from({ length: maxRows }).map((_, rowIdx) =>
            categories.map((cat, colIdx) => {
              const q = cat.questions[rowIdx];
              if (!q) {
                return (
                  <div
                    key={`empty-${colIdx}-${rowIdx}`}
                    className="rounded-2xl bg-[#F5F5F7]/50 border border-zinc-100"
                  />
                );
              }

              return (
                <motion.button
                  key={q.id}
                  disabled={q.used}
                  whileHover={!q.used ? { scale: 1.02, y: -2 } : undefined}
                  whileTap={!q.used ? { scale: 0.98 } : undefined}
                  transition={{ duration: 0.18 }}
                  onClick={() => {
                    sound.unlock();
                    if (q.isDailyDouble) {
                      sound.playDailyDouble();
                    } else {
                      sound.playTileSelect();
                    }
                    openQuestion(colIdx, q.id);
                  }}
                  className={`group relative rounded-2xl border flex flex-col items-center justify-center gap-1.5 p-2 transition select-none ${
                    q.used
                      ? 'bg-[#F5F5F7] border-zinc-200/60 cursor-default opacity-55'
                      : 'bg-white border-zinc-200 hover:border-[#FF1A33] hover:shadow-lg shadow-xs cursor-pointer'
                  }`}
                >
                  <span
                    className={`font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight tabular-nums ${
                      q.used
                        ? 'text-zinc-400'
                        : q.level === 'Spesial'
                        ? 'text-[#FF1A33]'
                        : 'text-[#121214] group-hover:text-[#FF1A33]'
                    } transition-colors`}
                  >
                    {q.poin}
                  </span>
                  <LevelIndicator level={q.level} used={q.used} />
                </motion.button>
              );
            })
          )}
        </div>

        {/* Optional Host Info Bar */}
        {hostPanelVisible && (
          <div className="mt-2 rounded-xl bg-[#F5F5F7] border border-zinc-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600">
            <span className="font-bold text-[#121214]">
              Panel Host — Terpakai: {usedTiles}/{totalTiles} kotak
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <span><kbd className="px-1.5 py-0.5 rounded bg-white border border-zinc-300 font-bold">Spasi</kbd> Timer</span>
              <span><kbd className="px-1.5 py-0.5 rounded bg-white border border-zinc-300 font-bold">R</kbd> Reveal</span>
              <span><kbd className="px-1.5 py-0.5 rounded bg-white border border-zinc-300 font-bold">B/S</kbd> Benar/Salah</span>
              <span><kbd className="px-1.5 py-0.5 rounded bg-white border border-zinc-300 font-bold">N</kbd> Lanjut</span>
              <span><kbd className="px-1.5 py-0.5 rounded bg-white border border-zinc-300 font-bold">Z</kbd> Undo</span>
              <span><kbd className="px-1.5 py-0.5 rounded bg-white border border-zinc-300 font-bold">H</kbd> Sembunyikan</span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Scoreboard */}
      <Scoreboard />
    </div>
  );
};

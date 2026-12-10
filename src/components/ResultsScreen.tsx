import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import { Trophy, Download, RotateCcw, Settings2 } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { exportResultsToCsv } from '../utils/export';
import { sound } from '../utils/sound';

export const ResultsScreen: React.FC = () => {
  const { teams, history, replaySameBoard, resetToSetup } = useGameStore();

  const sorted = [...teams].sort((a, b) => b.score - a.score);
  const topScore = sorted[0]?.score ?? 0;
  const winners = sorted.filter((t) => t.score === topScore);

  useEffect(() => {
    sound.playWinnerFanfare();
    const fire = () => {
      confetti({
        particleCount: 80,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#FF1A33', '#121214', '#2563EB', '#16A34A', '#F59E0B'],
      });
    };
    fire();
    const t = window.setTimeout(fire, 650);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Winner Hero */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="rounded-3xl bg-[#121214] text-white p-8 sm:p-10 text-center shadow-xl relative overflow-hidden"
      >
        <div className="w-16 h-16 rounded-2xl bg-[#FF1A33] text-white flex items-center justify-center mx-auto mb-4 shadow-lg">
          <Trophy className="w-8 h-8" />
        </div>
        <span className="text-xs font-extrabold uppercase tracking-widest text-[#FF1A33]">
          Pemenang SOSMIN
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold mt-2 tracking-tight">
          {winners.map((w) => w.name).join(' & ')}
        </h1>
        <p className="text-zinc-300 text-lg font-bold mt-2">
          Skor Akhir: {topScore.toLocaleString('id-ID')} Poin
        </p>
      </motion.div>

      {/* Full Rankings */}
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#121214]">Peringkat Akhir</h2>
        {sorted.map((team, idx) => (
          <motion.div
            key={team.id}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.08 }}
            className={`rounded-2xl border p-4 sm:p-5 flex items-center justify-between ${
              idx === 0
                ? 'border-[#FF1A33] bg-[#FFE8EB]/40'
                : 'border-zinc-200 bg-white'
            }`}
          >
            <div className="flex items-center gap-4">
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-lg ${
                  idx === 0
                    ? 'bg-[#FF1A33] text-white'
                    : 'bg-[#F5F5F7] text-[#121214]'
                }`}
              >
                #{idx + 1}
              </span>
              <div className="flex items-center gap-2.5">
                <span
                  className="w-3.5 h-3.5 rounded-full"
                  style={{ backgroundColor: team.color }}
                />
                <span className="font-extrabold text-lg text-[#121214]">
                  {team.name}
                </span>
              </div>
            </div>

            <span className="text-2xl font-extrabold tabular-nums text-[#121214]">
              {team.score.toLocaleString('id-ID')}
            </span>
          </motion.div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          onClick={() => exportResultsToCsv(teams, history)}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FF1A33] hover:bg-[#D90E26] text-white font-extrabold text-sm shadow-md transition"
        >
          <Download className="w-4 h-4" />
          Ekspor Hasil (CSV)
        </button>

        <button
          onClick={replaySameBoard}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#121214] hover:bg-zinc-800 text-white font-bold text-sm transition"
        >
          <RotateCcw className="w-4 h-4" />
          Main Lagi (Soal Sama)
        </button>

        <button
          onClick={resetToSetup}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#F5F5F7] hover:bg-zinc-200 text-[#121214] font-bold text-sm transition"
        >
          <Settings2 className="w-4 h-4" />
          Setup Soal Baru
        </button>
      </div>
    </div>
  );
};

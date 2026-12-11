import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Pencil, Plus, Minus, Check, X } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

const AnimatedNumber: React.FC<{ value: number }> = ({ value }) => {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    if (start === end) return;

    const duration = 350;
    const startTime = performance.now();

    let rafId = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = end;
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  return <span>{display.toLocaleString('id-ID')}</span>;
};

export const Scoreboard: React.FC = () => {
  const { teams, currentTurnIndex, adjustScoreManual } = useGameStore();
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [deltaInput, setDeltaInput] = useState<string>('');

  const handleSaveManual = (teamId: string) => {
    const val = Number(deltaInput);
    if (!Number.isNaN(val) && val !== 0) {
      adjustScoreManual(teamId, val, 'Koreksi skor manual');
    }
    setEditingTeamId(null);
    setDeltaInput('');
  };

  const cols = teams.length > 5 ? 5 : Math.max(1, teams.length);
  const compact = teams.length > 5;

  return (
    <div className="w-full px-4 sm:px-6 pb-4 pt-2">
      <div
        className="grid gap-2.5 max-w-7xl mx-auto"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        }}
      >
        {teams.map((team, idx) => {
          const isTurn = idx === currentTurnIndex;
          const isEditing = editingTeamId === team.id;

          return (
            <motion.div
              key={team.id}
              layout
              className={`relative rounded-2xl bg-white border transition shadow-xs ${
                compact ? 'px-3 py-2.5' : 'px-4 py-3.5'
              } ${
                isTurn
                  ? 'ring-3 ring-[#FF1A33] border-[#FF1A33] shadow-md'
                  : 'border-zinc-200'
              }`}
            >
              {isTurn && (
                <span className="absolute -top-2.5 left-4 px-2.5 py-0.5 rounded-full bg-[#FF1A33] text-white text-[11px] font-extrabold uppercase tracking-wider shadow-xs">
                  Giliran
                </span>
              )}

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-extrabold text-sm shrink-0"
                    style={{ backgroundColor: team.color }}
                  >
                    {idx + 1}
                  </div>
                  <span className="font-bold text-sm sm:text-base text-[#121214] truncate">
                    {team.name}
                  </span>
                </div>

                <button
                  onClick={() => {
                    setEditingTeamId(isEditing ? null : team.id);
                    setDeltaInput('');
                  }}
                  title="Koreksi skor manual"
                  className="p-1 rounded-lg text-zinc-400 hover:text-[#121214] hover:bg-[#F5F5F7] transition shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>

              <div
                className={`${compact ? 'mt-1 text-xl sm:text-2xl' : 'mt-2 text-2xl sm:text-3xl'} font-extrabold tracking-tight tabular-nums ${
                  team.score < 0 ? 'text-[#FF1A33]' : 'text-[#121214]'
                }`}
              >
                <AnimatedNumber value={team.score} />
              </div>

              {isEditing && (
                <div className="mt-2 pt-2 border-t border-zinc-200 flex items-center gap-1.5">
                  <button
                    onClick={() => adjustScoreManual(team.id, -100)}
                    className="p-1 rounded-lg bg-[#FFE8EB] text-[#FF1A33] hover:bg-[#FF1A33] hover:text-white transition"
                    title="-100"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => adjustScoreManual(team.id, 100)}
                    className="p-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white transition"
                    title="+100"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    placeholder="+/-"
                    value={deltaInput}
                    onChange={(e) => setDeltaInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveManual(team.id);
                    }}
                    className="w-16 rounded-lg border border-zinc-300 px-2 py-0.5 text-xs font-bold focus:outline-none focus:border-[#FF1A33]"
                  />
                  <button
                    onClick={() => handleSaveManual(team.id)}
                    className="p-1 rounded-lg bg-[#121214] text-white"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setEditingTeamId(null)}
                    className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

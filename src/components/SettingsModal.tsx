import React from 'react';
import { X, Volume2 } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { DEFAULT_SETTINGS, QuestionLevel } from '../types/game';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const LEVELS: QuestionLevel[] = ['Mudah', 'Sedang', 'Sulit', 'Spesial'];

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose }) => {
  const { settings, setSettings, volume, setVolume } = useGameStore();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-zinc-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200">
          <h2 className="text-lg font-extrabold text-[#121214]">Pengaturan Permainan</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-500 hover:bg-[#F5F5F7] hover:text-[#121214]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Points & Timers per level */}
          <div>
            <h3 className="text-sm font-bold text-[#121214] mb-3">
              Poin & Durasi Timer per Level
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LEVELS.map((lvl) => (
                <div
                  key={lvl}
                  className="p-3 rounded-xl bg-[#F5F5F7] border border-zinc-200/70 space-y-2"
                >
                  <div className="font-bold text-sm text-[#121214] flex items-center justify-between">
                    <span>{lvl}</span>
                    {lvl === 'Spesial' && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FFE8EB] text-[#FF1A33]">
                        Risiko Minus
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-xs text-zinc-600">
                      Poin
                      <input
                        type="number"
                        min={50}
                        step={50}
                        value={settings.points[lvl]}
                        onChange={(e) =>
                          setSettings({
                            points: {
                              ...settings.points,
                              [lvl]: Math.max(50, Number(e.target.value) || 0),
                            },
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm font-bold text-[#121214] focus:outline-none focus:border-[#FF1A33]"
                      />
                    </label>
                    <label className="text-xs text-zinc-600">
                      Timer (detik)
                      <input
                        type="number"
                        min={5}
                        max={180}
                        step={5}
                        value={settings.timers[lvl]}
                        onChange={(e) =>
                          setSettings({
                            timers: {
                              ...settings.timers,
                              [lvl]: Math.max(5, Number(e.target.value) || 10),
                            },
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm font-bold text-[#121214] focus:outline-none focus:border-[#FF1A33]"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Special Penalty & Daily Double & Final Timer */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block p-3 rounded-xl bg-[#F5F5F7] border border-zinc-200/70 text-xs text-zinc-600">
              <span className="font-bold text-[#121214] block mb-1">Minus Level Spesial</span>
              <input
                type="number"
                min={0}
                step={50}
                value={settings.specialPenalty}
                onChange={(e) =>
                  setSettings({ specialPenalty: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm font-bold text-[#121214] focus:outline-none focus:border-[#FF1A33]"
              />
            </label>

            <label className="block p-3 rounded-xl bg-[#F5F5F7] border border-zinc-200/70 text-xs text-zinc-600">
              <span className="font-bold text-[#121214] block mb-1">Jumlah Daily Double</span>
              <select
                value={settings.dailyDoubleCount}
                onChange={(e) => setSettings({ dailyDoubleCount: Number(e.target.value) })}
                className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm font-bold text-[#121214] focus:outline-none focus:border-[#FF1A33]"
              >
                <option value={0}>0 (Nonaktif)</option>
                <option value={1}>1 Kotak (Default)</option>
                <option value={2}>2 Kotak</option>
                <option value={3}>3 Kotak</option>
              </select>
            </label>

            <label className="block p-3 rounded-xl bg-[#F5F5F7] border border-zinc-200/70 text-xs text-zinc-600">
              <span className="font-bold text-[#121214] block mb-1">Timer Final (detik)</span>
              <input
                type="number"
                min={15}
                max={300}
                step={5}
                value={settings.finalTimerSeconds}
                onChange={(e) =>
                  setSettings({ finalTimerSeconds: Math.max(15, Number(e.target.value) || 60) })
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm font-bold text-[#121214] focus:outline-none focus:border-[#FF1A33]"
              />
            </label>
          </div>

          {/* Volume */}
          <div className="p-4 rounded-xl bg-[#F5F5F7] border border-zinc-200/70">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-[#121214] flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-[#FF1A33]" /> Volume Efek Suara
              </span>
              <span className="text-xs font-bold text-zinc-600">
                {Math.round(volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-full accent-[#FF1A33]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-200 bg-zinc-50">
          <button
            onClick={() => setSettings(DEFAULT_SETTINGS)}
            className="text-xs font-bold text-zinc-600 hover:text-[#FF1A33] transition"
          >
            Reset ke Default
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#FF1A33] text-white font-bold text-sm hover:bg-[#D90E26] transition"
          >
            Simpan & Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

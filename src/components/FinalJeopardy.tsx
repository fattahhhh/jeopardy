import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Flag,
  Play,
  Pause,
  Check,
  X,
  ArrowRight,
  Clock,
  Eye,
  SkipForward,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { resolveQuestionImage } from '../utils/image';
import { sound } from '../utils/sound';

export const FinalJeopardy: React.FC = () => {
  const {
    teams,
    finalQuestion,
    settings,
    uploadedImages,
    setFinalQuestion,
    applyFinalResult,
    goToResults,
  } = useGameStore();

  // Manual Final Question state if none was in CSV/Excel
  const [manualCat, setManualCat] = useState('');
  const [manualQ, setManualQ] = useState('');
  const [manualA, setManualA] = useState('');

  const [phase, setPhase] = useState<'wagers' | 'question' | 'grading'>('wagers');
  const [wagers, setWagers] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    teams.forEach((t) => {
      init[t.id] = 0;
    });
    return init;
  });

  const [timeLeft, setTimeLeft] = useState<number>(settings.finalTimerSeconds);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [revealedAnswer, setRevealedAnswer] = useState<boolean>(false);

  // Order teams from lowest score to highest score for grading
  const gradingOrder = useMemo(
    () => [...teams].sort((a, b) => a.score - b.score),
    // Freeze order when entering grading so live score updates don't reorder mid-grading
    [phase === 'grading']
  );
  const [gradedIds, setGradedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (phase !== 'question' || !timerRunning) return;
    if (timeLeft <= 0) {
      setTimerRunning(false);
      sound.stopFinalMusic();
      sound.playTimeUp();
      return;
    }

    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev - 1;
        if (next > 0 && next <= 5) {
          sound.playTick(true);
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [phase, timerRunning, timeLeft]);

  useEffect(() => {
    return () => {
      sound.stopFinalMusic();
    };
  }, []);

  // If no Final Question in file, offer manual entry or skip to Results
  if (!finalQuestion) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFE8EB] text-[#FF1A33] flex items-center justify-center">
              <Flag className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#121214]">
                Soal Final Jeopardy Tidak Ditemukan
              </h1>
              <p className="text-sm text-zinc-600">
                File soal tidak memiliki baris Final. Anda dapat mengetik soal Final secara manual atau langsung menuju Layar Hasil.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <label className="block text-xs font-bold text-zinc-700">
              Kategori Final
              <input
                type="text"
                value={manualCat}
                onChange={(e) => setManualCat(e.target.value)}
                placeholder="Contoh: Administrasi Perkantoran"
                className="mt-1 w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#FF1A33]"
              />
            </label>
            <label className="block text-xs font-bold text-zinc-700">
              Pertanyaan Final
              <textarea
                rows={3}
                value={manualQ}
                onChange={(e) => setManualQ(e.target.value)}
                placeholder="Tulis pertanyaan Final Jeopardy..."
                className="mt-1 w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#FF1A33]"
              />
            </label>
            <label className="block text-xs font-bold text-zinc-700">
              Jawaban Benar
              <input
                type="text"
                value={manualA}
                onChange={(e) => setManualA(e.target.value)}
                placeholder="Tulis kunci jawaban..."
                className="mt-1 w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:border-[#FF1A33]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              onClick={goToResults}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#F5F5F7] hover:bg-zinc-200 text-sm font-bold text-[#121214] transition"
            >
              <SkipForward className="w-4 h-4" />
              Lewati ke Layar Hasil
            </button>
            <button
              disabled={!manualCat.trim() || !manualQ.trim() || !manualA.trim()}
              onClick={() =>
                setFinalQuestion({
                  kategori: manualCat.trim(),
                  pertanyaan: manualQ.trim(),
                  jawaban: manualA.trim(),
                  catatanHost: '',
                })
              }
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-[#FF1A33] hover:bg-[#D90E26] disabled:bg-zinc-300 text-white font-extrabold text-sm transition"
            >
              Gunakan Soal Ini
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const allGraded = teams.every((t) => gradedIds[t.id]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#FFE8EB] text-[#FF1A33] text-xs font-extrabold uppercase tracking-wider">
          <Flag className="w-3.5 h-3.5" />
          Final Jeopardy
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#121214]">
          Kategori: {finalQuestion.kategori}
        </h1>
      </div>

      {/* Phase 1: Wagers */}
      {phase === 'wagers' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-sm space-y-6"
        >
          <p className="text-center text-zinc-600 text-sm sm:text-base">
            Setiap tim menentukan taruhan (maksimal sebesar skor masing-masing). Tim berskor 0 atau negatif tetap ikut dengan taruhan 0.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {teams.map((t) => {
              const maxW = Math.max(0, t.score);
              const val = wagers[t.id] ?? 0;
              return (
                <div
                  key={t.id}
                  className="p-4 rounded-2xl bg-[#F5F5F7] border border-zinc-200/80 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: t.color }}
                      />
                      <span className="font-extrabold text-[#121214]">{t.name}</span>
                    </div>
                    <span className="text-xs text-zinc-500">
                      Skor saat ini: <strong>{t.score.toLocaleString('id-ID')}</strong> (Maks: {maxW})
                    </span>
                  </div>

                  <input
                    type="number"
                    min={0}
                    max={maxW}
                    step={50}
                    disabled={maxW === 0}
                    value={maxW === 0 ? 0 : val}
                    onChange={(e) => {
                      const raw = Number(e.target.value) || 0;
                      setWagers((prev) => ({
                        ...prev,
                        [t.id]: Math.max(0, Math.min(maxW, raw)),
                      }));
                    }}
                    className="w-28 text-right rounded-xl border border-zinc-300 bg-white px-3 py-2 font-extrabold text-base text-[#121214] disabled:bg-zinc-200 focus:outline-none focus:border-[#FF1A33]"
                  />
                </div>
              );
            })}
          </div>

          <div className="flex justify-center pt-2">
            <button
              onClick={() => {
                setPhase('question');
                setTimeLeft(settings.finalTimerSeconds);
                setTimerRunning(true);
                sound.playFinalMusic();
              }}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#FF1A33] hover:bg-[#D90E26] text-white font-extrabold text-base shadow-md transition"
            >
              Tampilkan Soal Final & Mulai Timer
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </motion.div>
      )}

      {/* Phase 2: Question & Timer */}
      {phase === 'question' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-3xl border border-zinc-200 bg-white p-8 sm:p-12 shadow-sm text-center space-y-8"
        >
          {(() => {
            const finalImg = resolveQuestionImage(finalQuestion.gambar, uploadedImages);
            return finalImg ? (
              <img
                src={finalImg}
                alt="Gambar Final Jeopardy"
                className="max-h-[36vh] w-auto mx-auto rounded-2xl border border-zinc-200 shadow-sm object-contain bg-[#F5F5F7]"
              />
            ) : null;
          })()}

          <p className="text-4xl sm:text-5xl font-bold leading-tight text-[#121214]">
            {finalQuestion.pertanyaan}
          </p>

          <div className="space-y-2 max-w-2xl mx-auto">
            <div className="flex items-center justify-between text-sm font-extrabold">
              <span className="flex items-center gap-1.5 text-zinc-500">
                <Clock className="w-4 h-4" /> Waktu Menulis Jawaban
              </span>
              <span
                className={`text-2xl tabular-nums ${
                  timeLeft <= 5 ? 'text-[#FF1A33] animate-pulse' : 'text-[#121214]'
                }`}
              >
                {timeLeft} detik
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-[#F5F5F7] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FF1A33] transition-all duration-1000 ease-linear"
                style={{
                  width: `${Math.max(0, (timeLeft / settings.finalTimerSeconds) * 100)}%`,
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => {
                const next = !timerRunning;
                setTimerRunning(next);
                if (next) sound.playFinalMusic();
                else sound.stopFinalMusic();
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#F5F5F7] hover:bg-zinc-200 font-bold text-sm text-[#121214]"
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {timerRunning ? 'Jeda Timer' : 'Lanjutkan Timer'}
            </button>

            <button
              onClick={() => {
                setTimerRunning(false);
                sound.stopFinalMusic();
                setPhase('grading');
              }}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#FF1A33] hover:bg-[#D90E26] text-white font-extrabold text-base shadow-md"
            >
              Buka & Nilai Jawaban Tim
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </motion.div>
      )}

      {/* Phase 3: Grading from lowest score to highest */}
      {phase === 'grading' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="rounded-2xl bg-[#F5F5F7] border border-zinc-200 p-5 text-center space-y-2">
            {!revealedAnswer ? (
              <button
                onClick={() => setRevealedAnswer(true)}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#121214] text-white font-bold text-sm"
              >
                <Eye className="w-4 h-4" /> Tampilkan Kunci Jawaban Final
              </button>
            ) : (
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF1A33]">
                  Kunci Jawaban Final
                </span>
                <p className="text-2xl font-extrabold text-[#121214] mt-1">
                  {finalQuestion.jawaban}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {gradingOrder.map((t) => {
              const currentTeam = teams.find((x) => x.id === t.id) ?? t;
              const teamWager = Math.max(0, t.score) === 0 ? 0 : wagers[t.id] ?? 0;
              const isGraded = gradedIds[t.id];

              return (
                <div
                  key={t.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-4 h-10 rounded-full"
                      style={{ backgroundColor: currentTeam.color }}
                    />
                    <div>
                      <h3 className="font-extrabold text-lg text-[#121214]">
                        {currentTeam.name}
                      </h3>
                      <p className="text-xs text-zinc-500">
                        Taruhan: <strong>{teamWager.toLocaleString('id-ID')}</strong> • Skor:{' '}
                        <strong className="text-[#121214] text-sm">
                          {currentTeam.score.toLocaleString('id-ID')}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {isGraded ? (
                    <span className="px-4 py-1.5 rounded-full bg-[#F5F5F7] text-xs font-bold text-zinc-600">
                      Sudah Dinilai
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          sound.playWrong();
                          applyFinalResult(t.id, teamWager, false);
                          setGradedIds((prev) => ({ ...prev, [t.id]: true }));
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFE8EB] hover:bg-[#FF1A33] text-[#FF1A33] hover:text-white font-bold text-sm transition"
                      >
                        <X className="w-4 h-4" /> Salah (-{teamWager})
                      </button>
                      <button
                        onClick={() => {
                          sound.playCorrect();
                          applyFinalResult(t.id, teamWager, true);
                          setGradedIds((prev) => ({ ...prev, [t.id]: true }));
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition"
                      >
                        <Check className="w-4 h-4" /> Benar (+{teamWager})
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-center pt-2">
            <button
              onClick={goToResults}
              className={`inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl font-extrabold text-base shadow-md transition ${
                allGraded
                  ? 'bg-[#FF1A33] hover:bg-[#D90E26] text-white'
                  : 'bg-[#121214] hover:bg-zinc-800 text-white'
              }`}
            >
              Lihat Peringkat Akhir
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
};

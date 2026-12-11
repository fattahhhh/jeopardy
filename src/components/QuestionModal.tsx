import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  Eye,
  Check,
  X,
  ArrowRight,
  Sparkles,
  Zap,
  Clock,
  MessageSquareText,
  Image as ImageIcon,
  ZoomIn,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { resolveQuestionImage } from '../utils/image';
import { sound } from '../utils/sound';

export const QuestionModal: React.FC = () => {
  const {
    categories,
    teams,
    currentTurnIndex,
    settings,
    activeQuestion,
    hostPanelVisible,
    uploadedImages,
    applyQuestionResult,
    finishQuestionAndAdvanceTurn,
  } = useGameStore();

  const question = useMemo(() => {
    if (!activeQuestion) return null;
    const cat = categories[activeQuestion.categoryIndex];
    return cat?.questions.find((q) => q.id === activeQuestion.questionId) ?? null;
  }, [activeQuestion, categories]);

  const isCaseStudy = Boolean(
    question?.isCaseStudy ||
      question?.kategori.toLowerCase().includes('studi kasus') ||
      question?.kategori.toLowerCase().includes('case study')
  );

  const maxBoardPoints = useMemo(() => {
    let max = 500;
    categories.forEach((c) =>
      c.questions.forEach((q) => {
        if (q.poin > max) max = q.poin;
      })
    );
    return max;
  }, [categories]);

  const turnTeam = teams[currentTurnIndex];

  const [phase, setPhase] = useState<'wager' | 'question' | 'steal_pick' | 'done'>('question');
  const [wager, setWager] = useState<number>(100);
  const [answeringTeamId, setAnsweringTeamId] = useState<string>(turnTeam?.id ?? '');
  const [attemptedTeamIds, setAttemptedTeamIds] = useState<string[]>([]);
  const [isSteal, setIsSteal] = useState<boolean>(false);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [participantAnswer, setParticipantAnswer] = useState<string>('');
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number | null>(null);
  const [zoomedImage, setZoomedImage] = useState<boolean>(false);

  const imageSrc = resolveQuestionImage(question?.gambar, uploadedImages);
  const options = question?.options && question.options.length >= 2 ? question.options : null;
  const optionLetters = ['A', 'B', 'C', 'D', 'E'];

  const isOptionCorrect = (idx: number, optText: string) => {
    if (!question) return false;
    const ans = question.jawaban.trim().toLowerCase();
    const letter = optionLetters[idx]?.toLowerCase() ?? '';
    return (
      ans === letter ||
      ans.startsWith(`${letter}.`) ||
      ans.startsWith(`${letter})`) ||
      ans === optText.trim().toLowerCase() ||
      ans.includes(optText.trim().toLowerCase())
    );
  };

  const defaultDuration = question ? settings.timers[question.level] : 30;
  const [timeLeft, setTimeLeft] = useState<number>(defaultDuration);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Reset modal state whenever a new question opens
  useEffect(() => {
    if (!question || !turnTeam) return;
    setPhase(question.isDailyDouble ? 'wager' : 'question');
    setWager(100);
    setAnsweringTeamId(turnTeam.id);
    setAttemptedTeamIds([]);
    setIsSteal(false);
    setRevealed(false);
    setParticipantAnswer('');
    setSelectedOptionIdx(null);
    const dur = settings.timers[question.level];
    setTimeLeft(dur);
    setTimerRunning(!question.isDailyDouble);
  }, [question?.id]);

  // Countdown timer
  useEffect(() => {
    if (!timerRunning || phase !== 'question') return;
    if (timeLeft <= 0) {
      setTimerRunning(false);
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
  }, [timerRunning, phase, timeLeft]);

  const handleCorrect = useCallback(() => {
    if (!question || phase !== 'question') return;
    setTimerRunning(false);
    sound.playCorrect();
    const chosenOptionNote =
      options && selectedOptionIdx !== null
        ? `Pilihan: ${optionLetters[selectedOptionIdx]}. ${options[selectedOptionIdx]}`
        : undefined;
    applyQuestionResult({
      teamId: answeringTeamId,
      question,
      isCorrect: true,
      isSteal,
      wager: question.isDailyDouble ? wager : undefined,
      participantAnswer: isCaseStudy ? participantAnswer : chosenOptionNote,
    });
    setRevealed(true);
    setPhase('done');
  }, [question, phase, answeringTeamId, isSteal, wager, isCaseStudy, participantAnswer, options, selectedOptionIdx, applyQuestionResult]);

  const handleWrong = useCallback(() => {
    if (!question || phase !== 'question') return;
    setTimerRunning(false);
    sound.playWrong();
    const chosenOptionNote =
      options && selectedOptionIdx !== null
        ? `Pilihan: ${optionLetters[selectedOptionIdx]}. ${options[selectedOptionIdx]}`
        : undefined;
    applyQuestionResult({
      teamId: answeringTeamId,
      question,
      isCorrect: false,
      isSteal,
      wager: question.isDailyDouble ? wager : undefined,
      participantAnswer: isCaseStudy ? participantAnswer : chosenOptionNote,
    });

    if (question.isDailyDouble) {
      setRevealed(true);
      setPhase('done');
      return;
    }

    const nextAttempted = [...attemptedTeamIds, answeringTeamId];
    setAttemptedTeamIds(nextAttempted);
    const remainingTeams = teams.filter((t) => !nextAttempted.includes(t.id));

    if (remainingTeams.length > 0) {
      setPhase('steal_pick');
    } else {
      setRevealed(true);
      setPhase('done');
    }
  }, [
    question,
    phase,
    answeringTeamId,
    isSteal,
    wager,
    attemptedTeamIds,
    teams,
    applyQuestionResult,
  ]);

  const handlePickStealTeam = (teamId: string) => {
    if (!question) return;
    setAnsweringTeamId(teamId);
    setIsSteal(true);
    setParticipantAnswer('');
    setSelectedOptionIdx(null);
    setTimeLeft(settings.timers[question.level]);
    setPhase('question');
    setTimerRunning(true);
  };

  const handleFinish = useCallback(() => {
    if (!question) return;
    setTimerRunning(false);
    finishQuestionAndAdvanceTurn(question.id);
  }, [question, finishQuestionAndAdvanceTurn]);

  // Keyboard shortcuts for question screen
  useEffect(() => {
    if (!question) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (phase === 'question') {
          setTimerRunning((r) => !r);
        }
      } else if (e.key === 'r' || e.key === 'R') {
        if (phase === 'question' || phase === 'steal_pick') {
          setRevealed(true);
        }
      } else if (e.key === 'b' || e.key === 'B') {
        handleCorrect();
      } else if (e.key === 's' || e.key === 'S') {
        handleWrong();
      } else if (e.key === 'n' || e.key === 'N') {
        if (phase === 'done') {
          handleFinish();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [question, phase, handleCorrect, handleWrong, handleFinish]);

  if (!question || !turnTeam) return null;

  const activeTeam = teams.find((t) => t.id === answeringTeamId) ?? turnTeam;
  const maxWager = Math.max(turnTeam.score, maxBoardPoints);
  const progressPct = Math.max(0, Math.min(100, (timeLeft / defaultDuration) * 100));
  const isUrgent = timeLeft <= 5 && timeLeft > 0;

  const isLongQuestion = question.pertanyaan.length > 160;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.94 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="fixed inset-0 z-40 h-dvh bg-white flex flex-col overflow-hidden p-4 sm:p-8"
      >
        {/* Top Metadata Bar */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 max-w-6xl w-full mx-auto pb-3 border-b border-zinc-100">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="px-4 py-1.5 rounded-full bg-[#121214] text-white font-extrabold text-sm sm:text-base">
              {question.kategori}
            </span>
            <span
              className={`px-3.5 py-1.5 rounded-full font-bold text-sm ${
                question.level === 'Spesial'
                  ? 'bg-[#FFE8EB] text-[#FF1A33]'
                  : 'bg-[#F5F5F7] text-[#121214]'
              }`}
            >
              {question.level}
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-[#F5F5F7] font-extrabold text-sm sm:text-base text-[#121214]">
              {question.isDailyDouble ? `Taruhan: ${wager}` : `${question.poin} Poin`}
            </span>
            {isCaseStudy && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-700 font-extrabold text-xs sm:text-sm">
                <MessageSquareText className="w-3.5 h-3.5" />
                Studi Kasus
              </span>
            )}
            {options && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-purple-50 text-purple-700 font-extrabold text-xs sm:text-sm">
                Pilihan Ganda
              </span>
            )}
            {imageSrc && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 font-extrabold text-xs sm:text-sm">
                <ImageIcon className="w-3.5 h-3.5" />
                Bergambar
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {isSteal && (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFE8EB] text-[#FF1A33] font-extrabold text-xs uppercase tracking-wider">
                <Zap className="w-3.5 h-3.5 fill-current" />
                Steal
              </span>
            )}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-zinc-200 bg-white shadow-xs">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: activeTeam.color }}
              />
              <span className="font-bold text-sm text-[#121214]">
                {activeTeam.name}
              </span>
            </div>
          </div>
        </div>

        {/* Center Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto px-2 py-6 flex flex-col">
          <div className="my-auto max-w-5xl w-full mx-auto flex flex-col items-center justify-center">
          {phase === 'wager' ? (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full max-w-lg rounded-3xl border-2 border-[#FF1A33] bg-white p-8 text-center shadow-xl space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFE8EB] text-[#FF1A33] font-extrabold text-sm uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                Daily Double!
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#121214]">
                {turnTeam.name}, tentukan taruhan!
              </h2>
              <p className="text-sm text-zinc-600">
                Minimal <strong>100</strong>, maksimal{' '}
                <strong>{maxWager.toLocaleString('id-ID')}</strong>.
              </p>

              <input
                type="number"
                min={100}
                max={maxWager}
                step={50}
                value={wager}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setWager(val);
                }}
                className="w-full text-center text-4xl font-extrabold text-[#121214] rounded-2xl border-2 border-zinc-300 py-3 focus:outline-none focus:border-[#FF1A33]"
              />

              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setWager(100)}
                  className="px-3 py-1.5 rounded-xl bg-[#F5F5F7] text-xs font-bold hover:bg-zinc-200"
                >
                  Min (100)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setWager(Math.max(100, Math.round(maxWager / 2 / 50) * 50))
                  }
                  className="px-3 py-1.5 rounded-xl bg-[#F5F5F7] text-xs font-bold hover:bg-zinc-200"
                >
                  50%
                </button>
                <button
                  type="button"
                  onClick={() => setWager(maxWager)}
                  className="px-3 py-1.5 rounded-xl bg-[#F5F5F7] text-xs font-bold hover:bg-zinc-200"
                >
                  All-In ({maxWager})
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const clamped = Math.max(100, Math.min(maxWager, wager || 100));
                  setWager(clamped);
                  setPhase('question');
                  setTimerRunning(true);
                }}
                className="w-full py-3.5 rounded-2xl bg-[#FF1A33] hover:bg-[#D90E26] text-white font-extrabold text-base transition shadow-md"
              >
                Kunci Taruhan & Tampilkan Soal
              </button>
            </motion.div>
          ) : (
            <div className="w-full space-y-6 text-center">
              {/* Question Image */}
              {options && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-purple-50 text-purple-700 font-extrabold text-xs sm:text-sm">
                Pilihan Ganda
              </span>
            )}
            {imageSrc && (
                <div className="relative inline-block group mx-auto">
                  <img
                    src={imageSrc}
                    alt="Gambar Soal"
                    onClick={() => setZoomedImage(true)}
                    className="max-h-[38vh] w-auto mx-auto rounded-2xl border border-zinc-200 shadow-sm object-contain cursor-zoom-in bg-[#F5F5F7]"
                  />
                  <button
                    type="button"
                    onClick={() => setZoomedImage(true)}
                    className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/65 text-white text-xs font-bold opacity-85 group-hover:opacity-100 transition"
                  >
                    <ZoomIn className="w-3.5 h-3.5" /> Perbesar
                  </button>
                </div>
              )}

              {/* Question Text */}
              <h1
                className={`font-bold leading-tight text-[#121214] tracking-tight ${
                  isLongQuestion || imageSrc || options
                    ? 'text-2xl sm:text-3xl xl:text-4xl'
                    : 'text-3xl sm:text-5xl xl:text-6xl'
                }`}
              >
                {question.pertanyaan}
              </h1>

              {/* Multiple Choice Options */}
              {options && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-4xl mx-auto text-left pt-2">
                  {options.map((opt, idx) => {
                    const letter = optionLetters[idx] ?? String(idx + 1);
                    const isSelected = selectedOptionIdx === idx;
                    const isRightOption = revealed && isOptionCorrect(idx, opt);
                    const isWrongSelected =
                      revealed && isSelected && !isRightOption;

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={phase !== 'question'}
                        onClick={() =>
                          setSelectedOptionIdx(isSelected ? null : idx)
                        }
                        className={`flex items-center gap-3.5 p-4 rounded-2xl border-2 text-left transition ${
                          isRightOption
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                            : isWrongSelected
                            ? 'border-[#FF1A33] bg-[#FFE8EB] text-[#121214]'
                            : isSelected
                            ? 'border-[#FF1A33] bg-[#FFE8EB]/60 text-[#121214] shadow-sm'
                            : 'border-zinc-200 bg-[#F5F5F7]/60 hover:border-zinc-400 text-[#121214]'
                        }`}
                      >
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-base shrink-0 ${
                            isRightOption
                              ? 'bg-emerald-600 text-white'
                              : isSelected
                              ? 'bg-[#FF1A33] text-white'
                              : 'bg-white border border-zinc-300 text-[#121214]'
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="font-bold text-base sm:text-xl leading-snug">
                          {opt}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Host Input for Case Study Answers */}
              {isCaseStudy && phase === 'question' && (
                <div className="max-w-3xl mx-auto text-left rounded-2xl border border-zinc-200 bg-[#F5F5F7]/70 p-4 space-y-2">
                  <label className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-zinc-600">
                    <span className="flex items-center gap-1.5">
                      <MessageSquareText className="w-3.5 h-3.5 text-[#FF1A33]" />
                      Input Jawaban Peserta ({activeTeam.name})
                    </span>
                    <span className="font-normal normal-case text-zinc-400">
                      Diketik host dari jawaban lisan peserta
                    </span>
                  </label>
                  <textarea
                    rows={2}
                    value={participantAnswer}
                    onChange={(e) => setParticipantAnswer(e.target.value)}
                    placeholder="Ketik poin-poin jawaban peserta di sini..."
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm sm:text-base font-medium text-[#121214] focus:outline-none focus:border-[#FF1A33]"
                  />
                </div>
              )}

              {/* Display typed participant answer after grading if present */}
              {isCaseStudy && phase === 'done' && participantAnswer.trim() && (
                <div className="rounded-2xl bg-blue-50/70 border border-blue-200 px-6 py-4 max-w-3xl mx-auto text-left">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-blue-700 block mb-1">
                    Jawaban Peserta ({activeTeam.name})
                  </span>
                  <p className="text-lg sm:text-xl font-bold text-[#121214]">
                    {participantAnswer}
                  </p>
                </div>
              )}

              {/* Steal Picker */}
              {phase === 'steal_pick' && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl bg-[#FFE8EB]/70 border border-[#FF1A33]/30 p-6 max-w-2xl mx-auto space-y-4"
                >
                  <p className="font-extrabold text-lg text-[#FF1A33]">
                    Jawaban Salah! Pilih tim yang merebut (Steal):
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {teams
                      .filter((t) => !attemptedTeamIds.includes(t.id))
                      .map((t) => (
                        <button
                          key={t.id}
                          onClick={() => handlePickStealTeam(t.id)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-white font-bold text-base shadow-sm hover:opacity-90 transition"
                          style={{ backgroundColor: t.color }}
                        >
                          {t.name}
                        </button>
                      ))}
                  </div>
                  <button
                    onClick={() => {
                      setRevealed(true);
                      setPhase('done');
                    }}
                    className="text-sm font-bold text-zinc-600 hover:text-[#121214] underline"
                  >
                    Tidak ada yang merebut — Tampilkan Jawaban
                  </button>
                </motion.div>
              )}

              {/* Revealed Answer */}
              {revealed && (
                <motion.div
                  initial={{ opacity: 0, rotateX: -20, y: 12 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0 }}
                  transition={{ duration: 0.28 }}
                  className="rounded-2xl bg-[#F5F5F7] border-2 border-[#121214]/15 px-8 py-6 max-w-3xl mx-auto"
                >
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF1A33] block mb-1">
                    Jawaban
                  </span>
                  <p className="text-xl sm:text-3xl font-extrabold text-[#121214] leading-snug">
                    {question.jawaban}
                  </p>
                </motion.div>
              )}

              {/* Host Notes (only when Host Panel is visible) */}
              {hostPanelVisible && question.catatanHost && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 max-w-2xl mx-auto text-sm text-amber-900">
                  <strong>Catatan Host:</strong> {question.catatanHost}
                </div>
              )}
            </div>
          )}
          </div>
        </div>

        {/* Bottom Timer Bar & Host Controls */}
        {phase !== 'wager' && (
          <div className="shrink-0 max-w-6xl w-full mx-auto space-y-3 pt-3 border-t border-zinc-100 bg-white">
            {/* Timer Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm font-extrabold">
                <span className="flex items-center gap-1.5 text-zinc-500">
                  <Clock className="w-4 h-4" />
                  Sisa Waktu
                </span>
                <span
                  className={`text-xl tabular-nums ${
                    isUrgent || timeLeft === 0 ? 'text-[#FF1A33] animate-pulse' : 'text-[#121214]'
                  }`}
                >
                  {timeLeft} detik
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-[#F5F5F7] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-1000 ease-linear ${
                    isUrgent ? 'bg-[#FF1A33] animate-pulse' : 'bg-[#FF1A33]'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                {phase === 'question' && (
                  <>
                    <button
                      onClick={() => setTimerRunning((r) => !r)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F5F5F7] hover:bg-zinc-200 font-bold text-sm text-[#121214] transition"
                    >
                      {timerRunning ? (
                        <>
                          <Pause className="w-4 h-4" /> Jeda (Spasi)
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" /> Mulai Timer (Spasi)
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => setRevealed(true)}
                      disabled={revealed}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F5F5F7] hover:bg-zinc-200 disabled:opacity-40 font-bold text-sm text-[#121214] transition"
                    >
                      <Eye className="w-4 h-4" /> Reveal (R)
                    </button>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                {phase === 'question' && (
                  <>
                    <button
                      onClick={handleWrong}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#FFE8EB] hover:bg-[#FF1A33] text-[#FF1A33] hover:text-white font-extrabold text-sm transition"
                    >
                      <X className="w-4 h-4" /> Salah (S)
                    </button>
                    <button
                      onClick={handleCorrect}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm transition shadow-sm"
                    >
                      <Check className="w-4 h-4" /> Benar (B)
                    </button>
                  </>
                )}

                {phase === 'done' && (
                  <button
                    onClick={handleFinish}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#FF1A33] hover:bg-[#D90E26] text-white font-extrabold text-base transition shadow-md"
                  >
                    Lanjut ke Board (N)
                    <ArrowRight className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Lightbox Zoom for Image */}
        {zoomedImage && imageSrc && (
          <div
            onClick={() => setZoomedImage(false)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-6 cursor-zoom-out"
          >
            <img
              src={imageSrc}
              alt="Gambar Soal Diperbesar"
              className="max-w-full max-h-full rounded-2xl object-contain shadow-2xl"
            />
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

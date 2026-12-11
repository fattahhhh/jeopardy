import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  CategoryColumn,
  DEFAULT_SETTINGS,
  FinalQuestion,
  GameScreen,
  GameSettings,
  HistoryEntry,
  QuestionItem,
  TEAM_COLOR_PALETTE,
  Team,
} from '../types/game';
import { assignDailyDoubles } from '../utils/parser';
import { sound } from '../utils/sound';

interface UndoSnapshot {
  categories: CategoryColumn[];
  teams: Team[];
  currentTurnIndex: number;
  history: HistoryEntry[];
  screen: GameScreen;
}

interface ActiveQuestionRef {
  categoryIndex: number;
  questionId: string;
}

interface GameState {
  screen: GameScreen;
  categories: CategoryColumn[];
  finalQuestion: FinalQuestion | null;
  teams: Team[];
  currentTurnIndex: number;
  settings: GameSettings;
  history: HistoryEntry[];
  undoStack: UndoSnapshot[];
  muted: boolean;
  volume: number;
  hostPanelVisible: boolean;
  activeQuestion: ActiveQuestionRef | null;
  uploadedImages: Record<string, string>;
  sheetUrl: string;
  lastSyncedAt: string | null;

  setScreen: (screen: GameScreen) => void;
  setSheetSync: (sheetUrl: string, lastSyncedAt: string | null) => void;
  addUploadedImages: (images: Record<string, string>) => void;
  clearUploadedImages: () => void;
  setSettings: (partial: Partial<GameSettings>) => void;
  setTeams: (teams: Team[]) => void;
  loadBoardData: (categories: CategoryColumn[], finalQuestion: FinalQuestion | null) => void;
  startGame: () => void;
  openQuestion: (categoryIndex: number, questionId: string) => void;
  closeQuestion: () => void;
  finishQuestionAndAdvanceTurn: (questionId: string) => void;
  applyQuestionResult: (params: {
    teamId: string;
    question: QuestionItem;
    isCorrect: boolean;
    isSteal: boolean;
    wager?: number;
    participantAnswer?: string;
  }) => void;
  adjustScoreManual: (teamId: string, delta: number, note?: string) => void;
  undo: () => boolean;
  setFinalQuestion: (fq: FinalQuestion) => void;
  goToFinal: () => void;
  applyFinalResult: (teamId: string, wager: number, isCorrect: boolean) => void;
  goToResults: () => void;
  resetToSetup: () => void;
  replaySameBoard: () => void;
  toggleMute: () => void;
  setVolume: (v: number) => void;
  toggleHostPanel: () => void;
}

const DEFAULT_TEAMS: Team[] = [
  { id: 'team-1', name: 'Tim 1', color: TEAM_COLOR_PALETTE[0].hex, colorName: TEAM_COLOR_PALETTE[0].name, score: 0 },
  { id: 'team-2', name: 'Tim 2', color: TEAM_COLOR_PALETTE[1].hex, colorName: TEAM_COLOR_PALETTE[1].name, score: 0 },
  { id: 'team-3', name: 'Tim 3', color: TEAM_COLOR_PALETTE[2].hex, colorName: TEAM_COLOR_PALETTE[2].name, score: 0 },
];

function cloneSnapshot(state: GameState): UndoSnapshot {
  return {
    categories: state.categories.map((c) => ({
      ...c,
      questions: c.questions.map((q) => ({ ...q })),
    })),
    teams: state.teams.map((t) => ({ ...t })),
    currentTurnIndex: state.currentTurnIndex,
    history: [...state.history],
    screen: state.screen,
  };
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      screen: 'setup',
      categories: [],
      finalQuestion: null,
      teams: DEFAULT_TEAMS,
      currentTurnIndex: 0,
      settings: DEFAULT_SETTINGS,
      history: [],
      undoStack: [],
      muted: false,
      volume: 0.7,
      hostPanelVisible: false,
      activeQuestion: null,
      uploadedImages: {},
      sheetUrl: '',
      lastSyncedAt: null,

      setScreen: (screen) => set({ screen }),

      setSheetSync: (sheetUrl, lastSyncedAt) =>
        set({ sheetUrl, lastSyncedAt }),

      addUploadedImages: (images) =>
        set((state) => ({
          uploadedImages: { ...state.uploadedImages, ...images },
        })),

      clearUploadedImages: () => set({ uploadedImages: {} }),

      setSettings: (partial) =>
        set((state) => ({
          settings: {
            ...state.settings,
            ...partial,
            points: partial.points ? { ...state.settings.points, ...partial.points } : state.settings.points,
            timers: partial.timers ? { ...state.settings.timers, ...partial.timers } : state.settings.timers,
          },
        })),

      setTeams: (teams) => set({ teams }),

      loadBoardData: (categories, finalQuestion) => {
        const { settings } = get();
        const withDD = assignDailyDoubles(categories, settings.dailyDoubleCount);
        set({
          categories: withDD,
          finalQuestion,
        });
      },

      startGame: () => {
        sound.unlock();
        set((state) => ({
          screen: 'board',
          currentTurnIndex: 0,
          history: [],
          undoStack: [],
          activeQuestion: null,
          teams: state.teams.map((t) => ({ ...t, score: 0 })),
          categories: assignDailyDoubles(
            state.categories.map((c) => ({
              ...c,
              questions: c.questions.map((q) => ({ ...q, used: false })),
            })),
            state.settings.dailyDoubleCount
          ),
        }));
      },

      openQuestion: (categoryIndex, questionId) => {
        set({ activeQuestion: { categoryIndex, questionId } });
      },

      closeQuestion: () => set({ activeQuestion: null }),

      finishQuestionAndAdvanceTurn: (questionId) =>
        set((state) => {
          const snapshot = cloneSnapshot(state);
          const nextCategories = state.categories.map((cat) => ({
            ...cat,
            questions: cat.questions.map((q) =>
              q.id === questionId ? { ...q, used: true } : q
            ),
          }));
          const nextTurn =
            state.teams.length > 0
              ? (state.currentTurnIndex + 1) % state.teams.length
              : 0;
          return {
            categories: nextCategories,
            currentTurnIndex: nextTurn,
            activeQuestion: null,
            undoStack: [...state.undoStack.slice(-29), snapshot],
          };
        }),

      applyQuestionResult: ({ teamId, question, isCorrect, isSteal, wager, participantAnswer }) =>
        set((state) => {
          const snapshot = cloneSnapshot(state);
          const team = state.teams.find((t) => t.id === teamId);
          if (!team) return state;

          let delta = 0;
          if (question.isDailyDouble && typeof wager === 'number') {
            delta = isCorrect ? wager : -wager;
          } else if (isCorrect) {
            delta = question.poin;
          } else {
            delta = question.level === 'Spesial' ? -state.settings.specialPenalty : 0;
          }

          const nextTeams = state.teams.map((t) =>
            t.id === teamId ? { ...t, score: t.score + delta } : t
          );

          const notes: string[] = [];
          if (question.isDailyDouble) notes.push(`Taruhan: ${wager}`);
          if (participantAnswer && participantAnswer.trim()) {
            notes.push(`Jawaban peserta: ${participantAnswer.trim()}`);
          }

          const entry: HistoryEntry = {
            id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toLocaleTimeString('id-ID'),
            type: question.isDailyDouble ? 'daily_double' : isSteal ? 'steal' : 'normal',
            kategori: question.kategori,
            level: question.level,
            pertanyaan: question.pertanyaan,
            teamId: team.id,
            teamName: team.name,
            delta,
            correct: isCorrect,
            note: notes.length > 0 ? notes.join(' | ') : undefined,
          };

          return {
            teams: nextTeams,
            history: [...state.history, entry],
            undoStack: [...state.undoStack.slice(-29), snapshot],
          };
        }),

      adjustScoreManual: (teamId, delta, note = 'Koreksi manual host') =>
        set((state) => {
          if (delta === 0) return state;
          const snapshot = cloneSnapshot(state);
          const team = state.teams.find((t) => t.id === teamId);
          if (!team) return state;

          const entry: HistoryEntry = {
            id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toLocaleTimeString('id-ID'),
            type: 'manual',
            kategori: '-',
            level: 'Manual',
            pertanyaan: note,
            teamId: team.id,
            teamName: team.name,
            delta,
            correct: delta > 0,
            note,
          };

          return {
            teams: state.teams.map((t) =>
              t.id === teamId ? { ...t, score: t.score + delta } : t
            ),
            history: [...state.history, entry],
            undoStack: [...state.undoStack.slice(-29), snapshot],
          };
        }),

      undo: () => {
        const { undoStack } = get();
        if (undoStack.length === 0) return false;
        const last = undoStack[undoStack.length - 1];
        set({
          categories: last.categories,
          teams: last.teams,
          currentTurnIndex: last.currentTurnIndex,
          history: last.history,
          screen: last.screen,
          activeQuestion: null,
          undoStack: undoStack.slice(0, -1),
        });
        return true;
      },

      setFinalQuestion: (fq) => set({ finalQuestion: fq }),

      goToFinal: () => set({ screen: 'final', activeQuestion: null }),

      applyFinalResult: (teamId, wager, isCorrect) =>
        set((state) => {
          const snapshot = cloneSnapshot(state);
          const team = state.teams.find((t) => t.id === teamId);
          if (!team) return state;

          const delta = isCorrect ? wager : -wager;
          const entry: HistoryEntry = {
            id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toLocaleTimeString('id-ID'),
            type: 'final',
            kategori: state.finalQuestion?.kategori ?? 'Final Jeopardy',
            level: 'Final',
            pertanyaan: state.finalQuestion?.pertanyaan ?? 'Final Jeopardy',
            teamId: team.id,
            teamName: team.name,
            delta,
            correct: isCorrect,
            note: `Taruhan Final: ${wager}`,
          };

          return {
            teams: state.teams.map((t) =>
              t.id === teamId ? { ...t, score: t.score + delta } : t
            ),
            history: [...state.history, entry],
            undoStack: [...state.undoStack.slice(-29), snapshot],
          };
        }),

      goToResults: () => {
        sound.stopFinalMusic();
        set({ screen: 'results', activeQuestion: null });
      },

      resetToSetup: () => {
        sound.stopFinalMusic();
        set({ screen: 'setup', activeQuestion: null });
      },

      replaySameBoard: () => {
        sound.stopFinalMusic();
        get().startGame();
      },

      toggleMute: () =>
        set((state) => {
          const next = !state.muted;
          sound.setMuted(next);
          return { muted: next };
        }),

      setVolume: (v) => {
        sound.setVolume(v);
        set({ volume: v });
      },

      toggleHostPanel: () =>
        set((state) => ({ hostPanelVisible: !state.hostPanelVisible })),
    }),
    {
      name: 'sosmin-jeopardy-storage',
      partialize: (state) => ({
        screen: state.screen,
        categories: state.categories,
        finalQuestion: state.finalQuestion,
        teams: state.teams,
        currentTurnIndex: state.currentTurnIndex,
        settings: state.settings,
        history: state.history,
        muted: state.muted,
        volume: state.volume,
        sheetUrl: state.sheetUrl,
        lastSyncedAt: state.lastSyncedAt,
      }),
    }
  )
);

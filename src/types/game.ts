export type QuestionLevel = 'Mudah' | 'Sedang' | 'Sulit' | 'Spesial';

export type GameScreen = 'setup' | 'board' | 'final' | 'results';

export interface QuestionItem {
  id: string;
  kategori: string;
  level: QuestionLevel;
  poin: number;
  pertanyaan: string;
  jawaban: string;
  catatanHost: string;
  gambar?: string;
  options?: string[];
  isDailyDouble: boolean;
  isCaseStudy?: boolean;
  used: boolean;
  rowIndex: number;
}

export interface FinalQuestion {
  kategori: string;
  pertanyaan: string;
  jawaban: string;
  catatanHost: string;
  gambar?: string;
}

export interface CategoryColumn {
  name: string;
  questions: QuestionItem[];
}

export interface Team {
  id: string;
  name: string;
  color: string;
  colorName: string;
  score: number;
}

export interface GameSettings {
  points: Record<QuestionLevel, number>;
  timers: Record<QuestionLevel, number>;
  specialPenalty: number;
  dailyDoubleCount: number; // 0 to 3
  finalTimerSeconds: number;
}

export interface HistoryEntry {
  id: string;
  timestamp: string;
  type: 'normal' | 'steal' | 'daily_double' | 'final' | 'manual';
  kategori: string;
  level: QuestionLevel | 'Final' | 'Manual';
  pertanyaan: string;
  teamId: string;
  teamName: string;
  delta: number;
  correct: boolean;
  note?: string;
}

export interface ValidationIssue {
  row: number;
  message: string;
  severity: 'error' | 'warning';
}

export interface ParsedGameData {
  categories: CategoryColumn[];
  finalQuestion: FinalQuestion | null;
  issues: ValidationIssue[];
  totalQuestions: number;
}

export const TEAM_COLOR_PALETTE = [
  { name: 'Ink', hex: '#121214' },
  { name: 'Biru', hex: '#2563EB' },
  { name: 'Hijau', hex: '#16A34A' },
  { name: 'Oranye', hex: '#F59E0B' },
  { name: 'Ungu', hex: '#7C3AED' },
  { name: 'Cyan', hex: '#0891B2' },
  { name: 'Teal', hex: '#0D9488' },
  { name: 'Indigo', hex: '#4F46E5' },
  { name: 'Magenta', hex: '#C026D3' },
  { name: 'Cokelat', hex: '#92400E' },
] as const;

export const DEFAULT_SETTINGS: GameSettings = {
  points: {
    Mudah: 100,
    Sedang: 200,
    Sulit: 300,
    Spesial: 500,
  },
  timers: {
    Mudah: 20,
    Sedang: 30,
    Sulit: 45,
    Spesial: 60,
  },
  specialPenalty: 500,
  dailyDoubleCount: 1,
  finalTimerSeconds: 60,
};

export const LEVEL_ORDER: Record<QuestionLevel, number> = {
  Mudah: 1,
  Sedang: 2,
  Sulit: 3,
  Spesial: 4,
};

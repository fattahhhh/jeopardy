import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  CategoryColumn,
  FinalQuestion,
  GameSettings,
  LEVEL_ORDER,
  ParsedGameData,
  QuestionItem,
  QuestionLevel,
  ValidationIssue,
} from '../types/game';

function normalizeHeader(h: string): string {
  return h
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
}

function parseLevel(raw: string): QuestionLevel | null {
  const val = raw.trim().toLowerCase();
  if (val === 'mudah') return 'Mudah';
  if (val === 'sedang') return 'Sedang';
  if (val === 'sulit') return 'Sulit';
  if (val === 'spesial') return 'Spesial';
  return null;
}

function isTruthyYa(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw;
  const val = String(raw ?? '').trim().toLowerCase();
  return val === 'ya' || val === 'yes' || val === 'true' || val === '1';
}

export function buildGoogleSheetCsvUrls(inputUrl: string): string[] {
  const trimmed = inputUrl.trim();
  if (!trimmed) return [];

  // Already a CSV export/publish link
  if (trimmed.includes('output=csv') || trimmed.includes('format=csv') || trimmed.includes('tqx=out:csv')) {
    return [trimmed];
  }

  // Published to web HTML link -> convert to CSV
  if (trimmed.includes('/pubhtml')) {
    const base = trimmed.split('/pubhtml')[0];
    return [`${base}/pub?output=csv`];
  }

  const idMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch || idMatch[1] === 'e') return [];

  const spreadsheetId = idMatch[1];
  const gidMatch = trimmed.match(/[?#&]gid=(\d+)/);
  const gid = gidMatch ? gidMatch[1] : '0';

  return [
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&gid=${gid}`,
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}`,
  ];
}

export function buildGoogleSheetCsvUrl(inputUrl: string): string | null {
  return buildGoogleSheetCsvUrls(inputUrl)[0] ?? null;
}

export function parseCsvText(
  text: string,
  settings: GameSettings
): ParsedGameData {
  const parsed = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: normalizeHeader,
  });
  return validateAndBuildBoard(parsed.data, settings);
}

export async function parseQuestionFile(
  file: File,
  settings: GameSettings
): Promise<ParsedGameData> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  let rows: Record<string, unknown>[] = [];

  if (ext === 'csv') {
    const text = await file.text();
    return parseCsvText(text, settings);
  } else if (ext === 'xlsx' || ext === 'xls') {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return {
        categories: [],
        finalQuestion: null,
        issues: [{ row: 0, message: 'File Excel tidak memiliki sheet.', severity: 'error' }],
        totalQuestions: 0,
      };
    }
    const sheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',
    });
    rows = rawRows.map((row) => {
      const normalized: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(row)) {
        normalized[normalizeHeader(k)] = v;
      }
      return normalized;
    });
  } else {
    return {
      categories: [],
      finalQuestion: null,
      issues: [
        {
          row: 0,
          message: 'Format file tidak didukung. Gunakan .csv, .xlsx, atau .xls.',
          severity: 'error',
        },
      ],
      totalQuestions: 0,
    };
  }

  return validateAndBuildBoard(rows, settings);
}

export function validateAndBuildBoard(
  rows: Record<string, unknown>[],
  settings: GameSettings
): ParsedGameData {
  const issues: ValidationIssue[] = [];
  const categoryMap = new Map<string, QuestionItem[]>();
  let finalQuestion: FinalQuestion | null = null;
  let totalQuestions = 0;

  if (rows.length === 0) {
    issues.push({
      row: 0,
      message: 'File kosong atau tidak memiliki baris data.',
      severity: 'error',
    });
    return { categories: [], finalQuestion: null, issues, totalQuestions: 0 };
  }

  rows.forEach((rawRow, idx) => {
    const rowNum = idx + 2; // 1-based + header row
    const kategori = String(rawRow.kategori ?? '').trim();
    const levelRaw = String(rawRow.level ?? '').trim();
    const poinRaw = String(rawRow.poin ?? '').trim();
    const pertanyaan = String(rawRow.pertanyaan ?? '').trim();
    const jawaban = String(rawRow.jawaban ?? '').trim();
    const catatanHost = String(rawRow.catatan_host ?? '').trim();
    const gambar = String(rawRow.gambar ?? rawRow.image ?? rawRow.foto ?? '').trim();
    const isDD = isTruthyYa(rawRow.daily_double);
    const isFinal = isTruthyYa(rawRow.final);

    // Parse multiple-choice options from opsi_a..opsi_e, a..e, or pilihan/opsi column
    const cleanOptionPrefix = (s: string) => s.replace(/^[A-Ea-e][.)]\s+/, '').trim();
    const rawOpsiCols = [
      rawRow.opsi_a ?? rawRow.a,
      rawRow.opsi_b ?? rawRow.b,
      rawRow.opsi_c ?? rawRow.c,
      rawRow.opsi_d ?? rawRow.d,
      rawRow.opsi_e ?? rawRow.e,
    ]
      .map((v) => cleanOptionPrefix(String(v ?? '').trim()))
      .filter(Boolean);

    let options: string[] | undefined;
    if (rawOpsiCols.length >= 2) {
      options = rawOpsiCols;
    } else {
      const combined = String(rawRow.pilihan ?? rawRow.opsi ?? '').trim();
      if (combined) {
        const split = combined
          .split(/\s*\|\s*|\s*;\s*|\r?\n/)
          .map(cleanOptionPrefix)
          .filter(Boolean);
        if (split.length >= 2) {
          options = split;
        }
      }
    }
    const tipeRaw = String(rawRow.tipe ?? rawRow.jenis ?? '').trim().toLowerCase();
    const isCaseStudy =
      isTruthyYa(rawRow.studi_kasus) ||
      tipeRaw === 'studi_kasus' ||
      tipeRaw === 'studi kasus' ||
      tipeRaw === 'case_study' ||
      tipeRaw === 'case study' ||
      kategori.toLowerCase().includes('studi kasus') ||
      kategori.toLowerCase().includes('case study');

    // Skip completely empty rows
    if (!kategori && !levelRaw && !pertanyaan && !jawaban) {
      return;
    }

    if (!kategori) {
      issues.push({
        row: rowNum,
        message: `Baris ${rowNum}: Kolom 'kategori' wajib diisi.`,
        severity: 'error',
      });
    }
    if (!pertanyaan) {
      issues.push({
        row: rowNum,
        message: `Baris ${rowNum}: Kolom 'pertanyaan' wajib diisi.`,
        severity: 'error',
      });
    }
    if (!jawaban) {
      issues.push({
        row: rowNum,
        message: `Baris ${rowNum}: Kolom 'jawaban' wajib diisi.`,
        severity: 'error',
      });
    }

    if (isFinal) {
      if (finalQuestion) {
        issues.push({
          row: rowNum,
          message: `Baris ${rowNum}: Terdapat lebih dari satu soal Final Jeopardy. Hanya baris pertama yang dipakai.`,
          severity: 'warning',
        });
      } else if (kategori && pertanyaan && jawaban) {
        finalQuestion = {
          kategori,
          pertanyaan,
          jawaban,
          catatanHost,
          gambar: gambar || undefined,
        };
      }
      return;
    }

    if (!levelRaw) {
      issues.push({
        row: rowNum,
        message: `Baris ${rowNum}: Kolom 'level' wajib diisi (Mudah, Sedang, Sulit, atau Spesial).`,
        severity: 'error',
      });
      return;
    }

    const level = parseLevel(levelRaw);
    if (!level) {
      issues.push({
        row: rowNum,
        message: `Baris ${rowNum}: Level '${levelRaw}' tidak dikenal. Gunakan Mudah, Sedang, Sulit, atau Spesial.`,
        severity: 'error',
      });
      return;
    }

    if (!kategori || !pertanyaan || !jawaban) {
      return;
    }

    let poin = settings.points[level];
    if (poinRaw !== '') {
      const parsedPoin = Number(poinRaw);
      if (Number.isNaN(parsedPoin) || parsedPoin <= 0) {
        issues.push({
          row: rowNum,
          message: `Baris ${rowNum}: Nilai poin '${poinRaw}' tidak valid, memakai default ${poin}.`,
          severity: 'warning',
        });
      } else {
        poin = parsedPoin;
      }
    }

    const item: QuestionItem = {
      id: `q-${rowNum}-${Math.random().toString(36).slice(2, 7)}`,
      kategori,
      level,
      poin,
      pertanyaan,
      jawaban,
      catatanHost,
      gambar: gambar || undefined,
      options,
      isDailyDouble: isDD,
      isCaseStudy,
      used: false,
      rowIndex: rowNum,
    };

    const existing = categoryMap.get(kategori) ?? [];
    existing.push(item);
    categoryMap.set(kategori, existing);
    totalQuestions++;
  });

  const allCategoryNames = Array.from(categoryMap.keys());
  if (allCategoryNames.length > 6) {
    issues.push({
      row: 0,
      message: `Terdapat ${allCategoryNames.length} kategori. Maksimal 6 kategori yang ditampilkan di board.`,
      severity: 'warning',
    });
  }

  const categories: CategoryColumn[] = allCategoryNames.slice(0, 6).map((name) => {
    const items = categoryMap.get(name) ?? [];
    items.sort((a, b) => {
      const levelDiff = LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level];
      if (levelDiff !== 0) return levelDiff;
      return a.poin - b.poin;
    });
    if (items.length > 5) {
      issues.push({
        row: 0,
        message: `Kategori '${name}' memiliki ${items.length} soal. Maksimal 5 baris per kategori yang ditampilkan.`,
        severity: 'warning',
      });
    }
    return {
      name,
      questions: items.slice(0, 5),
    };
  });

  if (!finalQuestion) {
    issues.push({
      row: 0,
      message: 'Tidak ada soal Final Jeopardy (kolom final = ya). Host tetap bisa mengetik soal Final secara manual saat ronde akhir.',
      severity: 'warning',
    });
  }

  return {
    categories,
    finalQuestion,
    issues,
    totalQuestions: categories.reduce((acc, c) => acc + c.questions.length, 0),
  };
}

export function assignDailyDoubles(
  categories: CategoryColumn[],
  targetCount: number
): CategoryColumn[] {
  const count = Math.max(0, Math.min(3, targetCount));
  const allIds: string[] = [];
  const markedIds: string[] = [];

  categories.forEach((cat) => {
    cat.questions.forEach((q) => {
      allIds.push(q.id);
      if (q.isDailyDouble) markedIds.push(q.id);
    });
  });

  if (count === 0) {
    return categories.map((cat) => ({
      ...cat,
      questions: cat.questions.map((q) => ({ ...q, isDailyDouble: false })),
    }));
  }

  const chosen = new Set<string>(markedIds.slice(0, count));
  const candidates = allIds.filter((id) => !chosen.has(id));

  while (chosen.size < count && candidates.length > 0) {
    const randIndex = Math.floor(Math.random() * candidates.length);
    const [picked] = candidates.splice(randIndex, 1);
    chosen.add(picked);
  }

  return categories.map((cat) => ({
    ...cat,
    questions: cat.questions.map((q) => ({
      ...q,
      isDailyDouble: chosen.has(q.id),
    })),
  }));
}

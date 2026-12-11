import React, { useRef, useState } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Download,
  Play,
  Plus,
  Trash2,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Image as ImageIcon,
  Link2,
  RefreshCw,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { TEAM_COLOR_PALETTE, Team, ValidationIssue } from '../types/game';
import {
  buildGoogleSheetCsvUrls,
  parseCsvText,
  parseQuestionFile,
  validateAndBuildBoard,
} from '../utils/parser';
import {
  TEMPLATE_ROWS,
  downloadCsvTemplate,
  downloadExcelTemplate,
} from '../utils/template';
import { readFileAsDataUrl } from '../utils/image';
import { sound } from '../utils/sound';

export const SetupScreen: React.FC = () => {
  const {
    categories,
    finalQuestion,
    teams,
    settings,
    uploadedImages,
    sheetUrl,
    lastSyncedAt,
    setTeams,
    loadBoardData,
    setSheetSync,
    addUploadedImages,
    clearUploadedImages,
    startGame,
  } = useGameStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [dragging, setDragging] = useState(false);
  const [sheetInput, setSheetInput] = useState<string>(sheetUrl);
  const [syncingSheet, setSyncingSheet] = useState<boolean>(false);
  const [sheetError, setSheetError] = useState<string>('');

  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');
  const totalQuestions = categories.reduce((acc, c) => acc + c.questions.length, 0);

  const handleFile = async (file: File) => {
    sound.unlock();
    setFileName(file.name);
    const parsed = await parseQuestionFile(file, settings);
    setIssues(parsed.issues);
    if (parsed.categories.length > 0 && parsed.issues.every((i) => i.severity !== 'error')) {
      loadBoardData(parsed.categories, parsed.finalQuestion);
    } else if (parsed.categories.length > 0) {
      // Load valid rows if partial errors, or keep user informed
      loadBoardData(parsed.categories, parsed.finalQuestion);
    }
  };

  const handleLoadSample = () => {
    sound.unlock();
    setFileName('Contoh Soal SOSMIN (Bawaan)');
    const parsed = validateAndBuildBoard(
      TEMPLATE_ROWS as unknown as Record<string, unknown>[],
      settings
    );
    setIssues(parsed.issues);
    loadBoardData(parsed.categories, parsed.finalQuestion);
  };

  const handleSyncGoogleSheet = async (targetUrl?: string) => {
    sound.unlock();
    const raw = (targetUrl ?? sheetInput).trim();
    const csvUrls = buildGoogleSheetCsvUrls(raw);
    if (csvUrls.length === 0) {
      setSheetError('Link Google Sheets tidak valid. Pastikan salin link lengkap dari browser.');
      return;
    }

    setSyncingSheet(true);
    setSheetError('');
    try {
      let text = '';
      let lastStatus = 0;

      for (const url of csvUrls) {
        const res = await fetch(url);
        if (res.ok) {
          const body = await res.text();
          if (!body.trim().startsWith('<!DOCTYPE') && !body.trim().startsWith('<html')) {
            text = body;
            break;
          }
          lastStatus = 403;
        } else {
          lastStatus = res.status;
        }
      }

      if (!text) {
        if (lastStatus === 400) {
          throw new Error(
            'Google Sheets menolak ekspor CSV (HTTP 400). Kemungkinan file masih berformat .xlsx di Google Drive — buka file lalu klik File → Simpan sebagai Google Spreadsheet, atau gunakan File → Bagikan → Publikasikan ke web (pilih format CSV).'
          );
        }
        if (lastStatus === 403 || lastStatus === 401) {
          throw new Error(
            'Spreadsheet belum dibuka aksesnya. Klik Bagikan → ubah ke "Siapa saja yang memiliki link (Pelihat)".'
          );
        }
        throw new Error(`Gagal mengambil spreadsheet (HTTP ${lastStatus || 'Error'}).`);
      }

      const parsed = parseCsvText(text, settings);
      setIssues(parsed.issues);
      if (parsed.categories.length > 0) {
        loadBoardData(parsed.categories, parsed.finalQuestion);
        const nowStr = new Date().toLocaleTimeString('id-ID');
        setSheetSync(raw, nowStr);
        setFileName('Google Sheets (Live Sync)');
      } else {
        setSheetError('Data soal tidak ditemukan di spreadsheet.');
      }
    } catch (err) {
      setSheetError(
        err instanceof Error
          ? err.message
          : 'Gagal mengambil data dari Google Sheets. Pastikan koneksi internet aktif dan akses link terbuka.'
      );
    } finally {
      setSyncingSheet(false);
    }
  };

  const handleAddTeam = () => {
    if (teams.length >= 10) return;
    const usedColors = new Set(teams.map((t) => t.color));
    const nextColor =
      TEAM_COLOR_PALETTE.find((c) => !usedColors.has(c.hex)) ??
      TEAM_COLOR_PALETTE[teams.length % TEAM_COLOR_PALETTE.length];
    const newTeam: Team = {
      id: `team-${Date.now()}`,
      name: `Tim ${teams.length + 1}`,
      color: nextColor.hex,
      colorName: nextColor.name,
      score: 0,
    };
    setTeams([...teams, newTeam]);
  };

  const handleRemoveTeam = (id: string) => {
    if (teams.length <= 2) return;
    setTeams(teams.filter((t) => t.id !== id));
  };

  const handleTeamName = (id: string, name: string) => {
    setTeams(teams.map((t) => (t.id === id ? { ...t, name } : t)));
  };

  const handleTeamColor = (id: string, hex: string, colorName: string) => {
    setTeams(teams.map((t) => (t.id === id ? { ...t, color: hex, colorName } : t)));
  };

  const canStart =
    categories.length > 0 &&
    totalQuestions > 0 &&
    errors.length === 0 &&
    teams.length >= 2 &&
    teams.every((t) => t.name.trim().length > 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Hero Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#FFE8EB] text-[#FF1A33] mb-3">
            Persiapan Acara Offline
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#121214]">
            Setup Game Board SOSMIN
          </h1>
          <p className="text-zinc-600 mt-1.5 max-w-2xl">
            Unggah file soal CSV atau Excel, atur 2 sampai 10 tim peserta, lalu mulai kuis di proyektor. Semua data tersimpan otomatis di browser.
          </p>
        </div>
        <button
          onClick={handleLoadSample}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border border-zinc-200 bg-white text-sm font-bold text-[#121214] hover:bg-[#F5F5F7] transition shrink-0 shadow-xs"
        >
          <Sparkles className="w-4 h-4 text-[#FF1A33]" />
          Muat Soal Contoh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Upload & Validation & Preview */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-[#121214] flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-[#FF1A33]" />
                1. Unggah File Soal (CSV / Excel)
              </h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={downloadCsvTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5F5F7] text-xs font-bold text-[#121214] hover:bg-zinc-200 transition"
                >
                  <Download className="w-3.5 h-3.5" /> Template CSV
                </button>
                <button
                  onClick={downloadExcelTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5F5F7] text-xs font-bold text-[#121214] hover:bg-zinc-200 transition"
                >
                  <Download className="w-3.5 h-3.5" /> Template Excel
                </button>
              </div>
            </div>

            {/* Google Sheets Live Sync */}
            <div className="rounded-2xl bg-[#F5F5F7] border border-zinc-200/80 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#121214] flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-[#FF1A33]" />
                  Sambungkan Google Sheets (Auto-Sync)
                </span>
                {lastSyncedAt && sheetUrl && (
                  <span className="text-[11px] font-semibold text-emerald-700">
                    Tersinkron pukul {lastSyncedAt}
                  </span>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={sheetInput}
                  onChange={(e) => setSheetInput(e.target.value)}
                  placeholder="Tempel link Google Sheets di sini..."
                  className="flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-[#121214] focus:outline-none focus:border-[#FF1A33]"
                />
                <button
                  type="button"
                  disabled={syncingSheet || !sheetInput.trim()}
                  onClick={() => handleSyncGoogleSheet()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#121214] hover:bg-zinc-800 disabled:bg-zinc-300 text-white text-xs font-bold transition shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingSheet ? 'animate-spin' : ''}`} />
                  {syncingSheet ? 'Menyinkronkan...' : sheetUrl ? 'Sync Ulang' : 'Sambungkan'}
                </button>
                {sheetUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setSheetSync('', null);
                      setSheetInput('');
                      setSheetError('');
                    }}
                    className="px-3 py-2 rounded-xl border border-zinc-300 bg-white hover:bg-[#FFE8EB] hover:text-[#FF1A33] text-xs font-bold transition shrink-0"
                  >
                    Putuskan
                  </button>
                )}
              </div>
              <p className="text-[11px] text-zinc-500">
                Pastikan akses Google Sheets disetel ke <strong>Siapa saja yang memiliki link → Pelihat</strong>. Saat halaman Setup dibuka, soal otomatis diperbarui dari spreadsheet.
              </p>
              {sheetError && (
                <p className="text-xs font-semibold text-[#FF1A33]">{sheetError}</p>
              )}
            </div>

            {/* Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files[0];
                if (file) handleFile(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition ${
                dragging
                  ? 'border-[#FF1A33] bg-[#FFE8EB]/50'
                  : 'border-zinc-300 bg-[#F5F5F7]/60 hover:border-[#FF1A33]/60 hover:bg-[#F5F5F7]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />
              <Upload className="w-8 h-8 mx-auto text-[#FF1A33] mb-3" />
              <p className="font-bold text-sm text-[#121214]">
                {fileName ? fileName : 'Klik atau seret file .csv / .xlsx ke sini'}
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Kolom wajib: <code className="font-semibold">kategori</code>,{' '}
                <code className="font-semibold">level</code>,{' '}
                <code className="font-semibold">pertanyaan</code>,{' '}
                <code className="font-semibold">jawaban</code>
              </p>
            </div>

            {/* Validation Messages */}
            {errors.length > 0 && (
              <div className="rounded-xl bg-[#FFE8EB] border border-[#FF1A33]/30 p-4 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-sm text-[#FF1A33]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  Ditemukan {errors.length} error pada file:
                </div>
                <ul className="text-xs text-[#121214] list-disc pl-5 space-y-1 max-h-32 overflow-y-auto">
                  {errors.map((err, i) => (
                    <li key={i}>{err.message}</li>
                  ))}
                </ul>
              </div>
            )}

            {warnings.length > 0 && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-amber-800">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Peringatan:
                </div>
                <ul className="text-xs text-amber-900 list-disc pl-5 space-y-1">
                  {warnings.map((w, i) => (
                    <li key={i}>{w.message}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Board Preview */}
            {categories.length > 0 && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-600">
                  <span className="flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    Preview Board: {categories.length} Kategori, {totalQuestions} Soal
                    {finalQuestion ? ' + 1 Final Jeopardy' : ''}
                  </span>
                </div>
                <div
                  className="grid gap-2"
                  style={{
                    gridTemplateColumns: `repeat(${categories.length}, minmax(0, 1fr))`,
                  }}
                >
                  {categories.map((cat) => (
                    <div
                      key={cat.name}
                      className="rounded-xl bg-[#F5F5F7] p-2 border border-zinc-200/70 space-y-1.5"
                    >
                      <div className="text-[11px] font-extrabold text-[#121214] truncate text-center pb-1 border-b border-zinc-200">
                        {cat.name}
                      </div>
                      {cat.questions.map((q) => (
                        <div
                          key={q.id}
                          className="rounded-lg bg-white px-2 py-1 text-center text-xs font-extrabold text-[#121214] border border-zinc-200/60 flex items-center justify-center gap-1"
                        >
                          <span>{q.poin}</span>
                          {q.level === 'Spesial' && (
                            <span className="text-[#FF1A33]">★</span>
                          )}
                          {q.gambar && (
                            <ImageIcon className="w-3 h-3 text-blue-600" />
                          )}
                          {q.options && q.options.length >= 2 && (
                            <span className="text-[10px] font-extrabold text-purple-700">
                              PG
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Optional Question Images Uploader */}
            <div className="pt-2 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-zinc-600">
                <span className="font-bold text-[#121214] flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-[#FF1A33]" />
                  Gambar Soal (Opsional)
                </span>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Pilih file gambar yang namanya sesuai kolom <code className="font-semibold">gambar</code> di CSV/Excel ({Object.keys(uploadedImages).length} gambar dimuat).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files ?? []);
                    if (files.length === 0) return;
                    const map: Record<string, string> = {};
                    for (const f of files) {
                      map[f.name] = await readFileAsDataUrl(f);
                    }
                    addUploadedImages(map);
                    e.target.value = '';
                  }}
                />
                {Object.keys(uploadedImages).length > 0 && (
                  <button
                    type="button"
                    onClick={clearUploadedImages}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-zinc-500 hover:text-[#FF1A33] hover:bg-[#FFE8EB] transition"
                  >
                    Hapus
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5F5F7] hover:bg-zinc-200 text-xs font-bold text-[#121214] transition"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Pilih Gambar
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Team Setup & Start */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#121214]">
                2. Tim Peserta ({teams.length}/10)
              </h2>
              <button
                onClick={handleAddTeam}
                disabled={teams.length >= 10}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5F5F7] text-xs font-bold text-[#121214] hover:bg-zinc-200 disabled:opacity-40 transition"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Tim
              </button>
            </div>

            <div className="space-y-3 max-h-[430px] overflow-y-auto pr-1">
              {teams.map((team, idx) => (
                <div
                  key={team.id}
                  className="p-3 rounded-2xl bg-[#F5F5F7] border border-zinc-200/70 space-y-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-extrabold text-sm shrink-0"
                      style={{ backgroundColor: team.color }}
                    >
                      {idx + 1}
                    </div>
                    <input
                      type="text"
                      value={team.name}
                      maxLength={24}
                      placeholder={`Nama Tim ${idx + 1}`}
                      onChange={(e) => handleTeamName(team.id, e.target.value)}
                      className="flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-sm font-bold text-[#121214] focus:outline-none focus:border-[#FF1A33]"
                    />
                    <button
                      onClick={() => handleRemoveTeam(team.id)}
                      disabled={teams.length <= 2}
                      title="Hapus Tim"
                      className="p-1.5 rounded-xl text-zinc-400 hover:text-[#FF1A33] hover:bg-[#FFE8EB] disabled:opacity-30 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Color Picker */}
                  <div className="flex items-center gap-2 pl-10">
                    <span className="text-[11px] font-semibold text-zinc-500 mr-1">
                      Warna:
                    </span>
                    {TEAM_COLOR_PALETTE.map((c) => {
                      const active = team.color === c.hex;
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          title={c.name}
                          onClick={() => handleTeamColor(team.id, c.hex, c.name)}
                          className={`w-6 h-6 rounded-full transition ${
                            active ? 'ring-2 ring-offset-2 ring-[#FF1A33] scale-110' : 'opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={startGame}
              disabled={!canStart}
              className="w-full py-3.5 rounded-2xl bg-[#FF1A33] hover:bg-[#D90E26] disabled:bg-zinc-300 disabled:cursor-not-allowed text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-md transition"
            >
              <Play className="w-5 h-5 fill-current" />
              Mulai Permainan
            </button>
            {!canStart && (
              <p className="text-xs text-center text-zinc-500">
                Unggah file soal yang valid (atau klik Muat Soal Contoh) untuk memulai.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

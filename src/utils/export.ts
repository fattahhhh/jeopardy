import { HistoryEntry, Team } from '../types/game';

export function exportResultsToCsv(teams: Team[], history: HistoryEntry[]) {
  const sortedTeams = [...teams].sort((a, b) => b.score - a.score);
  const escape = (v: unknown) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const lines: string[] = [];
  lines.push('PERINGKAT AKHIR SOSMIN');
  lines.push('Peringkat,Nama Tim,Warna,Skor Akhir');
  sortedTeams.forEach((t, idx) => {
    lines.push([idx + 1, escape(t.name), escape(t.colorName), t.score].join(','));
  });

  lines.push('');
  lines.push('RIWAYAT JAWABAN');
  lines.push('Waktu,Tipe,Kategori,Level,Tim,Status,Perubahan Poin,Pertanyaan,Catatan');
  history.forEach((h) => {
    lines.push(
      [
        escape(h.timestamp),
        escape(h.type),
        escape(h.kategori),
        escape(h.level),
        escape(h.teamName),
        h.correct ? 'Benar' : 'Salah/Manual',
        h.delta,
        escape(h.pertanyaan),
        escape(h.note ?? ''),
      ].join(',')
    );
  });

  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const dateStr = new Date().toISOString().slice(0, 10);
  a.download = `hasil-sosmin-${dateStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

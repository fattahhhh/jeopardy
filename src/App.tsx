import { useEffect, useState } from 'react';
import { useGameStore } from './store/gameStore';
import { Navbar } from './components/Navbar';
import { SetupScreen } from './components/SetupScreen';
import { GameBoard } from './components/GameBoard';
import { QuestionModal } from './components/QuestionModal';
import { FinalJeopardy } from './components/FinalJeopardy';
import { ResultsScreen } from './components/ResultsScreen';
import { SettingsModal } from './components/SettingsModal';
import { buildGoogleSheetCsvUrl, parseCsvText } from './utils/parser';
import { sound } from './utils/sound';

export function App() {
  const {
    screen,
    activeQuestion,
    muted,
    volume,
    sheetUrl,
    settings,
    loadBoardData,
    setSheetSync,
    toggleMute,
    toggleHostPanel,
    undo,
    goToFinal,
  } = useGameStore();

  const [settingsOpen, setSettingsOpen] = useState(false);

  // Sync audio state on mount
  useEffect(() => {
    sound.setMuted(muted);
    sound.setVolume(volume);
  }, [muted, volume]);

  // Auto-sync from connected Google Sheet when on Setup screen
  useEffect(() => {
    if (screen !== 'setup' || !sheetUrl) return;
    const csvUrl = buildGoogleSheetCsvUrl(sheetUrl);
    if (!csvUrl) return;

    let cancelled = false;
    fetch(csvUrl)
      .then((res) => {
        if (!res.ok) throw new Error('Gagal mengambil spreadsheet');
        return res.text();
      })
      .then((text) => {
        if (cancelled) return;
        const parsed = parseCsvText(text, settings);
        if (parsed.categories.length > 0) {
          loadBoardData(parsed.categories, parsed.finalQuestion);
          setSheetSync(sheetUrl, new Date().toLocaleTimeString('id-ID'));
        }
      })
      .catch(() => {
        // Offline or permission error: keep cached localStorage data silently
      });

    return () => {
      cancelled = true;
    };
  }, [screen, sheetUrl]);

  // Global keyboard shortcuts (M, F, H, Z)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        toggleMute();
      } else if (e.key === 'f' || e.key === 'F') {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      } else if (e.key === 'h' || e.key === 'H') {
        toggleHostPanel();
      } else if (e.key === 'z' || e.key === 'Z') {
        if (screen === 'board' && !activeQuestion) {
          undo();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, activeQuestion, toggleMute, toggleHostPanel, undo]);

  return (
    <div className="min-h-screen bg-white text-[#121214] flex flex-col">
      <Navbar
        onOpenSettings={() => setSettingsOpen(true)}
        onTriggerFinal={() => goToFinal()}
      />

      <main className="flex-1">
        {screen === 'setup' && <SetupScreen />}
        {screen === 'board' && <GameBoard onTriggerFinal={() => goToFinal()} />}
        {screen === 'final' && <FinalJeopardy />}
        {screen === 'results' && <ResultsScreen />}
      </main>

      {screen === 'board' && activeQuestion && <QuestionModal />}

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

export default App;

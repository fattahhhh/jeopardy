import React, { useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Settings,
  RotateCcw,
  Undo2,
  Eye,
  EyeOff,
  Flag,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';

interface NavbarProps {
  onOpenSettings: () => void;
  onTriggerFinal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenSettings, onTriggerFinal }) => {
  const {
    screen,
    muted,
    toggleMute,
    hostPanelVisible,
    toggleHostPanel,
    undo,
    undoStack,
    resetToSetup,
  } = useGameStore();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  return (
    <header className="sticky top-0 z-30 h-16 w-full border-b border-zinc-200/80 bg-white/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between">
      {/* Left: Round Logo + SOSMIN Title */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-white border border-zinc-200 shadow-xs flex items-center justify-center overflow-hidden shrink-0">
          {!logoError ? (
            <img
              src="/logo.jpeg"
              alt="Logo SOSMIN Kestari"
              className="w-full h-full object-cover"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-white text-[#FF1A33] font-extrabold text-xs tracking-tighter">
              SOSMIN
            </div>
          )}
        </div>
        <div className="leading-tight">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-lg tracking-tight text-[#121214]">
              SOSMIN
            </span>
            <span className="hidden sm:inline-block text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FFE8EB] text-[#FF1A33]">
              Mini Game Administrasi
            </span>
          </div>
          <p className="text-xs text-zinc-500 hidden md:block">
            Quiz Board Interaktif
          </p>
        </div>
      </div>

      {/* Right: Host Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {screen === 'board' && (
          <>
            <button
              onClick={() => undo()}
              disabled={undoStack.length === 0}
              title="Undo (Z)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-zinc-200 text-zinc-700 hover:bg-[#F5F5F7] disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <Undo2 className="w-4 h-4" />
              <span className="hidden lg:inline">Undo</span>
            </button>

            <button
              onClick={toggleHostPanel}
              title="Sembunyikan/Tampilkan Panel Host (H)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                hostPanelVisible
                  ? 'border-[#FF1A33] bg-[#FFE8EB] text-[#FF1A33]'
                  : 'border-zinc-200 text-zinc-700 hover:bg-[#F5F5F7]'
              }`}
            >
              {hostPanelVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span className="hidden lg:inline">Panel Host</span>
            </button>

            {onTriggerFinal && (
              <button
                onClick={onTriggerFinal}
                title="Masuk ke Final Jeopardy"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#FF1A33] text-white hover:bg-[#D90E26] transition shadow-xs"
              >
                <Flag className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Final</span>
              </button>
            )}
          </>
        )}

        <button
          onClick={toggleMute}
          title={muted ? 'Unmute (M)' : 'Mute (M)'}
          className="p-2 rounded-xl border border-zinc-200 text-zinc-700 hover:bg-[#F5F5F7] transition"
        >
          {muted ? <VolumeX className="w-4 h-4 text-[#FF1A33]" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          onClick={handleFullscreen}
          title="Fullscreen (F)"
          className="p-2 rounded-xl border border-zinc-200 text-zinc-700 hover:bg-[#F5F5F7] transition"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        <button
          onClick={onOpenSettings}
          title="Pengaturan"
          className="p-2 rounded-xl border border-zinc-200 text-zinc-700 hover:bg-[#F5F5F7] transition"
        >
          <Settings className="w-4 h-4" />
        </button>

        {screen !== 'setup' && (
          <button
            onClick={() => {
              if (window.confirm('Kembali ke halaman Setup?')) {
                resetToSetup();
              }
            }}
            title="Kembali ke Setup"
            className="p-2 rounded-xl border border-zinc-200 text-zinc-700 hover:bg-[#FFE8EB] hover:text-[#FF1A33] hover:border-[#FF1A33]/30 transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
};

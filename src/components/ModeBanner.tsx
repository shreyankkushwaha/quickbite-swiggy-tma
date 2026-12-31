import { AlertTriangle, ShieldAlert, ChevronRight, Smartphone } from 'lucide-react';
import { useApp } from '../state/AppContext';

export function ModeBanner() {
  const { mode, telegram, setModeSheetOpen } = useApp();

  return (
    <div className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-white/95 backdrop-blur-sm pt-[var(--safe-top)]">
      {/* Honest Mode Bar */}
      <button
        type="button"
        onClick={() => setModeSheetOpen(true)}
        className={`flex w-full items-center justify-between px-4 py-2 text-left text-[12px] font-medium transition-colors ${
          mode === 'development'
            ? 'bg-[#FFF8EB] text-[#92400E] hover:bg-[#FEF3C7]'
            : 'bg-[#FEF2F2] text-[#991B1B] hover:bg-[#FEE2E2]'
        }`}
        aria-label="Inspect app mode and integration status"
      >
        <span className="flex items-center gap-1.5 truncate">
          {mode === 'development' ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
          ) : (
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
          )}
          <span className="truncate">
            {mode === 'development'
              ? 'DEV MODE · Sample data only (no real orders)'
              : 'PROD MODE LOCKED · Access required'}
          </span>
        </span>
        <span className="ml-2 inline-flex shrink-0 items-center gap-0.5 font-semibold underline-offset-2">
          Status
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </button>

      {/* Clear notice when opened outside Telegram */}
      {!telegram.isInsideTelegram && (
        <div className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[#F3F4F6] px-4 py-1.5 text-[11.5px] text-[#374151]">
          <Smartphone className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
          <p className="leading-snug">
            Opened outside Telegram. Running in browser preview mode — open via your Telegram bot
            to test Mini App APIs.
          </p>
        </div>
      )}
    </div>
  );
}

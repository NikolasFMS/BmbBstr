import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Play, RotateCcw, Trash2, ChevronRight } from 'lucide-react';
import { ActiveGameState, AppLanguage } from '../types/game';
import { BrandLogo } from './BrandLogo';
import { loadMissionHistory } from '../utils/storage';
import { t } from '../utils/i18n';
import { hapticTap } from '../utils/haptics';
import { playClickSound } from '../utils/audio';

interface HomeScreenProps {
  language: AppLanguage;
  savedGame: ActiveGameState | null;
  onStartNewGame: () => void;
  onContinueGame: () => void;
  onDiscardSavedGame: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  language,
  savedGame,
  onStartNewGame,
  onContinueGame,
  onDiscardSavedGame,
}) => {
  const hasActiveSave = Boolean(savedGame && savedGame.status === 'playing');

  const clearedCount = useMemo(() => {
    const history = loadMissionHistory();
    return new Set(history.filter((h) => h.result === 'victory').map((h) => h.missionId)).size;
  }, [savedGame]);

  return (
    <div className="h-full flex flex-col justify-between overflow-hidden pb-[max(1rem,env(safe-area-inset-bottom))]">
      {/* Upper-Center Brand Focal Anchor */}
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center px-3">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center max-w-md w-full"
        >
          {/* Crisp Emblem Frame */}
          <div className="relative p-3 rounded-[28px] bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800 shadow-lg mb-6">
            <BrandLogo size={88} className="block drop-shadow-sm" />
          </div>

          <h1 className="font-display font-black text-3xl sm:text-4xl tracking-tight text-slate-900 dark:text-white text-balance">
            {t(language, 'appTitle')}
          </h1>

          <p className="mt-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed max-w-xs">
            {t(language, 'homeSubtitle')}
          </p>

          {/* Clean Unboxed Metadata Line (Zero-Pill Discipline) */}
          <div className="mt-3 flex items-center justify-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
            <span>{t(language, 'homeMetaMissions')}</span>
            <span aria-hidden="true">·</span>
            <span>{t(language, 'homeMetaPlayers')}</span>
            {clearedCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  {clearedCount}/71
                </span>
              </>
            )}
          </div>
        </motion.div>
      </div>

      {/* Bottom Natural Thumb-Zone Action Stack: Start Game + Continue */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
        className="shrink-0 w-full max-w-md mx-auto space-y-3 pt-2"
      >
        {/* 1. Primary Action: Start Game */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            hapticTap();
            playClickSound();
            onStartNewGame();
          }}
          className="w-full h-14 px-5 rounded-2xl bg-amber-500 hover:bg-amber-400 active:bg-amber-500 text-slate-950 font-display font-extrabold text-base shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap"
        >
          <Play className="w-5 h-5 fill-slate-950 shrink-0" />
          <span>{t(language, 'homeStartBtn')}</span>
        </motion.button>

        {/* 2. Secondary Action: Continue Saved Match */}
        <div className="flex items-stretch gap-2">
          <motion.button
            type="button"
            disabled={!hasActiveSave}
            whileTap={hasActiveSave ? { scale: 0.98 } : undefined}
            onClick={() => {
              if (!hasActiveSave) return;
              hapticTap();
              playClickSound();
              onContinueGame();
            }}
            className={`flex-1 min-w-0 min-h-[56px] px-4 py-2.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition-colors ${
              hasActiveSave
                ? 'bg-white dark:bg-[#131A26] border-emerald-500/50 hover:border-emerald-500 text-slate-900 dark:text-white shadow-sm'
                : 'bg-slate-100/80 dark:bg-[#111827]/60 border-slate-200/80 dark:border-slate-800/80 text-slate-400 dark:text-slate-500 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  hasActiveSave
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500'
                }`}
              >
                <RotateCcw className="w-5 h-5" />
              </div>

              <div className="min-w-0">
                <div className="font-display font-extrabold text-sm sm:text-base leading-tight truncate">
                  {t(language, 'homeContinueBtn')}
                </div>
                {hasActiveSave && savedGame ? (
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    #{savedGame.missionId} {savedGame.mission.title} · {savedGame.detonatorPosition}/
                    {savedGame.startDetonator}
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                    {t(language, 'homeNoSaveNote')}
                  </div>
                )}
              </div>
            </div>

            {hasActiveSave && (
              <ChevronRight className="w-5 h-5 text-emerald-500 shrink-0" />
            )}
          </motion.button>

          {hasActiveSave && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                hapticTap();
                playClickSound();
                onDiscardSavedGame();
              }}
              className="w-14 shrink-0 rounded-2xl bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800 hover:border-rose-500/60 hover:text-rose-500 text-slate-400 flex items-center justify-center transition-colors"
              title={t(language, 'reset')}
              aria-label={t(language, 'reset')}
            >
              <Trash2 className="w-5 h-5" />
            </motion.button>
          )}
        </div>
      </motion.div>
    </div>
  );
};

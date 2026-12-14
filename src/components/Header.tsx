import React from 'react';
import { Settings } from 'lucide-react';
import { motion } from 'motion/react';
import { GameSettings } from '../types/game';
import { BrandLogo } from './BrandLogo';
import { t } from '../utils/i18n';
import { hapticTap } from '../utils/haptics';
import { playClickSound } from '../utils/audio';

interface HeaderProps {
  settings: GameSettings;
  onToggleLanguage: () => void;
  onOpenSettings: () => void;
  onHomeClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  onToggleLanguage,
  onOpenSettings,
  onHomeClick,
}) => {
  const lang = settings.language;

  return (
    <header
      className="shrink-0 z-40 bg-white/90 dark:bg-[#0D131F]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]"
    >
      <div className="max-w-3xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
        {/* 1. App Logo (opens Exit confirmation modal) */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => {
            hapticTap();
            playClickSound();
            onHomeClick();
          }}
          className="flex items-center gap-2.5 min-h-[44px] py-1 pr-2 rounded-xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          title={t(lang, 'headerExitTitle')}
          aria-label={t(lang, 'headerExitTitle')}
        >
          <BrandLogo size={36} className="shrink-0 drop-shadow-sm" />
          <div className="flex flex-col leading-none">
            <span className="font-display font-extrabold text-[15px] sm:text-base tracking-tight text-slate-900 dark:text-white">
              {t(lang, 'appTitle')}
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              {t(lang, 'appSubtitle')}
            </span>
          </div>
        </motion.button>

        {/* Right Controls: ONLY Language Switch + Settings */}
        <div className="flex items-center gap-1.5">
          {/* 2. Language Switch Button */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              hapticTap();
              playClickSound();
              onToggleLanguage();
            }}
            className="h-11 min-w-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 font-mono font-bold text-xs tracking-wider flex items-center justify-center transition-colors"
            title={t(lang, 'headerLangTitle')}
            aria-label={t(lang, 'headerLangTitle')}
          >
            {lang.toUpperCase()}
          </motion.button>

          {/* 3. Settings Button */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              hapticTap();
              playClickSound();
              onOpenSettings();
            }}
            className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors"
            title={t(lang, 'headerSettingsTitle')}
            aria-label={t(lang, 'headerSettingsTitle')}
          >
            <Settings className="w-5 h-5" />
          </motion.button>
        </div>
      </div>
    </header>
  );
};

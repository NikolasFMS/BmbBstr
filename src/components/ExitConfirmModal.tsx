import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, LogOut, X } from 'lucide-react';
import { AppLanguage, ScreenState } from '../types/game';
import { t } from '../utils/i18n';
import { hapticTap, hapticWarning } from '../utils/haptics';
import { playClickSound } from '../utils/audio';

interface ExitConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmExit: () => void;
  currentScreen: ScreenState;
  language: AppLanguage;
  missionTitle?: string;
  missionId?: number;
}

export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirmExit,
  currentScreen,
  language,
  missionTitle,
  missionId,
}) => {
  const isInGame = currentScreen === 'main-game' || currentScreen === 'secret-deal';
  const isHome = currentScreen === 'select-mission';

  const handleCancel = () => {
    hapticTap();
    playClickSound();
    onClose();
  };

  const handleConfirm = () => {
    hapticWarning();
    playClickSound();
    onConfirmExit();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={handleCancel}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-sm shadow-2xl p-6 text-slate-900 dark:text-slate-100"
          >
            <button
              type="button"
              onClick={handleCancel}
              className="absolute top-4 right-4 w-9 h-9 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
              aria-label={t(language, 'close')}
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-500 border border-amber-500/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="pr-6">
                <h3 id="exit-modal-title" className="font-display font-extrabold text-base leading-tight">
                  {t(language, 'exitTitle')}
                </h3>
                {missionId && !isHome && (
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    #{missionId} {missionTitle}
                  </p>
                )}
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
              {isHome
                ? language === 'ru'
                  ? 'Вы уже находитесь в главном меню выбора миссий.'
                  : 'You are already on the main mission selection screen.'
                : isInGame
                ? t(language, 'exitBodyActive')
                : t(language, 'exitBodySetup')}
            </p>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCancel}
                className="flex-1 h-11 rounded-xl font-bold text-sm bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors"
              >
                {isHome ? t(language, 'close') : t(language, 'exitStayBtn')}
              </button>
              {!isHome && (
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="flex-1 h-11 rounded-xl font-extrabold text-sm bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t(language, 'exitConfirmBtn')}</span>
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

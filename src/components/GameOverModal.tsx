import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Trophy, Skull, RotateCcw, ArrowRight, X } from 'lucide-react';
import { MissionData } from '../data/missionsData';
import { AppLanguage } from '../types/game';
import { t } from '../utils/i18n';
import { hapticTap } from '../utils/haptics';
import { playClickSound } from '../utils/audio';

interface GameOverModalProps {
  status: 'victory' | 'defeat';
  defeatReason?: string;
  mission: MissionData;
  language?: AppLanguage;
  isOpen: boolean;
  onRestart: () => void;
  onNextMission?: () => void;
  onSelectAnotherMission: () => void;
  onDismissModal: () => void;
  onUndoLastStep?: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  status,
  defeatReason,
  mission,
  language = 'ru',
  isOpen,
  onRestart,
  onNextMission,
  onSelectAnotherMission,
  onDismissModal,
  onUndoLastStep,
}) => {
  const isVictory = status === 'victory';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 16 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 w-full max-w-md rounded-3xl p-6 shadow-2xl border text-center space-y-5 bg-[#111827] text-white ${
              isVictory ? 'border-emerald-500/50' : 'border-rose-500/50'
            }`}
          >
            <button
              type="button"
              onClick={onDismissModal}
              className="absolute right-4 top-4 w-9 h-9 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center transition-colors"
              aria-label={t(language, 'close')}
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-3">
              <div
                className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${
                  isVictory
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                }`}
              >
                {isVictory ? <Trophy className="w-8 h-8" /> : <Skull className="w-8 h-8" />}
              </div>

              <div>
                <h2 className="font-display font-extrabold text-2xl leading-tight">
                  {isVictory ? t(language, 'victoryTitle') : t(language, 'defeatTitle')}
                </h2>
                <p className="text-xs font-mono text-slate-400 mt-1">
                  #{mission.id} · {mission.title}
                </p>
              </div>
            </div>

            <div
              className={`p-3.5 rounded-2xl border text-xs sm:text-sm leading-relaxed ${
                isVictory
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/25 text-rose-200'
              }`}
            >
              {isVictory
                ? language === 'ru'
                  ? 'Все необходимые провода обезврежены до срабатывания детонатора!'
                  : 'All required wires have been defused safely!'
                : defeatReason ||
                  (language === 'ru'
                    ? 'Стрелка детонатора достигла нуля.'
                    : 'The detonator reached zero.')}
            </div>

            <div className="space-y-2">
              {isVictory && onNextMission && mission.id < 71 && (
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    playClickSound();
                    onNextMission();
                  }}
                  className="w-full h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <span>
                    {language === 'ru'
                      ? `Следующая миссия (#${mission.id + 1})`
                      : `Next Mission (#${mission.id + 1})`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  playClickSound();
                  onRestart();
                }}
                className="w-full h-11 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{language === 'ru' ? 'Сыграть заново' : 'Replay Mission'}</span>
              </button>

              {!isVictory && onUndoLastStep && (
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    playClickSound();
                    onUndoLastStep();
                  }}
                  className="w-full h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700"
                >
                  {language === 'ru'
                    ? 'Ошиблись при вводе? Откатить детонатор (+1)'
                    : 'Mistap? Undo Detonator (+1)'}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  playClickSound();
                  onSelectAnotherMission();
                }}
                className="w-full h-10 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 text-xs font-semibold transition-colors"
              >
                {language === 'ru' ? 'К выбору миссий' : 'Back to Missions'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

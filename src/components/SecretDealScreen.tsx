import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, EyeOff, Lock, ChevronRight, Play, AlertCircle } from 'lucide-react';
import { Player } from '../game/wireDeck';
import { AppLanguage } from '../types/game';
import { t } from '../utils/i18n';
import { hapticTap, hapticWireCut } from '../utils/haptics';
import { playClickSound, playSnipSound } from '../utils/audio';
import { clearDealStep, loadDealStep, saveDealStep } from '../utils/storage';

interface SecretDealScreenProps {
  players: Player[];
  missionId?: number;
  sessionKey: string;
  language: AppLanguage;
  onFinishDealing: () => void;
}

export const SecretDealScreen: React.FC<SecretDealScreenProps> = ({
  players,
  missionId,
  sessionKey,
  language,
  onFinishDealing,
}) => {
  const [currentPlayerIdx, setCurrentPlayerIdx] = useState<number>(() => {
    const saved = loadDealStep(sessionKey);
    return Math.min(saved, Math.max(0, players.length - 1));
  });
  const [isRevealed, setIsRevealed] = useState<boolean>(false);
  const [showDecimals, setShowDecimals] = useState<boolean>(false);

  useEffect(() => {
    saveDealStep(sessionKey, currentPlayerIdx);
  }, [sessionKey, currentPlayerIdx]);

  const currentPlayer = players[currentPlayerIdx] || players[0];
  const isLastPlayer = currentPlayerIdx >= players.length - 1;

  const handleReveal = () => {
    hapticWireCut();
    playSnipSound();
    setIsRevealed(true);
  };

  const handleNextPlayer = () => {
    hapticTap();
    playClickSound();
    if (isLastPlayer) {
      clearDealStep();
      onFinishDealing();
    } else {
      setIsRevealed(false);
      setCurrentPlayerIdx((prev) => prev + 1);
    }
  };

  return (
    <div className="h-full flex flex-col justify-between gap-3 overflow-hidden">
      {/* Top Progress Strip */}
      <div className="shrink-0 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            {players.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === currentPlayerIdx
                    ? 'w-7 bg-amber-500'
                    : idx < currentPlayerIdx
                    ? 'w-3.5 bg-emerald-500'
                    : 'w-2.5 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
          <div className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
            {t(language, 'dealStepCounter')} {currentPlayerIdx + 1} {t(language, 'dealOf')}{' '}
            {players.length}
          </div>
        </div>

        {isRevealed && (
          <button
            type="button"
            onClick={() => {
              hapticTap();
              setShowDecimals((v) => !v);
            }}
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#131A26] border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-700 dark:text-slate-200"
          >
            {showDecimals ? t(language, 'decimalFormat') : t(language, 'fractionFormat')}
          </button>
        )}
      </div>

      {/* Center Stage (animated flip between privacy lock and wire stands) */}
      <div className="flex-1 min-h-0 flex flex-col justify-center overflow-y-auto">
        <AnimatePresence mode="wait">
          {!isRevealed ? (
            <motion.div
              key={`lock-${currentPlayer.id}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="p-6 rounded-3xl bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800 shadow-lg text-center space-y-5 my-auto"
            >
              <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/12 border border-amber-500/30 text-amber-500 flex items-center justify-center">
                <Lock className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t(language, 'passPhoneTo')}
                </div>
                <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
                  {currentPlayer.name}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xs mx-auto pt-1">
                  {t(language, 'privacyNote')}
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={`rack-${currentPlayer.id}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-3 my-auto"
            >
              <div className="flex items-center justify-between px-1">
                <h1 className="font-display font-extrabold text-xl text-slate-900 dark:text-white truncate">
                  {currentPlayer.name}
                </h1>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                  {t(language, 'rackHint')}
                </span>
              </div>

              {/* Dangerous number alert (Mission 29) */}
              {currentPlayer.dangerousNumber && (
                <div className="p-2.5 rounded-xl bg-rose-500/12 border border-rose-500/40 text-rose-700 dark:text-rose-200 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>
                    {language === 'ru'
                      ? `Тайное опасное число: #${currentPlayer.dangerousNumber}`
                      : `Secret dangerous number: #${currentPlayer.dangerousNumber}`}
                  </span>
                </div>
              )}

              {/* Player Stands */}
              {currentPlayer.stands.map((stand, standIdx) => (
                <div
                  key={stand.id}
                  className="p-3.5 rounded-2xl bg-slate-900 dark:bg-[#0E1525] text-white border border-slate-700/90 space-y-2.5 shadow-lg"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="font-bold text-amber-400 uppercase tracking-wider">
                      {stand.standName}
                    </span>
                    <span className="text-slate-400">{stand.wires.length}</span>
                  </div>

                  {/* Responsive wrapped wire chips grid so everything is visible at a glance */}
                  <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5">
                    {stand.wires.map((wire, wIdx) => {
                      let style = 'bg-blue-600 text-white border-blue-400/80';
                      let label = wire.displayValue;

                      if (wire.type === 'yellow') {
                        style = 'bg-yellow-400 text-slate-950 border-yellow-200';
                        label = showDecimals
                          ? wire.decimalValue
                          : language === 'ru'
                          ? 'ЖЁЛТ'
                          : 'YEL';
                      } else if (wire.type === 'red') {
                        style = 'bg-rose-600 text-white border-rose-300';
                        label = showDecimals
                          ? wire.decimalValue
                          : language === 'ru'
                          ? 'КРАСН'
                          : 'RED';
                      }

                      if (wire.isOutOfOrder) {
                        style = 'bg-indigo-700 text-amber-300 border-amber-400 ring-1 ring-amber-400';
                      }

                      if (wire.isFacingAway) {
                        style = 'bg-purple-800 text-purple-100 border-purple-400';
                        label = '???';
                      }

                      return (
                        <div
                          key={wire.id}
                          className={`h-14 ${standIdx === 0 && wIdx === 0 ? 'w-[45px]' : ''} rounded-xl border flex flex-col items-center justify-between py-1 px-0.5 font-mono shadow-sm ${style}`}
                        >
                          <span className="text-[9px] opacity-75">
                            {wire.isOutOfOrder ? 'X' : `${wIdx + 1}`}
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold leading-none">
                            {label}
                          </span>
                          <span className="text-[8px] font-bold opacity-80 leading-none">
                            {wire.isFacingAway
                              ? language === 'ru'
                                ? 'СКР'
                                : 'HID'
                              : wire.isOutOfOrder
                              ? '[X]'
                              : wire.type !== 'blue' && !showDecimals
                              ? wire.decimalValue
                              : '·'}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {stand.wires.some((w) => w.isFacingAway) && (
                    <p className="text-[11px] text-purple-300 leading-snug">
                      {t(language, 'facingAwayNote')}
                    </p>
                  )}

                  {missionId === 67 && (
                    <p className="text-[11px] text-rose-300 leading-snug">
                      {language === 'ru'
                        ? '#67: по 2 красных провода на каждой подставке. Положите маркеры их значений рядом с подставкой.'
                        : '#67: 2 red wires per stand. Place info tokens with their values next to your stand.'}
                    </p>
                  )}

                  {missionId === 68 && (
                    <p className="text-[11px] text-pink-300 leading-snug">
                      {language === 'ru'
                        ? '#68: по 1 жёлтому на подставке. Положите жетон сердца рядом с одной из подставок.'
                        : '#68: 1 yellow wire per stand. Place your heart token next to one stand.'}
                    </p>
                  )}
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Pinned Thumb-Zone Action */}
      <div className="shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {!isRevealed ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={handleReveal}
            className="w-full h-13 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-extrabold text-sm sm:text-base shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-colors"
          >
            <Eye className="w-5 h-5" />
            <span>{t(language, 'revealRackBtn')}</span>
          </motion.button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                playClickSound();
                setIsRevealed(false);
              }}
              className="h-13 px-4 rounded-2xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5"
              aria-label="Hide"
            >
              <EyeOff className="w-4 h-4" />
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleNextPlayer}
              className="flex-1 h-13 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-extrabold text-sm sm:text-base shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-colors"
            >
              <span>
                {isLastPlayer
                  ? t(language, 'startMissionBtn')
                  : t(language, 'nextPlayerBtn')}
              </span>
              {isLastPlayer ? (
                <Play className="w-4 h-4 fill-white" />
              ) : (
                <ChevronRight className="w-5 h-5" />
              )}
            </motion.button>
          </div>
        )}
      </div>
    </div>
  );
};

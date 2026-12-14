import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ChevronRight,
  Crown,
  AlertTriangle,
  Play,
} from 'lucide-react';
import { MissionData } from '../data/missionsData';
import { AppLanguage } from '../types/game';
import { t } from '../utils/i18n';
import { hapticTap } from '../utils/haptics';
import { playClickSound } from '../utils/audio';

interface PlayerSetupScreenProps {
  mission: MissionData;
  language: AppLanguage;
  initialPlayerCount?: number;
  initialPlayerNames?: string[];
  onBack: () => void;
  onNext: (playerCount: number, playerNames: string[]) => void;
}

export const PlayerSetupScreen: React.FC<PlayerSetupScreenProps> = ({
  mission,
  language,
  initialPlayerCount,
  initialPlayerNames,
  onBack,
  onNext,
}) => {
  const defaultCount = initialPlayerCount ?? (mission.only2Players ? 2 : mission.notFor2Players ? 3 : 4);
  const [playerCount, setPlayerCount] = useState<number>(defaultCount);

  const isMission34 = mission.id === 34;
  const hasEquipmentStep = mission.equipmentList.length > 0 && mission.id !== 18;

  const [playerNames, setPlayerNames] = useState<string[]>(() => {
    if (initialPlayerNames && initialPlayerNames.length >= 2) {
      const padded = [...initialPlayerNames];
      while (padded.length < 5) {
        padded.push(language === 'ru' ? `Сапёр ${padded.length + 1}` : `Sapper ${padded.length + 1}`);
      }
      return padded;
    }
    if (language === 'en') {
      return isMission34
        ? ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5']
        : ['Captain', 'Sapper 2', 'Sapper 3', 'Sapper 4', 'Sapper 5'];
    }
    return isMission34
      ? ['Игрок 1', 'Игрок 2', 'Игрок 3', 'Игрок 4', 'Игрок 5']
      : ['Капитан', 'Сапёр 2', 'Сапёр 3', 'Сапёр 4', 'Сапёр 5'];
  });

  const startDetonator = mission.startDetonator[playerCount] || playerCount;
  const standsDesc =
    playerCount === 2
      ? '2 + 2'
      : playerCount === 3
      ? '2 + 1 + 1'
      : `${playerCount} × 1`;

  const handleNameChange = (idx: number, val: string) => {
    setPlayerNames((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
  };

  const handleContinue = () => {
    hapticTap();
    playClickSound();
    const cleaned = playerNames.slice(0, playerCount).map((n, i) => {
      const trimmed = n.trim();
      if (trimmed) return trimmed;
      return language === 'ru' ? `Сапёр ${i + 1}` : `Sapper ${i + 1}`;
    });
    onNext(playerCount, cleaned);
  };

  return (
    <div className="h-full flex flex-col justify-between gap-3 overflow-hidden">
      {/* Top Compact Step Bar */}
      <div className="shrink-0 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            hapticTap();
            playClickSound();
            onBack();
          }}
          className="w-11 h-11 rounded-xl bg-white dark:bg-[#131A26] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label={t(language, 'back')}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-mono font-bold text-amber-600 dark:text-amber-400 truncate">
            #{mission.id} · {hasEquipmentStep ? t(language, 'stepPlayersSub') : t(language, 'stepPlayersOnlySub')}
          </div>
          <h1 className="font-display font-extrabold text-base sm:text-lg text-slate-900 dark:text-white truncate">
            {mission.title}
          </h1>
        </div>
      </div>

      {/* Main Content Area — Sized cleanly to fit 1 mobile viewport */}
      <div className="flex-1 min-h-0 flex flex-col justify-center gap-3 overflow-y-auto">
        {/* Player Count 2..5 */}
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t(language, 'playerCountLabel')}
            </span>
            {mission.notFor2Players && (
              <span className="text-[11px] font-semibold text-rose-500">3–5 {t(language, 'playersUnit')}</span>
            )}
            {mission.only2Players && (
              <span className="text-[11px] font-semibold text-pink-500">2 {t(language, 'playersUnit')}</span>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[2, 3, 4, 5].map((cnt) => {
              const disabled =
                (cnt === 2 && Boolean(mission.notFor2Players)) ||
                (cnt !== 2 && Boolean(mission.only2Players));
              const active = playerCount === cnt;

              return (
                <motion.button
                  key={cnt}
                  type="button"
                  disabled={disabled}
                  whileTap={disabled ? undefined : { scale: 0.94 }}
                  onClick={() => {
                    hapticTap();
                    playClickSound();
                    setPlayerCount(cnt);
                  }}
                  className={`h-12 rounded-xl font-mono font-extrabold text-lg transition-colors border ${
                    disabled
                      ? 'opacity-30 cursor-not-allowed bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
                      : active
                      ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700/80 hover:border-amber-500/40'
                  }`}
                >
                  {cnt}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Player Names Grid (compact 2-col on wider or clean rows for 2-5 players) */}
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800 space-y-2">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t(language, 'playerNamesLabel')}
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {Array.from({ length: playerCount }).map((_, idx) => (
              <div key={idx} className="relative flex items-center">
                <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono font-bold text-xs flex items-center justify-center absolute left-2 pointer-events-none">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={playerNames[idx]}
                  onChange={(e) => handleNameChange(idx, e.target.value)}
                  className="w-full h-11 pl-11 pr-9 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 text-[16px] sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                  placeholder={`${t(language, 'dealStepCounter')} ${idx + 1}`}
                />
                {idx === 0 && !isMission34 && (
                  <Crown
                    className="w-4 h-4 text-amber-500 absolute right-3 pointer-events-none"
                    aria-label={t(language, 'captainBadge')}
                  />
                )}
              </div>
            ))}
          </div>

          {isMission34 && (
            <div className="flex items-start gap-2 pt-1 text-[11px] text-rose-600 dark:text-rose-400 font-medium">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{t(language, 'm34Warning')}</span>
            </div>
          )}
        </div>

        {/* Clean 3-Stat Tactical Summary Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="p-2.5 rounded-xl bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t(language, 'detonatorLabel')}
            </div>
            <div className="font-mono font-extrabold text-base text-rose-600 dark:text-rose-400 mt-0.5">
              {startDetonator} → 0
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t(language, 'standsLabel')}
            </div>
            <div className="font-mono font-extrabold text-base text-slate-900 dark:text-white mt-0.5">
              {standsDesc}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800 text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t(language, 'equipmentLabel')}
            </div>
            <div className="font-mono font-extrabold text-base text-blue-600 dark:text-blue-400 mt-0.5">
              {mission.id === 18
                ? '1'
                : mission.equipmentList.length > 0
                ? `${Math.min(playerCount, mission.equipmentList.length)}`
                : '0'}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Pinned Thumb-Zone CTA */}
      <div className="shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={handleContinue}
          className="w-full h-13 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-extrabold text-sm sm:text-base shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-colors"
        >
          {hasEquipmentStep ? (
            <>
              <span>{t(language, 'startToEquipment')}</span>
              <ChevronRight className="w-5 h-5" />
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-slate-950" />
              <span>{t(language, 'startToDeal')}</span>
            </>
          )}
        </motion.button>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Search,
  Play,
  Info,
  CheckCircle2,
  Headphones,
  Clock,
  Trash2,
  ChevronRight,
  X,
  ArrowLeft,
} from 'lucide-react';
import { MISSIONS_DATA, MissionData } from '../data/missionsData';
import { ActiveGameState, AppLanguage } from '../types/game';
import { loadMissionHistory } from '../utils/storage';
import { t } from '../utils/i18n';
import { hapticTap } from '../utils/haptics';
import { playClickSound } from '../utils/audio';

interface MissionSelectScreenProps {
  language: AppLanguage;
  onSelectMission: (mission: MissionData) => void;
  onOpenMissionDetail: (mission: MissionData) => void;
  savedGame: ActiveGameState | null;
  onResumeSavedGame: () => void;
  onDiscardSavedGame: () => void;
  onBackToHome?: () => void;
}

type BoxFilter = 'training' | 'box1' | 'box2' | 'box3' | 'box4' | 'box5' | 'promo';

export const MissionSelectScreen: React.FC<MissionSelectScreenProps> = ({
  language,
  onSelectMission,
  onOpenMissionDetail,
  savedGame,
  onResumeSavedGame,
  onDiscardSavedGame,
  onBackToHome,
}) => {
  const [activeBox, setActiveBox] = useState<BoxFilter>('training');
  const [searchQuery, setSearchQuery] = useState('');

  const completedMissionIds = useMemo(() => {
    const history = loadMissionHistory();
    return new Set(history.filter((h) => h.result === 'victory').map((h) => h.missionId));
  }, [savedGame]);

  const boxes: { id: BoxFilter; label: string; min: number; max: number }[] = [
    { id: 'training', label: t(language, 'boxTraining'), min: 1, max: 8 },
    { id: 'box1', label: t(language, 'box1'), min: 9, max: 19 },
    { id: 'box2', label: t(language, 'box2'), min: 20, max: 30 },
    { id: 'box3', label: t(language, 'box3'), min: 31, max: 42 },
    { id: 'box4', label: t(language, 'box4'), min: 43, max: 54 },
    { id: 'box5', label: t(language, 'box5'), min: 55, max: 66 },
    { id: 'promo', label: t(language, 'boxPromo'), min: 67, max: 71 },
  ];

  const filteredMissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return MISSIONS_DATA.filter(
        (m) =>
          String(m.id) === q ||
          `#${m.id}` === q ||
          m.title.toLowerCase().includes(q) ||
          (m.mechanicTag || '').toLowerCase().includes(q)
      );
    }
    const current = boxes.find((b) => b.id === activeBox) || boxes[0];
    return MISSIONS_DATA.filter((m) => m.id >= current.min && m.id <= current.max);
  }, [activeBox, searchQuery]);

  const hasResumableGame = Boolean(savedGame && savedGame.status === 'playing');

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      {/* Compact Active Game Resume Bar (only when an unfinished match exists) */}
      {hasResumableGame && savedGame && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="shrink-0 p-3 rounded-2xl bg-slate-900 dark:bg-[#151E30] border border-amber-500/40 text-white flex items-center justify-between gap-2.5 shadow-md"
        >
          <button
            type="button"
            onClick={() => {
              hapticTap();
              playClickSound();
              onResumeSavedGame();
            }}
            className="flex-1 min-w-0 flex items-center gap-3 text-left"
          >
            <span className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 font-mono font-extrabold text-sm flex items-center justify-center shrink-0">
              #{savedGame.missionId}
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                {t(language, 'resumeGame')}
              </div>
              <div className="text-sm font-bold text-white truncate">
                {savedGame.mission.title}
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                {savedGame.playerCount} {t(language, 'playersUnit')} · {t(language, 'detonatorShort')}{' '}
                {savedGame.detonatorPosition}/{savedGame.startDetonator}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                playClickSound();
                onResumeSavedGame();
              }}
              className="h-10 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-1 transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-slate-950" />
              <span>{t(language, 'resumeContinue')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                hapticTap();
                onDiscardSavedGame();
              }}
              className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-rose-600/80 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
              aria-label={t(language, 'reset')}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}

      {/* Compact Search + Box Filter Controls */}
      <div className="shrink-0 space-y-2.5">
        <div className="flex items-center gap-2">
          {onBackToHome && (
            <button
              type="button"
              onClick={() => {
                hapticTap();
                playClickSound();
                onBackToHome();
              }}
              className="w-11 h-11 rounded-xl bg-white dark:bg-[#131A26] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={t(language, 'back')}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(language, 'searchMissions')}
              className="w-full h-11 pl-10 pr-10 rounded-xl bg-white dark:bg-[#131A26] border border-slate-200 dark:border-slate-800 text-[16px] sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center"
                aria-label={t(language, 'close')}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Horizontal Box Tabs */}
        {!searchQuery && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {boxes.map((box) => {
              const isActive = activeBox === box.id;
              return (
                <button
                  key={box.id}
                  type="button"
                  onClick={() => {
                    hapticTap();
                    playClickSound();
                    setActiveBox(box.id);
                  }}
                  className={`shrink-0 h-9 px-3.5 rounded-xl font-mono font-bold text-xs transition-colors border ${
                    isActive
                      ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-400 shadow-sm'
                      : 'bg-white dark:bg-[#131A26] text-slate-600 dark:text-slate-300 border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {box.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bounded Scrollable Mission List (keeps outer viewport strictly 100dvh) */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2">
        {filteredMissions.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-sm font-medium text-slate-500 dark:text-slate-400">
            {t(language, 'noMissionsFound')}
          </div>
        ) : (
          filteredMissions.map((mission) => {
            const isCompleted = completedMissionIds.has(mission.id);
            const hasYellow = mission.yellowCount > 0;
            const hasRed = mission.redCount > 0;

            return (
              <motion.div
                key={mission.id}
                whileTap={{ scale: 0.985 }}
                className="group rounded-2xl bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800/90 hover:border-amber-500/60 dark:hover:border-amber-500/50 transition-colors flex items-stretch overflow-hidden"
              >
                {/* Main Card Tap Area -> Select Mission */}
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    playClickSound();
                    onSelectMission(mission);
                  }}
                  className="flex-1 min-w-0 p-3 flex items-center gap-3 text-left"
                >
                  {/* Mission Number Block */}
                  <div
                    className={`w-11 h-11 rounded-xl font-mono font-extrabold text-sm flex items-center justify-center shrink-0 border ${
                      isCompleted
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                        : 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : `#${mission.id}`}
                  </div>

                  {/* Title & Inline Spec Line (zero pill sandwiches) */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400 shrink-0">
                        #{mission.id}
                      </span>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {mission.title}
                      </h3>
                    </div>

                    <div className="mt-1 flex items-center gap-2.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      <span className="text-blue-600 dark:text-blue-400 font-semibold">
                        1–{mission.blueMax}
                      </span>
                      {hasYellow && (
                        <span className="text-amber-600 dark:text-yellow-400 font-semibold">
                          {mission.yellowCount}Y
                        </span>
                      )}
                      {hasRed && (
                        <span className="text-rose-600 dark:text-rose-400 font-semibold">
                          {mission.redCount}R
                        </span>
                      )}
                      {mission.timerMinutes && (
                        <span className="inline-flex items-center gap-0.5 text-slate-600 dark:text-slate-300">
                          <Clock className="w-3 h-3" />
                          {mission.timerMinutes}m
                        </span>
                      )}
                      {mission.audioFile && (
                        <span className="inline-flex items-center gap-0.5 text-indigo-500 dark:text-indigo-400">
                          <Headphones className="w-3 h-3" />
                          MP3
                        </span>
                      )}
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-500 shrink-0 transition-colors" />
                </button>

                {/* Briefing Info Button */}
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    playClickSound();
                    onOpenMissionDetail(mission);
                  }}
                  className="w-12 shrink-0 border-l border-slate-100 dark:border-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-500 dark:text-slate-400 hover:text-amber-500 flex items-center justify-center transition-colors"
                  title={t(language, 'briefingBtn')}
                  aria-label={`${t(language, 'briefingBtn')} #${mission.id}`}
                >
                  <Info className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};

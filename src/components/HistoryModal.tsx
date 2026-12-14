import React from 'react';
import { X, Trophy, Skull, History, Calendar, Users } from 'lucide-react';
import { MissionHistoryRecord, loadMissionHistory } from '../utils/storage';
import { hapticTap } from '../utils/haptics';
import { playClickSound } from '../utils/audio';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const history = loadMissionHistory();

  const handleClose = () => {
    hapticTap();
    playClickSound();
    onClose();
  };

  const victories = history.filter((h) => h.result === 'victory').length;
  const defeats = history.filter((h) => h.result === 'defeat').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md max-h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Журнал операций
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                История пройденных миссий
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Закрыть журнал"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-2 gap-3 p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 text-center">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <Trophy className="w-4 h-4" />
              Побед
            </div>
            <div className="text-xl font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
              {victories}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
            <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
              <Skull className="w-4 h-4" />
              Взрывов
            </div>
            <div className="text-xl font-black text-rose-700 dark:text-rose-300 mt-0.5">
              {defeats}
            </div>
          </div>
        </div>

        {/* History List */}
        <div className="p-4 overflow-y-auto space-y-2 flex-1">
          {history.length === 0 ? (
            <div className="py-12 text-center text-slate-400 dark:text-slate-500 text-xs">
              История пока пуста. Завершите первую миссию!
            </div>
          ) : (
            history.map((rec, index) => {
              const isVictory = rec.result === 'victory';
              const dateStr = new Date(rec.timestamp).toLocaleDateString('ru-RU', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={index}
                  className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-colors ${
                    isVictory
                      ? 'bg-emerald-500/5 border-emerald-500/20 text-slate-800 dark:text-slate-200'
                      : 'bg-rose-500/5 border-rose-500/20 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="font-bold flex items-center gap-1.5">
                      <span className="text-amber-500 font-black">
                        #{rec.missionId}
                      </span>
                      <span>{rec.missionTitle}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {rec.playerCount} игр.
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {dateStr}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center gap-1 ${
                      isVictory
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isVictory ? (
                      <>
                        <Trophy className="w-3.5 h-3.5" />
                        Успех
                      </>
                    ) : (
                      <>
                        <Skull className="w-3.5 h-3.5" />
                        Взрыв
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex justify-end">
          <button
            onClick={handleClose}
            className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-colors"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};

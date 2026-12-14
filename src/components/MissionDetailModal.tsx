import React, { useState } from 'react';
import { X, Play, Clock, ShieldAlert, Sparkles, AlertTriangle, Layers, FileText, ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';
import { MissionData } from '../data/missionsData';
import { EQUIPMENT_CARDS } from '../data/equipmentData';
import { MissionAudioPlayer } from './MissionAudioPlayer';
import { hapticTap } from '../utils/haptics';
import { playClickSound } from '../utils/audio';

interface MissionDetailModalProps {
  mission: MissionData | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectMission?: (mission: MissionData) => void;
}

export const MissionDetailModal: React.FC<MissionDetailModalProps> = ({
  mission,
  isOpen,
  onClose,
  onSelectMission,
}) => {
  const [showFullCardText, setShowFullCardText] = useState(false);

  if (!isOpen || !mission) return null;

  const handleClose = () => {
    hapticTap();
    playClickSound();
    onClose();
  };

  const handleSelect = () => {
    if (onSelectMission) {
      hapticTap();
      playClickSound();
      onSelectMission(mission);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl max-h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between bg-slate-50 dark:bg-slate-900/50">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 font-black text-xs border border-amber-500/20">
                #{mission.id}
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {mission.box}
              </span>
              {mission.mechanicTag && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold border border-indigo-500/20">
                  {mission.mechanicTag}
                </span>
              )}
              {mission.audioFile && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold border border-rose-500/30 flex items-center gap-1">
                  <span>🔊</span> Аудиомиссия
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
              {mission.title}
            </h2>
            {mission.subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic mt-0.5">
                {mission.subtitle}
              </p>
            )}
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Закрыть"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm">
          {/* Audio Player (if mission has audio track) */}
          {mission.audioFile && (
            <MissionAudioPlayer
              missionId={mission.id}
              audioFile={mission.audioFile}
              transcript={mission.audioTranscript}
            />
          )}

          {/* Wire Specs Banner */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20">
              <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase">
                Синие
              </div>
              <div className="font-black text-base text-blue-700 dark:text-blue-300">
                {mission.blueCount} шт.
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                1..{mission.blueMax}
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
              <div className="text-[10px] font-bold text-yellow-700 dark:text-yellow-400 uppercase">
                Жёлтые
              </div>
              <div className="font-black text-base text-yellow-700 dark:text-yellow-300">
                {mission.yellowText}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                1.1..11.1
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
              <div className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase">
                Красные
              </div>
              <div className="font-black text-base text-rose-600 dark:text-rose-300">
                {mission.redText}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                1.5..11.5
              </div>
            </div>
          </div>

          {/* Description */}
          {mission.description && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-700 dark:text-slate-300 mb-1 text-xs">
                Описание миссии
              </h3>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {mission.description}
              </p>
            </div>
          )}

          {/* Rules */}
          {mission.rules && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <h3 className="font-bold text-amber-700 dark:text-amber-400 mb-1 flex items-center gap-1.5 text-xs">
                <Sparkles className="w-4 h-4" />
                Особые правила миссии
              </h3>
              <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                {mission.rules}
              </p>
            </div>
          )}

          {/* Setup Instructions */}
          {mission.setupRules && (
            <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <h3 className="font-bold text-slate-900 dark:text-white mb-1.5 flex items-center gap-1.5 text-xs">
                <Layers className="w-4 h-4 text-indigo-500" />
                Подготовка к партии
              </h3>
              <div className="text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                {mission.setupRules}
              </div>
            </div>
          )}

          {/* Sequence Card */}
          {mission.sequenceCard && (
            <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
              <h3 className="font-bold text-indigo-600 dark:text-indigo-400 mb-1 text-xs">
                Карта последовательности (Sequence)
              </h3>
              <p className="text-slate-600 dark:text-slate-300">
                Сторона: <strong>{mission.sequenceCard.side}</strong> | Длина цепочки: <strong>{mission.sequenceCard.length} чисел</strong>.
                Числа необходимо перерезать строго по цепочке!
              </p>
            </div>
          )}

          {/* Timer */}
          {mission.timerMinutes && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center gap-2">
              <Clock className="w-5 h-5 text-rose-500 shrink-0" />
              <div>
                <h4 className="font-bold text-rose-600 dark:text-rose-400 text-xs">
                  Ограничение по времени: {mission.timerMinutes} минут
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Встроенный таймер запустится при старте миссии. Свободный порядок хода!
                </p>
              </div>
            </div>
          )}

          {/* Duel Notes */}
          {mission.duelNotes && (
            <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/20">
              <h3 className="font-bold text-violet-700 dark:text-violet-400 mb-1 text-xs">
                Особенности при игре вдвоём (2 игрока)
              </h3>
              <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line text-xs">
                {mission.duelNotes}
              </p>
            </div>
          )}

          {/* Equipment available */}
          {mission.equipmentList.length > 0 && (
            <div>
              <h3 className="font-bold text-slate-700 dark:text-slate-300 mb-2 text-xs">
                Доступное снаряжение в миссии:
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {mission.equipmentList.map((eqId) => {
                  const eq = EQUIPMENT_CARDS.find((c) => c.id === eqId);
                  return (
                    <div
                      key={eqId}
                      className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] border border-slate-200 dark:border-slate-700"
                    >
                      <span className="font-bold text-indigo-600 dark:text-indigo-400 mr-1">
                        #{eqId}
                      </span>
                      <span className="text-slate-800 dark:text-slate-200">
                        {eq ? eq.title : `Снаряжение #${eqId}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tips */}
          {mission.tips && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs italic">
              <strong>Совет сапёрам:</strong> {mission.tips}
            </div>
          )}

          {/* FAQ Official Errata & Clarifications */}
          {mission.faqNotes && (
            <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-950 dark:text-sky-200 text-xs">
              <h3 className="font-bold text-sky-700 dark:text-sky-400 mb-1 flex items-center gap-1.5 text-xs">
                <HelpCircle className="w-4 h-4 text-sky-500 shrink-0" />
                Официальные пояснения и FAQ к миссии #{mission.id}
              </h3>
              <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed text-[11px] sm:text-xs">
                {mission.faqNotes}
              </p>
            </div>
          )}

          {/* Full Original Card Text (from physical card) */}
          {mission.cardRawText && (
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-900/60">
              <button
                onClick={() => {
                  hapticTap();
                  setShowFullCardText(!showFullCardText);
                }}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-left text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-500" />
                  Полный текст оригинальной карточки миссии
                </span>
                {showFullCardText ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>
              {showFullCardText && (
                <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 text-[11px] leading-relaxed font-sans text-slate-600 dark:text-slate-300 whitespace-pre-line bg-white dark:bg-slate-950/50 select-text max-h-60 overflow-y-auto">
                  {mission.cardRawText}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between">
          <button
            onClick={handleClose}
            className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 font-semibold text-xs sm:text-sm transition-colors"
          >
            Закрыть
          </button>
          {onSelectMission && (
            <button
              onClick={handleSelect}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-600 hover:to-rose-700 text-white font-bold text-xs sm:text-sm shadow-md flex items-center gap-2 transition-all active:scale-95"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Выбрать миссию</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

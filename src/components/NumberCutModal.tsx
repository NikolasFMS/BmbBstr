import React from 'react';
import { X, Scissors, CheckCircle2, Wrench, Plus, Minus, AlertCircle } from 'lucide-react';
import { EQUIPMENT_CARDS } from '../data/equipmentData';
import { hapticTap, hapticWireCut } from '../utils/haptics';
import { playClickSound, playSnipSound, playEquipmentUnlockSound } from '../utils/audio';

interface NumberCutModalProps {
  numberVal: number;
  currentCuts: number; // 0..4
  isOpen: boolean;
  onClose: () => void;
  onUpdateCuts: (numberVal: number, newCuts: number) => void;
  isEquipmentMission: boolean;
}

export const NumberCutModal: React.FC<NumberCutModalProps> = ({
  numberVal,
  currentCuts,
  isOpen,
  onClose,
  onUpdateCuts,
  isEquipmentMission,
}) => {
  if (!isOpen) return null;

  const equipment = EQUIPMENT_CARDS.find((c) => c.id === numberVal);
  const isCompleted = currentCuts === 4;
  const isEquipmentUnlocked = currentCuts >= 2;

  const handleSetCuts = (val: number) => {
    const clamped = Math.max(0, Math.min(4, val));
    if (clamped !== currentCuts) {
      if (clamped > currentCuts) {
        hapticWireCut();
        playSnipSound();
        if (clamped === 2 && isEquipmentMission) {
          setTimeout(playEquipmentUnlockSound, 120);
        }
      } else {
        hapticTap();
        playClickSound();
      }
      onUpdateCuts(numberVal, clamped);
    }
  };

  const handleClose = () => {
    hapticTap();
    playClickSound();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white font-black text-lg flex items-center justify-center shadow-md shadow-blue-500/25">
              {numberVal}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Провода с числом {numberVal}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Всего в игре 4 экземпляра
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Закрыть"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal body */}
        <div className="p-5 space-y-4">
          {/* Status banner */}
          <div
            className={`p-3.5 rounded-2xl border text-center transition-all ${
              isCompleted
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
            }`}
          >
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Статус перерезания
            </div>
            <div className="text-2xl font-black mt-0.5 flex items-center justify-center gap-2">
              <span>{currentCuts} из 4 перерезано</span>
              {isCompleted && (
                <CheckCircle2 className="w-6 h-6 text-emerald-500 animate-in zoom-in" />
              )}
            </div>
            {isCompleted && (
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                Маркер подтверждения установлен! Число полностью обезврежено.
              </div>
            )}
          </div>

          {/* Direct selection buttons: 0, 1, 2, 3, 4 */}
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-center">
              Выберите количество перерезанных:
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[0, 1, 2, 3, 4].map((cnt) => (
                <button
                  key={cnt}
                  onClick={() => handleSetCuts(cnt)}
                  className={`py-3 rounded-xl font-black text-sm transition-all ${
                    currentCuts === cnt
                      ? cnt === 4
                        ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30 scale-105'
                        : 'bg-blue-600 text-white shadow-md shadow-blue-600/30 scale-105'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>
          </div>

          {/* Stepper buttons (+ / -) */}
          <div className="flex items-center gap-2">
            <button
              disabled={currentCuts <= 0}
              onClick={() => handleSetCuts(currentCuts - 1)}
              className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center gap-1 transition-colors border border-slate-200 dark:border-slate-700"
            >
              <Minus className="w-4 h-4" />
              <span>Минус 1</span>
            </button>
            <button
              disabled={currentCuts >= 4}
              onClick={() => handleSetCuts(currentCuts + 1)}
              className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-30 disabled:pointer-events-none text-white font-bold text-xs flex items-center justify-center gap-1 transition-colors shadow-md shadow-blue-600/20"
            >
              <Scissors className="w-4 h-4" />
              <span>Перерезать (+1)</span>
            </button>
          </div>

          {/* Equipment Unlocked Notice */}
          {equipment && isEquipmentMission && (
            <div
              className={`p-3 rounded-2xl border text-xs space-y-1 transition-all ${
                isEquipmentUnlocked
                  ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-900 dark:text-indigo-200'
                  : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold flex items-center gap-1">
                  <Wrench className="w-3.5 h-3.5 text-indigo-500" />
                  Снаряжение: #{equipment.id} «{equipment.title}»
                </span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    isEquipmentUnlocked
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isEquipmentUnlocked ? 'Разблокировано!' : 'Нужно 2 среза'}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed opacity-90">
                {equipment.effect}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex justify-end">
          <button
            onClick={handleClose}
            className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 font-bold text-xs transition-colors"
          >
            Готово
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Lock,
  CheckCircle2,
  Sparkles,
  Shuffle,
  Edit2,
  AlertTriangle,
  RotateCw,
} from 'lucide-react';
import { SequenceCardState, SequenceStepState, WireCutRecord } from '../types/game';
import { hapticTap, hapticWireCut } from '../utils/haptics';
import { playClickSound, playSnipSound } from '../utils/audio';

interface SequenceCardWidgetProps {
  sequenceState: SequenceCardState;
  blueCuts: WireCutRecord;
  blueMax: number;
  missionId: number;
  onUpdateSequenceState: (updated: SequenceCardState) => void;
  onSelectNumberForCut?: (num: number) => void;
}

export const SequenceCardWidget: React.FC<SequenceCardWidgetProps> = ({
  sequenceState,
  blueCuts,
  blueMax,
  missionId,
  onUpdateSequenceState,
  onSelectNumberForCut,
}) => {
  const [editingStepIndex, setEditingStepIndex] = useState<number | null>(null);

  const { side, length, direction, steps } = sequenceState;
  const reqCuts = side === 'B' ? 4 : 2;

  // Ordered list of step indices according to direction
  const orderedIndices =
    direction === 'reverse'
      ? Array.from({ length }, (_, i) => length - 1 - i)
      : Array.from({ length }, (_, i) => i);

  // Determine lock & completion status for each step
  const getStepStatus = (index: number) => {
    const step = steps[index];
    if (!step || step.targetNumber === null) {
      return { isCompleted: false, isLocked: false, cuts: 0, prevLetter: null };
    }

    const cuts = blueCuts[step.targetNumber] || 0;
    const isCompleted = cuts >= reqCuts;

    // Position of this step in the current direction order
    const orderPos = orderedIndices.indexOf(index);
    if (orderPos === 0) {
      return { isCompleted, isLocked: false, cuts, prevLetter: null };
    }

    // Check if any previous step in the order is incomplete
    for (let p = 0; p < orderPos; p++) {
      const prevIdx = orderedIndices[p];
      const prevStep = steps[prevIdx];
      const prevCuts = prevStep?.targetNumber ? blueCuts[prevStep.targetNumber] || 0 : 0;
      if (prevCuts < reqCuts) {
        return {
          isCompleted,
          isLocked: true,
          cuts,
          prevLetter: prevStep.letter,
          prevNum: prevStep.targetNumber,
        };
      }
    }

    return { isCompleted, isLocked: false, cuts, prevLetter: null };
  };

  // Toggle direction (for Mission #36)
  const handleToggleDirection = () => {
    hapticTap();
    playClickSound();
    const nextDir = direction === 'reverse' ? 'forward' : 'reverse';
    onUpdateSequenceState({
      ...sequenceState,
      direction: nextDir,
    });
  };

  // Re-randomize sequence numbers
  const handleRandomizeNumbers = () => {
    hapticTap();
    playClickSound();

    const pool: number[] = [];
    for (let n = 1; n <= blueMax; n++) {
      pool.push(n);
    }
    // Fisher-Yates shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const updatedSteps: SequenceStepState[] = steps.map((s, idx) => ({
      ...s,
      targetNumber: pool[idx] || idx + 1,
    }));

    onUpdateSequenceState({
      ...sequenceState,
      steps: updatedSteps,
    });
  };

  // Select number for step
  const handlePickNumberForStep = (stepIndex: number, newNum: number) => {
    hapticTap();
    playClickSound();

    const updatedSteps = steps.map((s, idx) => {
      if (idx === stepIndex) {
        return { ...s, targetNumber: newNum };
      }
      return s;
    });

    onUpdateSequenceState({
      ...sequenceState,
      steps: updatedSteps,
    });
    setEditingStepIndex(null);
  };

  return (
    <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-slate-50 dark:to-slate-900 border border-indigo-500/25 shadow-sm space-y-2.5">
      {/* Header row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-black text-[11px] px-2 py-0.5 rounded-lg bg-indigo-600 text-white shadow-xs">
            Карта порядка ({side})
          </span>
          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            {side === 'A' ? 'Мин. 2 среза на число' : 'Все 4 среза на число'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {missionId === 36 && (
            <button
              onClick={handleToggleDirection}
              className="px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 hover:bg-indigo-200 dark:hover:bg-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold text-[10px] flex items-center gap-1 border border-indigo-300 dark:border-indigo-700 active:scale-95 transition-all"
              title="Переключить направление цепочки (Капитан)"
            >
              {direction === 'reverse' ? (
                <>
                  <ArrowLeft className="w-3 h-3 text-indigo-500" />
                  <span>Д → А</span>
                </>
              ) : (
                <>
                  <span>А → Д</span>
                  <ArrowRight className="w-3 h-3 text-indigo-500" />
                </>
              )}
            </button>
          )}

          <button
            onClick={handleRandomizeNumbers}
            className="p-1 rounded-lg text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-white dark:hover:bg-slate-800 transition-colors"
            title="Перемешать числа цепочки"
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Steps visualization: stable physical positions from left to right */}
      <div className="flex items-center gap-1.5 overflow-x-auto p-1">
        {missionId === 36 && direction === 'forward' && (
          <div className="px-2 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs shadow-md flex flex-col items-center justify-center shrink-0 border border-amber-400">
            <span className="text-[9px] uppercase font-bold text-amber-950">Карта</span>
            <span className="text-sm">А</span>
            <ArrowRight className="w-4 h-4 mt-0.5 animate-pulse" />
          </div>
        )}

        <div className="grid grid-cols-5 gap-1.5 flex-1 min-w-[320px]">
          {steps.map((step, origIdx) => {
            const { isCompleted, isLocked, cuts, prevLetter } = getStepStatus(origIdx);
            const num = step.targetNumber;

            let cardStyle =
              'bg-white dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200';
            if (isCompleted) {
              cardStyle =
                'bg-emerald-500/10 dark:bg-emerald-950/40 border-emerald-500/40 text-emerald-900 dark:text-emerald-200 ring-1 ring-emerald-500/30 opacity-70';
            } else if (isLocked) {
              cardStyle =
                'bg-slate-100/80 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 opacity-60';
            } else {
              // Currently active target
              cardStyle =
                'bg-amber-500/15 dark:bg-amber-950/50 border-amber-500/60 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/50 shadow-md scale-102';
            }

            return (
              <div
                key={origIdx}
                className={`relative p-2 rounded-xl border flex flex-col items-center justify-between transition-all ${cardStyle}`}
              >
                {/* Step letter & order arrow */}
                <div className="w-full flex items-center justify-between text-[10px] font-black">
                  <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200">
                    {step.letter}
                  </span>

                  {isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  ) : isLocked ? (
                    <Lock className="w-3 h-3 text-slate-400" />
                  ) : (
                    <span className="text-[9px] px-1 py-0.2 rounded font-bold bg-amber-500/20 text-amber-600 dark:text-amber-400 animate-pulse">
                      ЦЕЛЬ
                    </span>
                  )}
                </div>

                {/* Wire Number button (tap to quick cut or edit) */}
                <div className="my-1 flex items-center gap-1">
                  <button
                    onClick={() => {
                      if (num !== null && onSelectNumberForCut) {
                        onSelectNumberForCut(num);
                      }
                    }}
                    className={`w-9 h-9 rounded-lg font-black text-base flex items-center justify-center border shadow-xs transition-transform active:scale-90 ${
                      isCompleted
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : isLocked
                        ? 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600'
                        : 'bg-blue-600 text-white border-blue-700 hover:bg-blue-500'
                    }`}
                    title={
                      isLocked
                        ? `Число заблокировано! Сначала перережьте ${reqCuts} провода числа [${prevLetter}]`
                        : `Перерезать провод числа ${num}`
                    }
                  >
                    {num ?? '?'}
                  </button>

                  <button
                    onClick={() => setEditingStepIndex(origIdx)}
                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                    title="Изменить число шага"
                  >
                    <Edit2 className="w-2.5 h-2.5" />
                  </button>
                </div>

                {/* Progress dots */}
                <div className="flex items-center gap-0.5 mt-0.5">
                  {Array.from({ length: reqCuts }, (_, dotIdx) => {
                    const isFilled = cuts > dotIdx;
                    return (
                      <span
                        key={dotIdx}
                        className={`w-2 h-2 rounded-full border transition-all ${
                          isFilled
                            ? 'bg-emerald-500 border-emerald-600 shadow-2xs'
                            : 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600'
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="text-[9px] font-bold mt-1 text-slate-500 dark:text-slate-400">
                  {isCompleted ? 'СНЯТА' : `${cuts}/${reqCuts}`}
                </div>
              </div>
            );
          })}
        </div>

        {missionId === 36 && direction === 'reverse' && (
          <div className="px-2 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs shadow-md flex flex-col items-center justify-center shrink-0 border border-amber-400">
            <span className="text-[9px] uppercase font-bold text-amber-950">Карта</span>
            <span className="text-sm">А</span>
            <ArrowLeft className="w-4 h-4 mt-0.5 animate-pulse" />
          </div>
        )}
      </div>

      {/* Quick explanation footer */}
      <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug flex items-center gap-1.5 pt-0.5">
        <Sparkles className="w-3 h-3 text-indigo-500 shrink-0" />
        <span>
          {side === 'A'
            ? 'Нельзя резать следующее число в цепочке, пока у текущего нет минимум 2 срезов.'
            : 'Строгая цепочка: нельзя переходить к следующему числу, пока текущее не срезано полностью (все 4 провода)!'}
        </span>
      </div>

      {/* Modal for editing step number */}
      {editingStepIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl max-w-xs w-full space-y-3">
            <h3 className="font-bold text-xs text-slate-900 dark:text-white flex items-center justify-between">
              <span>Число для шага [{steps[editingStepIndex]?.letter}]:</span>
              <button
                onClick={() => setEditingStepIndex(null)}
                className="text-slate-400 hover:text-slate-600 text-xs"
              >
                Отмена
              </button>
            </h3>

            <div className="grid grid-cols-4 gap-1.5">
              {Array.from({ length: blueMax }, (_, idx) => {
                const n = idx + 1;
                const isSelected = steps[editingStepIndex]?.targetNumber === n;
                return (
                  <button
                    key={n}
                    onClick={() => handlePickNumberForStep(editingStepIndex, n)}
                    className={`h-9 rounded-lg font-bold text-xs flex items-center justify-center border transition-all ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

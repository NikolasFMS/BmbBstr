import React, { useState } from 'react';
import {
  AlertTriangle,
  Lock,
  Unlock,
  Shuffle,
  Eye,
  EyeOff,
  Sparkles,
  HelpCircle,
  Scissors,
  CheckCircle2,
  Skull,
  Wrench,
  Layers,
  ChevronDown,
  ChevronUp,
  Zap,
} from 'lucide-react';
import { ActiveGameState, Box919State, WireCutRecord } from '../types/game';
import { EQUIPMENT_CARDS } from '../data/equipmentData';
import { hapticTap, hapticAlarm, hapticWireCut } from '../utils/haptics';
import { playClickSound, playWarningAlarmSound, playEquipmentUnlockSound, playSnipSound } from '../utils/audio';

interface Box919WidgetProps {
  gameState: ActiveGameState;
  onUpdateGameState: (updated: Partial<ActiveGameState>) => void;
  onSetDetonator: (newPos: number) => void;
  onTriggerDefeat: (reason: string) => void;
  onSelectNumberForCut?: (num: number) => void;
  onTriggerDoubleBottom?: () => void;
}

export const Box919Widget: React.FC<Box919WidgetProps> = ({
  gameState,
  onUpdateGameState,
  onSetDetonator,
  onTriggerDefeat,
  onSelectNumberForCut,
  onTriggerDoubleBottom,
}) => {
  const missionId = gameState.mission.id;
  const boxState: Box919State = gameState.box919State || {};

  // Helper to patch box919State
  const updateBoxState = (patch: Partial<Box919State>) => {
    const updated: Box919State = {
      ...boxState,
      ...patch,
    };
    onUpdateGameState({
      box919State: updated,
      lastUpdated: Date.now(),
    });
  };

  // ----------------------------------------------------
  // Mission 11: Синий на красном (Случайная карта с числом = 4 красных провода)
  // ----------------------------------------------------
  if (missionId === 11) {
    const dangerousNum = boxState.dangerousRedNumber || 7;
    const cuts = gameState.blueCuts[dangerousNum] || 0;

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-950 via-slate-900 to-slate-900 text-white border-2 border-rose-600/70 shadow-lg space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-rose-600 text-white shadow-md shadow-rose-900/40 animate-pulse">
              <Skull className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-rose-300 uppercase tracking-wide">
                  Особая карта: Синий на красном
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-300 font-bold border border-rose-500/40">
                  Мгновенный взрыв
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Все 4 провода этого числа считаются красными ловушками!
              </p>
            </div>
          </div>
        </div>

        {/* Display the active dangerous card */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-rose-500/40">
          <div className="flex items-center gap-3">
            <div className="w-12 h-14 rounded-xl bg-gradient-to-b from-rose-500 to-rose-700 text-white flex flex-col items-center justify-center font-black shadow-lg shadow-rose-950/60 border-2 border-rose-400">
              <span className="text-xl leading-none">{dangerousNum}</span>
              <span className="text-[8px] uppercase tracking-wider opacity-90 mt-0.5">Красный!</span>
            </div>
            <div className="space-y-0.5">
              <div className="text-xs font-black text-rose-200">
                Запретное число: #{dangerousNum}
              </div>
              <div className="text-[11px] text-slate-300">
                Срезов: <strong className={cuts > 0 ? 'text-rose-400' : 'text-slate-400'}>{cuts}/4</strong>
              </div>
              <div className="text-[10px] text-slate-400">
                Раскрыть: только если в руке игрока не осталось других чисел
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              hapticAlarm();
              onTriggerDefeat(`Перерезан провод с запретным числом #${dangerousNum} из карты миссии 11! Бомба сдетонировала.`);
            }}
            className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs shadow-md shadow-rose-950/50 flex items-center gap-1.5 active:scale-95 transition-all"
            title="Зафиксировать ошибку и взрыв"
          >
            <Skull className="w-3.5 h-3.5" />
            <span>Взрыв!</span>
          </button>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 12: Потерянное снаряжение (Карты с числами поверх снаряжения)
  // ----------------------------------------------------
  if (missionId === 12) {
    const covers = boxState.equipmentCoverNumbers || {};

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 text-white border border-indigo-500/30 shadow-lg space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-indigo-500 text-white shadow-md">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-indigo-300 uppercase tracking-wide">
                  Потерянное снаряжение: Двойное условие
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-500/20 text-indigo-300 font-bold border border-indigo-500/40">
                  Миссия #12
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Нужно перерезать 2 провода снаряжения И 2 провода карты-замка
              </p>
            </div>
          </div>
        </div>

        {/* List of active equipment with cover cards */}
        <div className="space-y-2">
          {gameState.equipment.map((eq) => {
            const cardInfo = EQUIPMENT_CARDS.find((c) => c.id === eq.cardId);
            const coverNum = covers[eq.cardId];
            const eqCuts = gameState.blueCuts[eq.cardId] || 0;
            const coverCuts = coverNum ? gameState.blueCuts[coverNum] || 0 : 0;
            const isCoverMet = coverNum ? coverCuts >= 2 : true;
            const isEqMet = eqCuts >= 2;
            const isFullyUnlocked = isEqMet && isCoverMet;

            return (
              <div
                key={eq.cardId}
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                  eq.isUsed
                    ? 'bg-slate-900/60 border-slate-800 opacity-50'
                    : isFullyUnlocked
                    ? 'bg-emerald-950/40 border-emerald-500/50 shadow-sm'
                    : 'bg-slate-800/60 border-slate-700/60'
                }`}
              >
                {/* Equipment Info */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                    #{eq.cardId}
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-bold text-white truncate">
                      {cardInfo ? cardInfo.title : `Снаряжение #${eq.cardId}`}
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                      <span>Срезов #{eq.cardId}: <strong className={isEqMet ? 'text-emerald-400' : 'text-slate-300'}>{eqCuts}/2</strong></span>
                    </div>
                  </div>
                </div>

                {/* Cover Card info */}
                {coverNum && (
                  <div className="flex items-center gap-2 shrink-0">
                    <div
                      className={`px-2 py-1 rounded-lg border text-[11px] font-mono font-bold flex items-center gap-1 ${
                        isCoverMet
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      <span>Замок #{coverNum}:</span>
                      <span>{coverCuts}/2</span>
                      {isCoverMet ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> : <Lock className="w-3 h-3 text-amber-400" />}
                    </div>

                    {isFullyUnlocked && !eq.isUsed && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black animate-pulse">
                        ГОТОВО ⬆
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 13: Код «Красный» (Одновременный перерез 3 красных проводов)
  // ----------------------------------------------------
  if (missionId === 13) {
    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-950 via-slate-900 to-slate-900 text-white border border-rose-500/40 shadow-lg space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-rose-600 text-white shadow-md">
              <Scissors className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-rose-300 uppercase tracking-wide">
                  Код «Красный» (Миссия #13)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-300 font-bold border border-rose-500/40">
                  Спецдействие
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Перерезать 3 красных провода одновременно, указав на них на подставках
              </p>
            </div>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-black/40 border border-rose-500/30 text-[11px] text-slate-300 space-y-1">
          <p>
            • В свой ход любой игрок может попытаться перерезать сразу все <strong>3 красных провода</strong>.
          </p>
          <p>
            • ⚠️ Если хотя бы один из указанных проводов окажется <em>не красным</em> — <strong>МГНОВЕННЫЙ ВЗРЫВ!</strong>
          </p>
          <p>
            • Если у сапёра на руках остались <em>только красные провода</em>, он обязан объявить это действие.
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 14: Особо опасный сапёр (Новичок)
  // ----------------------------------------------------
  if (missionId === 14) {
    const captain = gameState.players.find((p) => p.isCaptain);

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950 via-slate-900 to-slate-900 text-white border border-amber-500/40 shadow-lg space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-amber-500 text-slate-950 shadow-md font-black">
              ⚠️
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-amber-300 uppercase tracking-wide">
                  Особо опасный сапёр: Новичок ({captain?.name || 'Капитан'})
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Ошибка Новичка в «Работе в паре» = немедленный взрыв бомбы!
              </p>
            </div>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-black/40 border border-amber-500/30 text-[11px] text-slate-300">
          Новичок ({captain?.name || 'Капитан'}) не может использовать карту снаряжения <strong>#9 (Стабилизатор)</strong>. Внимательно проверяйте догадки перед ходом новичка!
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 15: Тайное снаряжение (Колода лежит рубашкой вверх, открывается при 4 срезах)
  // ----------------------------------------------------
  if (missionId === 15) {
    const revealedIds = boxState.revealedSecretEquipmentIds || [];

    // Find all numbers that have 4 cuts
    const fullyCutNumbers: number[] = [];
    for (let n = 1; n <= gameState.mission.blueMax; n++) {
      if ((gameState.blueCuts[n] || 0) >= 4) {
        fullyCutNumbers.push(n);
      }
    }

    const handleRevealNextSecretEquipment = () => {
      hapticWireCut();
      playEquipmentUnlockSound();

      // Find an equipment that is not yet revealed
      const nextEq = gameState.equipment.find((eq) => !revealedIds.includes(eq.cardId));
      if (!nextEq) return;

      const newRevealed = [...revealedIds, nextEq.cardId];
      updateBoxState({ revealedSecretEquipmentIds: newRevealed });

      // Unlock that equipment immediately in gameState
      const updatedEqList = gameState.equipment.map((eq) =>
        eq.cardId === nextEq.cardId ? { ...eq, isUnlocked: true } : eq
      );
      onUpdateGameState({ equipment: updatedEqList, lastUpdated: Date.now() });
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-violet-950 via-slate-900 to-slate-900 text-white border border-violet-500/30 shadow-lg space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-violet-600 text-white shadow-md">
              <EyeOff className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-violet-300 uppercase tracking-wide">
                  Тайное снаряжение
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-violet-500/20 text-violet-300 font-bold border border-violet-500/40">
                  Миссия #15
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Карта открывается только при 4 срезах провода одного числа!
              </p>
            </div>
          </div>
        </div>

        {/* Status of secret deck */}
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded-xl bg-black/40 border border-slate-700/60">
            <div className="text-[10px] text-slate-400">Перерезано по 4 шт:</div>
            <div className="text-sm font-black text-emerald-400">
              {fullyCutNumbers.length > 0 ? fullyCutNumbers.map(n => `#${n}`).join(', ') : 'Пока 0'}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-black/40 border border-slate-700/60">
            <div className="text-[10px] text-slate-400">Вскрыто снаряжения:</div>
            <div className="text-sm font-black text-violet-300">
              {revealedIds.length} / {gameState.equipment.length}
            </div>
          </div>
        </div>

        {/* Revealed Equipment List */}
        <div className="space-y-1.5">
          {gameState.equipment.map((eq, idx) => {
            const isRevealed = revealedIds.includes(eq.cardId);
            const cardInfo = EQUIPMENT_CARDS.find((c) => c.id === eq.cardId);

            return (
              <div
                key={eq.cardId}
                className={`p-2 rounded-xl border flex items-center justify-between text-xs ${
                  isRevealed
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-violet-700/60 flex items-center justify-center font-bold text-white text-[10px]">
                    #{idx + 1}
                  </span>
                  {isRevealed ? (
                    <span className="font-bold text-white">
                      «{cardInfo?.title}» (#{eq.cardId})
                    </span>
                  ) : (
                    <span className="italic flex items-center gap-1 text-slate-400">
                      <EyeOff className="w-3 h-3" /> Ящик запечатан (Скрыто)
                    </span>
                  )}
                </div>

                {isRevealed && (
                  <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/30">
                    Доступно ⬆
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {revealedIds.length < gameState.equipment.length && (
          <button
            onClick={handleRevealNextSecretEquipment}
            className="w-full py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs shadow-md shadow-violet-950/50 flex items-center justify-center gap-1.5 transition-all"
          >
            <Unlock className="w-3.5 h-3.5" />
            <span>Вскрыть следующий ящик снаряжения</span>
          </button>
        )}
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 17: Барон Мюнхгаузен (Все маркеры информации Капитана - ЛОЖЬ!)
  // ----------------------------------------------------
  if (missionId === 17) {
    const captain = gameState.players.find((p) => p.isCaptain);

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950 via-slate-900 to-slate-900 text-white border-2 border-amber-500/70 shadow-lg space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-amber-500 text-slate-950 font-black shadow-md">
              🎭
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-amber-300 uppercase tracking-wide">
                  Барон Мюнхгаузен ({captain?.name || 'Капитан'})
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40">
                  Миссия #17
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Все маркеры информации перед подставкой Барона — ЛОЖНЫЕ!
              </p>
            </div>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-black/40 border border-amber-500/30 text-xs text-slate-200 space-y-1.5">
          <div className="flex items-start gap-1.5">
            <span className="text-amber-400 font-bold">•</span>
            <span>
              Маркер перед проводом Барона означает: <strong>«Значение этого провода НЕ такое!»</strong>
            </span>
          </div>
          <div className="flex items-start gap-1.5">
            <span className="text-amber-400 font-bold">•</span>
            <span>
              При неудачной работе в паре с Бароном перед проводом кладётся маркер названного напарником числа (и это ложь).
            </span>
          </div>
          <div className="flex items-start gap-1.5">
            <span className="text-amber-400 font-bold">•</span>
            <span>
              Барону <strong>не полагается Двойной датчик</strong> и он не может использовать снаряжение (кроме #2 Рация и #8 Общий сканер).
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Universal Double bottom widget for missions 9-19
  if (gameState.totalYellowRequired > 0 && onTriggerDoubleBottom) {
    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-yellow-950 via-slate-900 to-slate-900 border-2 border-yellow-500/50 text-white shadow-md space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-yellow-400 text-slate-950 flex items-center justify-center font-black text-xs shadow-sm">
              ⚡️
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-yellow-300 uppercase tracking-wide">
                  Инструмент: Двойное дно
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-yellow-500/20 text-yellow-300 font-bold border border-yellow-500/40">
                  Жёлтый провод
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Возьмите 2 случайные карты снаряжения и добавьте в игру к остальным.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              onTriggerDoubleBottom();
            }}
            className="px-3 py-1.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-xs shadow-sm flex items-center gap-1 shrink-0 active:scale-95 transition-transform"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Взять +2 карты</span>
          </button>
        </div>
      </div>
    );
  }

  return null;
};

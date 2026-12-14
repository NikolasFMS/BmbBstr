import React, { useState } from 'react';
import {
  Sparkles,
  VolumeX,
  Volume2,
  AlertTriangle,
  Lock,
  Unlock,
  EyeOff,
  Eye,
  Hash,
  ShieldAlert,
  RotateCw,
  CheckCircle2,
  Skull,
  Radio,
  Scissors,
  Layers,
  ArrowRight,
  Shuffle,
  Info,
} from 'lucide-react';
import { ActiveGameState, Box2030State, WireCutRecord } from '../types/game';
import { Mission27TokenModal } from './Mission27TokenModal';
import { Mission29SecretModal } from './Mission29SecretModal';
import { hapticTap, hapticAlarm, hapticWireCut } from '../utils/haptics';
import { playClickSound, playWarningAlarmSound, playEquipmentUnlockSound, playSnipSound } from '../utils/audio';

interface Box2030WidgetProps {
  gameState: ActiveGameState;
  onUpdateGameState: (updated: Partial<ActiveGameState>) => void;
  onSetDetonator: (newPos: number) => void;
  onTriggerDefeat: (reason: string) => void;
  onSelectNumberForCut?: (num: number) => void;
}

export const Box2030Widget: React.FC<Box2030WidgetProps> = ({
  gameState,
  onUpdateGameState,
  onSetDetonator,
  onTriggerDefeat,
  onSelectNumberForCut,
}) => {
  const missionId = gameState.mission.id;
  const boxState = gameState.box2030State || {};

  // Mission 22: Absence selector modal/active state
  const [selectedPlayerForAbsence, setSelectedPlayerForAbsence] = useState<number | null>(null);
  // Modal states for Mission 27 and 29 (must stay at top level before conditional returns)
  const [isM27ModalOpen, setIsM27ModalOpen] = useState(false);
  const [isM29ModalOpen, setIsM29ModalOpen] = useState(false);

  // Helper to update box2030State
  const updateBoxState = (patch: Partial<Box2030State>) => {
    const updated: Box2030State = {
      ...boxState,
      ...patch,
    };
    onUpdateGameState({
      box2030State: updated,
      lastUpdated: Date.now(),
    });
  };

  // ----------------------------------------------------
  // Mission 20: Out of Order Marker [X] (Не по порядку)
  // ----------------------------------------------------
  if (missionId === 20) {
    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 text-white border-2 border-indigo-500/50 shadow-md space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              [X]
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-indigo-300 uppercase tracking-wide">
                  Страшный серый волк (Миссия #20)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-500/20 text-indigo-300 font-bold border border-indigo-500/40">
                  Вне порядка
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Правый провод на каждой подставке не отсортирован по возрастанию!
              </p>
            </div>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-black/40 border border-indigo-500/30 text-[11px] text-slate-300 space-y-1">
          <p>
            • Перед крайним правым проводом каждой подставки выложен маркер <strong>«не по порядку» [X]</strong>.
          </p>
          <p>
            • ⚠️ <strong>Игнорирование снаряжения:</strong> на эти провода запрещено применять любое снаряжение (включая личное снаряжение, Супер-детектор #5 и Общий радар #8).
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 21: Even / Odd Token Helper
  // ----------------------------------------------------
  if (missionId === 21) {
    return (
      <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 text-white border border-indigo-500/30 shadow-md space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="w-6 h-6 rounded-lg bg-indigo-500 text-white flex items-center justify-center font-black text-xs">
              ½
            </span>
            <span className="font-black text-xs tracking-wide text-indigo-300">
              ЖЕТОНЫ «ЧЁТ / НЕЧЕТ» (Миссия #21)
            </span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
            Особые маркеры
          </span>
        </div>

        <p className="text-[11px] text-slate-300 leading-snug">
          Вместо точных цифр выкладываются жетоны чётности. Вы объявляете только: <strong>ЧЁТ</strong> или <strong>НЕЧЕТ</strong>!
        </p>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2 rounded-xl bg-blue-500/15 border border-blue-500/30 space-y-1">
            <div className="font-black text-blue-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-400" />
              ЧЁТНЫЕ (6 чисел)
            </div>
            <div className="font-mono text-slate-300 text-[11px]">
              2, 4, 6, 8, 10, 12
            </div>
          </div>

          <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 space-y-1">
            <div className="font-black text-amber-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              НЕЧЁТНЫЕ (6 чисел)
            </div>
            <div className="font-mono text-slate-300 text-[11px]">
              1, 3, 5, 7, 9, 11
            </div>
          </div>
        </div>

        <div className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center gap-2 text-[10px] text-rose-300">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>
            <strong>КРАСНЫЙ ПРОВОД НЕ ИМЕЕТ ЧЁТНОСТИ!</strong> Если сапёр ошибся на красном проводе, жетон чётности НЕ выкладывается.
          </span>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 22: Absence Markers
  // ----------------------------------------------------
  if (missionId === 22) {
    const absenceMarkers = boxState.absenceMarkers || {};

    const handleToggleAbsenceNumber = (playerIdx: number, num: number) => {
      hapticTap();
      playClickSound();
      const current = absenceMarkers[playerIdx] || [];
      let updated: number[];
      if (current.includes(num)) {
        updated = current.filter((n) => n !== num);
      } else {
        if (current.length >= 2) {
          updated = [current[1], num];
        } else {
          updated = [...current, num];
        }
      }
      updateBoxState({
        absenceMarkers: {
          ...absenceMarkers,
          [playerIdx]: updated,
        },
      });
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-850 to-indigo-950 text-white border border-indigo-500/30 shadow-md space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <EyeOff className="w-4 h-4 text-amber-400" />
            <span className="font-black text-xs text-amber-400">
              МАРКЕРЫ ОТСУТСТВИЯ (Миссия #22)
            </span>
          </div>
          <span className="text-[10px] text-slate-400">по 2 числа на сапёра</span>
        </div>

        <p className="text-[11px] text-slate-300 leading-snug">
          Каждый сапёр при подготовке выложил по 2 жетона чисел, которых <strong>НЕТ</strong> на его подставке:
        </p>

        {/* Players Absence Cards */}
        <div className="grid grid-cols-2 gap-2">
          {gameState.players.map((player) => {
            const missing = absenceMarkers[player.id] || [];
            const isEditing = selectedPlayerForAbsence === player.id;

            return (
              <div
                key={player.id}
                onClick={() => setSelectedPlayerForAbsence(isEditing ? null : player.id)}
                className={`p-2 rounded-xl border cursor-pointer transition-all ${
                  isEditing
                    ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/30'
                    : 'bg-white/5 border-white/10 hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-200 mb-1">
                  <span className="truncate">{player.name}</span>
                  <span className="text-[10px] text-amber-400">{missing.length}/2</span>
                </div>

                <div className="flex items-center gap-1.5 min-h-[22px]">
                  {missing.length > 0 ? (
                    missing.map((num) => (
                      <span
                        key={num}
                        className="px-2 py-0.5 rounded-lg bg-rose-500/30 text-rose-300 font-mono font-black text-xs line-through border border-rose-500/40"
                      >
                        #{num}
                      </span>
                    ))
                  ) : (
                    <span className="text-[10px] text-slate-500 italic">Нажмите, чтобы отметить</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Absence Number Picker */}
        {selectedPlayerForAbsence !== null && (
          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-amber-500/40 space-y-2 animate-in fade-in duration-150">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-amber-300">
                Отметьте отсутствующие числа: {gameState.players[selectedPlayerForAbsence]?.name}
              </span>
              <button
                onClick={() => setSelectedPlayerForAbsence(null)}
                className="text-[10px] underline text-slate-400 hover:text-white"
              >
                Готово
              </button>
            </div>

            <div className="grid grid-cols-6 gap-1">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => {
                const isSelected = (absenceMarkers[selectedPlayerForAbsence] || []).includes(num);
                return (
                  <button
                    key={num}
                    onClick={() => handleToggleAbsenceNumber(selectedPlayerForAbsence, num)}
                    className={`py-1 rounded text-xs font-mono font-black border transition-all ${
                      isSelected
                        ? 'bg-rose-600 text-white border-rose-400 line-through scale-105'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 23: Fordwich Special Mission (Code Unlock & Discard)
  // ----------------------------------------------------
  if (missionId === 23) {
    const fordwich = boxState.fordwichCode || {
      targetNumber: 7,
      isUnlocked: false,
      discardedEquipmentCount: 0,
    };

    const targetNum = fordwich.targetNumber;
    const cuts = gameState.blueCuts[targetNum] || 0;
    const isUnlocked = cuts >= 4 || fordwich.isUnlocked;
    const discardedCount = fordwich.discardedEquipmentCount || 0;
    const remainingDeckCount = Math.max(0, 7 - discardedCount);

    const handleUnlockEquipmentNow = () => {
      hapticWireCut();
      playEquipmentUnlockSound();
      updateBoxState({
        fordwichCode: {
          ...fordwich,
          isUnlocked: true,
        },
      });
      // Unlock all remaining equipment cards
      const unlocked = gameState.equipment.map((eq) => ({ ...eq, isUnlocked: true }));
      onUpdateGameState({ equipment: unlocked });
    };

    const handleDiscardEquipmentRound = () => {
      hapticTap();
      playClickSound();
      if (discardedCount >= 7) return;

      const nextDiscarded = discardedCount + 1;
      updateBoxState({
        fordwichCode: {
          ...fordwich,
          discardedEquipmentCount: nextDiscarded,
        },
      });

      // Discard the last equipment card from available
      const updatedEquipment = [...gameState.equipment];
      if (updatedEquipment.length > 0) {
        updatedEquipment.pop();
        onUpdateGameState({ equipment: updatedEquipment, lastUpdated: Date.now() });
      }
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-850 to-indigo-950 text-white border-2 border-indigo-500/40 shadow-md space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Radio className="w-4 h-4 text-amber-400" />
            <span className="font-black text-xs text-amber-400 uppercase tracking-wide">
              Спецоперация в Фордвиче (Миссия #23)
            </span>
          </div>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 ${
              isUnlocked
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
            }`}
          >
            {isUnlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
            {isUnlocked ? 'Снаряжение открыто!' : 'Снаряжение заблокировано'}
          </span>
        </div>

        {/* Code info card */}
        <div className="flex items-center justify-between gap-3 bg-white/5 p-3 rounded-xl border border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-14 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 font-black text-2xl flex flex-col items-center justify-center shadow-md border border-amber-300">
              <span>{targetNum}</span>
              <span className="text-[8px] uppercase tracking-wider font-bold">Код</span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-200">
                Секретный код Фордвича: #{targetNum}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {isUnlocked ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Код взломан! Все оставшиеся карты снаряжения разблокированы.
                  </span>
                ) : (
                  <span>
                    Все 4 провода числа #{targetNum} должны быть перерезаны ОДНОВРЕМЕННО! (Срезов: {cuts}/4)
                  </span>
                )}
              </div>
            </div>
          </div>

          {!isUnlocked && (
            <button
              onClick={handleUnlockEquipmentNow}
              className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs shadow-md animate-pulse shrink-0 active:scale-95"
            >
              Код взломан!
            </button>
          )}
        </div>

        {/* Discard equipment round tracking */}
        {!isUnlocked && (
          <div className="p-2.5 rounded-xl bg-black/40 border border-slate-700/60 flex items-center justify-between text-xs">
            <div>
              <div className="text-[11px] font-bold text-slate-300">
                Колода снаряжения: {remainingDeckCount} из 7 карт
              </div>
              <div className="text-[10px] text-slate-400">
                В конце каждого круга (перед ходом капитана) сбрасывается 1 карта снаряжения
              </div>
            </div>

            <button
              onClick={handleDiscardEquipmentRound}
              disabled={remainingDeckCount <= 0}
              className="px-2.5 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-600 disabled:opacity-40 text-white font-bold text-[11px] shrink-0 transition-colors"
            >
              Сбросить 1 карту (круг завершён)
            </button>
          </div>
        )}
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 24: Quantity Markers [1], [2], [3]
  // ----------------------------------------------------
  if (missionId === 24) {
    return (
      <div className="p-3 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-850 to-indigo-950 text-white border border-indigo-500/30 shadow-md space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Hash className="w-4 h-4 text-amber-400" />
            <span className="font-black text-xs text-amber-400">
              МАРКЕРЫ КОЛИЧЕСТВА (Миссия #24)
            </span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold">
            Группы [1], [2], [3]
          </span>
        </div>

        <p className="text-[11px] text-slate-300 leading-snug">
          Вместо значений используются маркеры количества: они показывают, сколько проводов одного числа стоит в этом блоке подставки.
        </p>

        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="p-1.5 rounded-xl bg-white/5 border border-white/10 font-bold">
            <span className="text-amber-400 font-black text-sm block">[1]</span>
            <span className="text-[10px] text-slate-400">Одиночный</span>
          </div>
          <div className="p-1.5 rounded-xl bg-white/5 border border-white/10 font-bold">
            <span className="text-amber-400 font-black text-sm block">[2]</span>
            <span className="text-[10px] text-slate-400">Пара</span>
          </div>
          <div className="p-1.5 rounded-xl bg-white/5 border border-white/10 font-bold">
            <span className="text-amber-400 font-black text-sm block">[3]</span>
            <span className="text-[10px] text-slate-400">Тройка</span>
          </div>
        </div>

        <div className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-[10px] text-rose-300 flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span>Маркеры количества строго запрещено ставить перед красными проводами!</span>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 25: Silence Game Penalty Button
  // ----------------------------------------------------
  if (missionId === 25) {
    const violations = boxState.silenceViolations || 0;

    const handleSilenceViolation = () => {
      hapticAlarm();
      playWarningAlarmSound();
      const nextViolations = violations + 1;
      updateBoxState({ silenceViolations: nextViolations });
      onSetDetonator(gameState.detonatorPosition - 1);
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-950 via-slate-900 to-slate-900 text-white border border-rose-500/40 shadow-md space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <VolumeX className="w-4 h-4 text-rose-400 animate-pulse" />
            <span className="font-black text-xs text-rose-400 uppercase tracking-wide">
              Молчаливая игра (Миссия #25)
            </span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-mono font-bold">
            Штрафов: {violations}
          </span>
        </div>

        <p className="text-[11px] text-slate-300 leading-snug">
          Абсолютный запрет на произнесение чисел словами! Показывайте на пальцах, стучите по столу.
        </p>

        <button
          onClick={handleSilenceViolation}
          className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md shadow-rose-600/30 active:scale-95 transition-all"
        >
          <Volume2 className="w-4 h-4" />
          <span>Кто-то назвал число вслух! (Детонатор -1)</span>
        </button>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 26: Cards on Table (Открытые карты на столе)
  // ----------------------------------------------------
  if (missionId === 26) {
    // Starts with all 1..12 face-up on table.
    // In active turn, active player flips 1 card face-down and must cut that number!
    // Next player can only cut numbers that are still face-up on table.
    // If all cards become face-down, flip them all back face-up.
    const faceUpNumbers = boxState.revealedTableNumbers || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

    const handleFlipCardFaceDown = (num: number) => {
      hapticTap();
      playClickSound();

      let nextFaceUp = faceUpNumbers.filter((n) => n !== num);
      if (nextFaceUp.length === 0) {
        // If all cards become face-down at beginning of turn, flip all non-completed cards face-up!
        const nonCompleted: number[] = [];
        for (let n = 1; n <= 12; n++) {
          if ((gameState.blueCuts[n] || 0) < 4) {
            nonCompleted.push(n);
          }
        }
        nextFaceUp = nonCompleted.length > 0 ? nonCompleted : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
      }

      updateBoxState({ revealedTableNumbers: nextFaceUp });
      if (onSelectNumberForCut) {
        onSelectNumberForCut(num);
      }
    };

    const handleResetAllFaceUp = () => {
      hapticTap();
      playClickSound();
      const nonCompleted: number[] = [];
      for (let n = 1; n <= 12; n++) {
        if ((gameState.blueCuts[n] || 0) < 4) {
          nonCompleted.push(n);
        }
      }
      updateBoxState({ revealedTableNumbers: nonCompleted });
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-850 to-indigo-950 text-white border-2 border-indigo-500/40 shadow-md space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-amber-400" />
            <span className="font-black text-xs text-amber-400 uppercase tracking-wide">
              Кстати, о волках... (Миссия #26)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-slate-300 font-mono font-bold">
              Открыто: {faceUpNumbers.length}/12
            </span>
            <button
              onClick={handleResetAllFaceUp}
              className="p-1 rounded bg-slate-800 text-slate-300 hover:text-white"
              title="Перевернуть все карты лицом вверх"
            >
              <RotateCw className="w-3 h-3" />
            </button>
          </div>
        </div>

        <p className="text-[11px] text-slate-300 leading-snug">
          В свой ход переверните 1 открытую карту лицом вниз — вы обязаны резать провода этого числа! Следующий игрок может резать только числа, которые ещё открыты.
        </p>

        {/* 12 Cards Grid */}
        <div className="grid grid-cols-6 gap-1.5">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => {
            const isOpen = faceUpNumbers.includes(num);
            const cuts = gameState.blueCuts[num] || 0;
            const isFinished = cuts >= 4;

            return (
              <button
                key={num}
                disabled={isFinished}
                onClick={() => handleFlipCardFaceDown(num)}
                className={`py-2 rounded-xl text-center font-mono font-black text-xs border transition-all flex flex-col items-center justify-center gap-0.5 ${
                  isFinished
                    ? 'bg-slate-900 text-slate-600 border-slate-800 opacity-40 line-through'
                    : isOpen
                    ? 'bg-gradient-to-b from-amber-400 to-amber-500 text-slate-950 border-amber-300 shadow-sm active:scale-95'
                    : 'bg-slate-800/80 text-slate-400 border-slate-700/80'
                }`}
                title={isOpen ? `Нажмите, чтобы перевернуть #${num} и пойти` : `Число #${num} лежит рубашкой вверх`}
              >
                <span className="text-sm leading-none">{num}</span>
                <span className="text-[8px] font-sans font-bold uppercase opacity-80">
                  {isFinished ? 'Сброс' : isOpen ? 'Вверх ⬆' : 'Вниз ⬇'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 27: Провод детям не игрушка (Выбор жетонов после первой пары жёлтых)
  // ----------------------------------------------------
  if (missionId === 27) {
    const bonusGiven = boxState.m27BonusTokensGiven || false;
    const yellowCutCount = gameState.yellowCuts || 0;
    const faceDownPool = boxState.m27FaceDownPool || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const revealedRow = boxState.m27RevealedRowTokens || [];

    const handleDrawRowTokens = (drawn: number[]) => {
      const nextPool = faceDownPool.filter((v) => !drawn.includes(v));
      const rowTokens = drawn.map((val, idx) => ({ id: idx + 1, value: val }));
      updateBoxState({
        m27FaceDownPool: nextPool,
        m27RevealedRowTokens: rowTokens,
        m27BonusTokensGiven: true,
      });
    };

    const handleAssignTokenToPlayer = (tokenId: number, playerId: number) => {
      const updatedRow = revealedRow.map((t) =>
        t.id === tokenId ? { ...t, chosenByPlayerId: playerId } : t
      );
      updateBoxState({ m27RevealedRowTokens: updatedRow });
    };

    return (
      <>
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950 via-slate-900 to-slate-900 text-white border-2 border-amber-500/50 shadow-md space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="font-black text-xs text-amber-400 uppercase tracking-wide">
                Пластит вместо игрушек (Миссия #27)
              </span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
              Без датчиков
            </span>
          </div>

          <p className="text-[11px] text-slate-300 leading-snug">
            В этой миссии нет Двойных датчиков! Когда перерезана <strong>первая пара жёлтых проводов</strong> (2 шт.), игроки берут случайные маркеры информации по числу игроков и выбирают по очереди по часовой стрелке.
          </p>

          <div className="p-3 rounded-xl bg-black/40 border border-amber-500/30 flex items-center justify-between text-xs gap-2">
            <div>
              <div className="font-bold text-slate-200">
                Жёлтых срезов: <strong className={yellowCutCount >= 2 ? 'text-emerald-400' : 'text-amber-400'}>{yellowCutCount}/2</strong>
              </div>
              <div className="text-[10px] text-slate-400">
                {revealedRow.length > 0
                  ? `Открыто ${revealedRow.length} маркеров (разобрано ${revealedRow.filter(t => t.chosenByPlayerId !== undefined).length})`
                  : yellowCutCount >= 2
                  ? 'Первая пара жёлтых срезана! Откройте маркеры в ряд'
                  : 'Ожидается срез первой пары жёлтых проводов'}
              </div>
            </div>

            <button
              onClick={() => setIsM27ModalOpen(true)}
              className={`px-3 py-2 rounded-xl font-black text-xs shadow-md transition-all flex items-center gap-1.5 active:scale-95 ${
                yellowCutCount >= 2
                  ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 animate-pulse'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{revealedRow.length > 0 ? 'Ряд маркеров' : 'Открыть маркеры'}</span>
            </button>
          </div>

          {/* Assigned tokens summary */}
          {revealedRow.some((t) => t.chosenByPlayerId !== undefined) && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
              {revealedRow
                .filter((t) => t.chosenByPlayerId !== undefined)
                .map((token) => {
                  const p = gameState.players.find((pl) => pl.id === token.chosenByPlayerId);
                  return (
                    <div
                      key={token.id}
                      className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-[10px] flex items-center justify-between"
                    >
                      <span className="text-slate-300 truncate">{p?.name}:</span>
                      <span className="font-black text-amber-400 font-mono">#{token.value}</span>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        <Mission27TokenModal
          isOpen={isM27ModalOpen}
          onClose={() => setIsM27ModalOpen(false)}
          players={gameState.players}
          faceDownPool={faceDownPool}
          revealedRow={revealedRow}
          onDrawRowTokens={handleDrawRowTokens}
          onAssignTokenToPlayer={handleAssignTokenToPlayer}
        />
      </>
    );
  }

  // ----------------------------------------------------
  // Mission 28: Captain Lazy (Lethal Mistake)
  // ----------------------------------------------------
  if (missionId === 28) {
    const capt = gameState.players.find((p) => p.isCaptain);

    const handleCaptainExplosion = () => {
      onTriggerDefeat(`Капитан Лень (${capt?.name || 'Капитан'}) ошибся при «Работе в паре»! Бомба сдетонировала.`);
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-950 via-slate-900 to-slate-900 text-white border-2 border-rose-600/70 shadow-md space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Skull className="w-4 h-4 text-rose-500 animate-pulse" />
            <span className="font-black text-xs text-rose-400 uppercase tracking-wide">
              Капитан Лень: {capt?.name || 'Капитан'} (Миссия #28)
            </span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30">
            Смертельный риск
          </span>
        </div>

        <p className="text-[11px] text-slate-300 leading-snug">
          Капитан Лень не может пользоваться картами снаряжения и датчиком. <strong>Любая ошибка капитана при «Работе в паре» — МГНОВЕННЫЙ ВЗРЫВ!</strong>
        </p>

        <button
          onClick={handleCaptainExplosion}
          className="w-full py-2.5 rounded-xl bg-red-900 hover:bg-red-800 text-white font-black text-xs flex items-center justify-center gap-2 border border-red-700 active:scale-95 transition-all shadow-md"
        >
          <Skull className="w-3.5 h-3.5" />
          <span>Капитан ошибся при работе в паре (МГНОВЕННЫЙ ВЗРЫВ)</span>
        </button>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 29: Ошиблись номером (Скрытая карта перед ходом + Окно карт)
  // ----------------------------------------------------
  if (missionId === 29) {
    const playerCards = boxState.m29PlayerCards || {};
    const currentTurnCard = boxState.m29CurrentTurnCard;
    const deck = boxState.m29Deck || [];
    const discardPile = boxState.m29DiscardPile || [];

    const handleRevealTurnCard = () => {
      hapticTap();
      playClickSound();
      if (!currentTurnCard) return;

      const cardNum = currentTurnCard.card;
      const cuts = gameState.blueCuts[cardNum] || 0;
      updateBoxState({
        m29CurrentTurnCard: {
          ...currentTurnCard,
          revealed: true,
        },
      });

      // If active player cut that number, advance detonator by 1
      if (cuts > 0) {
        hapticAlarm();
        playWarningAlarmSound();
        onSetDetonator(gameState.detonatorPosition - 1);
      }
    };

    const handlePlaceCardForTurn = (playerId: number, card: number) => {
      hapticTap();
      playClickSound();

      const currentHand = playerCards[playerId] || [];
      const updatedHand = currentHand.filter((c) => c !== card);

      updateBoxState({
        m29PlayerCards: {
          ...playerCards,
          [playerId]: updatedHand,
        },
        m29CurrentTurnCard: {
          card,
          placedByPlayerId: playerId,
          revealed: false,
        },
      });
    };

    const handleDrawCardForPlayer = (playerId: number) => {
      hapticTap();
      playClickSound();

      let currentDeck = [...deck];
      if (currentDeck.length === 0) {
        // Reshuffle all 1..12 that aren't 4-cut
        const pool: number[] = [];
        for (let n = 1; n <= 12; n++) {
          if ((gameState.blueCuts[n] || 0) < 4) pool.push(n);
        }
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        currentDeck = pool;
      }

      if (currentDeck.length === 0) return;

      // Draw until find a card that is not already 4-cut
      let nextCard = currentDeck.pop()!;
      while ((gameState.blueCuts[nextCard] || 0) >= 4 && currentDeck.length > 0) {
        nextCard = currentDeck.pop()!;
      }

      const playerHand = [...(playerCards[playerId] || []), nextCard];
      updateBoxState({
        m29Deck: currentDeck,
        m29PlayerCards: {
          ...playerCards,
          [playerId]: playerHand,
        },
      });
    };

    const handleClearTurnCard = () => {
      hapticTap();
      playClickSound();
      updateBoxState({ m29CurrentTurnCard: null });
    };

    return (
      <>
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950 via-slate-900 to-slate-900 text-white border-2 border-amber-500/50 shadow-md space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span className="font-black text-xs text-amber-400 uppercase tracking-wide">
                Ошиблись номером (Миссия #29)
              </span>
            </div>
            <button
              onClick={() => setIsM29ModalOpen(true)}
              className="px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1 shadow-md active:scale-95 transition-all"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Карты сапёров</span>
            </button>
          </div>

          <p className="text-[11px] text-slate-300 leading-snug">
            В начале хода сосед справа кладёт карту рубашкой вверх. После хода карта вскрывается: если перерезан этот номер — <strong>детонатор -1 шаг!</strong>
          </p>

          {/* Current Turn Trap Card Banner */}
          <div className="p-3 rounded-xl bg-black/40 border border-amber-500/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-14 rounded-xl bg-slate-800 border-2 border-amber-400 flex flex-col items-center justify-center font-black shadow-md">
                {currentTurnCard ? (
                  currentTurnCard.revealed ? (
                    <>
                      <span className="text-xl text-amber-300">{currentTurnCard.card}</span>
                      <span className="text-[8px] uppercase tracking-wider text-rose-400">Штраф</span>
                    </>
                  ) : (
                    <>
                      <span className="text-lg text-amber-400">🔒</span>
                      <span className="text-[8px] uppercase tracking-wider text-slate-400">Рубашка</span>
                    </>
                  )
                ) : (
                  <span className="text-[10px] text-slate-500 italic text-center px-1">Пусто</span>
                )}
              </div>

              <div className="text-xs">
                <div className="font-bold text-slate-200">
                  {currentTurnCard
                    ? currentTurnCard.revealed
                      ? `Ловушка вскрыта: число #${currentTurnCard.card}`
                      : `Карта выложена соседом справа (в тайне)`
                    : 'Ожидается карта от соседа справа'}
                </div>
                <div className="text-[10px] text-slate-400">
                  {currentTurnCard
                    ? currentTurnCard.revealed
                      ? 'Ход завершён. Активный игрок забирает эту карту.'
                      : 'После хода нажмите «Вскрыть карту»'
                    : 'Нажмите «Карты сапёров» чтобы выбрать карту'}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 shrink-0">
              {currentTurnCard && !currentTurnCard.revealed && (
                <button
                  onClick={handleRevealTurnCard}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-md animate-pulse active:scale-95"
                >
                  Вскрыть
                </button>
              )}
              {currentTurnCard?.revealed && (
                <button
                  onClick={handleClearTurnCard}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[10px]"
                >
                  Следующий
                </button>
              )}
            </div>
          </div>
        </div>

        <Mission29SecretModal
          isOpen={isM29ModalOpen}
          onClose={() => setIsM29ModalOpen(false)}
          players={gameState.players}
          playerCards={playerCards}
          currentTurnCard={currentTurnCard}
          onPlaceCardForTurn={handlePlaceCardForTurn}
          onDrawCardForPlayer={handleDrawCardForPlayer}
          deckRemainingCount={deck.length}
        />
      </>
    );
  }

  // ----------------------------------------------------
  // Mission 30: Speed Mission Audio & Number Card Deck Engine
  // ----------------------------------------------------
  if (missionId === 30) {
    const m30Deck = boxState.m30Deck || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const activeCards = boxState.m30ActiveCards || [];
    const eventIdx = boxState.m30EventIndex || 0;

    // Draw 1 card for 20-second / 15-second events
    const handleDrawOneCard = () => {
      hapticTap();
      playClickSound();
      let deckCopy = [...m30Deck];
      if (deckCopy.length === 0) {
        deckCopy = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        for (let i = deckCopy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [deckCopy[i], deckCopy[j]] = [deckCopy[j], deckCopy[i]];
        }
      }
      const nextCard = deckCopy.pop()!;
      updateBoxState({
        m30Deck: deckCopy,
        m30ActiveCards: [nextCard],
        m30EventIndex: eventIdx + 1,
      });
    };

    // Draw 3 cards for the 2-minute climax event
    const handleDrawThreeCards = () => {
      hapticTap();
      playClickSound();
      let deckCopy = [...m30Deck];
      if (deckCopy.length < 3) {
        deckCopy = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        for (let i = deckCopy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [deckCopy[i], deckCopy[j]] = [deckCopy[j], deckCopy[i]];
        }
      }
      const drawnThree = deckCopy.splice(0, 3);
      updateBoxState({
        m30Deck: deckCopy,
        m30ActiveCards: drawnThree,
        m30EventIndex: eventIdx + 1,
      });
    };

    const handleDiscardActiveCards = () => {
      hapticTap();
      playClickSound();
      updateBoxState({ m30ActiveCards: [] });
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-950 via-slate-900 to-slate-900 text-white border-2 border-rose-500/40 shadow-md space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Radio className="w-4 h-4 text-rose-400 animate-pulse" />
            <span className="font-black text-xs text-rose-400 uppercase tracking-wide">
              Миссия на скорость! (Миссия #30)
            </span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30">
            Колода чисел: {m30Deck.length} шт.
          </span>
        </div>

        <p className="text-[11px] text-slate-300 leading-snug">
          Когда в аудио звучит <strong>«Стоп!»</strong> — немедленно откройте карту с числом по команде из записи! Должны быть перерезаны хотя бы 2 провода этого числа за 20 (или 15) секунд.
        </p>

        {/* Active Cards Box */}
        <div className="p-3 rounded-2xl bg-black/40 border border-rose-500/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              {activeCards.length > 0 ? (
                activeCards.map((num) => {
                  const cuts = gameState.blueCuts[num] || 0;
                  const isMet = cuts >= 2;
                  return (
                    <div
                      key={num}
                      className={`w-11 h-14 rounded-xl border-2 flex flex-col items-center justify-center font-black shadow-md ${
                        isMet
                          ? 'bg-emerald-950/80 border-emerald-400 text-emerald-300'
                          : 'bg-rose-950/80 border-rose-500 text-rose-300 animate-pulse'
                      }`}
                    >
                      <span className="text-xl leading-none">{num}</span>
                      <span className="text-[8px] uppercase mt-0.5">{cuts}/2</span>
                    </div>
                  );
                })
              ) : (
                <div className="w-11 h-14 rounded-xl bg-slate-800 border-2 border-slate-700 flex flex-col items-center justify-center text-slate-500 font-bold text-xs">
                  🎴
                </div>
              )}
            </div>

            <div className="text-xs">
              <div className="font-bold text-slate-200">
                {activeCards.length > 0
                  ? activeCards.length === 1
                    ? `Требуется перерезать минимум 2 провода числа #${activeCards[0]}`
                    : `Финальный рубеж: провода чисел ${activeCards.map(n => `#${n}`).join(', ')}!`
                  : 'Колода карт с числами лежит сбоку от планшета'}
              </div>
              <div className="text-[10px] text-slate-400">
                {activeCards.length > 0
                  ? 'Слушайте аудио: невыполнение условий продвигает детонатор вперёд'
                  : 'Нажмите «Открыть карту» по команде «Стоп!» из аудиозаписи'}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              onClick={handleDrawOneCard}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-md active:scale-95"
            >
              Открыть 1 карту (Стоп!)
            </button>
            <button
              onClick={handleDrawThreeCards}
              className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[10px] shadow-sm"
            >
              Открыть 3 карты (Финал)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};


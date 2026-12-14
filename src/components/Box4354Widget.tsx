import React, { useState } from 'react';
import {
  Bot,
  Flame,
  AlertTriangle,
  Play,
  RotateCw,
  Plus,
  Minus,
  CheckCircle2,
  Skull,
  Zap,
  Volume2,
  Wind,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  Scissors,
  HelpCircle,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import { ActiveGameState, Box4354State } from '../types/game';
import { hapticTap, hapticAlarm, hapticWireCut } from '../utils/haptics';
import { showToast } from '../utils/toast';
import {
  playClickSound,
  playWarningAlarmSound,
  playEquipmentUnlockSound,
  playSnipSound,
  playExplosionSound,
  playVictorySound,
} from '../utils/audio';

interface Box4354WidgetProps {
  gameState: ActiveGameState;
  onUpdateGameState: (updated: Partial<ActiveGameState>) => void;
  onSetDetonator: (newPos: number) => void;
  onTriggerDefeat: (reason: string) => void;
  onSelectNumberForCut?: (num: number) => void;
}

export const Box4354Widget: React.FC<Box4354WidgetProps> = ({
  gameState,
  onUpdateGameState,
  onSetDetonator,
  onTriggerDefeat,
  onSelectNumberForCut,
}) => {
  const missionId = gameState.mission.id;
  const boxState = gameState.box4354State || {};

  // Local state for Mission 43
  const [m43NanoDrawModalOpen, setM43NanoDrawModalOpen] = useState(false);

  // Local state for Mission 45
  const [m45SelectedVolunteer, setM45SelectedVolunteer] = useState<number | null>(null);

  // Local state for Mission 47 (Formula selection)
  const [m47FirstCard, setM47FirstCard] = useState<number | null>(null);
  const [m47SecondCard, setM47SecondCard] = useState<number | null>(null);

  // Local state for Mission 49 (Oxygen transfer)
  const [m49Donor, setM49Donor] = useState<number>(0);
  const [m49Recipient, setM49Recipient] = useState<number>(1);
  const [m49Amount, setM49Amount] = useState<number>(1);

  // Local state for Mission 51 (Sir assignment)
  const [m51SelectedTarget, setM51SelectedTarget] = useState<number | null>(null);

  // Local state for Mission 54 (Submarine events)
  const [m54ShortCircuits, setM54ShortCircuits] = useState<number>(boxState.m54ShortCircuitsTriggered || 0);

  // Helper to update box4354State
  const updateBoxState = (patch: Partial<Box4354State>) => {
    const updated: Box4354State = {
      ...boxState,
      ...patch,
    };
    onUpdateGameState({
      box4354State: updated,
      lastUpdated: Date.now(),
    });
  };

  // ----------------------------------------------------
  // Mission 43: Robot Nano (Робот Нано)
  // ----------------------------------------------------
  if (missionId === 43) {
    const nanoPos = boxState.m43NanoPosition || 1;
    const nanoDir = boxState.m43NanoDirection || 'forward';
    const nanoWiresCount = boxState.m43WiresRemainingCount ?? (boxState.m43NanoWires?.length || 4);

    const handleAdvanceNano = () => {
      hapticTap();
      playClickSound();
      let nextPos = nanoPos;
      let nextDir = nanoDir;

      if (nanoDir === 'forward') {
        if (nanoPos >= 12) {
          nextDir = 'backward';
          nextPos = 11;
        } else {
          nextPos = nanoPos + 1;
        }
      } else {
        if (nanoPos <= 1) {
          nextDir = 'forward';
          nextPos = 2;
        } else {
          nextPos = nanoPos - 1;
        }
      }

      updateBoxState({
        m43NanoPosition: nextPos,
        m43NanoDirection: nextDir,
      });
    };

    const handleTakeWireFromNano = () => {
      hapticTap();
      playEquipmentUnlockSound();
      if (nanoWiresCount <= 0) return;

      const nextCount = nanoWiresCount - 1;
      updateBoxState({
        m43WiresRemainingCount: nextCount,
      });
      setM43NanoDrawModalOpen(false);
      showToast(`🤖 Сапёр взял 1 провод у робота Нано! Поставьте его на подставку на нужное место согласно его значению. У Нано осталось проводов: ${nextCount}.`);
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-cyan-950 via-slate-900 to-slate-900 text-white border-2 border-cyan-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-cyan-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              <Bot className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-cyan-300 uppercase tracking-wide">
                  Робот Нано (Миссия #43)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40">
                  Позиция: {nanoPos} {nanoDir === 'forward' ? '→' : '←'}
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Нано шагает по ячейкам 1–12 в конце хода каждого сапёра.
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 font-black border border-cyan-500/40">
            Проводов у Нано: {nanoWiresCount}
          </span>
        </div>

        {/* Nano Track 1..12 */}
        <div className="p-2.5 rounded-xl bg-black/50 border border-cyan-500/30 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-cyan-200">
            <span>Планшет сапёров (положение робота):</span>
            <span className="text-[10px] text-cyan-400 font-mono">
              Направление: {nanoDir === 'forward' ? 'Вперёд (к 12)' : 'Назад (к 1)'}
            </span>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1 pt-1">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((cell) => {
              const isHere = cell === nanoPos;
              return (
                <div
                  key={cell}
                  className={`h-9 rounded-lg flex flex-col items-center justify-center text-xs font-black transition-all ${
                    isHere
                      ? 'bg-cyan-500 text-slate-950 ring-2 ring-white shadow-md scale-105'
                      : 'bg-slate-800 text-slate-400 border border-white/5'
                  }`}
                >
                  <span className="text-[9px] opacity-75 leading-none">{cell}</span>
                  {isHere && <span className="text-[10px] leading-none mt-0.5">🤖</span>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleAdvanceNano}
            className="flex-1 py-2 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-98 transition-transform"
          >
            <RotateCw className="w-3.5 h-3.5" /> Конец хода сапёра: шаг Нано ({nanoPos} → {nanoDir === 'forward' ? (nanoPos >= 12 ? 11 : nanoPos + 1) : (nanoPos <= 1 ? 2 : nanoPos - 1)})
          </button>

          <button
            disabled={nanoWiresCount <= 0}
            onClick={() => setM43NanoDrawModalOpen(true)}
            className="py-2 px-3 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 disabled:opacity-40 text-white font-black text-xs shadow-sm active:scale-98 transition-transform"
          >
            Срезан провод #{nanoPos}: Забрать провод у Нано ({nanoWiresCount})
          </button>
        </div>

        {/* 2 Players Captain Random Info Marker Reminder */}
        {gameState.playerCount === 2 && gameState.players[0]?.assignedInfoMarker && (
          <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200">
            ℹ️ Для 2 игроков: капитан выкладывает случайный стартовый маркер <strong>№{gameState.players[0].assignedInfoMarker}</strong>.
          </div>
        )}

        {/* Modal: Draw Wire from Nano */}
        {m43NanoDrawModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="p-4 rounded-2xl bg-slate-900 border-2 border-cyan-500 shadow-2xl max-w-sm w-full space-y-3 text-white">
              <div className="flex items-center gap-2 text-cyan-300 font-black text-sm border-b border-cyan-500/30 pb-2">
                <Bot className="w-5 h-5 text-cyan-400" />
                <span>Забрать провод у робота Нано</span>
              </div>
              <p className="text-xs text-slate-300">
                Активный сапёр перерезал провод с числом <strong>[{nanoPos}]</strong>, где сейчас стоит робот!
              </p>
              <div className="p-3 rounded-xl bg-cyan-950/60 border border-cyan-500/40 text-xs text-cyan-200 space-y-1">
                <div className="font-bold">Инструкция:</div>
                <p className="text-[11px] text-slate-300">
                  Возьмите 1 провод у робота Нано, никому не показывайте и поставьте на свою подставку в нужное место по возрастанию.
                </p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={handleTakeWireFromNano}
                  className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-black text-xs shadow-md"
                >
                  Подтвердить взятие провода ✓
                </button>
                <button
                  onClick={() => setM43NanoDrawModalOpen(false)}
                  className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
                >
                  Отмена
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 44: Underwater Pressure (Давление под водой)
  // ----------------------------------------------------
  if (missionId === 44) {
    const maxOxy = boxState.m44MaxOxygenPool || (gameState.playerCount * 2);
    const pool = boxState.m44OxygenPool ?? maxOxy;

    const handleSpendOxygen = (cost: number) => {
      hapticTap();
      if (pool < cost) {
        hapticAlarm();
        playWarningAlarmSound();
        showToast(`❌ Недостаточно кислорода в запасе! Требуется: ${cost}, в запасе: ${pool}. Пропустите ход или используйте «Стабилизатор».`);
        return;
      }
      playSnipSound();
      updateBoxState({ m44OxygenPool: pool - cost });
    };

    const handleResetPoolAtCaptainTurn = () => {
      hapticTap();
      playClickSound();
      updateBoxState({ m44OxygenPool: maxOxy });
      playEquipmentUnlockSound();
    };

    const handleSkipTurnNoOxygen = () => {
      hapticTap();
      playWarningAlarmSound();
      const nextDetonator = Math.max(0, gameState.detonatorPosition - 1);
      onSetDetonator(nextDetonator);
      if (nextDetonator === 0) {
        onTriggerDefeat('Взрыв бомбы! Закончился кислород для совершения ходов.');
      }
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-blue-950 via-slate-900 to-slate-900 text-white border-2 border-blue-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              <Wind className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-blue-300 uppercase tracking-wide">
                  Давление под водой (Миссия #44)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-500/20 text-blue-300 font-bold border border-blue-500/40">
                  Запас кислорода
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Стоимость среза: 1–4 (1 жетон), 5–8 (2 жетона), 9–12 (3 жетона).
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 font-black border border-blue-500/40">
            Кислород: {pool} / {maxOxy}
          </span>
        </div>

        {/* Oxygen Tracker & Buttons */}
        <div className="p-3 rounded-xl bg-black/50 border border-blue-500/30 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-blue-200">
            <span>Расход жетонов на срез провода:</span>
            <button
              onClick={handleResetPoolAtCaptainTurn}
              className="text-[10px] px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold transition-colors"
            >
              🔄 Ход капитана: вернуть все {maxOxy} в запас
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              onClick={() => handleSpendOxygen(1)}
              className="py-2 px-2 rounded-xl bg-blue-600/80 hover:bg-blue-600 text-white font-bold text-xs flex flex-col items-center justify-center shadow-xs"
            >
              <span>Диапазон 1–4</span>
              <span className="text-[10px] text-blue-200 font-normal">Потратить 1 жетон</span>
            </button>
            <button
              onClick={() => handleSpendOxygen(2)}
              className="py-2 px-2 rounded-xl bg-indigo-600/80 hover:bg-indigo-600 text-white font-bold text-xs flex flex-col items-center justify-center shadow-xs"
            >
              <span>Диапазон 5–8</span>
              <span className="text-[10px] text-indigo-200 font-normal">Потратить 2 жетона</span>
            </button>
            <button
              onClick={() => handleSpendOxygen(3)}
              className="py-2 px-2 rounded-xl bg-purple-600/80 hover:bg-purple-600 text-white font-bold text-xs flex flex-col items-center justify-center shadow-xs"
            >
              <span>Диапазон 9–12</span>
              <span className="text-[10px] text-purple-200 font-normal">Потратить 3 жетона</span>
            </button>
          </div>

          <button
            onClick={handleSkipTurnNoOxygen}
            className="w-full py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[11px] border border-white/10"
          >
            Не хватает кислорода (Пропустить ход, детонатор -1)
          </button>
        </div>

        <div className="p-2 rounded-xl bg-black/40 border border-blue-500/30 text-[10px] text-slate-300 space-y-0.5">
          <p>
            • В начале хода капитана все жетоны кислорода возвращаются в общий запас.
          </p>
          <p>
            • Общение под водой: разговаривать запрещено! Разрешён только один знак — 👍 «большой палец вверх», если вам нужен кислород.
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 45: My Wire - My Problem! (Мой провод - моя проблема!)
  // ----------------------------------------------------
  if (missionId === 45) {
    const deck = boxState.m45NumberDeck || [];
    const currentCard = boxState.m45CurrentCard;
    const discarded = boxState.m45DiscardedCards || [];

    const handleDrawNumberCard = () => {
      hapticTap();
      playClickSound();
      if (deck.length === 0) {
        // Reshuffle discarded
        const newDeck = [...discarded];
        for (let i = newDeck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
        }
        const card = newDeck.shift() || 1;
        updateBoxState({
          m45NumberDeck: newDeck,
          m45CurrentCard: card,
          m45DiscardedCards: [],
        });
      } else {
        const nextDeck = [...deck];
        const card = nextDeck.shift() || 1;
        updateBoxState({
          m45NumberDeck: nextDeck,
          m45CurrentCard: card,
        });
      }
    };

    const handleConfirmChikCut = (success: boolean) => {
      hapticTap();
      if (success) {
        playSnipSound();
        if (currentCard && onSelectNumberForCut) {
          onSelectNumberForCut(currentCard);
        }
      } else {
        // Mistake / hint penalty
        playWarningAlarmSound();
        hapticAlarm();
        const nextDet = Math.max(0, gameState.detonatorPosition - 1);
        onSetDetonator(nextDet);
        if (nextDet === 0) {
          onTriggerDefeat('Взрыв бомбы! Ошибка при вызове «Чик!»');
        }
      }
    };

    const handleDiscardCurrentCard = () => {
      hapticTap();
      playClickSound();
      if (!currentCard) return;
      updateBoxState({
        m45CurrentCard: null,
        m45DiscardedCards: [...discarded, currentCard],
      });
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950 via-slate-900 to-slate-900 text-white border-2 border-amber-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              <Scissors className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-amber-300 uppercase tracking-wide">
                  Мой провод — моя проблема! (#45)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40">
                  Кто сказал «Чик!»
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Каждый ход капитан тянет число. Первый, кто крикнул «Чик!», обязан резать!
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 font-black border border-amber-500/40">
            В колоде: {deck.length} карт
          </span>
        </div>

        {/* Drawn Card Display */}
        <div className="p-3 rounded-xl bg-black/50 border border-amber-500/30 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 block font-semibold">Открытая карта с числом:</span>
            {currentCard ? (
              <span className="text-2xl font-black text-amber-300 font-mono tracking-wider">
                № {currentCard}
              </span>
            ) : (
              <span className="text-xs text-slate-500 italic">Нажмите «Вскрыть карту»</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDrawNumberCard}
              className="py-1.5 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-xs shadow-sm active:scale-95 transition-all"
            >
              {currentCard ? 'Следующая карта' : 'Вскрыть карту'}
            </button>
            {currentCard && (
              <button
                onClick={handleDiscardCurrentCard}
                className="py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-white/10"
                title="Сбросить карту, если все 4 провода этого значения перерезаны"
              >
                Сбросить
              </button>
            )}
          </div>
        </div>

        {/* Action Controls for "Чик!" */}
        {currentCard && (
          <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-500/30 space-y-2">
            <span className="text-xs font-bold text-amber-200 block">
              Результат перехвата хода («Чик!»):
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleConfirmChikCut(true)}
                className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-sm"
              >
                ✓ Провод #{currentCard} успешно перерезан!
              </button>
              <button
                onClick={() => handleConfirmChikCut(false)}
                className="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-sm"
              >
                ❌ Ошибка / Подсказка (Детонатор -1)
              </button>
            </div>
          </div>
        )}

        <div className="p-2 rounded-xl bg-black/40 border border-amber-500/30 text-[10px] text-slate-300 space-y-0.5">
          <p>
            • Ход идёт не по часовой стрелке, а передаётся тому, кто первым крикнул «Чик!».
          </p>
          <p>
            • Если добровольцев нет — капитан назначает сапёра. Если у того нет числа — маркер на выбор и детонатор -1.
          </p>
          <p>
            • Игрок, у которого остались только красные провода, может сказать «Чик!» в любой момент и раскрыть их.
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 46: Agent 007 (Агент 007)
  // ----------------------------------------------------
  if (missionId === 46) {
    const isSpecialDone = boxState.m46SpecialActionDone || false;

    const handleExecuteSevensSpecial = () => {
      hapticTap();
      playVictorySound();
      updateBoxState({ m46SpecialActionDone: true });
      if (onSelectNumberForCut) {
        onSelectNumberForCut(7);
      }
      showToast('🍸 ДЖЕЙМС БОМБ: Все 4 провода со значением 7 успешно перерезаны финальным залпом!');
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-neutral-900 to-slate-950 text-white border-2 border-amber-400 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-amber-400 text-black flex items-center justify-center font-black text-xs shadow-sm">
              007
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-amber-300 uppercase tracking-wide">
                  Агент 007 (Миссия #46)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-400/20 text-amber-300 font-bold border border-amber-400/40">
                  Семёрки — финал
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Четыре провода со значением 7 должны быть перерезаны строго последними!
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-300 font-black border border-amber-400/40">
            {isSpecialDone ? 'Семёрки перерезаны ✓' : 'Семёрки заблокированы 🔒'}
          </span>
        </div>

        {/* Special Action Box */}
        <div className="p-3 rounded-xl bg-black/60 border border-amber-400/40 space-y-2">
          <div className="text-xs font-bold text-amber-200">
            ОСОБОЕ ДЕЙСТВИЕ ДЛЯ ЭТОЙ МИССИИ:
          </div>
          <p className="text-[11px] text-slate-300">
            Когда на начало хода у игрока остались ТОЛЬКО провода со значением 7, он должен одновременно перерезать все 4 таких провода.
          </p>

          {!isSpecialDone ? (
            <button
              onClick={handleExecuteSevensSpecial}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-black text-xs shadow-md active:scale-98 transition-transform flex items-center justify-center gap-2"
            >
              <Scissors className="w-4 h-4" />
              <span>Перерезать все 4 семёрки (Финальное действие)</span>
            </button>
          ) : (
            <div className="p-2 rounded-lg bg-emerald-950/60 text-emerald-300 text-xs font-bold border border-emerald-500/30 text-center">
              ✓ Семёрки обезврежены!
            </div>
          )}
        </div>

        <div className="p-2 rounded-xl bg-black/40 border border-amber-400/30 text-[10px] text-slate-300 space-y-0.5">
          <p>
            • ⚠️ Если провод со значением 7 был назван или перерезан ранее — это ошибка (маркер + детонатор -1).
          </p>
          <p>
            • Жёлтые провода в миссии: строго 5.1, 6.1, 7.1, 8.1.
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 47: The Check Please! (Будьте добры, счёт!)
  // ----------------------------------------------------
  if (missionId === 47) {
    const tableCards = boxState.m47TableCards || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const discard = boxState.m47DiscardPile || [];

    const handleSelectFormulaCard = (card: number) => {
      hapticTap();
      playClickSound();
      if (m47FirstCard === null) {
        setM47FirstCard(card);
      } else if (m47FirstCard === card && m47SecondCard === null) {
        // Deselect
        setM47FirstCard(null);
      } else if (m47SecondCard === null) {
        setM47SecondCard(card);
      } else {
        setM47FirstCard(card);
        setM47SecondCard(null);
      }
    };

    const handleApplyFormula = (targetWire: number) => {
      hapticTap();
      if (m47FirstCard === null || m47SecondCard === null) return;

      playSnipSound();
      const updatedTable = tableCards.filter(
        (c, idx) => idx !== tableCards.indexOf(m47FirstCard) && idx !== tableCards.lastIndexOf(m47SecondCard)
      );
      const updatedDiscard = [...discard, m47FirstCard, m47SecondCard];

      updateBoxState({
        m47TableCards: updatedTable.length === 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : updatedTable,
        m47DiscardPile: updatedTable.length === 0 ? [] : updatedDiscard,
      });

      if (onSelectNumberForCut && targetWire >= 1 && targetWire <= 12) {
        onSelectNumberForCut(targetWire);
      }

      setM47FirstCard(null);
      setM47SecondCard(null);
    };

    const handleSkipWithFormulaCards = () => {
      hapticTap();
      if (m47FirstCard === null || m47SecondCard === null) {
        showToast('Выберите 2 карты на столе для сброса при пропуске хода.');
        return;
      }
      playWarningAlarmSound();
      const nextDet = Math.max(0, gameState.detonatorPosition - 1);
      onSetDetonator(nextDet);

      const updatedTable = tableCards.filter(
        (c) => c !== m47FirstCard && c !== m47SecondCard
      );
      updateBoxState({
        m47TableCards: updatedTable.length === 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : updatedTable,
        m47DiscardPile: [...discard, m47FirstCard, m47SecondCard],
      });
      setM47FirstCard(null);
      setM47SecondCard(null);

      if (nextDet === 0) {
        onTriggerDefeat('Взрыв бомбы после пропуска хода!');
      }
    };

    // Calculate possible results
    let sumResult: number | null = null;
    let diffResult: number | null = null;
    if (m47FirstCard !== null && m47SecondCard !== null) {
      const sum = m47FirstCard + m47SecondCard;
      if (sum >= 1 && sum <= 12) sumResult = sum;
      const diff = Math.abs(m47FirstCard - m47SecondCard);
      if (diff >= 1 && diff <= 12) diffResult = diff;
    }

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 text-white border-2 border-indigo-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              ∑
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-indigo-300 uppercase tracking-wide">
                  Будьте добры, счёт! (#47)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-indigo-500/20 text-indigo-300 font-bold border border-indigo-500/40">
                  Сложение и вычитание
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Выберите 2 карты со стола, сложите (+) или вычтите (−) их, чтобы получить номер провода!
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 font-black border border-indigo-500/40">
            На столе: {tableCards.length} карт
          </span>
        </div>

        {/* Table Cards Grid */}
        <div className="p-2.5 rounded-xl bg-black/50 border border-indigo-500/30 space-y-2">
          <div className="text-[11px] font-bold text-indigo-200">
            Карты с числами на столе (выберите 2):
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
            {tableCards.map((c, idx) => {
              const isSelected = m47FirstCard === c || m47SecondCard === c;
              return (
                <button
                  key={`${c}-${idx}`}
                  onClick={() => handleSelectFormulaCard(c)}
                  className={`h-9 rounded-lg font-black text-xs flex items-center justify-center border transition-all ${
                    isSelected
                      ? 'bg-indigo-500 text-white ring-2 ring-white shadow-md scale-105'
                      : 'bg-slate-800 text-slate-200 border-white/10 hover:bg-slate-700'
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>

          {/* Formula calculation choices */}
          {m47FirstCard !== null && m47SecondCard !== null && (
            <div className="p-2.5 rounded-lg bg-indigo-950/70 border border-indigo-500/40 space-y-2 pt-2">
              <div className="text-xs font-bold text-white flex items-center justify-between">
                <span>
                  Выбраны карты: [{m47FirstCard}] и [{m47SecondCard}]
                </span>
                <button
                  onClick={() => {
                    setM47FirstCard(null);
                    setM47SecondCard(null);
                  }}
                  className="text-[10px] text-slate-400 underline"
                >
                  Сбросить выбор
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {sumResult !== null && (
                  <button
                    onClick={() => handleApplyFormula(sumResult)}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-xs"
                  >
                    Резать #{sumResult} ({m47FirstCard} + {m47SecondCard})
                  </button>
                )}
                {diffResult !== null && (
                  <button
                    onClick={() => handleApplyFormula(diffResult)}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-black text-xs shadow-xs"
                  >
                    Резать #{diffResult} (|{m47FirstCard} − {m47SecondCard}|)
                  </button>
                )}
                <button
                  onClick={handleSkipWithFormulaCards}
                  className="py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-white/10"
                >
                  Сбросить эти 2 карты (Пропуск хода, детонатор -1)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 48: Three is a Crowd (Трое - уже толпа)
  // ----------------------------------------------------
  if (missionId === 48) {
    const isDone = boxState.m48SpecialActionDone || false;

    const handleExecuteTripleYellowCut = (success: boolean) => {
      hapticTap();
      if (success) {
        playVictorySound();
        updateBoxState({ m48SpecialActionDone: true });
        onUpdateGameState({ yellowCuts: gameState.yellowCuts + 3 });
        showToast('🎯 УСПЕХ! Все 3 жёлтых провода перерезаны одновременно!');
      } else {
        // Failed attempt: place info markers on all, but detonator advances ONLY by 1!
        playWarningAlarmSound();
        hapticAlarm();
        const nextDet = Math.max(0, gameState.detonatorPosition - 1);
        onSetDetonator(nextDet);
        showToast('❌ Попытка не удалась! Положите маркеры информации на все указанные провода. Детонатор продвигается только на 1 ячейку вперёд.');
        if (nextDet === 0) {
          onTriggerDefeat('Взрыв бомбы при попытке тройного среза!');
        }
      }
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-yellow-950 via-slate-900 to-slate-900 text-white border-2 border-yellow-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-yellow-500 text-black flex items-center justify-center font-black text-xs shadow-sm">
              3×
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-yellow-300 uppercase tracking-wide">
                  Трое — уже толпа (Миссия #48)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-yellow-500/20 text-yellow-300 font-bold border border-yellow-500/40">
                  Тройной срез
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                3 жёлтых провода розданы 3 разным сапёрам и режутся ТОЛЬКО одновременно!
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-yellow-500/20 text-yellow-300 font-black border border-yellow-500/40">
            {isDone ? '3 жёлтых срезаны ✓' : 'Ждут особого действия'}
          </span>
        </div>

        {/* Special Action Box */}
        <div className="p-3 rounded-xl bg-black/60 border border-yellow-500/30 space-y-2">
          <div className="text-xs font-bold text-yellow-200">
            ОСОБОЕ ДЕЙСТВИЕ ДЛЯ ЭТОЙ МИССИИ:
          </div>
          <p className="text-[11px] text-slate-300">
            Перерезать 3 жёлтых провода одновременно. Доступно любому сапёру, даже если у него самого нет жёлтых проводов.
          </p>

          {!isDone ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                onClick={() => handleExecuteTripleYellowCut(true)}
                className="flex-1 py-2 px-3 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black font-black text-xs shadow-sm"
              >
                ✓ Успешно перерезать 3 жёлтых провода
              </button>
              <button
                onClick={() => handleExecuteTripleYellowCut(false)}
                className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-white/10"
              >
                Неудачная попытка (детонатор -1)
              </button>
            </div>
          ) : (
            <div className="p-2 rounded-lg bg-emerald-950/60 text-emerald-300 text-xs font-bold border border-emerald-500/30 text-center">
              ✓ 3 жёлтых провода успешно обезврежены!
            </div>
          )}
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 49: Message in a Bottle (Послание в бутылке)
  // ----------------------------------------------------
  if (missionId === 49) {
    const oxyMap = boxState.m49PlayerOxygen || {};

    const handleTransferOxygen = () => {
      hapticTap();
      const donorOxy = oxyMap[m49Donor] ?? 0;
      if (donorOxy < m49Amount) {
        showToast('У отдающего сапёра недостаточно кислорода!');
        return;
      }
      playClickSound();
      const updated = {
        ...oxyMap,
        [m49Donor]: donorOxy - m49Amount,
        [m49Recipient]: (oxyMap[m49Recipient] ?? 0) + m49Amount,
      };
      updateBoxState({ m49PlayerOxygen: updated });
    };

    const handleSkipTurnM49 = () => {
      hapticTap();
      playWarningAlarmSound();
      const nextDet = Math.max(0, gameState.detonatorPosition - 1);
      onSetDetonator(nextDet);
      if (nextDet === 0) {
        onTriggerDefeat('Взрыв бомбы после пропуска хода из-за нехватки кислорода!');
      }
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-teal-950 via-slate-900 to-slate-900 text-white border-2 border-teal-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              <Wind className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-teal-300 uppercase tracking-wide">
                  Послание в бутылке (Миссия #49)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-teal-500/20 text-teal-300 font-bold border border-teal-500/40">
                  Обмен кислородом
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Чтобы выполнить «Работу в паре» по проводу X, отдайте X жетонов напарнику!
              </p>
            </div>
          </div>
        </div>

        {/* Players Oxygen Table */}
        <div className="p-2.5 rounded-xl bg-black/50 border border-teal-500/30 space-y-2">
          <span className="text-[11px] font-bold text-teal-200 block">
            Запас кислорода у сапёров:
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {gameState.players.map((p) => {
              const oxy = oxyMap[p.id] ?? 5;
              return (
                <div
                  key={p.id}
                  className="p-2 rounded-lg bg-slate-900 border border-teal-500/20 flex items-center justify-between text-xs"
                >
                  <span className="font-bold text-white truncate">{p.name}</span>
                  <span className="px-2 py-0.5 rounded-md bg-teal-500/20 text-teal-300 font-black font-mono">
                    {oxy} 💨
                  </span>
                </div>
              );
            })}
          </div>

          {/* Quick Transfer Form */}
          <div className="p-2 rounded-lg bg-teal-950/40 border border-teal-500/30 space-y-1.5">
            <span className="text-[10px] font-bold text-teal-300">Передать кислород напарнику:</span>
            <div className="flex items-center gap-1.5 text-xs">
              <select
                value={m49Donor}
                onChange={(e) => setM49Donor(Number(e.target.value))}
                className="bg-slate-800 text-white p-1 rounded border border-white/10 text-xs"
              >
                {gameState.players.map((p) => (
                  <option key={p.id} value={p.id}>
                    От: {p.name}
                  </option>
                ))}
              </select>
              <span>→</span>
              <select
                value={m49Recipient}
                onChange={(e) => setM49Recipient(Number(e.target.value))}
                className="bg-slate-800 text-white p-1 rounded border border-white/10 text-xs"
              >
                {gameState.players.map((p) => (
                  <option key={p.id} value={p.id}>
                    Кому: {p.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={12}
                value={m49Amount}
                onChange={(e) => setM49Amount(Number(e.target.value))}
                className="w-14 bg-slate-800 text-white p-1 rounded border border-white/10 text-center font-bold"
              />
              <button
                onClick={handleTransferOxygen}
                className="px-2.5 py-1 rounded bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs"
              >
                Передать
              </button>
            </div>
          </div>

          <button
            onClick={handleSkipTurnM49}
            className="w-full py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-white/10"
          >
            Не хватает кислорода на ход (Пропуск, детонатор -1)
          </button>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 50: Black Sea (Чёрное море - Память в темноте)
  // ----------------------------------------------------
  if (missionId === 50) {
    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-950 via-gray-900 to-black text-white border-2 border-slate-700 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-slate-800 text-white flex items-center justify-center font-black text-xs shadow-sm border border-slate-600">
              🌑
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-slate-200 uppercase tracking-wide">
                  Чёрное море (Миссия #50)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300 font-bold border border-slate-600">
                  Память в темноте
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Фишки и маркеры подтверждения убраны в коробку. Сапёры держат всё в памяти!
              </p>
            </div>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-black/60 border border-slate-700 text-[11px] text-slate-300 space-y-1.5">
          <div className="font-bold text-white flex items-center gap-1.5">
            <span>Правила памяти:</span>
          </div>
          <p>
            • При подготовке маркер информации откладывается в сторону, а игрок лишь указывает на провод.
          </p>
          <p>
            • При неудачной «Работе в паре» маркер кладётся рядом с подставкой, а не перед проводом!
          </p>
          <p className="text-amber-300/90 font-medium">
            • Делиться информацией, которую вы запомнили, строго запрещено.
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 51: Extremely Unlucky Day! («Сэр, есть, сэр!»)
  // ----------------------------------------------------
  if (missionId === 51) {
    const deck = boxState.m51NumberDeck || [];
    const currentCard = boxState.m51CurrentCard;
    const sirIdx = boxState.m51CurrentSir ?? 0;
    const currentSirPlayer = gameState.players[sirIdx] || gameState.players[0];

    const handleSirDrawCard = () => {
      hapticTap();
      playClickSound();
      if (deck.length === 0) {
        const full = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        for (let i = full.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [full[i], full[j]] = [full[j], full[i]];
        }
        const card = full.shift() || 1;
        updateBoxState({ m51NumberDeck: full, m51CurrentCard: card });
      } else {
        const nextDeck = [...deck];
        const card = nextDeck.shift() || 1;
        updateBoxState({ m51NumberDeck: nextDeck, m51CurrentCard: card });
      }
    };

    const handleAssignSapperAction = (hasWire: boolean) => {
      hapticTap();
      if (!currentCard) return;

      if (hasWire) {
        playSnipSound();
        if (onSelectNumberForCut) {
          onSelectNumberForCut(currentCard);
        }
      } else {
        playWarningAlarmSound();
        hapticAlarm();
        const nextDet = Math.max(0, gameState.detonatorPosition - 1);
        onSetDetonator(nextDet);
        showToast(`❌ У назначенного сапёра нет провода #${currentCard}! Он кладёт маркер информации на выбор перед своей рукой, а детонатор продвигается вперёд.`);
        if (nextDet === 0) {
          onTriggerDefeat('Взрыв бомбы из-за ошибки в миссии Сэра!');
        }
      }

      // Next Sir is player to the left
      const nextSir = (sirIdx + 1) % gameState.players.length;
      updateBoxState({
        m51CurrentSir: nextSir,
        m51CurrentCard: null,
      });
      setM51SelectedTarget(null);
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-900 text-white border-2 border-emerald-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              🎖️
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-emerald-300 uppercase tracking-wide">
                  Крайне (не)удачный день! (#51)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">
                  «Сэр, есть, сэр!»
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Текущий Сэр: <strong>{currentSirPlayer?.name}</strong>. Открывает карту и приказывает сапёру!
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-black border border-emerald-500/40">
            Карт: {deck.length}
          </span>
        </div>

        {/* Sir Command Box */}
        <div className="p-3 rounded-xl bg-black/50 border border-emerald-500/30 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 block font-semibold">Приказное число:</span>
              {currentCard ? (
                <span className="text-2xl font-black text-emerald-300 font-mono">
                  № {currentCard}
                </span>
              ) : (
                <span className="text-xs text-slate-500 italic">Сэр должен открыть карту</span>
              )}
            </div>
            {!currentCard && (
              <button
                onClick={handleSirDrawCard}
                className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-sm active:scale-95 transition-all"
              >
                Открыть верхнюю карту
              </button>
            )}
          </div>

          {currentCard && (
            <div className="space-y-2 pt-1 border-t border-emerald-500/20">
              <span className="text-[11px] font-bold text-emerald-200 block">
                Сэр назначает исполнителя на срез #{currentCard}:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {gameState.players.map((p) => {
                  const isSelected = m51SelectedTarget === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setM51SelectedTarget(p.id)}
                      className={`p-2 rounded-xl text-xs font-bold transition-all ${
                        isSelected
                          ? 'bg-emerald-500 text-slate-950 font-black shadow-md'
                          : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>

              {m51SelectedTarget !== null && (
                <div className="p-2.5 rounded-lg bg-emerald-950/70 border border-emerald-500/40 space-y-1.5">
                  <div className="text-xs font-bold text-white">
                    Сапёр {gameState.players.find((p) => p.id === m51SelectedTarget)?.name} отвечает: «Сэр, есть, сэр!»
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleAssignSapperAction(true)}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-xs"
                    >
                      ✓ Провод #{currentCard} есть и перерезан!
                    </button>
                    <button
                      onClick={() => handleAssignSapperAction(false)}
                      className="py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-xs"
                    >
                      ❌ Провода нет (Маркер + Детонатор -1)
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 52: Traitors Everywhere! (Кругом предатели!)
  // ----------------------------------------------------
  if (missionId === 52) {
    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-950 via-slate-900 to-slate-900 text-white border-2 border-purple-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              🎭
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-purple-300 uppercase tracking-wide">
                  Кругом предатели! (Миссия #52)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-purple-500/20 text-purple-300 font-bold border border-purple-500/40">
                  Ложные маркеры
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Все маркеры информации ложные: маркер означает «значение провода НЕ такое»!
              </p>
            </div>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-purple-950/50 border border-purple-500/30 text-[11px] text-purple-200 space-y-1.5">
          <div className="font-bold flex items-center gap-1.5 text-purple-300">
            <span>🎭 Правила паранойи:</span>
          </div>
          <p>
            • Каждый игрок на старте выкладывает перед своей рукой не 1, а <strong>2 ЛОЖНЫХ</strong> маркера информации (значения не совпадают с проводами).
          </p>
          <p>
            • Если «Работа в паре» не удалась, владелец провода кладёт маркер со значением, которое назвал напарник (и это ложная информация).
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 53: Nano Returns (Нано возвращается)
  // ----------------------------------------------------
  if (missionId === 53) {
    const nanoPos = boxState.m53NanoPosition || 1;

    const handleNanoMove = (delta: number, reason: string) => {
      hapticTap();
      const nextPos = Math.max(1, nanoPos + delta);

      if (nextPos >= 12) {
        hapticAlarm();
        playExplosionSound();
        updateBoxState({ m53NanoPosition: 12 });
        onTriggerDefeat(`Взрыв бомбы! Робот Нано дошёл до ячейки 12 (${reason})!`);
        return;
      }

      if (delta < 0) {
        playVictorySound();
      } else if (delta > 1) {
        playWarningAlarmSound();
      } else {
        playClickSound();
      }

      updateBoxState({ m53NanoPosition: nextPos });
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-950 via-slate-900 to-slate-900 text-white border-2 border-rose-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-rose-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              <Bot className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-rose-300 uppercase tracking-wide">
                  Нано возвращается (Миссия #53)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-300 font-bold border border-rose-500/40">
                  Взрыв на 12!
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Детонатор НЕ используется. Таймером является сам робот Нано!
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 font-black border border-rose-500/40">
            Ячейка Нано: {nanoPos} / 12
          </span>
        </div>

        {/* Nano Track Strip */}
        <div className="p-2.5 rounded-xl bg-black/60 border border-rose-500/30 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-rose-200">
            <span>Шкала движения Нано к детонации:</span>
            <span className="text-rose-400 font-black text-[10px]">
              {12 - nanoPos} шагов до взрыва!
            </span>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1 pt-1">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((cell) => {
              const isHere = cell === nanoPos;
              const isExplodeCell = cell === 12;
              return (
                <div
                  key={cell}
                  className={`h-9 rounded-lg flex flex-col items-center justify-center text-xs font-black transition-all ${
                    isHere
                      ? 'bg-rose-500 text-white ring-2 ring-white shadow-md scale-105'
                      : isExplodeCell
                      ? 'bg-red-950/80 text-rose-400 border border-rose-500/50'
                      : 'bg-slate-800 text-slate-400 border border-white/5'
                  }`}
                >
                  <span className="text-[9px] opacity-75 leading-none">{cell}</span>
                  {isHere && <span className="text-[10px] leading-none mt-0.5">🤖</span>}
                  {isExplodeCell && !isHere && <span className="text-[9px] leading-none text-rose-400">💀</span>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Movement Buttons */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold text-rose-200 block">
            Движение Нано в конце хода сапёра:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              onClick={() => handleNanoMove(1, 'успешный срез обычного числа')}
              className="py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-white/10 shadow-xs"
            >
              Успешный срез (+1 ячейка Нано)
            </button>
            <button
              onClick={() => handleNanoMove(-1, 'срез числа на ячейке Нано')}
              className="py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-xs"
            >
              Срез числа #{nanoPos} (−1 ячейка Нано!)
            </button>
            <button
              onClick={() => handleNanoMove(2, 'ошибка при попытке перерезать')}
              className="py-2 px-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-xs"
            >
              Ошибка сапёра (+2 ячейки к взрыву!)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 54: Red Rabbit Attacks / Submarine (Красный Кролик атакует)
  // ----------------------------------------------------
  if (missionId === 54) {
    const oxyPool = boxState.m54OxygenPool ?? 6;
    const reserveRedCount = boxState.m54ReserveRedWiresCount ?? 11;

    const handleSpendOxygenM54 = (cost: number) => {
      hapticTap();
      if (oxyPool < cost) {
        hapticAlarm();
        playWarningAlarmSound();
        showToast(`❌ Недостаточно кислорода! Требуется: ${cost}, в запасе: ${oxyPool}.`);
        return;
      }
      playSnipSound();
      updateBoxState({ m54OxygenPool: oxyPool - cost });
    };

    const handleGrantConfirmationOxygen = () => {
      hapticTap();
      playEquipmentUnlockSound();
      // +1 oxygen per player into pool
      const nextPool = oxyPool + gameState.playerCount;
      updateBoxState({ m54OxygenPool: nextPool });
      showToast(`💨 Маркер «Подтверждение» выставлен! Каждый сапёр получил по +1 жетону кислорода (+${gameState.playerCount} в общий запас). Текущий запас: ${nextPool}.`);
    };

    const handleAudioShortCircuit = () => {
      hapticTap();
      playWarningAlarmSound();
      if (reserveRedCount <= 0) return;
      const nextReserve = reserveRedCount - 1;
      const nextCircuits = m54ShortCircuits + 1;
      setM54ShortCircuits(nextCircuits);
      updateBoxState({
        m54ReserveRedWiresCount: nextReserve,
        m54ShortCircuitsTriggered: nextCircuits,
      });
      showToast(`⚠️ КОРОТКОЕ ЗАМЫКАНИЕ! Вода просачивается внутрь! Активный игрок берёт 1 красный провод из резерва и ставит на свою подставку согласно его значению! В резерве осталось: ${nextReserve}.`);
    };

    const handleAddOxygenBottle = () => {
      hapticTap();
      playEquipmentUnlockSound();
      updateBoxState({ m54OxygenPool: oxyPool + 1 });
      showToast('💨 Найден целый кислородный баллон! +1 жетон кислорода в запас.');
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-sky-950 via-slate-900 to-slate-950 text-white border-2 border-sky-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-sky-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              ⚓
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-sky-300 uppercase tracking-wide">
                  Красный Кролик атакует (Миссия #54)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-sky-500/20 text-sky-300 font-bold border border-sky-500/40">
                  Атомная подлодка (10 мин)
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Аудиосопровождение Адмирала Батона, 11 красных проводов и глубина погружения!
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 font-black border border-sky-500/40">
            Кислород: {oxyPool}
          </span>
        </div>

        {/* Oxygen & Depth Controls */}
        <div className="p-3 rounded-xl bg-black/50 border border-sky-500/30 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-sky-200">
            <span>Расход кислорода по глубине:</span>
            <button
              onClick={handleGrantConfirmationOxygen}
              className="text-[10px] px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
            >
              + Маркер «Подтверждение» (+{gameState.playerCount} О2)
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleSpendOxygenM54(1)}
              className="py-2 px-2 rounded-xl bg-sky-700/80 hover:bg-sky-700 text-white font-bold text-xs flex flex-col items-center justify-center"
            >
              <span>Глубина 1–4</span>
              <span className="text-[10px] text-sky-200 font-normal">−1 жетон О2</span>
            </button>
            <button
              onClick={() => handleSpendOxygenM54(2)}
              className="py-2 px-2 rounded-xl bg-indigo-700/80 hover:bg-indigo-700 text-white font-bold text-xs flex flex-col items-center justify-center"
            >
              <span>Глубина 5–8</span>
              <span className="text-[10px] text-indigo-200 font-normal">−2 жетона О2</span>
            </button>
            <button
              onClick={() => handleSpendOxygenM54(3)}
              className="py-2 px-2 rounded-xl bg-purple-700/80 hover:bg-purple-700 text-white font-bold text-xs flex flex-col items-center justify-center"
            >
              <span>Глубина 9–12</span>
              <span className="text-[10px] text-purple-200 font-normal">−3 жетона О2</span>
            </button>
          </div>
        </div>

        {/* Audio Events Emergency Triggers */}
        <div className="p-2.5 rounded-xl bg-sky-950/40 border border-sky-500/30 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-sky-200">
            <span>Аварийные события подлодки:</span>
            <span className="text-[10px] text-rose-400 font-bold">
              В резерве красных: {reserveRedCount} / 11
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              disabled={reserveRedCount <= 0}
              onClick={handleAudioShortCircuit}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-bold text-xs shadow-xs"
            >
              ⚡ Короткое замыкание (+1 красный провод на подставку)
            </button>
            <button
              onClick={handleAddOxygenBottle}
              className="py-1.5 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-xs"
            >
              💨 Найдён баллон (+1 О2)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

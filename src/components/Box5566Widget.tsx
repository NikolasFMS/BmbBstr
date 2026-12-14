import React, { useState, useEffect } from 'react';
import {
  Skull,
  ShieldAlert,
  AlertTriangle,
  Play,
  RotateCw,
  Plus,
  Minus,
  CheckCircle2,
  Zap,
  Volume2,
  Wind,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Scissors,
  HelpCircle,
  Eye,
  EyeOff,
  Sparkles,
  Compass,
  Key,
  Lock,
  Unlock,
  Radio,
  Crosshair,
  UserCheck,
  RefreshCw,
  ThumbsUp,
} from 'lucide-react';
import { ActiveGameState, Box5566State, NietTaskCard } from '../types/game';
import { RestrictionCard, FULL_RESTRICTION_CARDS } from '../data/restrictionCards';
import { NIET_TASKS_POOL } from '../data/nietTasks';
import { hapticTap, hapticAlarm, hapticWireCut } from '../utils/haptics';
import {
  playClickSound,
  playWarningAlarmSound,
  playEquipmentUnlockSound,
  playSnipSound,
  playExplosionSound,
  playVictorySound,
} from '../utils/audio';

interface Box5566WidgetProps {
  gameState: ActiveGameState;
  onUpdateGameState: (updated: Partial<ActiveGameState>) => void;
  onSetDetonator: (newPos: number) => void;
  onTriggerDefeat: (reason: string) => void;
  onSelectNumberForCut?: (num: number) => void;
}

export const Box5566Widget: React.FC<Box5566WidgetProps> = ({
  gameState,
  onUpdateGameState,
  onSetDetonator,
  onTriggerDefeat,
  onSelectNumberForCut,
}) => {
  const missionId = gameState.mission.id;
  const boxState = gameState.box5566State || {};

  // Local state for modals & selections
  const [selectedInvertedPlayer, setSelectedInvertedPlayer] = useState<number | null>(null);
  const [showInvertedSecretModal, setShowInvertedSecretModal] = useState<boolean>(false);
  const [m65TransferModalOpen, setM65TransferModalOpen] = useState<boolean>(false);
  const [m65SourcePlayerId, setM65SourcePlayerId] = useState<number | null>(null);
  const [m65SelectedCard, setM65SelectedCard] = useState<number | null>(null);
  const [m65TargetPlayerId, setM65TargetPlayerId] = useState<number | null>(null);
  const [m66SwapModalOpen, setM66SwapModalOpen] = useState<boolean>(false);
  const [m66SwapSecondsRemaining, setM66SwapSecondsRemaining] = useState<number | null>(null);
  const [m66SwapSelectedSlot, setM66SwapSelectedSlot] = useState<'north' | 'east' | 'south' | 'west' | 'action' | null>(null);

  useEffect(() => {
    if (!m66SwapModalOpen || m66SwapSecondsRemaining === null || m66SwapSecondsRemaining <= 0) return;
    const timer = setInterval(() => {
      setM66SwapSecondsRemaining((prev) => {
        if (prev === null || prev <= 1) {
          playWarningAlarmSound();
          hapticAlarm();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [m66SwapModalOpen, m66SwapSecondsRemaining]);

  // Box 55-60 Official Tools State
  const [showToolsBar, setShowToolsBar] = useState<boolean>(false);
  const [card1ModalOpen, setCard1ModalOpen] = useState<boolean>(false);
  const [card1TargetPlayerId, setCard1TargetPlayerId] = useState<number | null>(null);
  const [card1WireId, setCard1WireId] = useState<string | null>(null);
  const [card1TaskId, setCard1TaskId] = useState<string | null>(null);

  // Disintegrator Modal State
  const [disintegratorModalOpen, setDisintegratorModalOpen] = useState<boolean>(false);
  const [disintegratorResultNum, setDisintegratorResultNum] = useState<number | null>(null);

  // Hook Modal State
  const [hookModalOpen, setHookModalOpen] = useState<boolean>(false);
  const [hookSourcePlayerId, setHookSourcePlayerId] = useState<number | null>(null);
  const [hookWireId, setHookWireId] = useState<string | null>(null);
  const [hookDestPlayerId, setHookDestPlayerId] = useState<number | null>(null);

  // Helper to safely update box5566State
  const updateBoxState = (updated: Partial<Box5566State>) => {
    onUpdateGameState({
      box5566State: {
        ...boxState,
        ...updated,
      },
      lastUpdated: Date.now(),
    });
  };

  // Tool 1: Экстренный запас (⚡ Немедленный эффект)
  const handleUseEmergencySupply = () => {
    hapticWireCut();
    playEquipmentUnlockSound();
    const restoredEquipment = gameState.equipment.map((eq) => ({ ...eq, isUsed: false }));
    onUpdateGameState({
      equipment: restoredEquipment,
      lastUpdated: Date.now(),
    });
  };

  // Tool 2: Дезинтегратор (⚡ Немедленный эффект)
  const handleUseDisintegrator = (chosenNum?: number) => {
    const targetNum = chosenNum || Math.floor(Math.random() * 12) + 1;
    setDisintegratorResultNum(targetNum);
    hapticWireCut();
    playExplosionSound();

    // Cut all wires with this value across all players
    const updatedPlayers = gameState.players.map((p) => ({
      ...p,
      stands: p.stands.map((s) => ({
        ...s,
        wires: s.wires.filter((w) => !(w.type === 'blue' && w.value === targetNum)),
      })),
    }));

    const updatedBlueCuts = {
      ...gameState.blueCuts,
      [targetNum]: 4,
    };

    onUpdateGameState({
      players: updatedPlayers,
      blueCuts: updatedBlueCuts,
      lastUpdated: Date.now(),
    });
  };

  // Tool 5: Крюк
  const handleApplyHook = () => {
    if (!hookSourcePlayerId || !hookWireId || !hookDestPlayerId) return;
    hapticTap();
    playClickSound();

    let movedWire: any = null;
    const updatedPlayers = gameState.players.map((p) => {
      if (p.id === hookSourcePlayerId) {
        return {
          ...p,
          stands: p.stands.map((s) => {
            const wire = s.wires.find((w) => w.id === hookWireId);
            if (wire) movedWire = wire;
            return {
              ...s,
              wires: s.wires.filter((w) => w.id !== hookWireId),
            };
          }),
        };
      }
      return p;
    });

    if (movedWire) {
      const finalPlayers = updatedPlayers.map((p) => {
        if (p.id === hookDestPlayerId) {
          const targetStand = p.stands[0];
          const newWires = [...targetStand.wires, movedWire];
          newWires.sort((a, b) => a.value - b.value);
          return {
            ...p,
            stands: [{ ...targetStand, wires: newWires }, ...p.stands.slice(1)],
          };
        }
        return p;
      });

      onUpdateGameState({
        players: finalPlayers,
        lastUpdated: Date.now(),
      });
    }

    setHookModalOpen(false);
  };

  // Card 1: Попытка перерезать красный провод напарника
  const handleAttemptCutCard1Red = () => {
    if (!card1TargetPlayerId || !card1WireId || !card1TaskId) return;
    const targetPlayer = gameState.players.find((p) => p.id === card1TargetPlayerId);
    const targetWire = targetPlayer?.stands.flatMap((s) => s.wires).find((w) => w.id === card1WireId);

    if (!targetWire) return;

    if (targetWire.type === 'red') {
      hapticWireCut();
      playVictorySound();
      const updatedPlayers = gameState.players.map((p) => {
        if (p.id !== card1TargetPlayerId) return p;
        return {
          ...p,
          stands: p.stands.map((s) => ({
            ...s,
            wires: s.wires.filter((w) => w.id !== card1WireId),
          })),
        };
      });

      const updatedPegs = gameState.pegs.map((peg) =>
        peg.type === 'red' && peg.value === targetWire.value ? { ...peg, isCut: true } : peg
      );

      const currentTasks = (missionId === 55 ? boxState.m55Tasks : boxState.m60Tasks) || [];
      const updatedTasks = currentTasks.map((t) => (t.id === card1TaskId ? { ...t, completed: true } : t));
      if (missionId === 55) {
        updateBoxState({ m55Tasks: updatedTasks });
      } else {
        updateBoxState({ m60Tasks: updatedTasks });
      }

      onUpdateGameState({
        players: updatedPlayers,
        pegs: updatedPegs,
      });

      onSetDetonator(gameState.detonatorPosition + 1);
      setCard1ModalOpen(false);
    } else {
      hapticAlarm();
      playExplosionSound();
      onTriggerDefeat('БОМБА ВЗОРВАЛАСЬ! Карта 1: Выбранный провод не был красным!');
      setCard1ModalOpen(false);
    }
  };

  // -------------------------------------------------------------
  // MISSION 55 & 60: Doctor Niet Tasks (Карты задач Доктора Неть)
  // -------------------------------------------------------------
  if (missionId === 55 || missionId === 60) {
    const tasks = (missionId === 55 ? boxState.m55Tasks : boxState.m60Tasks) || [];

    const handleCompleteTask = (taskId: string) => {
      hapticWireCut();
      playVictorySound();
      const updatedTasks = tasks.map((t) => (t.id === taskId ? { ...t, completed: true } : t));
      if (missionId === 55) {
        updateBoxState({ m55Tasks: updatedTasks });
      } else {
        updateBoxState({ m60Tasks: updatedTasks });
      }
      // Rule: "Как только текущая задача успешно решена, она сбрасывается, а детонатор передвигается на 1 ячейку назад."
      onSetDetonator(gameState.detonatorPosition + 1);
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-950/40 to-slate-900 border border-purple-500/30 shadow-md space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-purple-500/20 border border-purple-500/40 flex items-center justify-center">
              <Skull className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                Задачи Доктора Неть #{missionId}
              </h2>
              <p className="text-[10px] text-purple-300">
                Решение задачи сбрасывает карту и двигает детонатор на 1 шаг назад (+1 к безопасности)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowToolsBar(!showToolsBar)}
              className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1"
            >
              <Zap className="w-3 h-3" />
              <span>Инструменты 55–60</span>
            </button>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-500/20 text-purple-300 border border-purple-500/30">
              {tasks.filter((t) => t.completed).length}/{tasks.length} решено
            </span>
          </div>
        </div>

        {/* Box 55-60 Official Tools Toolbar */}
        {showToolsBar && (
          <div className="p-2.5 rounded-xl bg-black/60 border border-amber-500/30 space-y-2">
            <div className="text-[10px] font-bold text-amber-300 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                Официальные карты снаряжения (Коробка 55–60):
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              <button
                onClick={handleUseEmergencySupply}
                className="p-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 text-amber-200 text-left text-[10px] font-bold flex flex-col justify-between"
                title="Немедленно верните использованные карты снаряжения"
              >
                <span className="text-white font-black">⚡ Экстренный запас</span>
                <span className="text-[9px] text-amber-300/80">Вернуть все карты снаряжения</span>
              </button>

              <button
                onClick={() => setDisintegratorModalOpen(true)}
                className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-rose-200 text-left text-[10px] font-bold flex flex-col justify-between"
                title="Случайный маркер 1..12: все игроки режут оставшиеся провода с таким значением"
              >
                <span className="text-white font-black">⚡ Дезинтегратор</span>
                <span className="text-[9px] text-rose-300/80">Срезать число у всех игроков</span>
              </button>

              <button
                onClick={() => setHookModalOpen(true)}
                className="p-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/30 text-sky-200 text-left text-[10px] font-bold flex flex-col justify-between"
                title="Взять 1 провод у напарника в закрытую и положить к себе"
              >
                <span className="text-white font-black">🪝 Крюк</span>
                <span className="text-[9px] text-sky-300/80">Забрать 1 провод у напарника</span>
              </button>

              <div className="p-1.5 rounded-lg bg-slate-900/60 border border-slate-700 text-slate-300 text-left text-[9px]">
                <span className="font-bold text-white block">🏷️ Ярлычок «1 провод»</span>
                <span>Показывает, что провод с этим числом у вас ровно один.</span>
              </div>

              <div className="p-1.5 rounded-lg bg-slate-900/60 border border-slate-700 text-slate-300 text-left text-[9px]">
                <span className="font-bold text-white block">🎟️ Талончик «Вне очереди»</span>
                <span>В одиночку можно срезать 2 одинаковых провода, даже если не последние.</span>
              </div>
            </div>
          </div>
        )}

        {/* Task Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {tasks.map((task) => (
            <div
              key={task.id}
              className={`p-2.5 rounded-xl border transition-all ${
                task.completed
                  ? 'bg-purple-900/10 border-purple-500/20 opacity-50'
                  : 'bg-black/40 border-purple-500/30 hover:border-purple-500/60'
              }`}
            >
              <div className="flex items-start justify-between gap-1 mb-1">
                <span className="text-xs font-black text-white flex items-center gap-1">
                  {task.title}
                  {task.isIndividual ? (
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold">
                      Личная
                    </span>
                  ) : (
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 font-bold">
                      Командная
                    </span>
                  )}
                </span>
                {task.completed && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-slate-300 leading-snug mb-2">
                {task.description}
              </p>

              {/* Special interactive prompt for Card 1 */}
              {task.cardNumber === 1 && !task.completed && (
                <button
                  onClick={() => {
                    setCard1TaskId(task.id);
                    setCard1ModalOpen(true);
                  }}
                  className="w-full mb-1.5 py-1 px-2 rounded-lg bg-rose-600/30 hover:bg-rose-600/50 border border-rose-500/40 text-rose-200 text-[10px] font-bold flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-all"
                >
                  <Crosshair className="w-3.5 h-3.5 text-rose-400" />
                  <span>Попытка срезать красный провод напарника</span>
                </button>
              )}

              {/* Special visual targets for Card 8 */}
              {task.cardNumber === 8 && task.targetNumbers && (
                <div className="flex items-center gap-1.5 mb-2 text-[10px] text-purple-300">
                  <span className="font-bold">Целевые числа:</span>
                  <span className="font-mono font-black px-1.5 py-0.5 rounded bg-purple-500/30 text-white border border-purple-400/40">
                    #{task.targetNumbers[0]}
                  </span>
                  <span className="font-mono font-black px-1.5 py-0.5 rounded bg-purple-500/30 text-white border border-purple-400/40">
                    #{task.targetNumbers[1]}
                  </span>
                </div>
              )}

              {!task.completed ? (
                <button
                  onClick={() => handleCompleteTask(task.id)}
                  className="w-full py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-all"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Задача решена (+1 детонатор назад)</span>
                </button>
              ) : (
                <div className="text-[10px] font-bold text-emerald-400 flex items-center justify-center gap-1 py-0.5">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Выполнено</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Card 1 Red Wire Attempt Modal */}
        {card1ModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border-2 border-rose-500 rounded-2xl max-w-sm w-full p-4 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="font-black text-sm text-white flex items-center gap-1.5">
                  <Skull className="w-4 h-4 text-rose-400" />
                  Карта 1: Перерез красного провода
                </span>
                <button
                  onClick={() => setCard1ModalOpen(false)}
                  className="p-1 rounded text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
              <p className="text-[11px] text-rose-300">
                Укажите провод напарника. Если он окажется не красным — <strong>БОМБА ВЗРЫВАЕТСЯ НЕМЕДЛЕННО!</strong>
              </p>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 block">Выберите напарника:</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {gameState.players.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setCard1TargetPlayerId(p.id);
                        setCard1WireId(null);
                      }}
                      className={`p-2 rounded-xl border text-xs font-bold transition-all ${
                        card1TargetPlayerId === p.id
                          ? 'bg-rose-600 text-white border-rose-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>

                {card1TargetPlayerId && (
                  <div className="space-y-1.5 pt-1">
                    <label className="text-[10px] font-bold text-slate-400 block">
                      Укажите провод по счёту (слева направо):
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {gameState.players
                        .find((p) => p.id === card1TargetPlayerId)
                        ?.stands.flatMap((s) => s.wires)
                        .map((wire, idx) => (
                          <button
                            key={wire.id}
                            onClick={() => setCard1WireId(wire.id)}
                            className={`w-9 h-9 rounded-lg border font-mono font-bold text-xs flex items-center justify-center transition-all ${
                              card1WireId === wire.id
                                ? 'bg-rose-500 text-white border-rose-300 scale-105'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            #{idx + 1}
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={() => setCard1ModalOpen(false)}
                  className="flex-1 py-1.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs"
                >
                  Отмена
                </button>
                <button
                  disabled={!card1TargetPlayerId || !card1WireId}
                  onClick={handleAttemptCutCard1Red}
                  className="flex-1 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-black text-xs shadow-md"
                >
                  Резать! (Риск взрыва)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Disintegrator Modal */}
        {disintegratorModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border-2 border-rose-500 rounded-2xl max-w-sm w-full p-4 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="font-black text-sm text-white flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-rose-400" />
                  Дезинтегратор (⚡ Немедленный эффект)
                </span>
                <button
                  onClick={() => setDisintegratorModalOpen(false)}
                  className="p-1 rounded text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
              <p className="text-[11px] text-slate-300">
                Возьмите случайный маркер информации 1..12 (или выберите число). Все оставшиеся провода этого значения у ВСЕХ игроков будут немедленно перерезаны!
              </p>

              <div className="grid grid-cols-6 gap-1 pt-1">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    onClick={() => handleUseDisintegrator(n)}
                    className="h-9 rounded-lg bg-rose-600/30 hover:bg-rose-600 border border-rose-500/40 text-white font-mono font-bold text-xs flex items-center justify-center active:scale-95"
                  >
                    {n}
                  </button>
                ))}
              </div>

              <button
                onClick={() => handleUseDisintegrator()}
                className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-md flex items-center justify-center gap-1.5 active:scale-95"
              >
                <Sparkles className="w-4 h-4" />
                <span>Случайный маркер информации ⬛</span>
              </button>
            </div>
          </div>
        )}

        {/* Hook Modal */}
        {hookModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border-2 border-sky-500 rounded-2xl max-w-sm w-full p-4 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="font-black text-sm text-white flex items-center gap-1.5">
                  <span className="text-base">🪝</span>
                  Крюк (Взять провод у напарника)
                </span>
                <button
                  onClick={() => setHookModalOpen(false)}
                  className="p-1 rounded text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
              <p className="text-[11px] text-slate-300">
                Укажите провод у напарника, возьмите его в закрытую и положите к себе в руку.
              </p>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 block">От кого забрать провод:</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {gameState.players.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setHookSourcePlayerId(p.id);
                        setHookWireId(null);
                      }}
                      className={`p-2 rounded-xl border text-xs font-bold transition-all ${
                        hookSourcePlayerId === p.id
                          ? 'bg-sky-600 text-white border-sky-400'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>

                {hookSourcePlayerId && (
                  <div className="space-y-1.5 pt-1">
                    <label className="text-[10px] font-bold text-slate-400 block">
                      Укажите провод по позиции:
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {gameState.players
                        .find((p) => p.id === hookSourcePlayerId)
                        ?.stands.flatMap((s) => s.wires)
                        .map((wire, idx) => (
                          <button
                            key={wire.id}
                            onClick={() => setHookWireId(wire.id)}
                            className={`w-9 h-9 rounded-lg border font-mono font-bold text-xs flex items-center justify-center transition-all ${
                              hookWireId === wire.id
                                ? 'bg-sky-500 text-white border-sky-300 scale-105'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            #{idx + 1}
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                {hookWireId && (
                  <div className="space-y-1.5 pt-1">
                    <label className="text-[10px] font-bold text-slate-400 block">
                      Кому передать провод:
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {gameState.players.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setHookDestPlayerId(p.id)}
                          className={`p-2 rounded-xl border text-xs font-bold transition-all ${
                            hookDestPlayerId === p.id
                              ? 'bg-emerald-600 text-white border-emerald-400'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={() => setHookModalOpen(false)}
                  className="flex-1 py-1.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs"
                >
                  Отмена
                </button>
                <button
                  disabled={!hookSourcePlayerId || !hookWireId || !hookDestPlayerId}
                  onClick={handleApplyHook}
                  className="flex-1 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-black text-xs shadow-md"
                >
                  Передать провод
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION 56: Tripwires / Inverted Wire (Растяжки)
  // -------------------------------------------------------------
  if (missionId === 56) {
    const handleWorkInPairPenalty = () => {
      hapticAlarm();
      playWarningAlarmSound();
      // Rule: "Игрок может выполнить РАБОТУ В ПАРЕ с перевёрнутым проводом напарника, но детонатор продвигается на 1 ячейку вперёд."
      onSetDetonator(gameState.detonatorPosition - 1);
    };

    const handleMistakeOnTripwire = () => {
      hapticAlarm();
      playExplosionSound();
      onTriggerDefeat('ВЗРЫВ РАСТЯЖКИ! Ошибка при попытке перерезать свой перевёрнутый провод без снаряжения!');
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-950/40 to-slate-900 border border-rose-500/30 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-center">
              <Crosshair className="w-4 h-4 text-rose-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Растяжки сапёров #56
              </h2>
              <p className="text-[10px] text-rose-300">
                1 провод у каждого игрока перевёрнут лицом к напарникам. Ошибка = МГНОВЕННЫЙ ВЗРЫВ!
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse">
            Снаряжение ЗАПРЕЩЕНО
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-black/40 border border-rose-500/20 text-[11px] text-slate-300 space-y-1">
          <div className="font-bold text-rose-300 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            <span>Особые правила разминирования растяжки:</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 text-[10px] text-slate-400 pl-1">
            <li>Игрок должен сам перерезать свой перевёрнутый провод в одиночку без карт снаряжения.</li>
            <li>Если действие неудачно — бомба взрывается немедленно.</li>
            <li>Работа в паре с растяжкой напарника разрешена, но детонатор делает +1 шаг вперёд.</li>
          </ul>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {gameState.players.map((player) => {
            const invertedWire = player.stands
              .flatMap((s) => s.wires)
              .find((w) => w.isFacingAway);

            return (
              <div
                key={player.id}
                className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-700/60 flex flex-col items-center text-center gap-1.5"
              >
                <span className="text-[11px] font-bold text-slate-200 truncate w-full">
                  {player.name}
                </span>
                <div className="w-10 h-10 rounded-lg bg-rose-500/20 border-2 border-rose-500 flex items-center justify-center font-black text-sm text-rose-300 shadow-sm">
                  {invertedWire ? invertedWire.displayValue : '—'}
                </div>
                <span className="text-[9px] text-slate-400">
                  {invertedWire ? 'Видно напарникам' : 'Срезан'}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={handleWorkInPairPenalty}
            className="flex-1 py-1.5 px-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Работа в паре с растяжкой (Штраф детонатора -1)</span>
          </button>
          <button
            onClick={handleMistakeOnTripwire}
            className="py-1.5 px-3 rounded-xl bg-rose-600/30 hover:bg-rose-600/50 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all"
            title="Ошибка взрывает бомбу"
          >
            <Skull className="w-3.5 h-3.5" />
            <span>Ошибка = ВЗРЫВ</span>
          </button>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION 57: Mission Impossible (Миссия невыполнима)
  // -------------------------------------------------------------
  if (missionId === 57) {
    const numRestrictions = boxState.m57NumberRestrictions || {};
    const activeRestriction = boxState.m57ActiveRestriction || null;

    const handleSelectNumberRestriction = (card: RestrictionCard) => {
      hapticTap();
      playClickSound();
      updateBoxState({ m57ActiveRestriction: card });
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-950/40 to-slate-900 border border-indigo-500/30 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center">
              <Radio className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Миссия невыполнима #57
              </h2>
              <p className="text-[10px] text-indigo-300">
                12 чисел с прикреплёнными картами ограничений. При подтверждении числа активируется его ограничение!
              </p>
            </div>
          </div>
        </div>

        {/* Current Active Restriction */}
        <div className="p-3 rounded-xl bg-indigo-950/60 border-2 border-indigo-500 shadow-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-hidden">
            <ShieldAlert className="w-5 h-5 text-indigo-400 shrink-0 animate-pulse" />
            <div>
              <span className="text-[10px] uppercase font-black text-indigo-300 block">
                Активное ограничение команды:
              </span>
              <span className="text-xs font-bold text-white">
                {activeRestriction ? activeRestriction.title : 'Ограничений пока нет (выложите маркер подтверждения)'}
              </span>
            </div>
          </div>
          {activeRestriction && (
            <button
              onClick={() => updateBoxState({ m57ActiveRestriction: null })}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold"
            >
              Сброс
            </button>
          )}
        </div>

        {/* 12 Number - Restriction Pairs */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => {
            const restr = numRestrictions[num];
            const isConfirmed = (gameState.blueCuts[num] || 0) >= 4;
            const isActive = activeRestriction && restr && activeRestriction.id === restr.id;

            return (
              <button
                key={num}
                onClick={() => restr && handleSelectNumberRestriction(restr)}
                className={`p-1.5 rounded-lg border text-left flex flex-col justify-between transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white border-indigo-400 ring-2 ring-indigo-400'
                    : isConfirmed
                    ? 'bg-slate-800/80 border-slate-700 text-slate-300'
                    : 'bg-black/30 border-slate-800 hover:border-indigo-500/50 text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-mono font-black text-xs text-amber-400">#{num}</span>
                  {restr && (
                    <span className="font-bold text-[9px] px-1 rounded bg-slate-700 text-indigo-300">
                      {restr.letterOrNumber}
                    </span>
                  )}
                </div>
                <span className="text-[9px] font-bold truncate">
                  {restr ? restr.title : '—'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[11px] pt-1">
          <span className="text-slate-400 text-[10px]">
            Если не можете совершить действие из-за ограничения:
          </span>
          <button
            onClick={() => {
              hapticTap();
              playClickSound();
            }}
            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-[10px] border border-amber-500/20"
          >
            Пропустить ход (детонатор не двигается)
          </button>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION 58: Mike Gyver (Очумелые ручки)
  // -------------------------------------------------------------
  if (missionId === 58) {
    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950/40 to-slate-900 border border-amber-500/30 shadow-md space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
              <Zap className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Очумелые ручки Майка Гайвера #58
              </h2>
              <p className="text-[10px] text-amber-300">
                Двойные датчики подкручены жвачкой и скрепкой: они работают КАЖДЫЙ ХОД!
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            Датчики БЕСКОНЕЧНЫ
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-black/40 border border-amber-500/20 text-[11px] text-slate-300 flex items-center justify-between gap-2">
          <span className="text-slate-300 text-xs">
            Маркеры информации убраны в коробку. Даже при ошибке информация не раскрывается.
          </span>
          <button
            onClick={() => {
              hapticTap();
              playEquipmentUnlockSound();
            }}
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1 shadow-md active:scale-95 transition-all shrink-0"
          >
            <Zap className="w-3.5 h-3.5 fill-slate-950" />
            <span>Применить Двойной датчик</span>
          </button>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION 59: Nano to the Rescue (Нано спешит на помощь)
  // -------------------------------------------------------------
  if (missionId === 59) {
    const row = boxState.m59RowNumbers || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const nanoIdx = boxState.m59NanoIndex ?? Math.max(0, row.indexOf(7));
    const nanoFacing = boxState.m59NanoFacing || 'right';
    const faceDown = boxState.m59FaceDownNumbers || [];
    const currentNumber = row[nanoIdx];

    const handleMoveNano = (targetIdx: number) => {
      // Must move forward according to facing direction or stay
      const isForward = nanoFacing === 'right' ? targetIdx >= nanoIdx : targetIdx <= nanoIdx;
      if (!isForward) {
        hapticAlarm();
        playWarningAlarmSound();
        return;
      }
      hapticTap();
      playClickSound();
      updateBoxState({ m59NanoIndex: targetIdx });
    };

    const handleTurnNano = () => {
      hapticTap();
      playClickSound();
      updateBoxState({ m59NanoFacing: nanoFacing === 'right' ? 'left' : 'right' });
    };

    const handleTurnWithPenalty = () => {
      hapticAlarm();
      playWarningAlarmSound();
      onSetDetonator(gameState.detonatorPosition - 1);
      updateBoxState({ m59NanoFacing: nanoFacing === 'right' ? 'left' : 'right' });
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-cyan-950/40 to-slate-900 border border-cyan-500/30 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center">
              <Crosshair className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Навигатор Нано #59
              </h2>
              <p className="text-[10px] text-cyan-300">
                Нано стоит на числе <span className="font-bold text-amber-400 font-mono">[{currentNumber}]</span>, смотрит{' '}
                <span className="font-bold text-white">{nanoFacing === 'right' ? 'ВПРАВО →' : '← ВЛЕВО'}</span>
              </p>
            </div>
          </div>
          <button
            onClick={handleTurnNano}
            className="px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/30 text-cyan-300 text-[10px] font-bold flex items-center gap-1"
          >
            <RotateCw className="w-3 h-3" />
            <span>Повернуть</span>
          </button>
        </div>

        {/* 12 Cards in Shuffled Row */}
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
          {row.map((num, idx) => {
            const isNanoHere = idx === nanoIdx;
            const isConfirmed = (gameState.blueCuts[num] || 0) >= 4 || faceDown.includes(num);
            const canReach = nanoFacing === 'right' ? idx >= nanoIdx : idx <= nanoIdx;

            return (
              <button
                key={idx}
                onClick={() => handleMoveNano(idx)}
                className={`h-14 rounded-xl border flex flex-col items-center justify-center relative transition-all ${
                  isNanoHere
                    ? 'bg-cyan-600 text-white border-cyan-400 ring-2 ring-cyan-400 scale-105 shadow-md'
                    : isConfirmed
                    ? 'bg-slate-900/60 border-slate-800 text-slate-500'
                    : canReach
                    ? 'bg-black/40 border-cyan-500/30 text-cyan-200 hover:border-cyan-400'
                    : 'bg-black/20 border-slate-800/40 text-slate-600 opacity-40'
                }`}
                title={`Число ${num}`}
              >
                {isNanoHere && (
                  <span className="text-[8px] font-black uppercase text-amber-300 absolute -top-1 px-1 bg-slate-950 rounded border border-cyan-400">
                    {nanoFacing === 'right' ? '▶ НАНО' : '◀ НАНО'}
                  </span>
                )}
                <span className="font-mono font-black text-sm">{num}</span>
                <span className="text-[9px] text-slate-400">
                  {isConfirmed ? '4/4' : `${gameState.blueCuts[num] || 0}/4`}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={() => onSelectNumberForCut && onSelectNumberForCut(currentNumber)}
            className="flex-1 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Перерезать провод Нано [{currentNumber}]</span>
          </button>
          <button
            onClick={handleTurnWithPenalty}
            className="py-1.5 px-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center justify-center gap-1 active:scale-95"
            title="Разворот со штрафом если нет ходов впереди"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Разворот (детонатор -1)</span>
          </button>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION 61: Shut up and Work! (Замолчи и работай!)
  // -------------------------------------------------------------
  if (missionId === 61) {
    const playerRestrictions = boxState.m61PlayerRestrictions || {};
    const tableRestrictions = boxState.m61TableRestrictions || [];
    const consecutivePasses = boxState.m61ConsecutivePasses || 0;

    type RingSeat =
      | { kind: 'player'; playerId: number; label: string; card?: RestrictionCard }
      | { kind: 'table'; tableIdx: number; label: string; card?: RestrictionCard };

    const buildRing = (): RingSeat[] => {
      const players = gameState.players;
      if (players.length === 2) {
        return [
          { kind: 'player', playerId: players[0].id, label: players[0].name, card: playerRestrictions[players[0].id] },
          { kind: 'table', tableIdx: 0, label: 'Стол (слева от Капитана)', card: tableRestrictions[0] },
          { kind: 'player', playerId: players[1].id, label: players[1].name, card: playerRestrictions[players[1].id] },
          { kind: 'table', tableIdx: 1, label: 'Стол (справа от Капитана)', card: tableRestrictions[1] },
        ];
      }
      if (players.length === 3) {
        return [
          { kind: 'player', playerId: players[0].id, label: players[0].name, card: playerRestrictions[players[0].id] },
          { kind: 'table', tableIdx: 0, label: 'Стол (слева от Капитана)', card: tableRestrictions[0] },
          { kind: 'player', playerId: players[1].id, label: players[1].name, card: playerRestrictions[players[1].id] },
          { kind: 'player', playerId: players[2].id, label: players[2].name, card: playerRestrictions[players[2].id] },
        ];
      }
      return players.map((p) => ({
        kind: 'player' as const,
        playerId: p.id,
        label: p.name,
        card: playerRestrictions[p.id],
      }));
    };

    const handleRotateRestrictions = (dir: 'cw' | 'ccw') => {
      hapticTap();
      playClickSound();
      const ring = buildRing();
      const len = ring.length;
      const newPlayerMap: { [pid: number]: RestrictionCard } = { ...playerRestrictions };
      const newTable = [...tableRestrictions];

      ring.forEach((seat, idx) => {
        const fromIdx = dir === 'cw' ? (idx - 1 + len) % len : (idx + 1) % len;
        const incomingCard = ring[fromIdx].card;
        if (!incomingCard) return;
        if (seat.kind === 'player') {
          newPlayerMap[seat.playerId] = incomingCard;
        } else {
          newTable[seat.tableIdx] = incomingCard;
        }
      });

      updateBoxState({
        m61PlayerRestrictions: newPlayerMap,
        m61TableRestrictions: newTable,
        m61ConsecutivePasses: 0,
      });
    };

    const handleReplaceRestrictionWithPenalty = (playerId: number) => {
      hapticAlarm();
      playWarningAlarmSound();
      const elPool = FULL_RESTRICTION_CARDS.slice(5); // Е–Л
      const currentCardId = playerRestrictions[playerId]?.id;
      const usedIds = new Set(Object.values(playerRestrictions).map((c) => c.id));
      const freshPool = elPool.filter((c) => !usedIds.has(c.id) && c.id !== currentCardId);
      const candidates = freshPool.length > 0 ? freshPool : elPool.filter((c) => c.id !== currentCardId);
      const replacement = candidates[Math.floor(Math.random() * candidates.length)] || elPool[0];

      updateBoxState({
        m61PlayerRestrictions: {
          ...playerRestrictions,
          [playerId]: replacement,
        },
        m61ConsecutivePasses: 0,
      });
      onSetDetonator(gameState.detonatorPosition - 1);
    };

    const handleRecordPass = () => {
      const nextPasses = consecutivePasses + 1;
      if (nextPasses >= gameState.playerCount) {
        hapticAlarm();
        playExplosionSound();
        updateBoxState({ m61ConsecutivePasses: nextPasses });
        onTriggerDefeat('БОМБА ВЗОРВАЛАСЬ! Ни один игрок не смог совершить действие за целый раунд (#61).');
      } else {
        hapticTap();
        playClickSound();
        updateBoxState({ m61ConsecutivePasses: nextPasses });
      }
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-teal-950/40 to-slate-900 border border-teal-500/30 shadow-md space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-500/20 border border-teal-500/40 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4 text-teal-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Круговорот ограничений #61
              </h2>
              <p className="text-[10px] text-teal-300">
                В начале раунда сдвиньте карты по кругу (↻ или ↺). Если все подряд спасуют за раунд — ВЗРЫВ!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => handleRotateRestrictions('ccw')}
              className="px-2 py-1 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-[10px] font-bold flex items-center gap-1 active:scale-95"
              title="Обмен против часовой стрелки"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Против ↺</span>
            </button>
            <button
              onClick={() => handleRotateRestrictions('cw')}
              className="px-2 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-[10px] font-bold flex items-center gap-1 active:scale-95"
              title="Обмен по часовой стрелке"
            >
              <RotateCw className="w-3 h-3" />
              <span>По часовой ↻</span>
            </button>
          </div>
        </div>

        {/* Player restrictions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
          {gameState.players.map((player) => {
            const restr = playerRestrictions[player.id];
            return (
              <div
                key={player.id}
                className="p-2.5 rounded-xl bg-black/40 border border-teal-500/20 flex flex-col justify-between gap-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-white truncate">{player.name}</span>
                  {restr && (
                    <span className="px-1.5 py-0.2 rounded bg-teal-500/20 text-teal-300 font-mono font-black text-[10px]">
                      {restr.letterOrNumber}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-200 font-bold">
                  {restr ? restr.title : 'Ограничение не назначено'}
                </div>
                {restr && (
                  <div className="text-[10px] text-slate-400 leading-snug">
                    {restr.rule}
                  </div>
                )}
                <button
                  onClick={() => handleReplaceRestrictionWithPenalty(player.id)}
                  className="w-full py-1 rounded bg-slate-800 hover:bg-slate-700 text-rose-300 text-[10px] font-bold border border-rose-500/20 active:scale-95"
                >
                  Сбросить → Е–Л (Детонатор -1)
                </button>
              </div>
            );
          })}
        </div>

        {/* Extra table restriction slots for 2-3 players */}
        {tableRestrictions.length > 0 && (
          <div className="p-2.5 rounded-xl bg-teal-950/30 border border-teal-500/20 space-y-1.5">
            <div className="text-[10px] font-bold text-teal-300 uppercase">
              На столе в круговороте ({gameState.playerCount === 2 ? 'слева и справа от Капитана' : 'слева от Капитана'}):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {tableRestrictions.map((card, tIdx) => (
                <div
                  key={tIdx}
                  className="p-2 rounded-lg bg-black/40 border border-slate-700/80 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-[10px] text-slate-400">
                      {gameState.playerCount === 2
                        ? tIdx === 0
                          ? 'Ячейка стола (слева)'
                          : 'Ячейка стола (справа)'
                        : 'Ячейка стола (слева)'}
                    </div>
                    <div className="text-[11px] font-bold text-slate-200">{card.title}</div>
                  </div>
                  <span className="px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 font-mono font-black text-xs">
                    {card.letterOrNumber}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Consecutive passes bar */}
        <div className="p-2.5 rounded-xl bg-black/40 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-300">Пропуски в раунде:</span>
            <span
              className={`px-2 py-0.5 rounded font-mono font-black text-xs ${
                consecutivePasses >= gameState.playerCount - 1
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-slate-800 text-amber-300'
              }`}
            >
              {consecutivePasses} / {gameState.playerCount}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {consecutivePasses > 0 && (
              <button
                onClick={() => {
                  hapticTap();
                  playClickSound();
                  updateBoxState({ m61ConsecutivePasses: 0 });
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold"
              >
                Ход сыгран (сбросить)
              </button>
            )}
            <button
              onClick={handleRecordPass}
              className="px-2.5 py-1 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 text-[10px] font-bold active:scale-95"
            >
              +1 Пропуск (не может играть)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION 62: Armageddon Roulette (Рулетка Армагеддона)
  // -------------------------------------------------------------
  if (missionId === 62) {
    const roulette = boxState.m62RouletteNumbers || [2, 5, 8, 11];
    const cleared = boxState.m62ClearedRouletteNumbers || [];

    const handleClearRoulette = (num: number) => {
      hapticWireCut();
      playVictorySound();
      updateBoxState({ m62ClearedRouletteNumbers: [...cleared, num] });
      // Rule: "Каждый раз, как вы перерезаете 4 провода с тем же значением, что и на открытой карте, продвигайте детонатор на 1 ячейку назад."
      onSetDetonator(gameState.detonatorPosition + 1);
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950/40 to-slate-900 border border-amber-500/30 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
              <Crosshair className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Рулетка Армагеддона #62
              </h2>
              <p className="text-[10px] text-amber-300">
                Зачистка 4 проводов с числами рулетки откатывает детонатор назад (+1)
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/30">
            {cleared.length}/{roulette.length} зачищено
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {roulette.map((num) => {
            const isCleared = cleared.includes(num);
            const cutsCount = gameState.blueCuts[num] || 0;
            const canClaim = cutsCount >= 4 && !isCleared;

            return (
              <div
                key={num}
                className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
                  isCleared
                    ? 'bg-emerald-950/20 border-emerald-500/30 opacity-60'
                    : canClaim
                    ? 'bg-amber-500/20 border-amber-500 ring-2 ring-amber-400 animate-pulse'
                    : 'bg-black/40 border-slate-800'
                }`}
              >
                <span className="text-[10px] text-slate-400 font-bold uppercase">Рулетка</span>
                <span className="font-mono font-black text-2xl text-white">#{num}</span>
                <span className="text-[10px] text-slate-300">
                  {isCleared ? 'Откат получен' : `${cutsCount}/4 проводов`}
                </span>
                {canClaim && (
                  <button
                    onClick={() => handleClearRoulette(num)}
                    className="w-full py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[10px] active:scale-95 transition-all"
                  >
                    +1 детонатор назад
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION 63: Titanic II (Титаник II: Кислород)
  // -------------------------------------------------------------
  if (missionId === 63) {
    const currentOxygen = boxState.m63OxygenPool ?? 14;
    const maxOxygen = boxState.m63InitialOxygenPool ?? 14;

    const handleSpendOxygen = (amount: number) => {
      if (currentOxygen < amount) {
        hapticAlarm();
        playWarningAlarmSound();
        return;
      }
      hapticTap();
      playClickSound();
      updateBoxState({ m63OxygenPool: currentOxygen - amount });
    };

    const handleResetRoundOxygen = () => {
      hapticTap();
      playEquipmentUnlockSound();
      // Rule: "После каждого раунда капитан начинает свой ход с того, что берёт все жетоны из запаса."
      updateBoxState({ m63OxygenPool: maxOxygen });
    };

    const handleNoOxygenSkip = () => {
      hapticAlarm();
      playWarningAlarmSound();
      // Rule: "Если игрок не может совершить действие, потому что ему не хватает кислорода, он пропускает ход, а детонатор продвигается на 1 ячейку вперёд."
      onSetDetonator(gameState.detonatorPosition - 1);
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-sky-950/40 to-slate-900 border border-sky-500/30 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center">
              <Wind className="w-4 h-4 text-sky-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Титаник II: Запас кислорода #63
              </h2>
              <p className="text-[10px] text-sky-300">
                Срез провода со значением [N] стоит ровно [N] жетонов кислорода!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-sky-500/20 border border-sky-400/40">
            <Wind className="w-4 h-4 text-sky-300" />
            <span className="font-mono font-black text-sm text-sky-200">
              {currentOxygen} / {maxOxygen}
            </span>
          </div>
        </div>

        {/* Oxygen tracker & fast buttons */}
        <div className="p-3 rounded-xl bg-black/40 border border-sky-500/20 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-bold">Сбросить кислород на срез:</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => (
                <button
                  key={num}
                  onClick={() => handleSpendOxygen(num)}
                  disabled={currentOxygen < num}
                  className="w-6 h-6 rounded bg-sky-900/60 hover:bg-sky-700 disabled:opacity-20 text-sky-200 font-mono font-bold text-[10px] border border-sky-500/30"
                  title={`Сбросить ${num} кислорода`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={handleResetRoundOxygen}
              className="flex-1 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Капитан забирает весь кислород (Новый раунд)</span>
            </button>
            <button
              onClick={handleNoOxygenSkip}
              className="py-1.5 px-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 font-bold text-xs flex items-center gap-1 active:scale-95"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Не хватает кислорода (Детонатор -1)</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION 64: Tripwires Strike Back (Растяжки наносят ответный удар)
  // -------------------------------------------------------------
  if (missionId === 64) {
    const handleMistake = () => {
      hapticAlarm();
      playExplosionSound();
      onTriggerDefeat('ВЗРЫВ ДВОЙНОЙ РАСТЯЖКИ! Ошибка при попытке перерезать свой провод-растяжку!');
    };

    const handleWorkInPair = () => {
      hapticAlarm();
      playWarningAlarmSound();
      onSetDetonator(gameState.detonatorPosition - 1);
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-950/40 to-slate-900 border border-rose-500/30 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-center">
              <Crosshair className="w-4 h-4 text-rose-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Двойные растяжки #64
              </h2>
              <p className="text-[10px] text-rose-300">
                По 2 провода у каждого сапёра (меньшее слева, большее справа). Ошибка = ВЗРЫВ!
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse">
            Снаряжение ЗАПРЕЩЕНО
          </span>
        </div>

        {/* Players' 2 Inverted Wires */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
          {gameState.players.map((player) => {
            const awayWires = player.stands.flatMap((s) => s.wires).filter((w) => w.isFacingAway);
            return (
              <div
                key={player.id}
                className="p-2.5 rounded-xl bg-black/40 border border-rose-500/20 flex flex-col items-center gap-1.5"
              >
                <span className="text-xs font-bold text-white truncate w-full text-center">
                  {player.name}
                </span>
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-center">
                    <span className="text-[9px] text-slate-400 mb-0.5">Левый (меньший)</span>
                    <div className="w-9 h-9 rounded-lg bg-rose-500/20 border-2 border-rose-500 flex items-center justify-center font-black text-xs text-rose-300">
                      {awayWires[0] ? awayWires[0].displayValue : '✓'}
                    </div>
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-[9px] text-slate-400 mb-0.5">Правый (больший)</span>
                    <div className="w-9 h-9 rounded-lg bg-rose-500/20 border-2 border-rose-500 flex items-center justify-center font-black text-xs text-rose-300">
                      {awayWires[1] ? awayWires[1].displayValue : '✓'}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={handleWorkInPair}
            className="flex-1 py-1.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/30 text-amber-300 font-bold text-xs flex items-center justify-center gap-1"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Работа в паре с растяжкой напарника (Детонатор -1)</span>
          </button>
          <button
            onClick={handleMistake}
            className="py-1.5 px-3 rounded-xl bg-rose-600/30 hover:bg-rose-600/50 border border-rose-500/40 text-rose-300 font-bold text-xs flex items-center gap-1"
          >
            <Skull className="w-3.5 h-3.5" />
            <span>Ошибка = ВЗРЫВ</span>
          </button>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION 65: Pull the Strings (Подёргаем за проводочки)
  // -------------------------------------------------------------
  if (missionId === 65) {
    const playerCards = boxState.m65PlayerCards || {};

    const handleFlipCard = (playerId: number, cardNum: number) => {
      hapticTap();
      playClickSound();
      const current = playerCards[playerId] || [];
      const updated = current.map((c) => (c.num === cardNum ? { ...c, isFaceUp: !c.isFaceUp } : c));
      updateBoxState({
        m65PlayerCards: {
          ...playerCards,
          [playerId]: updated,
        },
      });
    };

    const handleFlipAllCompleted = () => {
      hapticWireCut();
      playEquipmentUnlockSound();
      const nextMap: { [pid: number]: { num: number; isFaceUp: boolean }[] } = {};
      Object.entries(playerCards).forEach(([pidStr, cards]) => {
        nextMap[Number(pidStr)] = cards.map((c) =>
          (gameState.blueCuts[c.num] || 0) >= 4 ? { ...c, isFaceUp: false } : c
        );
      });
      updateBoxState({ m65PlayerCards: nextMap });
    };

    const handleTransferCard = (fromPid: number, toPid: number, cardNum: number) => {
      if (fromPid === toPid) return;
      hapticTap();
      playClickSound();
      const existingCard = (playerCards[fromPid] || []).find((c) => c.num === cardNum);
      if (!existingCard) return;
      const fromCards = (playerCards[fromPid] || []).filter((c) => c.num !== cardNum);
      const toCards = [...(playerCards[toPid] || []), { num: cardNum, isFaceUp: existingCard.isFaceUp }];
      updateBoxState({
        m65PlayerCards: {
          ...playerCards,
          [fromPid]: fromCards,
          [toPid]: toCards,
        },
      });
      setM65TransferModalOpen(false);
      setM65SelectedCard(null);
      setM65TargetPlayerId(null);
    };

    const openTransferForPlayer = (fromPid: number) => {
      hapticTap();
      playClickSound();
      const cards = playerCards[fromPid] || [];
      setM65SourcePlayerId(fromPid);
      setM65SelectedCard(cards[0]?.num ?? null);
      const firstTeammate = gameState.players.find((p) => p.id !== fromPid);
      setM65TargetPlayerId(firstTeammate ? firstTeammate.id : null);
      setM65TransferModalOpen(true);
    };

    const hasUnflippedDone = Object.values(playerCards).some((cards) =>
      cards.some((c) => c.isFaceUp && (gameState.blueCuts[c.num] || 0) >= 4)
    );

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-violet-950/40 to-slate-900 border border-violet-500/30 shadow-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-violet-500/20 border border-violet-500/40 flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4 text-violet-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Подёргаем за проводочки #65
              </h2>
              <p className="text-[10px] text-violet-300">
                Резать можно только открытые числа перед собой. В конце хода отдайте 1 карту (открытую или закрытую) напарнику!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {hasUnflippedDone && (
              <button
                onClick={handleFlipAllCompleted}
                className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold animate-pulse"
              >
                Перевернуть 4/4
              </button>
            )}
            <button
              onClick={() => onSetDetonator(gameState.detonatorPosition - 1)}
              className="px-2 py-1 rounded bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 text-[10px] font-bold"
            >
              Нет нужных проводов (Детонатор -1)
            </button>
          </div>
        </div>

        {/* Players and their cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
          {gameState.players.map((player) => {
            const cards = playerCards[player.id] || [];
            return (
              <div
                key={player.id}
                className="p-2.5 rounded-xl bg-black/40 border border-violet-500/20 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-white truncate">{player.name}</span>
                  <span className="text-[10px] text-violet-300 font-mono font-bold">
                    {cards.length} карт
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {cards.map((c) => {
                    const isAll4Cut = (gameState.blueCuts[c.num] || 0) >= 4;
                    return (
                      <button
                        key={c.num}
                        onClick={() => handleFlipCard(player.id, c.num)}
                        className={`px-2 py-1 rounded-lg border font-mono font-black text-xs transition-all ${
                          c.isFaceUp
                            ? isAll4Cut
                              ? 'bg-emerald-600 text-white border-emerald-400 ring-1 ring-emerald-300'
                              : 'bg-violet-600 text-white border-violet-400 shadow-sm'
                            : 'bg-slate-800 text-slate-400 border-slate-700 line-through'
                        }`}
                        title={
                          c.isFaceUp
                            ? isAll4Cut
                              ? 'Все 4 срезаны! Нажмите, чтобы перевернуть лицом вниз'
                              : 'Лицом вверх: можно резать (нажмите чтобы перевернуть)'
                            : 'Лицом вниз (4/4 срезаны, всегда можно отдать напарнику)'
                        }
                      >
                        {c.num}
                      </button>
                    );
                  })}
                  {cards.length === 0 && (
                    <span className="text-[10px] text-slate-500 italic">Нет карт</span>
                  )}
                </div>
                <button
                  onClick={() => openTransferForPlayer(player.id)}
                  disabled={cards.length === 0}
                  className="w-full py-1 rounded-lg bg-violet-600/30 hover:bg-violet-600/50 disabled:opacity-30 text-violet-200 border border-violet-500/30 text-[10px] font-bold flex items-center justify-center gap-1"
                >
                  <ArrowRight className="w-3 h-3" />
                  <span>Отдать карту напарнику</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* M65 Transfer Modal */}
        {m65TransferModalOpen && m65SourcePlayerId !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-violet-500/40 p-4 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white">
                  Передать карту (конец хода)
                </h3>
                <button
                  onClick={() => setM65TransferModalOpen(false)}
                  className="text-xs text-slate-400 hover:text-white font-bold"
                >
                  Закрыть
                </button>
              </div>

              <div className="text-xs text-violet-300">
                От игрока:{' '}
                <strong className="text-white">
                  {gameState.players.find((p) => p.id === m65SourcePlayerId)?.name}
                </strong>
              </div>

              <div className="space-y-1">
                <div className="text-[11px] font-bold text-slate-300">1. Выберите карту:</div>
                <div className="flex flex-wrap gap-1.5">
                  {(playerCards[m65SourcePlayerId] || []).map((c) => (
                    <button
                      key={c.num}
                      onClick={() => {
                        hapticTap();
                        setM65SelectedCard(c.num);
                      }}
                      className={`px-3 py-1.5 rounded-lg font-mono font-black text-xs border transition-all ${
                        m65SelectedCard === c.num
                          ? 'bg-amber-500 text-slate-950 border-amber-300 ring-2 ring-amber-400'
                          : c.isFaceUp
                          ? 'bg-violet-600/40 text-white border-violet-500/50'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {c.num} {c.isFaceUp ? '' : '(рубашка)'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[11px] font-bold text-slate-300">2. Кому передать:</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {gameState.players
                    .filter((p) => p.id !== m65SourcePlayerId)
                    .map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          hapticTap();
                          setM65TargetPlayerId(p.id);
                        }}
                        className={`p-2 rounded-lg text-xs font-bold border text-left truncate ${
                          m65TargetPlayerId === p.id
                            ? 'bg-emerald-600 text-white border-emerald-400'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                </div>
              </div>

              <button
                onClick={() => {
                  if (m65SourcePlayerId !== null && m65TargetPlayerId !== null && m65SelectedCard !== null) {
                    handleTransferCard(m65SourcePlayerId, m65TargetPlayerId, m65SelectedCard);
                  }
                }}
                disabled={m65SelectedCard === null || m65TargetPlayerId === null}
                className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white font-black text-xs"
              >
                Подтвердить передачу
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION 66: The Big Boss (Большой босс! - Бункер Доктора Неть)
  // -------------------------------------------------------------
  if (missionId === 66) {
    const compass = boxState.m66CompassRestrictions || {
      north: FULL_RESTRICTION_CARDS[0],
      east: FULL_RESTRICTION_CARDS[1],
      south: FULL_RESTRICTION_CARDS[2],
      west: FULL_RESTRICTION_CARDS[3],
      action: FULL_RESTRICTION_CARDS[4],
    };

    const sapperPos = boxState.m66SapperPos || { x: 0, y: 0, floor: 1 };
    const currentFloor = sapperPos.floor;
    const stage = boxState.m66Stage || 'helicopter';

    const handleMoveSapper = (dir: 'north' | 'east' | 'south' | 'west') => {
      hapticTap();
      playClickSound();

      let dx = 0;
      let dy = 0;
      if (dir === 'north') dy = -1;
      if (dir === 'south') dy = 1;
      if (dir === 'east') dx = 1;
      if (dir === 'west') dx = -1;

      const newX = Math.max(0, Math.min(3, sapperPos.x + dx));
      const newY = Math.max(0, Math.min(3, sapperPos.y + dy));

      // Trap cells check
      const isTrap =
        (currentFloor === 1 && newX === 2 && newY === 0) ||
        (currentFloor === 2 && newX === 1 && newY === 1);
      if (isTrap) {
        hapticAlarm();
        playWarningAlarmSound();
        onSetDetonator(gameState.detonatorPosition - 1);
      }

      updateBoxState({
        m66SapperPos: {
          x: newX,
          y: newY,
          floor: currentFloor,
        },
      });
    };

    const handleSwitchFloor = () => {
      hapticTap();
      playEquipmentUnlockSound();
      updateBoxState({
        m66SapperPos: {
          x: currentFloor === 1 ? 0 : 3,
          y: currentFloor === 1 ? 0 : 3,
          floor: currentFloor === 1 ? 2 : 1,
        },
        m66Stage: currentFloor === 1 && stage === 'guard_neutralized' ? 'basement' : stage,
      });
    };

    const handleOpenSwapModal = () => {
      hapticTap();
      playEquipmentUnlockSound();
      setM66SwapSelectedSlot(null);
      setM66SwapSecondsRemaining(10);
      setM66SwapModalOpen(true);
    };

    const handleSwapSlotClick = (slot: 'north' | 'east' | 'south' | 'west' | 'action') => {
      if (m66SwapSecondsRemaining !== null && m66SwapSecondsRemaining <= 0) return;
      hapticTap();
      playClickSound();
      if (!m66SwapSelectedSlot) {
        setM66SwapSelectedSlot(slot);
        return;
      }
      if (m66SwapSelectedSlot === slot) {
        setM66SwapSelectedSlot(null);
        return;
      }
      const nextCompass = {
        ...compass,
        [m66SwapSelectedSlot]: compass[slot],
        [slot]: compass[m66SwapSelectedSlot],
      };
      updateBoxState({ m66CompassRestrictions: nextCompass });
      setM66SwapSelectedSlot(null);
    };

    const handleTriggerStageAction = (actionKey: 'door' | 'guard' | 'lever' | 'doctor') => {
      hapticWireCut();
      playVictorySound();
      if (actionKey === 'door') updateBoxState({ m66Stage: 'door_opened' });
      if (actionKey === 'guard') updateBoxState({ m66Stage: 'guard_neutralized' });
      if (actionKey === 'lever') {
        updateBoxState({ m66Stage: 'laser_disabled', m66YellowLaserActive: false });
        handleOpenSwapModal();
      }
      if (actionKey === 'doctor') updateBoxState({ m66Stage: 'doctor_arrested' });
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-red-950/40 via-purple-950/30 to-slate-900 border-2 border-red-500/40 shadow-lg space-y-3">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-red-600/30 border border-red-500/50 flex items-center justify-center animate-pulse">
              <Skull className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                ФИНАЛ: Бункер Доктора Неть #66
              </h2>
              <p className="text-[10px] text-red-300">
                Штурм двухэтажного бункера под аудиозапись 66.mp3! Сохраняйте ориентацию «С» (Север).
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleOpenSwapModal}
              className="px-2 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-[10px] border border-amber-500/40 flex items-center gap-1 active:scale-95"
              title="10 секунд на замену 5 карт ограничений после отключения лазера"
            >
              <RefreshCw className="w-3 h-3" />
              <span>10с Обмен карт</span>
            </button>
            <button
              onClick={handleSwitchFloor}
              className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs border border-amber-500/30 flex items-center gap-1 shadow-sm active:scale-95"
            >
              <span>{currentFloor === 1 ? 'Этаж 1 (Вход)' : 'Этаж 2 (Подвал)'}</span>
              <RotateCw className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* 4 Compass Restrictions & Action Card */}
        <div className="p-2.5 rounded-xl bg-black/50 border border-red-500/30 space-y-2">
          <div className="text-[10px] font-bold text-slate-300 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-red-400" />
              4 стороны карты бункера:
            </span>
            <span className="text-amber-400 font-mono text-[10px] truncate">
              ДЕЙСТВИЕ [{compass.action.letterOrNumber}]: {compass.action.title}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-center">
            <div className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-700">
              <span className="text-[9px] font-bold text-sky-400 block">СЕВЕР [▲] ({compass.north.letterOrNumber})</span>
              <span className="text-[10px] text-slate-200 font-medium line-clamp-1">{compass.north.title}</span>
            </div>
            <div className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-700">
              <span className="text-[9px] font-bold text-emerald-400 block">ВОСТОК [▶] ({compass.east.letterOrNumber})</span>
              <span className="text-[10px] text-slate-200 font-medium line-clamp-1">{compass.east.title}</span>
            </div>
            <div className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-700">
              <span className="text-[9px] font-bold text-amber-400 block">ЮГ [▼] ({compass.south.letterOrNumber})</span>
              <span className="text-[10px] text-slate-200 font-medium line-clamp-1">{compass.south.title}</span>
            </div>
            <div className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-700">
              <span className="text-[9px] font-bold text-rose-400 block">ЗАПАД [◀] ({compass.west.letterOrNumber})</span>
              <span className="text-[10px] text-slate-200 font-medium line-clamp-1">{compass.west.title}</span>
            </div>
          </div>
        </div>

        {/* Bunker Grid & Sapper piece navigation */}
        <div className="p-3 rounded-xl bg-black/60 border border-red-500/20 flex flex-col items-center gap-2">
          <div className="flex items-center justify-between w-full text-xs font-bold text-slate-300">
            <span>План бункера ({currentFloor === 1 ? '1-й этаж' : '2-й этаж: Подвал'}):</span>
            <button
              onClick={() => {
                hapticAlarm();
                playWarningAlarmSound();
                onSetDetonator(gameState.detonatorPosition - 1);
              }}
              className="px-2 py-0.5 rounded bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 text-[10px] font-bold"
            >
              🕸️ Капкан (Детонатор -1)
            </button>
          </div>

          {/* 4x4 Grid Representation */}
          <div className="grid grid-cols-4 gap-1 w-full max-w-xs">
            {Array.from({ length: 16 }).map((_, idx) => {
              const x = idx % 4;
              const y = Math.floor(idx / 4);
              const isSapper = sapperPos.x === x && sapperPos.y === y;

              let label = '';
              let bg = 'bg-slate-900/60 border-slate-800';

              if (currentFloor === 1) {
                if (x === 0 && y === 0) {
                  label = '🚁 Верт.';
                  bg = 'bg-sky-950/40 border-sky-500/40 text-sky-300';
                } else if (x === 2 && y === 0) {
                  label = '🕸️ Капкан';
                  bg = 'bg-orange-950/40 border-orange-500/40 text-orange-300';
                } else if (x === 1 && y === 1) {
                  label = '🔑 Ключ';
                  bg = 'bg-amber-950/40 border-amber-500/40 text-amber-300';
                } else if (x === 2 && y === 1) {
                  label = '👮 Охрана';
                  bg = 'bg-rose-950/40 border-rose-500/40 text-rose-300';
                } else if (x === 3 && y === 3) {
                  label = '🪜 Лестница';
                  bg = 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300';
                }
              } else {
                if (x === 0 && y === 0) {
                  label = '🪜 Лестница';
                  bg = 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300';
                } else if (x === 1 && y === 1) {
                  label = '🕸️ Капкан';
                  bg = 'bg-orange-950/40 border-orange-500/40 text-orange-300';
                } else if (x === 1 && y === 2) {
                  label = boxState.m66YellowLaserActive === false ? '⚡ Откл.' : '⚡ Лазер';
                  bg = 'bg-yellow-950/40 border-yellow-500/40 text-yellow-300';
                } else if (x === 2 && y === 0) {
                  label = '🕹️ Рычаг';
                  bg = 'bg-purple-950/40 border-purple-500/40 text-purple-300';
                } else if (x === 3 && y === 3) {
                  label = '💀 Неть!';
                  bg = 'bg-red-950/60 border-red-500/60 text-red-300';
                }
              }

              return (
                <div
                  key={idx}
                  className={`h-12 rounded-lg border flex flex-col items-center justify-center p-0.5 text-center transition-all ${
                    isSapper
                      ? 'ring-2 ring-amber-400 bg-amber-500/30 text-white font-black scale-105'
                      : bg
                  }`}
                >
                  {isSapper ? (
                    <span className="text-[10px] font-black text-amber-300 flex items-center gap-0.5">
                      📍 САПЁР
                    </span>
                  ) : null}
                  <span className="text-[9px] font-bold truncate">{label}</span>
                </div>
              );
            })}
          </div>

          {/* Directional Pad */}
          <div className="flex flex-col items-center gap-1 pt-1">
            <button
              onClick={() => handleMoveSapper('north')}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 active:scale-95"
              title="Переместиться на Север"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-4">
              <button
                onClick={() => handleMoveSapper('west')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-300 border border-slate-700 active:scale-95"
                title="Переместиться на Запад"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="text-[10px] text-slate-400 font-mono font-bold">ХОД</span>
              <button
                onClick={() => handleMoveSapper('east')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 active:scale-95"
                title="Переместиться на Восток"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={() => handleMoveSapper('south')}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 active:scale-95"
              title="Переместиться на Юг"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Story Stages Quick Triggers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
          <button
            onClick={() => handleTriggerStageAction('door')}
            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black flex items-center justify-center gap-1 transition-all ${
              stage === 'door_opened'
                ? 'bg-emerald-600/30 text-emerald-300 border-emerald-500/40'
                : 'bg-black/40 text-slate-300 border-slate-800 hover:border-amber-500/40'
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>Бункер открыт</span>
          </button>
          <button
            onClick={() => handleTriggerStageAction('guard')}
            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black flex items-center justify-center gap-1 transition-all ${
              stage === 'guard_neutralized'
                ? 'bg-emerald-600/30 text-emerald-300 border-emerald-500/40'
                : 'bg-black/40 text-slate-300 border-slate-800 hover:border-amber-500/40'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Охрана вырублена</span>
          </button>
          <button
            onClick={() => handleTriggerStageAction('lever')}
            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black flex items-center justify-center gap-1 transition-all ${
              stage === 'laser_disabled'
                ? 'bg-emerald-600/30 text-emerald-300 border-emerald-500/40'
                : 'bg-black/40 text-slate-300 border-slate-800 hover:border-amber-500/40'
            }`}
          >
            <Unlock className="w-3.5 h-3.5" />
            <span>Лазер отключён (2 жёлтых)</span>
          </button>
          <button
            onClick={() => handleTriggerStageAction('doctor')}
            className={`py-1.5 px-2 rounded-xl border text-[10px] font-black flex items-center justify-center gap-1 transition-all ${
              stage === 'doctor_arrested'
                ? 'bg-emerald-600/30 text-emerald-300 border-emerald-500/40'
                : 'bg-black/40 text-slate-300 border-slate-800 hover:border-amber-500/40'
            }`}
          >
            <Skull className="w-3.5 h-3.5" />
            <span>Неть в наручниках</span>
          </button>
        </div>

        {/* M66 10-Second Swap Modal */}
        {m66SwapModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-amber-500/50 p-4 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-amber-400" />
                  <span>Лазер отключён! Обмен 5 карт</span>
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-mono font-black text-sm ${
                    (m66SwapSecondsRemaining ?? 0) === 0
                      ? 'bg-rose-600 text-white'
                      : (m66SwapSecondsRemaining ?? 0) <= 3
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'bg-amber-500 text-slate-950'
                  }`}
                >
                  {(m66SwapSecondsRemaining ?? 0) > 0
                    ? `${m66SwapSecondsRemaining} сек`
                    : 'СТОП!'}
                </span>
              </div>

              <p className="text-[11px] text-slate-300">
                {(m66SwapSecondsRemaining ?? 0) > 0
                  ? 'Быстро нажмите на две карточки, чтобы поменять их местами!'
                  : '10 секунд вышли! Обмен карт запрещён — отправляйтесь за Доктором Неть!'}
              </p>

              <div className="grid grid-cols-1 gap-1.5">
                {(['north', 'east', 'south', 'west', 'action'] as const).map((slotKey) => {
                  const slotLabels = {
                    north: 'СЕВЕР [▲]',
                    east: 'ВОСТОК [▶]',
                    south: 'ЮГ [▼]',
                    west: 'ЗАПАД [◀]',
                    action: 'ДЕЙСТВИЕ',
                  };
                  const card = compass[slotKey];
                  const isSelected = m66SwapSelectedSlot === slotKey;
                  return (
                    <button
                      key={slotKey}
                      onClick={() => handleSwapSlotClick(slotKey)}
                      disabled={(m66SwapSecondsRemaining ?? 0) <= 0}
                      className={`p-2 rounded-xl border text-left flex items-center justify-between transition-all ${
                        isSelected
                          ? 'bg-amber-500 text-slate-950 border-amber-300 ring-2 ring-amber-400'
                          : 'bg-slate-800/80 hover:bg-slate-800 text-white border-slate-700 disabled:opacity-60'
                      }`}
                    >
                      <span className="text-xs font-black">{slotLabels[slotKey]}</span>
                      <span className="text-xs font-medium">
                        [{card.letterOrNumber}] {card.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => {
                  setM66SwapModalOpen(false);
                  setM66SwapSecondsRemaining(null);
                  setM66SwapSelectedSlot(null);
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs"
              >
                Готово / Закрыть
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
};

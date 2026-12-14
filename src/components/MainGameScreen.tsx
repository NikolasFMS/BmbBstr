import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Scissors,
  Skull,
  Wrench,
  Eye,
  Info,
  Play,
  Pause,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Zap,
  Layers,
  X,
  Headphones,
  ChevronRight,
} from 'lucide-react';
import { ActiveGameState, AppLanguage } from '../types/game';
import { EQUIPMENT_CARDS } from '../data/equipmentData';
import { NumberCutModal } from './NumberCutModal';
import { PeekWiresModal } from './PeekWiresModal';
import { EquipmentModal } from './EquipmentModal';
import { GameOverModal } from './GameOverModal';
import { MissionDetailModal } from './MissionDetailModal';
import { SequenceCardWidget } from './SequenceCardWidget';
import { BatRadarWidget } from './BatRadarWidget';
import { Box919Widget } from './Box919Widget';
import { Box2030Widget } from './Box2030Widget';
import { Box3142Widget } from './Box3142Widget';
import { Box4354Widget } from './Box4354Widget';
import { Box5566Widget } from './Box5566Widget';
import { PromoMissionsWidget } from './PromoMissionsWidget';
import { MissionAudioPlayer } from './MissionAudioPlayer';
import { t } from '../utils/i18n';
import { showToast } from '../utils/toast';
import {
  hapticTap,
  hapticDetonatorTick,
  hapticAlarm,
  hapticExplosion,
  hapticVictory,
  hapticWireCut,
} from '../utils/haptics';
import {
  playClickSound,
  playDetonatorTickSound,
  playWarningAlarmSound,
  playExplosionSound,
  playVictorySound,
  playSnipSound,
  playEquipmentUnlockSound,
} from '../utils/audio';

interface MainGameScreenProps {
  gameState: ActiveGameState;
  language: AppLanguage;
  onUpdateGameState: (updated: Partial<ActiveGameState>) => void;
  onRestartMission: () => void;
  onNextMission?: () => void;
  onSelectAnotherMission: () => void;
}

export const MainGameScreen: React.FC<MainGameScreenProps> = ({
  gameState,
  language,
  onUpdateGameState,
  onRestartMission,
  onNextMission,
  onSelectAnotherMission,
}) => {
  const [selectedNumberForCut, setSelectedNumberForCut] = useState<number | null>(null);
  const [isPeekModalOpen, setIsPeekModalOpen] = useState(false);
  const [isEquipmentModalOpen, setIsEquipmentModalOpen] = useState(false);
  const [isMissionModalOpen, setIsMissionModalOpen] = useState(false);
  const [isModuleSheetOpen, setIsModuleSheetOpen] = useState(false);
  const [isGameOverModalOpen, setIsGameOverModalOpen] = useState(false);
  const [showRedWireConfirm, setShowRedWireConfirm] = useState(false);
  const [targetRedPegName, setTargetRedPegName] = useState('');
  const [detonatorShakeKey, setDetonatorShakeKey] = useState(0);

  const prevDetonatorRef = useRef(gameState.detonatorPosition);

  const [sequenceViolationAlert, setSequenceViolationAlert] = useState<{
    numberVal: number;
    nextCuts: number;
    prevLetter: string;
    prevNum: number;
    reqCuts: number;
  } | null>(null);

  // Trigger subtle horizontal shake animation when detonator drops
  useEffect(() => {
    if (gameState.detonatorPosition < prevDetonatorRef.current) {
      setDetonatorShakeKey((k) => k + 1);
    }
    prevDetonatorRef.current = gameState.detonatorPosition;
  }, [gameState.detonatorPosition]);

  // Open game over modal when game completes
  useEffect(() => {
    if (gameState.status === 'victory' || gameState.status === 'defeat') {
      setIsGameOverModalOpen(true);
    }
  }, [gameState.status]);

  // Speed timer countdown
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (
      gameState.isTimerRunning &&
      gameState.timerSecondsRemaining !== null &&
      gameState.timerSecondsRemaining > 0
    ) {
      interval = setInterval(() => {
        const next = Math.max(0, (gameState.timerSecondsRemaining || 0) - 1);
        if (next === 60 || next === 30 || next === 10) {
          playWarningAlarmSound();
          hapticAlarm();
        }
        if (next === 0) {
          triggerDefeat(
            language === 'ru'
              ? 'Время на таймере истекло! Бомба взорвалась.'
              : 'Timer expired! The bomb detonated.'
          );
        } else {
          onUpdateGameState({ timerSecondsRemaining: next, lastUpdated: Date.now() });
        }
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [gameState.isTimerRunning, gameState.timerSecondsRemaining]);

  const triggerDefeat = (reason: string) => {
    hapticExplosion();
    playExplosionSound();
    onUpdateGameState({
      status: 'defeat',
      defeatReason: reason,
      detonatorPosition: 0,
      isTimerRunning: false,
      lastUpdated: Date.now(),
    });
  };

  const triggerVictory = () => {
    hapticVictory();
    playVictorySound();
    onUpdateGameState({
      status: 'victory',
      isTimerRunning: false,
      lastUpdated: Date.now(),
    });
  };

  // Check victory condition (Fixed Mission #11: skip dangerousRedNumber!)
  const checkVictory = (newBlueCuts: { [num: number]: number }, newYellowCuts: number) => {
    const blueMax = gameState.mission.blueMax;
    const forbiddenRedNum =
      gameState.mission.id === 11 ? gameState.box919State?.dangerousRedNumber : null;

    let allBlueDone = true;
    for (let i = 1; i <= blueMax; i++) {
      if (forbiddenRedNum && i === forbiddenRedNum) continue;
      if ((newBlueCuts[i] || 0) < 4) {
        allBlueDone = false;
        break;
      }
    }
    const allYellowDone = newYellowCuts >= gameState.totalYellowRequired;

    if (allBlueDone && allYellowDone) {
      triggerVictory();
    }
  };

  const handleSetDetonator = (newPos: number) => {
    if (gameState.mission.id === 69 && newPos > gameState.startDetonator) {
      triggerDefeat(
        `Детонатор сдвинулся левее стартовой ячейки (${gameState.startDetonator}): БОМБА ВЗОРВАЛАСЬ!`
      );
      return;
    }
    const clamped = Math.max(0, Math.min(gameState.maxDetonator, newPos));
    if (clamped !== gameState.detonatorPosition) {
      if (clamped < gameState.detonatorPosition) {
        hapticDetonatorTick();
        playDetonatorTickSound();
        if (clamped === 1) {
          setTimeout(playWarningAlarmSound, 120);
          hapticAlarm();
        }
      } else {
        hapticTap();
        playClickSound();
      }

      if (clamped === 0) {
        triggerDefeat(
          language === 'ru'
            ? 'Детонатор достиг 0: БОМБА ВЗОРВАЛАСЬ!'
            : 'Detonator reached 0: BOOM!'
        );
      } else {
        onUpdateGameState({
          detonatorPosition: clamped,
          status: 'playing',
          lastUpdated: Date.now(),
        });
      }
    }
  };

  const handleUpdateNumberCuts = (numberVal: number, newCuts: number) => {
    const updatedBlueCuts = {
      ...gameState.blueCuts,
      [numberVal]: newCuts,
    };

    let didUnlockNew = false;
    const isMission12 = gameState.mission.id === 12;
    const isMission15 = gameState.mission.id === 15;
    const isMission23 = gameState.mission.id === 23;
    const covers = gameState.box919State?.equipmentCoverNumbers || {};

    const updatedEquipment = gameState.equipment.map((eq) => {
      if (isMission15) return eq;
      if (isMission23 && !gameState.box2030State?.fordwichCode?.isUnlocked) return eq;

      if (isMission12) {
        const coverNum = covers[eq.cardId];
        const eqCuts = eq.cardId === numberVal ? newCuts : updatedBlueCuts[eq.cardId] || 0;
        const coverCuts =
          coverNum === numberVal ? newCuts : coverNum ? updatedBlueCuts[coverNum] || 0 : 0;
        const shouldUnlock =
          coverNum === eq.cardId
            ? eqCuts >= 2
            : eqCuts >= 2 && (!coverNum || coverCuts >= 2);
        if (shouldUnlock && !eq.isUnlocked) didUnlockNew = true;
        return { ...eq, isUnlocked: shouldUnlock ? true : eq.isUnlocked };
      }

      if (eq.cardId === numberVal) {
        const shouldUnlock = newCuts >= 2;
        if (shouldUnlock && !eq.isUnlocked) didUnlockNew = true;
        return { ...eq, isUnlocked: shouldUnlock ? true : eq.isUnlocked };
      }
      return eq;
    });

    if (didUnlockNew) {
      playEquipmentUnlockSound();
    }

    onUpdateGameState({
      blueCuts: updatedBlueCuts,
      equipment: updatedEquipment,
      lastUpdated: Date.now(),
    });

    checkVictory(updatedBlueCuts, gameState.yellowCuts);
  };

  const handleApplyZamedlyator = () => {
    handleSetDetonator(gameState.detonatorPosition + 1);
    handleToggleEquipmentUsed(6);
  };

  const handleRestoreAllCharacterCards = () => {
    hapticWireCut();
    playEquipmentUnlockSound();
    const updatedPlayers = gameState.players.map((p) => ({
      ...p,
      hasUsedCharacterCard: false,
    }));
    const updatedEquipment = gameState.equipment.map((eq) =>
      eq.cardId === 7 ? { ...eq, isUsed: true } : eq
    );
    onUpdateGameState({
      players: updatedPlayers,
      equipment: updatedEquipment,
      lastUpdated: Date.now(),
    });
  };

  const handleTriggerDoubleBottom = (suppressAlert = false) => {
    hapticWireCut();
    playEquipmentUnlockSound();

    const existingIds = new Set(gameState.equipment.map((e) => e.cardId));
    const available = EQUIPMENT_CARDS.filter((c) => !c.isAdvanced && !existingIds.has(c.id));

    if (available.length === 0) {
      if (!suppressAlert) {
        showToast(
          language === 'ru'
            ? 'Все стандартные карты снаряжения уже добавлены в игру.'
            : 'All standard equipment cards are already in play.',
          'info'
        );
      }
      return;
    }

    const shuffled = [...available].sort(() => Math.random() - 0.5);
    const chosen = shuffled.slice(0, 2);

    const newEntries = chosen.map((c) => {
      const cuts = gameState.blueCuts[c.id] || 0;
      return {
        cardId: c.id,
        isUnlocked: cuts >= 2,
        isUsed: false,
      };
    });

    onUpdateGameState({
      equipment: [...gameState.equipment, ...newEntries],
      lastUpdated: Date.now(),
    });

    const descriptions = chosen.map((c) => {
      const isReady = (gameState.blueCuts[c.id] || 0) >= 2;
      return `#${c.id} «${c.title}» (${isReady ? 'готова' : 'ждёт 2 среза'})`;
    });

    if (!suppressAlert) {
      showToast(`Двойное дно: добавлены ${descriptions.join(', ')}`, 'success');
    }
  };

  const getSequenceLockInfo = (numberVal: number) => {
    const seq = gameState.sequenceState;
    if (!seq) return null;

    const { side, length, direction, steps } = seq;
    const reqCuts = side === 'B' ? 4 : 2;
    const orderedIndices =
      direction === 'reverse'
        ? Array.from({ length }, (_, i) => length - 1 - i)
        : Array.from({ length }, (_, i) => i);

    const stepIdx = steps.findIndex((s) => s.targetNumber === numberVal);
    if (stepIdx === -1) return null;

    const step = steps[stepIdx];
    const orderPos = orderedIndices.indexOf(stepIdx);
    const cuts = gameState.blueCuts[numberVal] || 0;
    const isCompleted = cuts >= reqCuts;

    for (let p = 0; p < orderPos; p++) {
      const prevIdx = orderedIndices[p];
      const prevStep = steps[prevIdx];
      const prevCuts = prevStep?.targetNumber ? gameState.blueCuts[prevStep.targetNumber] || 0 : 0;
      if (prevCuts < reqCuts) {
        return {
          isLocked: true,
          isCompleted,
          letter: step.letter,
          reqCuts,
          prevLetter: prevStep.letter,
          prevNum: prevStep.targetNumber,
        };
      }
    }

    return {
      isLocked: false,
      isCompleted,
      letter: step.letter,
      reqCuts,
      prevLetter: null,
      prevNum: null,
    };
  };

  const handleSafeUpdateNumberCuts = (numberVal: number, newCuts: number) => {
    const current = gameState.blueCuts[numberVal] || 0;
    if (newCuts > current) {
      const lock = getSequenceLockInfo(numberVal);
      if (lock?.isLocked) {
        setSequenceViolationAlert({
          numberVal,
          nextCuts: newCuts,
          prevLetter: lock.prevLetter || '?',
          prevNum: lock.prevNum || 0,
          reqCuts: lock.reqCuts,
        });
        return;
      }
    }
    handleUpdateNumberCuts(numberVal, newCuts);
  };

  const handleDirectIncrementCut = (numberVal: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const current = gameState.blueCuts[numberVal] || 0;
    const next = current >= 4 ? 0 : current + 1;
    if (next > current) {
      const lock = getSequenceLockInfo(numberVal);
      if (lock?.isLocked) {
        setSequenceViolationAlert({
          numberVal,
          nextCuts: next,
          prevLetter: lock.prevLetter || '?',
          prevNum: lock.prevNum || 0,
          reqCuts: lock.reqCuts,
        });
        return;
      }
      hapticWireCut();
      playSnipSound();
    } else {
      hapticTap();
      playClickSound();
    }
    handleUpdateNumberCuts(numberVal, next);
  };

  const handleUpdateYellowCuts = (newCuts: number) => {
    const clamped = Math.max(0, Math.min(gameState.totalYellowRequired, newCuts));
    const isIncrease = clamped > gameState.yellowCuts;
    if (isIncrease) {
      hapticWireCut();
      playSnipSound();
    } else {
      hapticTap();
      playClickSound();
    }

    let cutBudget = clamped;
    const updatedPegs = gameState.pegs.map((peg) => {
      if (peg.type === 'yellow') {
        const shouldBeCut = cutBudget > 0;
        if (shouldBeCut) cutBudget--;
        return { ...peg, isCut: shouldBeCut };
      }
      return peg;
    });

    let newDetonator = gameState.detonatorPosition;
    if (gameState.mission.id === 41 && isIncrease) {
      const added = clamped - gameState.yellowCuts;
      newDetonator = Math.min(gameState.maxDetonator, gameState.detonatorPosition + added);
    }

    if (gameState.mission.id >= 9 && gameState.mission.id <= 19 && isIncrease) {
      setTimeout(() => {
        handleTriggerDoubleBottom();
      }, 250);
    }

    onUpdateGameState({
      pegs: updatedPegs,
      yellowCuts: clamped,
      detonatorPosition: newDetonator,
      lastUpdated: Date.now(),
    });

    checkVictory(gameState.blueCuts, clamped);
  };

  const handleToggleYellowPegCut = (pegId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const peg = gameState.pegs.find((p) => p.id === pegId);
    if (!peg || peg.type !== 'yellow') return;

    const nextIsCut = !peg.isCut;
    if (nextIsCut) {
      hapticWireCut();
      playSnipSound();
    } else {
      hapticTap();
      playClickSound();
    }

    const updatedPegs = gameState.pegs.map((p) =>
      p.id === pegId ? { ...p, isCut: nextIsCut } : p
    );

    const cutsCount = updatedPegs.filter((p) => p.type === 'yellow' && p.isCut).length;

    let newDetonator = gameState.detonatorPosition;
    if (gameState.mission.id === 41 && nextIsCut) {
      newDetonator = Math.min(gameState.maxDetonator, gameState.detonatorPosition + 1);
    }

    if (gameState.mission.id >= 9 && gameState.mission.id <= 19 && nextIsCut) {
      setTimeout(() => {
        handleTriggerDoubleBottom();
      }, 250);
    }

    onUpdateGameState({
      pegs: updatedPegs,
      yellowCuts: cutsCount,
      detonatorPosition: newDetonator,
      lastUpdated: Date.now(),
    });

    checkVictory(gameState.blueCuts, cutsCount);
  };

  const handleCyclePegDeduction = (pegId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    hapticTap();
    playClickSound();
    const peg = gameState.pegs.find((p) => p.id === pegId);
    if (!peg) return;

    const nextStatus =
      peg.deductionStatus === 'unknown'
        ? 'real'
        : peg.deductionStatus === 'real'
        ? 'eliminated'
        : 'unknown';

    onUpdateGameState({
      pegs: gameState.pegs.map((p) =>
        p.id === pegId ? { ...p, deductionStatus: nextStatus } : p
      ),
      lastUpdated: Date.now(),
    });
  };

  const handleToggleEquipmentUsed = (cardId: number) => {
    onUpdateGameState({
      equipment: gameState.equipment.map((eq) =>
        eq.cardId === cardId ? { ...eq, isUsed: !eq.isUsed } : eq
      ),
      lastUpdated: Date.now(),
    });
  };

  const handleManualUnlockEquipment = (cardId: number) => {
    onUpdateGameState({
      equipment: gameState.equipment.map((eq) =>
        eq.cardId === cardId ? { ...eq, isUnlocked: true } : eq
      ),
      lastUpdated: Date.now(),
    });
  };

  const handleToggleCharacterCard = (playerId: number) => {
    onUpdateGameState({
      players: gameState.players.map((p) =>
        p.id === playerId ? { ...p, hasUsedCharacterCard: !p.hasUsedCharacterCard } : p
      ),
      lastUpdated: Date.now(),
    });
  };

  const currentPos = gameState.detonatorPosition;
  const isCriticalDetonator = currentPos === 1;
  const isExploded = currentPos === 0;
  const numbersList = Array.from({ length: gameState.mission.blueMax }, (_, i) => i + 1);
  const readyEquipmentCount = gameState.equipment.filter((e) => e.isUnlocked && !e.isUsed).length;

  const detonatorTrackSteps: number[] = [];
  for (let s = gameState.maxDetonator; s >= 0; s--) {
    detonatorTrackSteps.push(s);
  }

  const m = gameState.mission;
  const hasMissionModule =
    Boolean(gameState.sequenceState) ||
    Boolean(m.audioFile) ||
    m.id >= 9;

  const getModuleLabel = () => {
    if (m.id === 18) return 'БЭТ-Радар';
    if (m.audioFile) return language === 'ru' ? 'Аудио + Модуль миссии' : 'Audio + Mission Panel';
    if (gameState.sequenceState) return language === 'ru' ? `Карта порядка (${gameState.sequenceState.side})` : `Sequence Card (${gameState.sequenceState.side})`;
    if (m.id === 11) return `Красное число #${gameState.box919State?.dangerousRedNumber ?? '?'}`;
    if (m.id === 12) return 'Двойные замки снаряжения';
    if (m.id === 44 || m.id === 49 || m.id === 54 || m.id === 63) return 'Кислород и подлодка';
    if (m.id === 43 || m.id === 53 || m.id === 59) return 'Робот Нано';
    if (m.id === 55 || m.id === 60) return 'Задачи Доктора Неть';
    if (m.id >= 67) return `Промо-панель #${m.id}`;
    if (m.mechanicTag) return m.mechanicTag;
    return `${t(language, 'missionModuleTitle')} #${m.id}`;
  };

  return (
    <div className="h-full flex flex-col justify-between gap-2 overflow-hidden">
      {/* 1. COMPACT MISSION TITLE & TIMER STRIP */}
      <div className="shrink-0 px-3 py-2 rounded-2xl bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono font-extrabold text-xs px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400 shrink-0">
            #{m.id}
          </span>
          <h1 className="font-display font-extrabold text-sm text-slate-900 dark:text-white truncate">
            {m.title}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {gameState.timerSecondsRemaining !== null && (
            <button
              type="button"
              onClick={() => {
                hapticTap();
                playClickSound();
                onUpdateGameState({
                  isTimerRunning: !gameState.isTimerRunning,
                  lastUpdated: Date.now(),
                });
              }}
              className={`h-8 px-2.5 rounded-xl font-mono font-bold text-xs flex items-center gap-1.5 transition-colors ${
                gameState.isTimerRunning
                  ? 'bg-rose-600 text-white'
                  : 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border border-rose-500/30'
              }`}
            >
              {gameState.isTimerRunning ? (
                <Pause className="w-3 h-3 fill-white" />
              ) : (
                <Play className="w-3 h-3 fill-current" />
              )}
              <span>
                {Math.floor(gameState.timerSecondsRemaining / 60)}:
                {String(gameState.timerSecondsRemaining % 60).padStart(2, '0')}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              hapticTap();
              playClickSound();
              setIsMissionModalOpen(true);
            }}
            className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-amber-600 dark:text-amber-400 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            title={t(language, 'briefingBtn')}
            aria-label={t(language, 'briefingBtn')}
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. COMPACT DETONATOR DIAL (animated shake on error) */}
      <motion.div
        key={detonatorShakeKey}
        animate={detonatorShakeKey > 0 ? { x: [0, -6, 6, -4, 4, 0] } : undefined}
        transition={{ duration: 0.28 }}
        className={`shrink-0 px-3 py-2 rounded-2xl border transition-colors ${
          isCriticalDetonator
            ? 'bg-rose-500/12 border-rose-500/80'
            : isExploded
            ? 'bg-rose-950 border-rose-600 text-white'
            : 'bg-white dark:bg-[#131A26] border-slate-200/90 dark:border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t(language, 'detonatorShort')}
            </span>
            <span
              className={`font-mono font-extrabold text-sm ${
                isCriticalDetonator || isExploded
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {currentPos}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => handleSetDetonator(currentPos - 1)}
              disabled={currentPos <= 0}
              className="h-7 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-30 text-white font-bold text-[11px] flex items-center gap-1"
            >
              <Minus className="w-3 h-3" />
              <span>{t(language, 'mistakeBtn')}</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => handleSetDetonator(currentPos + 1)}
              disabled={currentPos >= gameState.maxDetonator}
              className="h-7 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 text-slate-700 dark:text-slate-200 font-mono font-bold text-[11px] flex items-center gap-0.5 border border-slate-200 dark:border-slate-700"
            >
              <Plus className="w-3 h-3" />
              <span>1</span>
            </motion.button>
          </div>
        </div>

        <div
          className="grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${detonatorTrackSteps.length}, minmax(0, 1fr))`,
          }}
        >
          {detonatorTrackSteps.map((stepNum) => {
            const isCurrent = stepNum === currentPos;
            const isSkull = stepNum === 0;
            const isCritical = stepNum === 1;

            let cellClass =
              'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-slate-800';

            if (isCurrent) {
              if (isSkull || isCritical) {
                cellClass = 'bg-rose-600 text-white border-rose-500 font-extrabold shadow-sm';
              } else {
                cellClass = 'bg-amber-500 text-slate-950 border-amber-400 font-extrabold shadow-sm';
              }
            } else if (isSkull) {
              cellClass = 'bg-rose-500/10 text-rose-500 border-rose-500/30';
            }

            return (
              <button
                key={stepNum}
                type="button"
                onClick={() => handleSetDetonator(stepNum)}
                className={`h-6 rounded-md flex items-center justify-center border font-mono text-[11px] transition-colors ${cellClass}`}
              >
                {isSkull ? <Skull className="w-3 h-3" /> : stepNum}
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* 3. SINGLE-LINE MISSION MODULE LAUNCHER (keeps board zero-scroll!) */}
      {hasMissionModule && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.985 }}
          onClick={() => {
            hapticTap();
            playClickSound();
            setIsModuleSheetOpen(true);
          }}
          className="shrink-0 w-full px-3 py-2 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/15 hover:bg-indigo-600/15 border border-indigo-500/30 flex items-center justify-between gap-2 text-left transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            {m.audioFile ? (
              <Headphones className="w-4 h-4 text-rose-500 shrink-0" />
            ) : (
              <Layers className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
            )}
            <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {getModuleLabel()}
            </span>
          </div>
          <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-0.5 shrink-0">
            <span>{t(language, 'missionModuleOpen')}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </motion.button>
      )}

      {/* 4. MAIN FOCAL ANCHOR: 12-WIRE BOMB GRID (fits single viewport!) */}
      <div className="flex-1 min-h-0 flex flex-col gap-2">
        <div className="flex-1 min-h-0 grid grid-cols-3 sm:grid-cols-4 auto-rows-fr gap-1.5 sm:gap-2">
          {numbersList.map((num) => {
            const cuts = gameState.blueCuts[num] || 0;
            const isAllCut = cuts === 4;
            const isForbiddenRed11 =
              m.id === 11 && gameState.box919State?.dangerousRedNumber === num;
            const eq = gameState.equipment.find((e) => e.cardId === num);
            const seqInfo = getSequenceLockInfo(num);
            const pegsBetween = gameState.pegs.filter((p) => p.betweenLeft === num);

            return (
              <div
                key={num}
                onClick={() => {
                  hapticTap();
                  playClickSound();
                  if (isForbiddenRed11) {
                    setTargetRedPegName(
                      language === 'ru' ? `Число #${num} (Красные провода)` : `Number #${num} (Red wires)`
                    );
                    setShowRedWireConfirm(true);
                    return;
                  }
                  setSelectedNumberForCut(num);
                }}
                className={`p-2 rounded-xl border flex flex-col justify-between cursor-pointer select-none transition-colors active:scale-[0.97] ${
                  isForbiddenRed11
                    ? 'bg-rose-500/15 border-rose-500 text-rose-900 dark:text-rose-100'
                    : isAllCut
                    ? 'bg-emerald-500/12 border-emerald-500/70 text-emerald-950 dark:text-emerald-100'
                    : cuts > 0
                    ? 'bg-blue-500/10 border-blue-500/70 text-blue-950 dark:text-blue-100'
                    : 'bg-white dark:bg-[#131A26] border-slate-200/90 dark:border-slate-800 hover:border-amber-500/60'
                }`}
              >
                {/* Top row: Wire number + status */}
                <div className="flex items-start justify-between gap-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="font-mono font-extrabold text-xl sm:text-2xl leading-none">
                      {num}
                    </span>
                    {isForbiddenRed11 && (
                      <Skull className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    )}
                    {seqInfo && (
                      <span
                        className={`px-1 py-0.5 rounded text-[9px] font-mono font-extrabold leading-none flex items-center gap-0.5 ${
                          seqInfo.isCompleted
                            ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                            : seqInfo.isLocked
                            ? 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                            : 'bg-amber-500 text-slate-950'
                        }`}
                      >
                        {seqInfo.isLocked && <Lock className="w-2.5 h-2.5" />}
                        {seqInfo.letter}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {eq && (
                      <Wrench
                        className={`w-3.5 h-3.5 ${
                          eq.isUsed
                            ? 'text-slate-400 opacity-35'
                            : eq.isUnlocked
                            ? 'text-emerald-500'
                            : 'text-slate-400'
                        }`}
                      />
                    )}
                    {isAllCut ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        {cuts}/4
                      </span>
                    )}
                  </div>
                </div>

                {/* Inline Yellow/Red Pegs (if between num and num+1) */}
                {pegsBetween.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap my-0.5">
                    {pegsBetween.map((peg) => {
                      if (peg.type === 'yellow') {
                        return (
                          <button
                            key={peg.id}
                            type="button"
                            onClick={(e) => handleToggleYellowPegCut(peg.id, e)}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-extrabold flex items-center gap-0.5 ${
                              peg.isCut
                                ? 'bg-emerald-600 text-white'
                                : 'bg-yellow-400 text-slate-950'
                            }`}
                          >
                            <span>{peg.decimalStr}</span>
                            {peg.isUnknownPool && (
                              <span
                                onClick={(e) => handleCyclePegDeduction(peg.id, e)}
                                className="px-0.5 bg-black/20 rounded"
                              >
                                {peg.deductionStatus === 'real'
                                  ? '✓'
                                  : peg.deductionStatus === 'eliminated'
                                  ? '×'
                                  : '?'}
                              </span>
                            )}
                          </button>
                        );
                      }
                      return (
                        <button
                          key={peg.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            hapticTap();
                            setTargetRedPegName(peg.decimalStr);
                            setShowRedWireConfirm(true);
                          }}
                          className="px-1.5 py-0.5 rounded text-[9px] font-mono font-extrabold bg-rose-600 text-white flex items-center gap-0.5"
                        >
                          <span>{peg.decimalStr}</span>
                          {peg.isUnknownPool && (
                            <span
                              onClick={(e) => handleCyclePegDeduction(peg.id, e)}
                              className="px-0.5 bg-black/25 rounded"
                            >
                              {peg.deductionStatus === 'real'
                                ? '✓'
                                : peg.deductionStatus === 'eliminated'
                                ? '×'
                                : '?'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 4 Tactile Cut Bars (tap for instant +1 cut, or trigger red-wire confirm on Mission 11 forbidden number) */}
                <div
                  onClick={(e) => {
                    if (isForbiddenRed11) {
                      e.stopPropagation();
                      hapticTap();
                      playClickSound();
                      setTargetRedPegName(
                        language === 'ru' ? `Число #${num} (Красные провода)` : `Number #${num} (Red wires)`
                      );
                      setShowRedWireConfirm(true);
                      return;
                    }
                    handleDirectIncrementCut(num, e);
                  }}
                  className="flex items-center gap-1 pt-1"
                >
                  {[1, 2, 3, 4].map((bar) => (
                    <span
                      key={bar}
                      className={`h-2 flex-1 rounded-full transition-colors ${
                        bar <= cuts
                          ? isAllCut
                            ? 'bg-emerald-500'
                            : 'bg-blue-600'
                          : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Compact Yellow Wire Tracker Strip (only when yellow wires exist) */}
        {gameState.totalYellowRequired > 0 && (
          <div className="shrink-0 px-3 py-1.5 rounded-xl bg-yellow-400/12 border border-yellow-500/35 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 shrink-0" />
              <span className="text-xs font-bold text-slate-900 dark:text-yellow-200 truncate">
                {t(language, 'yellowWiresLabel')}
              </span>
              <span className="font-mono font-extrabold text-xs text-slate-900 dark:text-white">
                {gameState.yellowCuts}/{gameState.totalYellowRequired}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {m.id >= 9 && m.id <= 19 && (
                <button
                  type="button"
                  onClick={() => handleTriggerDoubleBottom()}
                  className="h-7 px-2 rounded-lg bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold text-[10px] flex items-center gap-1"
                  title="Двойное дно"
                >
                  <Zap className="w-3 h-3" />
                  <span>2×</span>
                </button>
              )}
              <button
                type="button"
                disabled={gameState.yellowCuts <= 0}
                onClick={() => handleUpdateYellowCuts(gameState.yellowCuts - 1)}
                className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 flex items-center justify-center text-slate-700 dark:text-slate-200"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                disabled={gameState.yellowCuts >= gameState.totalYellowRequired}
                onClick={() => handleUpdateYellowCuts(gameState.yellowCuts + 1)}
                className="h-7 px-2.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 disabled:opacity-40 text-slate-950 font-extrabold text-xs flex items-center gap-1"
              >
                <Scissors className="w-3 h-3" />
                <span>+1</span>
              </motion.button>
            </div>
          </div>
        )}
      </div>

      {/* 5. BOTTOM THUMB DOCK (4 tactile actions with iPhone Home Indicator safe-area) */}
      <div
        className={`shrink-0 grid gap-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] ${
          hasMissionModule ? 'grid-cols-4' : 'grid-cols-3'
        }`}
      >
        {hasMissionModule && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              hapticTap();
              playClickSound();
              setIsModuleSheetOpen(true);
            }}
            className="h-13 rounded-2xl bg-indigo-600/12 dark:bg-indigo-500/18 border border-indigo-500/35 text-indigo-700 dark:text-indigo-300 flex flex-col items-center justify-center gap-0.5"
          >
            {m.audioFile ? <Headphones className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
            <span className="text-[10px] font-bold">{t(language, 'dockModule')}</span>
          </motion.button>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            hapticTap();
            playClickSound();
            setIsPeekModalOpen(true);
          }}
          className="h-13 rounded-2xl bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800 text-slate-800 dark:text-slate-100 flex flex-col items-center justify-center gap-0.5"
        >
          <Eye className="w-4 h-4 text-amber-500" />
          <span className="text-[10px] font-bold">{t(language, 'dockWires')}</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            hapticTap();
            playClickSound();
            setIsEquipmentModalOpen(true);
          }}
          className={`h-13 rounded-2xl border flex flex-col items-center justify-center gap-0.5 relative ${
            readyEquipmentCount > 0
              ? 'bg-emerald-500/15 border-emerald-500/70 text-emerald-700 dark:text-emerald-300'
              : 'bg-white dark:bg-[#131A26] border-slate-200/90 dark:border-slate-800 text-slate-800 dark:text-slate-100'
          }`}
        >
          <Wrench
            className={`w-4 h-4 ${
              readyEquipmentCount > 0 ? 'text-emerald-500' : 'text-blue-500'
            }`}
          />
          <span className="text-[10px] font-bold">
            {t(language, 'dockEquip')}
            {readyEquipmentCount > 0 ? ` (${readyEquipmentCount})` : ''}
          </span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            hapticTap();
            playClickSound();
            setTargetRedPegName(language === 'ru' ? 'Красный провод' : 'Red Wire');
            setShowRedWireConfirm(true);
          }}
          className="h-13 rounded-2xl bg-rose-600/12 dark:bg-rose-500/18 border border-rose-500/40 text-rose-600 dark:text-rose-400 flex flex-col items-center justify-center gap-0.5"
        >
          <Skull className="w-4 h-4" />
          <span className="text-[10px] font-bold">{t(language, 'dockRed')}</span>
        </motion.button>
      </div>

      {/* MISSION MODULE SHEET (Kept mounted when audioFile exists so audio playback never interrupts!) */}
      {hasMissionModule && (
        <div
          className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 transition-opacity ${
            isModuleSheetOpen
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none invisible'
          }`}
          aria-hidden={!isModuleSheetOpen}
        >
          <div
            onClick={() => setIsModuleSheetOpen(false)}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
          />
          <div
            className={`relative z-10 w-full sm:max-w-xl max-h-[88dvh] flex flex-col bg-white dark:bg-[#111827] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom)] transition-transform duration-200 ${
              isModuleSheetOpen ? 'translate-y-0' : 'translate-y-8'
            }`}
          >
            <div className="shrink-0 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="min-w-0">
                <div className="text-[11px] font-mono font-bold text-amber-500">
                  #{m.id} · {t(language, 'missionModuleTitle')}
                </div>
                <h2 className="font-display font-extrabold text-base text-slate-900 dark:text-white truncate">
                  {m.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  setIsModuleSheetOpen(false);
                }}
                className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {m.audioFile && (
                <MissionAudioPlayer
                  missionId={m.id}
                  audioFile={m.audioFile}
                  transcript={m.audioTranscript}
                  compact
                />
              )}

              {gameState.sequenceState && (
                <SequenceCardWidget
                  sequenceState={gameState.sequenceState}
                  blueCuts={gameState.blueCuts}
                  blueMax={m.blueMax}
                  missionId={m.id}
                  onUpdateSequenceState={(updated) =>
                    onUpdateGameState({ sequenceState: updated, lastUpdated: Date.now() })
                  }
                  onSelectNumberForCut={(num) => {
                    setIsModuleSheetOpen(false);
                    setSelectedNumberForCut(num);
                  }}
                />
              )}

              {m.id === 18 && (
                <BatRadarWidget
                  blueCuts={gameState.blueCuts}
                  onOpenEquipmentModal={() => {
                    setIsModuleSheetOpen(false);
                    setIsEquipmentModalOpen(true);
                  }}
                  onSelectNumberForCut={(num) => {
                    setIsModuleSheetOpen(false);
                    setSelectedNumberForCut(num);
                  }}
                />
              )}

              {m.id >= 9 && m.id <= 19 && (
                <Box919Widget
                  gameState={gameState}
                  onUpdateGameState={onUpdateGameState}
                  onSetDetonator={handleSetDetonator}
                  onTriggerDefeat={triggerDefeat}
                  onSelectNumberForCut={(num) => {
                    setIsModuleSheetOpen(false);
                    setSelectedNumberForCut(num);
                  }}
                  onTriggerDoubleBottom={handleTriggerDoubleBottom}
                />
              )}

              {m.id >= 20 && m.id <= 30 && (
                <Box2030Widget
                  gameState={gameState}
                  onUpdateGameState={onUpdateGameState}
                  onSetDetonator={handleSetDetonator}
                  onTriggerDefeat={triggerDefeat}
                />
              )}

              {m.id >= 31 && m.id <= 42 && (
                <Box3142Widget
                  gameState={gameState}
                  onUpdateGameState={onUpdateGameState}
                  onSetDetonator={handleSetDetonator}
                  onTriggerDefeat={triggerDefeat}
                  onSelectNumberForCut={(num) => {
                    setIsModuleSheetOpen(false);
                    setSelectedNumberForCut(num);
                  }}
                />
              )}

              {m.id >= 43 && m.id <= 54 && (
                <Box4354Widget
                  gameState={gameState}
                  onUpdateGameState={onUpdateGameState}
                  onSetDetonator={handleSetDetonator}
                  onTriggerDefeat={triggerDefeat}
                  onSelectNumberForCut={(num) => {
                    setIsModuleSheetOpen(false);
                    setSelectedNumberForCut(num);
                  }}
                />
              )}

              {m.id >= 55 && m.id <= 66 && (
                <Box5566Widget
                  gameState={gameState}
                  onUpdateGameState={onUpdateGameState}
                  onSetDetonator={handleSetDetonator}
                  onTriggerDefeat={triggerDefeat}
                  onSelectNumberForCut={(num) => {
                    setIsModuleSheetOpen(false);
                    setSelectedNumberForCut(num);
                  }}
                />
              )}

              {m.id >= 67 && m.id <= 71 && (
                <PromoMissionsWidget
                  gameState={gameState}
                  onUpdateGameState={onUpdateGameState}
                  onSetDetonator={handleSetDetonator}
                  onSelectNumberForCut={(num) => {
                    setIsModuleSheetOpen(false);
                    setSelectedNumberForCut(num);
                  }}
                  onUpdateYellowCuts={handleUpdateYellowCuts}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* RED WIRE CONFIRMATION MODAL */}
      <AnimatePresence>
        {showRedWireConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowRedWireConfirm(false)}
              className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative z-10 w-full max-w-sm rounded-3xl bg-slate-900 border border-rose-500/70 p-6 text-center text-white space-y-4 shadow-2xl"
            >
              <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-600/20 border border-rose-500/40 text-rose-400 flex items-center justify-center">
                <Skull className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display font-extrabold text-lg">
                  {t(language, 'redBoomTitle')}
                </h3>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  {t(language, 'redBoomBody')} ({targetRedPegName})
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowRedWireConfirm(false)}
                  className="h-11 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
                >
                  {t(language, 'cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowRedWireConfirm(false);
                    triggerDefeat(
                      language === 'ru'
                        ? `Перерезан красный провод (${targetRedPegName})! Бомба сдетонировала.`
                        : `Red wire cut (${targetRedPegName})! The bomb detonated.`
                    );
                  }}
                  className="h-11 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs"
                >
                  {t(language, 'redBoomConfirm')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SEQUENCE VIOLATION MODAL */}
      <AnimatePresence>
        {sequenceViolationAlert && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSequenceViolationAlert(null)}
              className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative z-10 w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-amber-500 p-5 text-center text-slate-900 dark:text-white space-y-3.5 shadow-2xl"
            >
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display font-extrabold text-base">
                  Нарушение Карты порядка
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                  Число <strong>#{sequenceViolationAlert.numberVal}</strong> заблокировано (Сторона{' '}
                  {gameState.sequenceState?.side}). Сначала срежьте минимум{' '}
                  <strong>{sequenceViolationAlert.reqCuts}</strong> провода числа{' '}
                  <strong>
                    [{sequenceViolationAlert.prevLetter}] (#{sequenceViolationAlert.prevNum})
                  </strong>
                  .
                </p>
              </div>
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSequenceViolationAlert(null)}
                  className="w-full h-11 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-xs text-slate-700 dark:text-slate-200"
                >
                  {t(language, 'cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const { numberVal, nextCuts } = sequenceViolationAlert;
                    setSequenceViolationAlert(null);
                    hapticAlarm();
                    playWarningAlarmSound();
                    handleUpdateNumberCuts(numberVal, nextCuts);
                    handleSetDetonator(currentPos - 1);
                  }}
                  className="w-full h-11 rounded-xl bg-rose-600 hover:bg-rose-500 font-extrabold text-xs text-white flex items-center justify-center gap-1.5"
                >
                  <Skull className="w-4 h-4" />
                  <span>Засчитать ошибку (-1 детонатор)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const { numberVal, nextCuts } = sequenceViolationAlert;
                    setSequenceViolationAlert(null);
                    handleUpdateNumberCuts(numberVal, nextCuts);
                  }}
                  className="w-full py-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400"
                >
                  Срезать без штрафа
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SUB-MODALS */}
      {selectedNumberForCut !== null && (
        <NumberCutModal
          numberVal={selectedNumberForCut}
          currentCuts={gameState.blueCuts[selectedNumberForCut] || 0}
          isOpen={true}
          onClose={() => setSelectedNumberForCut(null)}
          onUpdateCuts={handleSafeUpdateNumberCuts}
          isEquipmentMission={m.equipmentList.length > 0}
        />
      )}

      <PeekWiresModal
        players={gameState.players}
        isOpen={isPeekModalOpen}
        onClose={() => setIsPeekModalOpen(false)}
      />

      <EquipmentModal
        isOpen={isEquipmentModalOpen}
        onClose={() => setIsEquipmentModalOpen(false)}
        missionId={m.id}
        equipmentState={gameState.equipment}
        players={gameState.players}
        blueCuts={gameState.blueCuts}
        equipmentCoverNumbers={gameState.box919State?.equipmentCoverNumbers}
        revealedSecretEquipmentIds={gameState.box919State?.revealedSecretEquipmentIds}
        onToggleEquipmentUsed={handleToggleEquipmentUsed}
        onToggleCharacterCard={handleToggleCharacterCard}
        onManualUnlockEquipment={handleManualUnlockEquipment}
        onApplyZamedlyator={handleApplyZamedlyator}
        onRestoreAllCharacterCards={handleRestoreAllCharacterCards}
        onTriggerDoubleBottom={m.id >= 9 && m.id <= 19 ? handleTriggerDoubleBottom : undefined}
      />

      <MissionDetailModal
        mission={m}
        isOpen={isMissionModalOpen}
        onClose={() => setIsMissionModalOpen(false)}
      />

      <GameOverModal
        status={gameState.status === 'victory' ? 'victory' : 'defeat'}
        defeatReason={gameState.defeatReason}
        mission={m}
        language={language}
        isOpen={isGameOverModalOpen}
        onRestart={onRestartMission}
        onNextMission={onNextMission}
        onSelectAnotherMission={onSelectAnotherMission}
        onDismissModal={() => setIsGameOverModalOpen(false)}
        onUndoLastStep={() => {
          setIsGameOverModalOpen(false);
          handleSetDetonator(Math.max(1, currentPos + 1));
        }}
      />
    </div>
  );
};

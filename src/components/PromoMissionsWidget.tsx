import React, { useState } from 'react';
import {
  Heart,
  Film,
  Skull,
  Coffee,
  Link2,
  ArrowLeftRight,
  Scissors,
  AlertTriangle,
  VolumeX,
  CheckCircle2,
  Lock,
  Sparkles,
  Megaphone,
} from 'lucide-react';
import { ActiveGameState, Box6771State } from '../types/game';
import { hapticTap, hapticAlarm, hapticWireCut } from '../utils/haptics';
import {
  playClickSound,
  playWarningAlarmSound,
  playEquipmentUnlockSound,
  playSnipSound,
  playVictorySound,
} from '../utils/audio';

interface PromoMissionsWidgetProps {
  gameState: ActiveGameState;
  onUpdateGameState: (updated: Partial<ActiveGameState>) => void;
  onSetDetonator: (newPos: number) => void;
  onSelectNumberForCut?: (num: number) => void;
  onUpdateYellowCuts?: (newYellowCuts: number) => void;
}

export const PromoMissionsWidget: React.FC<PromoMissionsWidgetProps> = ({
  gameState,
  onUpdateGameState,
  onSetDetonator,
  onSelectNumberForCut,
  onUpdateYellowCuts,
}) => {
  const missionId = gameState.mission.id;
  const promoState = gameState.box6771State || {};
  const [soloCutMode, setSoloCutMode] = useState<boolean>(false);

  const updatePromoState = (updated: Partial<Box6771State>) => {
    onUpdateGameState({
      box6771State: {
        ...promoState,
        ...updated,
      },
      lastUpdated: Date.now(),
    });
  };

  // -------------------------------------------------------------
  // MISSION #67: City of Fear (Город страха! - Канны)
  // -------------------------------------------------------------
  if (missionId === 67) {
    const standMarkers = promoState.m67StandRedMarkers || {};
    const spokenValues = promoState.m67SpokenValues || [];

    const handleToggleSpoken = (val: number) => {
      hapticTap();
      playClickSound();
      const exists = spokenValues.includes(val);
      updatePromoState({
        m67SpokenValues: exists
          ? spokenValues.filter((v) => v !== val)
          : [...spokenValues, val].sort((a, b) => a - b),
      });
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-950/50 via-red-950/30 to-slate-900 border border-rose-500/40 shadow-md space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-rose-600/25 border border-rose-500/40 flex items-center justify-center shrink-0">
              <Film className="w-4 h-4 text-rose-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Город страха! #67 (Канны)
              </h2>
              <p className="text-[10px] text-rose-300">
                По 2 красных провода на КАЖДОЙ подставке. Красных фишек на планшете НЕТ!
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600/30 text-rose-200 border border-rose-500/40 shrink-0">
            На планшете: 0 🔴
          </span>
        </div>

        {/* Red markers per stand */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {gameState.players.map((player) => (
            <div
              key={player.id}
              className="p-2.5 rounded-xl bg-black/40 border border-rose-500/25 space-y-2"
            >
              <div className="font-bold text-xs text-white truncate">{player.name}</div>
              <div className="space-y-1.5">
                {player.stands.map((stand) => {
                  const markers = standMarkers[stand.id] || [];
                  return (
                    <div
                      key={stand.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-slate-900/80 border border-slate-700"
                    >
                      <span className="text-[11px] font-semibold text-slate-300">
                        {stand.standName}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {markers.map((m, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md bg-rose-600 text-white font-mono font-black text-xs shadow-sm"
                            title={`Красный провод ${m}.5 рядом с этой подставкой`}
                          >
                            ⬛ {m} ({m}.5)
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Spoken values fallback tracker */}
        <div className="p-2.5 rounded-xl bg-black/35 border border-slate-800 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-300">
            <Megaphone className="w-3.5 h-3.5 text-amber-400" />
            <span>Названные вслух значения (если кончились маркеры ⬛):</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => {
              const isSpoken = spokenValues.includes(num);
              return (
                <button
                  key={num}
                  onClick={() => handleToggleSpoken(num)}
                  className={`w-7 h-7 rounded-lg font-mono font-black text-xs border transition-all ${
                    isSpoken
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-white'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION #68: My Heart is About to Explode! (День св. Валентина)
  // -------------------------------------------------------------
  if (missionId === 68) {
    const hearts = promoState.m68Hearts || { 0: 0, 1: 0 };
    const violations = promoState.m68SilenceViolations || 0;

    const handleMoveHeart = (playerId: number, standIndex: number) => {
      hapticWireCut();
      playEquipmentUnlockSound();
      updatePromoState({
        m68Hearts: {
          ...hearts,
          [playerId]: standIndex,
        },
      });
    };

    const handleWrongStandError = () => {
      hapticAlarm();
      playWarningAlarmSound();
      onSetDetonator(gameState.detonatorPosition - 1);
    };

    const handleSilenceViolation = () => {
      hapticAlarm();
      playWarningAlarmSound();
      updatePromoState({ m68SilenceViolations: violations + 1 });
      onSetDetonator(gameState.detonatorPosition - 1);
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-pink-950/50 via-rose-950/30 to-slate-900 border border-pink-500/40 shadow-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-pink-600/25 border border-pink-500/40 flex items-center justify-center shrink-0">
              <Heart className="w-4 h-4 text-pink-400 fill-pink-500 animate-pulse" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Моё сердце скоро взорвётся! #68
              </h2>
              <p className="text-[10px] text-pink-300">
                Резать у партнёра можно ТОЛЬКО на подставке с его сердцем! В конце хода можно переложить своё сердце.
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600/30 text-rose-200 border border-rose-500/40 flex items-center gap-1">
            <VolumeX className="w-3 h-3" />
            <span>ТИШИНА!</span>
          </span>
        </div>

        {/* 2 players and their 2 stands each */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {gameState.players.map((player) => {
            const heartStandIdx = hearts[player.id] ?? 0;
            return (
              <div
                key={player.id}
                className="p-3 rounded-xl bg-black/40 border border-pink-500/25 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-white truncate">{player.name}</span>
                  <span className="text-[10px] text-pink-300 font-bold">
                    Сердце: {heartStandIdx === 0 ? 'Подст. А' : 'Подст. Б'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {[0, 1].map((sIdx) => {
                    const hasHeart = heartStandIdx === sIdx;
                    const standLabel = player.stands[sIdx]?.standName || `Подставка ${sIdx === 0 ? 'А' : 'Б'}`;
                    return (
                      <button
                        key={sIdx}
                        onClick={() => handleMoveHeart(player.id, sIdx)}
                        className={`p-2.5 rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                          hasHeart
                            ? 'bg-pink-600/25 border-pink-400 text-white shadow-md shadow-pink-500/20'
                            : 'bg-slate-900/70 border-slate-700 text-slate-400 hover:border-pink-500/40'
                        }`}
                      >
                        <div className="flex items-center gap-1 text-xs font-black">
                          {hasHeart && <Heart className="w-4 h-4 text-pink-400 fill-pink-500" />}
                          <span>{standLabel}</span>
                        </div>
                        <span
                          className={`text-[9px] font-bold uppercase ${
                            hasHeart ? 'text-emerald-300' : 'text-rose-400'
                          }`}
                        >
                          {hasHeart ? '🎯 Можно резать' : '🚫 Без сердца'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <button
            onClick={handleWrongStandError}
            className="py-2 px-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Указали подставку без сердца (Детонатор -1)</span>
          </button>
          <button
            onClick={handleSilenceViolation}
            className="py-2 px-3 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
          >
            <VolumeX className="w-3.5 h-3.5" />
            <span>Нарушили тишину ({violations}) — Детонатор -1</span>
          </button>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION #69: Play Left... Step Right (Бонус 1/3)
  // -------------------------------------------------------------
  if (missionId === 69) {
    const rows = promoState.m69Rows || [];

    const applyRowRewardsIfReady = (nextRows: typeof rows) => {
      let detonatorDelta = 0;
      let yellowBonus = 0;

      const finalRows = nextRows.map((row) => {
        if (row.crossed[0] && row.crossed[1] && !row.applied) {
          if (row.reward === 'yellow_pair') yellowBonus += 2;
          if (row.reward === 'detonator_forward') detonatorDelta -= 1; // closer to skull
          if (row.reward === 'detonator_back') detonatorDelta += 1; // away from skull (left!)
          return { ...row, applied: true };
        }
        return row;
      });

      updatePromoState({ m69Rows: finalRows });

      if (yellowBonus > 0 && onUpdateYellowCuts) {
        onUpdateYellowCuts(Math.min(gameState.totalYellowRequired, gameState.yellowCuts + yellowBonus));
      }
      if (detonatorDelta !== 0) {
        onSetDetonator(gameState.detonatorPosition + detonatorDelta);
      }
    };

    const handleToggleCell = (rowId: number, colIdx: 0 | 1) => {
      hapticWireCut();
      playSnipSound();
      const nextRows = rows.map((row) => {
        if (row.id !== rowId) return row;
        const nextCrossed: [boolean, boolean] = [...row.crossed] as [boolean, boolean];
        nextCrossed[colIdx] = !nextCrossed[colIdx];
        return { ...row, crossed: nextCrossed };
      });
      applyRowRewardsIfReady(nextRows);
    };

    const handleSoloCrossBoth = (num: number) => {
      hapticWireCut();
      playVictorySound();
      const nextRows = rows.map((row) => {
        const c0 = row.values[0] === num ? true : row.crossed[0];
        const c1 = row.values[1] === num ? true : row.crossed[1];
        return { ...row, crossed: [c0, c1] as [boolean, boolean] };
      });
      applyRowRewardsIfReady(nextRows);
      if (onSelectNumberForCut) onSelectNumberForCut(num);
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-950/50 via-amber-950/20 to-slate-900 border border-amber-500/40 shadow-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0">
              <ArrowLeftRight className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Поиграй влево... шагай вправо (#69)
              </h2>
              <p className="text-[10px] text-amber-300">
                Вычеркните число после пары (или оба при одиночном срезе). Полный ряд запускает эффект!
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600/30 text-rose-200 border border-rose-500/40">
            Старт={gameState.startDetonator} (нельзя &gt; {gameState.startDetonator} или 0!)
          </span>
        </div>

        {/* Left/Right Death Warning */}
        <div className="p-2 rounded-xl bg-rose-950/40 border border-rose-500/30 text-[10px] text-rose-200 flex items-center gap-2">
          <Skull className="w-4 h-4 text-rose-400 shrink-0" />
          <span>
            <strong>Баланс детонатора:</strong> если стрелка дойдёт до <strong>0 (Череп)</strong> ИЛИ сдвинется{' '}
            <strong>левее старта (выше {gameState.startDetonator})</strong> — МГНОВЕННЫЙ ВЗРЫВ!
          </span>
        </div>

        {/* 12 rows grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {rows.map((row) => {
            const isComplete = row.crossed[0] && row.crossed[1];
            const rewardLabel =
              row.reward === 'yellow_pair'
                ? '🟡 Пара жёлтых'
                : row.reward === 'detonator_forward'
                ? '➡️ +1 к черепу'
                : '⬅️ −1 от черепа';
            const rewardColor =
              row.reward === 'yellow_pair'
                ? 'text-yellow-300 bg-yellow-500/15 border-yellow-500/30'
                : row.reward === 'detonator_forward'
                ? 'text-rose-300 bg-rose-500/15 border-rose-500/30'
                : 'text-sky-300 bg-sky-500/15 border-sky-500/30';

            return (
              <div
                key={row.id}
                className={`p-2 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                  isComplete
                    ? 'bg-emerald-950/30 border-emerald-500/40'
                    : 'bg-black/40 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {[0, 1].map((cIdx) => {
                    const idx = cIdx as 0 | 1;
                    const val = row.values[idx];
                    const isCrossed = row.crossed[idx];
                    return (
                      <button
                        key={idx}
                        onClick={() => handleToggleCell(row.id, idx)}
                        className={`w-9 h-8 rounded-lg font-mono font-black text-xs border transition-all ${
                          isCrossed
                            ? 'bg-emerald-600 text-white border-emerald-400 line-through'
                            : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                        }`}
                      >
                        {val}
                      </button>
                    );
                  })}
                </div>

                <span
                  className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 ${rewardColor}`}
                >
                  {isComplete && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                  <span>{rewardLabel}</span>
                </span>
              </div>
            );
          })}
        </div>

        {/* Solo 4-wire quick cross both */}
        <div className="p-2.5 rounded-xl bg-black/40 border border-slate-800 space-y-1.5">
          <div className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
            <Scissors className="w-3 h-3 text-amber-400" />
            <span>В одиночку (срез 4 проводов — вычеркнуть сразу оба числа):</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => (
              <button
                key={num}
                onClick={() => handleSoloCrossBoth(num)}
                className="w-7 h-7 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/30 text-amber-200 font-mono font-black text-xs active:scale-95"
              >
                {num}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION #70: Trouble in Paradise (Проблемки в раю - Бонус 2/3)
  // -------------------------------------------------------------
  if (missionId === 70) {
    const rows = promoState.m70Rows || [];
    const freeCoffeeUsed = promoState.m70FreeCoffeeUsed || false;
    const coffeeUsedCount = promoState.m70CoffeeUsedCount || 0;

    // Available = leftmost uncrossed cell in each row
    const availableNumbers = new Set<number>();
    let yellowAvailable = false;
    rows.forEach((row) => {
      const firstIdx = row.cells.findIndex((c) => !c.crossed);
      if (firstIdx !== -1) {
        const val = row.cells[firstIdx].value;
        if (val === 'yellow') yellowAvailable = true;
        else availableNumbers.add(val);
      }
    });

    const earnedRowCoffees = rows.filter((r) => r.cells.every((c) => c.crossed)).length;
    const totalCoffeesAvailable = (freeCoffeeUsed ? 0 : 1) + earnedRowCoffees - coffeeUsedCount;

    const handleClickCell = (rowId: number, cellIdx: number) => {
      const targetRow = rows.find((r) => r.id === rowId);
      if (!targetRow) return;
      const firstUncrossedIdx = targetRow.cells.findIndex((c) => !c.crossed);
      const cell = targetRow.cells[cellIdx];

      // Allow uncrossing an already crossed cell OR crossing the leftmost uncrossed cell
      if (!cell.crossed && cellIdx !== firstUncrossedIdx) {
        hapticAlarm();
        playWarningAlarmSound();
        return;
      }

      hapticWireCut();
      playSnipSound();

      const nextCrossed = !cell.crossed;
      let nextRows = rows.map((r) => {
        if (r.id !== rowId) return r;
        const newCells = r.cells.map((c, idx) =>
          idx === cellIdx ? { ...c, crossed: nextCrossed } : c
        );
        return {
          ...r,
          cells: newCells,
          coffeeClaimed: newCells.every((c) => c.crossed),
        };
      });

      // Solo 4-wire mode: also cross the second copy of this number anywhere in the table!
      if (nextCrossed && soloCutMode && cell.value !== 'yellow') {
        const targetVal = cell.value;
        nextRows = nextRows.map((r) => {
          const newCells = r.cells.map((c) =>
            c.value === targetVal && !c.crossed ? { ...c, crossed: true } : c
          );
          return {
            ...r,
            cells: newCells,
            coffeeClaimed: newCells.every((c) => c.crossed),
          };
        });
      }

      updatePromoState({ m70Rows: nextRows });

      if (nextCrossed && cell.value === 'yellow' && onUpdateYellowCuts) {
        onUpdateYellowCuts(Math.min(gameState.totalYellowRequired, gameState.yellowCuts + 2));
      }
    };

    const handleUseCoffee = () => {
      if (totalCoffeesAvailable <= 0) return;
      hapticTap();
      playEquipmentUnlockSound();
      if (!freeCoffeeUsed) {
        updatePromoState({ m70FreeCoffeeUsed: true });
      } else {
        updatePromoState({ m70CoffeeUsedCount: coffeeUsedCount + 1 });
      }
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-amber-950/20 to-slate-900 border border-emerald-500/40 shadow-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <Coffee className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Проблемки в раю #70
              </h2>
              <p className="text-[10px] text-emerald-300">
                Резать можно только крайние левые незачёркнутые числа рядов. Закрытый ряд даёт ☕!
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              hapticTap();
              setSoloCutMode(!soloCutMode);
            }}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black border transition-all ${
              soloCutMode
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            {soloCutMode ? '✂️ Режим: В ОДИНОЧКУ (оба числа)' : 'Режим: Пара (1 число)'}
          </button>
        </div>

        {/* Currently available numbers strip */}
        <div className="p-2 rounded-xl bg-black/40 border border-emerald-500/25 flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold text-slate-300">Доступно сейчас:</span>
          {Array.from(availableNumbers)
            .sort((a, b) => a - b)
            .map((num) => (
              <span
                key={num}
                className="px-2 py-0.5 rounded bg-emerald-600 text-white font-mono font-black text-xs"
              >
                {num}
              </span>
            ))}
          {yellowAvailable && (
            <span className="px-2 py-0.5 rounded bg-yellow-400 text-slate-950 font-black text-xs">
              🟡 ЖЁЛТЫЕ
            </span>
          )}
        </div>

        {/* 5 rows table */}
        <div className="space-y-1.5">
          {rows.map((row, rIdx) => {
            const firstUncrossedIdx = row.cells.findIndex((c) => !c.crossed);
            const rowCompleted = firstUncrossedIdx === -1;

            return (
              <div
                key={row.id}
                className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                  rowCompleted
                    ? 'bg-emerald-950/30 border-emerald-500/40'
                    : 'bg-black/40 border-slate-800'
                }`}
              >
                <span className="text-[10px] font-mono text-slate-500 font-bold w-4">
                  #{rIdx + 1}
                </span>
                <div className="grid grid-cols-5 gap-1.5 flex-1">
                  {row.cells.map((cell, cIdx) => {
                    const isAvailable = cIdx === firstUncrossedIdx;
                    const isLocked = !cell.crossed && !isAvailable;
                    const label = cell.value === 'yellow' ? '🟡' : cell.value;

                    return (
                      <button
                        key={cIdx}
                        onClick={() => handleClickCell(row.id, cIdx)}
                        className={`h-9 rounded-lg font-mono font-black text-xs border flex items-center justify-center transition-all ${
                          cell.crossed
                            ? 'bg-emerald-700/60 text-emerald-200 border-emerald-500/40 line-through'
                            : isAvailable
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300 ring-2 ring-amber-400/50 shadow-md scale-[1.03]'
                            : 'bg-slate-900 text-slate-500 border-slate-800 opacity-65'
                        }`}
                        title={
                          cell.crossed
                            ? 'Вычеркнуто (нажмите чтобы отменить)'
                            : isAvailable
                            ? 'Доступно для среза! Нажмите после среза'
                            : 'Заблокировано: сначала вычеркните число левее'
                        }
                      >
                        {isLocked && <Lock className="w-2.5 h-2.5 mr-0.5 opacity-60" />}
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
                <span
                  className={`px-2 py-1 rounded-lg border text-[10px] font-bold shrink-0 ${
                    rowCompleted
                      ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                      : 'bg-slate-900 text-slate-500 border-slate-800'
                  }`}
                >
                  ☕ {rowCompleted ? 'Открыта' : 'Ряд'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Coffee Mugs & Skip Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
              <Coffee className="w-4 h-4" />
              Кружек кофе: {Math.max(0, totalCoffeesAvailable)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleUseCoffee}
              disabled={totalCoffeesAvailable <= 0}
              className="px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-30 text-white text-[10px] font-black active:scale-95"
            >
              ☕ Вычеркнуть кружку (выбрать игрока)
            </button>
            <button
              onClick={() => onSetDetonator(gameState.detonatorPosition - 1)}
              className="px-2.5 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 text-[10px] font-bold active:scale-95"
            >
              Нет ходов (Детонатор -1)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MISSION #71: Dangerous Liaisons (Опасные связи - Бонус 3/3)
  // -------------------------------------------------------------
  if (missionId === 71) {
    const blocks = promoState.m71Blocks || [];
    const linesRemaining = promoState.m71LinesRemaining ?? 3;
    const coffeeTotal = promoState.m71CoffeeMugsTotal ?? 0;
    const coffeeUsed = promoState.m71CoffeeMugsUsed ?? 0;
    const coffeesAvailable = Math.max(0, coffeeTotal - coffeeUsed);

    const handleConnectBlock = (blockId: number) => {
      if (linesRemaining <= 0) return;
      hapticWireCut();
      playEquipmentUnlockSound();
      const nextBlocks = blocks.map((b) =>
        b.id === blockId ? { ...b, connected: true } : b
      );
      updatePromoState({
        m71Blocks: nextBlocks,
        m71LinesRemaining: linesRemaining - 1,
      });
    };

    const handleToggleBlockValue = (blockId: number, colIdx: 0 | 1) => {
      const targetBlock = blocks.find((b) => b.id === blockId);
      if (!targetBlock) return;
      const isCrossed = targetBlock.crossed[colIdx];

      if (!targetBlock.connected && !isCrossed) {
        hapticAlarm();
        playWarningAlarmSound();
        return;
      }

      hapticWireCut();
      playSnipSound();

      const nextCrossedVal = !isCrossed;
      const targetNum = targetBlock.values[colIdx];

      let nextBlocks = blocks.map((b) => {
        if (b.id !== blockId) return b;
        const nc: [boolean, boolean] = [...b.crossed] as [boolean, boolean];
        nc[colIdx] = nextCrossedVal;
        return { ...b, crossed: nc };
      });

      // Solo 4-wire cut: also cross out the second copy even if in an unconnected block
      if (nextCrossedVal && soloCutMode) {
        nextBlocks = nextBlocks.map((b) => {
          const nc: [boolean, boolean] = [
            b.values[0] === targetNum ? true : b.crossed[0],
            b.values[1] === targetNum ? true : b.crossed[1],
          ];
          return { ...b, crossed: nc };
        });
      }

      // Check newly completed blocks for +1 line and block rewards
      let gainedLines = 0;
      let gainedCoffees = 0;

      nextBlocks = nextBlocks.map((b) => {
        if (b.crossed[0] && b.crossed[1] && !b.rewardGranted) {
          gainedLines += 1; // "Когда вычеркнут весь Блок, активный игрок может прочертить новую линию"
          if (b.rewardType === 'bonus_line') gainedLines += 1;
          if (b.rewardType === 'coffee') gainedCoffees += 1;
          playVictorySound();
          return { ...b, rewardGranted: true };
        }
        return b;
      });

      updatePromoState({
        m71Blocks: nextBlocks,
        m71LinesRemaining: linesRemaining + gainedLines,
        m71CoffeeMugsTotal: coffeeTotal + gainedCoffees,
      });
    };

    const handleSpendCoffee71 = () => {
      if (coffeesAvailable <= 0) return;
      hapticTap();
      playEquipmentUnlockSound();
      updatePromoState({ m71CoffeeMugsUsed: coffeeUsed + 1 });
    };

    const connectedNums = new Set<number>();
    blocks.forEach((b) => {
      if (b.connected) {
        if (!b.crossed[0]) connectedNums.add(b.values[0]);
        if (!b.crossed[1]) connectedNums.add(b.values[1]);
      }
    });

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-cyan-950/40 via-indigo-950/30 to-slate-900 border border-cyan-500/40 shadow-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center shrink-0">
              <Link2 className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xs font-black text-white uppercase tracking-wider">
                Опасные связи #71 (Финал Бонуса)
              </h2>
              <p className="text-[10px] text-cyan-300">
                Резать можно только числа из блоков, соединённых со СТАРТОМ. Закрытый блок даёт новую линию!
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              hapticTap();
              setSoloCutMode(!soloCutMode);
            }}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black border transition-all ${
              soloCutMode
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            {soloCutMode ? '✂️ Режим: В ОДИНОЧКУ (оба числа)' : 'Режим: Пара (1 число)'}
          </button>
        </div>

        {/* START Hub & Available lines */}
        <div className="p-2.5 rounded-xl bg-black/45 border border-cyan-500/30 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 font-black text-xs">
              ★ СТАРТ
            </span>
            <span className="text-xs font-bold text-slate-200">
              Доступные числа:{' '}
              {connectedNums.size > 0
                ? Array.from(connectedNums)
                    .sort((a, b) => a - b)
                    .join(', ')
                : 'сначала соедините блоки со СТАРТОМ!'}
            </span>
          </div>
          <span
            className={`px-2.5 py-1 rounded-lg font-mono font-black text-xs ${
              linesRemaining > 0
                ? 'bg-amber-500 text-slate-950 animate-pulse'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            Линий к проведению: {linesRemaining}
          </span>
        </div>

        {/* 12 Blocks Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {blocks.map((block) => {
            const isComplete = block.crossed[0] && block.crossed[1];

            return (
              <div
                key={block.id}
                className={`p-2.5 rounded-xl border-2 space-y-2 transition-all ${
                  isComplete
                    ? 'bg-emerald-950/30 border-emerald-500/50'
                    : block.connected
                    ? 'bg-cyan-950/30 border-cyan-400 shadow-sm'
                    : 'bg-black/40 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-black text-slate-300">
                    Блок {block.label}
                  </span>
                  {block.rewardType && (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      {block.rewardType === 'coffee' ? '☕ Кофе' : '✨ +1 Линия'}
                    </span>
                  )}
                </div>

                {/* 2 Number Squares */}
                <div className="grid grid-cols-2 gap-1.5">
                  {[0, 1].map((cIdx) => {
                    const idx = cIdx as 0 | 1;
                    const val = block.values[idx];
                    const isCrossed = block.crossed[idx];

                    return (
                      <button
                        key={idx}
                        onClick={() => handleToggleBlockValue(block.id, idx)}
                        className={`h-9 rounded-lg font-mono font-black text-sm border transition-all ${
                          isCrossed
                            ? 'bg-emerald-600 text-white border-emerald-400 line-through'
                            : block.connected
                            ? 'bg-cyan-600 hover:bg-cyan-500 text-white border-cyan-300'
                            : 'bg-slate-900 text-slate-500 border-slate-800 opacity-60'
                        }`}
                      >
                        {val}
                      </button>
                    );
                  })}
                </div>

                {/* Connect button */}
                {!block.connected ? (
                  <button
                    onClick={() => handleConnectBlock(block.id)}
                    disabled={linesRemaining <= 0}
                    className="w-full py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-30 text-white font-bold text-[10px] flex items-center justify-center gap-1"
                  >
                    <Link2 className="w-3 h-3" />
                    <span>Провести линию от СТАРТА</span>
                  </button>
                ) : (
                  <div className="text-[10px] font-bold text-center text-cyan-300 flex items-center justify-center gap-1">
                    {isComplete ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-300">Блок закрыт!</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3" />
                        <span>Соединён со СТАРТОМ</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Coffee Mugs & No Moves */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="text-xs font-bold text-amber-300 flex items-center gap-1">
            <Coffee className="w-4 h-4" />
            <span>Кружек кофе: {coffeesAvailable}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleSpendCoffee71}
              disabled={coffeesAvailable <= 0}
              className="px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-30 text-white text-[10px] font-black active:scale-95"
            >
              ☕ Потратить кофе (выбрать игрока)
            </button>
            <button
              onClick={() => onSetDetonator(gameState.detonatorPosition - 1)}
              className="px-2.5 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 text-[10px] font-bold active:scale-95"
            >
              Нет ходов (Детонатор -1)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

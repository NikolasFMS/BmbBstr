import React, { useState } from 'react';
import {
  X,
  Wrench,
  Shield,
  Check,
  RotateCcw,
  Sparkles,
  ArrowUpCircle,
  Zap,
  Info,
  Clock,
  BatteryCharging,
  Layers,
} from 'lucide-react';
import { EQUIPMENT_CARDS, EquipmentCard, BOX5566_TOOLS, PERSONAL_EQUIPMENT_BOX3142 } from '../data/equipmentData';
import { EquipmentState } from '../types/game';
import { Player } from '../game/wireDeck';
import { hapticTap, hapticWireCut } from '../utils/haptics';
import { playClickSound, playEquipmentUnlockSound } from '../utils/audio';

interface EquipmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  missionId?: number;
  equipmentState: EquipmentState[];
  players: Player[];
  blueCuts: { [num: number]: number };
  equipmentCoverNumbers?: { [equipmentCardId: number]: number };
  revealedSecretEquipmentIds?: number[];
  onToggleEquipmentUsed: (cardId: number) => void;
  onToggleCharacterCard: (playerId: number) => void;
  onManualUnlockEquipment: (cardId: number) => void;
  onApplyZamedlyator?: () => void;
  onRestoreAllCharacterCards?: () => void;
  onTriggerDoubleBottom?: () => void;
}

export const EquipmentModal: React.FC<EquipmentModalProps> = ({
  isOpen,
  onClose,
  missionId,
  equipmentState,
  players,
  blueCuts,
  equipmentCoverNumbers,
  revealedSecretEquipmentIds,
  onToggleEquipmentUsed,
  onToggleCharacterCard,
  onManualUnlockEquipment,
  onApplyZamedlyator,
  onRestoreAllCharacterCards,
  onTriggerDoubleBottom,
}) => {
  const [activeTab, setActiveTab] = useState<'mission' | 'characters' | 'rules' | 'box5566'>('mission');

  if (!isOpen) return null;

  const handleClose = () => {
    hapticTap();
    playClickSound();
    onClose();
  };

  const isBox3142 = missionId !== undefined && missionId >= 31 && missionId <= 42;
  const isBox5566 = missionId !== undefined && missionId >= 55 && missionId <= 66;

  const unlockedCount = equipmentState.filter((e) => e.isUnlocked && !e.isUsed).length;
  const usedCount = equipmentState.filter((e) => e.isUsed).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg max-h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white leading-tight">
                Карты снаряжения
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Доступны при 2 срезах соответствующего провода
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

        {/* Tab Switcher */}
        <div className="flex items-center border-b border-slate-200 dark:border-slate-800 px-4 pt-2 bg-slate-50/50 dark:bg-slate-900/30 gap-1 text-xs">
          <button
            onClick={() => {
              hapticTap();
              setActiveTab('mission');
            }}
            className={`pb-2.5 px-3 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'mission'
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Снаряжение миссии</span>
            {unlockedCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-emerald-500 text-white text-[10px] font-black">
                {unlockedCount}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              hapticTap();
              setActiveTab('characters');
            }}
            className={`pb-2.5 px-3 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'characters'
                ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Датчики сапёров</span>
          </button>

          <button
            onClick={() => {
              hapticTap();
              setActiveTab('rules');
            }}
            className={`pb-2.5 px-3 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'rules'
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            <span>Правила</span>
          </button>

          <button
            onClick={() => {
              hapticTap();
              setActiveTab('box5566');
            }}
            className={`pb-2.5 px-3 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'box5566'
                ? 'border-purple-500 text-purple-600 dark:text-purple-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Инструменты 55–66</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1">
          {/* TAB 1: MISSION EQUIPMENT CARDS */}
          {activeTab === 'mission' && (
            <div className="space-y-3">
              {/* Tool: Double Bottom (Двойное дно) */}
              {onTriggerDoubleBottom && (
                <div className="p-3 rounded-2xl bg-gradient-to-r from-yellow-500/15 via-amber-500/15 to-orange-500/15 border border-yellow-500/30 flex items-center justify-between gap-2 shadow-sm">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-yellow-500/20 text-yellow-600 dark:text-yellow-400">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span>⚡️ Двойное дно (Жёлтый провод)</span>
                        <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-yellow-500/20 text-yellow-700 dark:text-yellow-300 font-bold border border-yellow-500/30">
                          Инструмент
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-600 dark:text-slate-300">
                        Возьмите 2 случайные карты снаряжения и добавьте в игру к остальным.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      hapticWireCut();
                      playEquipmentUnlockSound();
                      onTriggerDoubleBottom();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-black text-xs shadow-sm flex items-center gap-1 shrink-0 active:scale-95 transition-transform"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Взять +2 карты</span>
                  </button>
                </div>
              )}
              {/* Quick Summary Pill */}
              <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-950 dark:text-indigo-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ArrowUpCircle className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span>
                    Сдвинуто вверх (готово к игре): <strong>{unlockedCount}</strong> из {equipmentState.length}
                  </span>
                </div>
                {usedCount > 0 && (
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {usedCount} перевёрнуто
                  </span>
                )}
              </div>

              {/* Combo Warning / Tip */}
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  <strong>Комбо-правило:</strong> Карту «Луч XY» (#10) можно сочетать с датчиками #3, #5 и личным Двойным датчиком сапёров!
                </span>
              </div>

              {equipmentState.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/40 text-center text-xs text-slate-400">
                  В этой миссии карты снаряжения не предусмотрены условиями подготовки.
                </div>
              ) : (
                <div className="space-y-3">
                  {equipmentState.map((eqState, idx) => {
                    // Mission 15: keep unrevealed secret equipment face-down so players don't spoil it
                    if (
                      missionId === 15 &&
                      !eqState.isUnlocked &&
                      !(revealedSecretEquipmentIds || []).includes(eqState.cardId)
                    ) {
                      return (
                        <div
                          key={`sealed-eq-${idx}`}
                          className="p-3.5 rounded-2xl border-2 border-violet-500/30 bg-violet-500/5 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-violet-600/20 text-violet-500 font-black text-sm flex items-center justify-center">
                              ?
                            </div>
                            <div>
                              <div className="font-black text-sm text-slate-900 dark:text-white">
                                Ящик #{idx + 1} запечатан
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                Вскрывается в «Модуле миссии» при 4 срезах числа
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    const card = EQUIPMENT_CARDS.find((c) => c.id === eqState.cardId);
                    if (!card) return null;

                    const cuts = blueCuts[card.id] || 0;
                    const coverNum = missionId === 12 ? equipmentCoverNumbers?.[card.id] : undefined;
                    const coverCuts = coverNum ? blueCuts[coverNum] || 0 : 0;
                    const isUnlocked = eqState.isUnlocked;
                    const isUsed = eqState.isUsed;
                    const isComboCard = card.id === 10 || card.id === 3 || card.id === 5;

                    return (
                      <div
                        key={eqState.cardId}
                        className={`p-3.5 rounded-2xl border-2 transition-all relative ${
                          isUsed
                            ? 'bg-slate-100 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-60'
                            : isUnlocked
                            ? 'bg-emerald-500/10 border-emerald-500/50 shadow-md ring-2 ring-emerald-500/20 translate-y-[-2px]'
                            : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {/* Top Card Bar: Number in top-left, title, timing */}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2.5">
                            {/* Card ID Badge (Top-Left number that requires 2 cuts) */}
                            <div
                              className={`w-9 h-9 rounded-xl flex flex-col items-center justify-center font-black text-sm shadow-sm ${
                                isUsed
                                  ? 'bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                  : isUnlocked
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-indigo-600 text-white'
                              }`}
                              title={`Значение карты: ${card.id}`}
                            >
                              <span className="leading-none">{card.id}</span>
                              <span className="text-[7px] opacity-80 uppercase leading-none mt-0.5">
                                пров.
                              </span>
                            </div>

                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h4 className="font-black text-sm text-slate-900 dark:text-white leading-tight">
                                  «{card.title}»
                                </h4>
                                {isComboCard && (
                                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                                    Комбо
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                {card.timing}
                              </span>
                            </div>
                          </div>

                          {/* Status Badge */}
                          <div className="text-right">
                            {isUsed ? (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400 font-bold">
                                Перевёрнута (1/1)
                              </span>
                            ) : isUnlocked ? (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500 text-white font-black shadow-sm flex items-center gap-1">
                                <ArrowUpCircle className="w-3 h-3" />
                                СДВИНУТА ВВЕРХ
                              </span>
                            ) : (
                              <div className="space-y-0.5">
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-750 text-slate-600 dark:text-slate-300 font-bold">
                                  {coverNum && coverNum !== card.id
                                    ? `#${card.id}:${cuts}/2 · #${coverNum}:${coverCuts}/2`
                                    : `Срезов: ${cuts}/2`}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Cut progress bar (2 cuts needed, or double-lock in Mission 12) */}
                        {!isUnlocked && !isUsed && (
                          <div className="flex items-center gap-2 mb-2 p-1.5 rounded-lg bg-slate-200/50 dark:bg-slate-700/50 text-[10px]">
                            <span className="text-slate-600 dark:text-slate-300 font-bold">
                              {coverNum && coverNum !== card.id
                                ? `Замок #${card.id} (${cuts}/2) + крышка #${coverNum} (${coverCuts}/2):`
                                : `Срежьте 2 провода #${card.id}:`}
                            </span>
                            <div className="flex items-center gap-1 flex-1">
                              <div
                                className={`h-2 flex-1 rounded-full ${
                                  cuts >= 1 ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'
                                }`}
                              />
                              <div
                                className={`h-2 flex-1 rounded-full ${
                                  cuts >= 2 ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                                }`}
                              />
                            </div>
                            <button
                              onClick={() => {
                                hapticTap();
                                playEquipmentUnlockSound();
                                onManualUnlockEquipment(card.id);
                              }}
                              className="text-[9px] text-indigo-600 dark:text-indigo-400 underline font-bold ml-1"
                              title="Разблокировать карту досрочно"
                            >
                              Сдвинуть вверх
                            </button>
                          </div>
                        )}

                        {/* Effect description */}
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed mb-3">
                          {card.effect}
                        </p>

                        {/* Card specific action buttons & Flip toggle */}
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-750 flex-wrap">
                          <div className="text-[10px] text-slate-400">
                            {card.timing.includes('любой')
                              ? '⚡ Любой сапёр в любой момент'
                              : '🎯 Активный сапёр в свой ход'}
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Special quick action for Zamedlyator (#6) */}
                            {card.id === 6 && isUnlocked && !isUsed && onApplyZamedlyator && (
                              <button
                                onClick={() => {
                                  hapticWireCut();
                                  playEquipmentUnlockSound();
                                  onApplyZamedlyator();
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs shadow-sm flex items-center gap-1"
                                title="Сдвинуть детонатор на 1 шаг назад и перевернуть карту"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Применить (+1 шаг)</span>
                              </button>
                            )}

                            {/* Special quick action for Spare Batteries (#7) */}
                            {card.id === 7 && isUnlocked && !isUsed && onRestoreAllCharacterCards && (
                              <button
                                onClick={() => {
                                  hapticWireCut();
                                  playEquipmentUnlockSound();
                                  onRestoreAllCharacterCards();
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-sm flex items-center gap-1"
                                title="Восстановить личные датчики сапёров"
                              >
                                <BatteryCharging className="w-3.5 h-3.5" />
                                <span>Восстановить датчики</span>
                              </button>
                            )}

                            {/* Main Flip Card Button */}
                            {isUnlocked && (
                              <button
                                onClick={() => {
                                  hapticWireCut();
                                  playClickSound();
                                  onToggleEquipmentUsed(card.id);
                                }}
                                className={`px-3 py-1.5 rounded-xl font-black text-xs flex items-center gap-1 transition-all active:scale-95 ${
                                  isUsed
                                    ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/30'
                                }`}
                              >
                                {isUsed ? (
                                  <>
                                    <RotateCcw className="w-3 h-3" />
                                    <span>Восстановить карту</span>
                                  </>
                                ) : (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Использовать (Перевернуть)</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CHARACTER CARDS («ДВОЙНОЙ ДАТЧИК» И ЛИЧНОЕ СНАРЯЖЕНИЕ) */}
          {activeTab === 'characters' && (
            <div className="space-y-3">
              {isBox3142 ? (
                <div className="p-3 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-950 dark:text-purple-200 space-y-1.5">
                  <div className="font-black flex items-center gap-1.5 text-purple-700 dark:text-purple-300">
                    <Sparkles className="w-4 h-4 text-purple-500" />
                    <span>Личное снаряжение сапёров (Миссии 31–42)</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    В миссиях 31–42 сапёрам выдаются 4 вида личного снаряжения:
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px] pt-1">
                    <div className="p-1.5 rounded-lg bg-black/5 dark:bg-white/5 border border-purple-500/20">
                      <strong>• РАЦИЯ (#2):</strong> Можно в любой момент
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/5 dark:bg-white/5 border border-purple-500/20">
                      <strong>• ТРОЙНОЙ ДАТЧИК (#3):</strong> В свой ход
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/5 dark:bg-white/5 border border-purple-500/20">
                      <strong>• ОБЩИЙ СКАНЕР (#8):</strong> Можно в любой момент
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/5 dark:bg-white/5 border border-purple-500/20">
                      <strong>• ЛУЧ XY (#10):</strong> В свой ход
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-950 dark:text-amber-200 space-y-1">
                  <div className="font-black flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-amber-500" />
                    <span>Личное снаряжение сапёров: «Двойной датчик»</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Каждый сапёр может использовать свою карту персонажа <strong>1 раз за миссию</strong> во время действия «Работа в паре» (назвать значение и указать сразу на <strong>2 провода</strong> напарника!).
                  </p>
                  <p className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                    🔥 Можно комбинировать с Картой #10 «Луч XY» (назвать 2 значения и проверить 2 провода!).
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {players.map((p) => {
                  const personalName = p.characterEquipmentName || 'Двойной датчик';
                  const isAnytime = p.characterEquipmentId === 2 || p.characterEquipmentId === 8;

                  return (
                    <div
                      key={p.id}
                      className={`p-3 rounded-2xl border-2 flex items-center justify-between transition-all ${
                        p.hasUsedCharacterCard
                          ? 'bg-slate-100 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-60'
                          : isBox3142
                          ? 'bg-purple-500/10 border-purple-500/30 text-purple-950 dark:text-purple-100 shadow-sm'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-950 dark:text-amber-100 shadow-sm'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-xs flex items-center gap-1">
                          <span>{p.name}</span>
                          {p.isCaptain && (
                            <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold">
                              Капитан
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-black text-purple-600 dark:text-purple-300 mt-0.5">
                          {isBox3142 ? `«${personalName}»` : '«Двойной датчик»'}
                        </div>
                        <div className="text-[9px] text-slate-500 dark:text-slate-400">
                          {p.hasUsedCharacterCard
                            ? 'Использовано (1/1)'
                            : isBox3142
                            ? isAnytime
                              ? '⚡️ В любой момент'
                              : '🎯 В свой ход'
                            : 'Готов к применению'}
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          hapticWireCut();
                          playClickSound();
                          onToggleCharacterCard(p.id);
                        }}
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all active:scale-95 ${
                          p.hasUsedCharacterCard
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            : isBox3142
                            ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-500/20 font-black'
                            : 'bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-500/20 font-black'
                        }`}
                      >
                        {p.hasUsedCharacterCard ? 'Восстановить' : 'Применить'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: RULES MEMO */}
          {activeTab === 'rules' && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3 text-xs leading-relaxed">
              <h4 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-indigo-500" />
                Правила механики карт снаряжения
              </h4>
              <ul className="space-y-2 list-disc list-inside text-slate-700 dark:text-slate-300">
                <li>
                  <strong>Разблокировка:</strong> карту снаряжения можно использовать, когда перерезаны <strong>2 провода со значением</strong>, указанным в верхнем левом углу карты. Сдвигайте карты снаряжения <strong>вверх</strong>, чтобы обозначить, что они доступны.
                </li>
                <li>
                  <strong>1 раз за миссию:</strong> каждую карту снаряжения можно использовать <strong>только 1 раз</strong> — переверните её рубашкой вверх после использования.
                </li>
                <li>
                  <strong>Кто и когда:</strong> на каждой карте указаны особенности её использования. Большинство карт может быть использовано <strong>любым игроком в любой момент партии</strong>, даже не в свой ход.
                </li>
                <li>
                  <strong>Серии карт:</strong> игрок может использовать несколько карт подряд!
                </li>
                <li className="text-amber-800 dark:text-amber-300 font-bold bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20 list-none">
                  🔥 <strong>ВАЖНО:</strong> Карту «Луч XY» (#10) можно сочетать с «Тройным датчиком» (#3), «Супер-датчиком» (#5) и «Двойным датчиком» (чтобы найти и назвать 2 значения среди нескольких проводов напарника!).
                </li>
              </ul>
            </div>
          )}

          {/* TAB 4: TOOLS FOR BOX 55-66 */}
          {activeTab === 'box5566' && (
            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-950 dark:text-purple-200 space-y-1">
                <div className="font-black flex items-center gap-1.5 text-purple-700 dark:text-purple-300">
                  <Layers className="w-4 h-4 text-purple-500" />
                  <span>Специальные инструменты и снаряжение (Коробка 55–66)</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  Финальная глава кампании включает эксклюзивное продвинутое снаряжение и уникальные компоненты миссий:
                </p>
              </div>

              <div className="space-y-2.5">
                {BOX5566_TOOLS.map((tool) => (
                  <div
                    key={tool.id}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-slate-900 dark:text-white">
                        {tool.title}
                      </span>
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-700 dark:text-purple-300 font-bold border border-purple-500/30 shrink-0">
                        {tool.missions}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      {tool.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Доступно: <strong className="text-emerald-600 dark:text-emerald-400">{unlockedCount}</strong>
          </div>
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

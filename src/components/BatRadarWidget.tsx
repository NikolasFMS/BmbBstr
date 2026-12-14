import React, { useState } from 'react';
import { Radio, RotateCw, Eye, Sparkles, CheckCircle2 } from 'lucide-react';
import { WireCutRecord } from '../types/game';
import { hapticTap, hapticWireCut } from '../utils/haptics';
import { playClickSound, playSnipSound } from '../utils/audio';

interface BatRadarWidgetProps {
  blueCuts: WireCutRecord;
  onOpenEquipmentModal?: () => void;
  onSelectNumberForCut?: (num: number) => void;
}

export const BatRadarWidget: React.FC<BatRadarWidgetProps> = ({
  blueCuts,
  onOpenEquipmentModal,
  onSelectNumberForCut,
}) => {
  // Deck of 12 numbers (1..12)
  const [deck, setDeck] = useState<number[]>(() => {
    const arr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  });

  const [currentNumber, setCurrentNumber] = useState<number | null>(null);
  const [history, setHistory] = useState<number[]>([]);

  // Check if current number's 4 wires are fully cut
  const isCurrentFullyCut = currentNumber !== null && (blueCuts[currentNumber] || 0) >= 4;

  // Draw next card
  const handleDrawNextCard = () => {
    hapticTap();
    playClickSound();

    let currentDeck = [...deck];
    if (currentDeck.length === 0) {
      // Re-shuffle all 1..12 that aren't 4-cut
      const pool: number[] = [];
      for (let n = 1; n <= 12; n++) {
        if ((blueCuts[n] || 0) < 4) {
          pool.push(n);
        }
      }
      if (pool.length === 0) {
        for (let n = 1; n <= 12; n++) pool.push(n);
      }
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      currentDeck = pool;
    }

    const nextNum = currentDeck.pop()!;
    setDeck(currentDeck);
    setCurrentNumber(nextNum);
    setHistory((prev) => [nextNum, ...prev.slice(0, 5)]);
  };

  // Re-shuffle deck
  const handleReshuffle = () => {
    hapticTap();
    playClickSound();
    const arr: number[] = [];
    for (let n = 1; n <= 12; n++) {
      if ((blueCuts[n] || 0) < 4) {
        arr.push(n);
      }
    }
    if (arr.length === 0) {
      for (let n = 1; n <= 12; n++) arr.push(n);
    }
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    setDeck(arr);
  };

  return (
    <div className="p-3 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-850 to-indigo-950 text-white border border-indigo-500/30 shadow-md space-y-2.5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-black text-xs shadow-xs">
            🦇
          </div>
          <span className="font-black text-xs tracking-wide text-amber-400">
            БЭТ-РАДАР (Миссия #18)
          </span>
        </div>

        <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
          <span>В колоде: {deck.length}/12</span>
          <button
            onClick={handleReshuffle}
            className="p-1 rounded text-slate-400 hover:text-white"
            title="Перемешать колоду чисел"
          >
            <RotateCw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Main Radar Card Display */}
      <div className="flex items-center justify-between gap-3 bg-white/5 p-2.5 rounded-xl border border-white/10">
        <div className="flex items-center gap-2.5">
          {currentNumber !== null ? (
            <button
              onClick={() => onSelectNumberForCut && onSelectNumberForCut(currentNumber)}
              className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-black text-2xl flex items-center justify-center shadow-md active:scale-95 transition-transform"
              title="Нажмите, чтобы отметить срез этого числа"
            >
              {currentNumber}
            </button>
          ) : (
            <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-500 text-xs font-bold text-center p-1">
              Карта не открыта
            </div>
          )}

          <div>
            <div className="text-xs font-bold text-slate-200">
              {currentNumber !== null
                ? `Число радара: #${currentNumber}`
                : 'Откройте карту из колоды'}
            </div>
            <div className="text-[10px] text-slate-400">
              {currentNumber !== null ? (
                isCurrentFullyCut ? (
                  <span className="text-emerald-400 flex items-center gap-1 font-bold">
                    <CheckCircle2 className="w-3 h-3" /> Все 4 провода перерезаны!
                  </span>
                ) : (
                  <span>
                    Срезов: {blueCuts[currentNumber] || 0}/4. Примените Общий сканер #8!
                  </span>
                )
              ) : (
                'В начале хода игрок вскрывает карту числа'
              )}
            </div>
          </div>
        </div>

        {/* Action Button: Draw Card */}
        <button
          onClick={handleDrawNextCard}
          className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-sm flex items-center gap-1.5 active:scale-95 transition-all shrink-0"
        >
          <Radio className="w-3.5 h-3.5" />
          <span>{currentNumber === null ? 'Вскрыть карту' : 'След. число'}</span>
        </button>
      </div>

      {/* Rules reminder footer */}
      <div className="text-[10px] text-slate-400 leading-snug flex items-center gap-1">
        <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
        <span>
          Активный игрок называет число карты через «Общий сканер #8» и выбирает, кто режет!
        </span>
      </div>
    </div>
  );
};

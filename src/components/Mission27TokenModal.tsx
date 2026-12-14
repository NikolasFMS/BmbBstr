import React, { useState } from 'react';
import { Sparkles, Layers, CheckCircle2, ArrowRight, UserCheck, X } from 'lucide-react';
import { Player } from '../game/wireDeck';
import { hapticTap, hapticWireCut } from '../utils/haptics';
import { playClickSound, playEquipmentUnlockSound } from '../utils/audio';

interface Mission27TokenModalProps {
  isOpen: boolean;
  onClose: () => void;
  players: Player[];
  faceDownPool: number[];
  revealedRow: { id: number; value: number; chosenByPlayerId?: number }[];
  onDrawRowTokens: (tokens: number[]) => void;
  onAssignTokenToPlayer: (tokenId: number, playerId: number) => void;
}

export const Mission27TokenModal: React.FC<Mission27TokenModalProps> = ({
  isOpen,
  onClose,
  players,
  faceDownPool,
  revealedRow,
  onDrawRowTokens,
  onAssignTokenToPlayer,
}) => {
  const [selectedPlayerId, setSelectedPlayerId] = useState<number>(players[0]?.id ?? 0);

  if (!isOpen) return null;

  // Draw random tokens equal to player count
  const handleDealRow = () => {
    hapticTap();
    playClickSound();

    let pool = [...faceDownPool];
    if (pool.length < players.length) {
      // Re-generate 1..12 pool
      pool = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
    }

    const drawn = pool.splice(0, players.length);
    onDrawRowTokens(drawn);
  };

  const handlePickToken = (tokenId: number) => {
    hapticWireCut();
    playEquipmentUnlockSound();
    onAssignTokenToPlayer(tokenId, selectedPlayerId);

    // Auto advance selected player to next clockwise
    const currentIdx = players.findIndex((p) => p.id === selectedPlayerId);
    const nextIdx = (currentIdx + 1) % players.length;
    setSelectedPlayerId(players[nextIdx].id);
  };

  const isRowDrawn = revealedRow.length > 0;
  const unassignedCount = revealedRow.filter((t) => t.chosenByPlayerId === undefined).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border-2 border-amber-500/70 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500 text-slate-950 font-black shadow-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-amber-400 leading-tight">
                Жетоны информации (Миссия #27)
              </h2>
              <p className="text-[11px] text-slate-400">
                Перерезана первая пара жёлтых проводов: выбор маркеров
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto max-h-[65vh]">
          {/* Instructions card */}
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
            <div className="font-bold">Правило миссии #27:</div>
            <p className="text-[11px] leading-relaxed text-slate-300">
              1. Возьмите случайные маркеры информации по числу игроков и разложите в ряд лицом вверх.
              <br />
              2. Каждый игрок (по часовой стрелке, начиная с капитана) выбирает один из маркеров и кладёт перед своей рукой.
            </p>
          </div>

          {/* Deal button if row not drawn yet */}
          {!isRowDrawn ? (
            <div className="text-center p-6 space-y-3 bg-slate-950/60 rounded-3xl border border-slate-800">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-2xl">
                🎲
              </div>
              <div>
                <h3 className="font-black text-sm text-white">
                  Закрытый пул маркеров информации ({faceDownPool.length} шт.)
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Нажмите, чтобы достать {players.length} случайных маркеров в закрытую и открыть их в ряд
                </p>
              </div>
              <button
                onClick={handleDealRow}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs shadow-lg shadow-amber-950/50 hover:brightness-110 active:scale-95 transition-all"
              >
                Открыть {players.length} маркеров в ряд
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Active Player Choosing Selector */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-300 flex items-center justify-between">
                  <span>Сейчас выбирает маркер:</span>
                  <span className="text-[11px] text-amber-400 font-mono">
                    Осталось в ряду: {unassignedCount}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {players.map((p) => {
                    const isSelected = p.id === selectedPlayerId;
                    const chosen = revealedRow.find((t) => t.chosenByPlayerId === p.id);

                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          hapticTap();
                          setSelectedPlayerId(p.id);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-amber-500 text-slate-950 font-black shadow-md scale-102'
                            : 'bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        <span>{p.name}</span>
                        {chosen && (
                          <span className="px-1.5 py-0.2 rounded bg-black/30 text-amber-300 font-mono text-[10px]">
                            #{chosen.value}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Revealed Row of Tokens */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-300">
                  Открытый ряд маркеров (нажмите маркер для назначения):
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {revealedRow.map((token) => {
                    const assignedPlayer = players.find((p) => p.id === token.chosenByPlayerId);
                    const isTaken = assignedPlayer !== undefined;

                    return (
                      <button
                        key={token.id}
                        disabled={isTaken}
                        onClick={() => handlePickToken(token.id)}
                        className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-between gap-2 transition-all ${
                          isTaken
                            ? 'bg-slate-950/60 border-slate-800 opacity-50 cursor-not-allowed'
                            : 'bg-gradient-to-b from-slate-850 to-slate-800 border-amber-400 hover:border-amber-300 hover:scale-103 active:scale-95 shadow-md shadow-amber-950/30'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 font-black text-xl flex items-center justify-center shadow-md">
                          {token.value}
                        </div>

                        <div className="text-[10px] text-center font-bold">
                          {isTaken ? (
                            <span className="text-emerald-400 truncate block">
                              ✓ {assignedPlayer.name}
                            </span>
                          ) : (
                            <span className="text-amber-300">
                              Взять сапёру
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Re-deal option if needed */}
              <div className="flex justify-end pt-2">
                <button
                  onClick={handleDealRow}
                  className="text-[11px] text-slate-400 underline hover:text-white"
                >
                  Перемешать и открыть новый ряд
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            {unassignedCount === 0 && isRowDrawn ? 'Все маркеры разобраны!' : ''}
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md"
          >
            Готово, к игре
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Eye, EyeOff, ShieldAlert, ArrowRight, Lock, CheckCircle2, RotateCw, X } from 'lucide-react';
import { Player } from '../game/wireDeck';
import { hapticTap } from '../utils/haptics';
import { playClickSound } from '../utils/audio';

interface Mission29SecretModalProps {
  isOpen: boolean;
  onClose: () => void;
  players: Player[];
  playerCards: { [playerId: number]: number[] };
  currentTurnCard?: { card: number; placedByPlayerId: number; revealed: boolean } | null;
  onPlaceCardForTurn: (playerId: number, card: number) => void;
  onDrawCardForPlayer: (playerId: number) => void;
  deckRemainingCount: number;
}

export const Mission29SecretModal: React.FC<Mission29SecretModalProps> = ({
  isOpen,
  onClose,
  players,
  playerCards,
  currentTurnCard,
  onPlaceCardForTurn,
  onDrawCardForPlayer,
  deckRemainingCount,
}) => {
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(players[0]?.id ?? null);
  const [isRevealedSecret, setIsRevealedSecret] = useState(false);

  if (!isOpen) return null;

  const currentPlayer = players.find((p) => p.id === selectedPlayerId) || players[0];
  const hand = playerCards[currentPlayer.id] || [];

  const handleSelectPlayer = (pId: number) => {
    hapticTap();
    playClickSound();
    setSelectedPlayerId(pId);
    setIsRevealedSecret(false); // Reset secret viewing for next player
  };

  const handleToggleReveal = () => {
    hapticTap();
    playClickSound();
    setIsRevealedSecret(!isRevealedSecret);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border-2 border-amber-500/70 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500 text-slate-950 font-black shadow-md">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-amber-400 leading-tight">
                Ошиблись номером (Миссия #29)
              </h2>
              <p className="text-[11px] text-slate-400">
                Секретный просмотр карт сапёра и выбор карты-ловушки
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

        {/* Player Selector Tabs */}
        <div className="flex items-center gap-1 p-2 border-b border-slate-800 bg-slate-950/40 overflow-x-auto">
          {players.map((p) => {
            const count = (playerCards[p.id] || []).length;
            const isSelected = p.id === currentPlayer.id;

            return (
              <button
                key={p.id}
                onClick={() => handleSelectPlayer(p.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                    : 'bg-slate-800/60 text-slate-400 hover:text-white'
                }`}
              >
                <span>{p.name}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isSelected ? 'bg-black/20 text-slate-950' : 'bg-slate-700 text-slate-300'
                }`}>
                  {count} шт.
                </span>
              </button>
            );
          })}
        </div>

        {/* Player Secret Hand Screen */}
        <div className="p-5 space-y-4 overflow-y-auto max-h-[65vh]">
          {/* Privacy Notice */}
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="leading-snug">
              <strong>Секретная зона:</strong> Передайте телефон сапёру <strong>{currentPlayer.name}</strong>. Другие игроки не должны видеть экран!
            </div>
          </div>

          {/* Reveal / Hide Button */}
          <button
            onClick={handleToggleReveal}
            className={`w-full py-3 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-all active:scale-98 ${
              isRevealedSecret
                ? 'bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-750'
                : 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-amber-950/50 hover:brightness-110'
            }`}
          >
            {isRevealedSecret ? (
              <>
                <EyeOff className="w-4 h-4" />
                <span>Скрыть мои секретные карты</span>
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                <span>Открыть карты ({currentPlayer.name})</span>
              </>
            )}
          </button>

          {/* Hand Cards Display */}
          {isRevealedSecret ? (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="text-xs font-bold text-slate-300">
                Ваши секретные карты с числами:
              </div>

              {hand.length === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-800/40 text-center text-slate-400 text-xs italic border border-slate-800">
                  У вас нет карт на руках.
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  {hand.map((cardNum) => (
                    <div
                      key={cardNum}
                      className="p-3 rounded-2xl bg-gradient-to-b from-slate-850 to-slate-800 border-2 border-amber-400/80 flex flex-col items-center justify-between shadow-lg text-center gap-2"
                    >
                      <div className="w-12 h-14 rounded-xl bg-amber-500 text-slate-950 font-black text-2xl flex items-center justify-center shadow-md">
                        {cardNum}
                      </div>

                      <button
                        onClick={() => {
                          hapticTap();
                          onPlaceCardForTurn(currentPlayer.id, cardNum);
                          onClose();
                        }}
                        className="w-full py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[10px] shadow-sm active:scale-95 transition-all"
                        title="Положить эту карту в закрытую на стол"
                      >
                        Выложить в ход
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Replenish rule: when 1 card left, draw new from deck */}
              {hand.length <= 1 && deckRemainingCount > 0 && (
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2">
                  <div className="text-[11px] text-emerald-300">
                    Осталась 1 карта (или меньше) — возьмите новую из колоды!
                  </div>
                  <button
                    onClick={() => {
                      hapticTap();
                      onDrawCardForPlayer(currentPlayer.id);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs shrink-0 shadow-md"
                  >
                    Взять карту (+1)
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 rounded-3xl bg-slate-950/80 border border-slate-800 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-800 flex items-center justify-center text-slate-400 font-bold text-xl">
                🔒
              </div>
              <div className="text-sm font-bold text-slate-300">
                Карты скрыты для конспирации
              </div>
              <p className="text-[11px] text-slate-500">
                Нажмите кнопку «Открыть карты», когда экран виден только вам
              </p>
            </div>
          )}

          {/* Current Turn Trap Card status */}
          <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs">
            <div>
              <div className="font-bold text-slate-300">
                Карта на этот ход на столе:
              </div>
              <div className="text-[10px] text-slate-400">
                {currentTurnCard
                  ? currentTurnCard.revealed
                    ? `Вскрыта: #${currentTurnCard.card}`
                    : `Выложена в закрытую (${players.find(p => p.id === currentTurnCard.placedByPlayerId)?.name})`
                  : 'Пока не выложена (выберите карту из руки выше)'}
              </div>
            </div>

            <div className="text-[11px] font-mono text-amber-400">
              Колода: {deckRemainingCount} карт
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/80 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};

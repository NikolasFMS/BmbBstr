import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Lock, Eye, EyeOff, User, Users } from 'lucide-react';
import { Player } from '../game/wireDeck';
import { hapticTap, hapticWireCut } from '../utils/haptics';
import { playClickSound, playSnipSound } from '../utils/audio';

interface PeekWiresModalProps {
  players: Player[];
  isOpen: boolean;
  onClose: () => void;
}

export const PeekWiresModal: React.FC<PeekWiresModalProps> = ({
  players,
  isOpen,
  onClose,
}) => {
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [showDecimals, setShowDecimals] = useState(false);
  const [teammateInspectFacingAway, setTeammateInspectFacingAway] = useState(false);

  const handleClose = () => {
    hapticTap();
    playClickSound();
    setSelectedPlayerId(null);
    setIsRevealed(false);
    setTeammateInspectFacingAway(false);
    onClose();
  };

  const selectedPlayer = players.find((p) => p.id === selectedPlayerId);
  const hasFacingAwayWires = Boolean(
    selectedPlayer?.stands.some((s) => s.wires.some((w) => w.isFacingAway))
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full sm:max-w-lg max-h-[88dvh] bg-white dark:bg-[#111827] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100 pb-[env(safe-area-inset-bottom)]"
          >
            {/* Header */}
            <div className="shrink-0 px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display font-extrabold text-base flex items-center gap-2">
                <Eye className="w-5 h-5 text-amber-500" />
                <span>Просмотр секретных проводов</span>
              </h2>
              <button
                type="button"
                onClick={handleClose}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 flex items-center justify-center"
                aria-label="Закрыть"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
              {selectedPlayerId === null ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {players.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        hapticTap();
                        playClickSound();
                        setSelectedPlayerId(p.id);
                        setIsRevealed(false);
                        setTeammateInspectFacingAway(false);
                      }}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-amber-500 flex items-center gap-3 text-left transition-colors"
                    >
                      <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate">{p.name}</div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {p.stands.reduce((acc, s) => acc + s.wires.length, 0)} проводов
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              ) : !isRevealed ? (
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-center space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 text-amber-500 border border-amber-500/30 flex items-center justify-center">
                    <Lock className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-display font-extrabold text-base">
                      Передайте телефон: {selectedPlayer?.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Убедитесь, что остальные игроки не видят экран.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPlayerId(null)}
                      className="h-11 px-4 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold"
                    >
                      Назад
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        hapticWireCut();
                        playSnipSound();
                        setIsRevealed(true);
                      }}
                      className="flex-1 h-11 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs"
                    >
                      Открыть провода
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-sm">{selectedPlayer?.name}</span>
                    <div className="flex items-center gap-2">
                      {hasFacingAwayWires && (
                        <button
                          type="button"
                          onClick={() => {
                            hapticTap();
                            setTeammateInspectFacingAway((v) => !v);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
                            teammateInspectFacingAway
                              ? 'bg-purple-600 text-white border-purple-400'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <Users className="w-3 h-3" />
                          <span>{teammateInspectFacingAway ? 'Скрыть ???' : 'Для напарников'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          hapticTap();
                          setShowDecimals((v) => !v);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono text-[11px] font-bold text-amber-600 dark:text-amber-400"
                      >
                        {showDecimals ? '.5' : '½'}
                      </button>
                    </div>
                  </div>

                  {selectedPlayer?.dangerousNumber && (
                    <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-700 dark:text-rose-200 text-xs font-bold">
                      Тайное опасное число: #{selectedPlayer.dangerousNumber}
                    </div>
                  )}

                  {selectedPlayer?.assignedInfoMarker && (
                    <div className="p-2.5 rounded-xl bg-yellow-500/15 border border-yellow-500/40 text-yellow-800 dark:text-yellow-200 text-xs font-bold flex items-center justify-between">
                      <span>Начальный маркер информации:</span>
                      <span className="font-mono font-extrabold px-2 py-0.5 rounded bg-yellow-400 text-slate-950">
                        #{selectedPlayer.assignedInfoMarker}
                      </span>
                    </div>
                  )}

                  {selectedPlayer?.stands.map((stand) => {
                    const cols = Math.max(4, Math.ceil(stand.wires.length / 2));
                    return (
                    <div
                      key={stand.id}
                      className="p-3 rounded-2xl bg-slate-950 text-white border border-slate-700 space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-amber-400 px-0.5">
                        <span className="font-bold">{stand.standName}</span>
                        <span className="text-slate-400">{stand.wires.length}</span>
                      </div>

                      <div
                        className="grid gap-1.5"
                        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                      >
                        {stand.wires.map((wire, wIdx) => {
                          let bgClass = 'bg-blue-600 text-white border-blue-400';
                          let badge = wire.displayValue;
                          let subLabel = '·';

                          if (wire.type === 'yellow') {
                            bgClass = 'bg-yellow-400 text-slate-950 border-yellow-200';
                            badge = showDecimals
                              ? wire.decimalValue
                              : wire.decimalValue.replace('.5', '½');
                            subLabel = 'ЖЁЛТ';
                          } else if (wire.type === 'red') {
                            bgClass = 'bg-rose-600 text-white border-rose-300';
                            badge = showDecimals
                              ? wire.decimalValue
                              : wire.decimalValue.replace('.5', '½');
                            subLabel = 'КРАСН';
                          }

                          if (wire.isOutOfOrder) {
                            bgClass = 'bg-indigo-700 text-amber-300 border-amber-400';
                            subLabel = '[X]';
                          }

                          // Fix: hide facing-away wires for ALL players (Missions 38, 56, 64) unless teammate inspect mode is explicitly toggled
                          if (wire.isFacingAway) {
                            bgClass = 'bg-purple-800 text-purple-100 border-purple-400';
                            badge = teammateInspectFacingAway ? wire.displayValue : '???';
                            subLabel = teammateInspectFacingAway ? 'НАП' : 'СКР';
                          }

                          if (wire.isTripwire) {
                            bgClass = 'bg-yellow-400 text-slate-950 border-orange-500';
                            badge = showDecimals
                              ? wire.decimalValue
                              : wire.decimalValue.replace('.5', '½');
                            subLabel = 'РАСТ';
                          }

                          return (
                            <div
                              key={wire.id}
                              className={`h-15 rounded-xl flex flex-col items-center justify-between py-1 px-0.5 border font-mono ${bgClass}`}
                            >
                              <span className="text-[9px] leading-none opacity-75">
                                {wire.isOutOfOrder ? 'X' : `${wIdx + 1}`}
                              </span>
                              <span className="text-sm sm:text-base font-extrabold leading-none tracking-tight">
                                {badge}
                              </span>
                              <span className="text-[8px] font-bold opacity-85 leading-none">
                                {subLabel}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                  })}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsRevealed(false);
                        setTeammateInspectFacingAway(false);
                      }}
                      className="h-11 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5"
                    >
                      <EyeOff className="w-4 h-4" />
                      <span>Спрятать</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClose}
                      className="flex-1 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs"
                    >
                      Готово
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

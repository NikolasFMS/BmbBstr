import React, { useState } from 'react';
import {
  Sparkles,
  AlertTriangle,
  Lock,
  Unlock,
  EyeOff,
  Eye,
  CheckCircle2,
  Skull,
  Layers,
  ArrowRight,
  Shuffle,
  Scissors,
  Flame,
  HelpCircle,
  Volume2,
  RotateCw,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { ActiveGameState, Box3142State, WireCutRecord } from '../types/game';
import { RestrictionCard, LETTER_RESTRICTIONS, JOKER_RESTRICTIONS_DECK } from '../data/restrictionCards';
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

interface Box3142WidgetProps {
  gameState: ActiveGameState;
  onUpdateGameState: (updated: Partial<ActiveGameState>) => void;
  onSetDetonator: (newPos: number) => void;
  onTriggerDefeat: (reason: string) => void;
  onSelectNumberForCut?: (num: number) => void;
}

export const Box3142Widget: React.FC<Box3142WidgetProps> = ({
  gameState,
  onUpdateGameState,
  onSetDetonator,
  onTriggerDefeat,
  onSelectNumberForCut,
}) => {
  const missionId = gameState.mission.id;
  const boxState = gameState.box3142State || {};

  // Local state for Mission 31 draft
  const [m31DraftCurrentPicker, setM31DraftCurrentPicker] = useState<number>(0);

  // Local state for Mission 34 guess and secret modal
  const [m34TargetPlayer, setM34TargetPlayer] = useState<number | null>(null);
  const [m34GuessedLetter, setM34GuessedLetter] = useState<string>('A');
  const [m34GuessFeedback, setM34GuessFeedback] = useState<string | null>(null);
  const [m34SecretModalOpen, setM34SecretModalOpen] = useState<boolean>(false);
  const [m34ActivePlayerSecret, setM34ActivePlayerSecret] = useState<number | null>(null);
  const [m34CardRevealed, setM34CardRevealed] = useState<boolean>(false);

  // Local state for Mission 38
  const [m38PartnerModalOpen, setM38PartnerModalOpen] = useState<boolean>(false);
  const [m38CaptainCutInput, setM38CaptainCutInput] = useState<number>(1);
  const [m38CaptainCutModalOpen, setM38CaptainCutModalOpen] = useState<boolean>(false);

  // Local state for Mission 39 deal modal (Pass-and-play protected screen)
  const [m39DealModalOpen, setM39DealModalOpen] = useState<boolean>(false);
  const [m39DealPlayerIndex, setM39DealPlayerIndex] = useState<number>(0);
  const [m39DealRevealed, setM39DealRevealed] = useState<boolean>(false);

  // Local state for Mission 41 tripwire guess
  const [m41TargetPlayer, setM41TargetPlayer] = useState<number>(
    gameState.players.find((p) => !p.isCaptain)?.id || 1
  );

  // Helper to update box3142State
  const updateBoxState = (patch: Partial<Box3142State>) => {
    const updated: Box3142State = {
      ...boxState,
      ...patch,
    };
    onUpdateGameState({
      box3142State: updated,
      lastUpdated: Date.now(),
    });
  };

  // Helper to render Box 31-42 Personal Equipment (Рация, Тройной датчик, Общий сканер, Луч XY)
  const renderPersonalEquipmentSection = () => {
    if (missionId === 34 && !boxState.isWeakestLinkRevealed) return null;

    return (
      <div className="p-3 rounded-2xl bg-black/40 border border-purple-500/30 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-purple-200 uppercase tracking-wide flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" /> Личное снаряжение сапёров
          </span>
          <span className="text-[10px] text-purple-300 font-bold">
            Миссии 31–42
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {gameState.players.map((p) => {
            const eqName = p.characterEquipmentName || 'Личное снаряжение';
            const isAnytime = p.characterEquipmentId === 2 || p.characterEquipmentId === 8;

            return (
              <div
                key={p.id}
                className={`p-2 rounded-xl border flex flex-col justify-between transition-all ${
                  p.hasUsedCharacterCard
                    ? 'bg-slate-900/60 border-white/10 opacity-60'
                    : 'bg-purple-950/60 border-purple-500/40 text-purple-100'
                }`}
              >
                <div>
                  <div className="text-[10px] text-slate-400 truncate">{p.name}</div>
                  <div className="text-[11px] font-black text-white">{eqName}</div>
                  <div className="text-[9px] text-purple-300">
                    {isAnytime ? '⚡️ В любой момент' : '🎯 В свой ход'}
                  </div>
                </div>

                <button
                  onClick={() => {
                    hapticWireCut();
                    playClickSound();
                    const updatedPlayers = gameState.players.map((pl) =>
                      pl.id === p.id
                        ? { ...pl, hasUsedCharacterCard: !pl.hasUsedCharacterCard }
                        : pl
                    );
                    onUpdateGameState({ players: updatedPlayers });
                  }}
                  className={`mt-2 py-1 px-2 rounded-lg text-[10px] font-bold transition-all ${
                    p.hasUsedCharacterCard
                      ? 'bg-slate-800 text-slate-300'
                      : 'bg-purple-600 hover:bg-purple-500 text-white shadow-sm'
                  }`}
                >
                  {p.hasUsedCharacterCard ? 'Восстановить' : 'Применить'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ----------------------------------------------------
  // Mission 31: Restriction Cards (А–Д) with Draft Phase
  // ----------------------------------------------------
  if (missionId === 31) {
    const playerRestrictions = boxState.playerRestrictions || {};
    const isDraftDone = boxState.m31DraftCompleted ?? Object.keys(playerRestrictions).length >= gameState.players.length;

    const handleFlipCard = (playerId: number) => {
      hapticTap();
      playClickSound();
      const current = playerRestrictions[playerId];
      if (!current) return;

      const updated = {
        ...playerRestrictions,
        [playerId]: {
          ...current,
          isCompleted: !current.isCompleted,
        },
      };
      updateBoxState({ playerRestrictions: updated });
    };

    const handleSelectDraftCard = (card: RestrictionCard) => {
      hapticTap();
      playClickSound();
      const currentPlayer = gameState.players[m31DraftCurrentPicker];
      if (!currentPlayer) return;

      const updatedRestrictions = {
        ...playerRestrictions,
        [currentPlayer.id]: { ...card, isCompleted: false },
      };

      const nextPicker = m31DraftCurrentPicker + 1;
      const finished = nextPicker >= gameState.players.length;

      updateBoxState({
        playerRestrictions: updatedRestrictions,
        m31DraftCompleted: finished,
      });

      if (!finished) {
        setM31DraftCurrentPicker(nextPicker);
      }
    };

    const handleAutoDraft = () => {
      hapticTap();
      playClickSound();
      const shuffled = [...LETTER_RESTRICTIONS];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }

      const autoRes: { [pid: number]: RestrictionCard } = {};
      gameState.players.forEach((p, idx) => {
        autoRes[p.id] = { ...shuffled[idx], isCompleted: false };
      });

      updateBoxState({
        playerRestrictions: autoRes,
        m31DraftCompleted: true,
      });
      setM31DraftCurrentPicker(0);
    };

    const handleResetDraft = () => {
      hapticTap();
      playClickSound();
      updateBoxState({
        playerRestrictions: {},
        m31DraftCompleted: false,
      });
      setM31DraftCurrentPicker(0);
    };

    // Check 2 player warning
    const chosenLetters = Object.values(playerRestrictions).map((r) => r.letterOrNumber);
    const hasOppositePairs =
      (chosenLetters.includes('А') && chosenLetters.includes('Б')) ||
      (chosenLetters.includes('В') && chosenLetters.includes('Г'));

    if (!isDraftDone) {
      const activePicker = gameState.players[m31DraftCurrentPicker];
      const selectedIds = Object.values(playerRestrictions).map((r) => r.id);

      return (
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-950 via-slate-900 to-slate-900 text-white border-2 border-purple-500/50 shadow-md space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                А-Д
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-purple-300 uppercase tracking-wide">
                    Драфт карт ограничений (Миссия #31)
                  </span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40">
                    Подготовка
                  </span>
                </div>
                <p className="text-[10px] text-slate-300">
                  Положите 5 карт на стол лицом вверх. По часовой стрелке, начиная с капитана, каждый сапёр выбирает 1 карту!
                </p>
              </div>
            </div>
            <button
              onClick={handleAutoDraft}
              className="px-2.5 py-1 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-[10px] flex items-center gap-1 shadow-sm transition-all"
            >
              <Shuffle className="w-3 h-3" /> Случайный драфт
            </button>
          </div>

          {gameState.playerCount === 2 && (
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-[10px] text-amber-200">
              ⚠️ <strong>Совет для 2 игроков:</strong> советуем не брать ограничения <strong>А+Б</strong> (чётные/нечётные) и <strong>В+Г</strong> (1-6 / 7-12), так как они полностью исключают друг друга!
            </div>
          )}

          {activePicker && (
            <div className="p-2.5 rounded-xl bg-purple-950/70 border border-purple-400 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-purple-300 block">Сейчас выбирает карту:</span>
                <span className="text-sm font-black text-white flex items-center gap-1.5">
                  👤 {activePicker.name}
                  {activePicker.isCaptain && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/30 text-amber-300 font-bold border border-amber-500/40">
                      Капитан (выбирает первым)
                    </span>
                  )}
                </span>
              </div>
              <span className="text-xs font-mono font-bold text-slate-300 bg-black/40 px-2 py-1 rounded-lg">
                Игрок {m31DraftCurrentPicker + 1} из {gameState.players.length}
              </span>
            </div>
          )}

          {/* 5 Open Cards on the Table */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {LETTER_RESTRICTIONS.map((card) => {
              const isPicked = selectedIds.includes(card.id);
              const owner = gameState.players.find((p) => playerRestrictions[p.id]?.id === card.id);

              return (
                <div
                  key={card.id}
                  className={`p-2.5 rounded-xl border transition-all ${
                    isPicked
                      ? 'bg-slate-900/60 border-slate-700 opacity-60'
                      : 'bg-purple-950/50 border-purple-500/50 hover:border-purple-400'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-black text-amber-300 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30">
                      Карточка {card.letterOrNumber}
                    </span>
                    {isPicked ? (
                      <span className="text-[10px] font-bold text-purple-300">
                        Выбрал: {owner?.name}
                      </span>
                    ) : (
                      <button
                        onClick={() => handleSelectDraftCard(card)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm flex items-center gap-1 active:scale-95 transition-all"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Выбрать
                      </button>
                    )}
                  </div>
                  <div className="text-xs font-bold text-purple-200">{card.title}</div>
                  <div className="text-[10px] text-slate-300 mt-0.5">{card.rule}</div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-950 via-slate-900 to-slate-900 text-white border-2 border-purple-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              А-Д
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-purple-300 uppercase tracking-wide">
                  Страдают все (Миссия #31)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-purple-500/20 text-purple-300 font-bold border border-purple-500/40">
                  Карты ограничений активны
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Каждый сапёр соблюдает своё ограничение. Если не может выполнить — переворачивает карту!
              </p>
            </div>
          </div>
          <button
            onClick={handleResetDraft}
            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold border border-white/10 flex items-center gap-1 transition-all"
            title="Перезапустить драфт"
          >
            <RotateCw className="w-3 h-3" /> Перевыбрать
          </button>
        </div>

        {hasOppositePairs && gameState.playerCount === 2 && (
          <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-[10px] text-amber-200">
            ⚠️ <em>Напоминание правил для 2 игроков:</em> у вас выбраны противоположные карты (А+Б или В+Г). Если играть слишком сложно, перезапустите драфт!
          </div>
        )}

        {/* Players Restrictions Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {gameState.players.map((player) => {
            const restriction = playerRestrictions[player.id];
            if (!restriction) return null;
            const isCompleted = restriction.isCompleted;

            return (
              <div
                key={player.id}
                className={`p-2.5 rounded-xl border transition-all ${
                  isCompleted
                    ? 'bg-emerald-950/40 border-emerald-500/40 opacity-80'
                    : 'bg-purple-950/50 border-purple-500/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-white">{player.name}</span>
                    {player.isCaptain && (
                      <span className="text-[9px] px-1 py-0.2 bg-amber-500/20 text-amber-300 font-bold rounded border border-amber-500/30">
                        Капитан
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-black ${
                      isCompleted
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    }`}
                  >
                    Карточка {restriction.letterOrNumber}
                  </span>
                </div>

                <div className="text-[11px] text-slate-200 mb-2">
                  <div className="font-semibold text-purple-200">{restriction.title}</div>
                  <div className="text-[10px] text-slate-300 mt-0.5">{restriction.rule}</div>
                  {restriction.flipCondition && (
                    <div className="mt-1.5 p-1 rounded bg-amber-500/10 border border-amber-500/20 text-[9px] text-amber-300">
                      <strong>Переворот:</strong> {restriction.flipCondition}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-white/10">
                  <span className="text-[10px] text-slate-400">
                    {isCompleted ? 'Ограничение снято' : 'Ограничение активно'}
                  </span>
                  <button
                    onClick={() => handleFlipCard(player.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors ${
                      isCompleted
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-purple-600 hover:bg-purple-500 text-white shadow-sm'
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <RotateCw className="w-3 h-3" /> Вернуть
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3 h-3" /> Перевернуть карту
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-2 rounded-xl bg-black/40 border border-purple-500/30 text-[10px] text-slate-300 space-y-0.5">
          <p>
            💡 <strong>Правило:</strong> Если в начале своего хода игрок не может совершить действие из-за ограничения, он переворачивает карту лицом вверх и дальше играет как обычно.
          </p>
          <p className="text-purple-300/90">
            • <em>FAQ:</em> После переворота игрок свободен от ограничения, даже если позже возьмет провод через Рацию.
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 32: The Joker Attacks (Шутник атакует!)
  // ----------------------------------------------------
  if (missionId === 32) {
    const active = boxState.activeJokerRestriction;
    const deck = boxState.jokerDeck || [];
    const discard = boxState.jokerDiscardPile || [];

    const handleDrawNextCard = () => {
      hapticTap();
      playClickSound();
      if (deck.length === 0) return;

      const newDeck = [...deck];
      const nextCard = newDeck.shift() || null;
      const newDiscard = active ? [...discard, active] : discard;

      updateBoxState({
        activeJokerRestriction: nextCard,
        jokerDeck: newDeck,
        jokerDiscardPile: newDiscard,
      });
    };

    const handlePassTurn = () => {
      hapticTap();
      playClickSound();
      showToast('Активный сапёр пропускает ход из-за ограничения. Детонатор остаётся на месте!');
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-fuchsia-950 via-slate-900 to-slate-900 text-white border-2 border-fuchsia-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-fuchsia-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              <Skull className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-fuchsia-300 uppercase tracking-wide">
                  Шутник атакует! (Миссия #32)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-fuchsia-500/20 text-fuchsia-300 font-bold border border-fuchsia-500/40">
                  Колода Шутника
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Все сапёры обязаны соблюдать активное ограничение!
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-fuchsia-300 bg-fuchsia-500/10 px-2 py-0.5 rounded-lg border border-fuchsia-500/20">
            В колоде: {deck.length}
          </span>
        </div>

        {/* Active Restriction Card */}
        {active ? (
          <div className="p-3 rounded-xl bg-fuchsia-950/60 border-2 border-fuchsia-400 shadow-inner space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-fuchsia-200 uppercase tracking-wide flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-fuchsia-400" /> Активное ограничение #{active.letterOrNumber}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-fuchsia-500/30 text-white font-bold border border-fuchsia-400/40">
                {active.title}
              </span>
            </div>
            <p className="text-xs font-bold text-white bg-black/40 p-2 rounded-lg border border-fuchsia-500/30">
              {active.rule}
            </p>
            <p className="text-[10px] text-slate-300">{active.description}</p>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-center">
            <p className="text-xs font-bold text-emerald-300">
              🎉 Колода ограничений исчерпана!
            </p>
            <p className="text-[10px] text-slate-300 mt-0.5">
              Согласно FAQ: продолжайте игру без ограничений.
            </p>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {deck.length > 0 && (
            <button
              onClick={handleDrawNextCard}
              className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 hover:to-pink-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-98 transition-transform"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Сменить карту ограничения (Капитан)
            </button>
          )}

          <button
            onClick={handlePassTurn}
            className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 border border-white/10 active:scale-98 transition-transform"
          >
            Пропуск хода (нет действий)
          </button>
        </div>

        <div className="p-2 rounded-xl bg-black/40 border border-fuchsia-500/30 text-[10px] text-slate-300 space-y-0.5">
          <p>
            • В начале каждого хода капитан может, посоветовавшись с командой, сменить открытую карту на следующую.
          </p>
          <p>
            • Если активный игрок не может действовать из-за ограничения, он пропускает ход (детонатор не двигается).
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 33: What Happened in Vegas (Что было в Вегасе...)
  // ----------------------------------------------------
  if (missionId === 33) {
    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950 via-slate-900 to-slate-900 text-white border-2 border-amber-500/50 shadow-md space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              🎰
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-amber-300 uppercase tracking-wide">
                  Что было в Вегасе... (Миссия #33)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40">
                  Чёт / Нечет
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Все маркеры информации заменены маркерами «ЧЁТ» и «НЕЧЕТ»!
              </p>
            </div>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-black/50 border border-amber-500/30 flex items-center justify-around gap-2 text-center">
          <div className="flex-1 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30">
            <span className="text-xs font-black text-amber-300 block">ЧЁТ</span>
            <span className="text-[10px] text-slate-300">2, 4, 6, 8, 10, 12</span>
          </div>
          <div className="flex-1 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30">
            <span className="text-xs font-black text-amber-300 block">НЕЧЕТ</span>
            <span className="text-[10px] text-slate-300">1, 3, 5, 7, 9, 11</span>
          </div>
        </div>

        <div className="p-2 rounded-xl bg-black/40 border border-amber-500/30 text-[10px] text-slate-300 space-y-0.5">
          <p>
            • В течение всей миссии выкладывайте маркеры <strong>чётный/нечётный</strong> вместо числовых маркеров информации!
          </p>
          <p>
            • Это правило действует и при совершении ошибок, и при использовании карты снаряжения 4 (Стикер).
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 34: The Weakest Link (Самое слабое звено)
  // ----------------------------------------------------
  if (missionId === 34) {
    const weakestPlayerId = boxState.weakestLinkPlayerId ?? 0;
    const weakestRestriction = boxState.weakestLinkRestriction;
    const isRevealed = boxState.isWeakestLinkRevealed;

    const handleConfirmGuess = () => {
      if (m34TargetPlayer === null) return;
      hapticTap();
      playClickSound();

      const isPlayerCorrect = m34TargetPlayer === weakestPlayerId;
      const isLetterCorrect = weakestRestriction && m34GuessedLetter === weakestRestriction.id;

      if (isPlayerCorrect && isLetterCorrect) {
        // Success!
        playVictorySound();
        hapticTap();
        updateBoxState({ isWeakestLinkRevealed: true });
        // Unlock character equipment cards for all players
        const updatedPlayers = gameState.players.map((p) => ({
          ...p,
          hasUsedCharacterCard: false,
        }));
        onUpdateGameState({ players: updatedPlayers });
        setM34GuessFeedback('🎯 ВЕРНО! Слабое звено раскрыто! Ограничение снято, карты персонажей разблокированы!');
      } else {
        // Penalty: detonator advances +1 forward
        playWarningAlarmSound();
        hapticAlarm();
        const nextPos = Math.max(0, gameState.detonatorPosition - 1);
        onSetDetonator(nextPos);
        setM34GuessFeedback(
          `❌ Неверно! (Игрок или буква не совпали). Детонатор продвигается на 1 ячейку вперёд (осталось: ${nextPos})!`
        );
        if (nextPos === 0) {
          onTriggerDefeat('Взрыв бомбы из-за ошибки в определении Слабого звена!');
        }
      }
    };

    const handleWeakestLinkBlocked = () => {
      hapticAlarm();
      playWarningAlarmSound();
      const nextPos = Math.max(0, gameState.detonatorPosition - 2);
      onSetDetonator(nextPos);
      updateBoxState({ isWeakestLinkRevealed: true });
      showToast(
        `Слабое звено не может сделать ход! Детонатор продвигается вперёд на 2 ячейки (осталось: ${nextPos}). Карты персонажей и ограничений сброшены!`
      );
      if (nextPos === 0) {
        onTriggerDefeat('Слабое звено заблокировано, детонатор сработал на +2 ячейки!');
      }
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-950 via-slate-900 to-slate-900 text-white border-2 border-rose-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-rose-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              <EyeOff className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-rose-300 uppercase tracking-wide">
                  Самое слабое звено (Миссия #34)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-300 font-bold border border-rose-500/40">
                  Тайный сапёр
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Один из сапёров втайне получил карту Капитана и обязан соблюдать скрытое ограничение!
              </p>
            </div>
          </div>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
              isRevealed
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
            }`}
          >
            {isRevealed ? 'Раскрыто' : 'В тайне'}
          </span>
        </div>

        {isRevealed ? (
          <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 space-y-1">
            <div className="flex items-center gap-1.5 text-emerald-300 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4" /> Слабое звено раскрыто!
            </div>
            <p className="text-[11px] text-slate-200">
              Слабым звеном был <strong>{gameState.players.find((p) => p.id === weakestPlayerId)?.name}</strong> с ограничением{' '}
              <strong>{weakestRestriction?.title} ({weakestRestriction?.letterOrNumber})</strong>.
            </p>
            <p className="text-[10px] text-emerald-400">
              Ограничение снято, карты персонажей перевернуты — теперь можно пользоваться личным снаряжением!
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {/* Secret Cards Inspection Button */}
            <button
              onClick={() => {
                setM34SecretModalOpen(true);
                setM34ActivePlayerSecret(null);
                setM34CardRevealed(false);
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-purple-700 via-rose-700 to-pink-700 hover:from-purple-600 hover:to-pink-600 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md active:scale-98 transition-transform"
            >
              <Eye className="w-4 h-4" />
              <span>👁️ Секретный просмотр карт (Тайно для каждого сапёра)</span>
            </button>

            <div className="p-2.5 rounded-xl bg-black/40 border border-rose-500/30 text-[11px] text-slate-300 space-y-1">
              <p>
                • Карты персонажей скрыты, личного снаряжения нет. Слабое звено никому не говорит о своём статусе.
              </p>
              <p>
                • В начале своего хода игрок может попытаться разоблачить «Слабое звено» (назвать игрока и его ограничение).
              </p>
            </div>

            {/* Guess Modal / Form */}
            <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-500/30 space-y-2">
              <div className="text-xs font-bold text-rose-200">Указать на «Слабое звено»:</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-300 block mb-1">Подозрение на игрока:</label>
                  <select
                    value={m34TargetPlayer ?? ''}
                    onChange={(e) => setM34TargetPlayer(Number(e.target.value))}
                    className="w-full bg-slate-800 text-white text-xs p-1.5 rounded-lg border border-rose-500/30"
                  >
                    <option value="">Выберите игрока...</option>
                    {gameState.players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-300 block mb-1">Предполагаемое ограничение:</label>
                  <select
                    value={m34GuessedLetter}
                    onChange={(e) => setM34GuessedLetter(e.target.value)}
                    className="w-full bg-slate-800 text-white text-xs p-1.5 rounded-lg border border-rose-500/30"
                  >
                    {LETTER_RESTRICTIONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        Карта {c.letterOrNumber}: {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  disabled={m34TargetPlayer === null}
                  onClick={handleConfirmGuess}
                  className="flex-1 py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs shadow-sm transition-colors"
                >
                  Проверить догадку (Детонатор -1 при ошибке)
                </button>
                <button
                  onClick={handleWeakestLinkBlocked}
                  className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-300 font-bold text-xs border border-rose-500/30 transition-colors"
                >
                  Звено заблокировано (+2 детонатор)
                </button>
              </div>

              {m34GuessFeedback && (
                <div className="p-2 rounded-lg bg-black/60 text-[11px] font-semibold text-rose-200 border border-rose-500/20">
                  {m34GuessFeedback}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mission 34 Secret Peek Modal */}
        {m34SecretModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="p-4 rounded-2xl bg-slate-900 border-2 border-rose-500 shadow-2xl max-w-sm w-full space-y-3 text-white">
              <div className="flex items-center justify-between border-b border-rose-500/30 pb-2">
                <div className="flex items-center gap-2">
                  <EyeOff className="w-5 h-5 text-rose-400" />
                  <h3 className="font-black text-sm text-rose-200">
                    Секретные карты сапёров
                  </h3>
                </div>
                <button
                  onClick={() => {
                    setM34SecretModalOpen(false);
                    setM34ActivePlayerSecret(null);
                    setM34CardRevealed(false);
                  }}
                  className="text-slate-400 hover:text-white text-xs font-bold"
                >
                  Закрыть ✕
                </button>
              </div>

              {m34ActivePlayerSecret === null ? (
                <div className="space-y-2">
                  <div className="p-2.5 rounded-xl bg-purple-950/60 border border-purple-500/40 text-[11px] text-purple-200 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-purple-300">
                      💡 <span>Тайная раздача ролей (Миссия #34):</span>
                    </div>
                    <p className="text-[10.5px] text-slate-300 leading-snug">
                      Первый игрок ходит первым в раунде, но <strong>тайная карта «Капитан» (Слабое звено)</strong> раздаётся тайно случайному участнику. Первый игрок может оказаться обычным сапёром, а Слабым звеном — любой другой игрок!
                    </p>
                  </div>
                  <p className="text-xs text-slate-300">
                    Каждый сапёр тайно смотрит свои 2 карты (персонажа и ограничения). Передавайте телефон по очереди!
                  </p>
                  <div className="space-y-1.5 pt-1">
                    {gameState.players.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setM34ActivePlayerSecret(p.id);
                          setM34CardRevealed(false);
                        }}
                        className="w-full p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-rose-500/30 flex items-center justify-between text-left transition-all active:scale-98"
                      >
                        <span className="text-xs font-bold text-white flex items-center gap-2">
                          👤 {p.name}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-semibold">
                          Посмотреть тайно →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {(() => {
                    const p = gameState.players.find((pl) => pl.id === m34ActivePlayerSecret);
                    const secret = boxState.m34PlayerSecrets?.[m34ActivePlayerSecret];
                    const isCap = secret?.isCaptainCard ?? (m34ActivePlayerSecret === weakestPlayerId);
                    const card = secret?.restriction ?? weakestRestriction;

                    if (!m34CardRevealed) {
                      return (
                        <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/50 text-center space-y-3">
                          <div className="text-sm font-bold text-rose-200">
                            Передайте телефон игроку:
                          </div>
                          <div className="text-xl font-black text-white">
                            👤 {p?.name}
                          </div>
                          <p className="text-[11px] text-slate-300">
                            Остальные сапёры, не смотрите в экран!
                          </p>
                          <button
                            onClick={() => {
                              hapticTap();
                              setM34CardRevealed(true);
                            }}
                            className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-md transition-all active:scale-95"
                          >
                            👁️ Я — {p?.name}, открыть мои карты
                          </button>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-3">
                        <div className="p-3 rounded-xl bg-slate-950 border border-rose-500/40 space-y-2">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            1. Ваша карта персонажа:
                          </span>
                          {isCap ? (
                            <div className="p-2.5 rounded-lg bg-rose-600/30 border border-rose-500 text-rose-200 font-bold text-xs space-y-1">
                              <div className="text-sm font-black text-rose-300 flex items-center gap-1.5">
                                💀 ВЫ ПОЛУЧИЛИ КАРТУ «КАПИТАН» (СЛАБОЕ ЗВЕНО!)
                              </div>
                              <p className="text-[10px] text-slate-200">
                                Вне зависимости от того, кто ходит первым за столом, именно ВЫ вытянули карту «Капитан» и являетесь Слабым звеном! Только ВЫ обязаны соблюдать своё ограничение. Никому об этом не говорите! Если в свой ход вы не сможете действовать из-за ограничения, детонатор продвигается на 2 ячейки вперёд, а все карты сбрасываются!
                              </p>
                            </div>
                          ) : (
                            <div className="p-2.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-200 font-bold text-xs space-y-1">
                              <div className="text-sm font-black text-emerald-300 flex items-center gap-1.5">
                                🛡️ ВЫ ПОЛУЧИЛИ КАРТУ «САПЁР» (Обычный игрок)
                              </div>
                              <p className="text-[10px] text-slate-300">
                                Вы получили карту Сапёра (не Капитана). Вы играете как обычно. ИГНОРИРУЙТЕ карту ограничения ниже. Не выдавайте другим, что вы обычный сапёр!
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="p-3 rounded-xl bg-slate-950 border border-purple-500/40 space-y-1.5">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            2. Ваша карта ограничения:
                          </span>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-amber-300">
                              Карточка {card?.letterOrNumber}: {card?.title}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-slate-200 bg-black/40 p-2 rounded border border-purple-500/20">
                            {card?.rule}
                          </p>
                          <p className="text-[10px] text-amber-300/90">
                            📌 Запомните или запишите на листочке своё ограничение!
                          </p>
                        </div>

                        <button
                          onClick={() => {
                            setM34ActivePlayerSecret(null);
                            setM34CardRevealed(false);
                          }}
                          className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-white/10 active:scale-95 transition-all"
                        >
                          Скрыть и передать следующему игроку
                        </button>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 35: No Ties, Only Wires (Никаких связей, только провода)
  // ----------------------------------------------------
  if (missionId === 35) {
    const yellowCuts = gameState.yellowCuts;
    const isUnlocked = yellowCuts >= 4;

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-cyan-950 via-slate-900 to-slate-900 text-white border-2 border-cyan-500/50 shadow-md space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-cyan-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              [X]
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-cyan-300 uppercase tracking-wide">
                  Никаких связей, только провода (Миссия #35)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40">
                  Одинокий провод
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Крайние правые синие провода [X] намертво заблокированы до среза 4 жёлтых!
              </p>
            </div>
          </div>
          <span
            className={`text-xs px-2.5 py-1 rounded-full font-black flex items-center gap-1 border ${
              isUnlocked
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
            }`}
          >
            {isUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            Жёлтые: {yellowCuts}/4
          </span>
        </div>

        <div
          className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            isUnlocked
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
              : 'bg-amber-950/40 border-amber-500/40 text-amber-200'
          }`}
        >
          {isUnlocked ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Все 4 жёлтых провода перерезаны! Теперь провода [X] можно перерезать обычным действием (снаряжение по-прежнему запрещено).
              </span>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Провода [X] заблокированы! Их запрещено резать и применять к ним снаряжение, пока не будут перерезаны все 4 жёлтых провода.
              </span>
            </>
          )}
        </div>

        <div className="p-2 rounded-xl bg-black/40 border border-cyan-500/30 text-[10px] text-slate-300 space-y-0.5">
          <p>
            • Провода, отмеченные маркером [X], игнорируют любое снаряжение (включая личное, Супер-детектор #5 и Общий радар #8).
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 36: Panic Under the Palms (Паника под пальмами)
  // ----------------------------------------------------
  if (missionId === 36) {
    const seq = gameState.sequenceState;
    const isReverse = seq?.direction === 'reverse';

    const handleToggleSequenceEdge = () => {
      hapticTap();
      playClickSound();
      if (!seq) return;
      const nextDir = isReverse ? 'forward' : 'reverse';
      onUpdateGameState({
        sequenceState: {
          ...seq,
          direction: nextDir,
        },
      });
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-teal-950 via-slate-900 to-slate-900 text-white border-2 border-teal-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              🏝️
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-teal-300 uppercase tracking-wide">
                  Паника под пальмами (Миссия #36)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-teal-500/20 text-teal-300 font-bold border border-teal-500/40">
                  Карта последовательности
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Цепочка из 5 чисел отображается вверху экрана! Карта А указывает стрелкой на ряд.
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 font-black border border-amber-500/40">
            {isReverse ? '← Стрелка справа (Д → А)' : 'Стрелка слева (А → Д) →'}
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-black/40 border border-teal-500/30 flex items-center justify-between gap-2">
          <div className="text-xs text-slate-200">
            <span className="font-bold text-teal-300 block">Позиция карты последовательности:</span>
            <span className="text-[11px] text-slate-300">
              {isReverse
                ? 'Лежит на правом краю (числа режутся справа налево)'
                : 'Лежит на левом краю (числа режутся слева направо)'}
            </span>
          </div>
          <button
            onClick={handleToggleSequenceEdge}
            className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 shrink-0 active:scale-95 transition-all"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Переложить на {isReverse ? 'левый' : 'правый'} край</span>
          </button>
        </div>

        <div className="p-2 rounded-xl bg-black/40 border border-teal-500/30 text-[10px] text-slate-300 space-y-1">
          <p>
            • <strong>Правило:</strong> Числа с тем же значением, что на открытых картах, режутся строго в порядке стрелки карты последовательности (вверху экрана).
          </p>
          <p>
            • Когда перерезаны 2 провода ближайшего к стрелке числа, карта снимается со стола. Капитан может (не советуясь) оставить карту последовательности на том же месте или переложить на другой край ряда.
          </p>
          <p className="text-teal-300/90">
            • Провода со значениями, не указанными на открытых картах ряда, можно резать в любой момент!
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 37: Joker! (Джокер!)
  // ----------------------------------------------------
  if (missionId === 37) {
    const active = boxState.activeJokerRestriction;
    const deck = boxState.jokerDeck || [];
    const discard = boxState.jokerDiscardPile || [];
    const passCount = boxState.consecutivePassCount || 0;

    const handleDrawNextCard = () => {
      hapticTap();
      playClickSound();
      if (deck.length === 0) return;

      const newDeck = [...deck];
      const nextCard = newDeck.shift() || null;
      const newDiscard = active ? [...discard, active] : discard;

      updateBoxState({
        activeJokerRestriction: nextCard,
        jokerDeck: newDeck,
        jokerDiscardPile: newDiscard,
        consecutivePassCount: 0,
      });
    };

    const handlePass = () => {
      hapticTap();
      playClickSound();
      const newPasses = passCount + 1;
      if (newPasses >= gameState.playerCount) {
        // Whole round passed! Detonator moves +1 forward and card is replaced
        playWarningAlarmSound();
        hapticAlarm();
        const nextPos = Math.max(0, gameState.detonatorPosition - 1);
        onSetDetonator(nextPos);
        showToast(
          `Все сапёры пропустили ход подряд за полный раунд! Детонатор смещается на 1 ячейку вперёд (осталось: ${nextPos}), открывается новая карта ограничения!`
        );
        handleDrawNextCard();
        if (nextPos === 0) {
          onTriggerDefeat('Взрыв бомбы: команда не смогла совершить ни одного действия за раунд!');
        }
      } else {
        updateBoxState({ consecutivePassCount: newPasses });
      }
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-violet-950 via-slate-900 to-slate-900 text-white border-2 border-violet-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-violet-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              <Skull className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-violet-300 uppercase tracking-wide">
                  Джокер! (Миссия #37)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-violet-500/20 text-violet-300 font-bold border border-violet-500/40">
                  Смена каждые 4 провода
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Каждый раз, когда перерезаны 4 одинаковых провода — ограничение меняется!
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-violet-300 bg-violet-500/10 px-2 py-0.5 rounded-lg border border-violet-500/20">
            В колоде: {deck.length}
          </span>
        </div>

        {/* Active Restriction */}
        {active ? (
          <div className="p-3 rounded-xl bg-violet-950/60 border-2 border-violet-400 shadow-inner space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-violet-200 uppercase tracking-wide flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-violet-400" /> Активное ограничение #{active.letterOrNumber}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/30 text-white font-bold border border-violet-400/40">
                {active.title}
              </span>
            </div>
            <p className="text-xs font-bold text-white bg-black/40 p-2 rounded-lg border border-violet-500/30">
              {active.rule}
            </p>
            <p className="text-[10px] text-slate-300">{active.description}</p>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-center">
            <p className="text-xs font-bold text-emerald-300">🎉 Ограничений больше нет!</p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDrawNextCard}
            className="flex-1 py-2 px-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-98 transition-transform"
          >
            <RefreshCw className="w-3.5 h-3.5" /> 4 одинаковых провода перерезаны → Новая карта
          </button>
          <button
            onClick={handlePass}
            className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-violet-200 font-bold text-xs border border-violet-500/30 active:scale-98 transition-transform"
          >
            Пропуск ({passCount}/{gameState.playerCount})
          </button>
        </div>

        <div className="p-2 rounded-xl bg-black/40 border border-violet-500/30 text-[10px] text-slate-300 space-y-0.5">
          <p>
            • Всякий раз, как перерезаны 4 одинаковых провода, открытая карта заменяется на следующую.
          </p>
          <p>
            • Если все игроки пропускают ход за раунд: детонатор +1 ячейка вперёд, ограничение заменяется.
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 38: Untying the Knot (Узелок завяжется...)
  // ----------------------------------------------------
  if (missionId === 38) {
    const captain = gameState.players.find((p) => p.isCaptain);
    const reversedWires = captain?.stands.flatMap((s) => s.wires.filter((w) => w.isFacingAway)) || [];

    const handleTeammateStuck = () => {
      hapticAlarm();
      playWarningAlarmSound();
      const nextPos = Math.max(0, gameState.detonatorPosition - 1);
      onSetDetonator(nextPos);
      showToast(
        `Напарник не имеет других ходов, кроме перевёрнутого провода капитана! Пропуск хода: детонатор продвигается на 1 ячейку вперёд (осталось: ${nextPos}).`
      );
      if (nextPos === 0) {
        onTriggerDefeat('Взрыв бомбы: сапёр не имел ходов из-за перевёрнутого провода!');
      }
    };

    const handleConfirmCaptainCut = () => {
      if (reversedWires.length === 0) return;
      const targetWire = reversedWires[0];

      if (m38CaptainCutInput === targetWire.value) {
        // Success!
        playVictorySound();
        hapticWireCut();
        setM38CaptainCutModalOpen(false);

        // Update wire to not facing away and mark wire cut
        const updatedPlayers = gameState.players.map((p) => {
          if (!p.isCaptain) return p;
          return {
            ...p,
            stands: p.stands.map((s) => ({
              ...s,
              wires: s.wires.map((w) =>
                w.id === targetWire.id ? { ...w, isFacingAway: false } : w
              ),
            })),
          };
        });

        const nextBlueCuts = {
          ...gameState.blueCuts,
          [targetWire.value]: (gameState.blueCuts[targetWire.value] || 0) + 1,
        };

        updateBoxState({ captainInvertedWireCut: true });
        onUpdateGameState({ players: updatedPlayers, blueCuts: nextBlueCuts });
        showToast(`🎯 ВЕРНО! Капитан успешно перерезал коварный провод #${targetWire.value}!`);
      } else {
        // Explode!
        playExplosionSound();
        hapticAlarm();
        setM38CaptainCutModalOpen(false);
        onTriggerDefeat(`Взрыв бомбы! Капитан назвал число #${m38CaptainCutInput}, а перевёрнутый провод был #${targetWire.value}!`);
      }
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-blue-950 via-slate-900 to-slate-900 text-white border-2 border-blue-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              🔄
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-blue-300 uppercase tracking-wide">
                  Узелок завяжется... (Миссия #38)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-500/20 text-blue-300 font-bold border border-blue-500/40">
                  Коварный провод
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Один случайный провод капитана поставлен рубашкой к нему (видят только напарники)!
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons for Teammates & Captain */}
        <div className="space-y-2">
          <button
            onClick={() => setM38PartnerModalOpen(true)}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-blue-700 to-cyan-700 hover:from-blue-600 hover:to-cyan-600 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md active:scale-98 transition-transform"
          >
            <Eye className="w-4 h-4" />
            <span>👁️ Показать перевёрнутый провод капитана (Только для напарников!)</span>
          </button>

          {reversedWires.length > 0 && (
            <button
              onClick={() => {
                setM38CaptainCutInput(1);
                setM38CaptainCutModalOpen(true);
              }}
              className="w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-98 transition-transform"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>✂️ Капитан режет свой перевёрнутый провод (Взрыв при ошибке!)</span>
            </button>
          )}

          <button
            onClick={handleTeammateStuck}
            className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-200 font-bold text-xs border border-blue-500/30 active:scale-98 transition-transform"
          >
            Напарник не имеет ходов кроме перевёрнутого провода (+1 к детонатору)
          </button>
        </div>

        <div className="p-2 rounded-xl bg-black/40 border border-blue-500/30 text-[10px] text-slate-300 space-y-1">
          <p>
            • <strong>Правило:</strong> Капитан должен сам перерезать перевёрнутый провод обычным действием. Если действие неудачно, бомба взрывается!
          </p>
          <p>
            • Другие игроки не могут перерезать перевёрнутый провод капитана. На него нельзя применять снаряжение.
          </p>
          <p className="text-blue-300/90">
            • <em>FAQ:</em> Если перевёрнутый провод красный, капитан должен вычислить его в ходе игры и раскрыть в тот момент, когда на подставках останутся только красные провода.
          </p>
        </div>

        {/* Modal: Partner Secret Inspection of Captain's Wire */}
        {m38PartnerModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
            <div className="p-4 rounded-2xl bg-slate-900 border-2 border-blue-400 shadow-2xl max-w-sm w-full space-y-3 text-white">
              <div className="flex items-center justify-between border-b border-blue-500/30 pb-2">
                <div className="flex items-center gap-2">
                  <Eye className="w-5 h-5 text-blue-400" />
                  <h3 className="font-black text-sm text-blue-200">
                    Перевёрнутый провод капитана
                  </h3>
                </div>
                <button
                  onClick={() => setM38PartnerModalOpen(false)}
                  className="text-slate-400 hover:text-white text-xs font-bold"
                >
                  Закрыть ✕
                </button>
              </div>

              <div className="p-3 rounded-xl bg-blue-950/60 border border-blue-500/40 text-center space-y-2">
                <div className="text-xs font-bold text-amber-300 uppercase tracking-wide">
                  🤫 Капитан, отвернись!
                </div>
                <p className="text-[11px] text-slate-300">
                  Этот экран видят ТОЛЬКО напарники:
                </p>

                {reversedWires.length > 0 ? (
                  <div className="space-y-2 py-2">
                    {reversedWires.map((w) => (
                      <div
                        key={w.id}
                        className="p-3 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-black text-center shadow-lg border border-blue-300"
                      >
                        <span className="text-[10px] text-blue-200 block uppercase font-bold">
                          {w.type === 'blue' ? 'Синий провод' : w.type === 'red' ? 'Красный провод' : 'Жёлтый провод'}
                        </span>
                        <span className="text-3xl block my-1">
                          #{w.value}
                        </span>
                        <span className="text-xs text-blue-100 font-mono">
                          (Дробное значение: {w.decimalValue})
                        </span>
                      </div>
                    ))}
                    <p className="text-[10px] text-slate-300">
                      Капитан не знает это число и должен сам его вычислить в ходе игры!
                    </p>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-emerald-950/40 text-emerald-300 text-xs font-bold">
                    🎉 Перевёрнутый провод уже перерезан!
                  </div>
                )}
              </div>

              <button
                onClick={() => setM38PartnerModalOpen(false)}
                className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-white/10 active:scale-95 transition-all"
              >
                Понятно (Скрыть экран)
              </button>
            </div>
          </div>
        )}

        {/* Modal: Captain Cut Attempt */}
        {m38CaptainCutModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
            <div className="p-4 rounded-2xl bg-slate-900 border-2 border-amber-500 shadow-2xl max-w-sm w-full space-y-3 text-white">
              <div className="flex items-center justify-between border-b border-amber-500/30 pb-2">
                <div className="flex items-center gap-2">
                  <Scissors className="w-5 h-5 text-amber-400" />
                  <h3 className="font-black text-sm text-amber-200">
                    Капитан режет перевёрнутый провод
                  </h3>
                </div>
                <button
                  onClick={() => setM38CaptainCutModalOpen(false)}
                  className="text-slate-400 hover:text-white text-xs font-bold"
                >
                  Отмена ✕
                </button>
              </div>

              <div className="space-y-3">
                <p className="text-xs text-slate-300">
                  Капитан, назовите число, которое вы хотите перерезать на своём перевёрнутом проводе:
                </p>

                <div className="grid grid-cols-4 gap-1.5">
                  {Array.from({ length: gameState.mission.blueMax || 12 }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      onClick={() => setM38CaptainCutInput(num)}
                      className={`h-10 rounded-xl font-black text-sm flex items-center justify-center border transition-all ${
                        m38CaptainCutInput === num
                          ? 'bg-amber-500 text-slate-950 border-amber-400 scale-105 shadow-md'
                          : 'bg-slate-800 text-white border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>

                <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-[10px] text-rose-300 font-semibold">
                  ⚠️ <strong>Внимание:</strong> если названное число не совпадёт со значением перевёрнутого провода, бомба немедленно взрывается!
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={handleConfirmCaptainCut}
                    className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md transition-all active:scale-95"
                  >
                    Резать провод #{m38CaptainCutInput}
                  </button>
                  <button
                    onClick={() => setM38CaptainCutModalOpen(false)}
                    className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-white/10"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 39: Access Code (Код доступа)
  // ----------------------------------------------------
  if (missionId === 39) {
    const target = boxState.m39TargetNumber || 7;
    const isSpecialDone = boxState.m39SpecialActionDone || false;
    const discarded = boxState.m39DiscardedCardsCount || 0;

    const handleExecuteSpecialAction = () => {
      hapticTap();
      playVictorySound();

      // Cut all 4 wires of this number
      const updatedBlue = { ...gameState.blueCuts, [target]: 4 };

      // Deal remaining cards to players clockwise starting with captain
      const allNums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((n) => n !== target);
      // Fisher yates shuffle
      for (let i = allNums.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [allNums[i], allNums[j]] = [allNums[j], allNums[i]];
      }

      const dealtMap: { [pid: number]: number } = {};
      gameState.players.forEach((p, idx) => {
        dealtMap[p.id] = allNums[idx % allNums.length];
      });

      updateBoxState({
        m39SpecialActionDone: true,
        m39DealtMarkers: dealtMap,
      });
      onUpdateGameState({ blueCuts: updatedBlue });
      setM39DealPlayerIndex(0);
      setM39DealRevealed(false);
      setM39DealModalOpen(true);
    };

    const handleDiscardRoundCard = () => {
      hapticTap();
      playClickSound();
      updateBoxState({ m39DiscardedCardsCount: discarded + 1 });
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-900 text-white border-2 border-emerald-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              <Zap className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-emerald-300 uppercase tracking-wide">
                  4 благородных провода (Миссия #39)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">
                  Особое действие
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Все 4 провода со значением [{target}] должны быть перерезаны одновременно особым действием!
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-black border border-emerald-500/40">
            Число: {target}
          </span>
        </div>

        {/* Status card */}
        <div className="p-3 rounded-xl bg-black/50 border border-emerald-500/30 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-emerald-200">Открытая карта с числом:</div>
            <div className="text-2xl font-black text-white mt-0.5">[{target}]</div>
          </div>
          <div className="text-right">
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-bold border ${
                isSpecialDone
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              }`}
            >
              {isSpecialDone ? 'Особое действие выполнено' : 'Ожидает выполнения'}
            </span>
            <div className="text-[10px] text-slate-400 mt-1">Сброшено карт раундов: {discarded}</div>
          </div>
        </div>

        {/* Action Controls */}
        {!isSpecialDone ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExecuteSpecialAction}
              className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-98 transition-transform"
            >
              <Scissors className="w-3.5 h-3.5" /> Выполнить особое действие: перерезать все 4 провода [{target}]
            </button>
            <button
              onClick={handleDiscardRoundCard}
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-white/10 active:scale-98 transition-transform"
            >
              Конец раунда: сбросить 1 карту ({discarded})
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 flex items-center justify-between">
              <span>✨ Все 4 провода [{target}] перерезаны! Карты с числами розданы.</span>
              <button
                onClick={() => {
                  setM39DealPlayerIndex(0);
                  setM39DealRevealed(false);
                  setM39DealModalOpen(true);
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] shadow-xs"
              >
                Повторить раздачу карт
              </button>
            </div>
          </div>
        )}

        <div className="p-2 rounded-xl bg-black/40 border border-emerald-500/30 text-[10px] text-slate-300 space-y-0.5">
          <p>
            • <strong>Особое действие:</strong> указать и перерезать все 4 провода со значением [{target}] без использования личного снаряжения (при ошибке — взрыв).
          </p>
          <p>
            • В конце каждого раунда перед ходом капитана сбрасывайте по 1 карте с числом, пока не выполните особое действие.
          </p>
          <p className="text-emerald-300/90">
            • <em>Правило раздачи:</em> как только действие выполнено, игроки получают оставшиеся карты по очереди по часовой стрелке, начиная с первого игрока, и кладут маркеры информации.
          </p>
        </div>

        {/* Modal: Secret Pass-and-Play Deal of Remaining Number Cards */}
        {m39DealModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
            <div className="p-5 rounded-3xl bg-slate-900 border-2 border-emerald-500 shadow-2xl max-w-sm w-full space-y-4 text-white">
              <div className="flex items-center justify-between border-b border-emerald-500/30 pb-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-400" />
                  <div>
                    <h3 className="font-black text-sm text-emerald-200">
                      Тайная раздача карт с числами
                    </h3>
                    <span className="text-[10px] text-slate-400">
                      Игрок {m39DealPlayerIndex + 1} из {gameState.players.length} (по часовой стрелке)
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setM39DealModalOpen(false)}
                  className="text-slate-400 hover:text-white text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              {(() => {
                const currentPlayer = gameState.players[m39DealPlayerIndex] || gameState.players[0];
                const dealtNum = boxState.m39DealtMarkers?.[currentPlayer.id] ?? 8;
                const isLast = m39DealPlayerIndex === gameState.players.length - 1;

                if (!m39DealRevealed) {
                  return (
                    <div className="p-5 rounded-2xl bg-emerald-950/60 border border-emerald-500/50 text-center space-y-3.5">
                      <div className="w-12 h-12 mx-auto rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center">
                        <Lock className="w-6 h-6 animate-pulse" />
                      </div>
                      <div className="space-y-1">
                        <span className="text-xs font-semibold text-emerald-300">
                          Передайте устройство игроку:
                        </span>
                        <div className="text-xl font-black text-white flex items-center justify-center gap-1.5">
                          👤 {currentPlayer.name}
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-300 max-w-xs mx-auto leading-relaxed">
                        Никто, кроме вас, не должен видеть вытянутую карту с числом. Убедитесь, что экран скрыт от других сапёров!
                      </p>
                      <button
                        onClick={() => {
                          hapticTap();
                          playClickSound();
                          setM39DealRevealed(true);
                        }}
                        className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md active:scale-95 transition-all"
                      >
                        👁️ Я — {currentPlayer.name}, посмотреть мою карту
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/40 text-center space-y-2.5">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                        Ваша полученная карта из колоды:
                      </span>
                      <div className="inline-block px-5 py-3 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-slate-950 font-black text-3xl shadow-lg border-2 border-emerald-300">
                        № {dealtNum}
                      </div>
                      <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-[11px] text-emerald-200 text-left space-y-1">
                        <div className="font-bold flex items-center gap-1 text-emerald-300">
                          👉 Инструкция:
                        </div>
                        <p className="leading-snug text-slate-300">
                          Положите маркер информации <strong>#{dealtNum}</strong> перед проводом #{dealtNum} на своей подставке (или рядом, если у вас нет такого провода).
                        </p>
                        <p className="text-[10px] text-amber-300/90 leading-tight">
                          Если все маркеры #{dealtNum} уже разобраны на поле — проигнорируйте эту карту.
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        hapticTap();
                        playClickSound();
                        if (isLast) {
                          setM39DealModalOpen(false);
                        } else {
                          setM39DealRevealed(false);
                          setM39DealPlayerIndex((prev) => prev + 1);
                        }
                      }}
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-md active:scale-95 transition-all flex items-center justify-center gap-2"
                    >
                      {isLast ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Все сапёры получили карты (Завершить)</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          <span>
                            Скрыть и передать игроку {gameState.players[m39DealPlayerIndex + 1]?.name} →
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 40: Die Hard (Крепкий орешек - Накатоми Плаза)
  // ----------------------------------------------------
  if (missionId === 40) {
    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950 via-slate-900 to-slate-900 text-white border-2 border-amber-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              🏢
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-amber-300 uppercase tracking-wide">
                  Крепкий орешек (Миссия #40)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40">
                  Накатоми Плаза
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Замена маркеров информации по чётности позиций сапёров!
              </p>
            </div>
          </div>
        </div>

        {/* Players Token Rules Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {gameState.players.map((p, idx) => {
            const playerNum = idx + 1;
            const isOdd = playerNum % 2 !== 0;

            return (
              <div
                key={p.id}
                className={`p-2.5 rounded-xl border ${
                  isOdd ? 'bg-amber-950/40 border-amber-500/40' : 'bg-cyan-950/40 border-cyan-500/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-white">
                    {p.name} ({playerNum}-й сапёр)
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                      isOdd
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
                    }`}
                  >
                    {isOdd ? 'Нечётный' : 'Чётный'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-200">
                  {isOdd ? (
                    <span className="text-amber-200 font-semibold">
                      Маркеры количества: <strong>×1, ×2, ×3</strong> (число одинаковых проводов)
                    </span>
                  ) : (
                    <span className="text-cyan-200 font-semibold">
                      Маркеры чётности: <strong>ЧЁТ / НЕЧЕТ</strong>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-2 rounded-xl bg-black/40 border border-amber-500/30 text-[10px] text-slate-300 space-y-0.5">
          <p>
            • Капитан, 3-й и 5-й игроки показывают количество одинаковых проводов (×1, ×2, ×3), включая уже перерезанные.
          </p>
          <p>
            • 2-й и 4-й игроки используют маркеры чётный/нечётный.
          </p>
          <p>
            • ⚠️ Никакие маркеры нельзя класть перед красными проводами!
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 41: Bomba Latina (Бомба Латина - РАСТЯЖКИ)
  // ----------------------------------------------------
  if (missionId === 41) {
    const cutCount = gameState.yellowCuts;
    const required = gameState.totalYellowRequired || gameState.playerCount;
    const lastResult = boxState.lastTripwireResult;

    const handleGuessTripwire = (result: 'yellow' | 'blue' | 'red') => {
      hapticTap();

      if (result === 'yellow') {
        // Success! Yellow tripwire cut, detonator +1 back (towards start/safety)
        playVictorySound();
        const nextYellowCuts = cutCount + 1;
        const nextDetonator = Math.min(gameState.maxDetonator, gameState.detonatorPosition + 1);
        onSetDetonator(nextDetonator);
        onUpdateGameState({ yellowCuts: nextYellowCuts });
        updateBoxState({
          lastTripwireResult: {
            success: true,
            message: `🎯 Растяжка обезврежена! Детонатор отодвинут назад на 1 шаг (+1 жизнь)! Текущий детонатор: ${nextDetonator}.`,
          },
        });
      } else if (result === 'blue') {
        // Mistake: blue wire, place info marker, detonator -1 forward
        playWarningAlarmSound();
        hapticAlarm();
        const nextDetonator = Math.max(0, gameState.detonatorPosition - 1);
        onSetDetonator(nextDetonator);
        updateBoxState({
          lastTripwireResult: {
            success: false,
            message: `❌ Ошибка (это синий провод)! Положите маркер информации. Детонатор продвигается на 1 ячейку вперёд (осталось: ${nextDetonator})!`,
          },
        });
        if (nextDetonator === 0) {
          onTriggerDefeat('Взрыв бомбы из-за ошибочного указания на растяжку!');
        }
      } else {
        // RED WIRE: Instant Explosion! (FAQ: Если провод красный — бомба взрывается!)
        playExplosionSound();
        onTriggerDefeat('Взрыв бомбы! Указанный провод оказался КРАСНЫМ (согласно FAQ миссии 41)!');
      }
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-yellow-950 via-slate-900 to-slate-900 text-white border-2 border-yellow-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-yellow-500 text-black flex items-center justify-center font-black text-xs shadow-sm">
              <Flame className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-yellow-300 uppercase tracking-wide">
                  Бомба Латина (Миссия #41)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-yellow-500/20 text-yellow-300 font-bold border border-yellow-500/40">
                  РАСТЯЖКИ
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Жёлтые провода — это опасные РАСТЯЖКИ! Режутся по одной специальным действием.
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-yellow-500/20 text-yellow-300 font-black border border-yellow-500/40">
            Растяжки: {cutCount} / {required}
          </span>
        </div>

        {/* Assigned Info Markers per Player */}
        <div className="p-2.5 rounded-xl bg-black/40 border border-yellow-500/30 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase text-yellow-300 tracking-wide">
              Стартовые маркеры информации (выданы случайно)
            </span>
            <span className="text-[10px] text-slate-400">
              Детонатор на ячейке 1
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {gameState.players.map((p) => {
              const isCap5 = gameState.playerCount === 5 && p.isCaptain;
              return (
                <div
                  key={p.id}
                  className="p-1.5 rounded-lg bg-slate-900/80 border border-white/10 flex flex-col gap-0.5 text-[11px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200 truncate">{p.name}</span>
                    {isCap5 && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 font-semibold">
                        Без растяжки
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-yellow-400 font-mono font-black flex items-center gap-1">
                    <span className="text-slate-400 font-normal">Маркер:</span>
                    {p.assignedInfoMarker !== undefined ? (
                      <span className="px-1.5 py-0.2 rounded bg-yellow-500/20 border border-yellow-500/40 text-yellow-300">
                        № {p.assignedInfoMarker}
                      </span>
                    ) : (
                      '—'
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[9.5px] text-slate-400 leading-tight">
            Каждый сапёр кладёт этот маркер перед проводом с указанным числом на своей подставке (или рядом, если такого нет).
          </p>
        </div>

        {/* Special Action Box */}
        <div className="p-3 rounded-xl bg-black/50 border border-yellow-500/30 space-y-2">
          <div className="text-xs font-bold text-yellow-200">
            ОСОБОЕ ДЕЙСТВИЕ: Указать на 1 РАСТЯЖКУ у напарника
          </div>
          <p className="text-[11px] text-slate-300">
            В свой ход выберите игрока и укажите на один его провод. Каков результат проверки?
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={() => handleGuessTripwire('yellow')}
              className="flex-1 py-2 px-3 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black font-black text-xs flex items-center justify-center gap-1 shadow-sm active:scale-98 transition-transform"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Угадано! (Растяжка, детонатор +1 назад)
            </button>
            <button
              onClick={() => handleGuessTripwire('blue')}
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-white/10 active:scale-98 transition-transform"
            >
              Мимо (Синий, детонатор -1 вперёд)
            </button>
            <button
              onClick={() => handleGuessTripwire('red')}
              className="py-2 px-3 rounded-xl bg-rose-950 hover:bg-rose-900 text-rose-300 font-bold text-xs border border-rose-500/40 active:scale-98 transition-transform"
            >
              Красный провод! (Взрыв!)
            </button>
          </div>

          {lastResult && (
            <div
              className={`p-2 rounded-lg text-[11px] font-semibold border ${
                lastResult.success
                  ? 'bg-emerald-950/50 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-950/50 text-rose-300 border-rose-500/30'
              }`}
            >
              {lastResult.message}
            </div>
          )}
        </div>

        <div className="p-2 rounded-xl bg-black/40 border border-yellow-500/30 text-[10px] text-slate-300 space-y-0.5">
          <p>
            • <strong>Успех:</strong> открывается только указанная растяжка, а детонатор отодвигается на 1 ячейку назад!
          </p>
          <p>
            • <strong>Ошибка (синий):</strong> положите маркер информации перед этим синим проводом и продвиньте детонатор на 1 ячейку вперёд.
          </p>
          <p>
            • <strong>Красный провод (FAQ):</strong> Если указанный провод красный — бомба взрывается немедленно!
          </p>
          <p className="text-amber-300/90 font-medium">
            • <strong>Пропуск хода:</strong> Если в начале своего хода у игрока остались только растяжка и красные провода — он пропускает ход.
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // Mission 42: What a Circus! (Это что за цирк #42)
  // ----------------------------------------------------
  if (missionId === 42) {
    const isMagicianUsed = boxState.m42MagicianUsed || false;

    const handleMagicianTrick = () => {
      hapticTap();
      playClickSound();
      updateBoxState({ m42MagicianUsed: true });
      showToast(
        '🎩 АБРАКАДАБРА! Активный фокусник выбрал пару одинаковых перерезанных проводов и восстановил их обратно на подставки! Провода снова целы!'
      );
    };

    return (
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-fuchsia-950 via-slate-900 to-slate-900 text-white border-2 border-fuchsia-500/50 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-fuchsia-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
              🎪
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-fuchsia-300 uppercase tracking-wide">
                  Это что за цирк (Миссия #42)
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-fuchsia-500/20 text-fuchsia-300 font-bold border border-fuchsia-500/40">
                  Аудиомиссия Джокера
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Финал Коробки 31–42! Включите аудиозапись 42.mp3 перед началом первого хода!
              </p>
            </div>
          </div>
        </div>

        {/* Special Joker Event: Magician */}
        <div className="p-3 rounded-xl bg-black/50 border border-fuchsia-500/30 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-fuchsia-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" /> Событие из аудио: Фокусник «Абракадабра»
            </span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                isMagicianUsed
                  ? 'bg-slate-800 text-slate-400 border-white/10'
                  : 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/30'
              }`}
            >
              {isMagicianUsed ? 'Использовано' : 'Готово к запуску'}
            </span>
          </div>
          <p className="text-[11px] text-slate-300">
            «Остальные игроки закрывают глаза, а фокусник выбирает любую пару перерезанных проводов с одинаковым значением и ставит их обратно на подставки. Магия! Скажи: Абракадабра!»
          </p>

          <button
            onClick={handleMagicianTrick}
            className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 hover:to-pink-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-98 transition-transform"
          >
            <Sparkles className="w-3.5 h-3.5" /> Выполнить трюк фокусника: «Абракадабра!»
          </button>
        </div>

        <div className="p-2 rounded-xl bg-black/40 border border-fuchsia-500/30 text-[10px] text-slate-300 space-y-0.5">
          <p>
            • Следуйте указаниям в аудиозаписи. Когда слышите клоунский гудок — остановитесь и слушайте!
          </p>
          <p>
            • Победа в этой миссии навсегда открывает коробку «Миссии 43–54»!
          </p>
        </div>
      </div>
    );
  }

  return null;
};

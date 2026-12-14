import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, RotateCw, Play, Clock } from 'lucide-react';
import { MissionData } from '../data/missionsData';
import { EQUIPMENT_CARDS } from '../data/equipmentData';
import { drawRandomEquipmentCards } from '../game/wireDeck';
import { AppLanguage } from '../types/game';
import { t } from '../utils/i18n';
import { hapticTap } from '../utils/haptics';
import { playClickSound, playEquipmentUnlockSound } from '../utils/audio';

interface EquipmentSetupScreenProps {
  mission: MissionData;
  language: AppLanguage;
  playerCount: number;
  onBack: () => void;
  onStartDeal: (chosenEquipmentIds: number[]) => void;
}

export const EquipmentSetupScreen: React.FC<EquipmentSetupScreenProps> = ({
  mission,
  language,
  playerCount,
  onBack,
  onStartDeal,
}) => {
  const isMission68 = mission.id === 68;
  const isMission15 = mission.id === 15;
  const drawCount = mission.id === 23 ? 7 : playerCount;
  const [m68IsCouple, setM68IsCouple] = useState(true);
  const [m68Years, setM68Years] = useState('5');
  const [m68ExtraCard, setM68ExtraCard] = useState(1);

  const computeM68Equipment = (isCouple: boolean, yearsStr: string, extraCard: number): number[] => {
    if (!isCouple) {
      return drawRandomEquipmentCards(mission.equipmentList, 1);
    }
    const yearsNum = Math.max(0, Math.min(99, parseInt(yearsStr || '0', 10) || 0));
    if (yearsNum === 0) return [extraCard];
    const tens = Math.floor(yearsNum / 10);
    const ones = yearsNum % 10;
    const cards: number[] = [];
    if (tens > 0) cards.push(tens);
    if (ones > 0 && ones !== tens) cards.push(ones);
    if (ones === 0 || ones === tens) {
      const fallback = cards.includes(extraCard)
        ? mission.equipmentList.find((id) => !cards.includes(id)) || extraCard
        : extraCard;
      cards.push(fallback);
    }
    return cards.sort((a, b) => a - b);
  };

  const [equipmentIds, setEquipmentIds] = useState<number[]>(() =>
    isMission68
      ? computeM68Equipment(true, '5', 1)
      : drawRandomEquipmentCards(mission.equipmentList, drawCount)
  );

  useEffect(() => {
    if (isMission68) {
      setEquipmentIds(computeM68Equipment(m68IsCouple, m68Years, m68ExtraCard));
    }
  }, [isMission68, m68IsCouple, m68Years, m68ExtraCard]);

  const handleReroll = () => {
    hapticTap();
    playEquipmentUnlockSound();
    if (isMission68) {
      setEquipmentIds(drawRandomEquipmentCards(mission.equipmentList, m68IsCouple ? 2 : 1));
    } else {
      setEquipmentIds(drawRandomEquipmentCards(mission.equipmentList, drawCount));
    }
  };

  const effectiveTimer =
    playerCount === 2 && (mission.id === 10 || mission.id === 30 || mission.id === 42)
      ? 12
      : mission.timerMinutes;

  return (
    <div className="h-full flex flex-col justify-between gap-3 overflow-hidden">
      {/* Top Step Bar */}
      <div className="shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              playClickSound();
              onBack();
            }}
            className="w-11 h-11 rounded-xl bg-white dark:bg-[#131A26] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label={t(language, 'back')}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <div className="text-[11px] font-mono font-bold text-amber-600 dark:text-amber-400">
              #{mission.id} · {t(language, 'stepEquipSub')}
            </div>
            <h1 className="font-display font-extrabold text-base sm:text-lg text-slate-900 dark:text-white truncate">
              {t(language, 'stepEquipTitle')}
            </h1>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={handleReroll}
          className="h-10 px-3 rounded-xl bg-white dark:bg-[#131A26] border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 shrink-0 hover:border-amber-500/60 transition-colors"
        >
          <RotateCw className="w-3.5 h-3.5 text-amber-500" />
          <span>{t(language, 'rerollEquip')}</span>
        </motion.button>
      </div>

      {/* Compact Wire Deck Strip */}
      <div className="shrink-0 px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800 flex items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-3">
          <span className="font-bold text-blue-600 dark:text-blue-400">
            {t(language, 'wiresBlue')} 1–{mission.blueMax}
          </span>
          {mission.yellowCount > 0 && (
            <span className="font-bold text-amber-600 dark:text-yellow-400">
              {t(language, 'wiresYellow')} {mission.yellowCount}
            </span>
          )}
          {mission.redCount > 0 && (
            <span className="font-bold text-rose-600 dark:text-rose-400">
              {t(language, 'wiresRed')} {mission.redCount}
            </span>
          )}
        </div>
        {effectiveTimer && (
          <span className="inline-flex items-center gap-1 font-bold text-slate-700 dark:text-slate-200">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            {effectiveTimer} {t(language, 'minutesShort')}
          </span>
        )}
      </div>

      {/* Mission 68 Couple Rule Controls */}
      {isMission68 && (
        <div className="shrink-0 p-3 rounded-2xl bg-pink-500/10 border border-pink-500/30 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setM68IsCouple(true);
              }}
              className={`h-9 rounded-xl text-xs font-bold border transition-colors ${
                m68IsCouple
                  ? 'bg-pink-600 text-white border-pink-400'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
              }`}
            >
              {language === 'ru' ? 'Пара' : 'Couple'}
            </button>
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setM68IsCouple(false);
              }}
              className={`h-9 rounded-xl text-xs font-bold border transition-colors ${
                !m68IsCouple
                  ? 'bg-pink-600 text-white border-pink-400'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
              }`}
            >
              {language === 'ru' ? 'Не пара (1 случ.)' : 'Not a couple (1)'}
            </button>
          </div>
          {m68IsCouple && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                max={99}
                value={m68Years}
                onChange={(e) => setM68Years(e.target.value)}
                placeholder={language === 'ru' ? 'Лет вместе' : 'Years together'}
                className="h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold text-slate-900 dark:text-white"
              />
              <select
                value={m68ExtraCard}
                onChange={(e) => setM68ExtraCard(Number(e.target.value))}
                className="h-9 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              >
                {EQUIPMENT_CARDS.filter((c) => !c.isAdvanced).map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.id} {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Drawn Equipment Cards Deck (bounded flex area) */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
        {equipmentIds.map((cardId, idx) => {
          const card = EQUIPMENT_CARDS.find((c) => c.id === cardId);
          if (!card) return null;

          if (isMission15) {
            return (
              <div
                key={`sealed-${idx}`}
                className="p-3 rounded-2xl bg-white dark:bg-[#131A26] border border-violet-500/30 flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-violet-600/20 border border-violet-500/40 text-violet-600 dark:text-violet-300 font-mono font-extrabold text-sm flex items-center justify-center shrink-0">
                  ?
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm text-slate-900 dark:text-white">
                    {language === 'ru' ? `Запечатанный ящик #${idx + 1}` : `Sealed Crate #${idx + 1}`}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                    {language === 'ru'
                      ? 'Вскрывается взакрытую после перерезания 4 проводов одного числа.'
                      : 'Revealed face-down after cutting all 4 wires of any number.'}
                  </p>
                </div>
              </div>
            );
          }

          return (
            <div
              key={card.id}
              className="p-3 rounded-2xl bg-white dark:bg-[#131A26] border border-slate-200/90 dark:border-slate-800 flex items-start gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-mono font-extrabold text-sm flex items-center justify-center shrink-0">
                #{card.id}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                    {card.title}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                    {card.timing}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug mt-0.5 line-clamp-2">
                  {card.effect}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Pinned CTA */}
      <div className="shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            hapticTap();
            playClickSound();
            onStartDeal(equipmentIds);
          }}
          className="w-full h-13 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-extrabold text-sm sm:text-base shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-colors"
        >
          <Play className="w-4 h-4 fill-slate-950" />
          <span>{t(language, 'beginDealBtn')}</span>
        </motion.button>
      </div>
    </div>
  );
};

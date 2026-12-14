import React, { useState } from 'react';
import { X, BookOpen, Wrench, ShieldAlert, Sparkles, CheckCircle2, Target, FileText, HelpCircle } from 'lucide-react';
import { EQUIPMENT_CARDS } from '../data/equipmentData';
import generalRulesData from '../data/generalRulesText.json';
import faqData from '../data/faqData.json';
import { hapticTap } from '../utils/haptics';
import { playClickSound } from '../utils/audio';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'basics' | 'equipment' | 'special' | 'official' | 'faq'>('basics');

  if (!isOpen) return null;

  const handleClose = () => {
    hapticTap();
    playClickSound();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Памятка правил сапёра
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Настольная игра «Bomb Busters» («Это бомба!»)
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Закрыть правила"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 px-5 pt-2 gap-2 bg-slate-50/50 dark:bg-slate-900/30 overflow-x-auto">
          <button
            onClick={() => {
              hapticTap();
              setActiveTab('basics');
            }}
            className={`pb-2 px-3 text-xs font-bold border-b-2 transition-colors shrink-0 ${
              activeTab === 'basics'
                ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Базовые правила
          </button>
          <button
            onClick={() => {
              hapticTap();
              setActiveTab('equipment');
            }}
            className={`pb-2 px-3 text-xs font-bold border-b-2 transition-colors shrink-0 ${
              activeTab === 'equipment'
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Снаряжение (1–12)
          </button>
          <button
            onClick={() => {
              hapticTap();
              setActiveTab('special');
            }}
            className={`pb-2 px-3 text-xs font-bold border-b-2 transition-colors shrink-0 ${
              activeTab === 'special'
                ? 'border-rose-500 text-rose-600 dark:text-rose-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Особые провода
          </button>
          <button
            onClick={() => {
              hapticTap();
              setActiveTab('official');
            }}
            className={`pb-2 px-3 text-xs font-bold border-b-2 transition-colors shrink-0 ${
              activeTab === 'official'
                ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Официальные правила
          </button>
          <button
            onClick={() => {
              hapticTap();
              setActiveTab('faq');
            }}
            className={`pb-2 px-3 text-xs font-bold border-b-2 transition-colors shrink-0 ${
              activeTab === 'faq'
                ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Официальный FAQ и пояснения
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm leading-relaxed">
          {activeTab === 'basics' && (
            <>
              {/* Goal */}
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <h3 className="font-bold text-amber-600 dark:text-amber-400 mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Цель игры
                </h3>
                <p className="text-slate-600 dark:text-slate-300">
                  Вместе обезвредить бомбу, перерезав все нужные синие и жёлтые провода.
                  Бомба взорвётся, если перерезать красный провод или если стрелка детонатора дойдёт до конца (ячейка с черепом)!
                </p>
              </div>

              {/* Turn Actions */}
              <div className="space-y-3">
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  В свой ход выберите 1 из 3 действий:
                </h3>

                {/* Pair cut */}
                <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <h4 className="font-bold text-indigo-600 dark:text-indigo-400 mb-1">
                    1. Работа в паре
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300 mb-2">
                    Назовите значение провода, которое <strong>есть на вашей собственной подставке</strong>, и укажите на 1 провод на подставке напарника.
                  </p>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc list-inside pl-1">
                    <li>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Успех:</span> оба провода (ваш и напарника) считаются перерезанными и выкладываются перед подставками.
                    </li>
                    <li>
                      <span className="text-amber-600 dark:text-amber-400 font-semibold">Ошибка (синий/жёлтый):</span> детонатор сдвигается на 1 ячейку (уменьшая оставшиеся попытки, когда достигнет 0 — взрыв!). Напарник ставит перед этим проводом маркер информации.
                    </li>
                    <li>
                      <span className="text-rose-600 dark:text-rose-400 font-semibold">Красный провод:</span> БОМБА ВЗРЫВАЕТСЯ МГНОВЕННО! Миссия провалена.
                    </li>
                  </ul>
                </div>

                {/* Solo cut */}
                <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <h4 className="font-bold text-sky-600 dark:text-sky-400 mb-1">
                    2. Работа в одиночку
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300">
                    Активный игрок может перерезать 2 или 4 одинаковых провода в своей руке, <strong>при условии, что это единственные провода с таким значением, оставшиеся в игре</strong> (либо все 4 провода сразу, либо 2 оставшихся, когда 2 других уже перерезаны).
                  </p>
                </div>

                {/* Reveal reds */}
                <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <h4 className="font-bold text-rose-600 dark:text-rose-400 mb-1">
                    3. Раскрыть красные провода
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300">
                    Это действие доступно, если в руке активного игрока неперерезанными остались <strong>только красные провода</strong>. Раскройте их — бомба не взрывается!
                  </p>
                </div>
              </div>

              {/* End of game */}
              <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <h3 className="font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  Конец игры
                </h3>
                <p className="text-slate-600 dark:text-slate-300">
                  <strong>Победа:</strong> все подставки для проводов пусты (все синие и жёлтые провода перерезаны)!<br />
                  <strong>Поражение:</strong> перерезан красный провод или детонатор опустился до 0 (ячейка с черепом 💀).
                </p>
              </div>
            </>
          )}

          {activeTab === 'equipment' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-950 dark:text-indigo-200 space-y-2 text-xs">
                <h4 className="font-black text-sm text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4" />
                  Правила использования карт снаряжения
                </h4>
                <ul className="space-y-1.5 list-disc list-inside text-slate-700 dark:text-slate-300">
                  <li>
                    <strong>Разблокировка (2 среза):</strong> карту снаряжения можно использовать, когда перерезаны <strong>2 провода со значением</strong>, указанным в верхнем левом углу карты. Сдвигайте карты снаряжения <strong>вверх</strong>, чтобы обозначить, что они доступны.
                  </li>
                  <li>
                    <strong>Однократное использование:</strong> каждую карту снаряжения можно использовать <strong>только 1 раз</strong> — переверните её рубашкой вверх после использования.
                  </li>
                  <li>
                    <strong>Тайминг и очерёдность:</strong> на каждой карте указаны особенности её применения. Большинство карт может быть использовано <strong>любым игроком в любой момент партии</strong>, даже не в свой ход. Игрок может использовать несколько карт подряд!
                  </li>
                  <li className="text-amber-800 dark:text-amber-300 font-bold bg-amber-500/10 p-2 rounded-xl border border-amber-500/20 list-none">
                    🔥 <strong>ВАЖНО:</strong> Карту «Луч XY» (#10) можно сочетать с «Тройным датчиком» (#3), «Супер-датчиком» (#5) и «Двойным датчиком» персонажа (чтобы назвать и проверить сразу 2 значения среди нескольких проводов напарника!).
                  </li>
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {EQUIPMENT_CARDS.map((card) => (
                  <div
                    key={card.id}
                    className={`p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border space-y-1 ${
                      card.id === 10
                        ? 'border-amber-500/50 bg-amber-500/5 ring-1 ring-amber-500/30'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                        <Wrench className="w-3.5 h-3.5" />
                        #{card.id} «{card.title}»
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-semibold">
                        {card.timing}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {card.effect}
                    </p>
                    {card.id === 10 && (
                      <div className="text-[10px] font-bold text-amber-600 dark:text-amber-400 pt-1">
                        ⚡ Сочетается с Тройным, Супер и Двойным датчиками!
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'special' && (
            <div className="space-y-3">
              {/* Character Card */}
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <h4 className="font-bold text-amber-600 dark:text-amber-400 mb-1">
                  Личное снаряжение: «Двойной датчик»
                </h4>
                <p className="text-slate-600 dark:text-slate-300 mb-1.5">
                  Каждый игрок может использовать карту персонажа <strong>1 раз за миссию</strong>.
                </p>
                <p className="text-slate-600 dark:text-slate-300">
                  Во время действия «Работа в паре» назовите значение (кроме жёлтого) и укажите на <strong>ДВА провода</strong> на подставке напарника вместо одного!
                </p>
                <ul className="text-xs text-slate-600 dark:text-slate-300 list-disc list-inside mt-1.5 space-y-1">
                  <li>Если хотя бы 1 из 2 угадан — успех (перерезается 1 провод).</li>
                  <li>Если оба не угаданы — ошибка (+1 шаг детонатора, маркер информации).</li>
                  <li>Если один из двух красный — бомба НЕ взрывается, напарник ставит маркер перед вторым проводом!</li>
                </ul>
              </div>

              {/* Yellow Wires */}
              <div className="p-3.5 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
                <h4 className="font-bold text-yellow-700 dark:text-yellow-400 mb-1">
                  Жёлтые провода (от 1.1 до 11.1)
                </h4>
                <p className="text-slate-600 dark:text-slate-300">
                  Их десятичные значения нужны <strong>только для сортировки на подставке</strong> (например, 3.1 стоит строго между 3 и 4).
                  После этого они все считаются одинаковыми — <strong>«ЖЁЛТЫЙ»</strong>.
                  Чтобы перерезать жёлтый провод, активный игрок должен иметь его на своей подставке и сказать напарнику: «Этот провод жёлтый».
                </p>
              </div>

              {/* Red Wires */}
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <h4 className="font-bold text-rose-600 dark:text-rose-400 mb-1 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" />
                  Красные провода (от 1.5 до 11.5)
                </h4>
                <p className="text-slate-600 dark:text-slate-300">
                  Смертельная ловушка профессора! Значения 1.5..11.5 нужны только для сортировки (например, 4.5 стоит строго между 4 и 5).
                  После этого у них нет значений, только <strong>КРАСНЫЙ</strong>.
                  Если перерезать красный провод по ошибке — бомба немедленно взрывается!
                </p>
              </div>

              {/* Mystery Candidate Pools & Deduction */}
              <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20">
                <h4 className="font-bold text-purple-600 dark:text-purple-400 mb-1 flex items-center gap-1.5">
                  <Target className="w-4 h-4" />
                  Кандидаты и дедукция (Пул фишек на планшете)
                </h4>
                <p className="text-slate-600 dark:text-slate-300 mb-1.5">
                  В ряде миссий правила задают <strong>пул возможных цветных проводов</strong>, но игрокам раздаётся лишь часть из них (например, 1 красный из 2 кандидатов в пуле, или 2 жёлтых из 3).
                </p>
                <p className="text-slate-600 dark:text-slate-300">
                  На схеме бомбы отмечены все возможные позиции между числами. По ходу партии команда вычисляет, какой из проводов реально находится на подставках у сапёров, а какой остался в коробке!
                </p>
              </div>

              {/* Stands */}
              <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">
                  Подставки для проводов (1 или 2)
                </h4>
                <p className="text-slate-600 dark:text-slate-300">
                  При игре вдвоём у каждого сапёра по 2 подставки. При игре втроём 2 подставки у капитана.
                  <strong>Важно:</strong> каждая подставка сортируется независимо слева направо по возрастанию!
                </p>
              </div>
            </div>
          )}

          {activeTab === 'official' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-500" />
                  <div>
                    <h3 className="font-bold text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm">
                      «ЭТО БОМБА!» — Официальные общие правила
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Полный текст книги правил настольной игры
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-[11px] sm:text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed font-sans select-text max-h-[55vh] overflow-y-auto">
                {generalRulesData.rules}
              </div>
            </div>
          )}

          {activeTab === 'faq' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-sky-500" />
                  <div>
                    <h3 className="font-bold text-sky-600 dark:text-sky-400 text-xs sm:text-sm">
                      Официальный FAQ и разъяснения правил
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Ответы авторов на частые вопросы по миссиям, снаряжению и ошибкам
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-[11px] sm:text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed font-sans select-text max-h-[55vh] overflow-y-auto">
                {faqData.rawText}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex justify-end">
          <button
            onClick={handleClose}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs sm:text-sm shadow-md transition-colors"
          >
            Понятно, к игре
          </button>
        </div>
      </div>
    </div>
  );
};

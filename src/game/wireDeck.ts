export type WireType = 'blue' | 'yellow' | 'red';

export interface Wire {
  id: string;
  type: WireType;
  value: number; // Used for strict ascending sorting
  displayValue: string; // "1".."12", or "ЖЁЛТЫЙ", "КРАСНЫЙ"
  decimalValue: string; // e.g. "3.1" or "5.5" (for verification / note checking)
  isOutOfOrder?: boolean; // Mission 20, 35: placed at far right with [X]
  isFacingAway?: boolean; // Mission 38: Captain's wire placed facing teammates (hidden from Captain)
  isTripwire?: boolean; // Mission 41: yellow wire dealt as individual tripwire
}

export interface PegMarker {
  id: string;
  type: 'yellow' | 'red';
  value: number;
  betweenLeft: number; // e.g. 2 for 2.1 or 2.5
  betweenRight: number; // e.g. 3 for 2.1 or 2.5
  decimalStr: string;
  isUnknownPool: boolean; // True if it's "1 of 2", "2 of 3" (marked with '?')
  poolCount: number; // Number of wires actually in the game (e.g. 1 in 1 of 2)
  poolTotal: number; // Total candidate pegs on the board (e.g. 2 in 1 of 2)
  isRealDealt: boolean; // True if this candidate was actually dealt to players!
  deductionStatus: 'unknown' | 'real' | 'eliminated'; // Player markable status
  isCut: boolean;
}

export interface PlayerStand {
  id: string;
  standName: string; // "Подставка 1" or "Подставка 2" or "Подставка"
  playerId: number;
  wires: Wire[];
}

export interface Player {
  id: number;
  name: string;
  isCaptain: boolean;
  hasUsedCharacterCard: boolean; // Двойной датчик или личное снаряжение
  dangerousNumber?: number; // Mission 29: secret dangerous number
  characterEquipmentId?: number; // Missions 31-42: 2, 3, 8, 10
  characterEquipmentName?: string; // Missions 31-42: "РАЦИЯ", "ТРОЙНОЙ ДАТЧИК", "ОБЩИЙ СКАНЕР", "ЛУЧ XY"
  assignedInfoMarker?: number; // Mission 41: random info marker dealt at start
  stands: PlayerStand[];
}

export interface DealtGameSetup {
  players: Player[];
  pegs: PegMarker[];
  totalBlueWires: number;
  totalYellowWires: number;
  totalRedWires: number;
  candidateYellowValues: string[];
  candidateRedValues: string[];
  hiddenYellowValues: string[];
  hiddenRedValues: string[];
  m43NanoWires?: Wire[];
  m54ReserveRedWires?: Wire[];
  m67StandRedMarkers?: { [standId: string]: number[] };
}

const ALL_YELLOW_DECIMALS = [1.1, 2.1, 3.1, 4.1, 5.1, 6.1, 7.1, 8.1, 9.1, 10.1, 11.1];
const ALL_RED_DECIMALS = [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5, 10.5, 11.5];

function shuffle<T>(array: T[], rng = Math.random): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function drawRandomEquipmentCards(
  pool: number[],
  playerCount: number,
  rng = Math.random
): number[] {
  if (!pool || pool.length === 0) return [];
  const shuffled = shuffle(pool, rng);
  const selected = shuffled.slice(0, Math.min(playerCount, shuffled.length));
  return selected.sort((a, b) => a - b);
}

export interface GenerateOptions {
  missionId: number;
  blueMax: number;
  yellowCount: number;
  yellowPool: number;
  redCount: number;
  redPool: number;
  playerCount: number;
  playerNames?: string[];
  duelRed?: number | null;
  duelYellow?: number | null;
  rng?: () => number;
}

export function generateGameSetup(options: GenerateOptions): DealtGameSetup {
  const {
    blueMax,
    playerCount,
    rng = Math.random,
  } = options;

  let yellowCount = options.yellowCount;
  let yellowPool = options.yellowPool;
  let redCount = options.redCount;
  let redPool = options.redPool;

  // Handle 2-player duel overrides
  if (playerCount === 2) {
    if (options.duelYellow !== null && options.duelYellow !== undefined) {
      yellowCount = options.duelYellow;
      yellowPool = Math.max(yellowCount, yellowPool);
    }
    if (options.duelRed !== null && options.duelRed !== undefined) {
      redCount = options.duelRed;
      redPool = Math.max(redCount, redPool);
    }
  }

  // Handle special mission cases
  if (options.missionId === 54) {
    // Mission 54: 11 red wires
    redCount = 11;
    redPool = 11;
  } else if (options.missionId === 67) {
    // Mission 67 (Канны): 2 red wires per stand dealt separately; NO red pegs on board
    redCount = 0;
    redPool = 0;
  }

  // 1. Generate Blue Wires (4 of each from 1 to blueMax)
  const deck: Wire[] = [];
  let wireCounter = 1;

  for (let val = 1; val <= blueMax; val++) {
    for (let c = 0; c < 4; c++) {
      deck.push({
        id: `blue-${val}-${c + 1}-${wireCounter++}`,
        type: 'blue',
        value: val,
        displayValue: String(val),
        decimalValue: String(val),
      });
    }
  }
  const totalBlueWires = deck.length;

  // 2. Yellow Wires selection
  const validYellowDecimals = ALL_YELLOW_DECIMALS.filter(
    (d) => d < blueMax
  );
  const shuffledYellowPool = shuffle(validYellowDecimals, rng);
  let selectedYellowPool = shuffledYellowPool.slice(0, Math.min(yellowPool, shuffledYellowPool.length));

  // From the pool, pick the actual yellow wires included in play
  const shuffledCandidates = shuffle(selectedYellowPool, rng);
  let actualYellow = shuffledCandidates.slice(0, Math.min(yellowCount, shuffledCandidates.length));
  let hiddenYellow = shuffledCandidates.slice(actualYellow.length);

  // Mission 46: 4 yellow wires are strictly [5.1, 6.1, 7.1, 8.1]
  if (options.missionId === 46) {
    selectedYellowPool = [5.1, 6.1, 7.1, 8.1];
    actualYellow = [5.1, 6.1, 7.1, 8.1];
    hiddenYellow = [];
  }

  // For Mission 41, 48 & 68: yellow wires are dealt separately to stands/players, NOT mixed in general deck
  if (options.missionId !== 41 && options.missionId !== 48 && options.missionId !== 68) {
    for (const yVal of actualYellow) {
      deck.push({
        id: `yellow-${yVal.toFixed(1)}-${wireCounter++}`,
        type: 'yellow',
        value: yVal,
        displayValue: 'ЖЁЛТЫЙ',
        decimalValue: yVal.toFixed(1),
      });
    }
  }

  // 3. Red Wires selection
  let actualRed: number[] = [];
  let hiddenRed: number[] = [];
  let selectedRedPool: number[] = [];
  let m54ReserveRedWires: Wire[] = [];

  if (options.missionId === 54) {
    // Mission 54: 11 red wires are kept in a reserve stack, NOT in the initial player deck!
    actualRed = [...ALL_RED_DECIMALS];
    selectedRedPool = [...ALL_RED_DECIMALS];
    m54ReserveRedWires = actualRed.map((rVal) => ({
      id: `red-reserve-${rVal.toFixed(1)}-${wireCounter++}`,
      type: 'red' as WireType,
      value: rVal,
      displayValue: 'КРАСНЫЙ',
      decimalValue: rVal.toFixed(1),
    }));
  } else if (redCount > 0 || redPool > 0) {
    const validRedDecimals = ALL_RED_DECIMALS.filter((d) => d < blueMax);
    const shuffledRedPool = shuffle(validRedDecimals, rng);
    selectedRedPool = shuffledRedPool.slice(0, Math.min(redPool, shuffledRedPool.length));

    const shuffledRedCandidates = shuffle(selectedRedPool, rng);
    actualRed = shuffledRedCandidates.slice(0, Math.min(redCount, shuffledRedCandidates.length));
    hiddenRed = shuffledRedCandidates.slice(actualRed.length);

    for (const rVal of actualRed) {
      deck.push({
        id: `red-${rVal.toFixed(1)}-${wireCounter++}`,
        type: 'red',
        value: rVal,
        displayValue: 'КРАСНЫЙ',
        decimalValue: rVal.toFixed(1),
      });
    }
  }

  // 4. Board Peg Markers
  const pegs: PegMarker[] = [];
  const isYellowUnknown = selectedYellowPool.length > actualYellow.length;
  for (const yVal of selectedYellowPool) {
    const left = Math.floor(yVal);
    pegs.push({
      id: `peg-yellow-${yVal.toFixed(1)}`,
      type: 'yellow',
      value: yVal,
      betweenLeft: left,
      betweenRight: left + 1,
      decimalStr: yVal.toFixed(1),
      isUnknownPool: isYellowUnknown,
      poolCount: actualYellow.length,
      poolTotal: selectedYellowPool.length,
      isRealDealt: actualYellow.includes(yVal),
      deductionStatus: isYellowUnknown ? 'unknown' : 'real',
      isCut: false,
    });
  }

  const isRedUnknown = selectedRedPool.length > actualRed.length;
  for (const rVal of selectedRedPool) {
    const left = Math.floor(rVal);
    pegs.push({
      id: `peg-red-${rVal.toFixed(1)}`,
      type: 'red',
      value: rVal,
      betweenLeft: left,
      betweenRight: left + 1,
      decimalStr: rVal.toFixed(1),
      isUnknownPool: isRedUnknown,
      poolCount: actualRed.length,
      poolTotal: selectedRedPool.length,
      isRealDealt: actualRed.includes(rVal),
      deductionStatus: isRedUnknown ? 'unknown' : 'real',
      isCut: false,
    });
  }

  // Sort pegs by decimal value
  pegs.sort((a, b) => a.value - b.value);

  // 5. Build Players and Stands
  // 2 players: 2 stands each (4 stands total)
  // 3 players: Captain has 2 stands, others have 1 (4 stands total)
  // 4 players: 1 stand each (4 stands total)
  // 5 players: 1 stand each (5 stands total)
  const defaultNames =
    options.missionId === 34
      ? ['Игрок 1 (Первый ход)', 'Игрок 2', 'Игрок 3', 'Игрок 4', 'Игрок 5']
      : ['Капитан (Игрок 1)', 'Игрок 2', 'Игрок 3', 'Игрок 4', 'Игрок 5'];
  const players: Player[] = [];
  const allStands: PlayerStand[] = [];

  for (let pIdx = 0; pIdx < playerCount; pIdx++) {
    const isCap = pIdx === 0;
    const name = options.playerNames?.[pIdx] || defaultNames[pIdx];
    const standsCount = (playerCount === 2 || (playerCount === 3 && isCap)) ? 2 : 1;
    const playerStands: PlayerStand[] = [];

    for (let sIdx = 0; sIdx < standsCount; sIdx++) {
      const standLabel = standsCount === 2 ? `Подставка ${sIdx === 0 ? 'А' : 'Б'}` : 'Подставка';
      const stand: PlayerStand = {
        id: `stand-p${pIdx}-s${sIdx}`,
        standName: standLabel,
        playerId: pIdx,
        wires: [],
      };
      playerStands.push(stand);
      allStands.push(stand);
    }

    let charEqId: number | undefined = undefined;
    let charEqName: string | undefined = undefined;

    if (options.missionId >= 31 && options.missionId <= 42) {
      const personalPool = [
        { id: 2, name: 'РАЦИЯ' },
        { id: 3, name: 'ТРОЙНОЙ ДАТЧИК' },
        { id: 8, name: 'ОБЩИЙ СКАНЕР' },
        { id: 10, name: 'ЛУЧ XY' },
      ];
      const assigned = personalPool[pIdx % personalPool.length];
      charEqId = assigned.id;
      charEqName = assigned.name;
    }

    players.push({
      id: pIdx,
      name,
      isCaptain: isCap,
      hasUsedCharacterCard: false,
      characterEquipmentId: charEqId,
      characterEquipmentName: charEqName,
      stands: playerStands,
    });
  }

  // 6. Shuffle entire active wire deck and deal round-robin to allStands
  let shuffledDeck = shuffle(deck, rng);

  // Special Mechanic: Mission #43 ("Робот Нано")
  // "При раздаче проводов дайте несколько проводов Нано, не глядя на них:
  // — 2 игрока: 5 проводов
  // — 3 и 4 игрока: 4 провода
  // — 5 игроков: 3 провода"
  let m43NanoWires: Wire[] = [];
  if (options.missionId === 43) {
    const nanoCount = playerCount === 2 ? 5 : playerCount === 5 ? 3 : 4;
    m43NanoWires = shuffledDeck.splice(0, nanoCount);

    // 2 players: Captain takes a random info marker during setup
    if (playerCount === 2 && players.length > 0) {
      players[0].assignedInfoMarker = Math.floor(rng() * blueMax) + 1;
    }
  }

  shuffledDeck.forEach((wire, index) => {
    const standIndex = index % allStands.length;
    allStands[standIndex].wires.push(wire);
  });

  // Special Mechanic: Mission #48 ("Трое — уже толпа")
  // "Не перемешивайте 3 жёлтых провода с остальными проводами. Раздайте их взакрытую по одному трём разным игрокам по часовой стрелке, начиная с капитана. Если игроков двое, капитан берёт 2 провода и кладёт по одному на каждую подставку, его напарник берёт 1 провод."
  if (options.missionId === 48) {
    const yellow3 = actualYellow.map((yVal) => ({
      id: `yellow-m48-${yVal.toFixed(1)}-${wireCounter++}`,
      type: 'yellow' as WireType,
      value: yVal,
      displayValue: 'ЖЁЛТЫЙ',
      decimalValue: yVal.toFixed(1),
    }));

    if (playerCount === 2) {
      if (players[0]?.stands.length >= 2) {
        players[0].stands[0].wires.push(yellow3[0]);
        players[0].stands[1].wires.push(yellow3[1]);
      }
      if (players[1]?.stands.length >= 1) {
        players[1].stands[0].wires.push(yellow3[2]);
      }
    } else {
      for (let i = 0; i < Math.min(3, players.length, yellow3.length); i++) {
        if (players[i].stands.length > 0) {
          players[i].stands[0].wires.push(yellow3[i]);
        }
      }
    }
  }

  // Special Mechanic: Mission #67 ("Город страха!" - Канны)
  // "Раздайте закрытыми по 2 красных провода на КАЖДУЮ подставку в игре.
  // Возьмите маркеры информации для обозначения красных проводов рядом с подставками.
  // Исключение: не размещайте красные деревянные фишки на планшете."
  const m67StandRedMarkers: { [standId: string]: number[] } = {};
  if (options.missionId === 67) {
    const validRedDecimals = shuffle(
      ALL_RED_DECIMALS.filter((d) => d < blueMax),
      rng
    );
    let rIdx = 0;
    allStands.forEach((stand) => {
      const r1 = validRedDecimals[rIdx % validRedDecimals.length];
      rIdx++;
      const r2 = validRedDecimals[rIdx % validRedDecimals.length];
      rIdx++;
      [r1, r2].forEach((rVal) => {
        stand.wires.push({
          id: `red-m67-${stand.id}-${rVal.toFixed(1)}-${wireCounter++}`,
          type: 'red',
          value: rVal,
          displayValue: 'КРАСНЫЙ',
          decimalValue: rVal.toFixed(1),
        });
      });
      m67StandRedMarkers[stand.id] = [Math.floor(r1), Math.floor(r2)].sort((a, b) => a - b);
    });
  }

  // Special Mechanic: Mission #68 ("Моё сердце скоро взорвётся!" - Валентин)
  // "Не смешивайте жёлтые провода с остальными. Разложите их лицевой стороной вниз, по одному на каждую подставку."
  if (options.missionId === 68) {
    allStands.forEach((stand, idx) => {
      const yVal = actualYellow[idx % actualYellow.length];
      if (yVal !== undefined) {
        stand.wires.push({
          id: `yellow-m68-${stand.id}-${yVal.toFixed(1)}-${wireCounter++}`,
          type: 'yellow',
          value: yVal,
          displayValue: 'ЖЁЛТЫЙ',
          decimalValue: yVal.toFixed(1),
        });
      }
    });
  }

  // Special Mechanic: Mission #41 ("Бомба Латина")
  // "Не перемешивайте жёлтые провода с остальными проводами. Это РАСТЯЖКИ. Раздайте их взакрытую по одной каждому игроку. Если игроков 5, не давайте жёлтый провод капитану."
  // "Игроки не выбирают маркеры информации, а берут один случайный и кладут перед проводом с соответствующим значением..."
  if (options.missionId === 41) {
    const tripwires = actualYellow.map((yVal) => ({
      id: `yellow-tripwire-${yVal.toFixed(1)}-${wireCounter++}`,
      type: 'yellow' as WireType,
      value: yVal,
      displayValue: 'РАСТЯЖКА',
      decimalValue: yVal.toFixed(1),
      isTripwire: true,
    }));

    let tripIdx = 0;
    players.forEach((player) => {
      // If 5 players, Captain does NOT get a tripwire!
      if (playerCount === 5 && player.isCaptain) {
        return;
      }
      if (tripIdx < tripwires.length && player.stands.length > 0) {
        player.stands[0].wires.push(tripwires[tripIdx++]);
      }
    });

    // Keep actualYellow & yellow pegs in sync with the exact number of dealt tripwires (e.g. 3 for 3 players)
    if (tripIdx < actualYellow.length) {
      const dealtYellowValues = new Set(actualYellow.slice(0, tripIdx));
      actualYellow = actualYellow.slice(0, tripIdx);
      for (let i = pegs.length - 1; i >= 0; i--) {
        if (pegs[i].type === 'yellow' && !dealtYellowValues.has(pegs[i].value)) {
          pegs.splice(i, 1);
        }
      }
    }

    // Assign one random info marker to each player
    const candidateMarkers = shuffle(Array.from({ length: blueMax }, (_, i) => i + 1), rng);
    players.forEach((player, idx) => {
      player.assignedInfoMarker = candidateMarkers[idx % candidateMarkers.length];
    });
  }

  // Special Mechanic: Mission #20 ("Страшный серый волк")
  // "Последний провод, розданный для каждой подставки, ставится в правый конец подставки вне зависимости от значения. Перед ним кладётся маркер «не по порядку»."
  if (options.missionId === 20) {
    for (const stand of allStands) {
      if (stand.wires.length > 0) {
        // The last dealt wire was at index (stand.wires.length - 1) before sorting
        const lastDealtWire = stand.wires[stand.wires.length - 1];
        // Sort all wires except the last dealt wire
        const otherWires = stand.wires.slice(0, stand.wires.length - 1);
        otherWires.sort((a, b) => a.value - b.value);
        lastDealtWire.isOutOfOrder = true;
        stand.wires = [...otherWires, lastDealtWire];
      }
    }
  } else {
    // Standard rule: sort wires on EACH stand independently in strict ascending order!
    for (const stand of allStands) {
      stand.wires.sort((a, b) => a.value - b.value);
    }
  }

  // Special Mechanic: Mission #35 ("Никаких связей, только провода")
  // One blue wire per stand is put at the far right with "не по порядку" [X] marker
  if (options.missionId === 35) {
    for (const stand of allStands) {
      const blueWires = stand.wires.filter((w) => w.type === 'blue');
      if (blueWires.length > 0) {
        // Pick one blue wire to put at the far right
        const selectedBlue = blueWires[Math.floor(rng() * blueWires.length)];
        selectedBlue.isOutOfOrder = true;
        const others = stand.wires.filter((w) => w.id !== selectedBlue.id);
        others.sort((a, b) => a.value - b.value);
        stand.wires = [...others, selectedBlue];
      }
    }
  }

  // Special Mechanic: Mission #38 ("Узелок завяжется, узелок развяжется...")
  // "После раздачи проводов капитан не глядя кладёт один из своих проводов в конец своей руки так, чтобы только напарники видели его значение."
  if (options.missionId === 38) {
    const capt = players.find((p) => p.isCaptain);
    if (capt) {
      capt.stands.forEach((stand) => {
        if (stand.wires.length > 1) {
          // Pick a random wire from captain's dealt hand
          const randomIdx = Math.floor(rng() * stand.wires.length);
          const pickedWire = stand.wires.splice(randomIdx, 1)[0];
          pickedWire.isFacingAway = true;
          // Put it at the very right end of the hand!
          stand.wires.push(pickedWire);
        }
      });
    }
  }

  // Special Mechanic: Mission #29 ("Ошиблись номером")
  // Each player gets a secret dangerous number dealt to them (1..blueMax)
  if (options.missionId === 29) {
    const dangerCandidates = shuffle(
      Array.from({ length: blueMax }, (_, i) => i + 1),
      rng
    );
    players.forEach((p, idx) => {
      p.dangerousNumber = dangerCandidates[idx % dangerCandidates.length];
    });
  }

  // Special Mechanic: Mission #56 ("Растяжки")
  // "При раздаче проводов каждый игрок ставит один из своих проводов лицом от себя (значением к напарникам) с одного конца своей руки, не глядя на него."
  if (options.missionId === 56) {
    players.forEach((player) => {
      const stand = player.stands[0];
      if (stand && stand.wires.length > 1) {
        const randomIdx = Math.floor(rng() * stand.wires.length);
        const pickedWire = stand.wires.splice(randomIdx, 1)[0];
        pickedWire.isFacingAway = true;
        stand.wires.push(pickedWire);
      }
    });
  }

  // Special Mechanic: Mission #64 ("Растяжки наносят ответный удар")
  // "При раздаче проводов каждый игрок ставит 2 своих провода лицом от себя (значением к напарникам), не глядя на них. Меньшее значение с левого края, большее — с крайнего правого."
  if (options.missionId === 64) {
    players.forEach((player) => {
      const allWires: Wire[] = [];
      player.stands.forEach((s) => allWires.push(...s.wires));
      if (allWires.length >= 2) {
        const idx1 = Math.floor(rng() * allWires.length);
        let idx2 = Math.floor(rng() * (allWires.length - 1));
        if (idx2 >= idx1) idx2++;

        const wire1 = allWires[idx1];
        const wire2 = allWires[idx2];
        const [lowWire, highWire] = wire1.value <= wire2.value ? [wire1, wire2] : [wire2, wire1];
        lowWire.isFacingAway = true;
        highWire.isFacingAway = true;

        player.stands.forEach((s) => {
          s.wires = s.wires.filter((w) => w.id !== lowWire.id && w.id !== highWire.id);
        });

        player.stands[0].wires.unshift(lowWire);
        player.stands[player.stands.length - 1].wires.push(highWire);
      }
    });
  }

  return {
    players,
    pegs,
    totalBlueWires,
    totalYellowWires: actualYellow.length,
    totalRedWires: options.missionId === 67 ? allStands.length * 2 : actualRed.length,
    candidateYellowValues: selectedYellowPool.map((v) => v.toFixed(1)),
    candidateRedValues: selectedRedPool.map((v) => v.toFixed(1)),
    hiddenYellowValues: hiddenYellow.map((v) => v.toFixed(1)),
    hiddenRedValues: hiddenRed.map((v) => v.toFixed(1)),
    m43NanoWires,
    m54ReserveRedWires,
    m67StandRedMarkers: options.missionId === 67 ? m67StandRedMarkers : undefined,
  };
}

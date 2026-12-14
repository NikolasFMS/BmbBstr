import { MissionData } from '../data/missionsData';
import { Player, PegMarker } from '../game/wireDeck';

export type ScreenState =
  | 'home'
  | 'select-mission'
  | 'select-players'
  | 'setup-equipment'
  | 'secret-deal'
  | 'main-game';

export type AppLanguage = 'ru' | 'en';

export interface GameSettings {
  theme: 'dark' | 'light';
  language: AppLanguage;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  keepScreenAwake: boolean;
}

export interface WireCutRecord {
  // Keyed by number (1..12), value is 0..4 wires cut
  [numberVal: number]: number;
}

export interface EquipmentState {
  cardId: number;
  isUnlocked: boolean; // Unlocked when 2 wires of that value are cut (or starts unlocked)
  isUsed: boolean;
}

export interface SequenceStepState {
  letter: string; // 'А', 'Б', 'В', 'Г', 'Д'
  targetNumber: number | null; // 1..blueMax
}

export interface SequenceCardState {
  side: 'A' | 'B';
  length: number;
  direction: 'forward' | 'reverse'; // For Mission 36
  steps: SequenceStepState[];
}

export interface Box919State {
  // Mission 11: The single revealed number card that acts as 4 RED wires
  dangerousRedNumber?: number | null;

  // Mission 12: Lost equipment numbers placed over equipment cards
  // Maps equipment cardId -> number card placed on top of it
  equipmentCoverNumbers?: { [equipmentCardId: number]: number };

  // Mission 15: Secret equipment deck (face-down) and drawn equipment order
  // When 4 wires of a number are cut, face-down equipment is revealed & moved up
  revealedSecretEquipmentIds?: number[];
  faceDownDeckIds?: number[];

  // Mission 16: Strict sequence with 3 number cards and Side B
  // Handled by sequenceState, plus unlocks equipment on 4 cuts
}

export interface Box2030State {
  absenceMarkers?: { [playerId: number]: number[] }; // Mission 22
  fordwichCode?: {
    targetNumber: number;
    isUnlocked: boolean;
    discardedEquipmentCount?: number; // Each round before captain's turn 1 of 7 equipment cards is discarded
  }; // Mission 23
  silenceViolations?: number; // Mission 25
  revealedTableNumbers?: number[]; // Mission 26 (face-up cards on table)

  // Mission 27: Shuffled face-down tokens and revealed row for players to choose
  m27BonusTokensGiven?: boolean;
  m27RevealedRowTokens?: { id: number; value: number; chosenByPlayerId?: number }[];
  m27FaceDownPool?: number[];

  // Mission 29: Hand cards and secret placed card
  dangerousNumbers?: { [playerId: number]: number };
  m29PlayerCards?: { [playerId: number]: number[] }; // each player has 2 number cards (3 for player right of captain)
  m29CurrentTurnCard?: { card: number; placedByPlayerId: number; revealed: boolean } | null;
  m29Deck?: number[]; // remaining deck of number cards to draw when hand has only 1 card
  m29DiscardPile?: number[];

  // Mission 30: Audio interactive card engine with speed stop cues
  m30Deck?: number[];
  m30ActiveCards?: number[];
  m30DiscardPile?: number[];
  m30EventIndex?: number;
}

import { RestrictionCard } from '../data/restrictionCards';

export interface Box3142State {
  // Mission 31: 5 restriction cards (А–Д) distributed to players
  playerRestrictions?: { [playerId: number]: RestrictionCard };
  m31DraftCompleted?: boolean;
  m31DraftAvailableCards?: RestrictionCard[];

  // Mission 32 & 37: Deck of 12 Joker restriction cards
  jokerDeck?: RestrictionCard[];
  activeJokerRestriction?: RestrictionCard | null;
  jokerDiscardPile?: RestrictionCard[];
  consecutivePassCount?: number;

  // Mission 33: Casino even/odd mode
  isEvenOddOnlyMode?: boolean;

  // Mission 34: The Weakest Link (Самое слабое звено)
  weakestLinkPlayerId?: number;
  weakestLinkRestriction?: RestrictionCard;
  isWeakestLinkRevealed?: boolean;
  m34PlayerSecrets?: {
    [playerId: number]: {
      isCaptainCard: boolean;
      restriction: RestrictionCard;
      hasViewed: boolean;
    };
  };

  // Mission 35: Isolated out-of-order wires
  isolatedWiresUnlocked?: boolean;

  // Mission 36: Dynamic 5-number cards row
  m36NumbersRow?: number[];
  m36SequenceSide?: 'left' | 'right';

  // Mission 38: Captain's inverted wire
  captainInvertedWireCut?: boolean;

  // Mission 39: Access Code target number & round discard
  m39TargetNumber?: number;
  m39SpecialActionDone?: boolean;
  m39DiscardedCardsCount?: number;
  m39RemainingDeck?: number[];
  m39DealtMarkers?: { [playerId: number]: number };
  m39DealModalOpen?: boolean;

  // Mission 41: Bomba Latina tripwires (РАСТЯЖКИ)
  tripwiresCut?: number;
  lastTripwireResult?: {
    success: boolean;
    message: string;
  } | null;

  // Mission 42: Joker circus audio mission
  m42MagicianUsed?: boolean;
}

export interface Box4354State {
  // Mission 43: Robot Nano (Робот Нано)
  m43NanoPosition?: number; // 1..12
  m43NanoDirection?: 'forward' | 'backward';
  m43NanoWires?: import('../game/wireDeck').Wire[];
  m43WiresRemainingCount?: number;
  m43NanoWiresDealtCount?: number;
  m43PlayerExtraWireClaimed?: { [playerId: number]: boolean };

  // Mission 44: Underwater Pressure (Давление под водой)
  m44OxygenPool?: number;
  m44MaxOxygenPool?: number;

  // Mission 45: My Wire - My Problem! (Мой провод - моя проблема!)
  m45NumberDeck?: number[];
  m45CurrentCard?: number | null;
  m45DiscardedCards?: number[];
  m45VolunteerPlayerId?: number | null;

  // Mission 46: Agent 007 (Агент 007)
  m46SpecialActionDone?: boolean;

  // Mission 47: The Check Please! (Будьте добры, счёт!)
  m47TableCards?: number[];
  m47DiscardPile?: number[];
  m47SelectedCards?: number[];

  // Mission 48: Three is a Crowd (Трое - уже толпа)
  m48SpecialActionDone?: boolean;

  // Mission 49: Message in a Bottle (Послание в бутылке)
  m49PlayerOxygen?: { [playerId: number]: number };

  // Mission 50: Black Sea (Чёрное море - Память в темноте)
  m50MemorizedNotes?: { [playerId: number]: string };

  // Mission 51: Extremely Unlucky Day! (Крайне (не)удачный день! - «Сэр, есть, сэр!»)
  m51NumberDeck?: number[];
  m51CurrentCard?: number | null;
  m51DiscardedCards?: number[];
  m51CurrentSir?: number;
  m51AssignedPlayer?: number | null;

  // Mission 52: Traitors Everywhere! (Кругом предатели! - Ложные маркеры)
  m52FalseMarkersMode?: boolean;

  // Mission 53: Nano Returns (Нано возвращается - Взрыв на 12)
  m53NanoPosition?: number; // 1..12, explosion at 12

  // Mission 54: Red Rabbit Attacks / Nuclear Submarine (Красный Кролик атакует)
  m54OxygenPool?: number;
  m54ReserveRedWires?: import('../game/wireDeck').Wire[];
  m54ReserveRedWiresCount?: number;
  m54ShortCircuitsTriggered?: number;
}

export interface NietTaskCard {
  id: string;
  cardNumber: number; // 1..10
  title: string;
  description: string;
  isIndividual: boolean;
  targetNumbers?: number[]; // For Card 8: 2 open number cards
  completed: boolean;
}

export interface Box5566State {
  // Mission 55 & 60: Doctor Niet Tasks (Карты задач Доктора Неть)
  m55Tasks?: NietTaskCard[];
  m60Tasks?: NietTaskCard[];

  // Mission 56: Tripwires (Растяжки: 1 перевёрнутый провод у каждого игрока)
  m56InvertedWires?: { [playerId: number]: string };
  m56InvertedWiresRevealed?: { [playerId: number]: boolean };

  // Mission 57: Mission Impossible (Миссия невыполнима: 12 чисел с ограничениями)
  m57NumberRestrictions?: { [num: number]: import('../data/restrictionCards').RestrictionCard };
  m57ActiveRestriction?: import('../data/restrictionCards').RestrictionCard | null;

  // Mission 58: Mike Gyver (Очумелые ручки: вечные двойные датчики)
  m58InfiniteSensorsActive?: boolean;

  // Mission 59: Nano to the Rescue (Нано спешит на помощь: ряд из 12 карт)
  m59RowNumbers?: number[]; // 12 numbers in shuffled order
  m59NanoIndex?: number; // 0..11
  m59NanoFacing?: 'left' | 'right';
  m59FaceDownNumbers?: number[];

  // Mission 61: Shut up and Work! (Замолчи и работай!: круговорот ограничений)
  m61PlayerRestrictions?: { [playerId: number]: import('../data/restrictionCards').RestrictionCard };
  m61TableRestrictions?: import('../data/restrictionCards').RestrictionCard[];
  m61ConsecutivePasses?: number;

  // Mission 62: Armageddon Roulette (Рулетка Армагеддона)
  m62RouletteNumbers?: number[];
  m62ClearedRouletteNumbers?: number[];

  // Mission 63: Titanic II (Титаник II: общий запас кислорода)
  m63OxygenPool?: number;
  m63InitialOxygenPool?: number;

  // Mission 64: Tripwires Strike Back (Растяжки наносят ответный удар: 2 провода на игрока)
  m64InvertedWires?: { [playerId: number]: { leftWireId: string; rightWireId: string } };

  // Mission 65: Pull the Strings (Подёргаем за проводочки)
  m65PlayerCards?: { [playerId: number]: { num: number; isFaceUp: boolean }[] };

  // Mission 66: The Big Boss (Большой босс! - Бункер Доктора Неть)
  m66CompassRestrictions?: {
    north: import('../data/restrictionCards').RestrictionCard;
    east: import('../data/restrictionCards').RestrictionCard;
    south: import('../data/restrictionCards').RestrictionCard;
    west: import('../data/restrictionCards').RestrictionCard;
    action: import('../data/restrictionCards').RestrictionCard;
  };
  m66SapperPos?: { x: number; y: number; floor: 1 | 2 };
  m66Stage?: 'helicopter' | 'door_opened' | 'guard_neutralized' | 'basement' | 'laser_disabled' | 'doctor_arrested' | 'bomb_defused';
  m66YellowLaserActive?: boolean;
}

export interface Box6771State {
  // Mission 67: City of Fear (#67 Город страха! - Канны)
  m67StandRedMarkers?: { [standId: string]: number[] };
  m67SpokenValues?: number[];

  // Mission 68: My Heart is About to Explode! (#68 Моё сердце скоро взорвётся!)
  m68Hearts?: { [playerId: number]: number }; // stand index 0 or 1
  m68SilenceViolations?: number;

  // Mission 69: Play Left... Step Right (#69 Поиграй влево... шагай вправо)
  m69Rows?: {
    id: number;
    values: [number, number];
    crossed: [boolean, boolean];
    reward: 'yellow_pair' | 'detonator_forward' | 'detonator_back';
    applied: boolean;
  }[];

  // Mission 70: Trouble in Paradise (#70 Проблемки в раю)
  m70Rows?: {
    id: number;
    cells: { value: number | 'yellow'; crossed: boolean }[];
    coffeeClaimed: boolean;
  }[];
  m70FreeCoffeeUsed?: boolean;
  m70CoffeeUsedCount?: number;

  // Mission 71: Dangerous Liaisons (#71 Опасные связи)
  m71Blocks?: {
    id: number;
    label: string;
    values: [number, number];
    crossed: [boolean, boolean];
    connected: boolean;
    rewardType?: 'coffee' | 'bonus_line';
    rewardGranted: boolean;
  }[];
  m71LinesRemaining?: number;
  m71CoffeeMugsTotal?: number;
  m71CoffeeMugsUsed?: number;
}

export interface ActiveGameState {
  missionId: number;
  mission: MissionData;
  playerCount: number;
  players: Player[];
  pegs: PegMarker[];

  // Detonator: counts down on each mistake (e.g. starts at 2 for 2 players, decreases on mistake, 0 = EXPLOSION)
  detonatorPosition: number;
  startDetonator: number;
  maxDetonator: number;

  // Cuts
  blueCuts: WireCutRecord; // { 1: 0, 2: 0, ... }
  yellowCuts: number; // number of yellow wires cut
  totalYellowRequired: number;

  // Equipment
  equipment: EquipmentState[];

  // Sequence Card (Missions 9, 16, 36)
  sequenceState?: SequenceCardState | null;

  // Box 9-19 mechanics state (Number cards, Lost Equipment, Strict Sequence, Baron)
  box919State?: Box919State;

  // Box 20-30 mechanics state (Gray Wolf & Info Tokens)
  box2030State?: Box2030State;

  // Box 31-42 mechanics state (Restriction cards, Weakest Link, Inverted wire, Tripwires)
  box3142State?: Box3142State;

  // Box 43-54 mechanics state (Nano, Oxygen, Free order, Formula cards, False markers)
  box4354State?: Box4354State;

  // Box 55-66 mechanics state (Doctor Niet, Tripwires, Bunker, Compass Restrictions, Roulette)
  box5566State?: Box5566State;

  // Box 67-71 mechanics state (Promo & Bonus Campaign)
  box6771State?: Box6771State;
  
  // Timer (for timed missions)
  timerSecondsRemaining: number | null;
  isTimerRunning: boolean;
  
  // Game status
  status: 'playing' | 'victory' | 'defeat';
  defeatReason?: string;
  
  startedAt: number;
  lastUpdated: number;
}


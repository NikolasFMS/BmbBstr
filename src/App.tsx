import React, { useState, useEffect } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { MISSIONS_DATA, MissionData } from './data/missionsData';
import {
  ActiveGameState,
  GameSettings,
  ScreenState,
  EquipmentState,
  SequenceCardState,
  Box919State,
  Box2030State,
  Box3142State,
  Box4354State,
  Box5566State,
  Box6771State,
} from './types/game';
import { LETTER_RESTRICTIONS, JOKER_RESTRICTIONS_DECK, RestrictionCard } from './data/restrictionCards';
import { NIET_TASKS_POOL } from './data/nietTasks';
import {
  loadSettings,
  saveSettings,
  loadSavedGame,
  saveActiveGame,
  loadActiveScreen,
  saveActiveScreen,
  recordMissionResult,
  consumeReinstallSuccessFlag,
  shouldSkipBeforeUnload,
} from './utils/storage';
import { setSoundEnabled } from './utils/audio';
import { setVibrationEnabled } from './utils/haptics';
import { showToast } from './utils/toast';
import { t } from './utils/i18n';
import { useWakeLock } from './hooks/useWakeLock';
import { usePWAInstall } from './hooks/usePWAInstall';
import { WifiOff } from 'lucide-react';
import { generateGameSetup, drawRandomEquipmentCards } from './game/wireDeck';

import { Header } from './components/Header';
import { HomeScreen } from './components/HomeScreen';
import { MissionSelectScreen } from './components/MissionSelectScreen';
import { PlayerSetupScreen } from './components/PlayerSetupScreen';
import { EquipmentSetupScreen } from './components/EquipmentSetupScreen';
import { SecretDealScreen } from './components/SecretDealScreen';
import { MainGameScreen } from './components/MainGameScreen';
import { RulesModal } from './components/RulesModal';
import { HistoryModal } from './components/HistoryModal';
import { MissionDetailModal } from './components/MissionDetailModal';
import { ExitConfirmModal } from './components/ExitConfirmModal';
import { SettingsModal } from './components/SettingsModal';
import { ToastHost } from './components/ToastHost';

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [activeGame, setActiveGame] = useState<ActiveGameState | null>(loadSavedGame);

  // Restore last active game screen seamlessly if reloaded mid-match (iOS background reload protection)
  const [screen, setScreen] = useState<ScreenState>(() => {
    const saved = loadSavedGame();
    const lastScreen = loadActiveScreen();
    if (saved && saved.status === 'playing' && (lastScreen === 'main-game' || lastScreen === 'secret-deal')) {
      return lastScreen;
    }
    return 'home';
  });

  const [selectedMission, setSelectedMission] = useState<MissionData | null>(() => {
    const saved = loadSavedGame();
    return saved?.mission ?? null;
  });
  const [missionDetailPreview, setMissionDetailPreview] = useState<MissionData | null>(null);

  // Draft squad state between Step 1 (select-players) and Step 2 (setup-equipment)
  const [draftPlayerCount, setDraftPlayerCount] = useState<number>(4);
  const [draftPlayerNames, setDraftPlayerNames] = useState<string[]>([]);

  // Global modals
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isExitModalOpen, setIsExitModalOpen] = useState<boolean>(false);

  // Keep Screen Awake (Screen Wake Lock API) & Online Connectivity
  const { isSupported: wakeLockSupported, isActive: wakeLockActive } = useWakeLock(
    settings.keepScreenAwake
  );
  const { isOnline } = usePWAInstall();

  // Notify user after a successful save-preserving reinstall
  useEffect(() => {
    if (consumeReinstallSuccessFlag()) {
      showToast(t(settings.language, 'reinstallSuccessToast'), 'success');
    }
  }, []);

  // Sync settings with HTML document, iPhone status bar meta tags, and audio/haptics engines
  useEffect(() => {
    saveSettings(settings);
    setSoundEnabled(settings.soundEnabled);
    setVibrationEnabled(settings.vibrationEnabled);

    document.documentElement.lang = settings.language;
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', settings.theme === 'dark' ? '#0B0F17' : '#FFFFFF');
    }
    const iosStatusMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (iosStatusMeta) {
      iosStatusMeta.setAttribute(
        'content',
        settings.theme === 'dark' ? 'black-translucent' : 'default'
      );
    }
  }, [settings]);

  // Persist screen state & active game state
  useEffect(() => {
    saveActiveScreen(screen);
  }, [screen]);

  useEffect(() => {
    saveActiveGame(activeGame);
  }, [activeGame]);

  // Emergency synchronous flush on iOS pagehide / background switch so match state is never lost
  useEffect(() => {
    const flushState = () => {
      saveSettings(settings);
      saveActiveScreen(screen);
      saveActiveGame(activeGame);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushState();
      }
    };
    window.addEventListener('pagehide', flushState);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pagehide', flushState);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [settings, screen, activeGame]);

  // Record completed games in history (deduplicated by gameStartedAt)
  useEffect(() => {
    if (activeGame && (activeGame.status === 'victory' || activeGame.status === 'defeat')) {
      recordMissionResult({
        missionId: activeGame.missionId,
        missionTitle: activeGame.mission.title,
        playerCount: activeGame.playerCount,
        result: activeGame.status,
        timestamp: Date.now(),
        gameStartedAt: activeGame.startedAt,
      });
    }
  }, [activeGame?.status, activeGame?.startedAt]);

  // Accidental reload protection during active game or secret deal
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (shouldSkipBeforeUnload()) return;
      const isActiveMatch =
        activeGame &&
        activeGame.status === 'playing' &&
        (screen === 'main-game' || screen === 'secret-deal');
      if (isActiveMatch) {
        saveActiveGame(activeGame);
        saveActiveScreen(screen);
        e.preventDefault();
        e.returnValue =
          settings.language === 'ru'
            ? 'Игра в процессе! Вы уверены, что хотите обновить страницу?'
            : 'Match in progress! Are you sure you want to reload?';
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [activeGame, screen, settings.language]);

  const handleUpdateSettings = (newSettings: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const handleToggleLanguage = () => {
    setSettings((prev) => ({
      ...prev,
      language: prev.language === 'ru' ? 'en' : 'ru',
    }));
  };

  const handleRestoreFromBackup = (
    restoredSettings: GameSettings,
    restoredGame: ActiveGameState | null
  ) => {
    setSettings(restoredSettings);
    setActiveGame(restoredGame);
    if (restoredGame) {
      setSelectedMission(restoredGame.mission);
    }
  };

  // Step 1 -> Step 2: Choose mission
  const handleSelectMission = (mission: MissionData) => {
    setSelectedMission(mission);
    setMissionDetailPreview(null);
    setDraftPlayerCount(mission.only2Players ? 2 : mission.notFor2Players ? 3 : 4);
    setDraftPlayerNames([]);
    setScreen('select-players');
  };

  // Step 2a -> Step 2b (Equipment) or straight to Secret Deal if no equipment
  const handlePlayersConfigured = (playerCount: number, playerNames: string[]) => {
    if (!selectedMission) return;
    setDraftPlayerCount(playerCount);
    setDraftPlayerNames(playerNames);
    if (selectedMission.equipmentList.length > 0 && selectedMission.id !== 18) {
      setScreen('setup-equipment');
    } else {
      handleProceedToDeal(playerCount, playerNames);
    }
  };

  // Step 2 -> Step 3: Setup players and deal wires
  const handleProceedToDeal = (
    playerCount: number,
    playerNames: string[],
    chosenEquipmentIds?: number[],
    missionOverride?: MissionData
  ) => {
    const activeMission = missionOverride || selectedMission;
    if (!activeMission) return;

    const setup = generateGameSetup({
      missionId: activeMission.id,
      blueMax: activeMission.blueMax,
      yellowCount: activeMission.yellowCount,
      yellowPool: activeMission.yellowPool,
      redCount: activeMission.redCount,
      redPool: activeMission.redPool,
      playerCount,
      playerNames,
      duelRed: activeMission.duelRed,
      duelYellow: activeMission.duelYellow,
    });

    // Initial blue cuts: all 0
    const initialBlueCuts: { [num: number]: number } = {};
    for (let i = 1; i <= activeMission.blueMax; i++) {
      initialBlueCuts[i] = 0;
    }

    // Equipment state:
    // Mission 18 ("БЭТ-помощь"): card 8 is always available and unlocked from start.
    // Mission 23 ("Фордвич"): official 7-card equipment deck.
    const requiredEquipCount = activeMission.id === 23 ? 7 : playerCount;
    const activeEquipmentIds =
      activeMission.id === 18
        ? [8]
        : chosenEquipmentIds && chosenEquipmentIds.length >= (activeMission.id === 23 ? 7 : 1)
        ? chosenEquipmentIds
        : drawRandomEquipmentCards(activeMission.equipmentList, requiredEquipCount);

    let initialEquipment: EquipmentState[] = activeEquipmentIds.map((cardId) => ({
      cardId,
      isUnlocked: activeMission.id === 18 ? true : false,
      isUsed: false,
    }));

    // Starting detonator position
    const startDetonator = activeMission.startDetonator[playerCount] || playerCount;

    // Timer calculation for 2 players vs 3-5 players:
    // Mission 10 has 12 minutes for 2 players (15 min for 3-5).
    // Missions 30 and 42 activate a 12-minute timer for 2 players in duel mode.
    const effectiveTimerMinutes =
      playerCount === 2
        ? (activeMission.id === 10 || activeMission.id === 30 || activeMission.id === 42 ? 12 : activeMission.timerMinutes)
        : activeMission.timerMinutes;

    // Initialize sequence card state if mission requires it (Missions 9, 16, 36)
    let initialSequenceState: SequenceCardState | null = null;
    if (activeMission.sequenceCard) {
      const letters = ['А', 'Б', 'В', 'Г', 'Д'];
      const length = activeMission.sequenceCard.length || 3;
      const rawSide = activeMission.sequenceCard.side.toUpperCase();
      const side: 'A' | 'B' = rawSide.includes('B') || rawSide.includes('Б') ? 'B' : 'A';

      // Pick distinct random numbers from 1..blueMax for the steps
      const pool: number[] = [];
      for (let n = 1; n <= activeMission.blueMax; n++) {
        pool.push(n);
      }
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }

      initialSequenceState = {
        side,
        length,
        direction: 'forward',
        steps: Array.from({ length }, (_, idx) => ({
          letter: letters[idx] || String.fromCharCode(65 + idx),
          targetNumber: pool[idx] || idx + 1,
        })),
      };
    }

    // Box 9-19 state initialization
    let initialBox919State: Box919State | undefined = undefined;
    if (activeMission.id >= 9 && activeMission.id <= 19) {
      initialBox919State = {};

      // Mission 11: 1 random number card that acts as 4 RED wires
      if (activeMission.id === 11) {
        // Pick a number not in equipmentList
        const pool11: number[] = [];
        for (let n = 1; n <= activeMission.blueMax; n++) {
          if (!activeEquipmentIds.includes(n)) pool11.push(n);
        }
        const dangerousRed = pool11.length > 0 ? pool11[Math.floor(Math.random() * pool11.length)] : 7;
        initialBox919State.dangerousRedNumber = dangerousRed;
      }

      // Mission 12: Lost equipment - place a random number card on top of each equipment card
      if (activeMission.id === 12) {
        const coverNums: { [eqId: number]: number } = {};
        const availablePool: number[] = [];
        for (let n = 1; n <= activeMission.blueMax; n++) availablePool.push(n);
        // Shuffle
        for (let i = availablePool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [availablePool[i], availablePool[j]] = [availablePool[j], availablePool[i]];
        }
        activeEquipmentIds.forEach((eqId, idx) => {
          coverNums[eqId] = availablePool[idx] || ((eqId % 12) + 1);
        });
        initialBox919State.equipmentCoverNumbers = coverNums;
      }

      // Mission 15: Secret equipment deck starts face-down, revealed on 4 cuts
      if (activeMission.id === 15) {
        initialBox919State.revealedSecretEquipmentIds = [];
        // Equipment starts completely locked
        initialEquipment = initialEquipment.map((eq) => ({ ...eq, isUnlocked: false }));
      }
    }

    // Box 20-30 state initialization
    let initialBox2030State: Box2030State | undefined = undefined;
    if (activeMission.id >= 20 && activeMission.id <= 30) {
      initialBox2030State = {
        absenceMarkers: {},
        silenceViolations: 0,
        revealedTableNumbers: activeMission.id === 26
          ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] // Mission 26: starts with all 12 cards face-up on table!
          : [Math.floor(Math.random() * 12) + 1],
        fordwichCode: {
          targetNumber: Math.floor(Math.random() * 12) + 1,
          isUnlocked: false,
          discardedEquipmentCount: 0,
        },
      };

      // Mission 23: equipment starts completely locked until code is cracked (7 cards deck)
      if (activeMission.id === 23) {
        initialEquipment = initialEquipment.slice(0, 7).map((eq) => ({ ...eq, isUnlocked: false }));
      }

      // Mission 27: Captain and players do NOT receive character cards (no Double Sensor)
      // Prepare shuffled pool of info tokens (1..12)
      if (activeMission.id === 27) {
        setup.players.forEach((p) => {
          p.hasUsedCharacterCard = true; // marked unavailable
        });
        const m27Tokens = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        for (let i = m27Tokens.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [m27Tokens[i], m27Tokens[j]] = [m27Tokens[j], m27Tokens[i]];
        }
        initialBox2030State.m27FaceDownPool = m27Tokens;
        initialBox2030State.m27RevealedRowTokens = [];
        initialBox2030State.m27BonusTokensGiven = false;
      }

      // Mission 28: Captain Lazy does not receive character card and cannot use equipment
      if (activeMission.id === 28) {
        const capt = setup.players.find((p) => p.isCaptain);
        if (capt) {
          capt.hasUsedCharacterCard = true;
        }
      }

      // Mission 29: Each player receives 2 random number cards (player to the right of captain gets 3)
      if (activeMission.id === 29) {
        const fullDeck: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        for (let i = fullDeck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [fullDeck[i], fullDeck[j]] = [fullDeck[j], fullDeck[i]];
        }
        const m29Cards: { [pid: number]: number[] } = {};
        const captIdx = setup.players.findIndex((p) => p.isCaptain);
        const rightOfCaptIdx = (captIdx - 1 + playerCount) % playerCount;

        setup.players.forEach((p, idx) => {
          const countToDeal = idx === rightOfCaptIdx ? 3 : 2;
          m29Cards[p.id] = fullDeck.splice(0, countToDeal);
        });

        initialBox2030State.m29PlayerCards = m29Cards;
        initialBox2030State.m29CurrentTurnCard = null;
        initialBox2030State.m29Deck = fullDeck; // Remaining cards to replenish hand
        initialBox2030State.m29DiscardPile = [];
      }

      // Mission 30: 12 number cards shuffled and placed beside the board face-down
      if (activeMission.id === 30) {
        const m30Deck = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        for (let i = m30Deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [m30Deck[i], m30Deck[j]] = [m30Deck[j], m30Deck[i]];
        }
        initialBox2030State.m30Deck = m30Deck;
        initialBox2030State.m30ActiveCards = [];
        initialBox2030State.m30DiscardPile = [];
        initialBox2030State.m30EventIndex = 0;
      }
    }

    // Initialize Box 31-42 Mechanics State
    let initialBox3142State: Box3142State | undefined = undefined;
    if (activeMission.id >= 31 && activeMission.id <= 42) {
      initialBox3142State = {};

      // Mission 31: 5 letter restrictions (А–Д) dealt to players
      // Mission 31: 5 restriction cards (А–Д) draft
      if (activeMission.id === 31) {
        initialBox3142State.m31DraftAvailableCards = [...LETTER_RESTRICTIONS];
        initialBox3142State.m31DraftCompleted = false;
        initialBox3142State.playerRestrictions = {};
      }

      // Mission 32: Joker deck of 12 restrictions
      if (activeMission.id === 32) {
        const jokerDeck = [...JOKER_RESTRICTIONS_DECK];
        for (let i = jokerDeck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [jokerDeck[i], jokerDeck[j]] = [jokerDeck[j], jokerDeck[i]];
        }
        const active = jokerDeck.shift() || null;
        initialBox3142State.jokerDeck = jokerDeck;
        initialBox3142State.activeJokerRestriction = active;
        initialBox3142State.jokerDiscardPile = [];
      }

      // Mission 33: Casino - Even/Odd tokens replace all info markers
      if (activeMission.id === 33) {
        initialBox3142State.isEvenOddOnlyMode = true;
      }

      // Mission 34: The Weakest Link (Самое слабое звено) - Secret cards dealt
      if (activeMission.id === 34) {
        const weakestLinkIdx = Math.floor(Math.random() * setup.players.length);
        const shuffledLetters = [...LETTER_RESTRICTIONS];
        for (let i = shuffledLetters.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffledLetters[i], shuffledLetters[j]] = [shuffledLetters[j], shuffledLetters[i]];
        }

        const secrets: {
          [pid: number]: {
            isCaptainCard: boolean;
            restriction: RestrictionCard;
            hasViewed: boolean;
          };
        } = {};

        setup.players.forEach((p, idx) => {
          const isWeakest = idx === weakestLinkIdx;
          const assignedRestriction = shuffledLetters[idx % shuffledLetters.length];
          secrets[p.id] = {
            isCaptainCard: isWeakest,
            restriction: assignedRestriction,
            hasViewed: false,
          };
        });

        const weakestId = setup.players[weakestLinkIdx].id;
        initialBox3142State.m34PlayerSecrets = secrets;
        initialBox3142State.weakestLinkPlayerId = weakestId;
        initialBox3142State.weakestLinkRestriction = secrets[weakestId].restriction;
        initialBox3142State.isWeakestLinkRevealed = false;
        setup.players.forEach((p) => {
          p.hasUsedCharacterCard = true;
        });
      }

      // Mission 35: Isolated wires locked until 4 yellows cut
      if (activeMission.id === 35) {
        initialBox3142State.isolatedWiresUnlocked = false;
      }

      // Mission 36: Panic Under the Palms - 5 numbers row
      if (activeMission.id === 36) {
        const allNums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        for (let i = allNums.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [allNums[i], allNums[j]] = [allNums[j], allNums[i]];
        }
        initialBox3142State.m36NumbersRow = allNums.slice(0, 5);
        initialBox3142State.m36SequenceSide = 'left';
      }

      // Mission 37: Joker 12 cards, changes every 4 identical wires cut
      if (activeMission.id === 37) {
        const jokerDeck = [...JOKER_RESTRICTIONS_DECK];
        for (let i = jokerDeck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [jokerDeck[i], jokerDeck[j]] = [jokerDeck[j], jokerDeck[i]];
        }
        const active = jokerDeck.shift() || null;
        initialBox3142State.jokerDeck = jokerDeck;
        initialBox3142State.activeJokerRestriction = active;
        initialBox3142State.jokerDiscardPile = [];
        initialBox3142State.consecutivePassCount = 0;
      }

      // Mission 38: Knot / Inverted wire
      if (activeMission.id === 38) {
        initialBox3142State.captainInvertedWireCut = false;
      }

      // Mission 39: Access Code
      if (activeMission.id === 39) {
        const target = Math.floor(Math.random() * (activeMission.blueMax || 12)) + 1;
        const remainingDeck = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((n) => n !== target);
        for (let i = remainingDeck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [remainingDeck[i], remainingDeck[j]] = [remainingDeck[j], remainingDeck[i]];
        }
        initialBox3142State.m39TargetNumber = target;
        initialBox3142State.m39SpecialActionDone = false;
        initialBox3142State.m39DiscardedCardsCount = 0;
        initialBox3142State.m39RemainingDeck = remainingDeck;
      }

      // Mission 41: Bomba Latina Tripwires
      if (activeMission.id === 41) {
        initialBox3142State.tripwiresCut = 0;
        initialBox3142State.lastTripwireResult = null;
      }

      // Mission 42: Circus
      if (activeMission.id === 42) {
        initialBox3142State.m42MagicianUsed = false;
      }
    }

    // Initialize Box 43-54 Mechanics State
    let initialBox4354State: Box4354State | undefined = undefined;
    if (activeMission.id >= 43 && activeMission.id <= 54) {
      initialBox4354State = {};

      // Mission 43: Robot Nano (Робот Нано)
      if (activeMission.id === 43) {
        const nanoWires = setup.m43NanoWires || [];
        initialBox4354State.m43NanoPosition = 1;
        initialBox4354State.m43NanoWires = nanoWires;
        initialBox4354State.m43NanoWiresDealtCount = nanoWires.length;
        initialBox4354State.m43PlayerExtraWireClaimed = {};
      }

      // Mission 44: Double Depth (Двойная глубина) - 2 shared oxygen per player
      if (activeMission.id === 44) {
        initialBox4354State.m44OxygenPool = playerCount * 2;
      }

      // Mission 45: My Wire - My Problem! (Мой провод - моя проблема!)
      if (activeMission.id === 45) {
        const m45Deck = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        for (let i = m45Deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [m45Deck[i], m45Deck[j]] = [m45Deck[j], m45Deck[i]];
        }
        initialBox4354State.m45CurrentCard = m45Deck[0];
        initialBox4354State.m45NumberDeck = m45Deck.slice(1);
        initialBox4354State.m45DiscardedCards = [];
        initialBox4354State.m45VolunteerPlayerId = null;
      }

      // Mission 46: Agent 007
      if (activeMission.id === 46) {
        initialBox4354State.m46SpecialActionDone = false;
      }

      // Mission 47: The Check Please! (Будьте добры, счёт!)
      if (activeMission.id === 47) {
        initialBox4354State.m47TableCards = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        initialBox4354State.m47DiscardPile = [];
        initialBox4354State.m47SelectedCards = [];
      }

      // Mission 48: Three is a Crowd
      if (activeMission.id === 48) {
        initialBox4354State.m48SpecialActionDone = false;
      }

      // Mission 49: Message in a Bottle (Послание в бутылке) - personal oxygen
      if (activeMission.id === 49) {
        const pOx = playerCount === 2 ? 7 : playerCount === 3 ? 6 : playerCount === 4 ? 5 : 4;
        const oxMap: { [pid: number]: number } = {};
        setup.players.forEach((p) => {
          oxMap[p.id] = pOx;
        });
        initialBox4354State.m49PlayerOxygen = oxMap;
      }

      // Mission 50: Black Sea (Чёрное море)
      if (activeMission.id === 50) {
        initialBox4354State.m50MemorizedNotes = {};
      }

      // Mission 51: Extremely Unlucky Day! (Крайне (не)удачный день! - «Сэр, есть, сэр!»)
      if (activeMission.id === 51) {
        const m51Deck = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        for (let i = m51Deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [m51Deck[i], m51Deck[j]] = [m51Deck[j], m51Deck[i]];
        }
        const captain = setup.players.find((p) => p.isCaptain) || setup.players[0];
        initialBox4354State.m51CurrentCard = m51Deck[0];
        initialBox4354State.m51NumberDeck = m51Deck.slice(1);
        initialBox4354State.m51DiscardedCards = [];
        initialBox4354State.m51CurrentSir = captain.id;
        initialBox4354State.m51AssignedPlayer = null;
      }

      // Mission 52: Traitors Everywhere! (Кругом предатели!)
      if (activeMission.id === 52) {
        initialBox4354State.m52FalseMarkersMode = true;
      }

      // Mission 53: Nano Returns (Нано возвращается)
      if (activeMission.id === 53) {
        initialBox4354State.m53NanoPosition = 1;
      }

      // Mission 54: Red Rabbit Attacks (Красный Кролик атакует)
      if (activeMission.id === 54) {
        const totalOxygen = playerCount === 2 ? 10 : playerCount === 3 ? 12 : playerCount === 4 ? 14 : 15;
        const reserveReds = setup.m54ReserveRedWires || [];
        initialBox4354State.m54OxygenPool = totalOxygen;
        initialBox4354State.m54ReserveRedWires = reserveReds;
        initialBox4354State.m54ReserveRedWiresCount = reserveReds.length;
        initialBox4354State.m54ShortCircuitsTriggered = 0;
      }
    }

    // Initialize Box 55-66 Mechanics State
    let initialBox5566State: Box5566State | undefined = undefined;
    if (activeMission.id >= 55 && activeMission.id <= 66) {
      initialBox5566State = {};

      // Mission 55 & 60: Doctor Niet Tasks (Карты задач по числу игроков)
      if (activeMission.id === 55 || activeMission.id === 60) {
        const shuffledTasks = [...NIET_TASKS_POOL].map((t) => {
          if (t.cardNumber === 8) {
            const num1 = Math.floor(Math.random() * 12) + 1;
            let num2 = Math.floor(Math.random() * 11) + 1;
            if (num2 >= num1) num2++;
            return { ...t, targetNumbers: [num1, num2], completed: false };
          }
          return { ...t, completed: false };
        });
        for (let i = shuffledTasks.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffledTasks[i], shuffledTasks[j]] = [shuffledTasks[j], shuffledTasks[i]];
        }
        const assignedTasks = shuffledTasks.slice(0, playerCount);
        if (activeMission.id === 55) {
          initialBox5566State.m55Tasks = assignedTasks;
        } else {
          initialBox5566State.m60Tasks = assignedTasks;
        }
      }

      // Mission 56: Tripwires (1 перевёрнутый провод у каждого игрока)
      if (activeMission.id === 56) {
        const invertedMap: { [pid: number]: string } = {};
        setup.players.forEach((p) => {
          const invWire = p.stands.flatMap((s) => s.wires).find((w) => w.isFacingAway);
          if (invWire) {
            invertedMap[p.id] = invWire.id;
          }
        });
        initialBox5566State.m56InvertedWires = invertedMap;
      }

      // Mission 57: Mission Impossible (12 чисел со случайными ограничениями)
      if (activeMission.id === 57) {
        const restrPool = [...LETTER_RESTRICTIONS, ...JOKER_RESTRICTIONS_DECK];
        for (let i = restrPool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [restrPool[i], restrPool[j]] = [restrPool[j], restrPool[i]];
        }
        const numMap: { [num: number]: RestrictionCard } = {};
        for (let n = 1; n <= 12; n++) {
          numMap[n] = restrPool[(n - 1) % restrPool.length];
        }
        initialBox5566State.m57NumberRestrictions = numMap;
        initialBox5566State.m57ActiveRestriction = null;
      }

      // Mission 58: Mike Gyver (Бесконечные Двойные датчики)
      if (activeMission.id === 58) {
        initialBox5566State.m58InfiniteSensorsActive = true;
      }

      // Mission 59: Nano to the Rescue (Ряд из 12 карт в случайном порядке)
      if (activeMission.id === 59) {
        const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        for (let i = nums.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [nums[i], nums[j]] = [nums[j], nums[i]];
        }
        const sevenIdx = nums.indexOf(7);
        initialBox5566State.m59RowNumbers = nums;
        initialBox5566State.m59NanoIndex = sevenIdx >= 0 ? sevenIdx : 0;
        // Face greater amount of cards
        initialBox5566State.m59NanoFacing = sevenIdx <= 5 ? 'right' : 'left';
        initialBox5566State.m59FaceDownNumbers = [];
      }

      // Mission 61: Shut up and Work! (Обмен ограничениями от А до Д)
      if (activeMission.id === 61) {
        const letters = [...LETTER_RESTRICTIONS];
        for (let i = letters.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [letters[i], letters[j]] = [letters[j], letters[i]];
        }
        const pMap: { [pid: number]: RestrictionCard } = {};
        setup.players.forEach((p, idx) => {
          pMap[p.id] = letters[idx % letters.length];
        });
        initialBox5566State.m61PlayerRestrictions = pMap;
        initialBox5566State.m61TableRestrictions =
          playerCount === 2 ? letters.slice(2, 4) : playerCount === 3 ? letters.slice(3, 4) : [];
        initialBox5566State.m61ConsecutivePasses = 0;
      }

      // Mission 62: Armageddon Roulette (Карты рулетки по числу игроков)
      if (activeMission.id === 62) {
        const allNums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        for (let i = allNums.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [allNums[i], allNums[j]] = [allNums[j], allNums[i]];
        }
        initialBox5566State.m62RouletteNumbers = allNums.slice(0, playerCount);
        initialBox5566State.m62ClearedRouletteNumbers = [];
      }

      // Mission 63: Titanic II (Общий запас кислорода: 14/18/24/30)
      if (activeMission.id === 63) {
        const pool =
          playerCount === 2 ? 14 : playerCount === 3 ? 18 : playerCount === 4 ? 24 : 30;
        initialBox5566State.m63OxygenPool = pool;
        initialBox5566State.m63InitialOxygenPool = pool;
      }

      // Mission 64: Tripwires Strike Back (По 2 растяжки у каждого сапёра)
      if (activeMission.id === 64) {
        const inv2Map: { [pid: number]: { leftWireId: string; rightWireId: string } } = {};
        setup.players.forEach((p) => {
          const away = p.stands.flatMap((s) => s.wires).filter((w) => w.isFacingAway);
          if (away.length >= 2) {
            inv2Map[p.id] = {
              leftWireId: away[0].id,
              rightWireId: away[1].id,
            };
          }
        });
        initialBox5566State.m64InvertedWires = inv2Map;
      }

      // Mission 65: Pull the Strings (Раздача 12 карт с числами)
      if (activeMission.id === 65) {
        const deck12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        for (let i = deck12.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [deck12[i], deck12[j]] = [deck12[j], deck12[i]];
        }
        const cardMap: { [pid: number]: { num: number; isFaceUp: boolean }[] } = {};
        setup.players.forEach((p) => {
          cardMap[p.id] = [];
        });

        let dealIdx = 0;
        while (deck12.length > 0) {
          const pid = setup.players[dealIdx % setup.players.length].id;
          const cardNum = deck12.pop()!;
          cardMap[pid].push({ num: cardNum, isFaceUp: true });
          dealIdx++;
        }
        initialBox5566State.m65PlayerCards = cardMap;
      }

      // Mission 66: The Big Boss (Бункер Доктора Неть - 4 стороны + ДЕЙСТВИЕ)
      if (activeMission.id === 66) {
        const letters = [...LETTER_RESTRICTIONS];
        for (let i = letters.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [letters[i], letters[j]] = [letters[j], letters[i]];
        }
        initialBox5566State.m66CompassRestrictions = {
          north: letters[0],
          east: letters[1],
          south: letters[2],
          west: letters[3],
          action: letters[4],
        };
        initialBox5566State.m66SapperPos = { x: 0, y: 0, floor: 1 };
        initialBox5566State.m66Stage = 'helicopter';
        initialBox5566State.m66YellowLaserActive = true;
      }
    }

    // Initialize Box 67-71 Mechanics State (Promo & Bonus Campaign)
    let initialBox6771State: Box6771State | undefined = undefined;
    if (activeMission.id >= 67 && activeMission.id <= 71) {
      initialBox6771State = {};

      // Mission 67: Город страха! (Канны)
      if (activeMission.id === 67) {
        initialBox6771State.m67StandRedMarkers = setup.m67StandRedMarkers || {};
        initialBox6771State.m67SpokenValues = [];
      }

      // Mission 68: Моё сердце скоро взорвётся! (День св. Валентина)
      if (activeMission.id === 68) {
        initialBox6771State.m68Hearts = { 0: 0, 1: 0 };
        initialBox6771State.m68SilenceViolations = 0;
      }

      // Mission 69: Поиграй влево... шагай вправо (Таблица вычёркиваний 12 рядов)
      if (activeMission.id === 69) {
        const pairPool: number[] = [];
        for (let n = 1; n <= 12; n++) {
          pairPool.push(n, n);
        }
        for (let i = pairPool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pairPool[i], pairPool[j]] = [pairPool[j], pairPool[i]];
        }
        // Avoid identical pair in the same row
        for (let r = 0; r < 12; r++) {
          if (pairPool[r * 2] === pairPool[r * 2 + 1]) {
            const swapIdx = ((r + 1) % 12) * 2;
            [pairPool[r * 2 + 1], pairPool[swapIdx]] = [pairPool[swapIdx], pairPool[r * 2 + 1]];
          }
        }
        const rewardsPool: ('yellow_pair' | 'detonator_forward' | 'detonator_back')[] = [
          'yellow_pair',
          'yellow_pair',
          'detonator_forward',
          'detonator_forward',
          'detonator_forward',
          'detonator_forward',
          'detonator_forward',
          'detonator_back',
          'detonator_back',
          'detonator_back',
          'detonator_back',
          'detonator_back',
        ];
        for (let i = rewardsPool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [rewardsPool[i], rewardsPool[j]] = [rewardsPool[j], rewardsPool[i]];
        }
        initialBox6771State.m69Rows = Array.from({ length: 12 }, (_, idx) => ({
          id: idx,
          values: [pairPool[idx * 2], pairPool[idx * 2 + 1]] as [number, number],
          crossed: [false, false] as [boolean, boolean],
          reward: rewardsPool[idx],
          applied: false,
        }));
      }

      // Mission 70: Проблемки в раю (Официальная таблица 5 рядов + кружки кофе)
      if (activeMission.id === 70) {
        initialBox6771State.m70Rows = [
          {
            id: 0,
            cells: [
              { value: 1, crossed: false },
              { value: 12, crossed: false },
              { value: 8, crossed: false },
              { value: 2, crossed: false },
              { value: 'yellow', crossed: false },
            ],
            coffeeClaimed: false,
          },
          { id: 1, cells: [6, 2, 11, 7, 3].map((v) => ({ value: v, crossed: false })), coffeeClaimed: false },
          { id: 2, cells: [10, 7, 3, 10, 6].map((v) => ({ value: v, crossed: false })), coffeeClaimed: false },
          { id: 3, cells: [5, 11, 8, 4, 9].map((v) => ({ value: v, crossed: false })), coffeeClaimed: false },
          { id: 4, cells: [12, 4, 1, 9, 5].map((v) => ({ value: v, crossed: false })), coffeeClaimed: false },
        ];
        initialBox6771State.m70FreeCoffeeUsed = false;
        initialBox6771State.m70CoffeeUsedCount = 0;
      }

      // Mission 71: Опасные связи (12 блоков, по 2 значения 1..12 дважды, 3 стартовые линии)
      if (activeMission.id === 71) {
        const blockPool: number[] = [];
        for (let n = 1; n <= 12; n++) {
          blockPool.push(n, n);
        }
        for (let i = blockPool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [blockPool[i], blockPool[j]] = [blockPool[j], blockPool[i]];
        }
        for (let b = 0; b < 12; b++) {
          if (blockPool[b * 2] === blockPool[b * 2 + 1]) {
            const swapIdx = ((b + 1) % 12) * 2;
            [blockPool[b * 2 + 1], blockPool[swapIdx]] = [blockPool[swapIdx], blockPool[b * 2 + 1]];
          }
        }
        const labels = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'И', 'К', 'Л', 'М'];
        const rewardMap: { [idx: number]: 'coffee' | 'bonus_line' | undefined } = {
          2: 'coffee',
          5: 'bonus_line',
          7: 'coffee',
          9: 'bonus_line',
          11: 'coffee',
        };
        initialBox6771State.m71Blocks = Array.from({ length: 12 }, (_, idx) => ({
          id: idx,
          label: labels[idx],
          values: [blockPool[idx * 2], blockPool[idx * 2 + 1]] as [number, number],
          crossed: [false, false] as [boolean, boolean],
          connected: false,
          rewardType: rewardMap[idx],
          rewardGranted: false,
        }));
        initialBox6771State.m71LinesRemaining = 3;
        initialBox6771State.m71CoffeeMugsTotal = 0;
        initialBox6771State.m71CoffeeMugsUsed = 0;
      }
    }

    const newGameState: ActiveGameState = {
      missionId: activeMission.id,
      mission: activeMission,
      playerCount,
      players: setup.players,
      pegs: setup.pegs,
      detonatorPosition: startDetonator,
      startDetonator,
      maxDetonator: activeMission.id === 69 ? startDetonator + 1 : Math.max(startDetonator + 2, 6),
      blueCuts: initialBlueCuts,
      yellowCuts: 0,
      totalYellowRequired: setup.totalYellowWires,
      equipment: initialEquipment,
      sequenceState: initialSequenceState,
      box919State: initialBox919State,
      box2030State: initialBox2030State,
      box3142State: initialBox3142State,
      box4354State: initialBox4354State,
      box5566State: initialBox5566State,
      box6771State: initialBox6771State,
      timerSecondsRemaining: effectiveTimerMinutes
        ? effectiveTimerMinutes * 60
        : null,
      isTimerRunning: false,
      status: 'playing',
      startedAt: Date.now(),
      lastUpdated: Date.now(),
    };

    setActiveGame(newGameState);
    setScreen('secret-deal');
  };

  // Step 3 -> Step 4: Finish secret deal and enter main game
  const handleFinishDealing = () => {
    setScreen('main-game');
  };

  // Update game state during play
  const handleUpdateGameState = (updated: Partial<ActiveGameState>) => {
    setActiveGame((prev) => (prev ? { ...prev, ...updated } : null));
  };

  // Restart same mission
  const handleRestartMission = () => {
    if (!activeGame) return;
    const currentMission = activeGame.mission;
    const currentCount = activeGame.playerCount;
    const currentNames = activeGame.players.map((p) => p.name);
    const currentEquipment = activeGame.equipment.map((e) => e.cardId);
    setSelectedMission(currentMission);
    handleProceedToDeal(currentCount, currentNames, currentEquipment, currentMission);
  };

  // Move to next mission
  const handleNextMission = () => {
    if (!activeGame) return;
    const nextId = activeGame.missionId + 1;
    const nextMission = MISSIONS_DATA.find((m) => m.id === nextId);
    if (nextMission) {
      setSelectedMission(nextMission);
      setScreen('select-players');
    } else {
      setScreen('select-mission');
    }
  };

  // Return to mission selection
  const handleSelectAnotherMission = () => {
    setScreen('select-mission');
  };

  const handleResumeSavedGame = () => {
    if (activeGame) {
      setSelectedMission(activeGame.mission);
      setScreen('main-game');
    }
  };

  const handleDiscardSavedGame = () => {
    setActiveGame(null);
  };

  const handleHomeLogoClick = () => {
    setIsExitModalOpen(true);
  };

  const handleConfirmExit = () => {
    setIsExitModalOpen(false);
    setScreen('home');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-[100dvh] w-full bg-[#F4F6F9] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 transition-colors flex flex-col font-sans overflow-hidden selection:bg-amber-500 selection:text-slate-950">
        {/* Top Header: Strictly Logo (exit modal), Language Switch, Settings */}
        <Header
          settings={settings}
          onToggleLanguage={handleToggleLanguage}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onHomeClick={handleHomeLogoClick}
        />

        {/* In-App Non-Blocking Toast Notifications */}
        <ToastHost />

        {/* Single-Viewport Sequential Main Container */}
        <main className="flex-1 min-h-0 max-w-3xl w-full mx-auto px-3 sm:px-4 pt-3 overflow-hidden pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
          <AnimatePresence mode="wait">
            {screen === 'home' && (
              <motion.div
                key="home"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="h-full"
              >
                <HomeScreen
                  language={settings.language}
                  savedGame={activeGame}
                  onStartNewGame={() => setScreen('select-mission')}
                  onContinueGame={handleResumeSavedGame}
                  onDiscardSavedGame={handleDiscardSavedGame}
                />
              </motion.div>
            )}

            {screen === 'select-mission' && (
              <motion.div
                key="select-mission"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="h-full"
              >
                <MissionSelectScreen
                  language={settings.language}
                  onSelectMission={handleSelectMission}
                  onOpenMissionDetail={(m) => setMissionDetailPreview(m)}
                  savedGame={activeGame}
                  onResumeSavedGame={handleResumeSavedGame}
                  onDiscardSavedGame={handleDiscardSavedGame}
                  onBackToHome={() => setScreen('home')}
                />
              </motion.div>
            )}

            {screen === 'select-players' && selectedMission && (
              <motion.div
                key="select-players"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="h-full"
              >
                <PlayerSetupScreen
                  mission={selectedMission}
                  language={settings.language}
                  initialPlayerCount={draftPlayerCount}
                  initialPlayerNames={draftPlayerNames.length > 0 ? draftPlayerNames : undefined}
                  onBack={() => setScreen('select-mission')}
                  onNext={handlePlayersConfigured}
                />
              </motion.div>
            )}

            {screen === 'setup-equipment' && selectedMission && (
              <motion.div
                key="setup-equipment"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="h-full"
              >
                <EquipmentSetupScreen
                  mission={selectedMission}
                  language={settings.language}
                  playerCount={draftPlayerCount}
                  onBack={() => setScreen('select-players')}
                  onStartDeal={(chosenEquipmentIds) =>
                    handleProceedToDeal(draftPlayerCount, draftPlayerNames, chosenEquipmentIds)
                  }
                />
              </motion.div>
            )}

            {screen === 'secret-deal' && activeGame && (
              <motion.div
                key="secret-deal"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="h-full"
              >
                <SecretDealScreen
                  players={activeGame.players}
                  missionId={activeGame.missionId}
                  sessionKey={`${activeGame.missionId}-${activeGame.startedAt}`}
                  language={settings.language}
                  onFinishDealing={handleFinishDealing}
                />
              </motion.div>
            )}

            {screen === 'main-game' && activeGame && (
              <motion.div
                key="main-game"
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.985 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="h-full"
              >
                <MainGameScreen
                  gameState={activeGame}
                  language={settings.language}
                  onUpdateGameState={handleUpdateGameState}
                  onRestartMission={handleRestartMission}
                  onNextMission={handleNextMission}
                  onSelectAnotherMission={handleSelectAnotherMission}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Non-intrusive Offline Mode Indicator (only shown when disconnected) */}
        {!isOnline && (
          <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-30 pointer-events-none flex items-center gap-1.5 rounded-xl bg-amber-500/95 px-2.5 py-1 text-[11px] font-bold text-slate-950 shadow-lg">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>{t(settings.language, 'offlineShortBadge')}</span>
          </div>
        )}

        {/* Settings, PWA Install & Save Backup Modal */}
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onOpenRules={() => setIsRulesOpen(true)}
          onOpenHistory={() => setIsHistoryOpen(true)}
          onRestoreState={handleRestoreFromBackup}
          wakeLockSupported={wakeLockSupported}
          wakeLockActive={wakeLockActive}
        />

        {/* Global Rules Modal */}
        <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />

        {/* Global History Modal */}
        <HistoryModal isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} />

        {/* Mission Detail Modal */}
        <MissionDetailModal
          mission={missionDetailPreview}
          isOpen={Boolean(missionDetailPreview)}
          onClose={() => setMissionDetailPreview(null)}
          onSelectMission={handleSelectMission}
        />

        {/* Exit Confirmation Modal */}
        <ExitConfirmModal
          isOpen={isExitModalOpen}
          onClose={() => setIsExitModalOpen(false)}
          onConfirmExit={handleConfirmExit}
          currentScreen={screen}
          language={settings.language}
          missionTitle={activeGame?.mission.title || selectedMission?.title}
          missionId={activeGame?.missionId || selectedMission?.id}
        />
      </div>
    </MotionConfig>
  );
}

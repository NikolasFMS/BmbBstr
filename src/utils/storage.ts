import { ActiveGameState, GameSettings, ScreenState } from '../types/game';

// Strictly namespaced keys so sibling apps on the same origin (e.g. GitHub Pages) are never affected.
export const STORAGE_PREFIX = 'BOMB_BUSTERS_ASSISTANT_2026_';
const GAME_STATE_KEY = `${STORAGE_PREFIX}ACTIVE_GAME_STATE`;
const SETTINGS_KEY = `${STORAGE_PREFIX}SETTINGS`;
const HISTORY_KEY = `${STORAGE_PREFIX}MISSION_HISTORY`;
const SCREEN_KEY = `${STORAGE_PREFIX}ACTIVE_SCREEN`;
const DEAL_STEP_KEY = `${STORAGE_PREFIX}DEAL_STEP`;
const REINSTALL_SNAPSHOT_KEY = `${STORAGE_PREFIX}REINSTALL_SNAPSHOT`;
const REINSTALL_DONE_FLAG = `${STORAGE_PREFIX}REINSTALL_DONE`;
const SKIP_BEFOREUNLOAD_FLAG = `${STORAGE_PREFIX}SKIP_BEFOREUNLOAD`;

export interface MissionHistoryRecord {
  missionId: number;
  missionTitle: string;
  playerCount: number;
  result: 'victory' | 'defeat';
  timestamp: number;
  gameStartedAt?: number;
}

export interface BackupPayload {
  app: 'bomb-busters-assistant-2026';
  version: 1;
  exportedAt: number;
  settings: GameSettings;
  history: MissionHistoryRecord[];
  activeGame: ActiveGameState | null;
}

export const DEFAULT_SETTINGS: GameSettings = {
  theme: 'dark',
  language: 'ru',
  soundEnabled: true,
  vibrationEnabled: true,
  keepScreenAwake: true,
};

export function loadSettings(): GameSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        language: parsed.language === 'en' ? 'en' : 'ru',
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        keepScreenAwake:
          typeof parsed.keepScreenAwake === 'boolean'
            ? parsed.keepScreenAwake
            : DEFAULT_SETTINGS.keepScreenAwake,
      };
    }
  } catch (e) {
    console.error('Failed to load settings:', e);
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: GameSettings) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings:', e);
  }
}

export function loadSavedGame(): ActiveGameState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(GAME_STATE_KEY);
    if (raw) {
      return JSON.parse(raw) as ActiveGameState;
    }
    // Recover from emergency reinstall snapshot if localStorage entry was cleared unexpectedly
    const snapRaw = sessionStorage.getItem(REINSTALL_SNAPSHOT_KEY);
    if (snapRaw) {
      const snap = JSON.parse(snapRaw) as { activeGame?: ActiveGameState | null };
      if (snap?.activeGame) {
        localStorage.setItem(GAME_STATE_KEY, JSON.stringify(snap.activeGame));
        return snap.activeGame;
      }
    }
  } catch (e) {
    console.error('Failed to load game state:', e);
  }
  return null;
}

export function saveActiveGame(state: ActiveGameState | null) {
  if (typeof window === 'undefined') return;
  try {
    if (state === null) {
      localStorage.removeItem(GAME_STATE_KEY);
    } else {
      localStorage.setItem(GAME_STATE_KEY, JSON.stringify(state));
    }
  } catch (e) {
    console.error('Failed to save game state:', e);
  }
}

export function loadActiveScreen(): ScreenState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SCREEN_KEY);
    if (
      raw === 'home' ||
      raw === 'select-mission' ||
      raw === 'select-players' ||
      raw === 'setup-equipment' ||
      raw === 'secret-deal' ||
      raw === 'main-game'
    ) {
      return raw;
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveActiveScreen(screen: ScreenState) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SCREEN_KEY, screen);
  } catch {
    // ignore
  }
}

export function saveDealStep(sessionKey: string, playerIndex: number) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DEAL_STEP_KEY, JSON.stringify({ sessionKey, playerIndex }));
  } catch {
    // ignore
  }
}

export function loadDealStep(sessionKey: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(DEAL_STEP_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { sessionKey?: string; playerIndex?: number };
    if (parsed.sessionKey === sessionKey && typeof parsed.playerIndex === 'number' && parsed.playerIndex >= 0) {
      return parsed.playerIndex;
    }
  } catch {
    // ignore
  }
  return 0;
}

export function clearDealStep() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(DEAL_STEP_KEY);
  } catch {
    // ignore
  }
}

/**
 * Snapshots ONLY this app's isolated storage state before an in-place PWA reinstall/refresh,
 * so the active game, screen, settings, and history survive intact.
 */
export function saveReinstallSnapshot() {
  if (typeof window === 'undefined') return;
  try {
    const snapshot = {
      settings: loadSettings(),
      history: loadMissionHistory(),
      activeGame: loadSavedGame(),
      screen: loadActiveScreen(),
      savedAt: Date.now(),
    };
    sessionStorage.setItem(REINSTALL_SNAPSHOT_KEY, JSON.stringify(snapshot));
    sessionStorage.setItem(REINSTALL_DONE_FLAG, '1');
    sessionStorage.setItem(SKIP_BEFOREUNLOAD_FLAG, '1');
  } catch {
    // ignore storage quota errors
  }
}

export function shouldSkipBeforeUnload(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return sessionStorage.getItem(SKIP_BEFOREUNLOAD_FLAG) === '1';
  } catch {
    return false;
  }
}

export function consumeReinstallSuccessFlag(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    sessionStorage.removeItem(SKIP_BEFOREUNLOAD_FLAG);
    const done = sessionStorage.getItem(REINSTALL_DONE_FLAG) === '1';
    if (done) {
      sessionStorage.removeItem(REINSTALL_DONE_FLAG);
      sessionStorage.removeItem(REINSTALL_SNAPSHOT_KEY);
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

export function loadMissionHistory(): MissionHistoryRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) {
      return JSON.parse(raw) as MissionHistoryRecord[];
    }
  } catch (e) {
    console.error('Failed to load history:', e);
  }
  return [];
}

export function recordMissionResult(record: MissionHistoryRecord) {
  if (typeof window === 'undefined') return;
  try {
    const history = loadMissionHistory();
    // Prevent duplicate history entries on reload/remount for the same finished session
    if (
      record.gameStartedAt &&
      history.some(
        (h) =>
          h.gameStartedAt === record.gameStartedAt &&
          h.missionId === record.missionId &&
          h.result === record.result
      )
    ) {
      return;
    }
    history.unshift(record);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 100)));
  } catch (e) {
    console.error('Failed to record mission result:', e);
  }
}

export function exportAllSaves(): string {
  const payload: BackupPayload = {
    app: 'bomb-busters-assistant-2026',
    version: 1,
    exportedAt: Date.now(),
    settings: loadSettings(),
    history: loadMissionHistory(),
    activeGame: loadSavedGame(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importAllSaves(rawInput: string): {
  ok: boolean;
  historyCount: number;
  hasActiveGame: boolean;
  settings?: GameSettings;
  activeGame?: ActiveGameState | null;
} {
  try {
    const parsed = JSON.parse(rawInput.trim()) as Partial<BackupPayload>;
    if (!parsed || parsed.app !== 'bomb-busters-assistant-2026') {
      return { ok: false, historyCount: 0, hasActiveGame: false };
    }

    const nextSettings: GameSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings || {}),
      language: parsed.settings?.language === 'en' ? 'en' : 'ru',
      theme: parsed.settings?.theme === 'light' ? 'light' : 'dark',
    };
    saveSettings(nextSettings);

    // Merge history cleanly without losing existing local records
    const existingHistory = loadMissionHistory();
    const incomingHistory = Array.isArray(parsed.history) ? parsed.history : [];
    const seen = new Set<string>();
    const mergedHistory: MissionHistoryRecord[] = [];
    for (const item of [...incomingHistory, ...existingHistory]) {
      if (!item || typeof item.missionId !== 'number') continue;
      const key = `${item.missionId}-${item.timestamp}-${item.result}`;
      if (!seen.has(key)) {
        seen.add(key);
        mergedHistory.push(item);
      }
    }
    mergedHistory.sort((a, b) => b.timestamp - a.timestamp);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(mergedHistory.slice(0, 100)));

    let restoredGame: ActiveGameState | null = loadSavedGame();
    if (parsed.activeGame && typeof parsed.activeGame.missionId === 'number') {
      saveActiveGame(parsed.activeGame);
      restoredGame = parsed.activeGame;
    }

    return {
      ok: true,
      historyCount: mergedHistory.length,
      hasActiveGame: Boolean(restoredGame),
      settings: nextSettings,
      activeGame: restoredGame,
    };
  } catch (e) {
    console.error('Failed to import backup:', e);
    return { ok: false, historyCount: 0, hasActiveGame: false };
  }
}

export function getSaveSummary() {
  const history = loadMissionHistory();
  const activeGame = loadSavedGame();
  const victories = new Set(history.filter((h) => h.result === 'victory').map((h) => h.missionId)).size;
  return {
    totalRecords: history.length,
    uniqueVictories: victories,
    hasActiveGame: Boolean(activeGame && activeGame.status === 'playing'),
    activeMissionId: activeGame?.missionId ?? null,
  };
}

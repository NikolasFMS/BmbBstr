import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  Smartphone,
  BookOpen,
  Trophy,
  Download,
  RefreshCw,
  CheckCircle2,
  Share,
  Upload,
  Copy,
  HardDriveDownload,
  ShieldCheck,
  WifiOff,
  Music,
  SunMedium,
  RotateCcw,
} from 'lucide-react';
import { ActiveGameState, GameSettings } from '../types/game';
import { t } from '../utils/i18n';
import { hapticTap, hapticVictory } from '../utils/haptics';
import { playClickSound } from '../utils/audio';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  exportAllSaves,
  getSaveSummary,
  importAllSaves,
} from '../utils/storage';
import { getCachedAudioCount, precacheMissionAudio } from '../utils/offlineAudio';
import { showToast } from '../utils/toast';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onOpenRules: () => void;
  onOpenHistory: () => void;
  onRestoreState: (restoredSettings: GameSettings, restoredGame: ActiveGameState | null) => void;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onOpenRules,
  onOpenHistory,
  onRestoreState,
  wakeLockSupported,
  wakeLockActive,
}) => {
  const lang = settings.language;
  const {
    canInstallNative,
    isInstalled,
    isIOS,
    isOnline,
    promptInstall,
    checkForAppUpdate,
    reinstallAppPreservingSaves,
  } = usePWAInstall();

  const [audioCache, setAudioCache] = useState({ cached: 0, total: 5 });
  const [isCachingAudio, setIsCachingAudio] = useState(false);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [confirmReinstall, setConfirmReinstall] = useState(false);
  const [isReinstalling, setIsReinstalling] = useState(false);
  const [showImportBox, setShowImportBox] = useState(false);
  const [importText, setImportText] = useState('');
  const [saveSummary, setSaveSummary] = useState(getSaveSummary);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmReinstall(false);
      return;
    }
    setSaveSummary(getSaveSummary());
    getCachedAudioCount().then(setAudioCache);
  }, [isOpen]);

  const handleInstall = async () => {
    hapticTap();
    playClickSound();
    await promptInstall();
  };

  const handleCheckUpdate = async () => {
    hapticTap();
    playClickSound();
    setIsCheckingUpdate(true);
    const result = await checkForAppUpdate();
    setIsCheckingUpdate(false);
    if (result === 'updated') {
      showToast(t(lang, 'updateApplied'), 'success');
      window.setTimeout(() => window.location.reload(), 900);
    } else {
      showToast(t(lang, 'updateUpToDate'), 'info');
    }
  };

  const handleConfirmReinstall = async () => {
    hapticTap();
    playClickSound();
    if (!isOnline) {
      showToast(t(lang, 'reinstallOfflineError'), 'danger');
      setConfirmReinstall(false);
      return;
    }
    setIsReinstalling(true);
    const result = await reinstallAppPreservingSaves();
    if (result === 'offline') {
      setIsReinstalling(false);
      setConfirmReinstall(false);
      showToast(t(lang, 'reinstallOfflineError'), 'danger');
    }
  };

  const handleDownloadOfflineAudio = async () => {
    hapticTap();
    playClickSound();
    setIsCachingAudio(true);
    try {
      const res = await precacheMissionAudio((done, total) => {
        setAudioCache({ cached: done, total });
      });
      setAudioCache(res);
      if (res.cached === res.total) {
        hapticVictory();
        showToast(t(lang, 'offlineAudioCached'), 'success');
      }
    } finally {
      setIsCachingAudio(false);
    }
  };

  const handleExportFile = () => {
    hapticTap();
    playClickSound();
    const json = exportAllSaves();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `bomb-busters-saves-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(t(lang, 'backupDownloaded'), 'success');
  };

  const handleCopyBackup = async () => {
    hapticTap();
    playClickSound();
    const json = exportAllSaves();
    try {
      await navigator.clipboard.writeText(json);
      showToast(t(lang, 'backupCopied'), 'success');
    } catch {
      setShowImportBox(true);
      setImportText(json);
    }
  };

  const applyImportRaw = (raw: string) => {
    const res = importAllSaves(raw);
    if (!res.ok) {
      showToast(t(lang, 'backupInvalid'), 'danger');
      return;
    }
    hapticVictory();
    if (res.settings) {
      onRestoreState(res.settings, res.activeGame ?? null);
    }
    setSaveSummary(getSaveSummary());
    setImportText('');
    setShowImportBox(false);
    showToast(t(lang, 'backupRestored'), 'success');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        applyImportRaw(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full sm:max-w-lg max-h-[88dvh] flex flex-col bg-white dark:bg-[#111827] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom)]"
          >
            {/* Header */}
            <div className="shrink-0 px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display font-extrabold text-lg text-slate-900 dark:text-white">
                {t(lang, 'settingsTitle')}
              </h2>
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  onClose();
                }}
                className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                aria-label={t(lang, 'close')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {!isOnline && (
                <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-semibold">
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <span>{t(lang, 'offlineBanner')}</span>
                </div>
              )}

              {/* 1. Reference & Stats */}
              <section className="space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t(lang, 'sectionReference')}
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      playClickSound();
                      onClose();
                      onOpenRules();
                    }}
                    className="min-h-[48px] px-3.5 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-2.5 text-left transition-colors"
                  >
                    <BookOpen className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {t(lang, 'openRulesBtn')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      playClickSound();
                      onClose();
                      onOpenHistory();
                    }}
                    className="min-h-[48px] px-3.5 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-2.5 text-left transition-colors"
                  >
                    <Trophy className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {t(lang, 'openHistoryBtn')}
                    </span>
                  </button>
                </div>
              </section>

              {/* 2. Appearance & Feedback */}
              <section className="space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t(lang, 'sectionAppearance')}
                </h3>
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-200/70 dark:divide-slate-800">
                  {/* Theme */}
                  <div className="px-3.5 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {settings.theme === 'dark' ? (
                        <Moon className="w-4 h-4 text-indigo-400" />
                      ) : (
                        <Sun className="w-4 h-4 text-amber-500" />
                      )}
                      <span>{t(lang, 'themeLabel')}</span>
                    </div>
                    <div className="flex p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          hapticTap();
                          onUpdateSettings({ theme: 'dark' });
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          settings.theme === 'dark'
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {t(lang, 'themeDark')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          hapticTap();
                          onUpdateSettings({ theme: 'light' });
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          settings.theme === 'light'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {t(lang, 'themeLight')}
                      </button>
                    </div>
                  </div>

                  {/* Sound */}
                  <div className="px-3.5 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {settings.soundEnabled ? (
                        <Volume2 className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <VolumeX className="w-4 h-4 text-slate-400" />
                      )}
                      <span>{t(lang, 'soundLabel')}</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.soundEnabled}
                      onClick={() => {
                        hapticTap();
                        onUpdateSettings({ soundEnabled: !settings.soundEnabled });
                      }}
                      className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
                        settings.soundEnabled
                          ? 'bg-emerald-500 justify-end'
                          : 'bg-slate-300 dark:bg-slate-700 justify-start'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                    </button>
                  </div>

                  {/* Vibration */}
                  <div className="px-3.5 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
                      <Smartphone
                        className={`w-4 h-4 ${
                          settings.vibrationEnabled ? 'text-amber-500' : 'text-slate-400'
                        }`}
                      />
                      <span>{t(lang, 'vibrationLabel')}</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.vibrationEnabled}
                      onClick={() => {
                        onUpdateSettings({ vibrationEnabled: !settings.vibrationEnabled });
                      }}
                      className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 ${
                        settings.vibrationEnabled
                          ? 'bg-amber-500 justify-end'
                          : 'bg-slate-300 dark:bg-slate-700 justify-start'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                    </button>
                  </div>

                  {/* Keep Screen Awake (Screen Wake Lock API) */}
                  <div className="px-3.5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
                        <SunMedium
                          className={`w-4 h-4 shrink-0 ${
                            settings.keepScreenAwake && wakeLockSupported
                              ? 'text-emerald-500'
                              : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{t(lang, 'keepAwakeLabel')}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 pl-6">
                        {!wakeLockSupported
                          ? t(lang, 'keepAwakeUnsupported')
                          : settings.keepScreenAwake
                          ? wakeLockActive
                            ? t(lang, 'keepAwakeActive')
                            : t(lang, 'keepAwakeActive')
                          : t(lang, 'keepAwakeOff')}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      disabled={!wakeLockSupported}
                      aria-checked={settings.keepScreenAwake && wakeLockSupported}
                      onClick={() => {
                        hapticTap();
                        onUpdateSettings({ keepScreenAwake: !settings.keepScreenAwake });
                      }}
                      className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 disabled:opacity-40 ${
                        settings.keepScreenAwake && wakeLockSupported
                          ? 'bg-emerald-500 justify-end'
                          : 'bg-slate-300 dark:bg-slate-700 justify-start'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                    </button>
                  </div>
                </div>
              </section>

              {/* 3. PWA Install & Offline Audio */}
              <section className="space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t(lang, 'sectionOffline')}
                </h3>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 space-y-3">
                  {isInstalled ? (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{t(lang, 'installedBadge')}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCheckUpdate}
                        disabled={isCheckingUpdate}
                        className="px-3 py-1.5 rounded-xl bg-slate-200/80 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
                        <span>{t(lang, 'checkUpdatesBtn')}</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {canInstallNative && (
                        <button
                          type="button"
                          onClick={handleInstall}
                          className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          <span>{t(lang, 'installAppBtn')}</span>
                        </button>
                      )}

                      {(isIOS || !canInstallNative) && (
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 text-xs space-y-1">
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Share className="w-3.5 h-3.5 text-blue-500" />
                            <span>{t(lang, 'iosInstallTitle')}</span>
                          </div>
                          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                            {t(lang, 'iosInstallSteps')}
                          </p>
                        </div>
                      )}
                    </>
                  )}

                  {/* Safe Reinstall App (Preserve Game Status & Never Touch Sibling GitHub Pages Apps) */}
                  <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
                    {!confirmReinstall ? (
                      <button
                        type="button"
                        disabled={isReinstalling}
                        onClick={() => {
                          hapticTap();
                          playClickSound();
                          setConfirmReinstall(true);
                        }}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2 transition-colors"
                      >
                        <RotateCcw className="w-4 h-4 text-amber-500 shrink-0" />
                        <span>{t(lang, 'reinstallAppBtn')}</span>
                      </button>
                    ) : (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {t(lang, 'reinstallConfirmTitle')}
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          {t(lang, 'reinstallAppDesc')}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={isReinstalling}
                            onClick={() => {
                              hapticTap();
                              setConfirmReinstall(false);
                            }}
                            className="min-h-[40px] rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
                          >
                            {t(lang, 'cancel')}
                          </button>
                          <button
                            type="button"
                            disabled={isReinstalling}
                            onClick={handleConfirmReinstall}
                            className="min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isReinstalling ? 'animate-spin' : ''}`} />
                            <span>{t(lang, 'reinstallConfirmBtn')}</span>
                          </button>
                        </div>
                      </div>
                    )}
                    {!confirmReinstall && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        {t(lang, 'reinstallAppDesc')}
                      </p>
                    )}
                  </div>

                  {/* Offline Audio Precache */}
                  <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Music className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="truncate">{t(lang, 'offlineAudioTitle')}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                        {audioCache.cached === audioCache.total
                          ? t(lang, 'offlineAudioCached')
                          : `${audioCache.cached} / ${audioCache.total}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isCachingAudio || audioCache.cached === audioCache.total}
                      onClick={handleDownloadOfflineAudio}
                      className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                        audioCache.cached === audioCache.total
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90'
                      }`}
                    >
                      {isCachingAudio
                        ? `${audioCache.cached}/${audioCache.total}`
                        : audioCache.cached === audioCache.total
                        ? 'OK'
                        : t(lang, 'offlineAudioDownload')}
                    </button>
                  </div>
                </div>
              </section>

              {/* 4. Save Preservation / Reinstall Backup */}
              <section className="space-y-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t(lang, 'sectionBackup')}
                </h3>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">
                      {t(lang, 'savesStats')}:{' '}
                      <strong className="font-mono text-slate-900 dark:text-white">
                        {saveSummary.totalRecords}
                      </strong>
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {saveSummary.hasActiveGame
                        ? `${t(lang, 'activeSaveYes')} (#${saveSummary.activeMissionId})`
                        : t(lang, 'activeSaveNo')}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {t(lang, 'backupDesc')}
                  </p>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={handleExportFile}
                      className="min-h-[42px] px-2.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    >
                      <HardDriveDownload className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      <span className="truncate">{t(lang, 'exportFileBtn')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyBackup}
                      className="min-h-[42px] px-2.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">{t(lang, 'copyBackupBtn')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        hapticTap();
                        setShowImportBox((v) => !v);
                      }}
                      className="min-h-[42px] px-2.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="truncate">{t(lang, 'importBackupBtn')}</span>
                    </button>
                  </div>

                  {showImportBox && (
                    <div className="pt-2 space-y-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json,application/json"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {t(lang, 'importFromFile')}
                      </button>
                      <textarea
                        rows={3}
                        value={importText}
                        onChange={(e) => setImportText(e.target.value)}
                        placeholder={t(lang, 'importPlaceholder')}
                        className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-[16px] sm:text-xs font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                      />
                      <button
                        type="button"
                        disabled={!importText.trim()}
                        onClick={() => applyImportRaw(importText)}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold transition-colors"
                      >
                        {t(lang, 'importApplyBtn')}
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>{t(lang, 'reloadProtectNote')}</span>
                  </div>
                </div>
              </section>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

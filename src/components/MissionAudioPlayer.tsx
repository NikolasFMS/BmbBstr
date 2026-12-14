import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, FileText, ChevronDown, ChevronUp, Radio } from 'lucide-react';
import { hapticTap } from '../utils/haptics';
import { playClickSound } from '../utils/audio';
import { resolveAssetUrl } from '../utils/i18n';

interface MissionAudioPlayerProps {
  missionId: number;
  audioFile: string;
  transcript?: string;
  compact?: boolean;
}

export const MissionAudioPlayer: React.FC<MissionAudioPlayerProps> = ({
  missionId,
  audioFile,
  transcript,
  compact = false,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Reset state when audio file changes
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setError(null);
  }, [audioFile]);

  const togglePlay = () => {
    hapticTap();
    playClickSound();

    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
          setError(null);
        })
        .catch((err) => {
          console.warn('Audio play failed:', err);
          setError('Не удалось воспроизвести аудио');
          setIsPlaying(false);
        });
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const handleRestart = () => {
    hapticTap();
    playClickSound();
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const toggleMute = () => {
    hapticTap();
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds <= 0) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="rounded-2xl border border-rose-500/30 bg-gradient-to-br from-rose-950/30 via-slate-900/50 to-slate-900 border shadow-md overflow-hidden text-slate-100">
      <audio
        ref={audioRef}
        src={resolveAssetUrl(audioFile)}
        preload="metadata"
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration);
          }
        }}
        onEnded={() => {
          setIsPlaying(false);
        }}
        onError={() => {
          setError('Аудиофайл временно недоступен');
          setIsPlaying(false);
        }}
      />

      {/* Main player controls bar */}
      <div className={`p-3 ${compact ? 'space-y-2' : 'p-3.5 space-y-2.5'}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-xl ${isPlaying ? 'bg-rose-500 text-white animate-pulse' : 'bg-rose-500/20 text-rose-400'}`}>
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-white">
                  Аудиозапись миссии #{missionId}
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-300 font-bold border border-rose-500/30">
                  МP3
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Слушайте спецсигнал и команды доктора Неть
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={toggleMute}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
              title={isMuted ? 'Включить звук' : 'Выключить звук'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            {transcript && (
              <button
                onClick={() => {
                  hapticTap();
                  setShowTranscript(!showTranscript);
                }}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold transition-all ${
                  showTranscript
                    ? 'bg-amber-500 text-slate-950 font-black'
                    : 'bg-slate-800/70 hover:bg-slate-800 text-slate-300 border border-slate-700/50'
                }`}
                title="Показать текст записи"
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="text-[11px] hidden sm:inline">Текст</span>
                {showTranscript ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="text-[11px] text-rose-400 bg-rose-950/40 p-1.5 rounded-lg border border-rose-800/40">
            {error}
          </div>
        )}

        {/* Progress and time */}
        <div className="space-y-1">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
          />
          <div className="flex justify-between text-[10px] text-slate-400 font-mono">
            <span>{formatTime(currentTime)}</span>
            <span>{duration > 0 ? formatTime(duration) : '--:--'}</span>
          </div>
        </div>

        {/* Buttons row */}
        <div className="flex items-center justify-center gap-3 pt-0.5">
          <button
            onClick={handleRestart}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
            title="Сначала"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={togglePlay}
            className={`flex items-center justify-center gap-2 px-5 py-2 rounded-xl font-bold text-xs transition-all shadow-md active:scale-95 ${
              isPlaying
                ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-900/40'
                : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-900/40'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-white" />
                <span>Пауза</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white ml-0.5" />
                <span>Слушать аудио</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Expandable transcript box */}
      {showTranscript && transcript && (
        <div className="border-t border-slate-800 bg-slate-950/70 p-3 max-h-48 overflow-y-auto space-y-2">
          <div className="flex items-center justify-between text-[11px] text-amber-400 font-bold">
            <span className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              Транскрипт аудиозаписи:
            </span>
          </div>
          <div className="text-[11px] text-slate-300 leading-relaxed font-sans whitespace-pre-line bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80 select-text">
            {transcript}
          </div>
        </div>
      )}
    </div>
  );
};

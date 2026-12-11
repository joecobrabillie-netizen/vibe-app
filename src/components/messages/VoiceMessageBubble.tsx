import { MouseEvent, useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play } from 'lucide-react';
import { formatDuration } from '../../logic/chatMedia';

interface VoiceMessageBubbleProps {
  url: string;
  durationSec: number;
  waveform: number[];
  isMine: boolean;
  playLabel: string;
  pauseLabel: string;
  voiceNoteLabel: string;
  playbackErrorLabel: string;
}

export function VoiceMessageBubble({
  url,
  durationSec,
  waveform,
  isMine,
  playLabel,
  pauseLabel,
  voiceNoteLabel,
  playbackErrorLabel,
}: VoiceMessageBubbleProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const safeDuration = Math.max(1, durationSec || 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(safeDuration);
  const [playbackError, setPlaybackError] = useState(false);

  useEffect(() => {
    setTotalDuration(safeDuration);
  }, [safeDuration]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const syncDurationFromElement = (audio: HTMLAudioElement) => {
    const d = audio.duration;
    if (Number.isFinite(d) && d > 0 && d < 3600) {
      setTotalDuration(d);
    }
  };

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !url) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    setPlaybackError(false);

    try {
      audio.volume = 1;
      audio.muted = false;

      const knownDuration =
        Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : totalDuration;
      if (audio.ended || (knownDuration > 0 && audio.currentTime >= knownDuration - 0.08)) {
        audio.currentTime = 0;
        setCurrentTime(0);
      }

      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setPlaybackError(true);
    }
  };

  const handleSeek = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const audio = audioRef.current;
    const targetDuration =
      audio && Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : totalDuration;
    const nextSec = ratio * targetDuration;
    setCurrentTime(nextSec);

    if (audio) {
      try {
        audio.currentTime = nextSec;
      } catch {
        // Ignore seek errors while audio metadata is still loading
      }
    }
  };

  const progressRatio = totalDuration > 0 ? Math.min(1, currentTime / totalDuration) : 0;
  const bars = waveform.length > 0 ? waveform : [0.35, 0.65, 0.5, 0.85, 0.45, 0.7, 0.55, 0.4];

  return (
    <div
      data-testid="voice-message-bubble"
      className="flex flex-col gap-1.5 w-[210px] sm:w-[250px] max-w-full"
    >
      <audio
        ref={audioRef}
        preload="metadata"
        playsInline
        src={url}
        onLoadedMetadata={(e) => syncDurationFromElement(e.currentTarget)}
        onDurationChange={(e) => syncDurationFromElement(e.currentTarget)}
        onPlay={() => {
          setPlaybackError(false);
          setIsPlaying(true);
        }}
        onPause={() => {
          setIsPlaying(false);
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime);
        }}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onError={() => {
          setIsPlaying(false);
          setPlaybackError(true);
        }}
      />

      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => void handleTogglePlay()}
          aria-label={isPlaying ? pauseLabel : playLabel}
          className={`w-10 h-10 rounded-full border-2 border-[#14141F] inline-flex items-center justify-center shrink-0 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100 shadow-[2px_2px_0_#14141F] ${
            isMine ? 'bg-white text-[#D92662]' : 'bg-[#FF6B8B] text-white'
          }`}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
          ) : (
            <Play className="w-4 h-4 fill-current translate-x-[1px]" aria-hidden="true" />
          )}
        </button>

        <div className="flex-1 min-w-0 space-y-1.5">
          {/* Clickable Waveform / Progress Bar */}
          <div
            role="slider"
            tabIndex={0}
            aria-label={voiceNoteLabel}
            aria-valuemin={0}
            aria-valuemax={Math.round(totalDuration)}
            aria-valuenow={Math.round(currentTime)}
            onClick={handleSeek}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                const next = Math.min(totalDuration, currentTime + 2);
                setCurrentTime(next);
                if (audioRef.current) audioRef.current.currentTime = next;
              } else if (e.key === 'ArrowLeft') {
                const next = Math.max(0, currentTime - 2);
                setCurrentTime(next);
                if (audioRef.current) audioRef.current.currentTime = next;
              }
            }}
            className="h-8 flex items-center gap-[2px] cursor-pointer select-none touch-manipulation overflow-hidden"
          >
            {bars.map((amp, i) => {
              const barProgress = (i + 0.5) / bars.length;
              const isFilled = barProgress <= progressRatio;
              const heightPct = Math.round(Math.max(20, Math.min(100, amp * 100)));
              return (
                <span
                  key={i}
                  className={`flex-1 rounded-full transition-colors duration-100 ${
                    isMine
                      ? isFilled
                        ? 'bg-white'
                        : 'bg-white/40'
                      : isFilled
                      ? 'bg-[#D92662] dark:bg-[#FF7A96]'
                      : 'bg-[#14141F]/25 dark:bg-white/25'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              );
            })}
          </div>

          {/* Time & Voice Badge Row */}
          <div
            className={`flex items-center justify-between text-[11px] font-mono font-bold tabular-nums ${
              isMine ? 'text-white/90' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <Mic className="w-3 h-3" aria-hidden="true" />
              <span>{isPlaying ? formatDuration(currentTime) : formatDuration(totalDuration)}</span>
            </span>
            {isPlaying && <span>{formatDuration(totalDuration)}</span>}
          </div>
        </div>
      </div>

      {playbackError && (
        <p
          role="alert"
          className={`text-[11px] font-semibold leading-snug ${
            isMine ? 'text-[#FFF1B8]' : 'text-[#C81E4B] dark:text-[#FF7A96]'
          }`}
        >
          {playbackErrorLabel}
        </p>
      )}
    </div>
  );
}

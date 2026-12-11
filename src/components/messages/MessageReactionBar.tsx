import { Plus } from 'lucide-react';
import { QUICK_REACTION_EMOJIS } from '../../logic/chatMedia';
import { DirectMessageReactionMap } from '../../types/vibe';

interface QuickReactionPopoverProps {
  isMine: boolean;
  activeEmojisByMe: Set<string>;
  moreLabel: string;
  onPickEmoji: (emoji: string) => void;
  onOpenFullPicker: () => void;
}

export function QuickReactionPopover({
  isMine,
  activeEmojisByMe,
  moreLabel,
  onPickEmoji,
  onOpenFullPicker,
}: QuickReactionPopoverProps) {
  return (
    <div
      role="toolbar"
      aria-label={moreLabel}
      data-testid="quick-reaction-bar"
      className={`z-20 mt-1 inline-flex items-center gap-0.5 rounded-2xl border-2 border-[#14141F] dark:border-white/25 bg-white dark:bg-[#1E1C36] px-1.5 py-1 shadow-[3px_3px_0_#14141F] dark:shadow-[3px_3px_0_rgba(0,0,0,0.65)] ${
        isMine ? 'self-end' : 'self-start'
      }`}
    >
      {QUICK_REACTION_EMOJIS.map((emoji) => {
        const isSelected = activeEmojisByMe.has(emoji);
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onPickEmoji(emoji)}
            aria-pressed={isSelected}
            aria-label={emoji}
            className={`min-w-[38px] min-h-[38px] rounded-xl text-lg leading-none inline-flex items-center justify-center cursor-pointer touch-manipulation active:scale-90 transition-transform duration-100 ${
              isSelected
                ? 'bg-[#FCE8F2] dark:bg-[#3A2246] border border-[#14141F] dark:border-white/30'
                : 'hover:bg-[#FAF6F0] dark:hover:bg-white/10'
            }`}
          >
            {emoji}
          </button>
        );
      })}
      <button
        type="button"
        onClick={onOpenFullPicker}
        aria-label={moreLabel}
        title={moreLabel}
        className="min-w-[38px] min-h-[38px] rounded-xl border-2 border-[#14141F] dark:border-white/25 bg-[#FAF6F0] dark:bg-[#272446] text-[#14141F] dark:text-white inline-flex items-center justify-center cursor-pointer touch-manipulation active:scale-90 transition-transform duration-100 ml-0.5"
      >
        <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
      </button>
    </div>
  );
}

interface MessageReactionPillsProps {
  reactions?: DirectMessageReactionMap;
  currentUserId: string;
  isMine: boolean;
  onToggleReaction: (emoji: string) => void;
}

export function MessageReactionPills({
  reactions,
  currentUserId,
  isMine,
  onToggleReaction,
}: MessageReactionPillsProps) {
  if (!reactions) return null;
  const entries = Object.entries(reactions).filter(([, users]) => users.length > 0);
  if (entries.length === 0) return null;

  return (
    <div
      data-testid="message-reaction-pills"
      className={`flex items-center flex-wrap gap-1.5 mt-1.5 ${
        isMine ? 'justify-end' : 'justify-start'
      }`}
    >
      {entries.map(([emoji, users]) => {
        const reactedByMe = users.includes(currentUserId);
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onToggleReaction(emoji)}
            aria-pressed={reactedByMe}
            className={`min-h-[30px] px-2 py-0.5 rounded-full border-2 text-xs font-bold inline-flex items-center gap-1 cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100 shadow-[1.5px_1.5px_0_#14141F] ${
              reactedByMe
                ? 'border-[#14141F] bg-[#FFD86B] text-[#14141F]'
                : 'border-[#14141F] dark:border-white/25 bg-white dark:bg-[#23203E] text-[#14141F] dark:text-slate-100'
            }`}
          >
            <span className="text-sm leading-none">{emoji}</span>
            <span className="font-mono text-[11px] tabular-nums">{users.length}</span>
          </button>
        );
      })}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Locale } from '../../types/vibe';
import {
  EMOJI_CATEGORIES,
  EmojiCategoryId,
  searchEmojiCatalog,
} from './emojiCatalog';

interface EmojiPickerPanelProps {
  locale: Locale;
  searchPlaceholder: string;
  noResultsLabel: string;
  closeLabel: string;
  ariaLabel: string;
  onSelect: (emoji: string) => void;
  onClose: () => void;
  compact?: boolean;
}

export function EmojiPickerPanel({
  locale,
  searchPlaceholder,
  noResultsLabel,
  closeLabel,
  ariaLabel,
  onSelect,
  onClose,
  compact = false,
}: EmojiPickerPanelProps) {
  const [activeCategory, setActiveCategory] = useState<EmojiCategoryId>('smileys');
  const [query, setQuery] = useState('');
  const gridRef = useRef<HTMLDivElement | null>(null);

  const visibleEmojis = useMemo(
    () => searchEmojiCatalog(query, query.trim() ? undefined : activeCategory),
    [query, activeCategory]
  );

  useEffect(() => {
    if (gridRef.current) {
      gridRef.current.scrollTop = 0;
    }
  }, [activeCategory, query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activeCategoryMeta =
    EMOJI_CATEGORIES.find((c) => c.id === activeCategory) ?? EMOJI_CATEGORIES[0];

  return (
    <div
      role="dialog"
      aria-label={ariaLabel}
      data-testid="emoji-picker-panel"
      className={`w-full rounded-2xl border-2 border-[#14141F] dark:border-white/20 bg-[#FAF6F0] dark:bg-[#191730] shadow-[3px_3px_0_#14141F] dark:shadow-[3px_3px_0_rgba(0,0,0,0.65)] flex flex-col overflow-hidden ${
        compact ? 'h-[235px]' : 'h-[268px]'
      }`}
    >
      {/* Top Search & Close Row */}
      <div className="shrink-0 p-2 border-b-2 border-[#14141F]/15 dark:border-white/15 bg-white dark:bg-[#1C1A33] flex items-center gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full min-h-[36px] pl-8 pr-7 rounded-xl border-2 border-[#14141F]/80 dark:border-white/20 bg-[#FAF6F0] dark:bg-[#141326] text-base sm:text-xs font-medium text-[#14141F] dark:text-white placeholder:text-slate-500 focus:outline-2 focus:outline-[#FF3E8A]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={closeLabel}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full inline-flex items-center justify-center text-slate-500 hover:text-[#14141F] dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="min-w-[36px] min-h-[36px] rounded-xl border-2 border-[#14141F] dark:border-white/20 bg-[#FAF6F0] dark:bg-[#23203E] text-[#14141F] dark:text-slate-200 inline-flex items-center justify-center cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Category Tabs */}
      {!query.trim() && (
        <div
          role="tablist"
          aria-label={ariaLabel}
          className="shrink-0 flex items-center gap-1 px-2 py-1.5 border-b border-[#14141F]/12 dark:border-white/10 overflow-x-auto flex-nowrap scrollbar-none bg-[#FAF6F0] dark:bg-[#16142A]"
        >
          {EMOJI_CATEGORIES.map((cat) => {
            const isActive = cat.id === activeCategory;
            const label = locale === 'fr' ? cat.labelFr : cat.labelEn;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(cat.id)}
                className={`shrink-0 min-h-[34px] px-2.5 py-1 rounded-xl border-2 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-[background-color,border-color,transform] duration-100 touch-manipulation active:scale-95 ${
                  isActive
                    ? 'border-[#14141F] bg-[#FFD86B] text-[#14141F] shadow-[1.5px_1.5px_0_#14141F]'
                    : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-white/10'
                }`}
              >
                <span aria-hidden="true" className="text-sm leading-none">
                  {cat.icon}
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Scrollable Emoji Grid */}
      <div
        ref={gridRef}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2"
      >
        {!query.trim() && (
          <p className="px-1 pb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            {locale === 'fr' ? activeCategoryMeta.labelFr : activeCategoryMeta.labelEn}
          </p>
        )}

        {visibleEmojis.length === 0 ? (
          <div className="h-full min-h-[100px] flex items-center justify-center text-xs font-medium text-slate-500 dark:text-slate-400">
            {noResultsLabel}
          </div>
        ) : (
          <div className="grid grid-cols-7 sm:grid-cols-8 gap-1">
            {visibleEmojis.map((entry, idx) => (
              <button
                key={`${entry.category}-${entry.emoji}-${idx}`}
                type="button"
                onClick={() => onSelect(entry.emoji)}
                aria-label={entry.nameFr}
                title={entry.nameFr}
                className="min-h-[38px] min-w-[38px] rounded-xl text-xl leading-none inline-flex items-center justify-center hover:bg-white dark:hover:bg-white/10 hover:border-[#14141F]/30 border border-transparent cursor-pointer touch-manipulation active:scale-90 transition-transform duration-100"
              >
                {entry.emoji}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

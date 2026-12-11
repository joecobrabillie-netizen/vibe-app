import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Download, X } from 'lucide-react';
import { formatFileSize } from '../../logic/chatMedia';
import { Locale } from '../../types/vibe';

interface ImageLightboxModalProps {
  image: {
    url: string;
    name: string;
    sizeBytes: number;
  } | null;
  locale: Locale;
  closeLabel: string;
  downloadLabel: string;
  onClose: () => void;
}

export function ImageLightboxModal({
  image,
  locale,
  closeLabel,
  downloadLabel,
  onClose,
}: ImageLightboxModalProps) {
  useEffect(() => {
    if (!image) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [image, onClose]);

  if (!image || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={image.name}
      data-testid="image-lightbox-modal"
      onClick={onClose}
      className="fixed inset-0 z-[60] bg-[#14141F]/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]"
    >
      {/* Top Action Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl flex items-center justify-between gap-3 mb-3"
      >
        <div className="min-w-0 px-3 py-1.5 rounded-xl border-2 border-white/25 bg-[#1C1A33]/90 text-white">
          <p className="text-xs font-bold truncate">{image.name}</p>
          <p className="text-[11px] font-mono text-slate-300">
            {formatFileSize(image.sizeBytes, locale)}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={image.url}
            download={image.name}
            aria-label={`${downloadLabel}: ${image.name}`}
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl border-2 border-[#14141F] bg-[#FAF6F0] text-[#14141F] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-[2px_2px_0_#14141F] touch-manipulation active:scale-95 transition-transform duration-100"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{downloadLabel}</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="min-h-[44px] min-w-[44px] rounded-xl border-2 border-[#14141F] bg-white text-[#14141F] inline-flex items-center justify-center shadow-[2px_2px_0_#14141F] cursor-pointer touch-manipulation active:scale-95 transition-transform duration-100"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Fullscreen Image */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-full max-h-[80dvh] flex items-center justify-center"
      >
        <img
          src={image.url}
          alt={image.name}
          className="max-w-full max-h-[78dvh] rounded-2xl border-2 border-white/25 object-contain shadow-2xl"
        />
      </div>
    </div>,
    document.body
  );
}

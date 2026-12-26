import { useCallback, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { PhotoEntry } from '../../data/photography';
import { stepLightboxIndex } from '../../utils/interestsHelpers';

interface PhotoLightboxProps {
  photos: PhotoEntry[];
  activePhotoId: string | null;
  onSelectPhotoId: (id: string | null) => void;
}

/**
 * Reusable portal fullscreen lightbox sitting above the 3D WebGL canvas,
 * TopHeader, and ChapterTimeline. Supports Previous/Next controls and
 * ArrowLeft / ArrowRight / Escape keyboard interaction.
 */
export function PhotoLightbox({ photos, activePhotoId, onSelectPhotoId }: PhotoLightboxProps) {
  const activeIndex = useMemo(
    () => (activePhotoId ? photos.findIndex((p) => p.id === activePhotoId) : -1),
    [activePhotoId, photos]
  );

  const activePhoto: PhotoEntry | null = activeIndex >= 0 ? photos[activeIndex] : null;

  const close = useCallback(() => {
    onSelectPhotoId(null);
  }, [onSelectPhotoId]);

  const step = useCallback(
    (delta: 1 | -1) => {
      const nextIdx = stepLightboxIndex(activeIndex, delta, photos.length);
      if (nextIdx >= 0 && photos[nextIdx]) {
        onSelectPhotoId(photos[nextIdx].id);
      }
    },
    [activeIndex, photos, onSelectPhotoId]
  );

  useEffect(() => {
    if (!activePhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        step(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        step(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [activePhoto, close, step]);

  if (!activePhoto || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Photography — ${String(activeIndex + 1).padStart(2, '0')} of ${String(photos.length).padStart(2, '0')}`}
      className="fixed inset-0 z-[60] flex flex-col bg-[#060606] text-[#F5F5F5]"
      onClick={close}
    >
      {/* Top Bar */}
      <div
        className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-5 py-4 md:px-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-baseline gap-3">
          <span className="font-mono-tech text-[11px] text-[#E47A35]">
            {String(activeIndex + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
          </span>
          <span className="font-secondary text-sm font-medium tracking-[0.04em] text-[#F5F5F5]">
            Photography
          </span>
        </div>
        <button
          type="button"
          autoFocus
          onClick={close}
          aria-label="Close fullscreen view"
          className="inline-flex h-9 w-9 items-center justify-center border border-white/20 text-[#F5F5F5] transition-colors hover:border-[#E47A35] hover:text-[#E47A35] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E47A35]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Fullscreen Photograph Stage */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center p-4 md:p-8">
        {photos.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            aria-label="Previous photograph"
            className="absolute left-3 z-10 inline-flex h-11 w-11 items-center justify-center border border-white/20 bg-[#080808]/80 text-[#F5F5F5] transition-colors hover:border-[#E47A35] hover:text-[#E47A35] md:left-6"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}

        <img
          src={activePhoto.fullSrc}
          alt={activePhoto.alt}
          width={activePhoto.width}
          height={activePhoto.height}
          onClick={(e) => e.stopPropagation()}
          className="max-h-full max-w-full object-contain select-none"
        />

        {photos.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            aria-label="Next photograph"
            className="absolute right-3 z-10 inline-flex h-11 w-11 items-center justify-center border border-white/20 bg-[#080808]/80 text-[#F5F5F5] transition-colors hover:border-[#E47A35] hover:text-[#E47A35] md:right-6"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Verified File Metadata */}
      <div
        className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-white/10 px-5 py-4 md:px-8"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#8F8F89]">
          Interests · Photography
        </p>
        <dl className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {activePhoto.metadata.map((item) => (
            <div key={item.label} className="space-y-0.5">
              <dt className="font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[#7D7D77]">
                {item.label}
              </dt>
              <dd className="font-mono-tech text-[11px] text-[#E4E4DE]">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>,
    document.body
  );
}

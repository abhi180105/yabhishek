import { type RefObject, useState } from 'react';
import { ChevronUp, X } from 'lucide-react';
import { CHAPTERS } from '../../data/chapters';

interface ChapterTimelineProps {
  activeChapter: number;
  isDark: boolean;
  progressBarRef: RefObject<HTMLDivElement | null>;
  onSelectChapter: (index: number) => void;
}

export function ChapterTimeline({
  activeChapter,
  isDark,
  progressBarRef,
  onSelectChapter,
}: ChapterTimelineProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const current = CHAPTERS[activeChapter] || CHAPTERS[0];

  const barBg = isDark
    ? 'bg-[#080808]/95 border-t border-white/12 text-[#F5F5F5]'
    : 'bg-[#F1F1EF]/95 border-t border-black/12 text-[#101010]';
  const inactiveText = isDark
    ? 'text-[#8C8C88] hover:text-[#F5F5F5]'
    : 'text-[#666662] hover:text-[#101010]';
  const trackBg = isDark ? 'bg-white/15' : 'bg-black/15';

  return (
    <>
      {/* Mobile compact chapter selector drawer */}
      {mobileOpen && (
        <div
          className={`fixed inset-x-0 bottom-[52px] z-40 border-t px-4 py-3 md:hidden ${barBg}`}
          role="dialog"
          aria-label="Chapter selector"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono-tech text-[11px] tracking-[0.12em] text-[#E47A35]">
              EXHIBITION INDEX
            </span>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close chapter menu"
              className="p-1"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {CHAPTERS.map((ch, idx) => {
              const active = idx === activeChapter;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    onSelectChapter(idx);
                    setMobileOpen(false);
                  }}
                  className={`flex items-center gap-2 border px-2.5 py-2 text-left font-mono-tech text-[11px] ${
                    active
                      ? 'border-[#E47A35] text-[#E47A35]'
                      : isDark
                      ? 'border-white/12 text-[#A6A6A2]'
                      : 'border-black/12 text-[#555552]'
                  }`}
                >
                  <span>{ch.index}</span>
                  <span className="truncate">{ch.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Persistent bottom exhibition timeline */}
      <nav
        aria-label="Exhibition chapters"
        className={`fixed inset-x-0 bottom-0 z-30 h-[54px] md:h-[58px] transition-colors duration-500 ${barBg}`}
      >
        {/* Top continuous hairline progress bar updated directly at 60fps via ref */}
        <div className={`relative h-[2px] w-full ${trackBg}`}>
          <div
            ref={progressBarRef}
            className="absolute inset-y-0 left-0 w-full origin-left bg-[#E47A35] will-change-transform"
            style={{ transform: 'scaleX(0.02)' }}
          />
        </div>

        {/* Desktop horizontal timeline */}
        <div className="hidden h-full items-center justify-between px-6 md:flex lg:px-10">
          {CHAPTERS.map((ch, idx) => {
            const active = idx === activeChapter;
            return (
              <button
                key={ch.id}
                type="button"
                aria-current={active ? 'step' : undefined}
                onClick={() => onSelectChapter(idx)}
                className={`group relative flex flex-col items-start justify-center py-1.5 text-left transition-colors duration-300 whitespace-nowrap shrink-0 ${
                  active ? 'text-[#E47A35]' : inactiveText
                }`}
              >
                <span className="flex items-center gap-1.5 font-mono-tech text-[10px] leading-none">
                  <span className={active ? 'text-[#E47A35]' : 'opacity-75'}>{ch.index}</span>
                  <span
                    aria-hidden="true"
                    className={`h-1 w-1 rounded-full bg-[#E47A35] transition-transform duration-300 ${
                      active ? 'scale-100' : 'scale-0'
                    }`}
                  />
                </span>
                <span
                  className={`mt-1 font-mono-tech text-[11px] leading-none tracking-[0.07em] transition-colors duration-300 ${
                    active
                      ? isDark
                        ? 'text-[#F5F5F5] font-medium'
                        : 'text-[#101010] font-medium'
                      : ''
                  }`}
                >
                  {ch.shortLabel}
                </span>
                <span
                  aria-hidden="true"
                  className={`mt-1.5 h-[1.5px] w-full origin-left bg-[#E47A35] transition-transform duration-300 ease-out ${
                    active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100 group-hover:opacity-45'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Mobile compact bar */}
        <div className="flex h-full items-center justify-between px-4 md:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="flex items-center gap-2 font-mono-tech text-xs"
            aria-expanded={mobileOpen}
          >
            <span className="text-[#E47A35]">{current.index}</span>
            <span>{current.shortLabel}</span>
            <ChevronUp className={`h-4 w-4 transition-transform ${mobileOpen ? 'rotate-180' : ''}`} />
          </button>

          <div className="flex items-center gap-3 font-mono-tech text-xs">
            <button
              type="button"
              disabled={activeChapter === 0}
              onClick={() => onSelectChapter(Math.max(0, activeChapter - 1))}
              aria-label="Previous chapter"
              className="px-2 py-1 disabled:opacity-35"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={activeChapter === CHAPTERS.length - 1}
              onClick={() => onSelectChapter(Math.min(CHAPTERS.length - 1, activeChapter + 1))}
              aria-label="Next chapter"
              className="px-2 py-1 disabled:opacity-35"
            >
              Next
            </button>
          </div>
        </div>
      </nav>
    </>
  );
}

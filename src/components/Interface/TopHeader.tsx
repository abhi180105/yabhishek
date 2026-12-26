import { EMAIL_ADDRESS, GITHUB_URL, LINKEDIN_URL, PERSONAL, RESUME_URL } from '../../data/personal';

interface TopHeaderProps {
  isDark: boolean;
  onGoToChapter: (index: number) => void;
}

export function TopHeader({ isDark, onGoToChapter }: TopHeaderProps) {
  const fg = isDark ? 'text-[#F5F5F5]' : 'text-[#101010]';
  const mutedHover = isDark
    ? 'text-[#B8B8B4] hover:text-[#F5F5F5]'
    : 'text-[#4A4A47] hover:text-[#101010]';
  const hairline = isDark ? 'border-white/25' : 'border-black/25';

  return (
    <header
      className={`pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-6 px-5 py-4 transition-colors duration-300 md:px-10 ${fg}`}
    >
      <button
        type="button"
        onClick={() => onGoToChapter(0)}
        className="pointer-events-auto whitespace-nowrap shrink-0 font-secondary text-sm font-medium tracking-tight transition-opacity hover:opacity-75"
      >
        {PERSONAL.fullName}
      </button>

      <nav
        aria-label="Primary links"
        className="pointer-events-auto flex items-center gap-4 md:gap-6"
      >
        <a
          href={`mailto:${EMAIL_ADDRESS}`}
          className={`hidden sm:inline-block whitespace-nowrap shrink-0 text-xs transition-colors hover:underline underline-offset-4 ${mutedHover}`}
        >
          Email
        </a>
        <a
          href={LINKEDIN_URL}
          target="_blank"
          rel="noreferrer"
          className={`hidden md:inline-block whitespace-nowrap shrink-0 text-xs transition-colors hover:underline underline-offset-4 ${mutedHover}`}
        >
          LinkedIn
        </a>
        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noreferrer"
          className={`hidden md:inline-block whitespace-nowrap shrink-0 text-xs transition-colors hover:underline underline-offset-4 ${mutedHover}`}
        >
          GitHub
        </a>
        <a
          href={RESUME_URL}
          target="_blank"
          rel="noreferrer"
          download="Abhishek_Yadav_Resume.pdf"
          className={`whitespace-nowrap shrink-0 border-b pb-0.5 font-mono-tech text-[11px] uppercase tracking-[0.08em] transition-colors hover:border-[#E47A35] hover:text-[#E47A35] ${hairline} ${fg}`}
        >
          Resume
        </a>
        <button
          type="button"
          onClick={() => onGoToChapter(7)}
          className={`whitespace-nowrap shrink-0 text-xs font-medium transition-colors hover:underline underline-offset-4 ${fg}`}
        >
          Contact
        </button>
      </nav>
    </header>
  );
}

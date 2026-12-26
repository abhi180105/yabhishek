import type { ContactLink } from '../../data/personal';

interface ContactLogoProps {
  id: ContactLink['id'];
  className?: string;
}

/**
 * Crisp monochrome inline SVG logos for the Contact channels.
 * Uses currentColor so theme ink and GSAP hover accents inherit cleanly.
 */
export function ContactLogo({ id, className = 'h-4 w-4' }: ContactLogoProps) {
  switch (id) {
    case 'email':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect
            x="2.5"
            y="4.5"
            width="19"
            height="15"
            rx="2.4"
            stroke="currentColor"
            strokeWidth="1.9"
          />
          <path
            d="M3.4 6.2L12 12.6L20.6 6.2"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'linkedin':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          className={className}
        >
          <path d="M19.44 3H4.56C3.7 3 3 3.68 3 4.52v14.96C3 20.32 3.7 21 4.56 21h14.88c.86 0 1.56-.68 1.56-1.52V4.52C21 3.68 20.3 3 19.44 3ZM8.34 18.34H5.67V9.75h2.67v8.59ZM7 8.58a1.55 1.55 0 1 1 0-3.1 1.55 1.55 0 0 1 0 3.1Zm11.34 9.76h-2.67v-4.18c0-1-.02-2.28-1.39-2.28-1.39 0-1.6 1.09-1.6 2.21v4.25h-2.67V9.75h2.56v1.17h.04c.36-.67 1.23-1.39 2.53-1.39 2.7 0 3.2 1.78 3.2 4.09v4.72Z" />
        </svg>
      );

    case 'github':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          className={className}
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.2C6.59 2.2 2.2 6.59 2.2 12c0 4.33 2.81 8 6.7 9.3.49.09.67-.21.67-.47 0-.23-.01-.85-.01-1.66-2.73.59-3.3-1.31-3.3-1.31-.45-1.13-1.09-1.43-1.09-1.43-.89-.61.07-.6.07-.6.98.07 1.5 1.01 1.5 1.01.87 1.5 2.29 1.06 2.85.81.09-.63.34-1.06.62-1.31-2.18-.25-4.47-1.09-4.47-4.85 0-1.07.38-1.95 1.01-2.63-.1-.25-.44-1.25.1-2.6 0 0 .82-.26 2.7 1.01a9.42 9.42 0 0 1 4.92 0c1.87-1.27 2.69-1.01 2.69-1.01.54 1.35.2 2.35.1 2.6.63.68 1.01 1.56 1.01 2.63 0 3.77-2.3 4.6-4.48 4.84.35.3.66.9.66 1.82 0 1.31-.01 2.37-.01 2.69 0 .26.18.57.68.47A9.8 9.8 0 0 0 21.8 12c0-5.41-4.39-9.8-9.8-9.8Z"
          />
        </svg>
      );

    case 'resume':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <path
            d="M14 2.75H7.2A2.2 2.2 0 0 0 5 4.95v14.1a2.2 2.2 0 0 0 2.2 2.2h9.6a2.2 2.2 0 0 0 2.2-2.2V7.75L14 2.75Z"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinejoin="round"
          />
          <path
            d="M13.6 2.9V8h5.1"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.6 12.6h6.8M8.6 16h4.6"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

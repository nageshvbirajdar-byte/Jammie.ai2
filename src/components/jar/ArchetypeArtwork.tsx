import type { BusinessArchetypeId } from '../../types/jammie.ts';

interface ArchetypeIconProps {
  archetypeId: BusinessArchetypeId | undefined;
  className?: string;
}

export function ArchetypeIcon({
  archetypeId = 'hidden_gem',
  className = 'h-14 w-14',
}: ArchetypeIconProps) {
  switch (archetypeId) {
    case 'hidden_gem':
      return (
        <svg
          viewBox="0 0 64 64"
          className={className}
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="#FFF4E2"
            stroke="#1E1412"
            strokeWidth="3.5"
          />
          <polygon
            points="18,22 46,22 53,31 32,51 11,31"
            fill="#D7192F"
            stroke="#1E1412"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M11 31H53M23 22L32 51L41 22"
            stroke="#FFF4E2"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="48" cy="14" r="3.5" fill="#F5A54A" />
        </svg>
      );
    case 'local_legend':
      return (
        <svg
          viewBox="0 0 64 64"
          className={className}
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="#FFF4E2"
            stroke="#1E1412"
            strokeWidth="3.5"
          />
          <path
            d="M32 12C22.6 12 15 19.6 15 29C15 41.2 32 53 32 53C32 53 49 41.2 49 29C49 19.6 41.4 12 32 12Z"
            fill="#D7192F"
            stroke="#1E1412"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M32 20L34.7 25.5L40.8 26.4L36.4 30.7L37.4 36.8L32 33.9L26.6 36.8L27.6 30.7L23.2 26.4L29.3 25.5L32 20Z"
            fill="#FFF4E2"
            stroke="#1E1412"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'category_shaker':
      return (
        <svg
          viewBox="0 0 64 64"
          className={className}
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="#FFF4E2"
            stroke="#1E1412"
            strokeWidth="3.5"
          />
          <path
            d="M36 10L18 34H31L27 54L46 29H33L36 10Z"
            fill="#D7192F"
            stroke="#1E1412"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="15" cy="19" r="3" fill="#F5A54A" />
          <circle cx="49" cy="46" r="3" fill="#F5A54A" />
        </svg>
      );
    case 'trust_builder':
      return (
        <svg
          viewBox="0 0 64 64"
          className={className}
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="#FFF4E2"
            stroke="#1E1412"
            strokeWidth="3.5"
          />
          <path
            d="M32 12L49 18.5V31.5C49 42.3 41.5 49.6 32 53C22.5 49.6 15 42.3 15 31.5V18.5L32 12Z"
            fill="#D7192F"
            stroke="#1E1412"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M23.5 32.5L29.5 38.5L41.5 25.5"
            stroke="#FFF4E2"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'quiet_powerhouse':
      return (
        <svg
          viewBox="0 0 64 64"
          className={className}
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="#FFF4E2"
            stroke="#1E1412"
            strokeWidth="3.5"
          />
          <rect
            x="14"
            y="38"
            width="36"
            height="10"
            rx="2"
            fill="#1E1412"
          />
          <rect
            x="18"
            y="26"
            width="28"
            height="10"
            rx="2"
            fill="#D7192F"
            stroke="#1E1412"
            strokeWidth="2.5"
          />
          <circle
            cx="32"
            cy="17"
            r="6"
            fill="#F5A54A"
            stroke="#1E1412"
            strokeWidth="2.5"
          />
        </svg>
      );
    case 'crowd_pleaser':
      return (
        <svg
          viewBox="0 0 64 64"
          className={className}
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="#FFF4E2"
            stroke="#1E1412"
            strokeWidth="3.5"
          />
          <path
            d="M14 44L12 22L24 31L32 17L40 31L52 22L50 44H14Z"
            fill="#D7192F"
            stroke="#1E1412"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="14" r="3.2" fill="#F5A54A" stroke="#1E1412" strokeWidth="1.5" />
          <rect x="14" y="44" width="36" height="5" rx="1.5" fill="#F5A54A" stroke="#1E1412" strokeWidth="2" />
        </svg>
      );
    case 'attention_thief':
      return (
        <svg
          viewBox="0 0 64 64"
          className={className}
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="#FFF4E2"
            stroke="#1E1412"
            strokeWidth="3.5"
          />
          <path
            d="M10 32C15.5 21 23.5 17 32 17C40.5 17 48.5 21 54 32C48.5 43 40.5 47 32 47C23.5 47 15.5 43 10 32Z"
            fill="#FFF4E2"
            stroke="#1E1412"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="32" r="9.5" fill="#D7192F" stroke="#1E1412" strokeWidth="2.8" />
          <circle cx="35" cy="29" r="3" fill="#FFF4E2" />
        </svg>
      );
    case 'next_big_thing':
      return (
        <svg
          viewBox="0 0 64 64"
          className={className}
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="#FFF4E2"
            stroke="#1E1412"
            strokeWidth="3.5"
          />
          <path
            d="M32 12L44 29H36V49H28V29H20L32 12Z"
            fill="#D7192F"
            stroke="#1E1412"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M16 40L21 43M48 40L43 43" stroke="#F5A54A" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'comeback_story':
    default:
      return (
        <svg
          viewBox="0 0 64 64"
          className={className}
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="#FFF4E2"
            stroke="#1E1412"
            strokeWidth="3.5"
          />
          <path
            d="M46 25C43 18.5 36.8 15 30 16C21 17.3 15 25.5 16 34.5C17 43.5 25 49.5 34 48.5C40.6 47.8 46 43.3 48 37"
            stroke="#D7192F"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <polygon
            points="49,15 51,28 38,26"
            fill="#F5A54A"
            stroke="#1E1412"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function JarToastStamp({ className = 'h-9 w-12' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 56 42"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      {/* Small jam jar */}
      <rect
        x="4"
        y="12"
        width="22"
        height="26"
        rx="4"
        fill="#D7192F"
        stroke="#1E1412"
        strokeWidth="2.5"
      />
      <rect
        x="6"
        y="6"
        width="18"
        height="6"
        rx="2"
        fill="#F5A54A"
        stroke="#1E1412"
        strokeWidth="2.2"
      />
      <rect
        x="8"
        y="19"
        width="14"
        height="11"
        rx="1.5"
        fill="#FFF4E2"
        stroke="#1E1412"
        strokeWidth="1.5"
      />
      {/* Small toast slice */}
      <path
        d="M27 17C27 13.5 30 11 35 11H43C48 11 51 13.5 51 17C51 19 49.5 20.5 49 22V35C49 36.7 47.7 38 46 38H32C30.3 38 29 36.7 29 35V22C28.5 20.5 27 19 27 17Z"
        fill="#FFF4E2"
        stroke="#1E1412"
        strokeWidth="2.5"
      />
      <rect x="33" y="20" width="12" height="11" rx="2" fill="#D7192F" />
    </svg>
  );
}

interface JammieMascotProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  tone?: 'dark' | 'light';
  className?: string;
}

export function JammieMascotBadge({
  size = 'sm',
  tone = 'dark',
  className = '',
}: JammieMascotProps) {
  const dims =
    size === 'xs'
      ? 'w-7 h-7 rounded-lg'
      : size === 'sm'
        ? 'w-9 h-9 rounded-xl'
        : size === 'md'
          ? 'w-11 h-11 rounded-xl'
          : size === 'lg'
            ? 'w-12 h-12 sm:w-14 sm:h-14 rounded-2xl'
            : 'w-16 h-16 rounded-2xl';

  const frameClass =
    tone === 'light'
      ? 'border-2 border-[#1E1412] bg-gradient-to-b from-[#EC223A] to-[#B50E22] shadow-[0_3px_0_#1E1412,0_6px_12px_rgba(30,20,18,0.2)]'
      : 'border-2 border-[#FFF4E2] bg-gradient-to-b from-[#EC223A] to-[#B50E22] shadow-[0_3px_0_#120B0A]';

  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden shrink-0 ${frameClass} ${dims} ${className}`}
    >
      <img
        src="/assets/jammie-mascot.png"
        alt="Jammie Mascot"
        className="w-full h-full object-cover"
      />
    </span>
  );
}

interface JammieWordmarkProps {
  className?: string;
  heightClass?: string;
}

export function JammieWordmark({
  className = 'text-[#FFF4E2]',
  heightClass = 'h-8 sm:h-9',
}: JammieWordmarkProps) {
  return (
    <span className={`inline-flex items-center shrink-0 ${className}`}>
      <span
        aria-hidden="true"
        className={`jammie-wordmark jammie-wordmark-center aspect-[900/726] ${heightClass}`}
      />
      <span className="sr-only">jammie.ai</span>
    </span>
  );
}

export function JammieBrandLockup({
  size = 'standard',
  tone = 'dark',
  className = '',
}: {
  size?: 'compact' | 'standard' | 'prominent';
  tone?: 'dark' | 'light';
  className?: string;
}) {
  const mascotSize =
    size === 'prominent' ? 'lg' : size === 'compact' ? 'sm' : 'md';
  const wordmarkHeight =
    size === 'prominent'
      ? 'h-11 sm:h-12'
      : size === 'compact'
        ? 'h-8'
        : 'h-9 sm:h-10';
  const wordmarkColor =
    tone === 'light'
      ? 'text-[#160C0A] drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]'
      : 'text-[#FFF9F0]';

  return (
    <span className={`inline-flex items-center gap-3.5 sm:gap-4 ${className}`}>
      <JammieMascotBadge size={mascotSize} tone={tone} />
      <JammieWordmark
        className={wordmarkColor}
        heightClass={wordmarkHeight}
      />
    </span>
  );
}

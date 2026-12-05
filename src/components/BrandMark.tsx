interface JammieMascotProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export function JammieMascotBadge({
  size = 'sm',
  className = '',
}: JammieMascotProps) {
  const dims =
    size === 'xs'
      ? 'w-7 h-7 rounded-lg'
      : size === 'sm'
        ? 'w-9 h-9 rounded-xl'
        : size === 'md'
          ? 'w-12 h-12 rounded-2xl'
          : 'w-16 h-16 rounded-2xl';

  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden border-2 border-[#FFF4E2] bg-[#D7192F] shadow-sm shrink-0 ${dims} ${className}`}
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
  heightClass = 'h-6 w-[108px]',
}: JammieWordmarkProps) {
  return (
    <span className={`inline-flex items-center ${className}`}>
      <span
        aria-hidden="true"
        className={`jammie-wordmark ${heightClass}`}
      />
      <span className="sr-only">jammie.ai</span>
    </span>
  );
}

export function JammieBrandLockup({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <JammieMascotBadge size={compact ? 'xs' : 'sm'} />
      <JammieWordmark
        className="text-[#FFF4E2]"
        heightClass={compact ? 'h-5 w-[90px]' : 'h-6 w-[108px]'}
      />
    </span>
  );
}

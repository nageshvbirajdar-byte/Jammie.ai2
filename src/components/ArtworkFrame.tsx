import { JammieMascotBadge } from './BrandMark.tsx';

interface ArtworkFrameProps {
  variant?: 'detective' | 'radar';
  className?: string;
}

export function ArtworkFrame({
  variant = 'detective',
  className = '',
}: ArtworkFrameProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center bg-[#281B18] border border-[#3F2D28] rounded-3xl p-6 text-center gap-3 ${className}`}
      aria-label="Jammie Mascot showcase"
    >
      <JammieMascotBadge size="lg" />
      <span className="font-mono text-xs font-bold text-[#FF8FA3] uppercase tracking-wider">
        {variant === 'radar' ? 'jammie blind-spot radar' : 'jammie · fresh ideas spread daily'}
      </span>
    </div>
  );
}

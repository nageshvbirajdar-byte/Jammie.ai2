import { ExternalLink } from 'lucide-react';
import { sanitizeExternalHref } from '../../lib/share.ts';
import type { EvidenceOrigin, EvidenceTag } from '../../types/jammie.ts';

const ORIGIN_META: Record<
  EvidenceOrigin,
  { label: string; classes: string }
> = {
  founder_input: {
    label: 'Founder input',
    classes: 'bg-[#F4E7D2] text-[#1E1412] border-[#C98A3D]',
  },
  website_signal: {
    label: 'Website signal',
    classes: 'bg-[#E9F7EE] text-[#1F7A3A] border-[#78C794]',
  },
  live_research: {
    label: 'Live research',
    classes: 'bg-[#E9F7EE] text-[#1F7A3A] border-[#78C794]',
  },
  ai_hypothesis: {
    label: 'AI hypothesis',
    classes: 'bg-[#FDECEF] text-[#B3122A] border-[#F49EB0]',
  },
};

export function OriginBadge({
  origin,
  compact = false,
}: {
  origin: EvidenceOrigin;
  compact?: boolean;
}) {
  const meta = ORIGIN_META[origin];
  return (
    <span
      className={`inline-flex items-center rounded-md border font-mono font-bold uppercase ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      } ${meta.classes}`}
    >
      {meta.label}
    </span>
  );
}

export function EvidenceBadge({
  tag,
  confidence,
  origin,
  compact = false,
}: {
  tag: EvidenceTag | string;
  confidence?: string;
  origin?: EvidenceOrigin;
  compact?: boolean;
}) {
  const styles = origin
    ? ORIGIN_META[origin].classes
    : tag === 'fact'
      ? 'bg-[#E9F7EE] text-[#1F7A3A] border-[#78C794]'
      : tag === 'estimate'
        ? 'bg-[#FDF4E3] text-[#8E5718] border-[#E4B878]'
        : 'bg-[#FDECEF] text-[#B3122A] border-[#F49EB0]';

  const label = origin
    ? ORIGIN_META[origin].label
    : tag === 'fact'
      ? 'Live research'
      : tag === 'estimate'
        ? 'Estimate'
        : 'AI hypothesis';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-mono font-bold uppercase ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      } ${styles}`}
    >
      <span>{label}</span>
      {confidence && <span>· {confidence}</span>}
    </span>
  );
}

export function SourceLinkChip({
  sourceName,
  sourceUrl,
  dark = false,
}: {
  sourceName?: string;
  sourceUrl?: string;
  dark?: boolean;
}) {
  const href = sanitizeExternalHref(sourceUrl);
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`font-mono text-[11px] inline-flex items-center gap-1 underline underline-offset-4 transition-colors ${
        dark
          ? 'text-[#F5A54A] hover:text-[#FFF4E2]'
          : 'text-[#1E1412] hover:text-[#D7192F]'
      }`}
    >
      <span>{(sourceName || 'Verified source').slice(0, 38)}</span>
      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
    </a>
  );
}

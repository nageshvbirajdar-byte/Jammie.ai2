import { ExternalLink } from 'lucide-react';
import { sanitizeExternalHref } from '../../lib/share.ts';
import type { EvidenceTag } from '../../types/jammie.ts';

export function EvidenceBadge({
  tag,
  confidence,
  compact = false,
}: {
  tag: EvidenceTag | string;
  confidence?: string;
  compact?: boolean;
}) {
  const styles =
    tag === 'fact'
      ? 'bg-[#E9F7EE] text-[#1F7A3A] border-[#78C794]'
      : tag === 'estimate'
        ? 'bg-[#FDF4E3] text-[#8E5718] border-[#E4B878]'
        : 'bg-[#FDECEF] text-[#B3122A] border-[#F49EB0]';

  const label =
    tag === 'fact'
      ? 'Verified Fact'
      : tag === 'estimate'
        ? 'Estimate'
        : 'AI Hypothesis';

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

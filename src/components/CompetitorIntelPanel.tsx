import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Coins,
  ExternalLink,
  Layers,
  Loader2,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { sanitizeExternalHref } from '../lib/share.ts';
import type {
  CompetitorDeepIntel,
  CompetitorItem,
  FounderProfile,
} from '../types/jammie.ts';
import { EvidenceBadge } from './gates/GateHelpers.tsx';

interface CompetitorIntelPanelProps {
  competitor: CompetitorItem | null;
  profile: FounderProfile;
  isEnriching: boolean;
  enrichError: string | null;
  onRequestDeepAnalysis: (competitor: CompetitorItem) => void;
  onAskJammieAbout: (competitor: CompetitorItem) => void;
}

type SectionKey = 'all' | 'stronger' | 'weStronger' | 'special' | 'opportunity' | 'financial';
type DimKey = Exclude<SectionKey, 'all'>;

const COMPARISON_DIMENSIONS: Array<{
  key: DimKey;
  code: string;
  shortLabel: string;
  title: string;
}> = [
  {
    key: 'stronger',
    code: 'A',
    shortLabel: 'Their Edge',
    title: 'A. Their Edge',
  },
  {
    key: 'weStronger',
    code: 'B',
    shortLabel: 'Your Edge',
    title: 'B. Your Edge',
  },
  {
    key: 'special',
    code: 'C',
    shortLabel: 'Special Move',
    title: 'C. Their Special Move',
  },
  {
    key: 'opportunity',
    code: 'D',
    shortLabel: 'Opportunity',
    title: 'D. The Opportunity',
  },
  {
    key: 'financial',
    code: 'E',
    shortLabel: 'Financials',
    title: 'E. Financial Comparison',
  },
];

function buildFallbackIntel(
  comp: CompetitorItem,
  profile: FounderProfile
): CompetitorDeepIntel {
  return {
    strongerThanYou: [
      {
        area: 'Established Advantage',
        summary: comp.strengths || comp.positioning,
        evidence: comp.relevanceReason,
        tag: comp.tag,
      },
    ],
    youStrongerThanThem: [
      {
        area: 'Where You Win',
        summary:
          comp.gaps ||
          `Sharper direct focus on ${profile.targetCustomer} without legacy bloat.`,
        tag: 'hypothesis',
      },
    ],
    whatMakesThemSpecial: [
      {
        area: 'Signature Play',
        summary: comp.positioning,
        tag: comp.tag,
      },
    ],
    whatYouCanLearn: [
      {
        what: `Claim the gap ${comp.name} leaves open`,
        why: 'Buyers pick whichever option feels tailored to their immediate friction.',
        evidence: comp.gaps || comp.relevanceReason,
        how: `Lead with your sharpest contrast against ${comp.name} on page one or outreach.`,
        metric: 'Track reply or trial lift over 14 days.',
      },
    ],
    financialIntelligence: {
      availability: 'unavailable',
      summary:
        'Verified private revenue and profit margins are not publicly disclosed.',
      pricingComparison: comp.publicPricing
        ? `Observed public pricing: ${comp.publicPricing}`
        : undefined,
      confidence: 'low',
      limitationNote:
        comp.limitationNote ||
        'Run Deep Teardown to check for published pricing tiers or reputable financial filings.',
      sources: comp.sourceUrl
        ? [
            {
              sourceName: comp.sourceName || 'Verified source',
              sourceUrl: comp.sourceUrl,
              accessedAt: comp.accessedAt || new Date().toISOString(),
            },
          ]
        : [],
    },
    generatedAt: new Date().toISOString(),
    isEnriched: false,
    sources: [],
  };
}

export function CompetitorIntelPanel({
  competitor,
  profile,
  isEnriching,
  enrichError,
  onRequestDeepAnalysis,
  onAskJammieAbout,
}: CompetitorIntelPanelProps) {
  const [section, setSection] = useState<SectionKey>('all');

  if (!competitor) {
    return (
      <div className="jammie-card-cream rounded-3xl p-6 sm:p-7 space-y-3">
        <div className="font-mono text-xs font-bold uppercase text-[#D7192F]">
          Side-by-Side Comparison
        </div>
        <h3 className="font-display text-3xl font-black uppercase text-[#1E1412]">
          Pick any orbiting rival
        </h3>
        <p className="text-sm text-[#6E5A4C] leading-relaxed">
          Click or hover a competitor seal around your business to compare edges, special moves, the opening they leave you, and verified pricing.
        </p>
      </div>
    );
  }

  const intel = competitor.deepIntel ?? buildFallbackIntel(competitor, profile);
  const placeHref = sanitizeExternalHref(competitor.placeUri);
  const sourceHref = sanitizeExternalHref(competitor.sourceUrl);
  const fin = intel.financialIntelligence;

  const show = (k: DimKey) => section === 'all' || section === k;

  return (
    <div className="jammie-card-cream rounded-3xl p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="space-y-2.5 border-b-2 border-[#DFCBB1] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold uppercase text-[#D7192F]">
            {competitor.category.replace('_', ' ')} Rival
            {competitor.isMultiBranch ? ' · Multi-Branch' : ''}
          </span>
          <EvidenceBadge tag={competitor.tag} compact />
        </div>

        <h3 className="font-display text-3xl sm:text-4xl font-black uppercase text-[#1E1412] leading-none">
          {competitor.name}
        </h3>

        <p className="text-sm text-[#3D2E29] leading-snug">
          {competitor.positioning}
        </p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#6E5A4C]">
          {(competitor.address || competitor.cityRegion) && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#D7192F]" aria-hidden="true" />
              <span>{competitor.address || competitor.cityRegion}</span>
            </span>
          )}
          {typeof competitor.distanceKm === 'number' && (
            <span className="font-bold text-[#1E1412] tabular-nums">
              · {competitor.distanceKm} km away
            </span>
          )}
          {competitor.branchCountNote && (
            <span className="inline-flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{competitor.branchCountNote}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {competitor.category !== 'status_quo' && (
            <button
              type="button"
              onClick={() => onRequestDeepAnalysis(competitor)}
              disabled={isEnriching}
              className="jammie-btn-primary px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 min-h-[40px]"
            >
              {isEnriching ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Running Deep Teardown...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {intel.isEnriched ? 'Refresh Teardown' : 'Deep Teardown'}
                  </span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => onAskJammieAbout(competitor)}
            className="jammie-btn-secondary px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer min-h-[40px]"
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ask Jammie</span>
          </button>

          {(placeHref || sourceHref) && (
            <a
              href={placeHref || sourceHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs underline underline-offset-4 text-[#1E1412] hover:text-[#D7192F] inline-flex items-center gap-1 ml-auto"
            >
              <span>{placeHref ? 'Map Place' : competitor.sourceName || 'Source'}</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          )}
        </div>

        {enrichError && (
          <p className="text-xs font-semibold text-[#D7192F]">{enrichError}</p>
        )}
      </div>

      {/* Clean A–E Lens Selector Pills */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSection('all')}
          className={`px-3 py-1.5 rounded-full font-mono text-[11px] font-bold border cursor-pointer transition-colors ${
            section === 'all'
              ? 'bg-[#D7192F] text-[#FFF4E2] border-[#1E1412]'
              : 'bg-[#FFF9F0] text-[#1E1412] border-[#DFCBB1] hover:border-[#1E1412]'
          }`}
        >
          All (A–E)
        </button>
        {COMPARISON_DIMENSIONS.map((dim) => {
          const active = section === dim.key;
          return (
            <button
              key={dim.key}
              type="button"
              onClick={() => setSection(active ? 'all' : dim.key)}
              className={`px-3 py-1.5 rounded-full font-mono text-[11px] font-bold border cursor-pointer transition-colors ${
                active
                  ? 'bg-[#1E1412] text-[#FFF4E2] border-[#1E1412]'
                  : 'bg-[#FFF9F0] text-[#1E1412] border-[#DFCBB1] hover:border-[#1E1412]'
              }`}
            >
              {dim.code}. {dim.shortLabel}
            </button>
          );
        })}
      </div>

      {/* A–E Comparison Cards */}
      <div className="space-y-3.5 max-h-[540px] overflow-y-auto pr-1">
        {/* A. THEIR EDGE */}
        {show('stronger') && (
          <section className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 space-y-2.5">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#D7192F]">
              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>A. Their Edge</span>
            </div>
            <div className="space-y-2.5">
              {intel.strongerThanYou.map((pt, i) => (
                <div
                  key={i}
                  className="text-xs space-y-1 pb-2 border-b border-[#F4E7D2] last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-[#1E1412]">{pt.area}</strong>
                    <EvidenceBadge tag={pt.tag} compact />
                  </div>
                  <p className="text-[#3D2E29] leading-relaxed">{pt.summary}</p>
                  {pt.evidence && (
                    <p className="text-[11px] text-[#6E5A4C] italic">
                      Signal: {pt.evidence}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* B. YOUR EDGE */}
        {show('weStronger') && (
          <section className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 space-y-2.5">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#1F7A3A]">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>B. Your Edge</span>
            </div>
            <div className="space-y-2.5">
              {intel.youStrongerThanThem.map((pt, i) => (
                <div
                  key={i}
                  className="text-xs space-y-1 pb-2 border-b border-[#F4E7D2] last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-[#1E1412]">{pt.area}</strong>
                    <EvidenceBadge tag={pt.tag} compact />
                  </div>
                  <p className="text-[#3D2E29] leading-relaxed">{pt.summary}</p>
                  {pt.evidence && (
                    <p className="text-[11px] text-[#6E5A4C] italic">
                      Basis: {pt.evidence}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* C. THEIR SPECIAL MOVE */}
        {show('special') && (
          <section className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 space-y-2.5">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#8E5718]">
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>C. Their Special Move</span>
            </div>
            <div className="space-y-2.5">
              {intel.whatMakesThemSpecial.map((pt, i) => (
                <div
                  key={i}
                  className="text-xs space-y-1 pb-2 border-b border-[#F4E7D2] last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-[#1E1412]">{pt.area}</strong>
                    <EvidenceBadge tag={pt.tag} compact />
                  </div>
                  <p className="text-[#3D2E29] leading-relaxed">{pt.summary}</p>
                  {pt.evidence && (
                    <p className="text-[11px] text-[#6E5A4C] italic">
                      Observed: {pt.evidence}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* D. THE OPPORTUNITY */}
        {show('opportunity') && (
          <section className="rounded-2xl border-2 border-[#1E1412] bg-[#FDF4E3] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#D7192F]">
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>D. The Opportunity</span>
              </div>
            </div>
            <div className="space-y-3">
              {intel.whatYouCanLearn.map((lesson, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-[#DFCBB1] bg-[#FFF9F0] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm text-[#1E1412]">{lesson.what}</strong>
                    {lesson.effort && (
                      <span className="font-mono text-[10px] font-bold text-[#6E5A4C]">
                        {lesson.effort}
                      </span>
                    )}
                  </div>
                  <p className="text-[#3D2E29]">
                    <strong>Why it opens up:</strong> {lesson.why}
                  </p>
                  <p className="text-[#1E1412]">
                    <strong>Next step:</strong> {lesson.how}
                  </p>
                  <p className="font-mono text-[11px] text-[#1F7A3A]">
                    Metric: {lesson.metric}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* E. FINANCIAL COMPARISON */}
        {show('financial') && (
          <section className="rounded-2xl border border-[#DFCBB1] bg-[#F4E7D2] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#1E1412]">
                {fin.availability === 'unavailable' ? (
                  <TrendingDown className="w-3.5 h-3.5 text-[#6E5A4C]" aria-hidden="true" />
                ) : (
                  <Coins className="w-3.5 h-3.5 text-[#D7192F]" aria-hidden="true" />
                )}
                <span>E. Financial Comparison</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold uppercase ${
                  fin.availability === 'verified_public'
                    ? 'bg-[#E9F7EE] text-[#1F7A3A] border-[#78C794]'
                    : fin.availability === 'directional_estimate'
                      ? 'bg-[#FDF4E3] text-[#8E5718] border-[#E4B878]'
                      : 'bg-[#FFF9F0] text-[#6E5A4C] border-[#DFCBB1]'
                }`}
              >
                {fin.availability === 'verified_public'
                  ? 'Verified Public Data'
                  : fin.availability === 'directional_estimate'
                    ? 'Estimate'
                    : 'Not Disclosed'}
              </span>
            </div>

            <p className="text-xs text-[#1E1412] leading-relaxed">{fin.summary}</p>

            {(fin.revenueNote || fin.marginNote || fin.pricingComparison || fin.unitEconomicsNote) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {fin.revenueNote && (
                  <div className="rounded-lg bg-[#FFF9F0] p-2.5 border border-[#DFCBB1]">
                    <span className="font-mono text-[10px] font-bold uppercase text-[#6E5A4C] block">
                      Revenue Disclosure
                    </span>
                    <span className="text-[#1E1412] tabular-nums">{fin.revenueNote}</span>
                  </div>
                )}
                {fin.marginNote && (
                  <div className="rounded-lg bg-[#FFF9F0] p-2.5 border border-[#DFCBB1]">
                    <span className="font-mono text-[10px] font-bold uppercase text-[#6E5A4C] block">
                      Margin Signal
                    </span>
                    <span className="text-[#1E1412] tabular-nums">{fin.marginNote}</span>
                  </div>
                )}
                {fin.pricingComparison && (
                  <div className="rounded-lg bg-[#FFF9F0] p-2.5 border border-[#DFCBB1]">
                    <span className="font-mono text-[10px] font-bold uppercase text-[#6E5A4C] block">
                      Public Pricing
                    </span>
                    <span className="text-[#1E1412] tabular-nums">{fin.pricingComparison}</span>
                  </div>
                )}
                {fin.unitEconomicsNote && (
                  <div className="rounded-lg bg-[#FFF9F0] p-2.5 border border-[#DFCBB1]">
                    <span className="font-mono text-[10px] font-bold uppercase text-[#6E5A4C] block">
                      Economics Note
                    </span>
                    <span className="text-[#1E1412]">{fin.unitEconomicsNote}</span>
                  </div>
                )}
              </div>
            )}

            <p className="text-[11px] text-[#6E5A4C] italic">
              {fin.limitationNote}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

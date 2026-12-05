import { useMemo, useState } from 'react';
import {
  Bookmark,
  Flame,
  MessageSquare,
  Radar,
} from 'lucide-react';
import type {
  BlindSpotReveal,
  CustomerReveal,
  FounderProfile,
  OpportunityItem,
} from '../../types/jammie.ts';
import { EvidenceBadge, SourceLinkChip } from './GateHelpers.tsx';

interface GateBlindSpotProps {
  profile: FounderProfile;
  blindSpot: BlindSpotReveal;
  customer: CustomerReveal;
  opportunities: OpportunityItem[];
  onUpdateOpportunityStatus: (
    oppId: string,
    status: OpportunityItem['status']
  ) => void;
  onExploreOpportunity: (opp: OpportunityItem) => void;
}

const RADAR_SECTORS: Array<{
  id: BlindSpotReveal['category'];
  label: string;
  angleDeg: number;
}> = [
  { id: 'positioning_gap', label: 'Positioning', angleDeg: -90 },
  { id: 'underserved_segment', label: 'Segment', angleDeg: -18 },
  { id: 'competitor_weakness', label: 'Rival Gap', angleDeg: 54 },
  { id: 'distribution_mismatch', label: 'Channel', angleDeg: 126 },
  { id: 'market_shift', label: 'Local / Shift', angleDeg: 198 },
];

interface RadarSignalItem {
  id: string;
  rank: number;
  title: string;
  categoryLabel: string;
  sectorId: BlindSpotReveal['category'];
  whatMissing: string;
  whyMatters: string;
  evidenceSupports: string;
  tag: BlindSpotReveal['tag'];
  confidence: BlindSpotReveal['confidence'];
  nextTry: string;
  unknowns?: string;
  sources: BlindSpotReveal['sources'];
  linkedOpportunity?: OpportunityItem;
}

export function GateBlindSpot({
  profile,
  blindSpot,
  customer,
  opportunities,
  onUpdateOpportunityStatus,
  onExploreOpportunity,
}: GateBlindSpotProps) {
  const signalItems: RadarSignalItem[] = useMemo(() => {
    const items: RadarSignalItem[] = [
      {
        id: 'primary-blindspot',
        rank: 1,
        title: blindSpot.title,
        categoryLabel: blindSpot.category.replace(/_/g, ' '),
        sectorId: blindSpot.category,
        whatMissing: blindSpot.explanation,
        whyMatters:
          opportunities[0]?.whyItMatters ||
          `Keeps ${profile.targetCustomer} defaulting to familiar alternatives instead of picking you.`,
        evidenceSupports: blindSpot.evidenceSummary,
        tag: blindSpot.tag,
        confidence: blindSpot.confidence,
        nextTry:
          opportunities[0]?.suggestedExperiment ||
          'Run one focused test this week directly addressing this gap and measure buyer replies.',
        unknowns: blindSpot.explicitUnknowns,
        sources: blindSpot.sources,
        linkedOpportunity: opportunities[0],
      },
    ];

    opportunities.slice(0, 2).forEach((opp, idx) => {
      const sectorMap: BlindSpotReveal['category'][] = [
        'underserved_segment',
        'competitor_weakness',
        'distribution_mismatch',
      ];
      items.push({
        id: opp.id,
        rank: idx + 2,
        title: opp.title,
        categoryLabel: idx === 0 ? 'Opportunity Wedge' : 'Channel / Rival Opening',
        sectorId: sectorMap[idx] || 'market_shift',
        whatMissing: opp.description,
        whyMatters: opp.whyItMatters,
        evidenceSupports: opp.supportingEvidence,
        tag: opp.tag,
        confidence: opp.confidence,
        nextTry: opp.suggestedExperiment,
        unknowns: opp.assumptions,
        sources: opp.sources,
        linkedOpportunity: opp,
      });
    });

    return items.slice(0, 3);
  }, [blindSpot, opportunities, profile.targetCustomer]);

  const [activeId, setActiveId] = useState<string>(signalItems[0]?.id ?? 'primary-blindspot');

  const activeSignal =
    signalItems.find((item) => item.id === activeId) ?? signalItems[0];

  const primaryConfidenceLabel =
    activeSignal.confidence === 'high'
      ? 'High Confidence'
      : activeSignal.confidence === 'medium'
        ? 'Medium Confidence'
        : 'Low Confidence — Early Hypothesis';

  return (
    <div className="space-y-6">
      {/* Main Interactive Opportunity Radar Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interactive SVG Opportunity Radar */}
        <div className="lg:col-span-5 rounded-3xl border-2 border-[#3F2D28] bg-[#160D0C] p-6 flex flex-col justify-between space-y-5 shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF8FA3] inline-flex items-center gap-1.5">
              <Radar className="w-4 h-4" aria-hidden="true" />
              <span>Spill 04 · Opportunity Radar</span>
            </div>
            <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-[#281B18] border border-[#3F2D28] text-[#F5A54A]">
              Top {signalItems.length} Signals
            </span>
          </div>

          <div className="relative mx-auto w-full max-w-[290px] aspect-square">
            <svg
              viewBox="0 0 260 260"
              className="w-full h-full"
              role="img"
              aria-label="Interactive Opportunity Radar"
            >
              {[40, 72, 104].map((r) => (
                <circle
                  key={r}
                  cx="130"
                  cy="130"
                  r={r}
                  fill="none"
                  stroke="rgba(255,244,226,0.14)"
                  strokeWidth="1.2"
                />
              ))}

              <g className="jammie-radar-sweep">
                <path
                  d="M130 130 L130 26 A104 104 0 0 1 220 78 Z"
                  fill="rgba(215, 25, 47, 0.24)"
                />
              </g>

              {RADAR_SECTORS.map((sec) => {
                const rad = (sec.angleDeg * Math.PI) / 180;
                const outerX = 130 + 104 * Math.cos(rad);
                const outerY = 130 + 104 * Math.sin(rad);
                const labelX = 130 + 118 * Math.cos(rad);
                const labelY = 130 + 118 * Math.sin(rad);
                return (
                  <g key={sec.id}>
                    <line
                      x1="130"
                      y1="130"
                      x2={outerX}
                      y2={outerY}
                      stroke="rgba(255,244,226,0.16)"
                      strokeWidth="1"
                    />
                    <text
                      x={labelX}
                      y={labelY + 3}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                      fill="#BBA99C"
                    >
                      {sec.label}
                    </text>
                  </g>
                );
              })}

              {/* Plotted Curated Signal Blips */}
              {signalItems.map((sig, idx) => {
                const sector =
                  RADAR_SECTORS.find((s) => s.id === sig.sectorId) ??
                  RADAR_SECTORS[idx % RADAR_SECTORS.length];
                const angle = ((sector.angleDeg + idx * 14) * Math.PI) / 180;
                const dist = sig.rank === 1 ? 78 : 54 + idx * 10;
                const bx = 130 + dist * Math.cos(angle);
                const by = 130 + dist * Math.sin(angle);
                const active = activeSignal.id === sig.id;
                return (
                  <g
                    key={sig.id}
                    onClick={() => setActiveId(sig.id)}
                    className="cursor-pointer"
                  >
                    {active && (
                      <circle
                        cx={bx}
                        cy={by}
                        r={15}
                        fill="rgba(255, 143, 163, 0.25)"
                      />
                    )}
                    <circle
                      cx={bx}
                      cy={by}
                      r={active ? 10 : 7}
                      fill={sig.rank === 1 ? '#D7192F' : '#F5A54A'}
                      stroke="#FFF4E2"
                      strokeWidth="2"
                    />
                    <text
                      x={bx}
                      y={by + 3.5}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="900"
                      fontFamily="JetBrains Mono, monospace"
                      fill="#FFF4E2"
                    >
                      {sig.rank}
                    </text>
                  </g>
                );
              })}

              <circle cx="130" cy="130" r="8" fill="#FFF4E2" />
            </svg>
          </div>

          {/* Clickable Curated Blips Selector (Max 3 High-Signal Items) */}
          <div className="space-y-2">
            {signalItems.map((sig) => {
              const active = sig.id === activeSignal.id;
              return (
                <button
                  key={sig.id}
                  type="button"
                  onClick={() => setActiveId(sig.id)}
                  className={`w-full text-left rounded-2xl border px-4 py-3 transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    active
                      ? 'bg-[#D7192F] text-[#FFF4E2] border-[#FFF4E2]'
                      : 'bg-[#281B18] text-[#D9C9BC] border-[#3F2D28] hover:border-[#FF8FA3]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-bold uppercase opacity-80">
                      Signal 0{sig.rank} · {sig.categoryLabel}
                    </div>
                    <div className="font-display text-lg font-black uppercase truncate">
                      {sig.title}
                    </div>
                  </div>
                  <EvidenceBadge tag={sig.tag} compact />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Focused 5-Question Spotlight on Active Blind Spot / Opportunity */}
        <div className="lg:col-span-7 jammie-card-cream rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div className="space-y-3 border-b border-[#DFCBB1] pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#D7192F] inline-flex items-center gap-1.5">
                <Flame className="w-4 h-4" aria-hidden="true" />
                <span>Signal 0{activeSignal.rank} · {activeSignal.categoryLabel}</span>
              </span>
              <EvidenceBadge
                tag={activeSignal.tag}
                confidence={activeSignal.confidence}
                compact
              />
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#1E1412] leading-[0.95]">
              {activeSignal.title}
            </h1>
          </div>

          <div className="space-y-3.5 text-sm">
            <div className="rounded-2xl bg-[#FFF9F0] border border-[#DFCBB1] p-4 space-y-1">
              <div className="font-mono text-[11px] font-bold uppercase text-[#D7192F]">
                1. What You Are Missing
              </div>
              <p className="text-[#1E1412] leading-relaxed font-medium">
                {activeSignal.whatMissing}
              </p>
            </div>

            <div className="rounded-2xl bg-[#FFF9F0] border border-[#DFCBB1] p-4 space-y-1">
              <div className="font-mono text-[11px] font-bold uppercase text-[#8E5718]">
                2. Why It Matters
              </div>
              <p className="text-[#1E1412] leading-relaxed">
                {activeSignal.whyMatters}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-2xl bg-[#F4E7D2] border border-[#DFCBB1] p-4 space-y-1">
                <div className="font-mono text-[11px] font-bold uppercase text-[#6E5A4C]">
                  3. What Evidence Supports It
                </div>
                <p className="text-xs text-[#1E1412] leading-relaxed">
                  {activeSignal.evidenceSupports}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F4E7D2] border border-[#DFCBB1] p-4 space-y-1">
                <div className="font-mono text-[11px] font-bold uppercase text-[#6E5A4C]">
                  4. How Confident Jammie Is
                </div>
                <p className="text-xs font-bold text-[#1E1412]">
                  {primaryConfidenceLabel} ({activeSignal.tag.toUpperCase()})
                </p>
                {activeSignal.unknowns && (
                  <p className="text-[11px] text-[#6E5A4C] leading-snug pt-0.5">
                    Needs check: {activeSignal.unknowns}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-[#E9F7EE] border-2 border-[#1E1412] p-4 space-y-1">
              <div className="font-mono text-[11px] font-bold uppercase text-[#1F7A3A]">
                5. What You Could Try Next
              </div>
              <p className="text-sm font-bold text-[#1E1412] leading-relaxed">
                {activeSignal.nextTry}
              </p>
            </div>
          </div>

          {/* Sources + Actions */}
          <div className="pt-2 border-t border-[#DFCBB1] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {activeSignal.linkedOpportunity && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateOpportunityStatus(
                        activeSignal.linkedOpportunity!.id,
                        activeSignal.linkedOpportunity!.status === 'saved'
                          ? 'unreviewed'
                          : 'saved'
                      )
                    }
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer border-2 border-[#1E1412] ${
                      activeSignal.linkedOpportunity.status === 'saved'
                        ? 'bg-[#1F7A3A] text-[#FFF4E2]'
                        : 'bg-[#D7192F] text-[#FFF4E2]'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {activeSignal.linkedOpportunity.status === 'saved'
                        ? 'Saved to HQ'
                        : 'Save to HQ'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onExploreOpportunity(activeSignal.linkedOpportunity!)
                    }
                    className="jammie-btn-secondary px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Explore with Jammie</span>
                  </button>
                </>
              )}
            </div>

            {activeSignal.sources.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {activeSignal.sources.slice(0, 2).map((src, i) => (
                  <SourceLinkChip
                    key={i}
                    sourceName={src.sourceName}
                    sourceUrl={src.sourceUrl}
                  />
                ))}
              </div>
            )}
          </div>

          {customer.unknownsNote && activeSignal.rank === 1 && (
            <p className="text-[11px] text-[#6E5A4C] italic">
              Customer uncertainty to verify: {customer.unknownsNote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

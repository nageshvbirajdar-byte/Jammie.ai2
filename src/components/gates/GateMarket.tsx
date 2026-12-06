import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  TrendingUp,
} from 'lucide-react';
import type {
  CustomerReveal,
  FounderProfile,
  MarketReveal,
} from '../../types/jammie.ts';
import { CrackJarPrompt, EvidenceBadge, OriginBadge, SourceLinkChip } from './GateHelpers.tsx';

interface GateMarketProps {
  profile: FounderProfile;
  market: MarketReveal;
  customer: CustomerReveal;
  onFindOpportunity: () => void;
  onGoToNextSpill?: () => void;
  onGoToPrevSpill?: () => void;
  onBackToOverview?: () => void;
  onCrackJar?: () => void;
}

type RippleLayer = 'context' | 'trend' | 'opportunity';

export function GateMarket({
  profile,
  market,
  customer,
  onFindOpportunity,
  onGoToNextSpill,
  onGoToPrevSpill,
  onBackToOverview,
  onCrackJar,
}: GateMarketProps) {
  const [activeLayer, setActiveLayer] = useState<RippleLayer>('opportunity');
  const [showWhy, setShowWhy] = useState(false);
  const [showEvidence, setShowEvidence] = useState(false);

  const rippleReadout =
    activeLayer === 'context'
      ? market.marketContext
      : activeLayer === 'trend'
        ? market.demandTrendShift
        : market.opportunityArea;

  return (
    <div className="jammie-card-cream rounded-[2.2rem] p-6 sm:p-9 space-y-6">
      {/* 1. Chapter Eyebrow + One Clear Question */}
      <div className="space-y-3 border-b border-[#DFCBB1] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#D7192F] inline-flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4" aria-hidden="true" />
            <span>
              Spill 03 · The Market · {market.geography}
            </span>
          </span>
          <EvidenceBadge
            tag={market.tag}
            confidence={market.confidence}
            compact
          />
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#1E1412] leading-[0.94]">
          How big is the opportunity — and where is it moving?
        </h1>
      </div>

      {/* 2. Main 3D Visual Metaphor: Interactive 3D Growing Jam-Ripple Landscape */}
      <div className="perspective-stage">
        <div
          style={{
            transform: 'rotateX(10deg)',
            transformStyle: 'preserve-3d',
          }}
          className="rounded-3xl border-[3px] border-[#1E1412] bg-[radial-gradient(circle_at_50%_58%,rgba(215,25,47,0.34),rgba(19,11,10,0.98)_76%)] p-5 sm:p-7 shadow-[0_22px_48px_rgba(18,11,10,0.45),6px_6px_0px_#D7192F] space-y-5"
        >
          {/* Ripple Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {(
              [
                { id: 'context', label: '01 · Current Pool' },
                { id: 'trend', label: '02 · Rising Wave' },
                { id: 'opportunity', label: '03 · Opportunity Ring' },
              ] as const
            ).map((btn) => {
              const active = activeLayer === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setActiveLayer(btn.id)}
                  className={`px-3.5 py-2 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer border transition-all ${
                    active
                      ? 'bg-[#D7192F] text-[#FFF4E2] border-[#FFF4E2] shadow-[0_3px_0_#120B0A]'
                      : 'bg-[#281B18] text-[#D9C9BC] border-[#4E3832] hover:border-[#FF8FA3]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          {/* Layered 3D Concentric Jam Ripples */}
          <div className="relative mx-auto w-full max-w-md h-48 sm:h-56 flex items-center justify-center">
            <button
              type="button"
              onClick={() => setActiveLayer('opportunity')}
              aria-label="Inspect Opportunity Ring"
              className={`absolute w-[92%] h-[82%] rounded-[999px] border-2 transition-all duration-300 cursor-pointer ${
                activeLayer === 'opportunity'
                  ? 'border-[#FF8FA3] bg-[#D7192F]/22 shadow-[0_0_40px_rgba(215,25,47,0.45)] scale-[1.03]'
                  : 'border-[#FFF4E2]/20 bg-[#D7192F]/10 hover:border-[#FF8FA3]/60'
              }`}
              style={{ transform: 'rotateX(48deg)' }}
            />
            <button
              type="button"
              onClick={() => setActiveLayer('trend')}
              aria-label="Inspect Rising Demand Wave"
              className={`absolute w-[64%] h-[58%] rounded-[999px] border-2 transition-all duration-300 cursor-pointer ${
                activeLayer === 'trend'
                  ? 'border-[#FFF4E2] bg-[#D7192F]/45 shadow-[0_0_28px_rgba(255,143,163,0.45)] scale-[1.05]'
                  : 'border-[#FF8FA3]/40 bg-[#D7192F]/24 hover:border-[#FFF4E2]'
              }`}
              style={{ transform: 'rotateX(48deg) translateY(-6px)' }}
            />
            <button
              type="button"
              onClick={() => setActiveLayer('context')}
              aria-label="Inspect Current Market Pool"
              className={`relative z-10 w-36 h-24 rounded-[999px] border-2 flex flex-col items-center justify-center text-center px-3 transition-all duration-300 cursor-pointer ${
                activeLayer === 'context'
                  ? 'border-[#FFF4E2] bg-gradient-to-b from-[#FF5268] to-[#B3122A] shadow-[0_12px_28px_rgba(215,25,47,0.65)] scale-105'
                  : 'border-[#1E1412] bg-gradient-to-b from-[#D7192F] to-[#8C0B1C] shadow-[0_8px_18px_rgba(0,0,0,0.45)]'
              }`}
            >
              <span className="font-mono text-[9px] font-bold uppercase text-[#FFF4E2]/85">
                {activeLayer === 'context'
                  ? 'Current Pool'
                  : activeLayer === 'trend'
                    ? 'Trend Wave'
                    : 'Growth Ring'}
              </span>
              <span className="font-display text-lg font-black uppercase text-[#FFF4E2] leading-tight">
                {profile.industry || 'Your Market'}
              </span>
            </button>
          </div>

          <p className="text-center text-xs sm:text-sm text-[#FFF4E2]/90 max-w-xl mx-auto leading-relaxed">
            {rippleReadout}
          </p>
        </div>
      </div>

      {/* 3. One Clear Readout Sentence */}
      <div className="rounded-2xl border-2 border-[#1E1412] bg-[#FFF9F0] p-4 sm:p-5 space-y-2">
        <p className="text-base sm:text-lg font-extrabold text-[#1E1412] leading-snug">
          {market.opportunityArea}
        </p>

        {/* Honest Market-Size Data Callout */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <AlertCircle className="w-3.5 h-3.5 text-[#B3122A] shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[#3D2E29]">
            {market.marketSizeNote}
          </span>
          {market.marketSizeStatus !== 'verified_source' && (
            <OriginBadge origin="ai_hypothesis" compact />
          )}
        </div>
      </div>

      {/* 4. Up to 3 Concise Insight Points */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase text-[#8E5718]">
            Market Context
          </div>
          <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
            {market.marketContext}
          </p>
        </div>

        <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase text-[#D7192F]">
            Demand &amp; Trend Shift
          </div>
          <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
            {market.demandTrendShift}
          </p>
        </div>

        <div className="rounded-2xl border-2 border-[#1E1412] bg-[#E9F7EE] p-4 space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase text-[#1F7A3A]">
            1 Opportunity Area
          </div>
          <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
            {market.opportunityArea}
          </p>
        </div>
      </div>

      {/* 5. Progressive Disclosure Toggles: See why + Evidence & assumptions */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => setShowWhy((v) => !v)}
          className="px-3.5 py-2 rounded-xl border border-[#DFCBB1] bg-[#FFF9F0] hover:border-[#1E1412] text-xs font-bold text-[#1E1412] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>See why</span>
          {showWhy ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowEvidence((v) => !v)}
          className="px-3.5 py-2 rounded-xl border border-[#DFCBB1] bg-[#FFF9F0] hover:border-[#1E1412] text-xs font-bold text-[#1E1412] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>Evidence &amp; assumptions</span>
          {showEvidence ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {showWhy && (
        <div className="rounded-2xl border border-[#DFCBB1] bg-[#F4E7D2] p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <span className="font-mono text-[10px] font-bold uppercase text-[#1F7A3A] block">
              What Moves Buyers Today
            </span>
            <ul className="space-y-1 text-[#1E1412] list-disc pl-4">
              {(customer.buyingDrivers.length > 0
                ? customer.buyingDrivers.slice(0, 3)
                : [`Solving ${profile.primaryGoal}`]
              ).map((d, idx) => (
                <li key={idx}>{d}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-1.5">
            <span className="font-mono text-[10px] font-bold uppercase text-[#B3122A] block">
              Friction &amp; Hesitation
            </span>
            <ul className="space-y-1 text-[#1E1412] list-disc pl-4">
              {(customer.purchaseObjections.length > 0
                ? customer.purchaseObjections.slice(0, 3)
                : ['Effort to switch away from familiar routines']
              ).map((o, idx) => (
                <li key={idx}>{o}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {showEvidence && (
        <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 sm:p-5 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#6E5A4C]">
            <span>
              <strong className="text-[#1E1412]">Geography:</strong> {market.geography}
            </span>
            <span>·</span>
            <span>
              <strong className="text-[#1E1412]">Snapshot:</strong> {market.dateLabel}
            </span>
            <OriginBadge
              origin={market.sources.length > 0 ? 'live_research' : 'ai_hypothesis'}
              compact
            />
          </div>
          <p className="text-[#3D2E29] leading-relaxed">
            <strong>Assumptions:</strong> {market.assumptions}
          </p>
          {market.sources.length > 0 && (
            <div className="flex flex-wrap gap-3 pt-1">
              {market.sources.slice(0, 3).map((src, i) => (
                <SourceLinkChip
                  key={i}
                  sourceName={src.sourceName}
                  sourceUrl={src.sourceUrl}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. One Clear Main CTA + Subtle Next Spill Navigation */}
      <div className="pt-3 border-t border-[#DFCBB1] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onFindOpportunity}
            className="jammie-btn-primary px-5 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
          >
            <span>FIND MY OPPORTUNITY</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {onBackToOverview && (
            <button
              type="button"
              onClick={onBackToOverview}
              className="px-3 py-2.5 rounded-full text-xs font-bold text-[#6E5A4C] hover:text-[#1E1412] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Five Spills</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-4">
          {onGoToPrevSpill && (
            <button
              type="button"
              onClick={onGoToPrevSpill}
              className="font-mono text-xs font-bold text-[#6E5A4C] hover:text-[#1E1412] inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Rivals</span>
            </button>
          )}
          {onGoToNextSpill && (
            <button
              type="button"
              onClick={onGoToNextSpill}
              className="font-mono text-xs font-bold text-[#1E1412] hover:text-[#D7192F] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Go to The Collab</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <CrackJarPrompt onCrackJar={onCrackJar} />
    </div>
  );
}

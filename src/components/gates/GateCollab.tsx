import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Handshake,
  LayoutGrid,
} from 'lucide-react';
import type {
  BlindSpotReveal,
  CollabReveal,
  FounderProfile,
} from '../../types/jammie.ts';
import { CrackJarPrompt, EvidenceBadge, OriginBadge, SourceLinkChip } from './GateHelpers.tsx';

interface GateCollabProps {
  profile: FounderProfile;
  collab: CollabReveal;
  blindSpot: BlindSpotReveal;
  onExplorePartners: () => void;
  onGoToNextSpill?: () => void;
  onGoToPrevSpill?: () => void;
  onBackToOverview?: () => void;
  onCrackJar?: () => void;
}

export function GateCollab({
  profile,
  collab,
  blindSpot,
  onExplorePartners,
  onGoToNextSpill,
  onGoToPrevSpill,
  onBackToOverview,
  onCrackJar,
}: GateCollabProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [showWhy, setShowWhy] = useState(false);
  const [showEvidence, setShowEvidence] = useState(false);

  const partners = collab.partners;
  const activePartner = partners[selectedIdx] ?? partners[0];

  return (
    <div className="jammie-card-cream rounded-[2.2rem] p-6 sm:p-9 space-y-6">
      {/* 1. Chapter Eyebrow + One Clear Question */}
      <div className="space-y-3 border-b border-[#DFCBB1] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#D7192F] inline-flex items-center gap-1.5">
            <Handshake className="w-4 h-4" aria-hidden="true" />
            <span>Spill 04 · The Collab</span>
          </span>
          <EvidenceBadge
            tag={collab.tag}
            confidence={collab.confidence}
            compact
          />
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#1E1412] leading-[0.94]">
          Who could help you grow faster?
        </h1>
      </div>

      {/* 2. Main 3D Visual Metaphor: Two Blending Jam Jars Creating a Shared Bundle Token */}
      <div className="perspective-stage">
        <div
          style={{ transform: 'rotateX(6deg)', transformStyle: 'preserve-3d' }}
          className="rounded-3xl border-[3px] border-[#1E1412] bg-[radial-gradient(circle_at_50%_45%,rgba(245,165,74,0.18),rgba(22,13,12,0.98)_74%)] p-5 sm:p-7 shadow-[0_22px_48px_rgba(18,11,10,0.45),6px_6px_0px_#D7192F] space-y-5"
        >
          {/* Partner Archetype Switcher */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {partners.map((p, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`px-3.5 py-2 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer border transition-all ${
                    active
                      ? 'bg-[#D7192F] text-[#FFF4E2] border-[#FFF4E2]'
                      : 'bg-[#281B18] text-[#D9C9BC] border-[#4E3832] hover:border-[#F5A54A]'
                  }`}
                >
                  Partner 0{idx + 1}
                </button>
              );
            })}
          </div>

          {/* Two 3D Jam Jars Blending into Shared Limited-Edition Token */}
          <div className="flex items-center justify-center gap-3 sm:gap-7 py-2">
            {/* Jar 1: Your Brand */}
            <div className="flex flex-col items-center gap-2">
              <div className="w-20 h-24 sm:w-24 sm:h-28 rounded-2xl border-2 border-[#FFF4E2]/70 bg-gradient-to-b from-[#FF5A6E] via-[#D7192F] to-[#7D0816] shadow-[0_14px_26px_rgba(215,25,47,0.45)] flex flex-col items-center justify-center p-2 text-center -rotate-6">
                <span className="px-2 py-1 rounded-lg bg-[#FFF4E2] text-[#1E1412] border border-[#1E1412] font-display text-xs sm:text-sm font-black uppercase leading-tight line-clamp-2">
                  {profile.businessName || 'You'}
                </span>
              </div>
              <span className="font-mono text-[10px] uppercase text-[#FFF4E2]/75">
                Your Jar
              </span>
            </div>

            {/* Blending Shared Bundle Token */}
            <div className="relative flex flex-col items-center">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-[3px] border-[#1E1412] bg-gradient-to-br from-[#D7192F] via-[#E85C3A] to-[#F5A54A] shadow-[0_0_28px_rgba(245,165,74,0.4)] flex items-center justify-center">
                <div className="w-11 h-11 rounded-full bg-[#FFF4E2] border-2 border-[#1E1412] flex items-center justify-center text-[#1E1412]">
                  <Handshake className="w-5 h-5 text-[#D7192F]" aria-hidden="true" />
                </div>
              </div>
              <span className="mt-2 font-mono text-[10px] font-bold uppercase text-[#F5A54A]">
                Shared Collab
              </span>
            </div>

            {/* Jar 2: Partner Archetype */}
            <div className="flex flex-col items-center gap-2">
              <div className="w-20 h-24 sm:w-24 sm:h-28 rounded-2xl border-2 border-[#FFF4E2]/70 bg-gradient-to-b from-[#FFD27D] via-[#F5A54A] to-[#B86A14] shadow-[0_14px_26px_rgba(245,165,74,0.35)] flex flex-col items-center justify-center p-2 text-center rotate-6">
                <span className="px-2 py-1 rounded-lg bg-[#FFF4E2] text-[#1E1412] border border-[#1E1412] font-display text-xs sm:text-sm font-black uppercase leading-tight line-clamp-2">
                  Partner 0{selectedIdx + 1}
                </span>
              </div>
              <span className="font-mono text-[10px] uppercase text-[#FFF4E2]/75">
                Partner Fit
              </span>
            </div>
          </div>

          <p className="text-center font-mono text-[11px] text-[#D9C9BC]">
            {collab.nonAgreementNote}
          </p>
        </div>
      </div>

      {/* 3. One Clear Readout Sentence */}
      <div className="rounded-2xl border-2 border-[#1E1412] bg-[#FFF9F0] p-4 sm:p-5">
        <p className="text-base sm:text-lg font-extrabold text-[#1E1412] leading-snug">
          {collab.summary}
        </p>
      </div>

      {/* 4. Up to 3 Concise Insight Points for Selected Partner */}
      {activePartner && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 space-y-1">
            <div className="font-mono text-[10px] font-bold uppercase text-[#8E5718]">
              Potential Partner Type
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
              {activePartner.partnerType}
            </p>
          </div>

          <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 space-y-1">
            <div className="font-mono text-[10px] font-bold uppercase text-[#D7192F]">
              Why This Fits
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
              {activePartner.whyItFits}
            </p>
          </div>

          <div className="rounded-2xl border-2 border-[#1E1412] bg-[#E9F7EE] p-4 space-y-1">
            <div className="font-mono text-[10px] font-bold uppercase text-[#1F7A3A]">
              First Collaboration Idea
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
              {activePartner.firstCollabIdea}
            </p>
          </div>
        </div>
      )}

      {/* 5. Progressive Disclosure Toggles */}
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

      {showWhy && activePartner && (
        <div className="rounded-2xl border border-[#DFCBB1] bg-[#F4E7D2] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <span className="font-mono text-[10px] font-bold uppercase text-[#D7192F] block">
              Gap This Unlocks ({blindSpot.title})
            </span>
            <p className="text-[#1E1412] leading-relaxed">{blindSpot.explanation}</p>
          </div>
          <div className="space-y-1">
            <span className="font-mono text-[10px] font-bold uppercase text-[#8E5718] block">
              Outreach Pitch Angle
            </span>
            <p className="text-[#1E1412] leading-relaxed">
              {activePartner.outreachAngle}
            </p>
          </div>
        </div>
      )}

      {showEvidence && (
        <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 sm:p-5 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <OriginBadge origin="ai_hypothesis" compact />
            <span className="font-mono text-[11px] text-[#6E5A4C]">
              Suggested archetypes only · no agreement implied
            </span>
          </div>
          <p className="text-[#3D2E29] leading-relaxed">{collab.assumptions}</p>
          {collab.sources.length > 0 && (
            <div className="flex flex-wrap gap-3 pt-1">
              {collab.sources.slice(0, 3).map((src, i) => (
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
            onClick={onExplorePartners}
            className="jammie-btn-primary px-5 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
          >
            <span>EXPLORE PARTNERS</span>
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
              <span>Market</span>
            </button>
          )}
          {onGoToNextSpill && (
            <button
              type="button"
              onClick={onGoToNextSpill}
              className="font-mono text-xs font-bold text-[#1E1412] hover:text-[#D7192F] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Go to The Brand Move</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <CrackJarPrompt onCrackJar={onCrackJar} />
    </div>
  );
}

import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  Sparkles,
} from 'lucide-react';
import type {
  BrandMoveReveal,
  FounderProfile,
  GrowthPlanData,
  OpportunityItem,
  RoadmapTaskStatus,
} from '../../types/jammie.ts';
import { EvidenceBadge, OriginBadge } from './GateHelpers.tsx';

interface GateBrandMoveProps {
  profile: FounderProfile;
  brandMove: BrandMoveReveal;
  opportunities: OpportunityItem[];
  growthPlan: GrowthPlanData;
  onUpdateOpportunityStatus: (
    oppId: string,
    status: OpportunityItem['status']
  ) => void;
  onUpdateTaskStatus: (taskId: string, status: RoadmapTaskStatus) => void;
  onGoToPrevSpill?: () => void;
  onBackToOverview?: () => void;
  onOpenPlan: () => void;
  onOpenCard: () => void;
}

type LabelLayer = 'positioning' | 'personality' | 'campaign';

export function GateBrandMove({
  profile,
  brandMove,
  opportunities,
  growthPlan,
  onUpdateOpportunityStatus,
  onUpdateTaskStatus,
  onGoToPrevSpill,
  onBackToOverview,
  onOpenPlan,
  onOpenCard,
}: GateBrandMoveProps) {
  const [activeLayer, setActiveLayer] = useState<LabelLayer>('positioning');
  const [showKit, setShowKit] = useState(false);
  const [showEvidence, setShowEvidence] = useState(false);

  const topOpp = opportunities[0];
  const firstWeekTask = growthPlan.tasks[0];

  const jarTilt =
    activeLayer === 'positioning'
      ? 'rotateY(-8deg) rotateZ(-2deg)'
      : activeLayer === 'personality'
        ? 'rotateY(0deg) rotateZ(0deg)'
        : 'rotateY(8deg) rotateZ(2deg)';

  return (
    <div className="jammie-card-cream rounded-[2.2rem] p-6 sm:p-9 space-y-6">
      {/* 1. Chapter Eyebrow + One Clear Question */}
      <div className="space-y-3 border-b border-[#DFCBB1] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#D7192F] inline-flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Spill 05 · The Brand Move</span>
          </span>
          <EvidenceBadge
            tag={brandMove.tag}
            confidence={brandMove.confidence}
            compact
          />
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#1E1412] leading-[0.94]">
          What should people remember about you?
        </h1>
      </div>

      {/* 2. Main 3D Visual Metaphor: Rotating Jam Label Press */}
      <div className="perspective-stage">
        <div className="rounded-3xl border-[3px] border-[#1E1412] bg-[radial-gradient(circle_at_50%_42%,rgba(215,25,47,0.3),rgba(19,11,10,0.98)_76%)] p-5 sm:p-7 shadow-[0_22px_48px_rgba(18,11,10,0.45),6px_6px_0px_#D7192F] space-y-5">
          {/* Layer Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {(
              [
                { id: 'positioning', label: '01 · Positioning Label' },
                { id: 'personality', label: '02 · Brand Personality' },
                { id: 'campaign', label: '03 · Campaign Seal' },
              ] as const
            ).map((tab) => {
              const active = activeLayer === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveLayer(tab.id)}
                  className={`px-3.5 py-2 rounded-full font-mono text-[10px] font-bold uppercase cursor-pointer border transition-all ${
                    active
                      ? 'bg-[#D7192F] text-[#FFF4E2] border-[#FFF4E2]'
                      : 'bg-[#281B18] text-[#D9C9BC] border-[#4E3832] hover:border-[#FF8FA3]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* 3D Founder Jar with Locking Brand Label */}
          <div className="flex justify-center py-1">
            <div
              style={{
                transform: jarTilt,
                transformStyle: 'preserve-3d',
                transition: 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              className="relative w-64 sm:w-72 rounded-[2rem] border-[3px] border-[#FFF4E2]/70 bg-gradient-to-b from-[#FF5A6E] via-[#D7192F] to-[#7D0816] pt-5 pb-6 px-4 shadow-[0_20px_38px_rgba(0,0,0,0.55)]"
            >
              {/* Metallic Cream Lid */}
              <div className="mx-auto -mt-8 mb-4 w-40 h-7 rounded-t-xl rounded-b-md border-2 border-[#1E1412] bg-gradient-to-b from-[#FFFDF8] to-[#E3CEB0] shadow-[0_4px_0_#1E1412]" />

              {/* Stamped Cream Brand Label */}
              <div className="rounded-2xl border-2 border-[#1E1412] bg-[#FFF4E2] text-[#1E1412] p-4 shadow-[4px_4px_0px_#1E1412] space-y-2 text-center">
                <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#D7192F]">
                  {activeLayer === 'positioning'
                    ? 'Positioning Stamp'
                    : activeLayer === 'personality'
                      ? 'Voice & Vibe'
                      : 'Campaign Move'}
                </div>
                <div className="font-display text-2xl font-black uppercase leading-none">
                  {profile.businessName || 'Your Brand'}
                </div>
                <p className="text-xs font-semibold text-[#3D2E29] leading-snug line-clamp-3">
                  {activeLayer === 'positioning'
                    ? brandMove.positioningLine
                    : activeLayer === 'personality'
                      ? brandMove.brandPersonality
                      : brandMove.campaignIdea}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. One Clear Readout Sentence */}
      <div className="rounded-2xl border-2 border-[#1E1412] bg-[#FFF9F0] p-4 sm:p-5">
        <p className="text-base sm:text-lg font-extrabold text-[#1E1412] leading-snug">
          {brandMove.positioningLine}
        </p>
      </div>

      {/* 4. Up to 3 Concise Insight Points */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase text-[#8E5718]">
            1 Positioning Line
          </div>
          <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
            {brandMove.positioningLine}
          </p>
        </div>

        <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase text-[#D7192F]">
            1 Brand Personality Direction
          </div>
          <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
            {brandMove.brandPersonality}
          </p>
        </div>

        <div className="rounded-2xl border-2 border-[#1E1412] bg-[#E9F7EE] p-4 space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase text-[#1F7A3A]">
            1 Campaign / Activation Idea
          </div>
          <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
            {brandMove.campaignIdea}
          </p>
        </div>
      </div>

      {/* 5. Progressive Disclosure Toggles */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => setShowKit((v) => !v)}
          className="px-3.5 py-2 rounded-xl border border-[#DFCBB1] bg-[#FFF9F0] hover:border-[#1E1412] text-xs font-bold text-[#1E1412] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>See why &amp; brand kit</span>
          {showKit ? (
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

      {showKit && (
        <div className="rounded-2xl border-2 border-[#1E1412] bg-[#F4E7D2] p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="font-mono text-[10px] font-bold uppercase text-[#D7192F]">
                Tagline Options
              </div>
              <ul className="space-y-1.5">
                {brandMove.taglineOptions.map((tag, i) => (
                  <li
                    key={i}
                    className="rounded-xl bg-[#FFF9F0] border border-[#DFCBB1] px-3 py-2 font-bold text-[#1E1412]"
                  >
                    &ldquo;{tag}&rdquo;
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase text-[#8E5718]">
                  Voice &amp; Tone
                </div>
                <p className="text-[#1E1412] leading-relaxed mt-0.5">
                  {brandMove.voiceToneNote}
                </p>
              </div>
              <div>
                <div className="font-mono text-[10px] font-bold uppercase text-[#8E5718]">
                  Visual &amp; Packaging Cue
                </div>
                <p className="text-[#1E1412] leading-relaxed mt-0.5">
                  {brandMove.visualDirection}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#DFCBB1]">
            <div className="font-mono text-[10px] font-bold uppercase text-[#1F7A3A]">
              First 3 Activation Moves
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {brandMove.activationSteps.map((step, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-[#FFF9F0] border border-[#DFCBB1] p-3 text-[#1E1412] font-medium"
                >
                  <span className="font-mono text-[10px] font-bold text-[#D7192F] block mb-1">
                    0{i + 1}
                  </span>
                  {step}
                </div>
              ))}
            </div>
          </div>

          {(topOpp || firstWeekTask) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {topOpp && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateOpportunityStatus(
                      topOpp.id,
                      topOpp.status === 'saved' ? 'unreviewed' : 'saved'
                    )
                  }
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer border-2 border-[#1E1412] ${
                    topOpp.status === 'saved'
                      ? 'bg-[#1F7A3A] text-[#FFF4E2]'
                      : 'bg-[#D7192F] text-[#FFF4E2]'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{topOpp.status === 'saved' ? 'Saved to HQ' : 'Save Lead Move to HQ'}</span>
                </button>
              )}

              {firstWeekTask && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateTaskStatus(
                      firstWeekTask.id,
                      firstWeekTask.status === 'done' ? 'in_progress' : 'done'
                    )
                  }
                  className="px-3.5 py-2 rounded-xl text-xs font-bold border border-[#1E1412] bg-[#FFF9F0] text-[#1E1412] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1F7A3A]" aria-hidden="true" />
                  <span>
                    {firstWeekTask.status === 'done'
                      ? 'Week 1 Marked Done'
                      : 'Mark Week 1 Done'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {showEvidence && (
        <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 sm:p-5 space-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <OriginBadge origin="ai_hypothesis" compact />
            <OriginBadge origin="founder_input" compact />
          </div>
          <p className="text-[#3D2E29] leading-relaxed">
            Connected from Spill 01 (Mirror clarity), Spill 02 (Rivals white space), and Spill 03 (Market trend shift). Test these taglines with 5 target buyers before locking print or paid ads.
          </p>
        </div>
      )}

      {/* 6. One Clear Main CTA + Reality Card / 30-Day Journey */}
      <div className="pt-3 border-t border-[#DFCBB1] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowKit(true)}
            className="jammie-btn-primary px-5 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
          >
            <span>BUILD MY BRAND MOVE</span>
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenCard}
            title="Turn your business insight into a shareable Jammie label."
            className="jammie-btn-secondary px-4 py-2.5 rounded-full text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            CRACK MY BUSINESS JAR →
          </button>

          {onBackToOverview && (
            <button
              type="button"
              onClick={onBackToOverview}
              className="px-3 py-2 rounded-full text-xs font-bold text-[#6E5A4C] hover:text-[#1E1412] inline-flex items-center gap-1.5 cursor-pointer"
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
              <span>Collab</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPlan}
            className="font-mono text-xs font-bold text-[#1E1412] hover:text-[#D7192F] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>See My 30-Day Journey</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  HelpCircle,
  PauseCircle,
  Repeat,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  CompetitorItem,
  CustomerReveal,
  FounderProfile,
  MirrorReveal,
} from '../../types/jammie.ts';
import { EvidenceBadge, SourceLinkChip } from './GateHelpers.tsx';

interface GateBuyersProps {
  profile: FounderProfile;
  customer: CustomerReveal;
  mirror: MirrorReveal;
  competitors: CompetitorItem[];
}

type JourneyStageId = 'discover' | 'consider' | 'hesitate' | 'buy' | 'return';

export function GateBuyers({
  profile,
  customer,
  mirror,
  competitors,
}: GateBuyersProps) {
  const [activeStage, setActiveStage] = useState<JourneyStageId>('discover');

  const primaryAlternative = competitors[0];

  const journeyStages: Array<{
    id: JourneyStageId;
    step: string;
    label: string;
    icon: typeof Eye;
    mindset: string;
    friction: string;
    basis: 'Observed' | 'Hypothesis';
  }> = [
    {
      id: 'discover',
      step: '01',
      label: 'Discover',
      icon: Eye,
      mindset: customer.likelySegments[0]
        ? `${customer.likelySegments[0]} first spots you and reads: "${mirror.positioningSummary}"`
        : `A stranger encounters your story and reads: "${mirror.positioningSummary}"`,
      friction:
        mirror.tag === 'hypothesis'
          ? 'Positioning is inferred rather than verified; first-time visitors may not catch why you differ in 5 seconds.'
          : 'Generic category language blurs your sharpest hook at first glance.',
      basis: customer.observedSignals.length > 0 ? 'Observed' : 'Hypothesis',
    },
    {
      id: 'consider',
      step: '02',
      label: 'Consider',
      icon: HelpCircle,
      mindset:
        customer.buyingDrivers[0] ||
        `Looks for quick proof that "${mirror.coreProblemSolved}" works better than old habits.`,
      friction:
        customer.buyingDrivers[1]
          ? `Also weighs "${customer.buyingDrivers[1]}" against trusted alternatives.`
          : 'Needs concrete proof before investing time comparing options.',
      basis: customer.observedSignals.length > 0 ? 'Observed' : 'Hypothesis',
    },
    {
      id: 'hesitate',
      step: '03',
      label: 'Hesitate',
      icon: PauseCircle,
      mindset:
        customer.purchaseObjections[0] ||
        'Pauses to question price, effort to switch, or whether results are guaranteed.',
      friction: primaryAlternative
        ? `Temped to default back to ${primaryAlternative.name} (${primaryAlternative.strengths || 'familiar choice'}).`
        : 'Default status-quo routine feels safer than trying something unfamiliar.',
      basis: customer.purchaseObjections.length > 0 ? 'Observed' : 'Hypothesis',
    },
    {
      id: 'buy',
      step: '04',
      label: 'Buy',
      icon: ShoppingBag,
      mindset:
        customer.unmetNeeds[0]
          ? `Commits when "${customer.unmetNeeds[0]}" is unmistakable and risk is low.`
          : `Pulls the trigger when "${mirror.keyDifferentiation}" feels directly tailored to ${profile.targetCustomer}.`,
      friction:
        customer.purchaseObjections[1] ||
        'Any hidden steps, unclear pricing, or slow setup breaks final checkout/reply.',
      basis: customer.observedSignals.length > 0 ? 'Observed' : 'Hypothesis',
    },
    {
      id: 'return',
      step: '05',
      label: 'Return',
      icon: Repeat,
      mindset: `Comes back and tells peers when "${mirror.coreProblemSolved}" holds up consistently after first trial.`,
      friction:
        customer.unknownsNote ||
        'Follow-up gap: ask your latest 3 customers what nearly stopped a second visit or renewal.',
      basis: 'Hypothesis',
    },
  ];

  const currentStage =
    journeyStages.find((s) => s.id === activeStage) ?? journeyStages[0];

  const biggestFriction =
    customer.purchaseObjections[0] ||
    'First-time buyers hesitate because switching feels riskier or slower than sticking with their current habit.';

  const practicalImprovement =
    customer.unmetNeeds[0]
      ? `Address "${biggestFriction}" up front by turning "${customer.unmetNeeds[0]}" into a low-friction first step or clear 1-line proof.`
      : `Remove hesitation by adding transparent pricing/expectations and highlighting "${mirror.keyDifferentiation}" right beside your primary CTA.`;

  return (
    <div className="space-y-6">
      {/* Main Customer Decision Journey Stage */}
      <div className="jammie-card-cream rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DFCBB1] pb-5">
          <div className="space-y-1.5">
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#D7192F] inline-flex items-center gap-1.5">
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>Spill 03 · The Buyers</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#1E1412] leading-[0.95]">
              The 5-stage customer decision journey.
            </h1>
          </div>

          {customer.likelySegments.length > 0 && (
            <div className="flex flex-wrap gap-1.5 max-w-md">
              {customer.likelySegments.slice(0, 3).map((seg, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-full bg-[#F4E7D2] border border-[#DFCBB1] font-mono text-[11px] font-bold text-[#1E1412]"
                >
                  {seg}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 5 Connected Stages: DISCOVER → CONSIDER → HESITATE → BUY → RETURN */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {journeyStages.map((stage, i) => {
              const Icon = stage.icon;
              const active = stage.id === activeStage;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveStage(stage.id)}
                  className={`relative rounded-2xl border-2 p-3.5 text-left transition-all cursor-pointer min-h-[84px] ${
                    active
                      ? 'bg-[#D7192F] text-[#FFF4E2] border-[#1E1412] shadow-[4px_4px_0px_#1E1412]'
                      : 'bg-[#FFF9F0] text-[#1E1412] border-[#DFCBB1] hover:border-[#1E1412]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono text-[11px] font-bold ${
                        active ? 'text-[#FFF4E2]' : 'text-[#D7192F]'
                      }`}
                    >
                      {stage.step}
                    </span>
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="font-display text-xl sm:text-2xl font-black uppercase mt-1.5 leading-none">
                    {stage.label}
                  </div>
                  {i < journeyStages.length - 1 && (
                    <ArrowRight
                      className="hidden sm:block absolute -right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#1E1412] bg-[#FFF4E2] rounded-full p-0.5 border border-[#1E1412] z-10"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Stage Deep Readout */}
          <div className="rounded-2xl border-2 border-[#1E1412] bg-[#1E1412] text-[#FFF4E2] p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold uppercase text-[#FF8FA3]">
                  Stage {currentStage.step} · What Buyer Thinks
                </span>
                <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-[#281B18] border border-[#3F2D28] text-[#F5A54A]">
                  {currentStage.basis}
                </span>
              </div>
              <p className="text-sm sm:text-base font-medium leading-relaxed">
                {currentStage.mindset}
              </p>
            </div>

            <div className="rounded-xl bg-[#281B18] border border-[#3F2D28] p-4 space-y-1">
              <div className="font-mono text-[10px] font-bold uppercase text-[#F5A54A]">
                Friction at This Step
              </div>
              <p className="text-xs sm:text-sm text-[#E6D8CE] leading-relaxed">
                {currentStage.friction}
              </p>
            </div>
          </div>
        </div>

        {/* Biggest Friction Point + One Practical Improvement */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border-2 border-[#1E1412] bg-[#FDECEF] p-5 space-y-2">
            <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#B3122A]">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              <span>Biggest Customer Friction Point</span>
            </div>
            <p className="text-sm sm:text-base font-bold text-[#1E1412] leading-snug">
              {biggestFriction}
            </p>
          </div>

          <div className="rounded-2xl border-2 border-[#1E1412] bg-[#E9F7EE] p-5 space-y-2">
            <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#1F7A3A]">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>One Practical Improvement</span>
            </div>
            <p className="text-sm sm:text-base font-bold text-[#1E1412] leading-snug">
              {practicalImprovement}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Split: Drivers vs Public Evidence vs Hypotheses */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 jammie-card-cream rounded-3xl p-6 space-y-4">
          <div className="font-mono text-xs font-bold uppercase text-[#D7192F] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Core Drivers & Objections</span>
          </div>

          <div className="space-y-3 text-sm">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase text-[#1F7A3A] mb-1">
                What Pulls Buyers In
              </div>
              <ul className="space-y-1.5 text-[#1E1412] list-disc pl-4">
                {customer.buyingDrivers.slice(0, 3).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="pt-2 border-t border-[#DFCBB1]">
              <div className="font-mono text-[11px] font-bold uppercase text-[#B3122A] mb-1">
                What Holds Them Back
              </div>
              <ul className="space-y-1.5 text-[#1E1412] list-disc pl-4">
                {customer.purchaseObjections.slice(0, 3).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 jammie-card-dark rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-black uppercase text-[#FFF4E2]">
              Observed Public Signals vs AI Hypotheses
            </h2>
            <span className="font-mono text-[11px] text-[#FF8FA3] uppercase">
              Evidence Check
            </span>
          </div>

          {customer.observedSignals.length > 0 ? (
            <div className="space-y-2.5">
              {customer.observedSignals.map((sig, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#3F2D28] bg-[#1E1412] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <p className="text-sm text-[#FFF4E2] leading-relaxed">
                      {sig.claim}
                    </p>
                    <SourceLinkChip
                      sourceName={sig.sourceName}
                      sourceUrl={sig.sourceUrl}
                      dark
                    />
                  </div>
                  <EvidenceBadge tag={sig.tag} confidence={sig.confidence} compact />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#D9C9BC] italic">
              No public buyer review threads captured yet. Validate the hypotheses below in 5 quick buyer conversations.
            </p>
          )}

          {customer.inferredPatterns.length > 0 && (
            <div className="rounded-2xl border border-[#3F2D28] bg-[#1E1412]/75 p-4 space-y-2">
              <div className="font-mono text-[11px] font-bold uppercase text-[#F5A54A]">
                AI Hypotheses — Validate Live
              </div>
              <ul className="space-y-1.5 text-sm text-[#E6D8CE] list-disc pl-4">
                {customer.inferredPatterns.slice(0, 3).map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Flame,
  LayoutGrid,
  Layers,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react';
import { trackEvent } from '../lib/analytics.ts';
import { LIVE_RESEARCH_FALLBACK_NOTICE } from '../lib/researchClient.ts';
import { sanitizeExternalHref } from '../lib/share.ts';
import { soundFx } from '../lib/soundFx.ts';
import type {
  CompetitorDeepIntel,
  CompetitorItem,
  FounderProfile,
  InstantTeaser,
  OpportunityItem,
  ResearchModuleResult,
  RevealData,
  RevealGateNumber,
  RevealGateView,
  RoadmapTaskStatus,
} from '../types/jammie.ts';
import { FiveGatesOverview } from './gates/FiveGatesOverview.tsx';
import { OriginBadge } from './gates/GateHelpers.tsx';
import { GateBlindSpot } from './gates/GateBlindSpot.tsx';
import { GateBuyers } from './gates/GateBuyers.tsx';
import { GateMirror } from './gates/GateMirror.tsx';
import { GateNextMoves } from './gates/GateNextMoves.tsx';
import { RivalSelectorArena } from './gates/RivalSelectorArena.tsx';

interface HybridRevealScreenProps {
  profile: FounderProfile;
  teaser: InstantTeaser | null;
  modules: ResearchModuleResult[];
  reveals: RevealData;
  isFounderDraftMode: boolean;
  researchNotice?: string | null;
  isRetryingResearch?: boolean;
  gate: RevealGateView;
  visitedGates: RevealGateNumber[];
  spillReplayKey?: number;
  onGateChange: (nextGate: RevealGateView) => void;
  onUpdateProfile: (next: FounderProfile) => void;
  onUpdateOpportunityStatus: (
    oppId: string,
    status: OpportunityItem['status']
  ) => void;
  onReprioritizeOpportunity: (oppId: string) => void;
  onUpdateTaskStatus: (taskId: string, status: RoadmapTaskStatus) => void;
  onEnrichCompetitor: (competitorId: string, deepIntel: CompetitorDeepIntel) => void;
  onAskJammieAboutCompetitor: (competitor: CompetitorItem) => void;
  onExploreOpportunity: (opp: OpportunityItem) => void;
  onRetryLiveResearch: () => void;
  onOpenPlan: () => void;
  onOpenCard: () => void;
  onOpenHQ: () => void;
}

const GATES: Array<{
  id: RevealGateNumber;
  short: string;
  label: string;
  icon: typeof Eye;
}> = [
  { id: 1, short: '01 · Mirror', label: '1. The Mirror', icon: Eye },
  { id: 2, short: '02 · Rivals', label: '2. The Rivals', icon: Layers },
  { id: 3, short: '03 · Buyers', label: '3. The Buyers', icon: Users },
  { id: 4, short: '04 · Blind Spot', label: '4. The Blind Spot', icon: Flame },
  { id: 5, short: '05 · Next Moves', label: '5. The Next Moves', icon: Sparkles },
];

export function HybridRevealScreen({
  profile,
  teaser,
  modules,
  reveals,
  isFounderDraftMode,
  researchNotice,
  isRetryingResearch = false,
  gate,
  visitedGates,
  spillReplayKey = 0,
  onGateChange,
  onUpdateProfile,
  onUpdateOpportunityStatus,
  onReprioritizeOpportunity,
  onUpdateTaskStatus,
  onEnrichCompetitor,
  onAskJammieAboutCompetitor,
  onExploreOpportunity,
  onRetryLiveResearch,
  onOpenPlan,
  onOpenCard,
  onOpenHQ,
}: HybridRevealScreenProps) {
  const [showModulesDrawer, setShowModulesDrawer] = useState(false);

  useEffect(() => {
    if (gate !== 'overview') {
      trackEvent('reveal_chapter_viewed', { chapter: gate });
    }
  }, [gate]);

  const activeGateNum = gate === 'overview' ? null : gate;
  const noticeText =
    researchNotice ??
    (isFounderDraftMode ? LIVE_RESEARCH_FALLBACK_NOTICE : null);

  const switchGate = (nextGate: RevealGateView) => {
    if (nextGate === 'overview') {
      soundFx.playScreenSwitch();
    } else {
      soundFx.playSpillSelect();
    }
    onGateChange(nextGate);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-7">
      {/* Calm Non-Blocking Signal Disclosure Notice */}
      {noticeText && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-[#F5A54A]/70 bg-[#281B18] px-4 sm:px-5 py-3 text-xs sm:text-sm text-[#FFF4E2] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-1">
            <p className="font-medium text-[#FFF4E2]">{noticeText}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <OriginBadge origin="founder_input" compact />
              {profile.extractedSite && (
                <OriginBadge origin="website_signal" compact />
              )}
              <OriginBadge origin="ai_hypothesis" compact />
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={isRetryingResearch}
              onClick={onRetryLiveResearch}
              className="font-mono text-xs font-bold text-[#F5A54A] hover:text-[#FFF4E2] underline underline-offset-4 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRetryingResearch ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {isRetryingResearch ? 'Refreshing...' : 'Retry live research'}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenHQ}
              className="font-mono text-xs text-[#D9C9BC] hover:text-[#FFF4E2] underline underline-offset-4 cursor-pointer"
            >
              My HQ
            </button>
          </div>
        </div>
      )}

      {/* Five Entry Gates Overview vs Active Gate Navigation Bar */}
      {gate === 'overview' ? (
        <FiveGatesOverview
          profile={profile}
          teaser={teaser}
          reveals={reveals}
          visitedGates={visitedGates}
          spillReplayKey={spillReplayKey}
          onEnterGate={(g) => onGateChange(g)}
          onOpenPlan={onOpenPlan}
          onOpenCard={onOpenCard}
        />
      ) : (
        <>
          {/* Clean Active Spill Switcher */}
          <div className="rounded-2xl border border-[#3F2D28] bg-[#281B18] p-3 flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => switchGate('overview')}
              className="jammie-btn-secondary px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-[#D7192F]" aria-hidden="true" />
              <span>Five Spills</span>
            </button>

            <div className="flex flex-wrap items-center gap-1.5">
              {GATES.map((g) => {
                const Icon = g.icon;
                const active = gate === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => switchGate(g.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                      active
                        ? 'bg-[#D7192F] text-[#FFF4E2] border-2 border-[#1E1412] shadow-[2px_2px_0px_#FFF4E2]'
                        : 'bg-[#1E1412] text-[#D9C9BC] border border-[#3F2D28] hover:border-[#FF8FA3] hover:text-[#FFF4E2]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{g.short}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Gate Stage */}
          {gate === 1 && (
            <GateMirror
              profile={profile}
              mirror={reveals.mirror}
              onUpdateProfile={onUpdateProfile}
            />
          )}

          {gate === 2 && (
            <div className="space-y-4">
              <RivalSelectorArena
                profile={profile}
                competitors={reveals.competitors}
                onEnrichCompetitor={onEnrichCompetitor}
                onAskJammieAbout={onAskJammieAboutCompetitor}
              />
            </div>
          )}

          {gate === 3 && (
            <GateBuyers
              profile={profile}
              customer={reveals.customer}
              mirror={reveals.mirror}
              competitors={reveals.competitors}
            />
          )}

          {gate === 4 && (
            <GateBlindSpot
              profile={profile}
              blindSpot={reveals.blindSpot}
              customer={reveals.customer}
              opportunities={reveals.opportunities}
              onUpdateOpportunityStatus={onUpdateOpportunityStatus}
              onExploreOpportunity={onExploreOpportunity}
            />
          )}

          {gate === 5 && (
            <GateNextMoves
              opportunities={reveals.opportunities}
              growthPlan={reveals.growthPlan}
              onUpdateOpportunityStatus={onUpdateOpportunityStatus}
              onReprioritizeOpportunity={onReprioritizeOpportunity}
              onUpdateTaskStatus={onUpdateTaskStatus}
              onExploreOpportunity={onExploreOpportunity}
              onOpenPlan={onOpenPlan}
              onOpenCard={onOpenCard}
            />
          )}

          {/* Gate Footer Stepping Controls */}
          <div className="rounded-2xl border border-[#3F2D28] bg-[#281B18] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => switchGate('overview')}
                className="jammie-btn-dark px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-[#FF8FA3]" aria-hidden="true" />
                <span>Five Spills</span>
              </button>

              {activeGateNum && activeGateNum > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    switchGate((activeGateNum - 1) as RevealGateNumber)
                  }
                  className="jammie-btn-dark px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Previous (0{activeGateNum - 1})</span>
                </button>
              )}
            </div>

            {activeGateNum && activeGateNum < 5 ? (
              <button
                type="button"
                onMouseEnter={() => soundFx.playHover()}
                onClick={() =>
                  switchGate((activeGateNum + 1) as RevealGateNumber)
                }
                className="jammie-btn-primary px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next Spill (0{activeGateNum + 1})</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onOpenCard}
                  className="jammie-btn-secondary px-4 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
                >
                  Reality Card
                </button>
                <button
                  type="button"
                  onMouseEnter={() => soundFx.playHover()}
                  onClick={onOpenPlan}
                  className="jammie-btn-primary px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>30-Day Growth Plan</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Collapsible 7-Module Evidence Drawer */}
      <div className="jammie-card-dark rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowModulesDrawer((v) => !v)}
          className="w-full px-5 py-4 flex items-center justify-between text-left cursor-pointer hover:bg-[#332320] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Compass className="w-4 h-4 text-[#FF8FA3]" aria-hidden="true" />
            <span className="font-display font-bold text-lg uppercase text-[#FFF4E2]">
              Inspect 7-Module Intelligence Log & Verified Sources
            </span>
          </div>
          {showModulesDrawer ? (
            <ChevronUp className="w-4 h-4 text-[#FF8FA3]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#FF8FA3]" aria-hidden="true" />
          )}
        </button>

        {showModulesDrawer && (
          <div className="px-5 pb-5 pt-3 space-y-4 border-t border-[#3F2D28]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <OriginBadge origin="founder_input" compact />
                {profile.extractedSite && (
                  <OriginBadge origin="website_signal" compact />
                )}
                {!isFounderDraftMode && (
                  <OriginBadge origin="live_research" compact />
                )}
                <OriginBadge origin="ai_hypothesis" compact />
              </div>
              {isFounderDraftMode && (
                <button
                  type="button"
                  onClick={onRetryLiveResearch}
                  className="font-mono text-xs font-bold text-[#F5A54A] hover:text-[#FFF4E2] underline underline-offset-4 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  <span>Retry live research</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {modules.map((mod) => (
                <div
                  key={mod.id}
                  className="rounded-xl border border-[#3F2D28] bg-[#160D0C] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-bold text-[#FFF4E2]">{mod.title}</span>
                    <OriginBadge
                      origin={
                        mod.id === 'company_xray' && profile.extractedSite
                          ? 'website_signal'
                          : mod.status === 'completed'
                            ? 'live_research'
                            : mod.id === 'company_xray'
                              ? 'founder_input'
                              : 'ai_hypothesis'
                      }
                      compact
                    />
                  </div>
                  <p className="text-xs text-[#D9C9BC] leading-relaxed">
                    {mod.summary}
                  </p>
                  {mod.sources.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {mod.sources.slice(0, 3).map((src, idx) => {
                        const href = sanitizeExternalHref(src.sourceUrl);
                        return href ? (
                          <a
                            key={idx}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-[11px] text-[#F5A54A] underline underline-offset-2 inline-flex items-center gap-1 hover:text-[#FFF4E2]"
                          >
                            <span>{src.sourceName.slice(0, 32)}</span>
                          </a>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

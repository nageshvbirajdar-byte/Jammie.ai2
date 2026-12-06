import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { trackEvent } from '../lib/analytics.ts';
import { LIVE_RESEARCH_FALLBACK_NOTICE } from '../lib/researchClient.ts';
import {
  resolveBrandMoveReveal,
  resolveCollabReveal,
  resolveMarketReveal,
} from '../lib/spillModel.ts';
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
import { GateBrandMove } from './gates/GateBrandMove.tsx';
import { GateCollab } from './gates/GateCollab.tsx';
import { GateMarket } from './gates/GateMarket.tsx';
import { GateMirror } from './gates/GateMirror.tsx';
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
  onAskJammiePrompt: (prompt: string) => void;
  onExplorePartnersInHQ: () => void;
  onRetryLiveResearch: () => void;
  onOpenPlan: () => void;
  onOpenCard: () => void;
}

export function HybridRevealScreen({
  profile,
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
  onUpdateTaskStatus,
  onEnrichCompetitor,
  onAskJammieAboutCompetitor,
  onAskJammiePrompt,
  onExplorePartnersInHQ,
  onRetryLiveResearch,
  onOpenPlan,
  onOpenCard,
}: HybridRevealScreenProps) {
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  useEffect(() => {
    if (gate !== 'overview') {
      trackEvent('reveal_chapter_viewed', { chapter: gate });
    }
  }, [gate]);

  const resolvedMarket = useMemo(
    () => resolveMarketReveal(profile, reveals),
    [profile, reveals]
  );
  const resolvedCollab = useMemo(
    () => resolveCollabReveal(profile, reveals),
    [profile, reveals]
  );
  const resolvedBrandMove = useMemo(
    () => resolveBrandMoveReveal(profile, reveals),
    [profile, reveals]
  );

  const switchGate = (nextGate: RevealGateView) => {
    if (nextGate === 'overview') {
      soundFx.playScreenSwitch();
    } else {
      soundFx.playSpillSelect();
    }
    onGateChange(nextGate);
  };

  const noticeText =
    !noticeDismissed && (researchNotice || isFounderDraftMode)
      ? researchNotice || LIVE_RESEARCH_FALLBACK_NOTICE
      : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {gate === 'overview' ? (
        <FiveGatesOverview
          visitedGates={visitedGates}
          spillReplayKey={spillReplayKey}
          onEnterGate={(g) => onGateChange(g)}
          onOpenPlan={onOpenPlan}
          onOpenCard={onOpenCard}
        />
      ) : (
        <>
          {/* Subtle Dismissible Research Status Chip (Only when live research paused) */}
          {noticeText && (
            <div className="flex items-center justify-end">
              <div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[#3F2D28] bg-[#160D0C] px-3.5 py-1.5 text-[11px] text-[#D9C9BC]">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-[#F5A54A] shrink-0"
                />
                <span>{noticeText}</span>
                <button
                  type="button"
                  disabled={isRetryingResearch}
                  onClick={onRetryLiveResearch}
                  className="font-mono font-bold text-[#F5A54A] hover:text-[#FFF4E2] underline underline-offset-2 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${isRetryingResearch ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isRetryingResearch ? 'Retrying...' : 'Retry'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNoticeDismissed(true)}
                  aria-label="Dismiss notice"
                  className="text-[#9D8C80] hover:text-[#FFF4E2] cursor-pointer"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* Active Spill Insight Chapter (1-Card Progressive Disclosure) */}
          {gate === 1 && (
            <GateMirror
              profile={profile}
              mirror={reveals.mirror}
              onUpdateProfile={onUpdateProfile}
              onGoToNextSpill={() => switchGate(2)}
              onBackToOverview={() => switchGate('overview')}
              onCrackJar={onOpenCard}
            />
          )}

          {gate === 2 && (
            <RivalSelectorArena
              profile={profile}
              competitors={reveals.competitors}
              onEnrichCompetitor={onEnrichCompetitor}
              onAskJammieAbout={onAskJammieAboutCompetitor}
              onGoToNextSpill={() => switchGate(3)}
              onGoToPrevSpill={() => switchGate(1)}
              onBackToOverview={() => switchGate('overview')}
              onCrackJar={onOpenCard}
            />
          )}

          {gate === 3 && (
            <GateMarket
              profile={profile}
              market={resolvedMarket}
              customer={reveals.customer}
              onFindOpportunity={() =>
                onAskJammiePrompt(
                  'Explain this market opportunity simply and give me one quick way to test demand this week.'
                )
              }
              onGoToNextSpill={() => switchGate(4)}
              onGoToPrevSpill={() => switchGate(2)}
              onBackToOverview={() => switchGate('overview')}
              onCrackJar={onOpenCard}
            />
          )}

          {gate === 4 && (
            <GateCollab
              profile={profile}
              collab={resolvedCollab}
              blindSpot={reveals.blindSpot}
              onExplorePartners={onExplorePartnersInHQ}
              onGoToNextSpill={() => switchGate(5)}
              onGoToPrevSpill={() => switchGate(3)}
              onBackToOverview={() => switchGate('overview')}
              onCrackJar={onOpenCard}
            />
          )}

          {gate === 5 && (
            <GateBrandMove
              profile={profile}
              brandMove={resolvedBrandMove}
              opportunities={reveals.opportunities}
              growthPlan={reveals.growthPlan}
              onUpdateOpportunityStatus={onUpdateOpportunityStatus}
              onUpdateTaskStatus={onUpdateTaskStatus}
              onGoToPrevSpill={() => switchGate(4)}
              onBackToOverview={() => switchGate('overview')}
              onOpenPlan={onOpenPlan}
              onOpenCard={onOpenCard}
            />
          )}
        </>
      )}
    </div>
  );
}

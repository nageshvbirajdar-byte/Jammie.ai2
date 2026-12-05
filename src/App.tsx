import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { JammieWordmark } from './components/BrandMark.tsx';
import { CustomCursor } from './components/CustomCursor.tsx';
import { HookLandingScreen } from './components/HookLandingScreen.tsx';
import { HybridRevealScreen } from './components/HybridRevealScreen.tsx';
import { InvestigationScreen } from './components/InvestigationScreen.tsx';
import { JammieHQ, type HQTabId } from './components/JammieHQ.tsx';
import { OnboardingScreen } from './components/OnboardingScreen.tsx';
import { TopBar, type NavDestination } from './components/TopBar.tsx';
import {
  captureReferralFromUrl,
  captureShareIdFromUrl,
  trackEvent,
} from './lib/analytics.ts';
import { JAMMIE_SITE_URL } from './lib/share.ts';
import type {
  AskJammieMessage,
  BusinessRealityCard,
  CompetitorDeepIntel,
  CompetitorItem,
  FounderProfile,
  OpportunityItem,
  ResearchJobState,
  RevealGateNumber,
  RevealGateView,
  RoadmapTaskStatus,
  ShareCardRecord,
  WorkspaceState,
} from './types/jammie.ts';

type ScreenView = 'hook' | 'onboarding' | 'investigation' | 'reveal' | 'hq';

const WORKSPACE_STORAGE_KEY = 'jammie_workspace_v1';
const REVEAL_GATE_STORAGE_KEY = 'jammie_reveal_chapter_v1';
const VISITED_GATES_STORAGE_KEY = 'jammie_visited_gates_v1';

function loadLocalWorkspace(): WorkspaceState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorkspaceState;
    if (parsed && parsed.profile && parsed.workspaceId) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function loadSavedGate(): RevealGateView {
  if (typeof window === 'undefined') return 'overview';
  try {
    const raw = window.localStorage.getItem(REVEAL_GATE_STORAGE_KEY);
    if (!raw || raw === 'overview') return 'overview';
    const num = Number(raw);
    if (Number.isInteger(num) && num >= 1 && num <= 5) {
      return num as RevealGateNumber;
    }
  } catch {
    return 'overview';
  }
  return 'overview';
}

function loadVisitedGates(): RevealGateNumber[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(VISITED_GATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as number[];
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (n): n is RevealGateNumber => Number.isInteger(n) && n >= 1 && n <= 5
      );
    }
  } catch {
    return [];
  }
  return [];
}

export default function App() {
  const [screen, setScreen] = useState<ScreenView>('hook');
  const [hqTab, setHqTab] = useState<HQTabId>('business');
  const [revealGate, setRevealGate] = useState<RevealGateView>(() =>
    loadSavedGate()
  );
  const [visitedGates, setVisitedGates] = useState<RevealGateNumber[]>(() =>
    loadVisitedGates()
  );
  const [onboardingNonce, setOnboardingNonce] = useState(0);
  const [initialAskPrompt, setInitialAskPrompt] = useState<string | null>(null);
  const [openCardStudio, setOpenCardStudio] = useState(false);

  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [sharedCard, setSharedCard] = useState<ShareCardRecord | null>(null);
  const [sharedCardStatus, setSharedCardStatus] = useState<
    'idle' | 'loading' | 'ready' | 'expired'
  >('idle');

  const [workspace, setWorkspace] = useState<WorkspaceState | null>(() =>
    loadLocalWorkspace()
  );
  const [draftProfile, setDraftProfile] = useState<FounderProfile | null>(null);
  const [activeJob, setActiveJob] = useState<ResearchJobState | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [investigationError, setInvestigationError] = useState<string | null>(
    null
  );
  const [spillReplayKey, setSpillReplayKey] = useState(0);

  const pollTimerRef = useRef<number | null>(null);
  const researchSessionIdRef = useRef<number>(0);
  const researchAbortRef = useRef<AbortController | null>(null);

  const persistWorkspace = useCallback((next: WorkspaceState | null) => {
    setWorkspace(next);
    if (typeof window !== 'undefined') {
      try {
        if (next) {
          window.localStorage.setItem(
            WORKSPACE_STORAGE_KEY,
            JSON.stringify(next)
          );
        } else {
          window.localStorage.removeItem(WORKSPACE_STORAGE_KEY);
        }
      } catch {
        // Non-blocking
      }
    }
    if (next) {
      void fetch('/api/workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspace: next }),
      }).catch(() => {
        // Non-blocking background sync
      });
    }
  }, []);

  useEffect(() => {
    const ref = captureReferralFromUrl();
    setReferralCode(ref);
    const sid = captureShareIdFromUrl();
    if (!sid) return;

    setSharedCardStatus('loading');
    fetch(`/api/share-cards/${encodeURIComponent(sid)}`)
      .then(async (res) => {
        if (!res.ok) {
          setSharedCardStatus('expired');
          return;
        }
        const data = (await res.json()) as { shareCard: ShareCardRecord };
        setSharedCard(data.shareCard);
        setSharedCardStatus('ready');
        trackEvent('shared_link_visited', { stage: data.shareCard.card.stage });
      })
      .catch(() => setSharedCardStatus('expired'));
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [screen, revealGate]);

  const cancelActiveResearch = useCallback(() => {
    researchSessionIdRef.current += 1;
    if (pollTimerRef.current) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (researchAbortRef.current) {
      researchAbortRef.current.abort();
      researchAbortRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cancelActiveResearch();
    };
  }, [cancelActiveResearch]);

  const updateRevealGate = useCallback((nextGate: RevealGateView) => {
    setRevealGate(nextGate);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(REVEAL_GATE_STORAGE_KEY, String(nextGate));
      } catch {
        // Non-blocking
      }
    }
    if (nextGate !== 'overview') {
      setVisitedGates((prev) => {
        if (prev.includes(nextGate)) return prev;
        const nextVisited = [...prev, nextGate];
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(
              VISITED_GATES_STORAGE_KEY,
              JSON.stringify(nextVisited)
            );
          } catch {
            // Non-blocking
          }
        }
        return nextVisited;
      });
    }
  }, []);

  const resetVisitedGates = useCallback(() => {
    setVisitedGates([]);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(VISITED_GATES_STORAGE_KEY);
      } catch {
        // Non-blocking
      }
    }
  }, []);

  const commitJobToWorkspace = useCallback(
    (profile: FounderProfile, job: ResearchJobState) => {
      const isDifferentJob = workspace?.lastJobId !== job.jobId;
      if (isDifferentJob) {
        updateRevealGate('overview');
        resetVisitedGates();
        setSpillReplayKey((k) => k + 1);
      }
      const nextWorkspace: WorkspaceState = {
        workspaceId:
          isDifferentJob || !workspace?.workspaceId
            ? `ws_${Date.now().toString(36)}`
            : workspace.workspaceId,
        founderName: isDifferentJob ? undefined : workspace?.founderName,
        profile,
        teaser: job.teaser,
        modules: job.modules,
        reveals: job.reveals,
        lastJobId: job.jobId,
        isFounderDraftMode: Boolean(job.isFounderDraftMode),
        savedRealityCard: isDifferentJob
          ? null
          : (workspace?.savedRealityCard ?? null),
        chatHistory: isDifferentJob ? [] : (workspace?.chatHistory ?? []),
        updatedAt: new Date().toISOString(),
      };
      persistWorkspace(nextWorkspace);
    },
    [persistWorkspace, resetVisitedGates, updateRevealGate, workspace]
  );

  const pollJobStatus = useCallback(
    (jobId: string, profile: FounderProfile, sessionId: number) => {
      if (pollTimerRef.current) {
        window.clearTimeout(pollTimerRef.current);
      }

      const tick = async () => {
        if (researchSessionIdRef.current !== sessionId) return;
        try {
          const controller = new AbortController();
          researchAbortRef.current = controller;
          const res = await fetch(`/api/research/${encodeURIComponent(jobId)}`, {
            signal: controller.signal,
          });
          if (researchSessionIdRef.current !== sessionId) return;
          if (!res.ok) return;
          const data = (await res.json()) as { job: ResearchJobState };
          if (researchSessionIdRef.current !== sessionId) return;
          setActiveJob(data.job);

          if (data.job.reveals) {
            commitJobToWorkspace(profile, data.job);
            trackEvent('deep_research_completed', {
              stage: profile.stage,
              deepStatus: data.job.deepStatus,
            });
            if (referralCode === 'share') {
              trackEvent('referral_reveal_completed', {
                stage: profile.stage,
              });
            }
            return;
          }

          if (data.job.deepStatus === 'failed') {
            setInvestigationError(
              data.job.errorMessage || 'Deep intelligence modules failed.'
            );
            return;
          }

          pollTimerRef.current = window.setTimeout(tick, 1400);
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (researchSessionIdRef.current !== sessionId) return;
          pollTimerRef.current = window.setTimeout(tick, 2000);
        }
      };

      pollTimerRef.current = window.setTimeout(tick, 1000);
    },
    [commitJobToWorkspace, referralCode]
  );

  const handleStartInvestigation = async (
    profile: FounderProfile,
    forceFresh = false
  ) => {
    cancelActiveResearch();
    const sessionId = researchSessionIdRef.current;
    const controller = new AbortController();
    researchAbortRef.current = controller;

    const isDifferentCompany =
      !workspace ||
      workspace.profile.businessName !== profile.businessName ||
      workspace.profile.websiteUrl !== profile.websiteUrl ||
      workspace.profile.businessDescription !== profile.businessDescription;

    if (isDifferentCompany || forceFresh) {
      persistWorkspace(null);
      updateRevealGate('overview');
      resetVisitedGates();
      setInitialAskPrompt(null);
      setOpenCardStudio(false);
    }

    setDraftProfile(profile);
    setActiveJob(null);
    setInvestigationError(null);
    setIsStarting(true);
    setScreen('investigation');

    try {
      const res = await fetch('/api/research/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, forceFresh }),
        signal: controller.signal,
      });
      if (researchSessionIdRef.current !== sessionId) return;
      const rawText = await res.text();
      if (researchSessionIdRef.current !== sessionId) return;
      let data: {
        jobId?: string;
        job?: ResearchJobState;
        message?: string;
      } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        setInvestigationError(
          `Research server returned an unexpected response (${res.status}). Please retry.`
        );
        return;
      }

      if (data.job) {
        setActiveJob(data.job);
      }

      if (!res.ok || !data.job || data.job.quickStatus === 'failed') {
        setInvestigationError(
          data.message ||
            data.job?.errorMessage ||
            'Live web research is currently unavailable.'
        );
        return;
      }

      trackEvent('quick_discovery_completed', {
        stage: profile.stage,
        hasTeaser: Boolean(data.job.teaser),
      });

      if (data.job.reveals) {
        commitJobToWorkspace(profile, data.job);
      } else {
        pollJobStatus(data.job.jobId, profile, sessionId);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (researchSessionIdRef.current !== sessionId) return;
      setInvestigationError(
        'Could not connect to Jammie research server. Check connection and retry.'
      );
    } finally {
      if (researchSessionIdRef.current === sessionId) {
        setIsStarting(false);
      }
    }
  };

  const handleRetryInvestigation = async () => {
    if (!draftProfile) return;
    if (!activeJob?.jobId) {
      await handleStartInvestigation(draftProfile, true);
      return;
    }

    const sessionId = researchSessionIdRef.current;
    setIsRetrying(true);
    setInvestigationError(null);
    try {
      const res = await fetch(
        `/api/research/${encodeURIComponent(activeJob.jobId)}/retry`,
        { method: 'POST', signal: researchAbortRef.current?.signal }
      );
      if (researchSessionIdRef.current !== sessionId) return;
      const data = (await res.json()) as {
        job?: ResearchJobState;
        message?: string;
      };
      if (researchSessionIdRef.current !== sessionId) return;
      if (data.job) setActiveJob(data.job);
      if (!res.ok) {
        setInvestigationError(
          data.message || 'Retry did not succeed yet.'
        );
      } else if (data.job) {
        pollJobStatus(data.job.jobId, draftProfile, sessionId);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (researchSessionIdRef.current !== sessionId) return;
      setInvestigationError('Network error during retry.');
    } finally {
      if (researchSessionIdRef.current === sessionId) {
        setIsRetrying(false);
      }
    }
  };

  const handleUseFounderDraft = async () => {
    const profile = draftProfile ?? workspace?.profile;
    if (!profile) return;
    const sessionId = researchSessionIdRef.current;
    setIsRetrying(true);
    try {
      const res = await fetch('/api/research/founder-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile }),
        signal: researchAbortRef.current?.signal,
      });
      if (researchSessionIdRef.current !== sessionId) return;
      const data = (await res.json()) as { job?: ResearchJobState };
      if (researchSessionIdRef.current !== sessionId) return;
      if (res.ok && data.job) {
        setActiveJob(data.job);
        commitJobToWorkspace(profile, data.job);
        setScreen('reveal');
      }
    } finally {
      if (researchSessionIdRef.current === sessionId) {
        setIsRetrying(false);
      }
    }
  };

  const handleUpdateProfile = (nextProfile: FounderProfile) => {
    if (!workspace) return;
    persistWorkspace({
      ...workspace,
      profile: nextProfile,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUpdateOpportunityStatus = (
    oppId: string,
    status: OpportunityItem['status']
  ) => {
    if (!workspace?.reveals) return;
    const updatedOpps = workspace.reveals.opportunities.map((o) =>
      o.id === oppId ? { ...o, status } : o
    );
    if (status === 'saved')
      trackEvent('opportunity_saved', { stage: workspace.profile.stage });
    if (status === 'dismissed')
      trackEvent('opportunity_dismissed', { stage: workspace.profile.stage });

    persistWorkspace({
      ...workspace,
      reveals: {
        ...workspace.reveals,
        opportunities: updatedOpps,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleReprioritizeOpportunity = (oppId: string) => {
    if (!workspace?.reveals) return;
    const current = [...workspace.reveals.opportunities];
    const targetIdx = current.findIndex((o) => o.id === oppId);
    if (targetIdx <= 0) return;
    const [picked] = current.splice(targetIdx, 1);
    current.unshift(picked);

    persistWorkspace({
      ...workspace,
      reveals: {
        ...workspace.reveals,
        opportunities: current,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUpdateTaskStatus = (taskId: string, status: RoadmapTaskStatus) => {
    if (!workspace?.reveals) return;
    const updatedTasks = workspace.reveals.growthPlan.tasks.map((t) =>
      t.id === taskId ? { ...t, status } : t
    );
    trackEvent('roadmap_task_updated', {
      status,
      stage: workspace.profile.stage,
    });
    persistWorkspace({
      ...workspace,
      reveals: {
        ...workspace.reveals,
        growthPlan: {
          ...workspace.reveals.growthPlan,
          tasks: updatedTasks,
        },
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleEnrichCompetitor = (
    competitorId: string,
    deepIntel: CompetitorDeepIntel
  ) => {
    if (!workspace?.reveals) return;
    const updatedCompetitors = workspace.reveals.competitors.map((c, idx) => {
      const cid = c.id || `comp-${idx + 1}`;
      return cid === competitorId || c.name === competitorId
        ? { ...c, deepIntel }
        : c;
    });
    persistWorkspace({
      ...workspace,
      reveals: {
        ...workspace.reveals,
        competitors: updatedCompetitors,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleNavigate = (dest: NavDestination) => {
    if (dest === 'hook') {
      setScreen('hook');
    } else if (dest === 'reveal') {
      setScreen(workspace?.reveals ? 'reveal' : 'onboarding');
    } else if (dest === 'hq') {
      setHqTab('business');
      setScreen('hq');
    } else if (dest === 'opportunities') {
      setHqTab('opportunities');
      setScreen('hq');
    } else if (dest === 'plan') {
      setHqTab('plan');
      setScreen('hq');
    }
  };

  const handleResetWorkspace = () => {
    cancelActiveResearch();
    if (workspace?.workspaceId) {
      void fetch(`/api/workspace/${encodeURIComponent(workspace.workspaceId)}`, {
        method: 'DELETE',
      }).catch(() => {});
    }
    persistWorkspace(null);
    updateRevealGate('overview');
    resetVisitedGates();
    setActiveJob(null);
    setDraftProfile(null);
    setScreen('hook');
  };

  const activeNavDestination: NavDestination =
    screen === 'hook'
      ? 'hook'
      : screen === 'reveal'
        ? 'reveal'
        : hqTab === 'opportunities'
          ? 'opportunities'
          : hqTab === 'plan'
            ? 'plan'
            : 'hq';

  const startFreshOnboarding = () => {
    cancelActiveResearch();
    setDraftProfile(null);
    setActiveJob(null);
    setInvestigationError(null);
    setOnboardingNonce((n) => n + 1);
    setScreen('onboarding');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#1E1412] text-[#FFF4E2]">
      <CustomCursor />
      <TopBar
        hasWorkspace={Boolean(workspace?.reveals)}
        activeDestination={activeNavDestination}
        onNavigate={handleNavigate}
        onStartNewReveal={startFreshOnboarding}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {screen === 'hook' && (
            <motion.div
              key="hook"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <HookLandingScreen
                existingWorkspace={workspace}
                sharedCard={sharedCard}
                sharedCardStatus={sharedCardStatus}
                onStartReveal={startFreshOnboarding}
                onResumeWorkspace={() => {
                  setScreen(workspace?.reveals ? 'reveal' : 'onboarding');
                }}
              />
            </motion.div>
          )}

          {screen === 'onboarding' && (
            <motion.div
              key={`onboarding-${onboardingNonce}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24 }}
            >
              <OnboardingScreen
                key={`form-${onboardingNonce}`}
                initialProfile={draftProfile}
                isSubmitting={isStarting}
                onBack={() => setScreen('hook')}
                onStartInvestigation={(p) => void handleStartInvestigation(p)}
              />
            </motion.div>
          )}

          {screen === 'investigation' && (
            <motion.div
              key="investigation"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
            >
              <InvestigationScreen
                job={activeJob}
                errorMessage={investigationError}
                isRetrying={isRetrying}
                onRetry={() => void handleRetryInvestigation()}
                onUseFounderDraft={() => void handleUseFounderDraft()}
                onOpenReveal={() => setScreen('reveal')}
                onBackToIntake={() => setScreen('onboarding')}
              />
            </motion.div>
          )}

          {screen === 'reveal' && workspace?.reveals && (
            <motion.div
              key="reveal"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
            >
              <HybridRevealScreen
                profile={workspace.profile}
                teaser={workspace.teaser}
                modules={workspace.modules}
                reveals={workspace.reveals}
                isFounderDraftMode={workspace.isFounderDraftMode}
                gate={revealGate}
                visitedGates={visitedGates}
                spillReplayKey={spillReplayKey}
                onGateChange={updateRevealGate}
                onUpdateProfile={handleUpdateProfile}
                onUpdateOpportunityStatus={handleUpdateOpportunityStatus}
                onReprioritizeOpportunity={handleReprioritizeOpportunity}
                onUpdateTaskStatus={handleUpdateTaskStatus}
                onEnrichCompetitor={handleEnrichCompetitor}
                onAskJammieAboutCompetitor={(comp: CompetitorItem) => {
                  setInitialAskPrompt(
                    `Compare me directly against ${comp.name} and give me one low-cost experiment to win customers they overlook.`
                  );
                  setHqTab('ask');
                  setScreen('hq');
                }}
                onExploreOpportunity={(opp) => {
                  setInitialAskPrompt(
                    `Let's dig deeper into "${opp.title}". What risks should I check before running "${opp.suggestedExperiment}"?`
                  );
                  setHqTab('ask');
                  setScreen('hq');
                }}
                onOpenPlan={() => {
                  setOpenCardStudio(false);
                  setHqTab('plan');
                  setScreen('hq');
                }}
                onOpenCard={() => {
                  setOpenCardStudio(true);
                  setHqTab('business');
                  setScreen('hq');
                }}
                onOpenHQ={() => {
                  setOpenCardStudio(false);
                  setHqTab('watch');
                  setScreen('hq');
                }}
              />
            </motion.div>
          )}

          {screen === 'hq' && workspace && (
            <motion.div
              key="hq"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
            >
              <JammieHQ
                workspace={workspace}
                activeTab={hqTab}
                revealGate={revealGate}
                initialAskPrompt={initialAskPrompt}
                initialShowCard={openCardStudio}
                onChangeTab={(tab) => {
                  setInitialAskPrompt(null);
                  setOpenCardStudio(false);
                  setHqTab(tab);
                }}
                onUpdateProfile={handleUpdateProfile}
                onUpdateOpportunityStatus={handleUpdateOpportunityStatus}
                onEnrichCompetitor={handleEnrichCompetitor}
                onUpdateTaskStatus={handleUpdateTaskStatus}
                onSaveRealityCard={(card: BusinessRealityCard) => {
                  persistWorkspace({
                    ...workspace,
                    savedRealityCard: card,
                    updatedAt: new Date().toISOString(),
                  });
                }}
                onAppendChatMessages={(messages: AskJammieMessage[]) => {
                  persistWorkspace({
                    ...workspace,
                    chatHistory: [...workspace.chatHistory, ...messages].slice(-24),
                    updatedAt: new Date().toISOString(),
                  });
                }}
                onRerunResearch={() =>
                  void handleStartInvestigation(workspace.profile, true)
                }
                onResetWorkspace={handleResetWorkspace}
                onOpenReveal={() => setScreen('reveal')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-[#3F2D28] bg-[#160D0C] py-6 px-4 sm:px-6 text-xs text-[#BBA99C]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>
            Jammie · The Business Nobody Sees · Evidence-first AI Growth Companion
          </span>
          <a
            href={JAMMIE_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[#FFF4E2] hover:text-[#FF8FA3] transition-colors"
          >
            <JammieWordmark heightClass="h-4 w-[76px]" />
          </a>
        </div>
      </footer>
    </div>
  );
}

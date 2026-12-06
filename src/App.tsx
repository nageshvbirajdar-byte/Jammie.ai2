import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AskJammieDrawer } from './components/AskJammieDrawer.tsx';
import { JammieWordmark } from './components/BrandMark.tsx';
import { HookLandingScreen } from './components/HookLandingScreen.tsx';
import { HybridRevealScreen } from './components/HybridRevealScreen.tsx';
import { InvestigationScreen } from './components/InvestigationScreen.tsx';
import { JammieHQ, type HQTabId } from './components/JammieHQ.tsx';
import { OnboardingScreen } from './components/OnboardingScreen.tsx';
import { RevealReadyScreen } from './components/RevealReadyScreen.tsx';
import { TopBar, type NavDestination } from './components/TopBar.tsx';
import { CrackYourJarExperience } from './components/jar/CrackYourJarExperience.tsx';
import { PlayReferralScreen } from './components/jar/PlayReferralScreen.tsx';
import {
  captureReferralFromUrl,
  captureShareIdFromUrl,
  trackEvent,
} from './lib/analytics.ts';
import {
  BACKGROUND_RESEARCH_NOTICE,
  buildEmergencyLocalDraftJob,
  fetchValidatedApiJson,
  isResearchJobPayload,
  LIVE_RESEARCH_FALLBACK_NOTICE,
} from './lib/researchClient.ts';
import { JAMMIE_SITE_URL } from './lib/share.ts';
import { soundFx } from './lib/soundFx.ts';
import { gateToSpillContext } from './lib/spillModel.ts';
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
  SpillContextKey,
  WorkspaceState,
} from './types/jammie.ts';

type ScreenView =
  | 'hook'
  | 'onboarding'
  | 'investigation'
  | 'reveal_ready'
  | 'reveal'
  | 'hq'
  | 'jar'
  | 'play_referral';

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
  const initialShareId =
    typeof window !== 'undefined' ? captureShareIdFromUrl() : null;

  const [screen, setScreen] = useState<ScreenView>(() =>
    initialShareId ? 'play_referral' : 'hook'
  );
  const [hqTab, setHqTab] = useState<HQTabId>('business');
  const [revealGate, setRevealGate] = useState<RevealGateView>(() =>
    loadSavedGate()
  );
  const [visitedGates, setVisitedGates] = useState<RevealGateNumber[]>(() =>
    loadVisitedGates()
  );
  const [onboardingNonce, setOnboardingNonce] = useState(0);
  const [askDrawerOpen, setAskDrawerOpen] = useState(false);
  const [askPrefillPrompt, setAskPrefillPrompt] = useState<string | null>(null);
  const [openCardStudio, setOpenCardStudio] = useState(false);
  const [jarReturnScreen, setJarReturnScreen] = useState<'reveal' | 'hq'>('reveal');

  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [playShareId] = useState<string>(initialShareId ?? '');
  const [sharedCard, setSharedCard] = useState<ShareCardRecord | null>(null);
  const [sharedCardStatus, setSharedCardStatus] = useState<
    'idle' | 'loading' | 'ready' | 'expired'
  >(() => (initialShareId ? 'loading' : 'idle'));

  const [workspace, setWorkspace] = useState<WorkspaceState | null>(() =>
    loadLocalWorkspace()
  );
  const [draftProfile, setDraftProfile] = useState<FounderProfile | null>(null);
  const [activeJob, setActiveJob] = useState<ResearchJobState | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [spillReplayKey, setSpillReplayKey] = useState(0);

  const pollTimerRef = useRef<number | null>(null);
  const researchSessionIdRef = useRef<number>(0);
  const researchAbortRef = useRef<AbortController | null>(null);
  const isStartingRef = useRef(false);
  const hasMountedScreenRef = useRef(false);
  const workspaceRef = useRef<WorkspaceState | null>(workspace);
  workspaceRef.current = workspace;

  const persistWorkspace = useCallback((next: WorkspaceState | null) => {
    workspaceRef.current = next;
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
    if (!sid) {
      // If user landed directly on /play without a valid ref, still launch them into a fresh jar flow cleanly
      if (
        typeof window !== 'undefined' &&
        window.location.pathname.replace(/\/+$/, '') === '/play'
      ) {
        setSharedCardStatus('expired');
        setScreen('play_referral');
      }
      return;
    }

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

  useEffect(() => {
    if (!hasMountedScreenRef.current) {
      hasMountedScreenRef.current = true;
      return;
    }
    soundFx.playScreenSwitch();
  }, [screen]);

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
    (
      profile: FounderProfile,
      job: ResearchJobState,
      options?: { notice?: string | null; overrideLastJobId?: string }
    ) => {
      const currentWs = workspaceRef.current;
      const effectiveJobId = options?.overrideLastJobId ?? job.jobId;
      const isDifferentJob = currentWs?.lastJobId !== effectiveJobId;

      if (isDifferentJob) {
        updateRevealGate('overview');
        resetVisitedGates();
        setSpillReplayKey((k) => k + 1);
        setAskDrawerOpen(false);
        setAskPrefillPrompt(null);
      }

      const nextNotice =
        options?.notice !== undefined
          ? options.notice
          : job.isFounderDraftMode
            ? LIVE_RESEARCH_FALLBACK_NOTICE
            : null;

      const nextWorkspace: WorkspaceState = {
        workspaceId:
          isDifferentJob || !currentWs?.workspaceId
            ? `ws_${Date.now().toString(36)}`
            : currentWs.workspaceId,
        founderName: isDifferentJob ? undefined : currentWs?.founderName,
        profile,
        teaser: job.teaser,
        modules: job.modules,
        reveals: job.reveals,
        lastJobId: effectiveJobId,
        isFounderDraftMode: Boolean(job.isFounderDraftMode),
        researchNotice: nextNotice,
        savedRealityCard: isDifferentJob
          ? null
          : (currentWs?.savedRealityCard ?? null),
        chatHistory: isDifferentJob ? [] : (currentWs?.chatHistory ?? []),
        updatedAt: new Date().toISOString(),
      };
      persistWorkspace(nextWorkspace);
    },
    [persistWorkspace, resetVisitedGates, updateRevealGate]
  );

  const fetchFounderFallbackJob = useCallback(
    async (
      profile: FounderProfile,
      signal?: AbortSignal,
      existingTeaser?: ResearchJobState['teaser']
    ): Promise<ResearchJobState> => {
      try {
        const draftRes = await fetchValidatedApiJson('/api/research/founder-draft', {
          method: 'POST',
          body: { profile },
          callerSignal: signal,
          timeoutMs: 12000,
          maxRetries: 1,
          validate: isResearchJobPayload,
        });
        if (draftRes.ok && draftRes.data.job.reveals) {
          return draftRes.data.job;
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          throw err;
        }
      }
      return buildEmergencyLocalDraftJob(profile, existingTeaser);
    },
    []
  );

  const activateNonBlockingFallback = useCallback(
    async (
      profile: FounderProfile,
      sessionId: number,
      signal?: AbortSignal,
      options?: {
        notice?: string | null;
        overrideLastJobId?: string;
        existingTeaser?: ResearchJobState['teaser'];
      }
    ) => {
      try {
        const fallbackJob = await fetchFounderFallbackJob(
          profile,
          signal,
          options?.existingTeaser
        );
        if (researchSessionIdRef.current !== sessionId) return;
        setActiveJob((prev) =>
          prev && options?.overrideLastJobId ? prev : fallbackJob
        );
        commitJobToWorkspace(profile, fallbackJob, {
          notice: options?.notice ?? LIVE_RESEARCH_FALLBACK_NOTICE,
          overrideLastJobId: options?.overrideLastJobId,
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (researchSessionIdRef.current !== sessionId) return;
        const emergency = buildEmergencyLocalDraftJob(profile, options?.existingTeaser);
        setActiveJob(emergency);
        commitJobToWorkspace(profile, emergency, {
          notice: options?.notice ?? LIVE_RESEARCH_FALLBACK_NOTICE,
          overrideLastJobId: options?.overrideLastJobId,
        });
      }
    },
    [commitJobToWorkspace, fetchFounderFallbackJob]
  );

  const pollJobStatus = useCallback(
    (
      jobId: string,
      profile: FounderProfile,
      sessionId: number,
      existingTeaser?: ResearchJobState['teaser']
    ) => {
      if (pollTimerRef.current) {
        window.clearTimeout(pollTimerRef.current);
      }

      let pollCount = 0;
      const MAX_POLLS = 28;

      const tick = async () => {
        if (researchSessionIdRef.current !== sessionId) return;
        pollCount += 1;
        try {
          const controller = new AbortController();
          researchAbortRef.current = controller;
          const res = await fetchValidatedApiJson(
            `/api/research/${encodeURIComponent(jobId)}`,
            {
              method: 'GET',
              callerSignal: controller.signal,
              timeoutMs: 10000,
              maxRetries: 1,
              validate: isResearchJobPayload,
            }
          );

          if (researchSessionIdRef.current !== sessionId) return;

          if (!res.ok) {
            if (pollCount >= MAX_POLLS || res.status === 404 || res.status === 400) {
              await activateNonBlockingFallback(profile, sessionId, controller.signal, {
                notice: LIVE_RESEARCH_FALLBACK_NOTICE,
                overrideLastJobId: jobId,
                existingTeaser,
              });
              return;
            }
            pollTimerRef.current = window.setTimeout(tick, 1800);
            return;
          }

          const nextJob = res.data.job;
          setActiveJob(nextJob);

          if (nextJob.reveals) {
            commitJobToWorkspace(profile, nextJob, { notice: null });
            trackEvent('deep_research_completed', {
              stage: profile.stage,
              deepStatus: nextJob.deepStatus,
            });
            if (referralCode === 'share') {
              trackEvent('referral_reveal_completed', {
                stage: profile.stage,
              });
            }
            return;
          }

          if (nextJob.deepStatus === 'failed' || pollCount >= MAX_POLLS) {
            await activateNonBlockingFallback(profile, sessionId, controller.signal, {
              notice: LIVE_RESEARCH_FALLBACK_NOTICE,
              overrideLastJobId: jobId,
              existingTeaser: nextJob.teaser ?? existingTeaser,
            });
            return;
          }

          pollTimerRef.current = window.setTimeout(tick, 1400);
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (researchSessionIdRef.current !== sessionId) return;
          if (pollCount >= MAX_POLLS) {
            await activateNonBlockingFallback(profile, sessionId, undefined, {
              notice: LIVE_RESEARCH_FALLBACK_NOTICE,
              overrideLastJobId: jobId,
              existingTeaser,
            });
            return;
          }
          pollTimerRef.current = window.setTimeout(tick, 2000);
        }
      };

      pollTimerRef.current = window.setTimeout(tick, 1000);
    },
    [activateNonBlockingFallback, commitJobToWorkspace, referralCode]
  );

  const handleStartInvestigation = async (
    profile: FounderProfile,
    forceFresh = false
  ) => {
    if (isStartingRef.current) return;
    isStartingRef.current = true;

    cancelActiveResearch();
    const sessionId = researchSessionIdRef.current;
    const controller = new AbortController();
    researchAbortRef.current = controller;

    const currentWs = workspaceRef.current;
    const isDifferentCompany =
      !currentWs ||
      currentWs.profile.businessName !== profile.businessName ||
      currentWs.profile.websiteUrl !== profile.websiteUrl ||
      currentWs.profile.businessDescription !== profile.businessDescription;

    if (isDifferentCompany || forceFresh) {
      persistWorkspace(null);
      updateRevealGate('overview');
      resetVisitedGates();
      setAskDrawerOpen(false);
      setAskPrefillPrompt(null);
      setOpenCardStudio(false);
    }

    setDraftProfile(profile);
    setActiveJob(null);
    setIsStarting(true);
    setScreen('investigation');

    try {
      const startRes = await fetchValidatedApiJson('/api/research/start', {
        method: 'POST',
        body: { profile, forceFresh },
        callerSignal: controller.signal,
        timeoutMs: 18000,
        maxRetries: 1,
        validate: isResearchJobPayload,
      });

      if (researchSessionIdRef.current !== sessionId) return;

      if (
        !startRes.ok ||
        startRes.data.job.quickStatus === 'failed'
      ) {
        await activateNonBlockingFallback(
          profile,
          sessionId,
          controller.signal,
          { notice: LIVE_RESEARCH_FALLBACK_NOTICE }
        );
        return;
      }

      const startedJob = startRes.data.job;
      setActiveJob(startedJob);

      trackEvent('quick_discovery_completed', {
        stage: profile.stage,
        hasTeaser: Boolean(startedJob.teaser),
      });

      if (startedJob.reveals) {
        commitJobToWorkspace(profile, startedJob, { notice: null });
      } else {
        pollJobStatus(
          startedJob.jobId,
          profile,
          sessionId,
          startedJob.teaser
        );
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (researchSessionIdRef.current !== sessionId) return;
      await activateNonBlockingFallback(
        profile,
        sessionId,
        controller.signal,
        { notice: LIVE_RESEARCH_FALLBACK_NOTICE }
      );
    } finally {
      if (researchSessionIdRef.current === sessionId) {
        setIsStarting(false);
      }
      isStartingRef.current = false;
    }
  };

  const handleCompleteLenses = async () => {
    const profile = draftProfile ?? workspaceRef.current?.profile;
    if (workspaceRef.current?.reveals) {
      setScreen('reveal_ready');
      return;
    }
    if (!profile) {
      setScreen('onboarding');
      return;
    }

    const sessionId = researchSessionIdRef.current;
    const liveJobId = activeJob?.jobId;
    const isLiveStillPolling = Boolean(
      liveJobId &&
        activeJob?.quickStatus === 'completed' &&
        activeJob?.deepStatus !== 'failed'
    );

    await activateNonBlockingFallback(
      profile,
      sessionId,
      researchAbortRef.current?.signal,
      {
        notice: isLiveStillPolling
          ? BACKGROUND_RESEARCH_NOTICE
          : LIVE_RESEARCH_FALLBACK_NOTICE,
        overrideLastJobId: isLiveStillPolling ? liveJobId : undefined,
        existingTeaser: activeJob?.teaser,
      }
    );

    if (researchSessionIdRef.current === sessionId) {
      setScreen('reveal_ready');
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

  const handleOpenAskDrawer = useCallback((prefill?: string) => {
    setAskPrefillPrompt(prefill ?? null);
    setAskDrawerOpen(true);
    soundFx.playPop();
  }, []);

  const handleNavigate = (dest: NavDestination) => {
    if (dest === 'hook') {
      setScreen('hook');
    } else if (dest === 'reveal') {
      setScreen(workspace?.reveals ? 'reveal' : 'onboarding');
    } else if (dest === 'hq') {
      setOpenCardStudio(false);
      setHqTab('business');
      setScreen('hq');
    } else if (dest === 'opportunities') {
      setOpenCardStudio(false);
      setHqTab('opportunities');
      setScreen('hq');
    } else if (dest === 'plan') {
      setOpenCardStudio(false);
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
    setAskDrawerOpen(false);
    setAskPrefillPrompt(null);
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
    isStartingRef.current = false;
    setIsStarting(false);
    setAskDrawerOpen(false);
    setAskPrefillPrompt(null);
    setDraftProfile(null);
    setActiveJob(null);
    setOnboardingNonce((n) => n + 1);
    setScreen('onboarding');
  };

  const openJarExperience = useCallback(
    (from: 'reveal' | 'hq') => {
      if (!workspaceRef.current) return;
      setAskDrawerOpen(false);
      setOpenCardStudio(false);
      setJarReturnScreen(from);
      setScreen('jar');
    },
    []
  );

  const showFloatingAskTrigger =
    Boolean(workspace?.reveals) &&
    ((screen === 'reveal' && revealGate !== 'overview') || screen === 'hq');

  const activeSpillContext: SpillContextKey =
    screen === 'hq' ? 'hq' : gateToSpillContext(revealGate);

  if (screen === 'play_referral') {
    return (
      <PlayReferralScreen
        shareId={playShareId}
        sharedCard={sharedCard}
        status={sharedCardStatus === 'idle' ? 'loading' : sharedCardStatus}
        onCrackOwnJar={() => {
          if (typeof window !== 'undefined' && window.location.pathname === '/play') {
            window.history.replaceState({}, '', '/');
          }
          startFreshOnboarding();
        }}
        onExploreHome={() => {
          if (typeof window !== 'undefined' && window.location.pathname === '/play') {
            window.history.replaceState({}, '', '/');
          }
          setScreen('hook');
        }}
      />
    );
  }

  if (screen === 'jar' && workspace) {
    return (
      <CrackYourJarExperience
        workspace={workspace}
        visitedGates={visitedGates}
        onExit={() => setScreen(jarReturnScreen)}
        onInspectSpill={(spillId) => {
          updateRevealGate(spillId);
          setScreen('reveal');
        }}
        onUpdateBusinessInputs={() => {
          setDraftProfile(workspace.profile);
          setOnboardingNonce((n) => n + 1);
          setScreen('onboarding');
        }}
        onSaveCard={(card: BusinessRealityCard) => {
          const latest = workspaceRef.current ?? workspace;
          persistWorkspace({
            ...latest,
            savedRealityCard: card,
            updatedAt: new Date().toISOString(),
          });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#1E1412] text-[#FFF4E2]">
      <TopBar
        screen={screen}
        hasWorkspace={Boolean(workspace?.reveals)}
        activeDestination={activeNavDestination}
        revealGate={revealGate}
        visitedGates={visitedGates}
        isRetryingResearch={isStarting}
        onSelectGate={updateRevealGate}
        onRetryLiveResearch={
          workspace?.profile
            ? () => void handleStartInvestigation(workspace.profile, true)
            : undefined
        }
        onNavigate={handleNavigate}
        onOpenCard={() => openJarExperience(screen === 'hq' ? 'hq' : 'reveal')}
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
                sharedCard={sharedCard}
                sharedCardStatus={sharedCardStatus}
                onStartReveal={startFreshOnboarding}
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
                profile={draftProfile ?? workspace?.profile ?? null}
                job={activeJob}
                onOpenReveal={() => void handleCompleteLenses()}
                onBackToIntake={() => setScreen('onboarding')}
              />
            </motion.div>
          )}

          {screen === 'reveal_ready' && (
            <motion.div
              key="reveal_ready"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
            >
              <RevealReadyScreen
                businessName={
                  workspace?.profile.businessName || draftProfile?.businessName
                }
                onOpenFiveSpills={() => {
                  updateRevealGate('overview');
                  setScreen('reveal');
                }}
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
                researchNotice={workspace.researchNotice}
                isRetryingResearch={isStarting}
                gate={revealGate}
                visitedGates={visitedGates}
                spillReplayKey={spillReplayKey}
                onGateChange={updateRevealGate}
                onUpdateProfile={handleUpdateProfile}
                onUpdateOpportunityStatus={handleUpdateOpportunityStatus}
                onReprioritizeOpportunity={handleReprioritizeOpportunity}
                onUpdateTaskStatus={handleUpdateTaskStatus}
                onEnrichCompetitor={handleEnrichCompetitor}
                onAskJammieAboutCompetitor={(comp: CompetitorItem) =>
                  handleOpenAskDrawer(
                    `Compare me directly against ${comp.name} and give me one low-cost experiment to win customers they overlook.`
                  )
                }
                onAskJammiePrompt={(prompt: string) => handleOpenAskDrawer(prompt)}
                onExplorePartnersInHQ={() => {
                  setOpenCardStudio(false);
                  setHqTab('opportunities');
                  setScreen('hq');
                }}
                onRetryLiveResearch={() =>
                  void handleStartInvestigation(workspace.profile, true)
                }
                onOpenPlan={() => {
                  setOpenCardStudio(false);
                  setHqTab('plan');
                  setScreen('hq');
                }}
                onOpenCard={() => openJarExperience('reveal')}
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
                initialShowCard={openCardStudio}
                onChangeTab={(tab) => {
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
                onOpenAskDrawer={handleOpenAskDrawer}
                onRerunResearch={() =>
                  void handleStartInvestigation(workspace.profile, true)
                }
                onResetWorkspace={handleResetWorkspace}
                onOpenReveal={() => setScreen('reveal')}
                onOpenJar={() => openJarExperience('hq')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Compact Contextual Ask Jammie Trigger (only inside active spill gates or HQ) */}
      {showFloatingAskTrigger && !askDrawerOpen && (
        <button
          type="button"
          onMouseEnter={() => soundFx.playHover()}
          onClick={() => handleOpenAskDrawer()}
          className="fixed bottom-5 right-5 z-40 jammie-btn-secondary px-4 py-2.5 rounded-full text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
          aria-label="Open Ask Jammie drawer"
        >
          <MessageCircle className="w-4 h-4 text-[#D7192F]" aria-hidden="true" />
          <span>Ask Jammie</span>
        </button>
      )}

      {/* Compact Contextual Ask Jammie Slide-Over Drawer */}
      {workspace?.reveals && (
        <AskJammieDrawer
          key={workspace.workspaceId}
          open={askDrawerOpen}
          workspace={workspace}
          activeSpill={activeSpillContext}
          prefillPrompt={askPrefillPrompt}
          onClose={() => setAskDrawerOpen(false)}
          onAppendChatMessages={(messages: AskJammieMessage[]) => {
            const latest = workspaceRef.current;
            if (!latest || latest.workspaceId !== workspace.workspaceId) return;
            persistWorkspace({
              ...latest,
              chatHistory: [...latest.chatHistory, ...messages].slice(-24),
              updatedAt: new Date().toISOString(),
            });
          }}
        />
      )}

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
            <JammieWordmark heightClass="h-7" />
          </a>
        </div>
      </footer>
    </div>
  );
}

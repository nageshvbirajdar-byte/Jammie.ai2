import type {
  FounderProfile,
  InstantTeaser,
  ResearchJobState,
  ResearchModuleResult,
  RevealData,
} from '../types/jammie.ts';
import {
  resolveBrandMoveReveal,
  resolveCollabReveal,
  resolveMarketReveal,
} from './spillModel.ts';

export const LIVE_RESEARCH_FALLBACK_NOTICE =
  'Live research is taking a break. Your reveal is ready with founder input and available signals.';

export const BACKGROUND_RESEARCH_NOTICE =
  'Live signals are still settling in the background — your Five Spills are ready to explore.';

export type ApiParseFailureReason =
  | 'invalid_content_type'
  | 'empty_body'
  | 'html_response'
  | 'invalid_json'
  | 'invalid_schema'
  | 'http_error'
  | 'timeout'
  | 'network_error';

export type SafeApiResult<T> =
  | { ok: true; status: number; data: T }
  | {
      ok: false;
      status: number;
      reason: ApiParseFailureReason;
      errorCode?: string;
      message?: string;
      data?: Partial<T>;
    };

export function isResearchJobObject(raw: unknown): raw is ResearchJobState {
  if (!raw || typeof raw !== 'object') return false;
  const j = raw as Record<string, unknown>;
  return (
    typeof j.jobId === 'string' &&
    j.jobId.length > 0 &&
    Array.isArray(j.modules) &&
    (j.quickStatus === 'running' ||
      j.quickStatus === 'completed' ||
      j.quickStatus === 'failed') &&
    (j.deepStatus === 'queued' ||
      j.deepStatus === 'running' ||
      j.deepStatus === 'completed' ||
      j.deepStatus === 'partial' ||
      j.deepStatus === 'failed')
  );
}

export interface ResearchJobPayload {
  jobId?: string;
  job: ResearchJobState;
  error?: string;
  message?: string;
  deduplicated?: boolean;
}

export function isResearchJobPayload(raw: unknown): raw is ResearchJobPayload {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return isResearchJobObject(obj.job);
}

export async function parseValidatedApiJson<T>(
  res: Response,
  validate: (data: unknown) => data is T
): Promise<SafeApiResult<T>> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return {
      ok: false,
      status: res.status,
      reason: 'invalid_content_type',
    };
  }

  let rawText = '';
  try {
    rawText = await res.text();
  } catch {
    return {
      ok: false,
      status: res.status,
      reason: 'network_error',
    };
  }

  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      ok: false,
      status: res.status,
      reason: 'empty_body',
    };
  }

  if (
    trimmed.startsWith('<') ||
    trimmed.toLowerCase().startsWith('<!doctype') ||
    trimmed.toLowerCase().startsWith('<html')
  ) {
    return {
      ok: false,
      status: res.status,
      reason: 'html_response',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      status: res.status,
      reason: 'invalid_json',
    };
  }

  const parsedObj =
    parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  const errorCode =
    typeof parsedObj?.error === 'string' ? parsedObj.error : undefined;
  const message =
    typeof parsedObj?.message === 'string' ? parsedObj.message : undefined;

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      reason: 'http_error',
      errorCode,
      message,
      data: parsedObj ? (parsedObj as Partial<T>) : undefined,
    };
  }

  if (!validate(parsed)) {
    return {
      ok: false,
      status: res.status,
      reason: 'invalid_schema',
      errorCode,
      message,
      data: parsedObj ? (parsedObj as Partial<T>) : undefined,
    };
  }

  return {
    ok: true,
    status: res.status,
    data: parsed,
  };
}

function shouldRetryResult<T>(res: SafeApiResult<T>): boolean {
  if (res.ok) return false;
  if (res.errorCode === 'MISSING_API_KEY' || res.errorCode === 'INVALID_INPUT') {
    return false;
  }
  if (
    res.reason === 'timeout' ||
    res.reason === 'network_error' ||
    res.reason === 'invalid_content_type' ||
    res.reason === 'empty_body' ||
    res.reason === 'html_response' ||
    res.reason === 'invalid_json' ||
    res.reason === 'invalid_schema'
  ) {
    return true;
  }
  return res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504;
}

function combineAbortSignals(
  callerSignal: AbortSignal | undefined,
  timeoutMs: number
): { signal: AbortSignal; cleanup: () => void; didTimeout: () => boolean } {
  const controller = new AbortController();
  let timedOut = false;

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onCallerAbort = () => {
    controller.abort();
  };

  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      window.clearTimeout(timer);
      if (callerSignal) {
        callerSignal.removeEventListener('abort', onCallerAbort);
      }
    },
    didTimeout: () => timedOut,
  };
}

export async function fetchValidatedApiJson<T>(
  url: string,
  options: {
    method?: 'GET' | 'POST';
    body?: unknown;
    callerSignal?: AbortSignal;
    timeoutMs?: number;
    maxRetries?: number;
    validate: (data: unknown) => data is T;
  }
): Promise<SafeApiResult<T>> {
  const {
    method = 'GET',
    body,
    callerSignal,
    timeoutMs = 16000,
    maxRetries = 1,
    validate,
  } = options;

  let lastResult: SafeApiResult<T> = {
    ok: false,
    status: 0,
    reason: 'network_error',
  };

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (callerSignal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const { signal, cleanup, didTimeout } = combineAbortSignals(
      callerSignal,
      timeoutMs
    );

    try {
      const response = await fetch(url, {
        method,
        headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal,
      });

      const parsed = await parseValidatedApiJson(response, validate);
      if (parsed.ok) {
        return parsed;
      }

      lastResult = parsed;
      if (attempt < maxRetries && shouldRetryResult(parsed)) {
        const delayMs = 550 * Math.pow(2, attempt) + Math.floor(Math.random() * 160);
        await new Promise((r) => window.setTimeout(r, delayMs));
        continue;
      }
      return parsed;
    } catch (err) {
      if (callerSignal?.aborted) {
        throw err;
      }
      lastResult = {
        ok: false,
        status: 0,
        reason: didTimeout() ? 'timeout' : 'network_error',
      };
      if (attempt < maxRetries) {
        const delayMs = 550 * Math.pow(2, attempt) + Math.floor(Math.random() * 160);
        await new Promise((r) => window.setTimeout(r, delayMs));
        continue;
      }
      return lastResult;
    } finally {
      cleanup();
    }
  }

  return lastResult;
}

/**
 * Pure client-side emergency safety net used ONLY if even /api/research/founder-draft
 * is unreachable. Never invents competitor names, reviews, or market numbers.
 */
export function buildEmergencyLocalDraftJob(
  profile: FounderProfile,
  existingTeaser?: InstantTeaser | null
): ResearchJobState {
  const now = new Date().toISOString();
  const marketLabel = profile.location?.cityRegion || profile.geography || 'your market';
  const site = profile.extractedSite;
  const siteSummary = site
    ? `${site.title}${site.description ? ` — ${site.description}` : ''}`
    : null;
  const sources = site
    ? [
        {
          sourceName: site.title || 'Founder Website',
          sourceUrl: site.url,
          accessedAt: site.fetchedAt,
        },
      ]
    : [];

  const teaser: InstantTeaser = existingTeaser ?? {
    classification: `${profile.stage.toUpperCase()} · Founder Workspace`,
    marketCategory: profile.industry || 'Custom Market',
    initialAlternatives: ['Current buyer workarounds & habits (status quo)'],
    promisingArea: `Clarifying value for ${profile.targetCustomer} around "${profile.primaryGoal}".`,
    teaserHeadline: 'Built cleanly from your founder input and available signals.',
    teaserInsight: siteSummary
      ? `Grounded in your description and public website context (${siteSummary}).`
      : 'Grounded in your founder story without inventing external competitor figures.',
    tag: site ? 'fact' : 'hypothesis',
    confidence: site ? 'medium' : 'low',
    sourceName: site?.title,
    sourceUrl: site?.url,
    accessedAt: now,
  };

  const modules: ResearchModuleResult[] = [
    'company_xray',
    'competitor_intelligence',
    'customer_intelligence',
    'market_signals',
    'brand_positioning',
    'marketing_distribution',
    'opportunity_radar',
  ].map((id) => ({
    id: id as ResearchModuleResult['id'],
    title: id.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
    status: 'limited',
    summary:
      id === 'company_xray' && siteSummary
        ? `Anchored on founder input and public website signal: ${siteSummary}`
        : 'Prepared from founder input; retry live research anytime for fresh external signals.',
    claims: [
      {
        claim:
          id === 'company_xray'
            ? profile.businessDescription
            : `Hypothesis anchored to ${profile.targetCustomer} in ${marketLabel}.`,
        tag: id === 'company_xray' ? 'fact' : 'hypothesis',
        confidence: id === 'company_xray' ? 'medium' : 'low',
        sourceName: site?.title,
        sourceUrl: site?.url,
        accessedAt: now,
      },
    ],
    sources: id === 'company_xray' ? sources : [],
    updatedAt: now,
  }));

  const reveals: RevealData = {
    mirror: {
      whatYouOffer: profile.businessDescription,
      whoYouServe: profile.targetCustomer,
      coreProblemSolved: profile.primaryGoal,
      positioningSummary: siteSummary
        ? `Website reads: "${siteSummary}". Built for ${profile.targetCustomer} in ${marketLabel}.`
        : `Built for ${profile.targetCustomer} in ${marketLabel} focused on ${profile.primaryGoal}.`,
      keyDifferentiation:
        'Test whether your clearest promise lands in the first 10 seconds against familiar habits.',
      confidence: site ? 'medium' : 'low',
      tag: site ? 'fact' : 'hypothesis',
    },
    competitors: [
      {
        id: 'comp-status-quo',
        name: 'Status-quo manual workaround',
        category: 'status_quo',
        relevanceReason:
          'Before buying anything new, customers compare against keeping their current routine.',
        positioning: 'Zero switching effort, familiar, but leaves core friction unsolved.',
        strengths: 'Already habitual for buyers with zero learning curve.',
        gaps: 'Does not solve the focused outcome described in your brief.',
        cityRegion: marketLabel,
        coordinateSource: 'estimated_zone',
        tag: 'hypothesis',
        confidence: 'low',
      },
    ],
    customer: {
      likelySegments: [profile.targetCustomer],
      buyingDrivers: [
        `Progress toward: ${profile.primaryGoal}`,
        'Immediate clarity on who it helps and what changes first',
      ],
      purchaseObjections: [
        'Effort required to switch from an existing habit',
        'Unclear proof on first glance',
      ],
      observedSignals: site
        ? [
            {
              claim: `Website headline signal: "${site.h1 || site.title}"`,
              tag: 'fact',
              confidence: 'medium',
              sourceName: site.title,
              sourceUrl: site.url,
              accessedAt: site.fetchedAt,
            },
          ]
        : [],
      inferredPatterns: [
        `Buyers in ${marketLabel} weigh how fast they see value versus keeping what they use today.`,
      ],
      unmetNeeds: ['Direct buyer validation conversations confirm real willingness to switch.'],
    },
    blindSpot: {
      title: 'First-Impression Clarity Gap',
      category: 'positioning_gap',
      explanation: `New visitors may not immediately connect "${profile.businessDescription}" with why they should switch today.`,
      evidenceSummary: 'Anchored on founder input; ready to validate with live signals.',
      tag: 'hypothesis',
      confidence: 'low',
      sources,
      explicitUnknowns: 'Live external competitor & review signals can be refreshed via Retry.',
    },
    opportunities: [
      {
        id: 'opp-draft-1',
        title: '15-Second Clarity Check',
        description: `Share your core promise with 5 people matching "${profile.targetCustomer}" and capture their exact first reaction.`,
        supportingEvidence: 'Derived from founder brief.',
        whyItMatters: 'Turns insider intuition into language strangers recognize right away.',
        targetCustomer: profile.targetCustomer,
        suggestedExperiment:
          'Show your 2-sentence pitch for 10 seconds and ask them what problem it solves and for whom.',
        estimatedEffort: '2 hours',
        estimatedCost: '$0',
        successMetric: '4/5 repeat your core benefit clearly.',
        confidence: 'medium',
        tag: 'hypothesis',
        assumptions: 'Assumes direct access to 5 target customers.',
        sources,
        status: 'unreviewed',
      },
    ],
    growthPlan: {
      planTitle: 'Focused 30-Day Opportunity Path',
      stageLabel: `${profile.stage} stage`,
      budgetFitNote: profile.budgetRange
        ? `Sized for ${profile.budgetRange}.`
        : 'Lean founder execution.',
      tasks: [
        {
          id: 'w1-local',
          week: 1,
          weekTheme: 'Validate Core Assumption',
          whatToDo: `Ask 5 "${profile.targetCustomer}" buyers how they handle this problem today.`,
          whyItMatters: 'Reveals exact switching triggers.',
          howToExecute: 'Listen to their current workaround without pitching first.',
          estimatedEffort: '3 hours',
          successMetric: '5 candid buyer notes documented.',
          evidenceBasis: 'Founder input hypothesis.',
          status: 'not_started',
        },
        {
          id: 'w2-local',
          week: 2,
          weekTheme: 'Run First Experiment',
          whatToDo: `Test one sharper pitch focused on "${profile.primaryGoal}".`,
          whyItMatters: 'Measures real buyer response quickly.',
          howToExecute: 'Share with 15 target buyers and track replies.',
          estimatedEffort: '4 hours',
          successMetric: '3+ concrete conversations or signups.',
          evidenceBasis: 'Founder input hypothesis.',
          status: 'not_started',
        },
        {
          id: 'w3-local',
          week: 3,
          weekTheme: 'Analyse & Refine',
          whatToDo: 'Remove the top hesitation you heard in Week 2.',
          whyItMatters: 'Lifts conversion without extra spend.',
          howToExecute: 'Simplify your first step or pricing clarity.',
          estimatedEffort: '2 hours',
          successMetric: 'Updated offer live and retested.',
          evidenceBasis: 'Week 2 feedback.',
          status: 'not_started',
        },
        {
          id: 'w4-local',
          week: 4,
          weekTheme: 'Scale, Adjust, or Abandon',
          whatToDo: 'Commit to the strongest channel and repeat weekly.',
          whyItMatters: 'Builds steady traction.',
          howToExecute: 'Track weekly progress inside My HQ.',
          estimatedEffort: '2 hours',
          successMetric: 'Repeatable weekly cadence running.',
          evidenceBasis: 'Weeks 1–3 learnings.',
          status: 'not_started',
        },
      ],
    },
  };

  reveals.market = resolveMarketReveal(profile, reveals);
  reveals.collab = resolveCollabReveal(profile, reveals);
  reveals.brandMove = resolveBrandMoveReveal(profile, reveals);

  return {
    jobId: `draft_${Date.now().toString(36)}`,
    fingerprint: 'local_draft',
    createdAt: now,
    updatedAt: now,
    quickStatus: 'completed',
    deepStatus: 'completed',
    teaser,
    modules,
    reveals,
    canRetry: true,
    isFounderDraftMode: true,
  };
}

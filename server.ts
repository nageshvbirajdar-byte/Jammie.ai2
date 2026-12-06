import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  AskJammieMessage,
  BusinessRealityCard,
  CompetitorItem,
  ConfirmedLocation,
  DetectedSiteLocation,
  EvidenceSource,
  FounderProfile,
  FounderStage,
  JammieAnalyticsEventName,
  OperationModel,
  ResearchJobState,
  ShareCardRecord,
  SpillContextKey,
  WorkspaceState,
} from './src/types/jammie.ts';
import {
  buildFounderDraftBundle,
  createInitialModules,
  RESEARCH_MODULE_DEFINITIONS,
} from './src/server/founderDraft.ts';
import {
  isValidLatLng,
  reverseGeocodeCoordinates,
  searchLocationSuggestions,
} from './src/server/locationService.ts';
import {
  runAskJammie,
  runDeepCompetitorIntel,
  runQuickIntelligence,
  runSingleResearchPass,
  sanitizePlainText,
  sanitizePublicUrl,
  synthesizeDeepReveal,
} from './src/server/researchEngine.ts';
import { extractPublicWebsite } from './src/server/urlExtractor.ts';
import {
  createPrototypeDb,
  type PrototypeMetricName,
} from './src/server/prototypeDb.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ID_REGEX = /^[a-zA-Z0-9_-]{4,36}$/;
const EVENT_ID_REGEX = /^[a-zA-Z0-9_:-]{6,80}$/;
const JOB_TTL_MS = 24 * 60 * 60 * 1000;
const SHARE_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const WORKSPACE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_JOBS = 200;
const MAX_WORKSPACES = 300;

const ALLOWED_EVENTS = new Set<JammieAnalyticsEventName>([
  'onboarding_completed',
  'quick_discovery_completed',
  'deep_research_completed',
  'reveal_chapter_viewed',
  'opportunity_saved',
  'opportunity_dismissed',
  'roadmap_task_updated',
  'share_card_created',
  'shared_link_visited',
  'referral_reveal_completed',
  'ask_jammie_sent',
  'url_extracted',
  'location_confirmed',
  'competitor_inspected',
  'landscape_view_switched',
  'jar_experience_started',
  'jar_cracked',
  'jar_spread_saved',
  'jar_label_shared_published',
  'jar_label_downloaded',
]);

const ALLOWED_PROTOTYPE_METRICS = new Set<PrototypeMetricName>([
  'results_generated',
  'shares_started',
  'waitlist_clicks',
]);

function constantTimeKeyMatch(provided: string, expected: string): boolean {
  const providedHash = crypto.createHash('sha256').update(provided).digest();
  const expectedHash = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(providedHash, expectedHash);
}

function createRateLimiter(windowMs: number, maxRequests: number) {
  const buckets = new Map<string, number[]>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;
    const prev = buckets.get(ip) || [];
    const recent = prev.filter((ts) => ts > cutoff);
    if (recent.length >= maxRequests) {
      res.setHeader('Retry-After', String(Math.ceil(windowMs / 1000)));
      return res.status(429).json({
        error: 'RATE_LIMITED',
        message: 'Too many requests. Please pause a moment and retry.',
      });
    }
    recent.push(now);
    buckets.set(ip, recent);
    if (buckets.size > 2000) {
      for (const [k, list] of buckets.entries()) {
        if (list.every((ts) => ts <= cutoff)) {
          buckets.delete(k);
        }
      }
    }
    return next();
  };
}

function normalizeOperationModel(raw: unknown): OperationModel {
  if (
    raw === 'single_location' ||
    raw === 'multi_location' ||
    raw === 'service_area' ||
    raw === 'online_only'
  ) {
    return raw;
  }
  return 'single_location';
}

function normalizeLocationInput(raw: unknown): ConfirmedLocation | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const cityRegion = sanitizePlainText(obj.cityRegion, 120);
  const formattedAddress = sanitizePlainText(obj.formattedAddress, 200) || undefined;
  const country = sanitizePlainText(obj.country, 80) || undefined;

  if (!cityRegion && !formattedAddress && !isValidLatLng(obj.lat, obj.lng)) {
    return null;
  }

  const branches = Array.isArray(obj.branches)
    ? obj.branches
        .slice(0, 8)
        .map((b) => {
          if (!b || typeof b !== 'object') return null;
          const bo = b as Record<string, unknown>;
          const label = sanitizePlainText(bo.label, 80);
          if (!label) return null;
          return {
            label,
            address: sanitizePlainText(bo.address, 180) || undefined,
            lat: isValidLatLng(bo.lat, bo.lng) ? Number(bo.lat) : undefined,
            lng: isValidLatLng(bo.lat, bo.lng) ? Number(bo.lng) : undefined,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
    : undefined;

  return {
    operationModel: normalizeOperationModel(obj.operationModel),
    formattedAddress,
    cityRegion: cityRegion || formattedAddress || 'Confirmed Area',
    country,
    lat: isValidLatLng(obj.lat, obj.lng) ? Number(obj.lat) : undefined,
    lng: isValidLatLng(obj.lat, obj.lng) ? Number(obj.lng) : undefined,
    serviceAreas: Array.isArray(obj.serviceAreas)
      ? obj.serviceAreas
          .slice(0, 6)
          .map((s) => sanitizePlainText(s, 60))
          .filter(Boolean)
      : undefined,
    branches,
    confirmedByFounder: Boolean(obj.confirmedByFounder),
    detectedFromUrl: Boolean(obj.detectedFromUrl),
    detectionConfidence:
      obj.detectionConfidence === 'high' ||
      obj.detectionConfidence === 'medium' ||
      obj.detectionConfidence === 'low'
        ? obj.detectionConfidence
        : undefined,
  };
}

function normalizeDetectedLocation(raw: unknown): DetectedSiteLocation | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const guess =
    obj.operationModelGuess === 'single_location' ||
    obj.operationModelGuess === 'multi_location' ||
    obj.operationModelGuess === 'service_area' ||
    obj.operationModelGuess === 'online_only' ||
    obj.operationModelGuess === 'unknown'
      ? obj.operationModelGuess
      : 'unknown';

  const coordsObj =
    obj.coordinates && typeof obj.coordinates === 'object'
      ? (obj.coordinates as Record<string, unknown>)
      : null;
  const coordinates =
    coordsObj && isValidLatLng(coordsObj.lat, coordsObj.lng)
      ? { lat: Number(coordsObj.lat), lng: Number(coordsObj.lng) }
      : null;

  return {
    operationModelGuess: guess,
    confidence:
      obj.confidence === 'high' || obj.confidence === 'medium' || obj.confidence === 'low'
        ? obj.confidence
        : 'low',
    primaryAddress: sanitizePlainText(obj.primaryAddress, 180) || undefined,
    cityRegion: sanitizePlainText(obj.cityRegion, 120) || undefined,
    country: sanitizePlainText(obj.country, 80) || undefined,
    serviceAreas: Array.isArray(obj.serviceAreas)
      ? obj.serviceAreas.slice(0, 5).map((s) => sanitizePlainText(s, 60)).filter(Boolean)
      : [],
    branches: Array.isArray(obj.branches)
      ? obj.branches.slice(0, 6).map((s) => sanitizePlainText(s, 140)).filter(Boolean)
      : [],
    coordinates,
    detectionNote:
      sanitizePlainText(obj.detectionNote, 240) ||
      'Location detected from public site context.',
  };
}

function normalizeProfileInput(raw: unknown): {
  ok: true;
  profile: FounderProfile;
} | {
  ok: false;
  message: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, message: 'Provide your business details first.' };
  }
  const obj = raw as Record<string, unknown>;
  const businessDescription = sanitizePlainText(obj.businessDescription, 600);
  if (businessDescription.length < 6) {
    return {
      ok: false,
      message: 'Describe your business or idea in at least a few words.',
    };
  }

  const rawStage = obj.stage;
  const stage: FounderStage =
    rawStage === 'dreamer' || rawStage === 'builder' || rawStage === 'scaler'
      ? rawStage
      : 'builder';

  const location = normalizeLocationInput(obj.location);
  const targetCustomer =
    sanitizePlainText(obj.targetCustomer, 200) || 'Early adopters / general buyers';
  const geography =
    sanitizePlainText(obj.geography, 120) ||
    location?.cityRegion ||
    'Global / Online';
  const primaryGoal =
    sanitizePlainText(obj.primaryGoal, 500) ||
    'Find clearer positioning and growth opportunities';
  const selectedGoals = Array.isArray(obj.selectedGoals)
    ? obj.selectedGoals
        .slice(0, 6)
        .map((g) => sanitizePlainText(g, 110))
        .filter(Boolean)
    : undefined;

  const websiteUrl = sanitizePublicUrl(obj.websiteUrl);
  const businessName = sanitizePlainText(obj.businessName, 100) || undefined;
  const industry = sanitizePlainText(obj.industry, 100) || undefined;
  const budgetRange = sanitizePlainText(obj.budgetRange, 80) || undefined;
  const socialLinks = sanitizePlainText(obj.socialLinks, 220) || undefined;

  let extractedSite = null;
  if (obj.extractedSite && typeof obj.extractedSite === 'object') {
    const es = obj.extractedSite as Record<string, unknown>;
    const esUrl = sanitizePublicUrl(es.url);
    if (esUrl) {
      extractedSite = {
        url: esUrl,
        title: sanitizePlainText(es.title, 140),
        description: sanitizePlainText(es.description, 320),
        h1: sanitizePlainText(es.h1, 180),
        textSummary: sanitizePlainText(es.textSummary, 750),
        fetchedAt: sanitizePlainText(es.fetchedAt, 40) || new Date().toISOString(),
        detectedLocation: normalizeDetectedLocation(es.detectedLocation),
      };
    }
  }

  return {
    ok: true,
    profile: {
      businessDescription,
      stage,
      targetCustomer,
      geography,
      primaryGoal,
      ...(selectedGoals && selectedGoals.length > 0 ? { selectedGoals } : {}),
      websiteUrl,
      businessName,
      industry,
      budgetRange,
      socialLinks,
      extractedSite,
      location,
    },
  };
}

function fingerprintProfile(profile: FounderProfile): string {
  const key = JSON.stringify([
    profile.businessDescription.toLowerCase(),
    profile.stage,
    profile.targetCustomer.toLowerCase(),
    profile.geography.toLowerCase(),
    profile.primaryGoal.toLowerCase(),
    profile.selectedGoals ?? [],
    profile.websiteUrl || '',
    profile.businessName || '',
    profile.location?.operationModel || '',
    profile.location?.cityRegion?.toLowerCase() || '',
    profile.location?.lat?.toFixed(3) || '',
    profile.location?.lng?.toFixed(3) || '',
  ]);
  return crypto.createHash('sha256').update(key).digest('hex').slice(0, 24);
}

interface StoredJob {
  job: ResearchJobState;
  profile: FounderProfile;
  quickNotes: string;
  quickSources: EvidenceSource[];
  expiresAt: number;
}

interface StoredShare {
  record: ShareCardRecord;
  expiresAt: number;
}

interface StoredWorkspace {
  workspace: WorkspaceState;
  expiresAt: number;
}

export interface CreateAppOptions {
  dbPath?: string;
  writeRateLimitMax?: number;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '350kb' }));

  const prototypeDb = createPrototypeDb(options.dbPath);
  app.locals.prototypeDb = prototypeDb;

  const eventCounts: Record<string, number> = {};
  for (const ev of ALLOWED_EVENTS) {
    eventCounts[ev] = 0;
  }

  const jobsStore = new Map<string, StoredJob>();
  const activeFingerprintToJob = new Map<string, string>();
  const workspacesStore = new Map<string, StoredWorkspace>();

  const writeLimiter = createRateLimiter(
    60_000,
    options.writeRateLimitMax ?? 120
  );
  const researchLimiter = createRateLimiter(
    60_000,
    options.writeRateLimitMax ?? 60
  );

  const pruneMap = <T extends { expiresAt: number }>(
    store: Map<string, T>,
    maxSize: number
  ) => {
    const now = Date.now();
    for (const [key, val] of store.entries()) {
      if (val.expiresAt <= now) {
        store.delete(key);
      }
    }
    while (store.size >= maxSize) {
      const oldest = store.keys().next().value;
      if (!oldest) break;
      store.delete(oldest);
    }
  };

  async function executeDeepPipeline(stored: StoredJob) {
    const { job, profile, quickNotes, quickSources } = stored;
    const now = () => new Date().toISOString();

    job.deepStatus = 'running';
    job.updatedAt = now();

    type ResearchModuleResultId = (typeof RESEARCH_MODULE_DEFINITIONS)[number]['id'];

    const setModulesStatus = (
      ids: Array<ResearchModuleResultId>,
      status: 'running' | 'completed' | 'limited' | 'failed',
      summaryOverride?: string,
      sources?: EvidenceSource[],
      errorMsg?: string
    ) => {
      for (const mod of job.modules) {
        if (ids.includes(mod.id)) {
          mod.status = status;
          if (summaryOverride) mod.summary = summaryOverride;
          if (sources && sources.length > 0) mod.sources = sources;
          if (errorMsg) mod.errorMessage = errorMsg;
          mod.updatedAt = now();
        }
      }
      job.updatedAt = now();
    };

    setModulesStatus(
      ['company_xray', 'competitor_intelligence', 'market_signals'],
      'running',
      'Searching local & category competitor positioning and market signals...'
    );
    setModulesStatus(
      ['customer_intelligence', 'brand_positioning', 'marketing_distribution'],
      'running',
      'Investigating buyer voice, reviews, and channel fit...'
    );

    const [pass1, pass2] = await Promise.all([
      runSingleResearchPass({
        profile,
        passType: 'competitors_market',
        quickNotes,
      }),
      runSingleResearchPass({
        profile,
        passType: 'customers_distribution',
        quickNotes,
      }),
    ]);

    if (!pass1.ok) {
      setModulesStatus(
        ['competitor_intelligence', 'market_signals'],
        'failed',
        'Live competitor/market search failed.',
        undefined,
        pass1.errorMessage
      );
    } else {
      setModulesStatus(
        ['competitor_intelligence', 'market_signals'],
        pass1.sources.length > 0 ? 'completed' : 'limited',
        'Grounded competitor and market notes collected; synthesizing insights...',
        pass1.sources
      );
    }

    if (!pass2.ok) {
      setModulesStatus(
        ['customer_intelligence', 'brand_positioning', 'marketing_distribution'],
        'failed',
        'Live customer/distribution search failed.',
        undefined,
        pass2.errorMessage
      );
    } else {
      setModulesStatus(
        ['customer_intelligence', 'brand_positioning', 'marketing_distribution'],
        pass2.sources.length > 0 ? 'completed' : 'limited',
        'Customer voice and distribution patterns collected; synthesizing...',
        pass2.sources
      );
    }

    if (!pass1.ok && !pass2.ok) {
      job.deepStatus = 'failed';
      job.errorCode = 'UPSTREAM_ERROR';
      job.errorMessage =
        'Deep research searches could not complete. Retry investigation or switch to Founder-Drafted mode.';
      job.canRetry = true;
      job.updatedAt = now();
      return;
    }

    setModulesStatus(
      ['company_xray', 'opportunity_radar'],
      'running',
      'Synthesizing 3D Competitive Landscape, Blind Spot, and 30-Day Plan...'
    );

    const combinedSources: EvidenceSource[] = [];
    const seenUrls = new Set<string>();
    for (const src of [
      ...quickSources,
      ...pass1.sources,
      ...pass2.sources,
      ...(profile.extractedSite
        ? [
            {
              sourceName: profile.extractedSite.title || 'Founder Website',
              sourceUrl: profile.extractedSite.url,
              accessedAt: profile.extractedSite.fetchedAt,
            },
          ]
        : []),
    ]) {
      const key = src.sourceUrl || src.sourceName;
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        combinedSources.push(src);
      }
    }

    const synthesis = await synthesizeDeepReveal({
      profile,
      quickNotes,
      competitorMarketNotes: pass1.notes,
      customerDistNotes: pass2.notes,
      allSources: combinedSources,
    });

    if (!synthesis.ok || !synthesis.reveals || !synthesis.modules) {
      setModulesStatus(
        ['opportunity_radar'],
        'failed',
        'Synthesis failed to structure final reveal.',
        undefined,
        synthesis.errorMessage
      );
      job.deepStatus = 'partial';
      job.errorCode = 'UPSTREAM_ERROR';
      job.errorMessage =
        'Collected search notes, but final reveal synthesis hit an upstream error. Please retry.';
      job.canRetry = true;
      job.updatedAt = now();
      return;
    }

    for (const mod of job.modules) {
      const modData = synthesis.modules[mod.id];
      if (modData) {
        mod.summary = modData.summary;
        mod.claims = modData.claims;
      }
      if (mod.status !== 'failed') {
        mod.status = combinedSources.length > 0 ? 'completed' : 'limited';
        if (mod.sources.length === 0) {
          mod.sources = combinedSources.slice(0, 4);
        }
      }
      mod.updatedAt = now();
    }

    job.reveals = synthesis.reveals;
    const anyFailed = job.modules.some((m) => m.status === 'failed');
    job.deepStatus = anyFailed ? 'partial' : 'completed';
    job.canRetry = anyFailed;
    job.updatedAt = now();
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Safe public configuration (waitlist link + team tag only — zero secrets)
  app.get('/api/config', (_req, res) => {
    const waitlistUrl =
      sanitizePublicUrl(process.env.PUBLIC_WAITLIST_URL) || null;
    const teamTag = sanitizePlainText(process.env.PUBLIC_TEAM_TAG, 48) || null;
    return res.json({
      waitlistUrl,
      teamTag,
    });
  });

  // Idempotent prototype metrics endpoint (persisted in SQLite)
  app.post('/api/metrics/event', writeLimiter, (req, res) => {
    const rawMetric = req.body?.metric;
    const rawEventId = req.body?.eventId;
    const rawShareId = req.body?.shareId;

    if (
      typeof rawMetric !== 'string' ||
      !ALLOWED_PROTOTYPE_METRICS.has(rawMetric as PrototypeMetricName)
    ) {
      return res.status(400).json({ error: 'INVALID_METRIC' });
    }

    if (
      typeof rawEventId !== 'string' ||
      !EVENT_ID_REGEX.test(rawEventId.trim())
    ) {
      return res.status(400).json({ error: 'INVALID_EVENT_ID' });
    }

    let shareId: string | undefined;
    if (rawShareId !== undefined && rawShareId !== null && rawShareId !== '') {
      if (typeof rawShareId !== 'string' || !ID_REGEX.test(rawShareId.trim())) {
        return res.status(400).json({ error: 'INVALID_SHARE_ID' });
      }
      shareId = rawShareId.trim();
    }

    const result = prototypeDb.recordPrototypeMetric(
      rawEventId.trim(),
      rawMetric as PrototypeMetricName,
      shareId
    );
    return res.status(200).json({
      ok: true,
      incremented: result.incremented,
    });
  });

  // Protected internal prototype metrics endpoint (never exposed unauthenticated)
  app.get('/api/internal/metrics', (req, res) => {
    const expectedKey = process.env.METRICS_ADMIN_KEY?.trim() || '';
    if (!expectedKey) {
      return res.status(503).json({
        error: 'METRICS_KEY_NOT_CONFIGURED',
        message: 'Set METRICS_ADMIN_KEY on the server to access internal metrics.',
      });
    }

    const authHeader = req.header('authorization') || '';
    const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    const providedKey =
      (bearerMatch ? bearerMatch[1] : req.header('x-admin-key') || '').trim();

    if (!providedKey || !constantTimeKeyMatch(providedKey, expectedKey)) {
      return res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Valid server metrics key required.',
      });
    }

    return res.json({
      counts: prototypeDb.getPrototypeCounts(),
      updatedAt: new Date().toISOString(),
    });
  });

  app.post('/api/events', writeLimiter, (req, res) => {
    const { eventName } = req.body ?? {};
    if (
      typeof eventName !== 'string' ||
      !ALLOWED_EVENTS.has(eventName as JammieAnalyticsEventName)
    ) {
      return res.status(400).json({ error: 'INVALID_EVENT' });
    }
    eventCounts[eventName] = (eventCounts[eventName] ?? 0) + 1;
    return res.status(200).json({
      ok: true,
      eventName,
      count: eventCounts[eventName],
    });
  });

  app.get('/api/events/summary', (_req, res) => {
    res.json({ counts: { ...eventCounts } });
  });

  // Location search & reverse geocoding (OpenStreetMap Nominatim proxy)
  app.get('/api/location/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    if (q.trim().length < 2) {
      return res.json({ ok: true, results: [] });
    }
    const result = await searchLocationSuggestions(q, 6);
    return res.json(result);
  });

  app.get('/api/location/reverse', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!isValidLatLng(lat, lng)) {
      return res.status(400).json({
        ok: false,
        location: null,
        message: 'Provide valid latitude and longitude coordinates.',
      });
    }
    const result = await reverseGeocodeCoordinates(lat, lng);
    return res.json(result);
  });

  // SSRF-guarded website metadata + address/location extraction
  app.post('/api/extract-url', researchLimiter, async (req, res) => {
    const rawUrl = req.body?.url;
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
      return res.status(400).json({
        error: 'INVALID_URL',
        message: 'Provide a website URL to inspect.',
      });
    }

    const result = await extractPublicWebsite(rawUrl);
    if (!result.ok) {
      return res.status(400).json({
        error: result.error,
        message: result.message,
      });
    }

    return res.json({ site: result.site });
  });

  // On-demand deep 5-part competitor teardown (Sections A-E)
  app.post('/api/competitors/analyze', researchLimiter, async (req, res) => {
    const normalized = normalizeProfileInput(req.body?.profile);
    if (!normalized.ok) {
      return res.status(400).json({
        error: 'INVALID_INPUT',
        message: normalized.message,
      });
    }

    const rawComp = req.body?.competitor as Partial<CompetitorItem> | undefined;
    const compName = sanitizePlainText(rawComp?.name, 90);
    if (!compName) {
      return res.status(400).json({
        error: 'INVALID_COMPETITOR',
        message: 'Provide a competitor name to analyze.',
      });
    }

    const competitor: CompetitorItem = {
      id: sanitizePlainText(rawComp?.id, 40) || undefined,
      name: compName,
      category:
        rawComp?.category === 'direct' ||
        rawComp?.category === 'indirect' ||
        rawComp?.category === 'status_quo'
          ? rawComp.category
          : 'direct',
      relevanceReason: sanitizePlainText(rawComp?.relevanceReason, 180),
      positioning: sanitizePlainText(rawComp?.positioning, 200),
      strengths: sanitizePlainText(rawComp?.strengths, 180),
      gaps: sanitizePlainText(rawComp?.gaps, 180),
      address: sanitizePlainText(rawComp?.address, 140) || undefined,
      cityRegion: sanitizePlainText(rawComp?.cityRegion, 90) || undefined,
      tag: 'estimate',
      confidence: 'medium',
    };

    const result = await runDeepCompetitorIntel({
      profile: normalized.profile,
      competitor,
    });

    if (!result.ok) {
      const status = result.errorCode === 'MISSING_API_KEY' ? 503 : 502;
      return res.status(status).json({
        error: result.errorCode,
        message: result.message,
      });
    }

    return res.json({ deepIntel: result.deepIntel });
  });

  // Start two-tier research job (Quick Discovery + Async Deep Intelligence)
  app.post('/api/research/start', researchLimiter, async (req, res) => {
    const normalized = normalizeProfileInput(req.body?.profile);
    if (!normalized.ok) {
      return res.status(400).json({
        error: 'INVALID_INPUT',
        message: normalized.message,
      });
    }

    const profile = normalized.profile;
    const fingerprint = fingerprintProfile(profile);
    const forceFresh = req.body?.forceFresh === true;

    pruneMap(jobsStore, MAX_JOBS);

    if (!forceFresh) {
      const existingId = activeFingerprintToJob.get(fingerprint);
      const existing = existingId ? jobsStore.get(existingId) : undefined;
      if (
        existing &&
        existing.expiresAt > Date.now() &&
        existing.job.quickStatus !== 'failed'
      ) {
        return res.json({
          jobId: existing.job.jobId,
          job: existing.job,
          deduplicated: true,
        });
      }
    }

    if (profile.websiteUrl && !profile.extractedSite) {
      const extracted = await extractPublicWebsite(profile.websiteUrl);
      if (extracted.ok) {
        profile.extractedSite = extracted.site;
      }
    }

    const quick = await runQuickIntelligence(profile);
    const now = new Date().toISOString();
    const jobId = crypto.randomBytes(6).toString('base64url');

    if (!quick.ok) {
      const failedJob: ResearchJobState = {
        jobId,
        fingerprint,
        createdAt: now,
        updatedAt: now,
        quickStatus: 'failed',
        deepStatus: 'failed',
        teaser: null,
        modules: createInitialModules(),
        reveals: null,
        errorCode: quick.errorCode,
        errorMessage: quick.message,
        canRetry: true,
      };
      jobsStore.set(jobId, {
        job: failedJob,
        profile,
        quickNotes: '',
        quickSources: [],
        expiresAt: Date.now() + JOB_TTL_MS,
      });
      const status = quick.errorCode === 'MISSING_API_KEY' ? 503 : 502;
      return res.status(status).json({
        error: quick.errorCode,
        message: quick.message,
        jobId,
        job: failedJob,
      });
    }

    const job: ResearchJobState = {
      jobId,
      fingerprint,
      createdAt: now,
      updatedAt: now,
      quickStatus: 'completed',
      deepStatus: 'queued',
      teaser: quick.teaser,
      modules: createInitialModules(),
      reveals: null,
      canRetry: false,
    };

    const stored: StoredJob = {
      job,
      profile,
      quickNotes: quick.groundingNotes,
      quickSources: quick.sources,
      expiresAt: Date.now() + JOB_TTL_MS,
    };
    jobsStore.set(jobId, stored);
    activeFingerprintToJob.set(fingerprint, jobId);

    void executeDeepPipeline(stored);

    return res.status(201).json({ jobId, job });
  });

  app.get('/api/research/:jobId', (req, res) => {
    const { jobId } = req.params;
    if (!ID_REGEX.test(jobId)) {
      return res.status(400).json({ error: 'INVALID_JOB_ID' });
    }
    const stored = jobsStore.get(jobId);
    if (!stored || stored.expiresAt <= Date.now()) {
      if (stored) jobsStore.delete(jobId);
      return res.status(404).json({ error: 'JOB_NOT_FOUND' });
    }
    return res.json({ job: stored.job });
  });

  app.post('/api/research/:jobId/retry', async (req, res) => {
    const { jobId } = req.params;
    if (!ID_REGEX.test(jobId)) {
      return res.status(400).json({ error: 'INVALID_JOB_ID' });
    }
    const stored = jobsStore.get(jobId);
    if (!stored || stored.expiresAt <= Date.now()) {
      return res.status(404).json({ error: 'JOB_NOT_FOUND' });
    }

    if (stored.job.quickStatus === 'failed') {
      const quick = await runQuickIntelligence(stored.profile);
      if (!quick.ok) {
        stored.job.errorCode = quick.errorCode;
        stored.job.errorMessage = quick.message;
        stored.job.updatedAt = new Date().toISOString();
        const status = quick.errorCode === 'MISSING_API_KEY' ? 503 : 502;
        return res.status(status).json({
          error: quick.errorCode,
          message: quick.message,
          job: stored.job,
        });
      }
      stored.job.quickStatus = 'completed';
      stored.job.teaser = quick.teaser;
      stored.quickNotes = quick.groundingNotes;
      stored.quickSources = quick.sources;
      stored.job.errorCode = undefined;
      stored.job.errorMessage = undefined;
    }

    if (stored.job.deepStatus !== 'running') {
      void executeDeepPipeline(stored);
    }

    return res.json({ job: stored.job });
  });

  app.post('/api/research/founder-draft', researchLimiter, async (req, res) => {
    const normalized = normalizeProfileInput(req.body?.profile);
    if (!normalized.ok) {
      return res.status(400).json({
        error: 'INVALID_INPUT',
        message: normalized.message,
      });
    }
    const profile = normalized.profile;
    if (profile.websiteUrl && !profile.extractedSite) {
      const extracted = await extractPublicWebsite(profile.websiteUrl);
      if (extracted.ok) {
        profile.extractedSite = extracted.site;
      }
    }

    const bundle = buildFounderDraftBundle(profile);
    const now = new Date().toISOString();
    const jobId = crypto.randomBytes(6).toString('base64url');
    const job: ResearchJobState = {
      jobId,
      fingerprint: fingerprintProfile(profile),
      createdAt: now,
      updatedAt: now,
      quickStatus: 'completed',
      deepStatus: 'completed',
      teaser: bundle.teaser,
      modules: bundle.modules,
      reveals: bundle.reveals,
      canRetry: true,
      isFounderDraftMode: true,
    };

    jobsStore.set(jobId, {
      job,
      profile,
      quickNotes: '',
      quickSources: [],
      expiresAt: Date.now() + JOB_TTL_MS,
    });

    return res.status(201).json({ jobId, job });
  });

  app.post('/api/ask-jammie', researchLimiter, async (req, res) => {
    const question = sanitizePlainText(req.body?.question, 500);
    if (question.length < 2) {
      return res.status(400).json({
        error: 'INVALID_QUESTION',
        message: 'Ask Jammie a question first.',
      });
    }

    const workspace = (req.body?.workspace ?? {}) as Partial<WorkspaceState>;
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const history: AskJammieMessage[] = rawHistory
      .slice(-6)
      .map((m: Partial<AskJammieMessage>, i: number) => ({
        id: String(m.id || `m-${i}`),
        role: m.role === 'user' ? 'user' : 'jammie',
        text: sanitizePlainText(m.text, 600),
        timestamp: sanitizePlainText(m.timestamp, 40) || new Date().toISOString(),
      }));

    const rawSpill = req.body?.activeSpill;
    const activeSpill: SpillContextKey =
      rawSpill === 'mirror' ||
      rawSpill === 'rivals' ||
      rawSpill === 'market' ||
      rawSpill === 'collab' ||
      rawSpill === 'brand_move' ||
      rawSpill === 'hq' ||
      rawSpill === 'overview'
        ? rawSpill
        : 'overview';

    const result = await runAskJammie({ question, workspace, history, activeSpill });
    if (!result.ok) {
      const status = result.errorCode === 'MISSING_API_KEY' ? 503 : 502;
      return res.status(status).json({
        error: result.errorCode,
        message: result.message,
      });
    }

    return res.json({
      reply: result.reply,
      sources: result.sources,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/workspace', (req, res) => {
    const raw = req.body?.workspace as Partial<WorkspaceState> | undefined;
    if (!raw || typeof raw !== 'object') {
      return res.status(400).json({ error: 'INVALID_WORKSPACE' });
    }
    const normalized = normalizeProfileInput(raw.profile);
    if (!normalized.ok) {
      return res.status(400).json({ error: 'INVALID_PROFILE', message: normalized.message });
    }

    pruneMap(workspacesStore, MAX_WORKSPACES);
    const workspaceId =
      typeof raw.workspaceId === 'string' && ID_REGEX.test(raw.workspaceId)
        ? raw.workspaceId
        : crypto.randomBytes(8).toString('base64url');

    const saved: WorkspaceState = {
      workspaceId,
      founderName: sanitizePlainText(raw.founderName, 40) || undefined,
      profile: normalized.profile,
      teaser: raw.teaser ?? null,
      modules: Array.isArray(raw.modules) ? raw.modules.slice(0, 7) : [],
      reveals: raw.reveals ?? null,
      lastJobId:
        typeof raw.lastJobId === 'string' && ID_REGEX.test(raw.lastJobId)
          ? raw.lastJobId
          : null,
      isFounderDraftMode: Boolean(raw.isFounderDraftMode),
      researchNotice:
        typeof raw.researchNotice === 'string'
          ? sanitizePlainText(raw.researchNotice, 220) || null
          : null,
      savedRealityCard: raw.savedRealityCard ?? null,
      chatHistory: Array.isArray(raw.chatHistory) ? raw.chatHistory.slice(-24) : [],
      updatedAt: new Date().toISOString(),
    };

    workspacesStore.set(workspaceId, {
      workspace: saved,
      expiresAt: Date.now() + WORKSPACE_TTL_MS,
    });

    return res.json({ workspace: saved });
  });

  app.get('/api/workspace/:id', (req, res) => {
    const { id } = req.params;
    if (!ID_REGEX.test(id)) {
      return res.status(400).json({ error: 'INVALID_WORKSPACE_ID' });
    }
    const stored = workspacesStore.get(id);
    if (!stored || stored.expiresAt <= Date.now()) {
      if (stored) workspacesStore.delete(id);
      return res.status(404).json({ error: 'WORKSPACE_NOT_FOUND' });
    }
    return res.json({ workspace: stored.workspace });
  });

  app.delete('/api/workspace/:id', (req, res) => {
    const { id } = req.params;
    if (!ID_REGEX.test(id)) {
      return res.status(400).json({ error: 'INVALID_WORKSPACE_ID' });
    }
    workspacesStore.delete(id);
    return res.json({ ok: true });
  });

  app.post('/api/share-cards', writeLimiter, (req, res) => {
    const rawCard = req.body?.card as Partial<BusinessRealityCard> | undefined;
    if (!rawCard || typeof rawCard !== 'object') {
      return res.status(400).json({ error: 'INVALID_CARD' });
    }

    const hideBusinessName = rawCard.hideBusinessName === true;
    const excludeSensitiveFindings = rawCard.excludeSensitiveFindings === true;

    const archetypeTitle =
      sanitizePlainText(rawCard.archetypeTitle, 64) || undefined;
    const archetypeId =
      typeof rawCard.archetypeId === 'string' &&
      [
        'hidden_gem',
        'local_legend',
        'category_shaker',
        'trust_builder',
        'quiet_powerhouse',
        'crowd_pleaser',
        'attention_thief',
        'next_big_thing',
        'comeback_story',
      ].includes(rawCard.archetypeId)
        ? (rawCard.archetypeId as BusinessRealityCard['archetypeId'])
        : undefined;
    const obstacleId =
      typeof rawCard.obstacleId === 'string' &&
      [
        'too_vague',
        'no_trust_signal',
        'price_unclear',
        'why_switch',
        'hard_to_find',
        'too_many_options',
        'not_memorable',
      ].includes(rawCard.obstacleId)
        ? (rawCard.obstacleId as BusinessRealityCard['obstacleId'])
        : undefined;

    const displayLabel = hideBusinessName
      ? archetypeTitle
        ? 'AN INDEPENDENT FOUNDER'
        : 'Stealth / Anonymous Founder'
      : sanitizePlainText(rawCard.displayLabel, 64) || 'Independent Founder';

    const stage: FounderStage =
      rawCard.stage === 'dreamer' ||
      rawCard.stage === 'builder' ||
      rawCard.stage === 'scaler'
        ? rawCard.stage
        : 'builder';

    const marketCategory =
      sanitizePlainText(rawCard.marketCategory, 80) || 'Modern Market';
    const positioningSnapshot =
      sanitizePlainText(rawCard.positioningSnapshot, 220) ||
      'Outside-in positioning reveal completed with Jammie.';

    const featuredDiscoveryTitle = excludeSensitiveFindings
      ? 'Shared Opportunity Focus'
      : sanitizePlainText(rawCard.featuredDiscoveryTitle, 110) ||
        'Key Discovery';

    const featuredDiscoveryText = excludeSensitiveFindings
      ? 'Sensitive blind-spot notes were excluded by the founder before sharing.'
      : sanitizePlainText(rawCard.featuredDiscoveryText, 260) ||
        'Revealed a high-leverage angle the outside market sees first.';

    const nextMoveHeadline =
      sanitizePlainText(rawCard.nextMoveHeadline, 180) ||
      'Testing one clear 30-day growth move.';

    const evidenceTag =
      rawCard.evidenceTag === 'fact' ||
      rawCard.evidenceTag === 'estimate' ||
      rawCard.evidenceTag === 'hypothesis'
        ? rawCard.evidenceTag
        : 'estimate';

    const isUnverifiedDraft = Boolean(
      rawCard.isUnverifiedDraft || evidenceTag === 'hypothesis'
    );
    const wittyHeadline = sanitizePlainText(rawCard.wittyHeadline, 140) || undefined;
    const cardTheme =
      rawCard.cardTheme === 'strawberry' ||
      rawCard.cardTheme === 'espresso' ||
      rawCard.cardTheme === 'cream'
        ? rawCard.cardTheme
        : undefined;

    const archetypeSummary =
      sanitizePlainText(rawCard.archetypeSummary, 220) || undefined;
    const obstacleLabel =
      sanitizePlainText(rawCard.obstacleLabel, 72) || undefined;
    const truthLine = excludeSensitiveFindings
      ? 'Core positioning takeaway shared safely (sensitive blind-spot notes excluded by founder).'
      : sanitizePlainText(rawCard.truthLine, 220) || undefined;
    const nextMove =
      sanitizePlainText(rawCard.nextMove, 180) || undefined;
    const evidenceBadgeText =
      sanitizePlainText(rawCard.evidenceBadgeText, 80) || undefined;

    const id = crypto.randomBytes(6).toString('base64url');
    const createdAt = new Date().toISOString();

    const sanitizedCard: BusinessRealityCard = {
      id,
      displayLabel,
      hideBusinessName,
      excludeSensitiveFindings,
      stage,
      marketCategory,
      positioningSnapshot,
      featuredDiscoveryTitle,
      featuredDiscoveryText,
      nextMoveHeadline,
      ...(wittyHeadline ? { wittyHeadline } : {}),
      ...(cardTheme ? { cardTheme } : {}),
      ...(archetypeId ? { archetypeId } : {}),
      ...(archetypeTitle ? { archetypeTitle } : {}),
      ...(archetypeSummary ? { archetypeSummary } : {}),
      ...(obstacleId ? { obstacleId } : {}),
      ...(obstacleLabel ? { obstacleLabel } : {}),
      ...(truthLine ? { truthLine } : {}),
      ...(nextMove ? { nextMove } : {}),
      ...(evidenceBadgeText ? { evidenceBadgeText } : {}),
      evidenceTag,
      isUnverifiedDraft,
      createdAt,
    };

    const record: ShareCardRecord = {
      id,
      card: sanitizedCard,
      createdAt,
    };

    prototypeDb.saveShareCard(record, Date.now() + SHARE_TTL_MS);

    return res.status(201).json({ shareCard: record });
  });

  app.get('/api/share-cards/:id', writeLimiter, (req, res) => {
    const { id } = req.params;
    if (!ID_REGEX.test(id)) {
      return res.status(400).json({ error: 'INVALID_SHARE_ID' });
    }
    const stored = prototypeDb.getShareCard(id);
    if (!stored || stored.expiresAt <= Date.now()) {
      return res.status(404).json({ error: 'SHARE_CARD_NOT_FOUND' });
    }
    return res.json({ shareCard: stored.record });
  });

  // Never let /api/* fall through to SPA HTML index.html
  app.use('/api', (_req, res) => {
    return res.status(404).json({
      error: 'API_ROUTE_NOT_FOUND',
      message: 'Requested endpoint was not found.',
    });
  });

  // Ensure JSON error payloads for malformed request bodies or uncaught API errors
  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (res.headersSent) {
        return next(err);
      }
      const isJsonSyntax =
        err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400;
      if (isJsonSyntax) {
        console.warn('[server] Malformed JSON request body on', req.path);
        return res.status(400).json({
          error: 'INVALID_JSON_BODY',
          message: 'Request body must be valid JSON.',
        });
      }
      console.error('[server] Unhandled error on', req.path);
      return res.status(500).json({
        error: 'INTERNAL_ERROR',
        message: 'Something interrupted that request. Please retry.',
      });
    }
  );

  return app;
}

async function startServer() {
  const app = createApp();

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Jammie running on http://localhost:${PORT}`);
  });
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  void startServer();
}

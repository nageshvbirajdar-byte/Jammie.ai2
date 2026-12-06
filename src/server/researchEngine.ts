import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AskJammieMessage,
  CompetitorDeepIntel,
  CompetitorDimensionPoint,
  CompetitorFinancialIntel,
  CompetitorItem,
  CompetitorLessonAction,
  ConfidenceLevel,
  EvidenceSource,
  EvidenceTag,
  FounderProfile,
  InstantTeaser,
  ResearchModuleResult,
  RevealData,
  SpillContextKey,
  WorkspaceState,
} from '../types/jammie.ts';
import {
  resolveBrandMoveReveal,
  resolveCollabReveal,
  resolveMarketReveal,
} from '../lib/spillModel.ts';
import { buildStagePlanTemplate } from './founderDraft.ts';
import {
  geocodeAddressBestEffort,
  haversineDistanceKm,
  isValidLatLng,
} from './locationService.ts';
import { runLiveWebFallbackSearch } from './webSearchService.ts';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function isGeminiConfigured(): boolean {
  return createGeminiClient() !== null;
}

let googleSearchBlockedUntil = 0;

function isSearchToolBlocked(): boolean {
  if (process.env.ENABLE_GEMINI_SEARCH_GROUNDING !== 'true') {
    return true;
  }
  return Date.now() < googleSearchBlockedUntil;
}

function recordSearchToolError(err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('UPSTREAM_TIMEOUT') ||
    msg.includes('PERMISSION_DENIED')
  ) {
    googleSearchBlockedUntil = Date.now() + 30 * 60 * 1000;
  }
}

export function sanitizePlainText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizePublicUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

interface GroundingChunkLike {
  web?: { uri?: string; title?: string };
  maps?: {
    uri?: string;
    title?: string;
    placeAnswerSources?: {
      reviewSnippets?: Array<{ uri?: string; title?: string }>;
    };
  };
}

function extractGroundingSources(response: {
  candidates?: Array<{
    groundingMetadata?: {
      groundingChunks?: GroundingChunkLike[];
    };
  }>;
}): EvidenceSource[] {
  const chunks =
    response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const now = new Date().toISOString();
  const seen = new Set<string>();
  const sources: EvidenceSource[] = [];

  for (const chunk of chunks) {
    const webUrl = sanitizePublicUrl(chunk.web?.uri);
    const webTitle = sanitizePlainText(chunk.web?.title || 'Web source', 90);
    if (webUrl && !seen.has(webUrl)) {
      seen.add(webUrl);
      sources.push({
        sourceName: webTitle || new URL(webUrl).hostname,
        sourceUrl: webUrl,
        accessedAt: now,
      });
    }

    const mapsUrl = sanitizePublicUrl(chunk.maps?.uri);
    const mapsTitle = sanitizePlainText(chunk.maps?.title || 'Google Maps Place', 90);
    if (mapsUrl && !seen.has(mapsUrl)) {
      seen.add(mapsUrl);
      sources.push({
        sourceName: mapsTitle,
        sourceUrl: mapsUrl,
        accessedAt: now,
      });
    }

    const snippets = chunk.maps?.placeAnswerSources?.reviewSnippets ?? [];
    for (const snip of snippets) {
      const snipUrl = sanitizePublicUrl(snip.uri);
      if (snipUrl && !seen.has(snipUrl)) {
        seen.add(snipUrl);
        sources.push({
          sourceName: sanitizePlainText(snip.title || mapsTitle || 'Place review', 90),
          sourceUrl: snipUrl,
          accessedAt: now,
        });
      }
    }
  }
  return sources.slice(0, 14);
}

function formatProfileContext(profile: FounderProfile): string {
  const parts = [
    `Business / Idea: ${profile.businessDescription}`,
    `Stage: ${profile.stage}`,
    `Target Customer: ${profile.targetCustomer}`,
    `Geography / Market: ${profile.geography}`,
    `Primary Goal / Challenge: ${profile.primaryGoal}`,
  ];
  if (profile.businessName) parts.push(`Business Name: ${profile.businessName}`);
  if (profile.industry) parts.push(`Industry: ${profile.industry}`);
  if (profile.budgetRange) parts.push(`Budget Range: ${profile.budgetRange}`);
  if (profile.websiteUrl) parts.push(`Website URL: ${profile.websiteUrl}`);
  if (profile.socialLinks) parts.push(`Social Links: ${profile.socialLinks}`);

  if (profile.location) {
    parts.push(`Operation Model: ${profile.location.operationModel}`);
    parts.push(`Confirmed Location / City: ${profile.location.cityRegion}`);
    if (profile.location.formattedAddress) {
      parts.push(`Confirmed Street / Address: ${profile.location.formattedAddress}`);
    }
    if (
      typeof profile.location.lat === 'number' &&
      typeof profile.location.lng === 'number'
    ) {
      parts.push(
        `Confirmed Coordinates: ${profile.location.lat.toFixed(5)}, ${profile.location.lng.toFixed(5)}`
      );
    }
    if (profile.location.serviceAreas?.length) {
      parts.push(`Service Areas: ${profile.location.serviceAreas.join(', ')}`);
    }
    if (profile.location.branches?.length) {
      parts.push(
        `Branches: ${profile.location.branches
          .map((b) => [b.label, b.address].filter(Boolean).join(' - '))
          .join(' | ')}`
      );
    }
  }

  if (profile.extractedSite) {
    parts.push(
      `Extracted Website Title: ${profile.extractedSite.title}`,
      `Extracted Website Description: ${profile.extractedSite.description}`,
      `Extracted Website H1: ${profile.extractedSite.h1}`,
      `Extracted Website Text Snippet: ${profile.extractedSite.textSummary}`
    );
  }
  return parts.join('\n');
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error('UPSTREAM_TIMEOUT')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function formatSafeUpstreamError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('UPSTREAM_TIMEOUT')) return 'timeout';
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) return 'rate_limited';
  if (raw.includes('401') || raw.includes('403') || raw.includes('API_KEY_INVALID')) {
    return 'auth_error';
  }
  if (raw.includes('MALFORMED_MODEL_JSON') || raw.includes('EMPTY_MODEL_RESPONSE')) {
    return 'data_shape_error';
  }
  return 'upstream_unavailable';
}

function isTransientUpstreamError(err: unknown): boolean {
  const reason = formatSafeUpstreamError(err);
  return (
    reason === 'timeout' ||
    reason === 'rate_limited' ||
    reason === 'upstream_unavailable' ||
    reason === 'data_shape_error'
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function safeParseModelJson(
  rawText: string | undefined,
  stage: string
): Record<string, unknown> {
  const text = (rawText ?? '').trim();
  if (!text) {
    console.warn(`[researchEngine] Empty model payload at stage=${stage}`);
    throw new Error('EMPTY_MODEL_RESPONSE');
  }

  const stripped = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const tryParse = (candidate: string): Record<string, unknown> | null => {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
      return null;
    } catch {
      return null;
    }
  };

  const direct = tryParse(stripped);
  if (direct) return direct;

  const firstBrace = stripped.indexOf('{');
  const lastBrace = stripped.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    const sliced = tryParse(stripped.slice(firstBrace, lastBrace + 1));
    if (sliced) return sliced;
  }

  console.warn(
    `[researchEngine] Malformed JSON payload at stage=${stage}, len=${text.length}, htmlLike=${text.startsWith('<')}`
  );
  throw new Error('MALFORMED_MODEL_JSON');
}

async function generateWithModelFallback(
  ai: GoogleGenAI,
  params: {
    models: Array<{ model: string; thinkingLevel: ThinkingLevel; timeoutMs: number }>;
    contents: string;
    systemInstruction?: string;
    responseMimeType?: string;
    responseSchema?: Record<string, unknown>;
  }
) {
  let lastError: unknown;
  for (let mIdx = 0; mIdx < params.models.length; mIdx++) {
    const entry = params.models[mIdx];
    const maxAttempts = mIdx === 0 ? 2 : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await withTimeout(
          ai.models.generateContent({
            model: entry.model,
            contents: params.contents,
            config: {
              thinkingConfig: { thinkingLevel: entry.thinkingLevel },
              ...(params.systemInstruction
                ? { systemInstruction: params.systemInstruction }
                : {}),
              ...(params.responseMimeType
                ? { responseMimeType: params.responseMimeType }
                : {}),
              ...(params.responseSchema
                ? { responseSchema: params.responseSchema }
                : {}),
            },
          }),
          entry.timeoutMs
        );
      } catch (err) {
        lastError = err;
        const canRetry = attempt + 1 < maxAttempts && isTransientUpstreamError(err);
        if (canRetry) {
          const backoffMs = 450 * Math.pow(2, attempt) + Math.floor(Math.random() * 180);
          await sleep(backoffMs);
          continue;
        }
        break;
      }
    }
  }
  throw lastError ?? new Error('ALL_MODELS_FAILED');
}

export async function runQuickIntelligence(
  profile: FounderProfile
): Promise<
  | { ok: true; teaser: InstantTeaser; groundingNotes: string; sources: EvidenceSource[] }
  | { ok: false; errorCode: 'MISSING_API_KEY' | 'TIMEOUT' | 'UPSTREAM_ERROR'; message: string }
> {
  const ai = createGeminiClient();
  if (!ai) {
    return {
      ok: false,
      errorCode: 'MISSING_API_KEY',
      message:
        'Live Gemini research is not configured (GEMINI_API_KEY is missing). Add your key or continue with a Founder-Drafted workspace.',
    };
  }

  const context = formatProfileContext(profile);
  const marketTarget = profile.location?.cityRegion || profile.geography;

  try {
    let groundingNotes = '';
    let sources: EvidenceSource[] = [];

    if (!isSearchToolBlocked()) {
      try {
        const searchRes = await withTimeout(
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: `Perform fast initial outside-in research on this business/idea:
${context}

Search the web to identify:
1. Accurate market category and business classification.
2. 3–4 real direct, indirect, or status-quo alternatives buyers use in ${marketTarget}.
3. One surprising, concrete, verifiable insight or tension visible from the outside (e.g., crowded competitor claim, pricing gap, common customer complaint, or overlooked local/category niche).
Strictly report only verified findings or explicitly mark gaps where information is not publicly visible.`,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              tools: [{ googleSearch: {} }],
            },
          }),
          8000
        );
        groundingNotes = searchRes.text ?? '';
        sources = extractGroundingSources(searchRes);
      } catch (groundErr) {
        recordSearchToolError(groundErr);
      }
    }

    if (!groundingNotes) {
      const fallback = await runLiveWebFallbackSearch({
        profile,
        focus: 'quick',
      });
      sources = fallback.sources;
      groundingNotes = fallback.notes;
    }

    const sourceListText = sources
      .map((s, i) => `[${i + 1}] ${s.sourceName} (${s.sourceUrl})`)
      .join('\n');

    const jsonRes = await generateWithModelFallback(ai, {
      models: [
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, timeoutMs: 12000 },
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 18000 },
      ],
      contents: `Convert the founder context and live web & place results below into a structured Quick Discovery Teaser.
Do NOT invent statistics, URLs, or facts not present in the research notes or founder context.
If the evidence is directional or inferred rather than directly observed, tag it as "estimate" or "hypothesis".

Founder Context:
${context}

Live Search & Research Notes:
${groundingNotes}

Verified Grounding Sources:
${sourceListText || 'None returned'}`,
      systemInstruction:
        'You are Jammie, an observant, playful, evidence-first AI business detective. Never fabricate facts, pricing, or URLs.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          classification: { type: Type.STRING },
          marketCategory: { type: Type.STRING },
          initialAlternatives: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          promisingArea: { type: Type.STRING },
          teaserHeadline: { type: Type.STRING },
          teaserInsight: { type: Type.STRING },
          tag: { type: Type.STRING },
          confidence: { type: Type.STRING },
          sourceName: { type: Type.STRING },
          sourceUrl: { type: Type.STRING },
          limitationNote: { type: Type.STRING },
        },
        required: [
          'classification',
          'marketCategory',
          'initialAlternatives',
          'promisingArea',
          'teaserHeadline',
          'teaserInsight',
          'tag',
          'confidence',
        ],
      },
    });

    const parsed = safeParseModelJson(jsonRes.text, 'quick_intelligence') as {
      classification?: unknown;
      marketCategory?: unknown;
      initialAlternatives?: unknown;
      promisingArea?: unknown;
      teaserHeadline?: unknown;
      teaserInsight?: unknown;
      tag?: unknown;
      confidence?: unknown;
      sourceName?: unknown;
      sourceUrl?: unknown;
      limitationNote?: unknown;
    };
    const now = new Date().toISOString();
    const validTags = new Set(['fact', 'estimate', 'hypothesis']);
    const validConf = new Set(['high', 'medium', 'low']);

    const parsedUrl = sanitizePublicUrl(parsed.sourceUrl) ?? sources[0]?.sourceUrl;
    const teaser: InstantTeaser = {
      classification:
        sanitizePlainText(parsed.classification, 80) ||
        `${profile.stage.toUpperCase()} Business`,
      marketCategory:
        sanitizePlainText(parsed.marketCategory, 90) ||
        profile.industry ||
        'Emerging Market',
      initialAlternatives: Array.isArray(parsed.initialAlternatives)
        ? parsed.initialAlternatives
            .slice(0, 4)
            .map((s: unknown) => sanitizePlainText(s, 90))
            .filter(Boolean)
        : [],
      promisingArea:
        sanitizePlainText(parsed.promisingArea, 180) ||
        `Testing positioning with ${profile.targetCustomer}`,
      teaserHeadline:
        sanitizePlainText(parsed.teaserHeadline, 140) ||
        'Here is the first outside signal Jammie spotted.',
      teaserInsight:
        sanitizePlainText(parsed.teaserInsight, 320) ||
        'Initial market context captured; deep modules are validating competitors and demand signals.',
      tag: validTags.has(String(parsed.tag))
        ? (parsed.tag as InstantTeaser['tag'])
        : 'estimate',
      confidence: validConf.has(String(parsed.confidence))
        ? (parsed.confidence as InstantTeaser['confidence'])
        : 'medium',
      sourceName:
        sanitizePlainText(parsed.sourceName, 90) || sources[0]?.sourceName,
      sourceUrl: parsedUrl,
      accessedAt: now,
      limitationNote: sanitizePlainText(parsed.limitationNote, 200) || undefined,
    };

    return { ok: true, teaser, groundingNotes, sources };
  } catch (err) {
    const reason = formatSafeUpstreamError(err);
    const isTimeout = reason === 'timeout';
    console.error('[researchEngine] Quick intelligence failed:', reason);
    return {
      ok: false,
      errorCode: isTimeout ? 'TIMEOUT' : 'UPSTREAM_ERROR',
      message: 'Live research is taking a break right now.',
    };
  }
}

async function runLocationMapsDiscoveryPass(
  ai: GoogleGenAI,
  profile: FounderProfile
): Promise<{ notes: string; sources: EvidenceSource[] }> {
  const loc = profile.location;
  if (
    isSearchToolBlocked() ||
    !loc ||
    loc.operationModel === 'online_only' ||
    !isValidLatLng(loc.lat, loc.lng)
  ) {
    return { notes: '', sources: [] };
  }

  try {
    // Dedicated googleMaps grounding pass (never combined with googleSearch or responseSchema)
    const res = await withTimeout(
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Identify 4 to 6 relevant nearby direct and indirect competitors for this business near ${loc.formattedAddress || loc.cityRegion}:
Business: ${profile.businessDescription}
Category: ${profile.industry || 'Not specified'}
Target customers: ${profile.targetCustomer}
Operation model: ${loc.operationModel}

Prioritize businesses serving overlapping customer needs in this local area or service footprint (including multi-branch operators if relevant). Include exact business names, street addresses if known, and what makes each notable.`,
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: {
                latitude: loc.lat!,
                longitude: loc.lng!,
              },
            },
          },
        },
      }),
      8000
    );

    return {
      notes: res.text ?? '',
      sources: extractGroundingSources(res),
    };
  } catch (err) {
    recordSearchToolError(err);
    return { notes: '', sources: [] };
  }
}

export async function runSingleResearchPass(params: {
  profile: FounderProfile;
  passType: 'competitors_market' | 'customers_distribution';
  quickNotes: string;
}): Promise<{
  ok: boolean;
  notes: string;
  sources: EvidenceSource[];
  errorMessage?: string;
}> {
  const ai = createGeminiClient();
  if (!ai) {
    return { ok: false, notes: '', sources: [], errorMessage: 'MISSING_API_KEY' };
  }

  const context = formatProfileContext(params.profile);
  const marketTarget = params.profile.location?.cityRegion || params.profile.geography;

  if (params.passType === 'competitors_market') {
    const locationGuidance =
      params.profile.location && params.profile.location.operationModel !== 'online_only'
        ? `Anchored Location: ${params.profile.location.formattedAddress || params.profile.location.cityRegion} (${params.profile.location.operationModel}). Focus on local & regional direct competitors plus indirect alternatives serving ${params.profile.targetCustomer} nearby.`
        : `Market: ${marketTarget}. Focus on direct and indirect alternatives serving ${params.profile.targetCustomer}.`;

    try {
      let webNotes = '';
      let webSources: EvidenceSource[] = [];
      let mapsRes: { notes: string; sources: EvidenceSource[] } = { notes: '', sources: [] };

      if (!isSearchToolBlocked()) {
        try {
          const [webRes, mapsResult] = await Promise.all([
            withTimeout(
              ai.models.generateContent({
                model: 'gemini-4-hydrogen',
                contents: `Investigate COMPETITOR INTELLIGENCE, LOCAL MARKET, and PUBLIC FINANCIAL SIGNALS for:
${context}

${locationGuidance}

Previous quick discovery context:
${params.quickNotes.slice(0, 1100)}

Using Google Search:
1. Find 4 to 6 real direct competitors, indirect substitutes, or multi-branch operators relevant to ${marketTarget}. Note their city/address if public, positioning, strengths (product/service, pricing, CX, brand, distribution, reviews), differentiators/special practices, visible gaps, and public pricing ONLY if explicitly found.
2. Check if any competitor has VERIFIED public financial disclosures (publicly traded filings, reputable press revenue reports, or verified franchise disclosures). Do NOT guess revenue or margins for private businesses.
3. Identify real local/category market signals, demand shifts, or channel dynamics.`,
                config: {
                  thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                  tools: [{ googleSearch: {} }],
                },
              }),
              10000
            ),
            runLocationMapsDiscoveryPass(ai, params.profile),
          ]);
          webNotes = webRes.text ?? '';
          webSources = extractGroundingSources(webRes);
          mapsRes = mapsResult;
        } catch (searchErr) {
          recordSearchToolError(searchErr);
        }
      }

      if (!webNotes) {
        const fallback = await runLiveWebFallbackSearch({
          profile: params.profile,
          focus: 'competitors_market',
        });
        webSources = fallback.sources;
        const analysisRes = await generateWithModelFallback(ai, {
          models: [
            { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 14000 },
            { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 22000 },
          ],
          contents: `Investigate COMPETITOR INTELLIGENCE, LOCAL MARKET, and PUBLIC FINANCIAL SIGNALS for:
${context}

${locationGuidance}

Previous quick discovery context:
${params.quickNotes.slice(0, 900)}

${fallback.notes}

Using the live place & web search results above plus established market knowledge:
1. Identify 4 to 6 real direct competitors, indirect substitutes, or status-quo alternatives relevant to ${marketTarget}. Include exact addresses/cities when present in the live results above.
2. Never invent private revenue/margin figures; mark private financials as unavailable.
3. Identify key market signals and demand shifts.`,
        });
        webNotes = `${fallback.notes}\n\nSYNTHESIZED COMPETITOR & MARKET NOTES:\n${analysisRes.text ?? ''}`;
      }

      const combinedNotes = [
        mapsRes.notes ? `LOCAL PLACE SIGNALS:\n${mapsRes.notes}` : '',
        webNotes ? `WEB COMPETITOR & MARKET SIGNALS:\n${webNotes}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const mergedSources: EvidenceSource[] = [];
      const seen = new Set<string>();
      for (const s of [...mapsRes.sources, ...webSources]) {
        if (s.sourceUrl && !seen.has(s.sourceUrl)) {
          seen.add(s.sourceUrl);
          mergedSources.push(s);
        }
      }

      return {
        ok: true,
        notes: combinedNotes,
        sources: mergedSources.slice(0, 14),
      };
    } catch (err) {
      return {
        ok: false,
        notes: '',
        sources: [],
        errorMessage:
          err instanceof Error ? err.message : 'Research search pass failed.',
      };
    }
  }

  try {
    if (!isSearchToolBlocked()) {
      try {
        const res = await withTimeout(
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: `Investigate CUSTOMER INTELLIGENCE, BRAND POSITIONING, and MARKETING & DISTRIBUTION for:
${context}

Using Google Search:
1. Search public discussions, reviews, local sentiment, Reddit/forum pain points, or buyer guides to uncover what ${params.profile.targetCustomer} in ${marketTarget} actually care about, what triggers purchase, and common objections.
2. Evaluate how similar solutions position themselves and which distribution channels realistically fit budget (${params.profile.budgetRange || 'lean/unspecified'}) and stage (${params.profile.stage}).
Separate directly observed evidence from inferred patterns.`,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              tools: [{ googleSearch: {} }],
            },
          }),
          10000
        );
        return {
          ok: true,
          notes: res.text ?? '',
          sources: extractGroundingSources(res),
        };
      } catch (searchErr) {
        recordSearchToolError(searchErr);
      }
    }

    const fallback = await runLiveWebFallbackSearch({
      profile: params.profile,
      focus: 'customers_distribution',
    });
    const analysisRes = await generateWithModelFallback(ai, {
      models: [
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 14000 },
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 22000 },
      ],
      contents: `Investigate CUSTOMER INTELLIGENCE, BRAND POSITIONING, and MARKETING & DISTRIBUTION for:
${context}

${fallback.notes}

Using the live search signals above and buyer psychology:
1. Identify what ${params.profile.targetCustomer} in ${marketTarget} actually care about, what triggers purchase, and common objections.
2. Evaluate how similar businesses position themselves and which distribution channels fit budget (${params.profile.budgetRange || 'lean/unspecified'}) and stage (${params.profile.stage}).
Separate observed sources from inferred patterns.`,
    });
    return {
      ok: true,
      notes: `${fallback.notes}\n\nCUSTOMER & DISTRIBUTION ANALYSIS:\n${analysisRes.text ?? ''}`,
      sources: fallback.sources,
    };
  } catch (err) {
    return {
      ok: false,
      notes: '',
      sources: [],
      errorMessage:
        err instanceof Error ? err.message : 'Research search pass failed.',
    };
  }
}

function sanitizeDimensionPoints(
  raw: unknown,
  fallbackTag: EvidenceTag = 'estimate'
): CompetitorDimensionPoint[] {
  if (!Array.isArray(raw)) return [];
  const validTag = (v: unknown): EvidenceTag =>
    v === 'fact' || v === 'estimate' || v === 'hypothesis' ? v : fallbackTag;

  return raw
    .slice(0, 4)
    .map((item): CompetitorDimensionPoint | null => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const area = sanitizePlainText(obj.area, 70);
      const summary = sanitizePlainText(obj.summary, 240);
      if (!area || !summary) return null;
      const evidence = sanitizePlainText(obj.evidence, 180);
      return {
        area,
        summary,
        ...(evidence ? { evidence } : {}),
        tag: validTag(obj.tag),
      };
    })
    .filter((x): x is CompetitorDimensionPoint => x !== null);
}

function sanitizeLessons(raw: unknown): CompetitorLessonAction[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 3)
    .map((item): CompetitorLessonAction | null => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const what = sanitizePlainText(obj.what, 150);
      const why = sanitizePlainText(obj.why, 180);
      const evidence = sanitizePlainText(obj.evidence, 180);
      const how = sanitizePlainText(obj.how, 200);
      const metric = sanitizePlainText(obj.metric, 140);
      if (!what || !how) return null;
      const effort = sanitizePlainText(obj.effort, 50);
      return {
        what,
        why: why || 'Directly addresses a visible competitive edge.',
        evidence: evidence || 'Derived from observed positioning and buyer expectations.',
        how,
        metric: metric || 'Track qualified buyer replies or conversion over 14 days.',
        ...(effort ? { effort } : {}),
      };
    })
    .filter((x): x is CompetitorLessonAction => x !== null);
}

function sanitizeFinancialIntel(
  raw: unknown,
  fallbackSources: EvidenceSource[]
): CompetitorFinancialIntel {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const avail =
    obj.availability === 'verified_public' ||
    obj.availability === 'directional_estimate' ||
    obj.availability === 'unavailable'
      ? obj.availability
      : 'unavailable';

  const conf =
    obj.confidence === 'high' || obj.confidence === 'medium' || obj.confidence === 'low'
      ? obj.confidence
      : avail === 'verified_public'
        ? 'high'
        : avail === 'directional_estimate'
          ? 'medium'
          : 'low';

  return {
    availability: avail,
    summary:
      sanitizePlainText(obj.summary, 280) ||
      'Private business financials are not publicly disclosed. Only public pricing or verified disclosures are shown.',
    revenueNote: sanitizePlainText(obj.revenueNote, 180) || undefined,
    marginNote: sanitizePlainText(obj.marginNote, 180) || undefined,
    pricingComparison: sanitizePlainText(obj.pricingComparison, 180) || undefined,
    unitEconomicsNote: sanitizePlainText(obj.unitEconomicsNote, 180) || undefined,
    confidence: conf,
    limitationNote:
      sanitizePlainText(obj.limitationNote, 220) ||
      'No audited private revenue or margin filings are publicly available for this competitor.',
    sources: fallbackSources.slice(0, 3),
  };
}

async function enrichCompetitorsWithCoordinates(
  competitors: CompetitorItem[],
  profile: FounderProfile
): Promise<CompetitorItem[]> {
  const founderLat = profile.location?.lat;
  const founderLng = profile.location?.lng;
  const hasFounderCoords = isValidLatLng(founderLat, founderLng);
  const marketHint = profile.location?.cityRegion || profile.geography || '';

  return Promise.all(
    competitors.map(async (comp, idx) => {
      if (comp.category === 'status_quo') {
        return {
          ...comp,
          id: comp.id || `comp-${idx + 1}`,
          coordinateSource: 'estimated_zone' as const,
        };
      }

      let lat = comp.lat;
      let lng = comp.lng;
      let coordinateSource = comp.coordinateSource;

      if (!isValidLatLng(lat, lng)) {
        const query = comp.address
          ? comp.address
          : comp.cityRegion
            ? `${comp.name}, ${comp.cityRegion}`
            : marketHint && !/global|online/i.test(marketHint)
              ? `${comp.name}, ${marketHint}`
              : '';

        if (query) {
          const geo = await geocodeAddressBestEffort(query);
          if (geo) {
            lat = geo.lat;
            lng = geo.lng;
            coordinateSource = comp.address ? 'verified_place' : 'geocoded_address';
            if (!comp.address && geo.formattedAddress) {
              comp.address = geo.formattedAddress;
            }
            if (!comp.cityRegion && geo.cityRegion) {
              comp.cityRegion = geo.cityRegion;
            }
          }
        }
      }

      const distanceKm =
        hasFounderCoords && isValidLatLng(lat, lng)
          ? Number(
              haversineDistanceKm(founderLat!, founderLng!, lat!, lng!).toFixed(2)
            )
          : undefined;

      return {
        ...comp,
        id: comp.id || `comp-${idx + 1}`,
        lat: isValidLatLng(lat, lng) ? lat : undefined,
        lng: isValidLatLng(lat, lng) ? lng : undefined,
        coordinateSource: coordinateSource || 'estimated_zone',
        distanceKm,
      };
    })
  );
}

export async function synthesizeDeepReveal(params: {
  profile: FounderProfile;
  quickNotes: string;
  competitorMarketNotes: string;
  customerDistNotes: string;
  allSources: EvidenceSource[];
}): Promise<{
  ok: boolean;
  modules?: Partial<Record<ResearchModuleResult['id'], { summary: string; limitationNote?: string; claims: ResearchModuleResult['claims'] }>>;
  reveals?: RevealData;
  errorMessage?: string;
}> {
  const ai = createGeminiClient();
  if (!ai) {
    return { ok: false, errorMessage: 'MISSING_API_KEY' };
  }

  const context = formatProfileContext(params.profile);
  const sourcesText = params.allSources
    .map((s, idx) => `[${idx + 1}] ${s.sourceName} | ${s.sourceUrl}`)
    .join('\n');

  try {
    const res = await generateWithModelFallback(ai, {
      models: [
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 25000 },
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 35000 },
      ],
      contents: `You are Jammie synthesizing a complete "The Business Nobody Sees" Hybrid Reveal, Location-Aware Competitive Landscape, and 30-day Growth Plan.
Use ONLY the founder context and grounded search notes below.
CRITICAL ACCURACY RULES:
- Never fabricate competitor pricing, revenues, profit margins, market shares, or street addresses.
- For each competitor's financialIntelligence: set availability to "verified_public" ONLY if grounded notes contain real public revenue/margin filings or press numbers; "directional_estimate" ONLY if inferred from verified public pricing/tier structure; otherwise "unavailable" with an honest limitationNote explaining private financials are not disclosed.
- Every claim/competitor/blindSpot/opportunity MUST tag whether it is "fact", "estimate", or "hypothesis" and give confidence ("high" | "medium" | "low").
- Only populate placeUri or sourceUrl with URLs actually present in AVAILABLE VERIFIED URLS below.
- Use clear, warm, sharp everyday English (never corporate jargon).
- Adapt the 4-week 30-day plan strictly to stage "${params.profile.stage}" and budget "${params.profile.budgetRange || 'lean'}".
- REQUIRED QUANTITIES:
  * competitors: return 4 to 6 real alternatives spanning category "direct", "indirect", and "status_quo" (use the rivals found in COMPETITOR & MARKET NOTES and local search results).
  * market: summarize market context, demand/trend shift, and 1 opportunity area. Set marketSizeStatus to "verified_source" ONLY if grounded notes contain a real cited market-size figure; otherwise set "unavailable" and marketSizeNote to "Reliable market-size data is not available for this exact segment." (or "directional_hypothesis" tagged as hypothesis).
  * collab: return 2 to 3 potential partner archetypes (never claim a real business agreed to collaborate) with partnerType, whyItFits, firstCollabIdea, outreachAngle.
  * brandMove: return positioningLine, brandPersonality, campaignIdea, 2-3 taglineOptions, voiceToneNote, visualDirection, and 3 activationSteps tied directly to Mirror, Rivals, and Market insights.
  * opportunities: return 3 distinct ranked opportunities to test first.
  * growthTasks: return all 4 weekly tasks (week 1, week 2, week 3, week 4).
  * customer: include 2–4 buyingDrivers, 2–4 purchaseObjections, and 2–3 inferredPatterns.

FOUNDER CONTEXT:
${context}

QUICK DISCOVERY NOTES:
${params.quickNotes.slice(0, 1400)}

COMPETITOR & MARKET NOTES:
${params.competitorMarketNotes.slice(0, 3200)}

CUSTOMER & DISTRIBUTION NOTES:
${params.customerDistNotes.slice(0, 2600)}

AVAILABLE VERIFIED URLS:
${sourcesText || 'Only founder-provided website if any'}`,
      systemInstruction:
        'You are Jammie: sharp outside-in business detective. Produce accurate, non-fabricated, evidence-labeled JSON.',
      responseMimeType: 'application/json',
      responseSchema: {
            type: Type.OBJECT,
            properties: {
              moduleSummaries: {
                type: Type.OBJECT,
                properties: {
                  company_xray: { type: Type.STRING },
                  competitor_intelligence: { type: Type.STRING },
                  customer_intelligence: { type: Type.STRING },
                  market_signals: { type: Type.STRING },
                  brand_positioning: { type: Type.STRING },
                  marketing_distribution: { type: Type.STRING },
                  opportunity_radar: { type: Type.STRING },
                },
                required: [
                  'company_xray',
                  'competitor_intelligence',
                  'customer_intelligence',
                  'market_signals',
                  'brand_positioning',
                  'marketing_distribution',
                  'opportunity_radar',
                ],
              },
              mirror: {
                type: Type.OBJECT,
                properties: {
                  whatYouOffer: { type: Type.STRING },
                  whoYouServe: { type: Type.STRING },
                  coreProblemSolved: { type: Type.STRING },
                  positioningSummary: { type: Type.STRING },
                  keyDifferentiation: { type: Type.STRING },
                  confidence: { type: Type.STRING },
                  tag: { type: Type.STRING },
                  unknownsNote: { type: Type.STRING },
                },
                required: [
                  'whatYouOffer',
                  'whoYouServe',
                  'coreProblemSolved',
                  'positioningSummary',
                  'keyDifferentiation',
                  'confidence',
                  'tag',
                ],
              },
              competitors: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: { type: Type.STRING },
                    relevanceReason: { type: Type.STRING },
                    positioning: { type: Type.STRING },
                    strengths: { type: Type.STRING },
                    gaps: { type: Type.STRING },
                    publicPricing: { type: Type.STRING },
                    address: { type: Type.STRING },
                    cityRegion: { type: Type.STRING },
                    isMultiBranch: { type: Type.BOOLEAN },
                    branchCountNote: { type: Type.STRING },
                    placeUri: { type: Type.STRING },
                    tag: { type: Type.STRING },
                    confidence: { type: Type.STRING },
                    sourceName: { type: Type.STRING },
                    sourceUrl: { type: Type.STRING },
                    limitationNote: { type: Type.STRING },
                    deepIntel: {
                      type: Type.OBJECT,
                      properties: {
                        strongerThanYou: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            properties: {
                              area: { type: Type.STRING },
                              summary: { type: Type.STRING },
                              evidence: { type: Type.STRING },
                              tag: { type: Type.STRING },
                            },
                            required: ['area', 'summary', 'tag'],
                          },
                        },
                        youStrongerThanThem: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            properties: {
                              area: { type: Type.STRING },
                              summary: { type: Type.STRING },
                              evidence: { type: Type.STRING },
                              tag: { type: Type.STRING },
                            },
                            required: ['area', 'summary', 'tag'],
                          },
                        },
                        whatMakesThemSpecial: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            properties: {
                              area: { type: Type.STRING },
                              summary: { type: Type.STRING },
                              evidence: { type: Type.STRING },
                              tag: { type: Type.STRING },
                            },
                            required: ['area', 'summary', 'tag'],
                          },
                        },
                        whatYouCanLearn: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            properties: {
                              what: { type: Type.STRING },
                              why: { type: Type.STRING },
                              evidence: { type: Type.STRING },
                              how: { type: Type.STRING },
                              metric: { type: Type.STRING },
                              effort: { type: Type.STRING },
                            },
                            required: ['what', 'why', 'evidence', 'how', 'metric'],
                          },
                        },
                        financialIntelligence: {
                          type: Type.OBJECT,
                          properties: {
                            availability: { type: Type.STRING },
                            summary: { type: Type.STRING },
                            revenueNote: { type: Type.STRING },
                            marginNote: { type: Type.STRING },
                            pricingComparison: { type: Type.STRING },
                            unitEconomicsNote: { type: Type.STRING },
                            confidence: { type: Type.STRING },
                            limitationNote: { type: Type.STRING },
                          },
                          required: ['availability', 'summary', 'confidence', 'limitationNote'],
                        },
                      },
                      required: [
                        'strongerThanYou',
                        'youStrongerThanThem',
                        'whatMakesThemSpecial',
                        'whatYouCanLearn',
                        'financialIntelligence',
                      ],
                    },
                  },
                  required: [
                    'name',
                    'category',
                    'relevanceReason',
                    'positioning',
                    'strengths',
                    'gaps',
                    'tag',
                    'confidence',
                    'deepIntel',
                  ],
                },
              },
              customer: {
                type: Type.OBJECT,
                properties: {
                  likelySegments: { type: Type.ARRAY, items: { type: Type.STRING } },
                  buyingDrivers: { type: Type.ARRAY, items: { type: Type.STRING } },
                  purchaseObjections: { type: Type.ARRAY, items: { type: Type.STRING } },
                  observedSignals: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        claim: { type: Type.STRING },
                        tag: { type: Type.STRING },
                        confidence: { type: Type.STRING },
                        sourceName: { type: Type.STRING },
                        sourceUrl: { type: Type.STRING },
                      },
                      required: ['claim', 'tag', 'confidence'],
                    },
                  },
                  inferredPatterns: { type: Type.ARRAY, items: { type: Type.STRING } },
                  unmetNeeds: { type: Type.ARRAY, items: { type: Type.STRING } },
                  unknownsNote: { type: Type.STRING },
                },
                required: [
                  'likelySegments',
                  'buyingDrivers',
                  'purchaseObjections',
                  'observedSignals',
                  'inferredPatterns',
                  'unmetNeeds',
                ],
              },
              blindSpot: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  category: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  evidenceSummary: { type: Type.STRING },
                  tag: { type: Type.STRING },
                  confidence: { type: Type.STRING },
                  explicitUnknowns: { type: Type.STRING },
                },
                required: [
                  'title',
                  'category',
                  'explanation',
                  'evidenceSummary',
                  'tag',
                  'confidence',
                  'explicitUnknowns',
                ],
              },
              opportunities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    supportingEvidence: { type: Type.STRING },
                    whyItMatters: { type: Type.STRING },
                    targetCustomer: { type: Type.STRING },
                    suggestedExperiment: { type: Type.STRING },
                    estimatedEffort: { type: Type.STRING },
                    estimatedCost: { type: Type.STRING },
                    successMetric: { type: Type.STRING },
                    confidence: { type: Type.STRING },
                    tag: { type: Type.STRING },
                    assumptions: { type: Type.STRING },
                  },
                  required: [
                    'title',
                    'description',
                    'supportingEvidence',
                    'whyItMatters',
                    'targetCustomer',
                    'suggestedExperiment',
                    'estimatedEffort',
                    'estimatedCost',
                    'successMetric',
                    'confidence',
                    'tag',
                    'assumptions',
                  ],
                },
              },
              growthTasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    week: { type: Type.INTEGER },
                    weekTheme: { type: Type.STRING },
                    whatToDo: { type: Type.STRING },
                    whyItMatters: { type: Type.STRING },
                    howToExecute: { type: Type.STRING },
                    estimatedEffort: { type: Type.STRING },
                    successMetric: { type: Type.STRING },
                    evidenceBasis: { type: Type.STRING },
                  },
                  required: [
                    'week',
                    'weekTheme',
                    'whatToDo',
                    'whyItMatters',
                    'howToExecute',
                    'estimatedEffort',
                    'successMetric',
                    'evidenceBasis',
                  ],
                },
              },
              market: {
                type: Type.OBJECT,
                properties: {
                  marketContext: { type: Type.STRING },
                  demandTrendShift: { type: Type.STRING },
                  opportunityArea: { type: Type.STRING },
                  marketSizeStatus: { type: Type.STRING },
                  marketSizeNote: { type: Type.STRING },
                  assumptions: { type: Type.STRING },
                  tag: { type: Type.STRING },
                  confidence: { type: Type.STRING },
                },
                required: [
                  'marketContext',
                  'demandTrendShift',
                  'opportunityArea',
                  'marketSizeStatus',
                  'marketSizeNote',
                  'assumptions',
                  'tag',
                  'confidence',
                ],
              },
              collab: {
                type: Type.OBJECT,
                properties: {
                  summary: { type: Type.STRING },
                  assumptions: { type: Type.STRING },
                  tag: { type: Type.STRING },
                  confidence: { type: Type.STRING },
                  partners: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        partnerType: { type: Type.STRING },
                        whyItFits: { type: Type.STRING },
                        firstCollabIdea: { type: Type.STRING },
                        outreachAngle: { type: Type.STRING },
                        tag: { type: Type.STRING },
                      },
                      required: [
                        'partnerType',
                        'whyItFits',
                        'firstCollabIdea',
                        'outreachAngle',
                        'tag',
                      ],
                    },
                  },
                },
                required: ['summary', 'assumptions', 'tag', 'confidence', 'partners'],
              },
              brandMove: {
                type: Type.OBJECT,
                properties: {
                  positioningLine: { type: Type.STRING },
                  brandPersonality: { type: Type.STRING },
                  campaignIdea: { type: Type.STRING },
                  taglineOptions: { type: Type.ARRAY, items: { type: Type.STRING } },
                  voiceToneNote: { type: Type.STRING },
                  visualDirection: { type: Type.STRING },
                  activationSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                  tag: { type: Type.STRING },
                  confidence: { type: Type.STRING },
                },
                required: [
                  'positioningLine',
                  'brandPersonality',
                  'campaignIdea',
                  'taglineOptions',
                  'voiceToneNote',
                  'visualDirection',
                  'activationSteps',
                  'tag',
                  'confidence',
                ],
              },
            },
            required: [
              'moduleSummaries',
              'mirror',
              'competitors',
              'customer',
              'blindSpot',
              'opportunities',
              'growthTasks',
            ],
          },
        });

    const parsed = safeParseModelJson(res.text, 'synthesize_deep_reveal') as Record<string, any>;
    const now = new Date().toISOString();
    const validTag = (v: unknown): EvidenceTag =>
      v === 'fact' || v === 'estimate' || v === 'hypothesis' ? v : 'estimate';
    const validConf = (v: unknown): ConfidenceLevel =>
      v === 'high' || v === 'medium' || v === 'low' ? v : 'medium';
    const validCompCat = (v: unknown) =>
      v === 'direct' || v === 'indirect' || v === 'status_quo' ? v : 'direct';
    const validBlindCat = (v: unknown) =>
      v === 'positioning_gap' ||
      v === 'underserved_segment' ||
      v === 'distribution_mismatch' ||
      v === 'competitor_weakness' ||
      v === 'market_shift' ||
      v === 'strategic_risk'
        ? v
        : 'positioning_gap';

    const fallbackPlan = buildStagePlanTemplate(params.profile);

    const rawTasks = Array.isArray(parsed.growthTasks)
      ? parsed.growthTasks.slice(0, 4)
      : [];

    const tasks =
      rawTasks.length === 4
        ? rawTasks.map(
            (
              t: {
                week?: number;
                weekTheme?: string;
                whatToDo?: string;
                whyItMatters?: string;
                howToExecute?: string;
                estimatedEffort?: string;
                successMetric?: string;
                evidenceBasis?: string;
              },
              idx: number
            ) => ({
              id: `task-w${idx + 1}`,
              week: (idx + 1) as 1 | 2 | 3 | 4,
              weekTheme:
                sanitizePlainText(t.weekTheme, 60) ||
                fallbackPlan.tasks[idx].weekTheme,
              whatToDo:
                sanitizePlainText(t.whatToDo, 180) ||
                fallbackPlan.tasks[idx].whatToDo,
              whyItMatters:
                sanitizePlainText(t.whyItMatters, 180) ||
                fallbackPlan.tasks[idx].whyItMatters,
              howToExecute:
                sanitizePlainText(t.howToExecute, 220) ||
                fallbackPlan.tasks[idx].howToExecute,
              estimatedEffort:
                sanitizePlainText(t.estimatedEffort, 60) ||
                fallbackPlan.tasks[idx].estimatedEffort,
              successMetric:
                sanitizePlainText(t.successMetric, 160) ||
                fallbackPlan.tasks[idx].successMetric,
              evidenceBasis:
                sanitizePlainText(t.evidenceBasis, 180) ||
                fallbackPlan.tasks[idx].evidenceBasis,
              status: 'not_started' as const,
            })
          )
        : fallbackPlan.tasks;

    const rawCompetitors: CompetitorItem[] = Array.isArray(parsed.competitors)
      ? parsed.competitors.slice(0, 6).map(
          (
            c: {
              name?: string;
              category?: string;
              relevanceReason?: string;
              positioning?: string;
              strengths?: string;
              gaps?: string;
              publicPricing?: string;
              address?: string;
              cityRegion?: string;
              isMultiBranch?: boolean;
              branchCountNote?: string;
              placeUri?: string;
              tag?: string;
              confidence?: string;
              sourceName?: string;
              sourceUrl?: string;
              limitationNote?: string;
              deepIntel?: {
                strongerThanYou?: unknown;
                youStrongerThanThem?: unknown;
                whatMakesThemSpecial?: unknown;
                whatYouCanLearn?: unknown;
                financialIntelligence?: unknown;
              };
            },
            idx: number
          ) => {
            const compSourceUrl = sanitizePublicUrl(c.sourceUrl);
            const compPlaceUri = sanitizePublicUrl(c.placeUri);
            const compSources: EvidenceSource[] = [];
            if (compSourceUrl) {
              compSources.push({
                sourceName: sanitizePlainText(c.sourceName, 90) || 'Verified source',
                sourceUrl: compSourceUrl,
                accessedAt: now,
              });
            }
            if (compPlaceUri && compPlaceUri !== compSourceUrl) {
              compSources.push({
                sourceName: `${sanitizePlainText(c.name, 40)} on Maps`,
                sourceUrl: compPlaceUri,
                accessedAt: now,
              });
            }

            const rawDeep = c.deepIntel;
            const deepIntel: CompetitorDeepIntel = {
              strongerThanYou: sanitizeDimensionPoints(rawDeep?.strongerThanYou),
              youStrongerThanThem: sanitizeDimensionPoints(rawDeep?.youStrongerThanThem, 'hypothesis'),
              whatMakesThemSpecial: sanitizeDimensionPoints(rawDeep?.whatMakesThemSpecial),
              whatYouCanLearn: sanitizeLessons(rawDeep?.whatYouCanLearn),
              financialIntelligence: sanitizeFinancialIntel(
                rawDeep?.financialIntelligence,
                compSources
              ),
              generatedAt: now,
              isEnriched: false,
              sources: compSources.length ? compSources : params.allSources.slice(0, 2),
            };

            return {
              id: `comp-${idx + 1}`,
              name: sanitizePlainText(c.name, 90) || 'Unnamed Alternative',
              category: validCompCat(c.category),
              relevanceReason: sanitizePlainText(c.relevanceReason, 180),
              positioning: sanitizePlainText(c.positioning, 200),
              strengths: sanitizePlainText(c.strengths, 180),
              gaps: sanitizePlainText(c.gaps, 180),
              publicPricing:
                sanitizePlainText(c.publicPricing, 90) || undefined,
              address: sanitizePlainText(c.address, 140) || undefined,
              cityRegion: sanitizePlainText(c.cityRegion, 90) || undefined,
              isMultiBranch: Boolean(c.isMultiBranch),
              branchCountNote: sanitizePlainText(c.branchCountNote, 80) || undefined,
              placeUri: compPlaceUri,
              tag: validTag(c.tag),
              confidence: validConf(c.confidence),
              sourceName:
                sanitizePlainText(c.sourceName, 90) || undefined,
              sourceUrl: compSourceUrl,
              accessedAt: now,
              limitationNote:
                sanitizePlainText(c.limitationNote, 180) || undefined,
              deepIntel,
            };
          }
        )
      : [];

    const competitors = await enrichCompetitorsWithCoordinates(
      rawCompetitors,
      params.profile
    );

    const reveals: RevealData = {
      mirror: {
        whatYouOffer:
          sanitizePlainText(parsed.mirror?.whatYouOffer, 220) ||
          params.profile.businessDescription,
        whoYouServe:
          sanitizePlainText(parsed.mirror?.whoYouServe, 180) ||
          params.profile.targetCustomer,
        coreProblemSolved:
          sanitizePlainText(parsed.mirror?.coreProblemSolved, 200) ||
          params.profile.primaryGoal,
        positioningSummary:
          sanitizePlainText(parsed.mirror?.positioningSummary, 260) ||
          params.profile.businessDescription,
        keyDifferentiation:
          sanitizePlainText(parsed.mirror?.keyDifferentiation, 220) ||
          'Differentiation needs sharper outside contrast.',
        confidence: validConf(parsed.mirror?.confidence),
        tag: validTag(parsed.mirror?.tag),
        unknownsNote:
          sanitizePlainText(parsed.mirror?.unknownsNote, 200) || undefined,
      },
      competitors,
      customer: {
        likelySegments: Array.isArray(parsed.customer?.likelySegments)
          ? parsed.customer.likelySegments
              .slice(0, 4)
              .map((s: unknown) => sanitizePlainText(s, 120))
              .filter(Boolean)
          : [params.profile.targetCustomer],
        buyingDrivers: Array.isArray(parsed.customer?.buyingDrivers)
          ? parsed.customer.buyingDrivers
              .slice(0, 4)
              .map((s: unknown) => sanitizePlainText(s, 140))
              .filter(Boolean)
          : [],
        purchaseObjections: Array.isArray(parsed.customer?.purchaseObjections)
          ? parsed.customer.purchaseObjections
              .slice(0, 4)
              .map((s: unknown) => sanitizePlainText(s, 140))
              .filter(Boolean)
          : [],
        observedSignals: Array.isArray(parsed.customer?.observedSignals)
          ? parsed.customer.observedSignals.slice(0, 4).map(
              (sig: {
                claim?: string;
                tag?: string;
                confidence?: string;
                sourceName?: string;
                sourceUrl?: string;
              }) => ({
                claim: sanitizePlainText(sig.claim, 200),
                tag: validTag(sig.tag),
                confidence: validConf(sig.confidence),
                sourceName:
                  sanitizePlainText(sig.sourceName, 80) || undefined,
                sourceUrl: sanitizePublicUrl(sig.sourceUrl),
                accessedAt: now,
              })
            )
          : [],
        inferredPatterns: Array.isArray(parsed.customer?.inferredPatterns)
          ? parsed.customer.inferredPatterns
              .slice(0, 4)
              .map((s: unknown) => sanitizePlainText(s, 160))
              .filter(Boolean)
          : [],
        unmetNeeds: Array.isArray(parsed.customer?.unmetNeeds)
          ? parsed.customer.unmetNeeds
              .slice(0, 4)
              .map((s: unknown) => sanitizePlainText(s, 160))
              .filter(Boolean)
          : [],
        unknownsNote:
          sanitizePlainText(parsed.customer?.unknownsNote, 200) || undefined,
      },
      blindSpot: {
        title:
          sanitizePlainText(parsed.blindSpot?.title, 110) ||
          'Overlooked Positioning & Distribution Tension',
        category: validBlindCat(parsed.blindSpot?.category),
        explanation: sanitizePlainText(parsed.blindSpot?.explanation, 320),
        evidenceSummary: sanitizePlainText(
          parsed.blindSpot?.evidenceSummary,
          260
        ),
        tag: validTag(parsed.blindSpot?.tag),
        confidence: validConf(parsed.blindSpot?.confidence),
        sources: params.allSources.slice(0, 4),
        explicitUnknowns:
          sanitizePlainText(parsed.blindSpot?.explicitUnknowns, 220) ||
          'Requires direct customer validation to confirm magnitude.',
      },
      opportunities: Array.isArray(parsed.opportunities)
        ? parsed.opportunities.slice(0, 3).map(
            (
              o: {
                title?: string;
                description?: string;
                supportingEvidence?: string;
                whyItMatters?: string;
                targetCustomer?: string;
                suggestedExperiment?: string;
                estimatedEffort?: string;
                estimatedCost?: string;
                successMetric?: string;
                confidence?: string;
                tag?: string;
                assumptions?: string;
              },
              idx: number
            ) => ({
              id: `opp-${idx + 1}`,
              title: sanitizePlainText(o.title, 100) || `Opportunity ${idx + 1}`,
              description: sanitizePlainText(o.description, 220),
              supportingEvidence: sanitizePlainText(o.supportingEvidence, 220),
              whyItMatters: sanitizePlainText(o.whyItMatters, 180),
              targetCustomer:
                sanitizePlainText(o.targetCustomer, 120) ||
                params.profile.targetCustomer,
              suggestedExperiment: sanitizePlainText(o.suggestedExperiment, 220),
              estimatedEffort:
                sanitizePlainText(o.estimatedEffort, 60) || '3–5 hours',
              estimatedCost: sanitizePlainText(o.estimatedCost, 60) || '$0–$50',
              successMetric: sanitizePlainText(o.successMetric, 160),
              confidence: validConf(o.confidence),
              tag: validTag(o.tag),
              assumptions: sanitizePlainText(o.assumptions, 180),
              sources: params.allSources.slice(0, 3),
              status: 'unreviewed' as const,
            })
          )
        : [],
      growthPlan: {
        planTitle: fallbackPlan.planTitle,
        stageLabel: fallbackPlan.stageLabel,
        budgetFitNote: fallbackPlan.budgetFitNote,
        tasks,
      },
    };

    const marketGeography =
      params.profile.location?.cityRegion || params.profile.geography || 'Global / Online';
    const marketDateLabel = new Date().toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });

    if (parsed.market && typeof parsed.market === 'object') {
      const m = parsed.market as Record<string, unknown>;
      const rawSizeStatus = m.marketSizeStatus;
      const hasGroundedMarketSources = params.allSources.length > 0;
      const marketSizeStatus =
        rawSizeStatus === 'verified_source' && hasGroundedMarketSources
          ? 'verified_source'
          : rawSizeStatus === 'directional_hypothesis'
            ? 'directional_hypothesis'
            : 'unavailable';
      const fallbackMarket = resolveMarketReveal(params.profile, reveals);
      reveals.market = {
        marketContext:
          sanitizePlainText(m.marketContext, 260) || fallbackMarket.marketContext,
        demandTrendShift:
          sanitizePlainText(m.demandTrendShift, 260) || fallbackMarket.demandTrendShift,
        opportunityArea:
          sanitizePlainText(m.opportunityArea, 260) || fallbackMarket.opportunityArea,
        marketSizeStatus,
        marketSizeNote:
          marketSizeStatus === 'unavailable'
            ? 'Reliable market-size data is not available for this exact segment.'
            : sanitizePlainText(m.marketSizeNote, 240) ||
              'Directional market context based on grounded industry signals (AI hypothesis).',
        geography: marketGeography,
        dateLabel: marketDateLabel,
        assumptions:
          sanitizePlainText(m.assumptions, 240) || fallbackMarket.assumptions,
        tag:
          marketSizeStatus === 'verified_source'
            ? validTag(m.tag)
            : validTag(m.tag) === 'fact'
              ? 'estimate'
              : validTag(m.tag),
        confidence: validConf(m.confidence),
        sources: params.allSources.slice(0, 4),
      };
    } else {
      reveals.market = resolveMarketReveal(params.profile, reveals);
    }

    if (parsed.collab && typeof parsed.collab === 'object') {
      const co = parsed.collab as Record<string, unknown>;
      const fallbackCollab = resolveCollabReveal(params.profile, reveals);
      const rawPartners = Array.isArray(co.partners) ? co.partners : [];
      const sanitizedPartners = rawPartners
        .slice(0, 3)
        .map((p: unknown) => {
          if (!p || typeof p !== 'object') return null;
          const po = p as Record<string, unknown>;
          const partnerType = sanitizePlainText(po.partnerType, 120);
          const whyItFits = sanitizePlainText(po.whyItFits, 220);
          const firstCollabIdea = sanitizePlainText(po.firstCollabIdea, 220);
          if (!partnerType || !whyItFits || !firstCollabIdea) return null;
          return {
            partnerType,
            whyItFits,
            firstCollabIdea,
            outreachAngle:
              sanitizePlainText(po.outreachAngle, 200) ||
              'Propose a low-risk 14-day pilot that clearly benefits their existing audience.',
            tag: validTag(po.tag),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      reveals.collab = {
        summary: sanitizePlainText(co.summary, 280) || fallbackCollab.summary,
        partners: sanitizedPartners.length > 0 ? sanitizedPartners : fallbackCollab.partners,
        assumptions:
          sanitizePlainText(co.assumptions, 220) || fallbackCollab.assumptions,
        nonAgreementNote:
          'These are partner archetypes to explore — no external business has agreed to collaborate.',
        tag: validTag(co.tag),
        confidence: validConf(co.confidence),
        sources: params.allSources.slice(0, 3),
      };
    } else {
      reveals.collab = resolveCollabReveal(params.profile, reveals);
    }

    if (parsed.brandMove && typeof parsed.brandMove === 'object') {
      const bm = parsed.brandMove as Record<string, unknown>;
      const fallbackBrand = resolveBrandMoveReveal(params.profile, reveals);
      const taglines = Array.isArray(bm.taglineOptions)
        ? bm.taglineOptions
            .slice(0, 3)
            .map((t) => sanitizePlainText(t, 100))
            .filter(Boolean)
        : [];
      const steps = Array.isArray(bm.activationSteps)
        ? bm.activationSteps
            .slice(0, 3)
            .map((s) => sanitizePlainText(s, 180))
            .filter(Boolean)
        : [];
      reveals.brandMove = {
        positioningLine:
          sanitizePlainText(bm.positioningLine, 220) || fallbackBrand.positioningLine,
        brandPersonality:
          sanitizePlainText(bm.brandPersonality, 220) || fallbackBrand.brandPersonality,
        campaignIdea:
          sanitizePlainText(bm.campaignIdea, 240) || fallbackBrand.campaignIdea,
        taglineOptions: taglines.length > 0 ? taglines : fallbackBrand.taglineOptions,
        voiceToneNote:
          sanitizePlainText(bm.voiceToneNote, 220) || fallbackBrand.voiceToneNote,
        visualDirection:
          sanitizePlainText(bm.visualDirection, 220) || fallbackBrand.visualDirection,
        activationSteps: steps.length > 0 ? steps : fallbackBrand.activationSteps,
        tag: validTag(bm.tag),
        confidence: validConf(bm.confidence),
      };
    } else {
      reveals.brandMove = resolveBrandMoveReveal(params.profile, reveals);
    }

    const summaries = parsed.moduleSummaries ?? {};
    const modules: Partial<
      Record<
        ResearchModuleResult['id'],
        { summary: string; claims: ResearchModuleResult['claims'] }
      >
    > = {
      company_xray: {
        summary: sanitizePlainText(summaries.company_xray, 240) || reveals.mirror.positioningSummary,
        claims: [
          {
            claim: reveals.mirror.whatYouOffer,
            tag: reveals.mirror.tag,
            confidence: reveals.mirror.confidence,
            accessedAt: now,
          },
        ],
      },
      competitor_intelligence: {
        summary: sanitizePlainText(summaries.competitor_intelligence, 240) || `${reveals.competitors.length} alternatives mapped.`,
        claims: reveals.competitors.slice(0, 3).map((c) => ({
          claim: `${c.name} (${c.category}): ${c.positioning}`,
          tag: c.tag,
          confidence: c.confidence,
          sourceName: c.sourceName,
          sourceUrl: c.sourceUrl,
          accessedAt: now,
          limitationNote: c.limitationNote,
        })),
      },
      customer_intelligence: {
        summary: sanitizePlainText(summaries.customer_intelligence, 240) || 'Customer drivers and objections mapped.',
        claims: reveals.customer.observedSignals.slice(0, 3),
      },
      market_signals: {
        summary: sanitizePlainText(summaries.market_signals, 240) || 'Market timing and category signals assessed.',
        claims: [
          {
            claim: reveals.blindSpot.evidenceSummary,
            tag: reveals.blindSpot.tag,
            confidence: reveals.blindSpot.confidence,
            accessedAt: now,
          },
        ],
      },
      brand_positioning: {
        summary: sanitizePlainText(summaries.brand_positioning, 240) || reveals.mirror.keyDifferentiation,
        claims: [
          {
            claim: reveals.mirror.keyDifferentiation,
            tag: reveals.mirror.tag,
            confidence: reveals.mirror.confidence,
            accessedAt: now,
          },
        ],
      },
      marketing_distribution: {
        summary: sanitizePlainText(summaries.marketing_distribution, 240) || 'Channel & budget-fit distribution options mapped.',
        claims: reveals.growthPlan.tasks.slice(0, 2).map((t) => ({
          claim: `Week ${t.week}: ${t.whatToDo}`,
          tag: 'hypothesis' as const,
          confidence: 'medium' as const,
          accessedAt: now,
        })),
      },
      opportunity_radar: {
        summary: sanitizePlainText(summaries.opportunity_radar, 240) || `${reveals.opportunities.length} ranked opportunities identified.`,
        claims: reveals.opportunities.map((o) => ({
          claim: `${o.title}: ${o.description}`,
          tag: o.tag,
          confidence: o.confidence,
          accessedAt: now,
        })),
      },
    };

    return { ok: true, modules, reveals };
  } catch (err) {
    const reason = formatSafeUpstreamError(err);
    console.error('[researchEngine] Deep reveal synthesis failed:', reason);
    return {
      ok: false,
      errorMessage: 'Live research synthesis is temporarily unavailable.',
    };
  }
}

export async function runDeepCompetitorIntel(params: {
  profile: FounderProfile;
  competitor: CompetitorItem;
}): Promise<
  | { ok: true; deepIntel: CompetitorDeepIntel }
  | { ok: false; errorCode: 'MISSING_API_KEY' | 'UPSTREAM_ERROR'; message: string }
> {
  const ai = createGeminiClient();
  if (!ai) {
    return {
      ok: false,
      errorCode: 'MISSING_API_KEY',
      message: 'Live deep competitor teardown requires GEMINI_API_KEY on the server.',
    };
  }

  const context = formatProfileContext(params.profile);
  const compLocation =
    params.competitor.address ||
    params.competitor.cityRegion ||
    params.profile.location?.cityRegion ||
    params.profile.geography;

  try {
    let searchNotes = '';
    let sources: EvidenceSource[] = [];

    if (!isSearchToolBlocked()) {
      try {
        const searchRes = await withTimeout(
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: `Conduct an exhaustive outside-in competitive teardown of "${params.competitor.name}" (location/market: ${compLocation}) compared against the founder's business:
${context}

Existing rival summary: ${params.competitor.positioning}

Search the web specifically for "${params.competitor.name}" reviews, pricing, customer sentiment, product/service offering, marketing/acquisition tactics, unique business model habits, AND check if any verified public financial disclosures exist (annual report, SEC/public filings, reputable press revenue citation).
Never invent financial figures if private.`,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              tools: [{ googleSearch: {} }],
            },
          }),
          10000
        );
        searchNotes = searchRes.text ?? '';
        sources = extractGroundingSources(searchRes);
      } catch (searchErr) {
        recordSearchToolError(searchErr);
      }
    }

    if (!searchNotes) {
      const fallback = await runLiveWebFallbackSearch({
        profile: params.profile,
        focus: 'competitor_deep',
        competitorName: params.competitor.name,
      });
      sources = fallback.sources;
      searchNotes = `${fallback.notes}\nExisting summary: ${params.competitor.positioning}\nStrengths: ${params.competitor.strengths}\nGaps: ${params.competitor.gaps}`;
    }

    const sourcesText = sources
      .map((s, i) => `[${i + 1}] ${s.sourceName} (${s.sourceUrl})`)
      .join('\n');

    const jsonRes = await generateWithModelFallback(ai, {
      models: [
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 14000 },
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 22000 },
      ],
      contents: `Structure a comprehensive 5-section competitive teardown (A–E) for "${params.competitor.name}" compared to the founder's business.
Rules:
- A. strongerThanYou: 3–4 concrete areas (product/service, pricing, CX, brand, distribution, reviews/sentiment) with evidence.
- B. youStrongerThanThem: 2–4 concrete areas (differentiation, agility/pricing edges, better-served niches, rival blind spots).
- C. whatMakesThemSpecial: 2–3 distinct signature offerings, business model mechanics, or marketing/acquisition habits.
- D. whatYouCanLearn: 2–3 actionable lessons formatted with what, why, evidence, how, metric, effort.
- E. financialIntelligence: strictly set availability="verified_public" ONLY if real public revenue/margin disclosures appear in the notes; "directional_estimate" ONLY for verified pricing/unit comparisons; otherwise "unavailable". NEVER fabricate revenue or margins.

Founder Context:
${context}

Grounded Search Notes on ${params.competitor.name}:
${searchNotes.slice(0, 3800)}

Verified Sources:
${sourcesText || 'None returned'}`,
      systemInstruction:
        'You are Jammie, an honest, incisive outside-in strategy detective. Never invent financial numbers or citations.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          strongerThanYou: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                area: { type: Type.STRING },
                summary: { type: Type.STRING },
                evidence: { type: Type.STRING },
                tag: { type: Type.STRING },
              },
              required: ['area', 'summary', 'tag'],
            },
          },
          youStrongerThanThem: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                area: { type: Type.STRING },
                summary: { type: Type.STRING },
                evidence: { type: Type.STRING },
                tag: { type: Type.STRING },
              },
              required: ['area', 'summary', 'tag'],
            },
          },
          whatMakesThemSpecial: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                area: { type: Type.STRING },
                summary: { type: Type.STRING },
                evidence: { type: Type.STRING },
                tag: { type: Type.STRING },
              },
              required: ['area', 'summary', 'tag'],
            },
          },
          whatYouCanLearn: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                what: { type: Type.STRING },
                why: { type: Type.STRING },
                evidence: { type: Type.STRING },
                how: { type: Type.STRING },
                metric: { type: Type.STRING },
                effort: { type: Type.STRING },
              },
              required: ['what', 'why', 'evidence', 'how', 'metric'],
            },
          },
          financialIntelligence: {
            type: Type.OBJECT,
            properties: {
              availability: { type: Type.STRING },
              summary: { type: Type.STRING },
              revenueNote: { type: Type.STRING },
              marginNote: { type: Type.STRING },
              pricingComparison: { type: Type.STRING },
              unitEconomicsNote: { type: Type.STRING },
              confidence: { type: Type.STRING },
              limitationNote: { type: Type.STRING },
            },
            required: ['availability', 'summary', 'confidence', 'limitationNote'],
          },
        },
        required: [
          'strongerThanYou',
          'youStrongerThanThem',
          'whatMakesThemSpecial',
          'whatYouCanLearn',
          'financialIntelligence',
        ],
      },
    });

    const parsed = safeParseModelJson(jsonRes.text, 'deep_competitor_intel');
    const deepIntel: CompetitorDeepIntel = {
      strongerThanYou: sanitizeDimensionPoints(parsed.strongerThanYou),
      youStrongerThanThem: sanitizeDimensionPoints(parsed.youStrongerThanThem, 'hypothesis'),
      whatMakesThemSpecial: sanitizeDimensionPoints(parsed.whatMakesThemSpecial),
      whatYouCanLearn: sanitizeLessons(parsed.whatYouCanLearn),
      financialIntelligence: sanitizeFinancialIntel(
        parsed.financialIntelligence,
        sources
      ),
      generatedAt: new Date().toISOString(),
      isEnriched: true,
      sources,
    };

    return { ok: true, deepIntel };
  } catch (err) {
    console.error('[researchEngine] Deep competitor teardown failed:', formatSafeUpstreamError(err));
    return {
      ok: false,
      errorCode: 'UPSTREAM_ERROR',
      message: 'Could not run deep competitor analysis right now. Please retry.',
    };
  }
}

export async function runAskJammie(params: {
  question: string;
  workspace: Partial<WorkspaceState>;
  history: AskJammieMessage[];
  activeSpill?: SpillContextKey;
}): Promise<
  | { ok: true; reply: string; sources: EvidenceSource[] }
  | { ok: false; errorCode: 'MISSING_API_KEY' | 'UPSTREAM_ERROR'; message: string }
> {
  const ai = createGeminiClient();
  if (!ai) {
    return {
      ok: false,
      errorCode: 'MISSING_API_KEY',
      message:
        'Ask Jammie requires GEMINI_API_KEY on the server to answer live questions.',
    };
  }

  const workspaceId = sanitizePlainText(params.workspace.workspaceId || 'active', 40);
  const activeSpill = params.activeSpill || 'overview';
  const spillFocusMap: Record<SpillContextKey, string> = {
    overview: 'Five Spills Breakfast Table Overview',
    mirror: 'Spill 01 · THE MIRROR (business positioning and outside brand perception)',
    rivals: 'Spill 02 · THE RIVALS (competitor intelligence and founder landscape)',
    market: 'Spill 03 · THE MARKET (market size, demand trends, and growth opportunity)',
    collab: 'Spill 04 · THE COLLAB (collaboration finder and partnership opportunities)',
    brand_move: 'Spill 05 · THE BRAND MOVE (brand identity, tagline, and campaign direction)',
    hq: 'My HQ (saved opportunities, business profile, and 30-day execution)',
  };

  const profileText = params.workspace.profile
    ? formatProfileContext(params.workspace.profile)
    : 'Profile not provided';

  const teaserText = params.workspace.teaser
    ? `Classification: ${params.workspace.teaser.classification} | Category: ${params.workspace.teaser.marketCategory} | Headline: ${params.workspace.teaser.teaserHeadline} (${params.workspace.teaser.tag}, ${params.workspace.teaser.confidence} confidence)`
    : 'Not available';

  const mirrorText = params.workspace.reveals?.mirror
    ? `Offer: ${params.workspace.reveals.mirror.whatYouOffer}\nAudience: ${params.workspace.reveals.mirror.whoYouServe}\nPositioning: ${params.workspace.reveals.mirror.positioningSummary}\nDifferentiation: ${params.workspace.reveals.mirror.keyDifferentiation}`
    : 'Not yet generated';

  const competitorsText =
    params.workspace.reveals?.competitors
      ?.map(
        (c) =>
          `- ${c.name} (${c.category}, ${c.tag}${c.distanceKm != null ? `, ${c.distanceKm} km away` : ''}): ${c.positioning} | Strengths: ${c.strengths} | Gaps: ${c.gaps}${c.publicPricing ? ` | Public Pricing: ${c.publicPricing}` : ''}`
      )
      .join('\n') || 'None mapped yet';

  const customerText = params.workspace.reveals?.customer
    ? [
        `Buying drivers: ${params.workspace.reveals.customer.buyingDrivers.join('; ') || 'None noted'}`,
        `Objections: ${params.workspace.reveals.customer.purchaseObjections.join('; ') || 'None noted'}`,
        `Unmet needs: ${params.workspace.reveals.customer.unmetNeeds.join('; ') || 'None noted'}`,
        `Observed signals: ${
          params.workspace.reveals.customer.observedSignals
            .map((s) => `${s.claim} [${s.tag}]`)
            .join('; ') || 'None observed'
        }`,
      ].join('\n')
    : 'Not yet generated';

  const resolvedMarket =
    params.workspace.profile && params.workspace.reveals
      ? resolveMarketReveal(params.workspace.profile, params.workspace.reveals)
      : params.workspace.reveals?.market;
  const marketText = resolvedMarket
    ? `Context: ${resolvedMarket.marketContext}\nTrend shift: ${resolvedMarket.demandTrendShift}\nOpportunity area: ${resolvedMarket.opportunityArea}\nMarket size status (${resolvedMarket.marketSizeStatus}): ${resolvedMarket.marketSizeNote}\nAssumptions: ${resolvedMarket.assumptions}`
    : 'Not yet generated';

  const resolvedCollab =
    params.workspace.profile && params.workspace.reveals
      ? resolveCollabReveal(params.workspace.profile, params.workspace.reveals)
      : params.workspace.reveals?.collab;
  const collabText = resolvedCollab
    ? `${resolvedCollab.summary}\nPartner archetypes:\n${resolvedCollab.partners
        .map((p) => `- ${p.partnerType}: ${p.firstCollabIdea} (${p.whyItFits})`)
        .join('\n')}\nNote: ${resolvedCollab.nonAgreementNote}`
    : 'Not yet generated';

  const resolvedBrand =
    params.workspace.profile && params.workspace.reveals
      ? resolveBrandMoveReveal(params.workspace.profile, params.workspace.reveals)
      : params.workspace.reveals?.brandMove;
  const brandMoveText = resolvedBrand
    ? `Positioning line: ${resolvedBrand.positioningLine}\nPersonality: ${resolvedBrand.brandPersonality}\nCampaign idea: ${resolvedBrand.campaignIdea}\nTaglines: ${resolvedBrand.taglineOptions.join(' | ')}`
    : 'Not yet generated';

  const opportunities = params.workspace.reveals?.opportunities ?? [];
  const savedOppsList = opportunities.filter((o) => o.status === 'saved');
  const allOppsText =
    opportunities
      .map(
        (o) =>
          `- [${o.status.toUpperCase()}] ${o.title} (${o.tag}, ${o.estimatedEffort}, ${o.estimatedCost}): ${o.description} | Experiment: ${o.suggestedExperiment}`
      )
      .join('\n') || 'None yet';

  const plan = params.workspace.reveals?.growthPlan;
  const planStatus = plan
    ? `${plan.planTitle} (${plan.stageLabel}; Budget fit: ${plan.budgetFitNote})\n` +
      plan.tasks
        .map(
          (t) =>
            `- Week ${t.week} [${t.status}]: ${t.whatToDo} | How: ${t.howToExecute} | Metric: ${t.successMetric}`
        )
        .join('\n')
    : 'None yet';

  const blindSpotText = params.workspace.reveals?.blindSpot
    ? `${params.workspace.reveals.blindSpot.title} (${params.workspace.reveals.blindSpot.tag}, ${params.workspace.reveals.blindSpot.confidence} confidence) — ${params.workspace.reveals.blindSpot.explanation}\nEvidence: ${params.workspace.reveals.blindSpot.evidenceSummary}\nUnknowns: ${params.workspace.reveals.blindSpot.explicitUnknowns}`
    : 'Not yet generated';

  const modulesText =
    params.workspace.modules
      ?.map((m) => `- ${m.title} [${m.status}]: ${m.summary}`)
      .join('\n') || 'None available';

  const workspaceSources: EvidenceSource[] = [];
  const seenSourceUrls = new Set<string>();
  const pushSource = (s?: EvidenceSource | null) => {
    if (!s?.sourceUrl) return;
    const cleanUrl = sanitizePublicUrl(s.sourceUrl);
    if (!cleanUrl || seenSourceUrls.has(cleanUrl)) return;
    seenSourceUrls.add(cleanUrl);
    workspaceSources.push({
      sourceName: sanitizePlainText(s.sourceName, 90) || cleanUrl,
      sourceUrl: cleanUrl,
      accessedAt: s.accessedAt,
    });
  };
  params.workspace.modules?.forEach((m) => m.sources?.forEach(pushSource));
  params.workspace.reveals?.blindSpot?.sources?.forEach(pushSource);
  resolvedMarket?.sources?.forEach(pushSource);
  resolvedCollab?.sources?.forEach(pushSource);
  params.workspace.reveals?.competitors?.forEach((c) => {
    if (c.sourceUrl) {
      pushSource({
        sourceName: c.sourceName || c.name,
        sourceUrl: c.sourceUrl,
        accessedAt: c.accessedAt || new Date().toISOString(),
      });
    }
    c.deepIntel?.sources?.forEach(pushSource);
  });
  opportunities.forEach((o) => o.sources?.forEach(pushSource));

  const sourcesText =
    workspaceSources
      .slice(0, 12)
      .map((s, idx) => `[${idx + 1}] ${s.sourceName} — ${s.sourceUrl}`)
      .join('\n') || 'No external URLs captured yet';

  const recentChat = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Founder' : 'Jammie'}: ${m.text}`)
    .join('\n');

  try {
    const promptBody = `You are Jammie, a sharp, warm, evidence-first AI business detective answering strictly for ACTIVE WORKSPACE "${workspaceId}".
ACTIVE PAGE CONTEXT: ${spillFocusMap[activeSpill]}

STRICT GROUNDING & HONESTY RULES:
1. Scope ONLY to the active business below and prioritize the ACTIVE PAGE CONTEXT (${spillFocusMap[activeSpill]}). Never bring in facts, competitors, or assumptions from any other business.
2. Distinguish clearly between observed workspace facts/sources and inferred ideas:
   - Prefix grounded facts from the profile/research with "Observed:"
   - Prefix any recommendation, estimate, or untested strategic angle with "AI Hypothesis:"
3. NEVER invent sources, URLs, market-size numbers, partner agreements, competitors, financial figures, revenue, margins, or customer reviews. If data is missing from the workspace context, say so plainly.
4. Keep the answer concise, plain-spoken, practical, and directly useful for the founder's question.

FOUNDER PROFILE & LOCATION:
${profileText}

QUICK TEASER & CLASSIFICATION:
${teaserText}

01 · THE MIRROR (OUTSIDE-IN POSITIONING):
${mirrorText}

02 · THE RIVALS (COMPETITORS):
${competitorsText}

03 · THE MARKET (SIZE, TRENDS & OPPORTUNITY):
${marketText}

BUYER SIGNALS:
${customerText}

04 · THE COLLAB (PARTNERSHIP ARCHETYPES & BLIND SPOT):
${collabText}
Underlying gap: ${blindSpotText}

05 · THE BRAND MOVE (IDENTITY & CAMPAIGN):
${brandMoveText}

7-MODULE RESEARCH FINDINGS:
${modulesText}

OPPORTUNITIES (${savedOppsList.length} saved):
${allOppsText}

30-DAY PLAN:
${planStatus}

VERIFIED WORKSPACE SOURCES:
${sourcesText}

RECENT CONVERSATION (THIS BUSINESS ONLY):
${recentChat || 'First question for this business'}

FOUNDER QUESTION:
${params.question}`;

    const systemInstruction =
      'You are Jammie, an evidence-first business intelligence companion. Always label unverified inferences as "AI Hypothesis:" and never fabricate sources, competitors, financials, or reviews.';

    if (!isSearchToolBlocked()) {
      try {
        const res = await withTimeout(
          ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: promptBody,
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              tools: [{ googleSearch: {} }],
            },
          }),
          10000
        );

        const reply = sanitizePlainText(res.text, 1800);
        const liveSources = extractGroundingSources(res);
        const mergedSources = liveSources.length > 0 ? liveSources : workspaceSources.slice(0, 3);
        return {
          ok: true,
          reply:
            reply ||
            'Hmm, my detective lens fogged up for a second. Try asking that one more time!',
          sources: mergedSources,
        };
      } catch (err) {
        recordSearchToolError(err);
      }
    }

    const res = await generateWithModelFallback(ai, {
      models: [
        { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 14000 },
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, timeoutMs: 18000 },
      ],
      contents: promptBody,
      systemInstruction,
    });
    const reply = sanitizePlainText(res.text, 1800);
    return {
      ok: true,
      reply:
        reply ||
        'Hmm, my detective lens fogged up for a second. Try asking that one more time!',
      sources: workspaceSources.slice(0, 3),
    };
  } catch (err) {
    const reason = formatSafeUpstreamError(err);
    console.error('Ask Jammie failed:', reason, err);
    return {
      ok: false,
      errorCode: 'UPSTREAM_ERROR',
      message: `Jammie could not reach Gemini right now (${reason}). Please retry.`,
    };
  }
}

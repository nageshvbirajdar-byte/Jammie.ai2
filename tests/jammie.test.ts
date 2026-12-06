import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createApp, type CreateAppOptions } from '../server.ts';
import {
  captureShareIdFromUrl,
  sanitizeMetadata,
} from '../src/lib/analytics.ts';
import {
  buildFinalRealityCard,
  buildJarExperienceBundle,
} from '../src/lib/jarEngine.ts';
import { buildRealityShareUrl, sanitizeExternalHref } from '../src/lib/share.ts';
import { buildStagePlanTemplate } from '../src/server/founderDraft.ts';
import {
  computeBearingDeg,
  haversineDistanceKm,
  isValidLatLng,
} from '../src/server/locationService.ts';
import {
  isPrivateOrReservedIp,
  normalizeAndValidateUrlSyntax,
  parseHtmlSummary,
} from '../src/server/urlExtractor.ts';

async function startTestServer(options: CreateAppOptions = {}) {
  const app = createApp({
    dbPath: options.dbPath ?? ':memory:',
    writeRateLimitMax: options.writeRateLimitMax ?? 200,
  });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to bind test server');
  }
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return {
    baseUrl,
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      const protoDb = app.locals.prototypeDb as { close?: () => void } | undefined;
      protoDb?.close?.();
    },
  };
}

test('SSRF guard blocks private, loopback, metadata, and non-HTTP URLs', () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('10.0.0.5'), true);
  assert.equal(isPrivateOrReservedIp('172.16.0.1'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.20'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('::ffff:127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('93.184.216.34'), false);

  assert.equal(normalizeAndValidateUrlSyntax('http://localhost:3000'), null);
  assert.equal(normalizeAndValidateUrlSyntax('http://169.254.169.254/latest'), null);
  assert.equal(normalizeAndValidateUrlSyntax('file:///etc/passwd'), null);
  assert.equal(normalizeAndValidateUrlSyntax('javascript:alert(1)'), null);
  assert.equal(normalizeAndValidateUrlSyntax('http://internal.local/admin'), null);
  assert.ok(normalizeAndValidateUrlSyntax('https://example.com/pricing'));
});

test('HTML parser extracts JSON-LD locations, coordinates, multi-branch cues, and strips scripts', () => {
  const site = parseHtmlSummary(
    `<html><head>
      <title>CrumbCraft — Fresh Loaves</title>
      <meta name="description" content="Weekly sourdough delivery.">
      <script type="application/ld+json">{
        "@context":"https://schema.org",
        "@type":"Bakery",
        "name":"CrumbCraft",
        "address":{"streetAddress":"248 Bedford Ave","addressLocality":"Brooklyn","addressRegion":"NY","postalCode":"11249","addressCountry":"US"},
        "geo":{"latitude":40.7158,"longitude":-73.9598},
        "areaServed":["Williamsburg","Greenpoint"],
        "subOrganization":[{"address":{"streetAddress":"120 Court St","addressLocality":"Brooklyn","addressRegion":"NY"}}]
      }</script>
      <script>alert(1)</script>
    </head><body><h1>Warm bread in 15 min</h1><p>Visit our 2 locations across Brooklyn.</p></body></html>`,
    'https://crumbcraft.example'
  );
  assert.equal(site.title, 'CrumbCraft — Fresh Loaves');
  assert.equal(site.description, 'Weekly sourdough delivery.');
  assert.equal(site.h1, 'Warm bread in 15 min');
  assert.equal(site.textSummary.includes('alert(1)'), false);
  assert.equal(site.detectedLocation?.operationModelGuess, 'multi_location');
  assert.equal(site.detectedLocation?.confidence, 'high');
  assert.equal(site.detectedLocation?.coordinates?.lat, 40.7158);
  assert.equal(site.detectedLocation?.branches.length, 2);
  assert.equal(site.detectedLocation?.serviceAreas.includes('Williamsburg'), true);
});

test('Location coordinate validation, distance, and bearing helpers are accurate', () => {
  assert.equal(isValidLatLng(40.7158, -73.9598), true);
  assert.equal(isValidLatLng(99, 0), false);
  assert.equal(isValidLatLng('40.7', '-73.9'), false);

  const km = haversineDistanceKm(40.7158, -73.9598, 40.7282, -73.9542);
  assert.ok(km > 1.2 && km < 1.7);

  const bearing = computeBearingDeg(40.7, -74.0, 40.8, -74.0);
  assert.ok(bearing < 2 || bearing > 358); // Due north
});

test('sanitizeExternalHref and sanitizeMetadata enforce privacy and link safety', () => {
  assert.equal(sanitizeExternalHref('javascript:alert(1)'), undefined);
  assert.equal(sanitizeExternalHref('data:text/html,hi'), undefined);
  assert.equal(sanitizeExternalHref('https://jammie.ai/docs'), 'https://jammie.ai/docs');

  const clean = sanitizeMetadata({
    stage: 'builder',
    businessName: 'Secret Corp',
    businessDescription: 'Private idea',
    websiteUrl: 'https://secret.com',
    email: 'founder@secret.com',
    chapter: 4,
  });
  assert.deepEqual(clean, { stage: 'builder', chapter: 4 });

  const shareUrl = buildRealityShareUrl('abc12345', 'https://app.jammie.ai/?foo=bar');
  assert.equal(shareUrl, 'https://app.jammie.ai/play?ref=abc12345');

  assert.equal(captureShareIdFromUrl('?ref=abc12345', '/play'), 'abc12345');
  assert.equal(captureShareIdFromUrl('?share=xyz98765&ref=share', '/'), 'xyz98765');
  assert.equal(captureShareIdFromUrl('?ref=bad', '/'), null);
});

test('30-day growth plan adapts to Dreamer, Builder, and Scaler stages', () => {
  const base = {
    businessDescription: 'Automated invoice buddy for studios',
    targetCustomer: 'Independent architects',
    geography: 'United States',
    primaryGoal: 'Get first 10 customers',
  };
  const dreamer = buildStagePlanTemplate({ ...base, stage: 'dreamer' });
  const builder = buildStagePlanTemplate({ ...base, stage: 'builder' });
  const scaler = buildStagePlanTemplate({ ...base, stage: 'scaler' });

  assert.equal(dreamer.planTitle.includes('Idea Opportunity Map'), true);
  assert.equal(builder.planTitle.includes('Growth Blueprint'), true);
  assert.equal(scaler.planTitle.includes('Expansion Opportunity Map'), true);
  assert.equal(dreamer.tasks.length, 4);
  assert.equal(builder.tasks.length, 4);
  assert.equal(scaler.tasks.length, 4);
});

test('API endpoints enforce SSRF blocking, honest missing-key errors, location validation, workspace persistence, and sanitized share cards', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const { baseUrl, close } = await startTestServer();
  try {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);

    const ssrfRes = await fetch(`${baseUrl}/api/extract-url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'http://127.0.0.1:3000/api/health' }),
    });
    assert.equal(ssrfRes.status, 400);

    const invalidRev = await fetch(`${baseUrl}/api/location/reverse?lat=200&lng=10`);
    assert.equal(invalidRev.status, 400);

    const profile = {
      businessDescription: 'Par-baked sourdough bread subscription for urban households',
      stage: 'builder',
      targetCustomer: 'Busy professionals',
      geography: 'Brooklyn, NY',
      primaryGoal: 'Increase trial-to-subscription conversion',
      businessName: 'CrumbCraft Secret',
      location: {
        operationModel: 'single_location',
        cityRegion: 'Brooklyn, NY',
        lat: 40.7158,
        lng: -73.9598,
        confirmedByFounder: true,
        detectedFromUrl: false,
      },
    };
    const startRes = await fetch(`${baseUrl}/api/research/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile }),
    });
    assert.equal(startRes.status, 503);
    const startJson = (await startRes.json()) as { error: string; job: { quickStatus: string } };
    assert.equal(startJson.error, 'MISSING_API_KEY');
    assert.equal(startJson.job.quickStatus, 'failed');

    // Deep competitor teardown returns honest 503 when Gemini key missing
    const compAnalyzeRes = await fetch(`${baseUrl}/api/competitors/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile,
        competitor: { name: 'Local Bakehouse', category: 'direct' },
      }),
    });
    assert.equal(compAnalyzeRes.status, 503);

    // Founder-Drafted workspace honors non-fabricated financial status
    const draftRes = await fetch(`${baseUrl}/api/research/founder-draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile }),
    });
    assert.equal(draftRes.status, 201);
    const draftJson = (await draftRes.json()) as {
      job: {
        isFounderDraftMode: boolean;
        reveals: {
          competitors: Array<{
            name: string;
            deepIntel?: { financialIntelligence: { availability: string } };
          }>;
          market?: {
            marketSizeStatus: string;
            marketSizeNote: string;
            geography: string;
          };
          collab?: {
            partners: Array<{ partnerType: string }>;
            nonAgreementNote: string;
          };
          brandMove?: {
            positioningLine: string;
            taglineOptions: string[];
          };
        };
      };
    };
    assert.equal(draftJson.job.isFounderDraftMode, true);
    assert.equal(draftJson.job.reveals.competitors.length, 1);
    assert.equal(
      draftJson.job.reveals.competitors[0].deepIntel?.financialIntelligence.availability,
      'unavailable'
    );
    assert.equal(draftJson.job.reveals.market?.marketSizeStatus, 'unavailable');
    assert.equal(
      draftJson.job.reveals.market?.marketSizeNote,
      'Reliable market-size data is not available for this exact segment.'
    );
    assert.equal((draftJson.job.reveals.collab?.partners.length ?? 0) >= 1, true);
    assert.equal(
      draftJson.job.reveals.collab?.nonAgreementNote.includes('agreed'),
      true
    );
    assert.ok(draftJson.job.reveals.brandMove?.positioningLine);
    assert.equal((draftJson.job.reveals.brandMove?.taglineOptions.length ?? 0) >= 2, true);

    // Ask Jammie validates question length and returns honest 503 when Gemini key missing
    const askShortRes = await fetch(`${baseUrl}/api/ask-jammie`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: ' ', activeSpill: 'market' }),
    });
    assert.equal(askShortRes.status, 400);

    const askRes = await fetch(`${baseUrl}/api/ask-jammie`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: 'Explain this market opportunity simply.',
        activeSpill: 'market',
        workspace: { workspaceId: 'ws_ask_test', profile },
        history: [],
      }),
    });
    assert.equal(askRes.status, 503);
    const askJson = (await askRes.json()) as { error?: string };
    assert.equal(askJson.error, 'MISSING_API_KEY');

    const wsSave = await fetch(`${baseUrl}/api/workspace`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workspace: {
          workspaceId: 'ws_test_1234',
          profile,
          modules: [],
          chatHistory: [],
        },
      }),
    });
    assert.equal(wsSave.status, 200);

    const wsGet = await fetch(`${baseUrl}/api/workspace/ws_test_1234`);
    assert.equal(wsGet.status, 200);

    const wsDel = await fetch(`${baseUrl}/api/workspace/ws_test_1234`, {
      method: 'DELETE',
    });
    assert.equal(wsDel.status, 200);

    const shareCreate = await fetch(`${baseUrl}/api/share-cards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        card: {
          displayLabel: 'CrumbCraft Secret',
          hideBusinessName: true,
          excludeSensitiveFindings: true,
          stage: 'builder',
          marketCategory: 'Specialty Food',
          positioningSnapshot: 'Fresh sourdough at home.',
          featuredDiscoveryTitle: 'Secret Internal Margin Risk',
          featuredDiscoveryText: 'Confidential internal unit-cost blind spot.',
          nextMoveHeadline: 'Test 5 neighborhood popups.',
          evidenceTag: 'hypothesis',
          isUnverifiedDraft: true,
        },
      }),
    });
    assert.equal(shareCreate.status, 201);
    const created = (await shareCreate.json()) as {
      shareCard: {
        id: string;
        card: {
          displayLabel: string;
          featuredDiscoveryText: string;
          isUnverifiedDraft?: boolean;
        };
      };
    };
    assert.equal(created.shareCard.card.displayLabel, 'Stealth / Anonymous Founder');
    assert.equal(
      created.shareCard.card.featuredDiscoveryText.includes('Confidential'),
      false
    );
    assert.equal(created.shareCard.card.isUnverifiedDraft, true);

    const shareFetch = await fetch(
      `${baseUrl}/api/share-cards/${created.shareCard.id}`
    );
    assert.equal(shareFetch.status, 200);

    const evRes = await fetch(`${baseUrl}/api/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventName: 'location_confirmed' }),
    });
    assert.equal(evRes.status, 200);

    const summaryRes = await fetch(`${baseUrl}/api/events/summary`);
    const summaryJson = (await summaryRes.json()) as {
      counts: Record<string, number>;
    };
    assert.equal(summaryJson.counts.location_confirmed >= 1, true);

    // Unknown /api/* routes return JSON 404 (never HTTP 200 HTML)
    const missingApiRes = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(missingApiRes.status, 404);
    assert.equal(
      missingApiRes.headers.get('content-type')?.toLowerCase().includes('application/json'),
      true
    );

    // Malformed JSON request bodies return structured 400 JSON
    const badJsonRes = await fetch(`${baseUrl}/api/research/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"profile":',
    });
    assert.equal(badJsonRes.status, 400);
    const badJsonBody = (await badJsonRes.json()) as { error?: string };
    assert.equal(badJsonBody.error, 'INVALID_JSON_BODY');

    // Multi-select selectedGoals, combined primaryGoal, and researchNotice persist via /api/workspace
    const multiGoalProfile = {
      ...profile,
      selectedGoals: [
        'Where customers get stuck',
        'How to stand out from rivals',
        'A quick win for this week',
      ],
      primaryGoal:
        'Where customers get stuck · How to stand out from rivals · A quick win for this week · Focus on morning commuters before Friday launch and test subscription bundle pricing in neighborhood cafes.',
    };
    const multiDraftRes = await fetch(`${baseUrl}/api/research/founder-draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile: multiGoalProfile }),
    });
    assert.equal(multiDraftRes.status, 201);
    const multiDraftJson = (await multiDraftRes.json()) as {
      job: {
        isFounderDraftMode?: boolean;
        reveals?: {
          mirror?: { positioningSummary?: string };
          growthPlan?: { tasks?: Array<{ whatToDo: string }> };
        } | null;
      };
    };
    assert.equal(multiDraftJson.job.isFounderDraftMode, true);
    assert.ok(multiDraftJson.job.reveals?.mirror?.positioningSummary);
    assert.equal((multiDraftJson.job.reveals?.growthPlan?.tasks?.length ?? 0) > 0, true);

    const multiWsSave = await fetch(`${baseUrl}/api/workspace`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workspace: {
          workspaceId: 'ws_multigoal_1',
          profile: multiGoalProfile,
          modules: [],
          chatHistory: [],
          researchNotice: 'Live research is taking a break. Your reveal is ready.',
        },
      }),
    });
    assert.equal(multiWsSave.status, 200);
    const multiWsGet = await fetch(`${baseUrl}/api/workspace/ws_multigoal_1`);
    assert.equal(multiWsGet.status, 200);
    const multiWsJson = (await multiWsGet.json()) as {
      workspace: {
        profile: { selectedGoals?: string[]; primaryGoal: string };
        researchNotice?: string | null;
      };
    };
    assert.deepEqual(multiWsJson.workspace.profile.selectedGoals, multiGoalProfile.selectedGoals);
    assert.equal(
      multiWsJson.workspace.profile.primaryGoal.includes('morning commuters'),
      true
    );
    assert.equal(
      multiWsJson.workspace.researchNotice,
      'Live research is taking a break. Your reveal is ready.'
    );
    await fetch(`${baseUrl}/api/workspace/ws_multigoal_1`, { method: 'DELETE' });

    // Business Label share card enforces AN INDEPENDENT FOUNDER and strips sensitive truthLine
    const labelShareRes = await fetch(`${baseUrl}/api/share-cards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        card: {
          displayLabel: 'CrumbCraft Secret',
          hideBusinessName: true,
          excludeSensitiveFindings: true,
          stage: 'builder',
          marketCategory: 'Specialty Food',
          positioningSnapshot: 'WARM SOURDOUGH IN 15 MIN',
          featuredDiscoveryTitle: 'THE LOCAL LEGEND · TOO VAGUE',
          featuredDiscoveryText: 'Confidential internal margin blind spot.',
          nextMoveHeadline: 'Test 5 neighborhood coffee shop bundles.',
          archetypeId: 'local_legend',
          archetypeTitle: 'THE LOCAL LEGEND',
          archetypeSummary: 'Local word-of-mouth potential.',
          obstacleId: 'too_vague',
          obstacleLabel: 'TOO VAGUE',
          truthLine: 'Confidential internal unit-cost risk exposed here.',
          nextMove: 'Test 5 neighborhood coffee shop bundles.',
          evidenceBadgeText: 'EARLY SIGNAL · JAMMIE HYPOTHESIS',
          evidenceTag: 'hypothesis',
          isUnverifiedDraft: true,
        },
      }),
    });
    assert.equal(labelShareRes.status, 201);
    const labelCreated = (await labelShareRes.json()) as {
      shareCard: {
        card: {
          displayLabel: string;
          archetypeTitle?: string;
          truthLine?: string;
          featuredDiscoveryText: string;
        };
      };
    };
    assert.equal(labelCreated.shareCard.card.displayLabel, 'AN INDEPENDENT FOUNDER');
    assert.equal(labelCreated.shareCard.card.archetypeTitle, 'THE LOCAL LEGEND');
    assert.equal(
      (labelCreated.shareCard.card.truthLine || '').includes('Confidential'),
      false
    );
    assert.equal(
      labelCreated.shareCard.card.featuredDiscoveryText.includes('Confidential'),
      false
    );
  } finally {
    if (prevKey !== undefined) {
      process.env.GEMINI_API_KEY = prevKey;
    }
    await close();
  }
});

test('Jar engine deterministically maps active business signals, low-evidence hypothesis labels, and avoids cross-workspace leakage', () => {
  const now = new Date().toISOString();
  const localBakeryWs = {
    workspaceId: 'ws_bakery',
    profile: {
      businessName: 'CrumbCraft Brooklyn',
      businessDescription: 'Local neighborhood sourdough bakery cafe',
      stage: 'builder' as const,
      targetCustomer: 'Morning commuters',
      geography: 'Brooklyn, NY',
      primaryGoal: 'Grow neighborhood foot traffic and local visibility',
      location: {
        operationModel: 'single_location' as const,
        cityRegion: 'Brooklyn, NY',
        confirmedByFounder: true,
        detectedFromUrl: false,
      },
    },
    teaser: {
      classification: 'Local Bakery & Cafe',
      marketCategory: 'Local Bakery',
      initialAlternatives: ['Corner Coffee', 'Grocery Bakery'],
      promisingArea: 'Morning commuter bundles',
      teaserHeadline: 'Local bakery teaser',
      teaserInsight: 'Hard to find outside your block',
      tag: 'hypothesis' as const,
      confidence: 'low' as const,
    },
    modules: [],
    reveals: null,
    lastJobId: null,
    isFounderDraftMode: true,
    savedRealityCard: null,
    chatHistory: [],
    updatedAt: now,
  };

  const bakeryBundle = buildJarExperienceBundle(localBakeryWs, [1]);
  assert.equal(bakeryBundle.businessName, 'CrumbCraft Brooklyn');
  assert.equal(bakeryBundle.hasEnoughEvidence, false);
  assert.equal(bakeryBundle.obstacle.displayLabel.startsWith('LIKELY FRICTION: '), true);
  assert.equal(bakeryBundle.evidenceProfileLabel.includes('EARLY SIGNAL'), true);
  assert.equal(bakeryBundle.whyReasons.length, 3);
  assert.equal(bakeryBundle.truthLineCandidates.length, 3);

  const pricingSaasWs = {
    workspaceId: 'ws_saas',
    profile: {
      businessName: 'QuotePulse',
      businessDescription:
        'Automated pricing calculator helping agencies clearly explain subscription cost tiers before buyers switch.',
      stage: 'builder' as const,
      targetCustomer: 'Design agencies',
      geography: 'Global',
      primaryGoal: 'Stop buyers from hesitating over price and switch from spreadsheets',
      websiteUrl: 'https://quotepulse.example',
      extractedSite: {
        url: 'https://quotepulse.example',
        title: 'QuotePulse — Clear Pricing',
        h1: 'Turn agency quotes into instant client approvals',
        description: 'Clear agency pricing software',
        textSummary: 'Clear pricing and easy switch from spreadsheets.',
        fetchedAt: now,
      },
    },
    teaser: null,
    modules: [
      { id: 'company_xray' as const, title: 'X-Ray', status: 'completed' as const, summary: 'ok', claims: [], sources: [], updatedAt: now },
      { id: 'market_signals' as const, title: 'Market', status: 'completed' as const, summary: 'ok', claims: [], sources: [], updatedAt: now },
    ],
    reveals: {
      mirror: {
        whatYouOffer: 'Instant agency pricing software',
        whoYouServe: 'Design agencies',
        coreProblemSolved: 'Pricing confusion',
        positioningSummary: 'Turn agency quotes into instant approvals',
        keyDifferentiation: 'Live transparent pricing vs spreadsheets',
        tag: 'fact' as const,
        confidence: 'high' as const,
      },
      competitors: [],
      customer: {
        likelySegments: ['Boutique agencies'],
        buyingDrivers: ['Clear pricing'],
        purchaseObjections: ['Price feels unclear on custom retainers'],
        observedSignals: [
          { claim: 'Website H1 observed', tag: 'fact' as const, confidence: 'high' as const },
        ],
        inferredPatterns: ['Buyers hesitate over pricing clarity'],
        unmetNeeds: [],
      },
      opportunities: [],
      blindSpot: {
        title: 'Pricing clarity',
        explanation: 'Prospects hesitate because custom retainer pricing feels unclear.',
        category: 'strategic_risk' as const,
        evidenceSummary: 'Observed pricing friction on site.',
        tag: 'estimate' as const,
        confidence: 'high' as const,
        sources: [],
        explicitUnknowns: 'Conversion rate is not verified.',
      },
      growthPlan: {
        planTitle: 'Plan',
        stageLabel: 'Builder',
        budgetFitNote: 'Lean',
        tasks: [],
      },
    },
    lastJobId: 'job_saas',
    isFounderDraftMode: false,
    savedRealityCard: null,
    chatHistory: [],
    updatedAt: now,
  };

  const saasBundle = buildJarExperienceBundle(pricingSaasWs, [1, 2]);
  assert.equal(saasBundle.businessName, 'QuotePulse');
  assert.equal(saasBundle.hasEnoughEvidence, true);
  assert.equal(saasBundle.obstacle.id, 'price_unclear');
  assert.equal(saasBundle.obstacle.displayLabel, 'PRICE FEELS UNCLEAR');
  assert.equal(saasBundle.truthLineCandidates.some((t) => t.includes('CrumbCraft')), false);

  const cardA = buildFinalRealityCard(bakeryBundle, localBakeryWs, {
    cardTheme: 'cream',
    hideBusinessName: false,
    excludeSensitiveFindings: false,
    variantSeed: 0,
  });
  const cardB = buildFinalRealityCard(bakeryBundle, localBakeryWs, {
    cardTheme: 'cream',
    hideBusinessName: false,
    excludeSensitiveFindings: false,
    variantSeed: 0,
  });
  assert.equal(cardA.archetypeTitle, cardB.archetypeTitle);
  assert.equal(cardA.truthLine, cardB.truthLine);
  assert.equal(cardA.evidenceBadgeText, 'Founder input + AI hypothesis');

  const saasCard = buildFinalRealityCard(saasBundle, pricingSaasWs, {
    cardTheme: 'strawberry',
    hideBusinessName: true,
    excludeSensitiveFindings: false,
    variantSeed: 0,
  });
  assert.equal(saasCard.evidenceBadgeText, 'Live research supported');
  assert.equal(saasCard.displayLabel, 'AN INDEPENDENT FOUNDER');
});

test('Public config, idempotent prototype metrics, protected internal metrics, SQLite persistence, and rate limiting behave securely', async () => {
  const prevWaitlist = process.env.PUBLIC_WAITLIST_URL;
  const prevTeam = process.env.PUBLIC_TEAM_TAG;
  const prevAdminKey = process.env.METRICS_ADMIN_KEY;

  delete process.env.PUBLIC_WAITLIST_URL;
  delete process.env.PUBLIC_TEAM_TAG;
  delete process.env.METRICS_ADMIN_KEY;

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jammie-proto-test-'));
  const dbPath = path.join(tmpDir, 'test.db');
  let createdShareId = '';

  const srv1 = await startTestServer({ dbPath, writeRateLimitMax: 50 });
  try {
    // 1. /api/config returns nulls when unset
    const cfgEmpty = await fetch(`${srv1.baseUrl}/api/config`);
    assert.equal(cfgEmpty.status, 200);
    assert.deepEqual(await cfgEmpty.json(), { waitlistUrl: null, teamTag: null });

    // 2. /api/config sanitizes valid values and rejects unsafe schemes
    process.env.PUBLIC_WAITLIST_URL = 'javascript:alert(1)';
    process.env.PUBLIC_TEAM_TAG = 'Team <b>Jam</b>';
    const cfgUnsafe = await fetch(`${srv1.baseUrl}/api/config`);
    const cfgUnsafeJson = (await cfgUnsafe.json()) as {
      waitlistUrl: string | null;
      teamTag: string | null;
    };
    assert.equal(cfgUnsafeJson.waitlistUrl, null);
    assert.equal(cfgUnsafeJson.teamTag?.includes('<'), false);
    assert.equal(cfgUnsafeJson.teamTag?.includes('>'), false);

    process.env.PUBLIC_WAITLIST_URL = 'https://jammie.ai/waitlist?src=card';
    process.env.PUBLIC_TEAM_TAG = 'Built by Studio Jammie';
    const cfgSafe = await fetch(`${srv1.baseUrl}/api/config`);
    assert.deepEqual(await cfgSafe.json(), {
      waitlistUrl: 'https://jammie.ai/waitlist?src=card',
      teamTag: 'Built by Studio Jammie',
    });

    // 3. /api/internal/metrics fails closed without key
    const unconfiguredMetrics = await fetch(`${srv1.baseUrl}/api/internal/metrics`);
    assert.equal(unconfiguredMetrics.status, 503);

    process.env.METRICS_ADMIN_KEY = 'super-secret-internal-key-99';
    const missingAuth = await fetch(`${srv1.baseUrl}/api/internal/metrics`);
    assert.equal(missingAuth.status, 401);

    const wrongAuth = await fetch(`${srv1.baseUrl}/api/internal/metrics`, {
      headers: { Authorization: 'Bearer wrong-key' },
    });
    assert.equal(wrongAuth.status, 401);

    // 4. Metric validation + idempotency
    const badMetric = await fetch(`${srv1.baseUrl}/api/metrics/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ metric: 'fake_metric', eventId: 'evt_123456' }),
    });
    assert.equal(badMetric.status, 400);

    const badEventId = await fetch(`${srv1.baseUrl}/api/metrics/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ metric: 'results_generated', eventId: 'x' }),
    });
    assert.equal(badEventId.status, 400);

    const ev1 = await fetch(`${srv1.baseUrl}/api/metrics/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        metric: 'results_generated',
        eventId: 'gen:ws_1:card_001',
      }),
    });
    assert.equal(ev1.status, 200);
    assert.equal(((await ev1.json()) as { incremented: boolean }).incremented, true);

    // Duplicate eventId must NOT double-increment
    const ev1Dup = await fetch(`${srv1.baseUrl}/api/metrics/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        metric: 'results_generated',
        eventId: 'gen:ws_1:card_001',
      }),
    });
    assert.equal(ev1Dup.status, 200);
    assert.equal(((await ev1Dup.json()) as { incremented: boolean }).incremented, false);

    await fetch(`${srv1.baseUrl}/api/metrics/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        metric: 'shares_started',
        eventId: 'share:ws_1:001',
      }),
    });
    await fetch(`${srv1.baseUrl}/api/metrics/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        metric: 'waitlist_clicks',
        eventId: 'waitlist:ws_1:001',
      }),
    });

    const metricsOk = await fetch(`${srv1.baseUrl}/api/internal/metrics`, {
      headers: { Authorization: 'Bearer super-secret-internal-key-99' },
    });
    assert.equal(metricsOk.status, 200);
    const metricsJson = (await metricsOk.json()) as {
      counts: { results_generated: number; shares_started: number; waitlist_clicks: number };
    };
    assert.deepEqual(metricsJson.counts, {
      results_generated: 1,
      shares_started: 1,
      waitlist_clicks: 1,
    });

    // Save a share card before simulating restart
    const shareRes = await fetch(`${srv1.baseUrl}/api/share-cards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        card: {
          displayLabel: 'Toast Lab',
          hideBusinessName: false,
          excludeSensitiveFindings: false,
          stage: 'builder',
          marketCategory: 'Food Tech',
          positioningSnapshot: 'Smart toaster breakfast boxes',
          featuredDiscoveryTitle: 'THE HIDDEN GEM · TOO VAGUE',
          featuredDiscoveryText: 'Strong product hidden behind generic copy.',
          nextMoveHeadline: 'Put your 5-second promise at the top.',
          archetypeId: 'hidden_gem',
          archetypeTitle: 'THE HIDDEN GEM',
          obstacleId: 'too_vague',
          obstacleLabel: 'TOO VAGUE',
          truthLine: 'Strong product hidden behind generic copy.',
          nextMove: 'Put your 5-second promise at the top.',
          evidenceBadgeText: 'Founder input + AI hypothesis',
          evidenceTag: 'hypothesis',
        },
      }),
    });
    assert.equal(shareRes.status, 201);
    createdShareId = ((await shareRes.json()) as { shareCard: { id: string } }).shareCard.id;
  } finally {
    await srv1.close();
  }

  // 5. Simulate server restart against same SQLite DB file
  const srv2 = await startTestServer({ dbPath, writeRateLimitMax: 3 });
  try {
    const persistedShare = await fetch(`${srv2.baseUrl}/api/share-cards/${createdShareId}`);
    assert.equal(persistedShare.status, 200);
    const persistedShareJson = (await persistedShare.json()) as {
      shareCard: { card: { archetypeTitle?: string } };
    };
    assert.equal(persistedShareJson.shareCard.card.archetypeTitle, 'THE HIDDEN GEM');

    const persistedMetrics = await fetch(`${srv2.baseUrl}/api/internal/metrics`, {
      headers: { 'x-admin-key': 'super-secret-internal-key-99' },
    });
    assert.equal(persistedMetrics.status, 200);
    const persistedCounts = ((await persistedMetrics.json()) as {
      counts: { results_generated: number; shares_started: number; waitlist_clicks: number };
    }).counts;
    assert.deepEqual(persistedCounts, {
      results_generated: 1,
      shares_started: 1,
      waitlist_clicks: 1,
    });

    // 6. Rate limiter enforces 429 after max requests (writeRateLimitMax = 3; persistedShare used #1)
    await fetch(`${srv2.baseUrl}/api/metrics/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ metric: 'shares_started', eventId: 'rl_test_2' }),
    });
    await fetch(`${srv2.baseUrl}/api/metrics/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ metric: 'shares_started', eventId: 'rl_test_3' }),
    });
    const rateLimited = await fetch(`${srv2.baseUrl}/api/metrics/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ metric: 'shares_started', eventId: 'rl_test_4' }),
    });
    assert.equal(rateLimited.status, 429);
  } finally {
    await srv2.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
    if (prevWaitlist !== undefined) process.env.PUBLIC_WAITLIST_URL = prevWaitlist;
    else delete process.env.PUBLIC_WAITLIST_URL;
    if (prevTeam !== undefined) process.env.PUBLIC_TEAM_TAG = prevTeam;
    else delete process.env.PUBLIC_TEAM_TAG;
    if (prevAdminKey !== undefined) process.env.METRICS_ADMIN_KEY = prevAdminKey;
    else delete process.env.METRICS_ADMIN_KEY;
  }
});



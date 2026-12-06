import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../server.ts';
import { sanitizeMetadata } from '../src/lib/analytics.ts';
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

async function startTestServer() {
  const app = createApp();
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
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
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
  assert.equal(shareUrl, 'https://app.jammie.ai/?share=abc12345&ref=share');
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
  } finally {
    if (prevKey !== undefined) {
      process.env.GEMINI_API_KEY = prevKey;
    }
    await close();
  }
});

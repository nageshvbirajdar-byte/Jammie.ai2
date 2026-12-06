import type {
  BrandMoveReveal,
  CollabReveal,
  FounderProfile,
  MarketReveal,
  RevealData,
  RevealGateNumber,
  SpillContextKey,
} from '../types/jammie.ts';

export interface SpillDefinition {
  id: RevealGateNumber;
  contextKey: SpillContextKey;
  trailLabel: string;
  title: string;
  shortTitle: string;
  teaser: string;
  question: string;
}

export const FIVE_SPILLS_META: SpillDefinition[] = [
  {
    id: 1,
    contextKey: 'mirror',
    trailLabel: 'MIRROR',
    title: 'THE MIRROR',
    shortTitle: 'The Mirror',
    teaser: 'Positioning & outside perception',
    question: 'Does your public story match what you mean to offer?',
  },
  {
    id: 2,
    contextKey: 'rivals',
    trailLabel: 'RIVALS',
    title: 'THE RIVALS',
    shortTitle: 'The Rivals',
    teaser: 'Alternatives & competitor gaps',
    question: 'What are people choosing instead of you?',
  },
  {
    id: 3,
    contextKey: 'market',
    trailLabel: 'MARKET',
    title: 'THE MARKET',
    shortTitle: 'The Market',
    teaser: 'Size, trends & where demand moves',
    question: 'How big is the opportunity — and where is it moving?',
  },
  {
    id: 4,
    contextKey: 'collab',
    trailLabel: 'COLLAB',
    title: 'THE COLLAB',
    shortTitle: 'The Collab',
    teaser: 'Partnerships that speed up growth',
    question: 'Who could help you grow faster?',
  },
  {
    id: 5,
    contextKey: 'brand_move',
    trailLabel: 'BRAND',
    title: 'THE BRAND MOVE',
    shortTitle: 'The Brand Move',
    teaser: 'Identity, tagline & campaign direction',
    question: 'What should people remember about you?',
  },
];

export function gateToSpillContext(gate: 'overview' | RevealGateNumber): SpillContextKey {
  if (gate === 'overview') return 'overview';
  return FIVE_SPILLS_META.find((s) => s.id === gate)?.contextKey ?? 'overview';
}

export function resolveMarketReveal(
  profile: FounderProfile,
  reveals: Pick<
    RevealData,
    'mirror' | 'competitors' | 'customer' | 'blindSpot' | 'opportunities' | 'market'
  >
): MarketReveal {
  if (reveals.market) {
    return reveals.market;
  }

  const geography =
    profile.location?.cityRegion || profile.geography || 'Your target market';
  const category = profile.industry || 'your category';
  const topDriver =
    reveals.customer.buyingDrivers[0] ||
    `buyers seeking a simpler outcome around "${reveals.mirror.coreProblemSolved}"`;
  const topOpp = reveals.opportunities[0];
  const hasVerifiedSignals = reveals.customer.observedSignals.length > 0;
  const collectedSources = [
    ...reveals.customer.observedSignals
      .filter((s) => Boolean(s.sourceUrl))
      .map((s) => ({
        sourceName: s.sourceName || 'Observed market signal',
        sourceUrl: s.sourceUrl!,
        accessedAt: s.accessedAt,
      })),
    ...reveals.blindSpot.sources,
  ].slice(0, 4);

  return {
    marketContext: `Demand in ${geography} for ${category} centers on ${profile.targetCustomer} who currently rely on ${reveals.competitors[0]?.name || 'existing workarounds'}.`,
    demandTrendShift:
      reveals.customer.inferredPatterns[0] ||
      `Buyers are gravitating toward ${topDriver.toLowerCase()} with less friction and clearer upfront trust.`,
    opportunityArea:
      topOpp?.description ||
      reveals.customer.unmetNeeds[0] ||
      `Claim an underserved pocket for ${profile.targetCustomer} by leading with "${reveals.mirror.keyDifferentiation}".`,
    marketSizeStatus: 'unavailable',
    marketSizeNote:
      'Reliable market-size data is not available for this exact segment.',
    geography,
    dateLabel: new Date().toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    }),
    assumptions: `Anchored on your ${profile.stage}-stage brief, ${geography} scope, and observed buyer/rival signals. Exact TAM/SAM figures require an external industry dataset.`,
    tag: hasVerifiedSignals ? 'estimate' : 'hypothesis',
    confidence: hasVerifiedSignals ? 'medium' : 'low',
    sources: collectedSources,
  };
}

export function resolveCollabReveal(
  profile: FounderProfile,
  reveals: Pick<
    RevealData,
    'mirror' | 'competitors' | 'customer' | 'blindSpot' | 'opportunities' | 'collab'
  >
): CollabReveal {
  if (reveals.collab && reveals.collab.partners.length > 0) {
    return reveals.collab;
  }

  const geography =
    profile.location?.cityRegion || profile.geography || 'your area';
  const audience = profile.targetCustomer;
  const isOnline = profile.location?.operationModel === 'online_only';
  const brandName = profile.businessName || 'Your brand';

  const partners = [
    {
      partnerType: isOnline
        ? `Niche newsletters & micro-creators serving ${audience}`
        : `Independent neighborhood venues & local hosts in ${geography}`,
      whyItFits: `They already hold weekly trust with ${audience} without competing directly against ${brandName}.`,
      firstCollabIdea: isOnline
        ? `Co-host one practical 20-minute teardown or subscriber perk tailored to "${reveals.mirror.coreProblemSolved}".`
        : `Run a small weekend pop-up, counter card, or co-branded sample bundle for regular visitors.`,
      outreachAngle: `Pitch a low-lift pilot that gives their regulars a clear extra benefit before asking for anything ongoing.`,
      tag: 'hypothesis' as const,
    },
    {
      partnerType: `Complementary non-competing services used right before or after you`,
      whyItFits: `Customers who already buy adjacent products face the exact trigger behind "${reveals.mirror.coreProblemSolved}".`,
      firstCollabIdea: `Create a warm mutual referral bundle or "starter kit" swap for first-time buyers.`,
      outreachAngle: `Share 10 customer introductions or a simple trial code so both sides measure response within 14 days.`,
      tag: 'hypothesis' as const,
    },
    {
      partnerType: `Community organizers, clubs, or peer groups around ${audience}`,
      whyItFits: `Solves "${reveals.blindSpot.title}" by introducing your offer inside an existing trusted circle.`,
      firstCollabIdea: `Sponsor or host one hands-on feedback session or member perk for 15–25 attendees.`,
      outreachAngle: `Offer to bring value to their next gathering first — no hard sales pitch.`,
      tag: 'hypothesis' as const,
    },
  ];

  return {
    summary: `Because your sharpest gap is "${reveals.blindSpot.title}", borrowing trust from partners who already gather ${audience} can speed up discovery faster than cold ads alone.`,
    partners,
    assumptions: `Collaboration archetypes are AI hypotheses derived from your ${profile.stage} stage, ${geography} footprint, and ${audience} profile.`,
    nonAgreementNote:
      'These are partner archetypes to explore — no external business has agreed to collaborate.',
    tag: 'hypothesis',
    confidence: 'low',
    sources: reveals.blindSpot.sources.slice(0, 3),
  };
}

export function resolveBrandMoveReveal(
  profile: FounderProfile,
  reveals: Pick<
    RevealData,
    'mirror' | 'competitors' | 'customer' | 'blindSpot' | 'opportunities' | 'growthPlan' | 'brandMove'
  >
): BrandMoveReveal {
  if (reveals.brandMove) {
    return reveals.brandMove;
  }

  const brandName = profile.businessName || 'Your brand';
  const topOpp = reveals.opportunities[0];
  const rivalGap = reveals.competitors[0]?.gaps;
  const audience = profile.targetCustomer;

  return {
    positioningLine: `${brandName}: Built for ${audience} who want ${reveals.mirror.coreProblemSolved.toLowerCase()} — without ${rivalGap ? rivalGap.toLowerCase().replace(/\.$/, '') : 'the usual friction'}.`,
    brandPersonality:
      profile.stage === 'dreamer'
        ? 'Warm, curious, and unmistakably clear — lead with one memorable human promise over feature lists.'
        : 'Sharp, trustworthy, and grounded in real buyer proof — show the contrast in the first 5 seconds.',
    campaignIdea:
      topOpp?.suggestedExperiment ||
      `Run a focused 14-day "${reveals.blindSpot.title}" proof sprint showing real before-and-after stories for ${audience}.`,
    taglineOptions: [
      `${reveals.mirror.keyDifferentiation}`.slice(0, 88),
      `Made for ${audience}. Zero guesswork.`.slice(0, 88),
      `The simpler way to solve ${reveals.mirror.coreProblemSolved}.`.slice(0, 88),
    ],
    voiceToneNote:
      'Speak like a sharp, helpful human specialist — drop broad category buzzwords and name the exact frustration your buyer feels today.',
    visualDirection:
      'Anchor your storefront, deck, or social header on one high-contrast hero visual + one unmistakable proof line above the fold.',
    activationSteps: [
      `Update your headline or bio to lead with your single sharpest contrast for ${audience}.`,
      topOpp
        ? `Launch "${topOpp.title}" (${topOpp.estimatedEffort}, ${topOpp.estimatedCost}) and measure "${topOpp.successMetric}".`
        : 'Share your new one-liner with 5 target buyers and ask what stood out first.',
      reveals.growthPlan.tasks[0]?.whatToDo ||
        'Document the 3 phrases customers repeat back and weave them into your Week 2 outreach.',
    ],
    tag: 'hypothesis',
    confidence: 'medium',
  };
}

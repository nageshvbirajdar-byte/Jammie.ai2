import type {
  CompetitorDeepIntel,
  FounderProfile,
  GrowthPlanData,
  InstantTeaser,
  ResearchModuleId,
  ResearchModuleResult,
  RevealData,
} from '../types/jammie.ts';
import {
  resolveBrandMoveReveal,
  resolveCollabReveal,
  resolveMarketReveal,
} from '../lib/spillModel.ts';

export const RESEARCH_MODULE_DEFINITIONS: Array<{
  id: ResearchModuleId;
  title: string;
}> = [
  { id: 'company_xray', title: 'Company X-Ray' },
  { id: 'competitor_intelligence', title: 'Competitor Intelligence' },
  { id: 'customer_intelligence', title: 'Customer Intelligence' },
  { id: 'market_signals', title: 'Market Signals' },
  { id: 'brand_positioning', title: 'Brand & Positioning' },
  { id: 'marketing_distribution', title: 'Marketing & Distribution' },
  { id: 'opportunity_radar', title: 'Opportunity Radar' },
];

export function createInitialModules(): ResearchModuleResult[] {
  const now = new Date().toISOString();
  return RESEARCH_MODULE_DEFINITIONS.map((m) => ({
    id: m.id,
    title: m.title,
    status: 'pending',
    summary: 'Waiting in investigation queue.',
    claims: [],
    sources: [],
    updatedAt: now,
  }));
}

export function buildStagePlanTemplate(
  profile: FounderProfile
): GrowthPlanData {
  const budgetNote = profile.budgetRange
    ? `Sized for your stated budget (${profile.budgetRange}).`
    : 'Designed for lean founder execution with zero paid ad dependency.';

  const locationContext =
    profile.location?.cityRegion || profile.geography || 'your core market';

  if (profile.stage === 'dreamer') {
    return {
      planTitle: 'Idea Opportunity Map (30-Day Validation)',
      stageLabel: 'Dreamer Stage',
      budgetFitNote: budgetNote,
      tasks: [
        {
          id: 'w1-dreamer',
          week: 1,
          weekTheme: 'Validate Core Assumption',
          whatToDo: `Interview 8 people in ${locationContext} who fit "${profile.targetCustomer}" about how they currently handle the problem.`,
          whyItMatters:
            'Pre-launch founders lose months building features customers already solve cheaply with spreadsheets or local habits.',
          howToExecute:
            'Ask about their last 2 frustrating experiences without pitching your solution yet. Note exact words they use.',
          estimatedEffort: '4 hours total',
          successMetric: 'At least 5 out of 8 confirm they actively spend time or money solving this today.',
          evidenceBasis: 'Hypothesis derived from founder problem statement; requires live buyer verification.',
          status: 'not_started',
        },
        {
          id: 'w2-dreamer',
          week: 2,
          weekTheme: 'Run First Experiment',
          whatToDo: 'Put up a 1-page offer test explaining the promise, who it is for, and a concrete call-to-action.',
          whyItMatters:
            'Reveals whether strangers understand and value your positioning in under 10 seconds.',
          howToExecute:
            'Write one clear headline addressing the top pain you heard in Week 1 and share it in 2 relevant communities.',
          estimatedEffort: '3 hours',
          successMetric: '20+ targeted visitors and at least 3 high-intent signups or replies.',
          evidenceBasis: 'Hypothesis anchored to target segment and primary goal.',
          status: 'not_started',
        },
        {
          id: 'w3-dreamer',
          week: 3,
          weekTheme: 'Analyse & Refine',
          whatToDo: 'Deliver a manual concierge version of the outcome to 2–3 early testers.',
          whyItMatters:
            'Exposes hidden friction before you automate or invest heavily in buildout.',
          howToExecute:
            'Fulfill the core promise manually over a 7-day trial and ask what almost stopped them from saying yes.',
          estimatedEffort: '5 hours',
          successMetric: 'At least 2 testers complete the workflow and state what they would pay.',
          evidenceBasis: 'Hypothesis pending first concierge delivery.',
          status: 'not_started',
        },
        {
          id: 'w4-dreamer',
          week: 4,
          weekTheme: 'Scale, Adjust, or Abandon',
          whatToDo: 'Make a go / pivot / stop decision based on willingness-to-pay evidence.',
          whyItMatters:
            'Protects your runway and locks your positioning around verified demand rather than guesswork.',
          howToExecute:
            'Compare Week 1 pain intensity with Week 3 retention and ask for a paid pre-order or pilot commitment.',
          estimatedEffort: '2 hours',
          successMetric: 'First paid pilot commitment or clear evidence to pivot the offer angle.',
          evidenceBasis: 'Decision checkpoint combining Weeks 1–3 founder field data.',
          status: 'not_started',
        },
      ],
    };
  }

  if (profile.stage === 'scaler') {
    return {
      planTitle: 'Expansion Opportunity Map (30-Day Growth)',
      stageLabel: 'Scaler Stage',
      budgetFitNote: budgetNote,
      tasks: [
        {
          id: 'w1-scaler',
          week: 1,
          weekTheme: 'Validate Assumption',
          whatToDo: 'Audit your last 20 lost or stalled deals and compare buyer objections against top local & category alternatives.',
          whyItMatters:
            'At scale, positioning leakage and unaddressed competitor comparisons silently cap conversion.',
          howToExecute:
            'Tag every win/loss note by trigger event, switching friction, and perceived alternative.',
          estimatedEffort: '3 hours',
          successMetric: 'Top 2 repeatable objection patterns documented with customer quotes.',
          evidenceBasis: 'Hypothesis pending internal CRM / win-loss verification.',
          status: 'not_started',
        },
        {
          id: 'w2-scaler',
          week: 2,
          weekTheme: 'Run First Experiment',
          whatToDo: 'Launch one targeted comparison asset or wedge campaign aimed at your highest-margin segment.',
          whyItMatters:
            'Sharper contrast against status-quo tools lowers acquisition friction without discounting.',
          howToExecute:
            'Test updated messaging on your highest-traffic landing page or outbound sequence for 10 days.',
          estimatedEffort: '4 hours',
          successMetric: 'Measurable lift in qualified demo/checkout conversion vs trailing 14-day baseline.',
          evidenceBasis: 'Hypothesis tied to primary goal and geography.',
          status: 'not_started',
        },
        {
          id: 'w3-scaler',
          week: 3,
          weekTheme: 'Analyse & Refine',
          whatToDo: 'Measure channel CAC/payback and double down on the top-converting acquisition path.',
          whyItMatters:
            'Reallocating effort away from noisy channels compounds margin and team focus.',
          howToExecute:
            'Review cohort conversion after 10 days and cut the bottom-performing messaging variant.',
          estimatedEffort: '2.5 hours',
          successMetric: 'Clear winning message variant and channel unit-economics snapshot.',
          evidenceBasis: 'Experiment readout required after Week 2 launch.',
          status: 'not_started',
        },
        {
          id: 'w4-scaler',
          week: 4,
          weekTheme: 'Scale, Adjust, or Abandon',
          whatToDo: 'Systematize the winning wedge across sales, onboarding, and partner distribution.',
          whyItMatters:
            'Turns a tactical test into a repeatable expansion engine for the next quarter.',
          howToExecute:
            'Roll winning positioning into core homepage, lifecycle emails, and referral loops.',
          estimatedEffort: '4 hours',
          successMetric: 'Updated core funnel live with 30-day KPI tracking in place.',
          evidenceBasis: 'Execution milestone grounded in Week 3 test results.',
          status: 'not_started',
        },
      ],
    };
  }

  return {
    planTitle: 'Growth Blueprint (30-Day Traction)',
    stageLabel: 'Builder Stage',
    budgetFitNote: budgetNote,
    tasks: [
      {
        id: 'w1-builder',
        week: 1,
        weekTheme: 'Validate Assumption',
        whatToDo: 'Audit your headline and onboarding against the top 3 customer objections in your category.',
        whyItMatters:
          'Early builders often lose warm visitors because the value proposition assumes insider context.',
        howToExecute:
          'Watch 3 target users read your landing page or pitch for 15 seconds and say what they think it does.',
        estimatedEffort: '2.5 hours',
        successMetric: '3 out of 3 testers state who it is for and why it beats their current workaround.',
        evidenceBasis: 'Hypothesis based on founder description and website snapshot.',
        status: 'not_started',
      },
      {
        id: 'w2-builder',
        week: 2,
        weekTheme: 'Run First Experiment',
        whatToDo: `Run a focused outreach or content sprint targeting "${profile.targetCustomer}" in ${locationContext}.`,
        whyItMatters:
          'Direct feedback from real buyers sharpens positioning faster than tweaking copy in isolation.',
        howToExecute:
          'Reach out to 25 specific prospects with a tailored problem hook or publish 2 teardown posts.',
        estimatedEffort: '4 hours',
        successMetric: 'At least 5 meaningful buyer conversations or trial activations.',
        evidenceBasis: 'Hypothesis tailored to primary goal and lean budget.',
        status: 'not_started',
      },
      {
        id: 'w3-builder',
        week: 3,
        weekTheme: 'Analyse & Refine',
        whatToDo: 'Review where trial users or leads drop off and eliminate the biggest single friction step.',
        whyItMatters:
          'Fixing activation leaks multiplies the return on every acquisition effort.',
        howToExecute:
          'Message the last 5 inactive signups asking one honest question: what got in the way?',
        estimatedEffort: '2 hours',
        successMetric: '1 high-impact activation fix shipped based on direct user feedback.',
        evidenceBasis: 'Requires live user behavior check in Week 3.',
        status: 'not_started',
      },
      {
        id: 'w4-builder',
        week: 4,
        weekTheme: 'Scale, Adjust, or Abandon',
        whatToDo: 'Lock in the winning acquisition channel + messaging loop and drop low-signal busywork.',
        whyItMatters:
          'Consistency on one proven growth loop beats spreading thin across five untested tactics.',
        howToExecute:
          'Document your best-performing hook, repeat it weekly, and track conversion in Jammie HQ.',
        estimatedEffort: '2 hours',
        successMetric: 'Repeatable weekly customer acquisition cadence established.',
        evidenceBasis: 'Consolidation of Weeks 1–3 learnings.',
        status: 'not_started',
      },
    ],
  };
}

export function buildDraftCompetitorIntel(profile: FounderProfile): CompetitorDeepIntel {
  const now = new Date().toISOString();
  const market = profile.location?.cityRegion || profile.geography || 'your market';
  return {
    strongerThanYou: [
      {
        area: 'Default Habit & Zero Friction',
        summary: 'Buyers already know their current DIY workaround or neighborhood habit without learning anything new.',
        evidence: 'Baseline consumer inertia observed across early-stage categories.',
        tag: 'hypothesis',
      },
    ],
    youStrongerThanThem: [
      {
        area: 'Focused Outcome Design',
        summary: `Your offer is purpose-built for ${profile.targetCustomer} instead of forcing manual workarounds.`,
        evidence: 'Derived from founder positioning statement.',
        tag: 'hypothesis',
      },
    ],
    whatMakesThemSpecial: [
      {
        area: 'Zero Onboarding Cost',
        summary: `In ${market}, spreadsheets, referrals, or status-quo defaults require zero new trust or signup.`,
        tag: 'hypothesis',
      },
    ],
    whatYouCanLearn: [
      {
        what: 'Show time-to-value in the first 30 seconds',
        why: 'Buyers abandon new offers when switching feels harder than keeping their old habit.',
        evidence: 'Observed conversion friction in early-stage category launches (hypothesis).',
        how: `Run 5 quick interviews with ${profile.targetCustomer} comparing your pitch against what they did yesterday.`,
        metric: 'At least 3/5 buyers name one concrete improvement over their current habit.',
        effort: '2 hours',
      },
    ],
    financialIntelligence: {
      availability: 'unavailable',
      summary:
        'Live financial intelligence is unavailable in Founder-Drafted mode and no external numbers were invented.',
      confidence: 'low',
      limitationNote:
        'Connect live Gemini search and retry investigation to check whether public filings, pricing tiers, or reputable press benchmarks exist.',
      sources: [],
    },
    generatedAt: now,
    isEnriched: false,
    sources: [],
  };
}

export function buildFounderDraftBundle(profile: FounderProfile): {
  teaser: InstantTeaser;
  modules: ResearchModuleResult[];
  reveals: RevealData;
} {
  const now = new Date().toISOString();
  const siteSummary = profile.extractedSite
    ? `${profile.extractedSite.title}${profile.extractedSite.description ? ` — ${profile.extractedSite.description}` : ''}`
    : null;
  const marketLabel = profile.location?.cityRegion || profile.geography;

  const sources = profile.extractedSite
    ? [
        {
          sourceName: profile.extractedSite.title || 'Founder Website',
          sourceUrl: profile.extractedSite.url,
          accessedAt: profile.extractedSite.fetchedAt,
        },
      ]
    : [];

  const teaser: InstantTeaser = {
    classification: `${profile.stage.toUpperCase()} · Founder Workspace`,
    marketCategory: profile.industry || 'Emerging / Custom Category',
    initialAlternatives: [
      'Manual spreadsheets / DIY workarounds (status quo)',
      'Additional live alternatives available upon refresh',
    ],
    promisingArea: `Sharpening differentiation for ${profile.targetCustomer} around "${profile.primaryGoal}".`,
    teaserHeadline: 'Your reveal is ready with founder input and available signals.',
    teaserInsight: siteSummary
      ? `Built from your story and public website signal (${siteSummary}). No competitor claims or market numbers were invented.`
      : 'Built strictly from your founder story without inventing competitor facts or market metrics. You can refresh live signals anytime.',
    tag: profile.extractedSite ? 'fact' : 'hypothesis',
    confidence: profile.extractedSite ? 'medium' : 'low',
    sourceName: profile.extractedSite?.title,
    sourceUrl: profile.extractedSite?.url,
    accessedAt: now,
    limitationNote:
      'Live web research took a break; external competitor data stays unlabeled until you refresh live research.',
  };

  const modules: ResearchModuleResult[] = RESEARCH_MODULE_DEFINITIONS.map((def) => ({
    id: def.id,
    title: def.title,
    status: 'limited',
    summary:
      def.id === 'company_xray' && siteSummary
        ? `Website signal + founder input: ${siteSummary}`
        : 'Prepared from founder input and structured AI hypotheses while live research took a break.',
    claims: [
      {
        claim:
          def.id === 'company_xray'
            ? `Founder input: ${profile.businessDescription}`
            : `AI hypothesis for ${def.title.toLowerCase()} in ${marketLabel}.`,
        tag: def.id === 'company_xray' ? 'fact' : 'hypothesis',
        confidence: def.id === 'company_xray' ? 'medium' : 'low',
        sourceName: profile.extractedSite?.title,
        sourceUrl: profile.extractedSite?.url,
        accessedAt: now,
        limitationNote: 'Built without external search numbers; refresh live research anytime.',
      },
    ],
    sources: def.id === 'company_xray' ? sources : [],
    limitationNote: 'Built from founder input & AI hypotheses — refresh live research anytime.',
    updatedAt: now,
  }));

  const reveals: RevealData = {
    mirror: {
      whatYouOffer: profile.businessDescription,
      whoYouServe: profile.targetCustomer,
      coreProblemSolved: profile.primaryGoal,
      positioningSummary: siteSummary
        ? `Public site reads: "${siteSummary}". Positioned for ${profile.targetCustomer} in ${marketLabel}.`
        : `Positioned for ${profile.targetCustomer} in ${marketLabel} focused on ${profile.primaryGoal}.`,
      keyDifferentiation:
        'Unverified externally — requires live competitor comparison once search grounding runs.',
      confidence: profile.extractedSite ? 'medium' : 'low',
      tag: profile.extractedSite ? 'fact' : 'hypothesis',
      unknownsNote:
        'Live competitor contrast and outside buyer perception were not fetched in Founder-Drafted mode.',
    },
    competitors: [
      {
        id: 'comp-status-quo',
        name: 'Status-quo manual workaround',
        category: 'status_quo',
        relevanceReason:
          'Every product competes first with doing nothing, spreadsheets, or existing habits.',
        positioning: 'Zero switching cost, familiar, but slow and error-prone.',
        strengths: 'Already adopted by target buyers; requires no new onboarding.',
        gaps: 'Fails to solve the deeper pain point described by the founder.',
        cityRegion: marketLabel,
        coordinateSource: 'estimated_zone',
        tag: 'hypothesis',
        confidence: 'low',
        limitationNote:
          'Named local competitors were not invented because live Google Search grounding is offline. Click Retry Investigation when connected.',
        deepIntel: buildDraftCompetitorIntel(profile),
      },
    ],
    customer: {
      likelySegments: [profile.targetCustomer],
      buyingDrivers: [
        `Progress toward: ${profile.primaryGoal}`,
        'Clear proof of outcome before committing time or budget',
      ],
      purchaseObjections: [
        'Switching effort from current habit or status-quo tool',
        'Unclear ROI or trust signal on first visit',
      ],
      observedSignals: profile.extractedSite
        ? [
            {
              claim: `Public site headline observed: "${profile.extractedSite.h1 || profile.extractedSite.title}"`,
              tag: 'fact',
              confidence: 'medium',
              sourceName: profile.extractedSite.title,
              sourceUrl: profile.extractedSite.url,
              accessedAt: profile.extractedSite.fetchedAt,
            },
          ]
        : [],
      inferredPatterns: [
        `Buyers in ${marketLabel} typically compare new offers against what they already use today before booking or buying.`,
      ],
      unmetNeeds: [
        'Verified customer voice signals from live reviews/forums require live search grounding.',
      ],
      unknownsNote:
        'No external customer reviews or discussion threads were fetched in Founder-Drafted mode.',
    },
    blindSpot: {
      title: 'Clarity vs Insider Assumption Gap',
      category: 'positioning_gap',
      explanation: `Without external proof and contrast against what ${profile.targetCustomer} already uses, visitors often bounce before grasping why your offer matters right now.`,
      evidenceSummary:
        'Based solely on founder intake; external market validation is pending live research.',
      tag: 'hypothesis',
      confidence: 'low',
      sources,
      explicitUnknowns:
        'Actual competitor positioning, pricing benchmarks, and live customer sentiment have not been researched yet.',
    },
    opportunities: [
      {
        id: 'opp-draft-1',
        title: '15-Second Outsider Clarity Test',
        description: `Put your exact promise in front of 5 ${profile.targetCustomer} buyers and record what they think you do vs what they currently use.`,
        supportingEvidence: 'Derived from founder intake; zero external search metrics assumed.',
        whyItMatters: 'Eliminates messaging blind spots before spending money on channels.',
        targetCustomer: profile.targetCustomer,
        suggestedExperiment:
          'Show your homepage or 2-sentence pitch for 10 seconds, hide it, and ask them to repeat the value and price expectation.',
        estimatedEffort: '2 hours',
        estimatedCost: '$0',
        successMetric: '4/5 prospects accurately explain who it helps and ask a follow-up question.',
        confidence: 'medium',
        tag: 'hypothesis',
        assumptions: 'Assumes you can reach 5 target buyers directly this week.',
        sources,
        status: 'unreviewed',
      },
    ],
    growthPlan: buildStagePlanTemplate(profile),
  };

  reveals.market = resolveMarketReveal(profile, reveals);
  reveals.collab = resolveCollabReveal(profile, reveals);
  reveals.brandMove = resolveBrandMoveReveal(profile, reveals);

  return { teaser, modules, reveals };
}

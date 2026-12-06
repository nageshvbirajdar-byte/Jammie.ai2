import {
  resolveBrandMoveReveal,
  resolveCollabReveal,
  resolveMarketReveal,
} from './spillModel.ts';
import type {
  BusinessArchetypeId,
  BusinessRealityCard,
  EvidenceTag,
  RealityCardTheme,
  RevealGateNumber,
  SpreadObstacleId,
  WorkspaceState,
} from '../types/jammie.ts';

export interface ObstacleDefinition {
  id: SpreadObstacleId;
  rawLabel: string;
  displayLabel: string;
  explanation: string;
  linkedSpill: RevealGateNumber;
}

export interface ArchetypeDefinition {
  id: BusinessArchetypeId;
  title: string;
  summary: string;
  badgeText: string;
}

export interface ArchetypeReason {
  spillId: RevealGateNumber;
  spillLabel: string;
  signal: string;
  tag: EvidenceTag;
}

export interface JarExperienceBundle {
  businessName: string;
  marketCategory: string;
  originalPromise: string;
  improvedPromise: string;
  obstacle: ObstacleDefinition;
  archetype: ArchetypeDefinition;
  hasEnoughEvidence: boolean;
  isHypothesis: boolean;
  evidenceTag: EvidenceTag;
  evidenceProfileLabel: string;
  whyReasons: ArchetypeReason[];
  truthLineCandidates: string[];
  sanitizedTruthLine: string;
  nextMove: string;
  visitedCount: number;
}

const OBSTACLE_LABELS: Record<SpreadObstacleId, { label: string; spill: RevealGateNumber }> = {
  too_vague: { label: 'TOO VAGUE', spill: 1 },
  no_trust_signal: { label: 'NO TRUST SIGNAL', spill: 1 },
  price_unclear: { label: 'PRICE FEELS UNCLEAR', spill: 2 },
  why_switch: { label: 'WHY SWITCH?', spill: 2 },
  hard_to_find: { label: 'HARD TO FIND', spill: 3 },
  too_many_options: { label: 'TOO MANY OPTIONS', spill: 3 },
  not_memorable: { label: 'NOT MEMORABLE YET', spill: 5 },
};

const ARCHETYPE_CATALOG: Record<
  BusinessArchetypeId,
  { title: string; summary: string }
> = {
  hidden_gem: {
    title: 'THE HIDDEN GEM',
    summary:
      'Your offer may solve a real problem, but customers need a clearer reason to notice it fast.',
  },
  local_legend: {
    title: 'THE LOCAL LEGEND',
    summary:
      'Your neighborhood roots and word-of-mouth potential could make you the go-to choice nearby.',
  },
  category_shaker: {
    title: 'THE CATEGORY SHAKER',
    summary:
      'You have a fresh angle that challenges how buyers usually solve this—now make the contrast unmistakable.',
  },
  trust_builder: {
    title: 'THE TRUST BUILDER',
    summary:
      'The core offer makes sense; adding clear proof and early customer signals will unlock faster yeses.',
  },
  quiet_powerhouse: {
    title: 'THE QUIET POWERHOUSE',
    summary:
      'You already have substance behind the offer, yet your visibility lags behind what you deliver.',
  },
  crowd_pleaser: {
    title: 'THE CROWD PLEASER',
    summary:
      'Demand is clearly there—sharpening one signature difference will stop buyers from comparing you on price.',
  },
  attention_thief: {
    title: 'THE ATTENTION THIEF',
    summary:
      'Your concept has real creative hook; pairing that spark with one direct conversion path will pay off.',
  },
  next_big_thing: {
    title: 'THE NEXT BIG THING',
    summary:
      'Your early promise has genuine upside—focused buyer tests will turn momentum into proof.',
  },
  comeback_story: {
    title: 'THE COMEBACK STORY',
    summary:
      'There is real value already built here; a sharper outside-in story will make buyers look twice.',
  },
};

function clampLine(raw: string, maxLen: number): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  if (cleaned.length <= maxLen) return cleaned;
  const cut = cleaned.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

function collectCorpus(workspace: WorkspaceState): string {
  const { profile, teaser, reveals } = workspace;
  const parts: string[] = [
    profile.businessDescription,
    profile.primaryGoal,
    profile.targetCustomer,
    profile.industry || '',
    profile.extractedSite?.title || '',
    profile.extractedSite?.h1 || '',
    profile.extractedSite?.description || '',
    teaser?.teaserHeadline || '',
    teaser?.teaserInsight || '',
  ];

  if (reveals) {
    parts.push(
      reveals.mirror.whatYouOffer,
      reveals.mirror.positioningSummary,
      reveals.mirror.keyDifferentiation,
      reveals.blindSpot.title,
      reveals.blindSpot.explanation,
      reveals.customer.purchaseObjections.join(' '),
      reveals.customer.unmetNeeds.join(' '),
      reveals.competitors.map((c) => `${c.positioning} ${c.gaps}`).join(' ')
    );
  }
  return parts.join(' ').toLowerCase();
}

export function evaluateWorkspaceEvidence(workspace: WorkspaceState): {
  hasEnoughEvidence: boolean;
  isHypothesis: boolean;
  evidenceTag: EvidenceTag;
  evidenceProfileLabel: string;
} {
  const completedModules = workspace.modules.filter(
    (m) => m.status === 'completed'
  ).length;
  const hasSiteSignal = Boolean(workspace.profile.extractedSite?.url);
  const hasObservedSignals = Boolean(
    workspace.reveals && workspace.reveals.customer.observedSignals.length > 0
  );
  const highOrMedMirror =
    workspace.reveals?.mirror.confidence === 'high' ||
    workspace.reveals?.mirror.confidence === 'medium';

  const hasEnoughEvidence =
    !workspace.isFounderDraftMode &&
    (completedModules >= 2 || hasSiteSignal || hasObservedSignals) &&
    Boolean(workspace.reveals) &&
    highOrMedMirror;

  const isHypothesis =
    !hasEnoughEvidence ||
    workspace.reveals?.blindSpot.tag === 'hypothesis' ||
    workspace.reveals?.mirror.tag === 'hypothesis';

  const evidenceTag: EvidenceTag = !hasEnoughEvidence
    ? 'hypothesis'
    : workspace.reveals?.blindSpot.tag === 'fact' && hasSiteSignal
      ? 'fact'
      : isHypothesis
        ? 'hypothesis'
        : 'estimate';

  const evidenceProfileLabel = hasEnoughEvidence
    ? 'JAMMIE INSIGHT PROFILE · BASED ON AVAILABLE BUSINESS SIGNALS'
    : 'EARLY SIGNAL · JAMMIE HYPOTHESIS · BASED ON AVAILABLE INPUTS';

  return {
    hasEnoughEvidence,
    isHypothesis,
    evidenceTag,
    evidenceProfileLabel,
  };
}

export function selectSpreadObstacle(
  workspace: WorkspaceState,
  hasEnoughEvidence: boolean
): ObstacleDefinition {
  const { profile, reveals } = workspace;
  const corpus = collectCorpus(workspace);

  const scores: Record<SpreadObstacleId, number> = {
    too_vague: 2, // Baseline mild weight since clarity is the primary 5-second hurdle
    no_trust_signal: 0,
    price_unclear: 0,
    why_switch: 0,
    hard_to_find: 0,
    too_many_options: 0,
    not_memorable: 0,
  };

  // 1. Positioning clarity rules
  if (reveals?.blindSpot.category === 'positioning_gap') scores.too_vague += 5;
  if (!profile.extractedSite?.h1 && !profile.websiteUrl) scores.too_vague += 2;
  if (profile.businessDescription.trim().length < 48) scores.too_vague += 3;
  if (/\b(vague|jargon|what you do|hard to understand|muddy headline)\b/.test(corpus)) {
    scores.too_vague += 4;
  }

  // 2. Trust / proof signal rules
  if (profile.stage === 'dreamer' && !profile.websiteUrl) scores.no_trust_signal += 3;
  if (reveals?.blindSpot.category === 'strategic_risk') scores.no_trust_signal += 2;
  if (/\b(trust|proof|review|credibil|testimonial|legit|risk|hesitat|skeptic|guarantee)\b/.test(corpus)) {
    scores.no_trust_signal += 5;
  }

  // 3. Pricing clarity rules
  if (/\b(price|pricing|cost|expensive|cheap|tier|fee|quote|worth|afford|subscription)\b/.test(corpus)) {
    scores.price_unclear += 6;
  }
  if (
    reveals?.customer.purchaseObjections.some((o) =>
      /\b(price|pricing|cost|tier|retainer|fee)\b/i.test(o)
    )
  ) {
    scores.price_unclear += 3;
  }

  // 4. Switching friction rules
  if ((reveals?.competitors.length ?? 0) >= 3) scores.why_switch += 2;
  if (reveals?.competitors.some((c) => c.category === 'status_quo')) {
    scores.why_switch += 2;
  }
  if (reveals?.blindSpot.category === 'competitor_weakness') scores.why_switch += 4;
  if (/\b(switch|status quo|spreadsheet|already use|habit|alternative|compare|different)\b/.test(corpus)) {
    scores.why_switch += 5;
  }

  // 5. Discoverability rules
  if (reveals?.blindSpot.category === 'distribution_mismatch') scores.hard_to_find += 5;
  if (profile.location && profile.location.operationModel !== 'online_only') {
    scores.hard_to_find += 1;
  }
  if (/\b(find|discover|traffic|visibility|local|search|seo|reach|channel|distribution)\b/.test(corpus)) {
    scores.hard_to_find += 5;
  }

  // 6. Too many options / focus rules
  if ((profile.selectedGoals?.length ?? 0) >= 3) scores.too_many_options += 3;
  if ((reveals?.customer.likelySegments.length ?? 0) >= 3) scores.too_many_options += 2;
  if (reveals?.blindSpot.category === 'underserved_segment') scores.too_many_options += 2;
  if (/\b(too many|broad|everyone|focus|niche|overwhelm|options|clutter)\b/.test(corpus)) {
    scores.too_many_options += 5;
  }

  // 7. Memorability / brand hook rules
  if (reveals?.brandMove) scores.not_memorable += 1;
  if (/\b(memorable|stand out|brand|generic|same|forget|attention|story|hook)\b/.test(corpus)) {
    scores.not_memorable += 5;
  }

  const priorityOrder: SpreadObstacleId[] = [
    'too_vague',
    'no_trust_signal',
    'why_switch',
    'price_unclear',
    'hard_to_find',
    'too_many_options',
    'not_memorable',
  ];

  let chosenId: SpreadObstacleId = 'too_vague';
  let bestScore = -1;
  for (const id of priorityOrder) {
    if (scores[id] > bestScore) {
      bestScore = scores[id];
      chosenId = id;
    }
  }

  const meta = OBSTACLE_LABELS[chosenId];
  const displayLabel = hasEnoughEvidence
    ? meta.label
    : `LIKELY FRICTION: ${meta.label}`;

  const explanationMap: Record<SpreadObstacleId, string> = {
    too_vague: 'First-time buyers may struggle to grasp the concrete payoff within 5 seconds.',
    no_trust_signal: 'Buyers want visible proof or low-risk reassurance before committing.',
    price_unclear: 'Unclear value-to-price framing slows down quick buyer decisions.',
    why_switch: 'Rivals and old habits feel safer unless your difference is immediate.',
    hard_to_find: 'Strong value is hidden behind weak local or channel visibility.',
    too_many_options: 'Trying to speak to everyone dilutes your sharpest wedge.',
    not_memorable: 'Your offer risks blending into category noise without one sticky hook.',
  };

  return {
    id: chosenId,
    rawLabel: meta.label,
    displayLabel,
    explanation: explanationMap[chosenId],
    linkedSpill: meta.spill,
  };
}

export function selectBusinessArchetype(
  workspace: WorkspaceState,
  obstacle: ObstacleDefinition
): ArchetypeDefinition {
  const { profile, reveals } = workspace;
  const corpus = collectCorpus(workspace);
  const isLocalModel =
    Boolean(profile.location) && profile.location?.operationModel !== 'online_only';

  const scores: Record<BusinessArchetypeId, number> = {
    hidden_gem: 2,
    local_legend: 0,
    category_shaker: 0,
    trust_builder: 0,
    quiet_powerhouse: 0,
    crowd_pleaser: 0,
    attention_thief: 0,
    next_big_thing: 0,
    comeback_story: 0,
  };

  if (obstacle.id === 'too_vague') scores.hidden_gem += 5;
  if (obstacle.id === 'no_trust_signal') scores.trust_builder += 6;
  if (obstacle.id === 'hard_to_find') {
    scores.quiet_powerhouse += 4;
    scores.hidden_gem += 3;
  }
  if (obstacle.id === 'why_switch' || obstacle.id === 'price_unclear') {
    scores.crowd_pleaser += 4;
    scores.category_shaker += 2;
  }
  if (obstacle.id === 'not_memorable') scores.attention_thief += 5;
  if (obstacle.id === 'too_many_options') scores.crowd_pleaser += 4;

  if (isLocalModel) {
    scores.local_legend += 4;
    if (/\b(neighborhood|local|community|studio|cafe|bakery|clinic|shop|city)\b/.test(corpus)) {
      scores.local_legend += 4;
    }
  }

  if (profile.stage === 'dreamer') {
    scores.next_big_thing += 5;
  } else if (profile.stage === 'builder') {
    scores.hidden_gem += 2;
    scores.quiet_powerhouse += 2;
  } else if (profile.stage === 'scaler') {
    scores.comeback_story += 4;
    scores.quiet_powerhouse += 3;
  }

  if (
    reveals?.blindSpot.category === 'market_shift' ||
    /\b(new|rethink|disrupt|first|unique|ai|automated|instant|unlike)\b/.test(corpus)
  ) {
    scores.category_shaker += 4;
  }

  if (/\b(reposition|rebrand|refresh|revive|pivot|stall|plateau|churn)\b/.test(corpus)) {
    scores.comeback_story += 5;
  }

  const order: BusinessArchetypeId[] = [
    'hidden_gem',
    'local_legend',
    'trust_builder',
    'category_shaker',
    'quiet_powerhouse',
    'crowd_pleaser',
    'attention_thief',
    'next_big_thing',
    'comeback_story',
  ];

  let bestId: BusinessArchetypeId = 'hidden_gem';
  let bestScore = -1;
  for (const id of order) {
    if (scores[id] > bestScore) {
      bestScore = scores[id];
      bestId = id;
    }
  }

  const entry = ARCHETYPE_CATALOG[bestId];
  return {
    id: bestId,
    title: entry.title,
    summary: entry.summary,
    badgeText: entry.title.replace(/^THE\s+/i, ''),
  };
}

export function buildJarExperienceBundle(
  workspace: WorkspaceState,
  visitedGates: RevealGateNumber[] = []
): JarExperienceBundle {
  const { profile, teaser, reveals } = workspace;
  const {
    hasEnoughEvidence,
    isHypothesis,
    evidenceTag,
    evidenceProfileLabel,
  } = evaluateWorkspaceEvidence(workspace);

  const obstacle = selectSpreadObstacle(workspace, hasEnoughEvidence);
  const archetype = selectBusinessArchetype(workspace, obstacle);

  const businessName =
    profile.businessName?.trim() ||
    profile.extractedSite?.title?.split(/[—|\-·]/)[0]?.trim() ||
    'Your Business';

  const marketCategory =
    teaser?.marketCategory || profile.industry || 'Modern Market';

  // Toast promise: concise founder promise rendered in jam lettering across the toast
  const rawPromise =
    profile.extractedSite?.h1 ||
    reveals?.mirror.whatYouOffer ||
    profile.businessDescription;
  const originalPromise = clampLine(rawPromise, 68).toUpperCase();

  const resolvedBrand = reveals
    ? resolveBrandMoveReveal(profile, reveals)
    : null;
  const resolvedMarket = reveals
    ? resolveMarketReveal(profile, reveals)
    : null;
  const resolvedCollab = reveals
    ? resolveCollabReveal(profile, reveals)
    : null;

  const improvedRaw =
    resolvedBrand?.taglineOptions[0] ||
    reveals?.mirror.keyDifferentiation ||
    `${profile.targetCustomer}: clearer value in 5 seconds`;
  const improvedPromise = clampLine(improvedRaw, 72).toUpperCase();

  // Explainable Spill-linked reasons for "Why this label?"
  const whyReasons: ArchetypeReason[] = [
    {
      spillId: 1,
      spillLabel: 'Spill 01 · The Mirror',
      signal: reveals
        ? `Outside positioning reads as "${clampLine(reveals.mirror.positioningSummary, 110)}" (lead edge: ${clampLine(reveals.mirror.keyDifferentiation, 70)}).`
        : `Founder brief targets ${profile.targetCustomer} with "${clampLine(profile.businessDescription, 90)}".`,
      tag: reveals?.mirror.tag ?? 'hypothesis',
    },
    {
      spillId: 2,
      spillLabel: 'Spill 02 · The Rivals',
      signal:
        reveals && reveals.competitors.length > 0
          ? `${reveals.competitors.length} alternatives mapped (led by ${reveals.competitors[0].name}); key opening: ${clampLine(reveals.competitors[0].gaps, 95)}.`
          : `Standing out from status-quo habits around ${profile.geography} is the top conversion wedge.`,
      tag: reveals?.competitors[0]?.tag ?? 'hypothesis',
    },
    {
      spillId: obstacle.linkedSpill === 5 ? 5 : 3,
      spillLabel:
        obstacle.linkedSpill === 5
          ? 'Spill 05 · The Brand Move'
          : 'Spill 03 · The Market',
      signal:
        obstacle.linkedSpill === 5 && resolvedBrand
          ? clampLine(resolvedBrand.positioningLine, 120)
          : resolvedMarket
            ? clampLine(resolvedMarket.opportunityArea, 120)
            : `Market opportunity centered on ${profile.primaryGoal}.`,
      tag: isHypothesis ? 'hypothesis' : 'estimate',
    },
  ];

  // Three generated truth lines for "Make It Mine"
  const blindSpotText = reveals?.blindSpot.explanation
    ? clampLine(reveals.blindSpot.explanation, 96)
    : 'Your offer has real value, and buyers will respond faster once the first 5 seconds feel unmistakable.';
  const diffPhrase = reveals?.mirror.keyDifferentiation
    ? clampLine(reveals.mirror.keyDifferentiation, 64)
    : clampLine(profile.primaryGoal, 64);
  const marketAngle = resolvedMarket
    ? clampLine(resolvedMarket.demandTrendShift, 96)
    : `Buyers in ${profile.geography} pick the clearest option first.`;

  const truthLineCandidates: string[] = [
    blindSpotText,
    `Your offer is strong. Leading with "${diffPhrase}" makes the first five seconds click.`,
    `${archetype.summary} (${marketAngle})`.slice(0, 120),
  ];

  const sanitizedTruthLine = `Your offer is strong. Leading with "${diffPhrase}" sharpens your first impression without exposing internal notes.`;

  const rawNextMove =
    reveals?.growthPlan.tasks[0]?.whatToDo ||
    reveals?.opportunities[0]?.suggestedExperiment ||
    (resolvedCollab
      ? resolvedCollab.partners[0]?.firstCollabIdea
      : undefined) ||
    `Test "${improvedPromise.toLowerCase()}" as your primary headline with 5 ${profile.targetCustomer}.`;

  const nextMove = clampLine(rawNextMove, 118);

  return {
    businessName,
    marketCategory,
    originalPromise,
    improvedPromise,
    obstacle,
    archetype,
    hasEnoughEvidence,
    isHypothesis,
    evidenceTag,
    evidenceProfileLabel,
    whyReasons,
    truthLineCandidates,
    sanitizedTruthLine,
    nextMove,
    visitedCount: visitedGates.length,
  };
}

export interface BuildFinalCardOptions {
  generationId?: string;
  variantSeed?: number;
  cardTheme?: RealityCardTheme;
  hideBusinessName?: boolean;
  excludeSensitiveFindings?: boolean;
  customBusinessName?: string;
  truthIdx?: number;
  existingId?: string;
  existingCreatedAt?: string;
}

export function buildFinalRealityCard(
  bundle: JarExperienceBundle,
  workspace: WorkspaceState,
  options: BuildFinalCardOptions = {}
): BusinessRealityCard {
  const variantSeed = Math.max(0, Math.floor(options.variantSeed ?? 0));
  const hideBusinessName = Boolean(options.hideBusinessName);
  const excludeSensitiveFindings = Boolean(options.excludeSensitiveFindings);

  // Pick truth line deterministically from candidate bank using explicit truthIdx or variantSeed
  const candidateIdx =
    typeof options.truthIdx === 'number'
      ? Math.abs(options.truthIdx) % bundle.truthLineCandidates.length
      : variantSeed % bundle.truthLineCandidates.length;

  const truthLine = excludeSensitiveFindings
    ? bundle.sanitizedTruthLine
    : bundle.truthLineCandidates[candidateIdx] || bundle.truthLineCandidates[0];

  // Clean obstacle stamp text ("TOO VAGUE", "NO TRUST SIGNAL", etc.)
  const cleanObstacle = bundle.obstacle.rawLabel;

  // Pick next move cleanly; allow alternate actionable angle only on explicit variantSeed > 0
  const altTask =
    variantSeed > 0 && workspace.reveals?.growthPlan.tasks.length
      ? workspace.reveals.growthPlan.tasks[
          variantSeed % workspace.reveals.growthPlan.tasks.length
        ]?.whatToDo
      : undefined;
  const resolvedNextMove = altTask
    ? clampLine(altTask, 118)
    : bundle.nextMove;

  // Strictly one compact trust label matching prototype specification
  const compactTrustLabel = bundle.hasEnoughEvidence
    ? 'Live research supported'
    : 'Founder input + AI hypothesis';

  const cardTheme: RealityCardTheme = options.cardTheme ?? 'cream';
  const generationId =
    options.generationId ||
    `gen_${workspace.workspaceId}_v${variantSeed}`;

  return {
    id: options.existingId || `label-${workspace.workspaceId}-v${variantSeed}`,
    createdAt: options.existingCreatedAt || new Date().toISOString(),
    generationId,
    variantSeed,
    displayLabel: hideBusinessName
      ? 'AN INDEPENDENT FOUNDER'
      : options.customBusinessName?.trim() || bundle.businessName,
    hideBusinessName,
    excludeSensitiveFindings,
    marketCategory: bundle.marketCategory,
    stage: workspace.profile.stage,
    positioningSnapshot: bundle.improvedPromise,
    featuredDiscoveryTitle: `${bundle.archetype.title} · ${cleanObstacle}`,
    featuredDiscoveryText: truthLine,
    nextMoveHeadline: resolvedNextMove,
    evidenceTag: bundle.evidenceTag,
    isUnverifiedDraft: !bundle.hasEnoughEvidence || workspace.isFounderDraftMode,
    cardTheme,
    wittyHeadline: `Saved my spread from: ${cleanObstacle}`,
    archetypeId: bundle.archetype.id,
    archetypeTitle: bundle.archetype.title,
    archetypeSummary: bundle.archetype.summary,
    obstacleId: bundle.obstacle.id,
    obstacleLabel: cleanObstacle,
    truthLine,
    nextMove: resolvedNextMove,
    evidenceBadgeText: compactTrustLabel,
  };
}


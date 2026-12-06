export type FounderStage = 'dreamer' | 'builder' | 'scaler';

export type EvidenceTag = 'fact' | 'estimate' | 'hypothesis';

export type EvidenceOrigin =
  | 'founder_input'
  | 'website_signal'
  | 'live_research'
  | 'ai_hypothesis';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export type OperationModel =
  | 'single_location'
  | 'multi_location'
  | 'service_area'
  | 'online_only';

export type FinancialAvailability =
  | 'verified_public'
  | 'directional_estimate'
  | 'unavailable';

export interface EvidenceSource {
  sourceName: string;
  sourceUrl: string;
  accessedAt?: string;
}

export interface DetectedSiteLocation {
  operationModelGuess: OperationModel | 'unknown';
  confidence: ConfidenceLevel;
  primaryAddress?: string;
  cityRegion?: string;
  country?: string;
  serviceAreas: string[];
  branches: string[];
  coordinates: { lat: number; lng: number } | null;
  detectionNote: string;
}

export interface ExtractedSiteSummary {
  url: string;
  title: string;
  description: string;
  h1: string;
  textSummary: string;
  fetchedAt: string;
  detectedLocation?: DetectedSiteLocation | null;
}

export type ExtractedSiteInfo = ExtractedSiteSummary;

export interface BranchLocation {
  label: string;
  address?: string;
  lat?: number;
  lng?: number;
}

export type LocationBranch = BranchLocation;

export type ToasterDetectiveState =
  | 'idle'
  | 'welcoming'
  | 'listening'
  | 'thinking'
  | 'investigating'
  | 'encouraging'
  | 'discovering'
  | 'celebrating';

export interface ConfirmedLocation {
  operationModel: OperationModel;
  formattedAddress?: string;
  cityRegion: string;
  country?: string;
  lat?: number;
  lng?: number;
  serviceAreas?: string[];
  branches?: BranchLocation[];
  confirmedByFounder: boolean;
  detectedFromUrl: boolean;
  detectionConfidence?: ConfidenceLevel;
}

export interface FounderProfile {
  businessDescription: string;
  stage: FounderStage;
  targetCustomer: string;
  geography: string;
  primaryGoal: string;
  selectedGoals?: string[];
  websiteUrl?: string;
  businessName?: string;
  industry?: string;
  budgetRange?: string;
  socialLinks?: string;
  extractedSite?: ExtractedSiteSummary | null;
  location?: ConfirmedLocation | null;
}

export interface InstantTeaser {
  classification: string;
  marketCategory: string;
  initialAlternatives: string[];
  promisingArea: string;
  teaserHeadline: string;
  teaserInsight: string;
  tag: EvidenceTag;
  confidence: ConfidenceLevel;
  sourceName?: string;
  sourceUrl?: string;
  accessedAt?: string;
  limitationNote?: string;
}

export interface ResearchClaim {
  claim: string;
  tag: EvidenceTag;
  confidence: ConfidenceLevel;
  sourceName?: string;
  sourceUrl?: string;
  accessedAt?: string;
  limitationNote?: string;
}

export type ResearchModuleId =
  | 'company_xray'
  | 'competitor_intelligence'
  | 'customer_intelligence'
  | 'market_signals'
  | 'brand_positioning'
  | 'marketing_distribution'
  | 'opportunity_radar';

export interface ResearchModuleResult {
  id: ResearchModuleId;
  title: string;
  status: 'pending' | 'running' | 'completed' | 'limited' | 'failed';
  summary: string;
  limitationNote?: string;
  errorMessage?: string;
  claims: ResearchClaim[];
  sources: EvidenceSource[];
  updatedAt: string;
}

export interface MirrorReveal {
  whatYouOffer: string;
  whoYouServe: string;
  coreProblemSolved: string;
  positioningSummary: string;
  keyDifferentiation: string;
  confidence: ConfidenceLevel;
  tag: EvidenceTag;
  unknownsNote?: string;
}

export interface CompetitorDimensionPoint {
  area: string;
  summary: string;
  evidence?: string;
  tag: EvidenceTag;
}

export interface CompetitorLesson {
  what: string;
  why: string;
  evidence: string;
  how: string;
  metric: string;
  effort?: string;
}

export type CompetitorLessonAction = CompetitorLesson;

export interface CompetitorFinancialIntel {
  availability: FinancialAvailability;
  summary: string;
  revenueNote?: string;
  marginNote?: string;
  pricingComparison?: string;
  unitEconomicsNote?: string;
  confidence: ConfidenceLevel;
  limitationNote: string;
  sources: EvidenceSource[];
}

export interface CompetitorDeepIntel {
  strongerThanYou: CompetitorDimensionPoint[];
  youStrongerThanThem: CompetitorDimensionPoint[];
  whatMakesThemSpecial: CompetitorDimensionPoint[];
  whatYouCanLearn: CompetitorLesson[];
  financialIntelligence: CompetitorFinancialIntel;
  generatedAt: string;
  isEnriched: boolean;
  sources: EvidenceSource[];
}

export interface CompetitorItem {
  id?: string;
  name: string;
  category: 'direct' | 'indirect' | 'status_quo';
  relevanceReason: string;
  positioning: string;
  strengths: string;
  gaps: string;
  publicPricing?: string;
  address?: string;
  cityRegion?: string;
  lat?: number;
  lng?: number;
  distanceKm?: number;
  coordinateSource?:
    | 'verified_place'
    | 'geocoded_city'
    | 'geocoded_address'
    | 'estimated_zone';
  isMultiBranch?: boolean;
  branchCountNote?: string;
  placeUri?: string;
  tag: EvidenceTag;
  confidence: ConfidenceLevel;
  sourceName?: string;
  sourceUrl?: string;
  accessedAt?: string;
  limitationNote?: string;
  deepIntel?: CompetitorDeepIntel;
}

export interface CustomerReveal {
  likelySegments: string[];
  buyingDrivers: string[];
  purchaseObjections: string[];
  observedSignals: ResearchClaim[];
  inferredPatterns: string[];
  unmetNeeds: string[];
  unknownsNote?: string;
}

export interface BlindSpotReveal {
  title: string;
  category:
    | 'positioning_gap'
    | 'underserved_segment'
    | 'distribution_mismatch'
    | 'competitor_weakness'
    | 'market_shift'
    | 'strategic_risk';
  explanation: string;
  evidenceSummary: string;
  tag: EvidenceTag;
  confidence: ConfidenceLevel;
  sources: EvidenceSource[];
  explicitUnknowns: string;
}

export interface MarketReveal {
  marketContext: string;
  demandTrendShift: string;
  opportunityArea: string;
  marketSizeStatus: 'verified_source' | 'directional_hypothesis' | 'unavailable';
  marketSizeNote: string;
  geography: string;
  dateLabel: string;
  assumptions: string;
  tag: EvidenceTag;
  confidence: ConfidenceLevel;
  sources: EvidenceSource[];
}

export interface CollabPartnerIdea {
  partnerType: string;
  whyItFits: string;
  firstCollabIdea: string;
  outreachAngle: string;
  tag: EvidenceTag;
}

export interface CollabReveal {
  summary: string;
  partners: CollabPartnerIdea[];
  assumptions: string;
  nonAgreementNote: string;
  tag: EvidenceTag;
  confidence: ConfidenceLevel;
  sources: EvidenceSource[];
}

export interface BrandMoveReveal {
  positioningLine: string;
  brandPersonality: string;
  campaignIdea: string;
  taglineOptions: string[];
  voiceToneNote: string;
  visualDirection: string;
  activationSteps: string[];
  tag: EvidenceTag;
  confidence: ConfidenceLevel;
}

export interface OpportunityItem {
  id: string;
  title: string;
  description: string;
  supportingEvidence: string;
  whyItMatters: string;
  targetCustomer: string;
  suggestedExperiment: string;
  estimatedEffort: string;
  estimatedCost: string;
  successMetric: string;
  confidence: ConfidenceLevel;
  tag: EvidenceTag;
  assumptions: string;
  sources: EvidenceSource[];
  status: 'unreviewed' | 'saved' | 'exploring' | 'dismissed';
}

export type RoadmapTaskStatus = 'not_started' | 'in_progress' | 'done' | 'blocked';

export interface GrowthPlanTask {
  id: string;
  week: 1 | 2 | 3 | 4;
  weekTheme: string;
  whatToDo: string;
  whyItMatters: string;
  howToExecute: string;
  estimatedEffort: string;
  successMetric: string;
  evidenceBasis: string;
  status: RoadmapTaskStatus;
}

export interface GrowthPlanData {
  planTitle: string;
  stageLabel: string;
  budgetFitNote: string;
  tasks: GrowthPlanTask[];
}

export interface RevealData {
  mirror: MirrorReveal;
  competitors: CompetitorItem[];
  customer: CustomerReveal;
  blindSpot: BlindSpotReveal;
  market?: MarketReveal;
  collab?: CollabReveal;
  brandMove?: BrandMoveReveal;
  opportunities: OpportunityItem[];
  growthPlan: GrowthPlanData;
}

export type RevealGateNumber = 1 | 2 | 3 | 4 | 5;
export type RevealGateView = 'overview' | RevealGateNumber;
export type SpillContextKey =
  | 'overview'
  | 'mirror'
  | 'rivals'
  | 'market'
  | 'collab'
  | 'brand_move'
  | 'hq';

export interface ResearchJobState {
  jobId: string;
  fingerprint: string;
  createdAt: string;
  updatedAt: string;
  quickStatus: 'running' | 'completed' | 'failed';
  deepStatus: 'queued' | 'running' | 'completed' | 'partial' | 'failed';
  teaser: InstantTeaser | null;
  modules: ResearchModuleResult[];
  reveals: RevealData | null;
  errorCode?: string;
  errorMessage?: string;
  canRetry: boolean;
  isFounderDraftMode?: boolean;
}

export type RealityCardTheme = 'strawberry' | 'espresso' | 'cream';

export type BusinessArchetypeId =
  | 'hidden_gem'
  | 'local_legend'
  | 'category_shaker'
  | 'trust_builder'
  | 'quiet_powerhouse'
  | 'crowd_pleaser'
  | 'attention_thief'
  | 'next_big_thing'
  | 'comeback_story';

export type SpreadObstacleId =
  | 'too_vague'
  | 'no_trust_signal'
  | 'price_unclear'
  | 'why_switch'
  | 'hard_to_find'
  | 'too_many_options'
  | 'not_memorable';

export interface BusinessRealityCard {
  id: string;
  displayLabel: string;
  hideBusinessName: boolean;
  excludeSensitiveFindings: boolean;
  stage: FounderStage;
  marketCategory: string;
  positioningSnapshot: string;
  featuredDiscoveryTitle: string;
  featuredDiscoveryText: string;
  nextMoveHeadline: string;
  wittyHeadline?: string;
  cardTheme?: RealityCardTheme;
  archetypeId?: BusinessArchetypeId;
  archetypeTitle?: string;
  archetypeSummary?: string;
  obstacleId?: SpreadObstacleId;
  obstacleLabel?: string;
  truthLine?: string;
  nextMove?: string;
  evidenceBadgeText?: string;
  evidenceTag: EvidenceTag;
  isUnverifiedDraft?: boolean;
  generationId?: string;
  variantSeed?: number;
  createdAt: string;
}

export interface ShareCardRecord {
  id: string;
  card: BusinessRealityCard;
  createdAt: string;
}

export interface AskJammieMessage {
  id: string;
  role: 'user' | 'jammie';
  text: string;
  sources?: EvidenceSource[];
  timestamp: string;
}

export interface WorkspaceState {
  workspaceId: string;
  founderName?: string;
  profile: FounderProfile;
  teaser: InstantTeaser | null;
  modules: ResearchModuleResult[];
  reveals: RevealData | null;
  lastJobId: string | null;
  isFounderDraftMode: boolean;
  researchNotice?: string | null;
  savedRealityCard: BusinessRealityCard | null;
  chatHistory: AskJammieMessage[];
  updatedAt: string;
}

export type JammieAnalyticsEventName =
  | 'onboarding_completed'
  | 'quick_discovery_completed'
  | 'deep_research_completed'
  | 'reveal_chapter_viewed'
  | 'opportunity_saved'
  | 'opportunity_dismissed'
  | 'roadmap_task_updated'
  | 'share_card_created'
  | 'shared_link_visited'
  | 'referral_reveal_completed'
  | 'ask_jammie_sent'
  | 'url_extracted'
  | 'location_confirmed'
  | 'competitor_inspected'
  | 'landscape_view_switched'
  | 'jar_experience_started'
  | 'jar_cracked'
  | 'jar_spread_saved'
  | 'jar_label_shared_published'
  | 'jar_label_downloaded';

export interface JammieAnalyticsPayload {
  eventName: JammieAnalyticsEventName;
  timestamp: string;
  ref: string | null;
  metadata?: Record<string, string | number | boolean>;
}

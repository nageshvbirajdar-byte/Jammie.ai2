export type FounderStage = 'dreamer' | 'builder' | 'scaler';

export type ToasterDetectiveState =
  | 'welcoming'
  | 'listening'
  | 'thinking'
  | 'investigating'
  | 'discovering'
  | 'celebrating'
  | 'encouraging';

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

export interface EvidenceSource {
  sourceName: string;
  sourceUrl?: string;
  accessedAt: string;
}

export interface EvidenceClaim {
  claim: string;
  tag: EvidenceTag;
  confidence: ConfidenceLevel;
  sourceName?: string;
  sourceUrl?: string;
  accessedAt?: string;
  limitationNote?: string;
}

export interface DetectedSiteLocation {
  operationModelGuess: OperationModel | 'unknown';
  confidence: ConfidenceLevel;
  primaryAddress?: string;
  cityRegion?: string;
  country?: string;
  serviceAreas: string[];
  branches: string[];
  coordinates?: { lat: number; lng: number } | null;
  detectionNote: string;
}

export interface LocationBranch {
  label: string;
  address?: string;
  lat?: number;
  lng?: number;
}

export interface ConfirmedLocation {
  operationModel: OperationModel;
  formattedAddress?: string;
  cityRegion: string;
  country?: string;
  lat?: number;
  lng?: number;
  serviceAreas?: string[];
  branches?: LocationBranch[];
  confirmedByFounder: boolean;
  detectedFromUrl: boolean;
  detectionConfidence?: ConfidenceLevel;
}

export interface ExtractedSiteInfo {
  url: string;
  title: string;
  description: string;
  h1: string;
  textSummary: string;
  fetchedAt: string;
  detectedLocation?: DetectedSiteLocation | null;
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
  extractedSite?: ExtractedSiteInfo | null;
  location?: ConfirmedLocation | null;
}

export type ResearchModuleId =
  | 'company_xray'
  | 'competitor_intelligence'
  | 'customer_intelligence'
  | 'market_signals'
  | 'brand_positioning'
  | 'marketing_distribution'
  | 'opportunity_radar';

export type ModuleExecutionStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'limited'
  | 'failed';

export interface ResearchModuleResult {
  id: ResearchModuleId;
  title: string;
  status: ModuleExecutionStatus;
  summary: string;
  claims: EvidenceClaim[];
  sources: EvidenceSource[];
  limitationNote?: string;
  updatedAt: string;
  errorMessage?: string;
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
  accessedAt: string;
  limitationNote?: string;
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

export interface CompetitorLessonAction {
  what: string;
  why: string;
  evidence: string;
  how: string;
  metric: string;
  effort?: string;
}

export interface CompetitorFinancialIntel {
  availability: 'verified_public' | 'directional_estimate' | 'unavailable';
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
  whatYouCanLearn: CompetitorLessonAction[];
  financialIntelligence: CompetitorFinancialIntel;
  generatedAt: string;
  isEnriched?: boolean;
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
  tag: EvidenceTag;
  confidence: ConfidenceLevel;
  sourceName?: string;
  sourceUrl?: string;
  accessedAt?: string;
  limitationNote?: string;
  address?: string;
  cityRegion?: string;
  lat?: number;
  lng?: number;
  coordinateSource?: 'verified_place' | 'geocoded_address' | 'estimated_zone';
  distanceKm?: number;
  isMultiBranch?: boolean;
  branchCountNote?: string;
  placeUri?: string;
  deepIntel?: CompetitorDeepIntel;
}

export interface CustomerReveal {
  likelySegments: string[];
  buyingDrivers: string[];
  purchaseObjections: string[];
  observedSignals: EvidenceClaim[];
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

export interface RoadmapTask {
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
  tasks: RoadmapTask[];
}

export interface RevealData {
  mirror: MirrorReveal;
  competitors: CompetitorItem[];
  customer: CustomerReveal;
  blindSpot: BlindSpotReveal;
  opportunities: OpportunityItem[];
  growthPlan: GrowthPlanData;
}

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
  errorCode?: 'MISSING_API_KEY' | 'UPSTREAM_ERROR' | 'TIMEOUT' | 'INVALID_INPUT';
  errorMessage?: string;
  canRetry: boolean;
  isFounderDraftMode?: boolean;
}

export type RevealGateNumber = 1 | 2 | 3 | 4 | 5;
export type RevealGateView = 'overview' | RevealGateNumber;
export type RealityCardTheme = 'strawberry' | 'espresso' | 'cream';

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
  evidenceTag: EvidenceTag;
  wittyHeadline?: string;
  cardTheme?: RealityCardTheme;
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
  timestamp: string;
  sources?: EvidenceSource[];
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
  | 'landscape_view_switched';

export interface JammieAnalyticsPayload {
  eventName: JammieAnalyticsEventName;
  timestamp: string;
  ref?: string | null;
  metadata?: Record<string, string | number | boolean>;
}

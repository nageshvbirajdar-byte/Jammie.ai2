import { useEffect, useState } from 'react';
import {
  Bookmark,
  Briefcase,
  CalendarCheck,
  Check,
  Copy,
  ExternalLink,
  Handshake,
  MessageCircle,
  Radar,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { LIVE_RESEARCH_FALLBACK_NOTICE } from '../lib/researchClient.ts';
import { copyToClipboard, sanitizeExternalHref } from '../lib/share.ts';
import { FIVE_SPILLS_META, resolveCollabReveal } from '../lib/spillModel.ts';
import type {
  BusinessRealityCard as BusinessRealityCardType,
  CompetitorDeepIntel,
  CompetitorItem,
  ConfirmedLocation,
  FounderProfile,
  OpportunityItem,
  RevealGateView,
  RoadmapTaskStatus,
  WorkspaceState,
} from '../types/jammie.ts';
import { BusinessRealityCard } from './BusinessRealityCard.tsx';
import { GrowthPlanView } from './GrowthPlanView.tsx';
import { LocationPickerMap } from './LocationPickerMap.tsx';
import { OriginBadge } from './gates/GateHelpers.tsx';
import { RivalSelectorArena } from './gates/RivalSelectorArena.tsx';

export type HQTabId = 'business' | 'opportunities' | 'plan' | 'watch';

interface JammieHQProps {
  workspace: WorkspaceState;
  activeTab: HQTabId;
  revealGate?: RevealGateView;
  initialShowCard?: boolean;
  onChangeTab: (tab: HQTabId) => void;
  onUpdateProfile: (profile: FounderProfile) => void;
  onUpdateOpportunityStatus: (
    oppId: string,
    status: OpportunityItem['status']
  ) => void;
  onEnrichCompetitor: (competitorId: string, deepIntel: CompetitorDeepIntel) => void;
  onUpdateTaskStatus: (taskId: string, status: RoadmapTaskStatus) => void;
  onSaveRealityCard: (card: BusinessRealityCardType) => void;
  onOpenAskDrawer: (prefillPrompt?: string) => void;
  onRerunResearch: () => void;
  onResetWorkspace: () => void;
  onOpenReveal: () => void;
  onOpenJar: () => void;
}

export function JammieHQ({
  workspace,
  activeTab,
  revealGate = 'overview',
  initialShowCard,
  onChangeTab,
  onUpdateProfile,
  onUpdateOpportunityStatus,
  onEnrichCompetitor,
  onUpdateTaskStatus,
  onSaveRealityCard,
  onOpenAskDrawer,
  onRerunResearch,
  onResetWorkspace,
  onOpenReveal,
  onOpenJar,
}: JammieHQProps) {
  const [showCardStudio, setShowCardStudio] = useState(Boolean(initialShowCard));

  const [editName, setEditName] = useState(workspace.profile.businessName ?? '');
  const [editDesc, setEditDesc] = useState(workspace.profile.businessDescription);
  const [editGoal, setEditGoal] = useState(workspace.profile.primaryGoal);
  const [editGeography, setEditGeography] = useState(workspace.profile.geography);
  const [editLocation, setEditLocation] = useState<ConfirmedLocation | null>(
    workspace.profile.location ?? null
  );
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [partnerFilter, setPartnerFilter] = useState<'all' | 'online' | 'local'>('all');
  const [copiedPartnerIdx, setCopiedPartnerIdx] = useState<number | null>(null);

  // Sync form fields strictly to the active business workspace
  useEffect(() => {
    setEditName(workspace.profile.businessName ?? '');
    setEditDesc(workspace.profile.businessDescription);
    setEditGoal(workspace.profile.primaryGoal);
    setEditGeography(workspace.profile.geography);
    setEditLocation(workspace.profile.location ?? null);
    setShowLocationPicker(false);
    setSavedNotice(false);
  }, [
    workspace.workspaceId,
    workspace.profile.businessName,
    workspace.profile.businessDescription,
    workspace.profile.primaryGoal,
    workspace.profile.geography,
    workspace.profile.location,
  ]);

  useEffect(() => {
    if (initialShowCard) {
      setShowCardStudio(true);
    }
  }, [initialShowCard]);

  const tabs: Array<{ id: HQTabId; label: string; icon: typeof Briefcase }> = [
    { id: 'business', label: 'My Business', icon: Briefcase },
    { id: 'opportunities', label: 'Opportunities & Collabs', icon: Bookmark },
    { id: 'plan', label: '30-Day Plan', icon: CalendarCheck },
    { id: 'watch', label: 'Market Watch', icon: Radar },
  ];

  const reveals = workspace.reveals;
  const resolvedCollab = reveals
    ? resolveCollabReveal(workspace.profile, reveals)
    : null;
  const activeSpillMeta =
    revealGate === 'overview'
      ? null
      : FIVE_SPILLS_META.find((s) => s.id === revealGate);
  const backButtonLabel = activeSpillMeta
    ? `Back to Spill 0${activeSpillMeta.id} · ${activeSpillMeta.shortTitle}`
    : 'Back to Five Spills';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* HQ Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="font-mono text-xs font-bold text-[#FF8FA3] uppercase">
            Jammie HQ · Active Business Workspace
          </div>
          <h1 className="font-display text-4xl font-black uppercase text-[#FFF4E2]">
            {workspace.profile.businessName || 'Your Growth Companion Hub'}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onOpenReveal}
            className="jammie-btn-dark px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
          >
            {backButtonLabel}
          </button>
          <button
            type="button"
            onClick={() => onOpenAskDrawer()}
            className="jammie-btn-secondary px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5 text-[#D7192F]" aria-hidden="true" />
            <span>Ask Jammie</span>
          </button>
          <button
            type="button"
            onClick={onOpenJar}
            className="jammie-btn-primary px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            CRACK MY BUSINESS JAR →
          </button>
        </div>
      </div>

      {/* Non-intrusive Business Label banner inside My HQ */}
      <div className="rounded-2xl border border-[#3F2D28] bg-[#160D0C] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs sm:text-sm font-semibold text-[#FFF4E2]">
            {workspace.savedRealityCard?.archetypeTitle
              ? `Saved Label: ${workspace.savedRealityCard.archetypeTitle}`
              : 'Turn your business insight into a shareable Jammie label.'}
          </p>
          <p className="text-xs text-[#CDBAB0]">
            {workspace.savedRealityCard?.archetypeTitle
              ? 'Crack the jar again anytime as you explore more spills, or customize your saved card.'
              : 'No need to finish all five spills first — generates from your current workspace signals.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {workspace.savedRealityCard && (
            <button
              type="button"
              onClick={() => setShowCardStudio((v) => !v)}
              className="px-3.5 py-2 rounded-xl border border-[#4D3832] bg-[#281B18] text-xs font-bold text-[#FFF4E2] hover:border-[#FF8FA3] cursor-pointer"
            >
              {showCardStudio ? 'Close Saved Card' : 'Edit Saved Card'}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenJar}
            className="jammie-btn-secondary px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            CRACK MY BUSINESS JAR →
          </button>
        </div>
      </div>

      {showCardStudio && reveals && (
        <div className="pb-4">
          <BusinessRealityCard
            profile={workspace.profile}
            reveals={reveals}
            marketCategory={
              workspace.teaser?.marketCategory ||
              workspace.profile.industry ||
              'Modern Market'
            }
            founderName={workspace.founderName}
            isFounderDraftMode={workspace.isFounderDraftMode}
            savedCard={workspace.savedRealityCard}
            onCardSaved={onSaveRealityCard}
          />
        </div>
      )}

      {/* HQ Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#3F2D28] pb-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-all ${
                active
                  ? 'bg-[#FFF4E2] text-[#1E1412] border-2 border-[#1E1412] shadow-[3px_3px_0px_#D7192F]'
                  : 'bg-[#281B18] text-[#D9C9BC] border border-[#3F2D28] hover:border-[#FF8FA3] hover:text-[#FFF4E2]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: My Business */}
      {activeTab === 'business' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 jammie-card-cream rounded-3xl p-6 sm:p-7 space-y-4">
            <h2 className="font-display text-3xl font-black uppercase text-[#1E1412]">
              Approved Business Snapshot
            </h2>

            <div className="space-y-3 text-sm">
              <div>
                <label
                  htmlFor="hq-name"
                  className="block font-mono text-xs font-bold uppercase text-[#6E5A4C] mb-1"
                >
                  Business Name
                </label>
                <input
                  id="hq-name"
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Optional business name"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#1E1412] bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="hq-desc"
                  className="block font-mono text-xs font-bold uppercase text-[#6E5A4C] mb-1"
                >
                  Description
                </label>
                <textarea
                  id="hq-desc"
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#1E1412] bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="hq-goal"
                  className="block font-mono text-xs font-bold uppercase text-[#6E5A4C] mb-1"
                >
                  Primary Goal
                </label>
                <input
                  id="hq-goal"
                  type="text"
                  value={editGoal}
                  onChange={(e) => setEditGoal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#1E1412] bg-white"
                />
              </div>

              <div className="pt-1 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs font-bold uppercase text-[#6E5A4C]">
                      Confirmed Market / Location
                    </div>
                    <div className="text-xs text-[#1E1412] font-medium">
                      {editLocation?.formattedAddress ||
                        editLocation?.cityRegion ||
                        editGeography}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowLocationPicker((v) => !v)}
                    className="px-3 py-1.5 rounded-lg border border-[#1E1412] bg-[#F4E7D2] hover:bg-[#FFF9F0] text-xs font-bold cursor-pointer"
                  >
                    {showLocationPicker ? 'Hide Map Picker' : 'Update Location'}
                  </button>
                </div>

                {showLocationPicker && (
                  <LocationPickerMap
                    value={editLocation}
                    detectedLocation={workspace.profile.extractedSite?.detectedLocation}
                    geographyFallback={editGeography}
                    onChange={(loc, city) => {
                      setEditLocation(loc);
                      if (city) setEditGeography(city);
                    }}
                  />
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  onUpdateProfile({
                    ...workspace.profile,
                    businessName: editName.trim() || undefined,
                    businessDescription:
                      editDesc.trim() || workspace.profile.businessDescription,
                    primaryGoal: editGoal.trim() || workspace.profile.primaryGoal,
                    geography: editGeography.trim() || workspace.profile.geography,
                    location: editLocation,
                  });
                  setSavedNotice(true);
                  window.setTimeout(() => setSavedNotice(false), 2000);
                }}
                className="jammie-btn-primary px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
              >
                {savedNotice ? 'Saved to HQ!' : 'Update Business Profile'}
              </button>

              <button
                type="button"
                onClick={onResetWorkspace}
                className="text-xs font-semibold text-[#D7192F] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear & Delete My Data</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            {reveals && (
              <div className="jammie-card-dark rounded-3xl p-6 space-y-3">
                <div className="font-mono text-xs font-bold text-[#F5A54A] uppercase">
                  Core Blind Spot on File
                </div>
                <h3 className="font-display text-2xl font-black uppercase text-[#FFF4E2]">
                  {reveals.blindSpot.title}
                </h3>
                <p className="text-sm text-[#D9C9BC] leading-relaxed">
                  {reveals.blindSpot.explanation}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: My Opportunities & Partner Finder */}
      {activeTab === 'opportunities' && reveals && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {reveals.opportunities.map((opp) => (
              <div
                key={opp.id}
                className="jammie-card-cream rounded-3xl p-6 space-y-3"
              >
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="font-bold text-[#D7192F] uppercase">
                    {opp.status}
                  </span>
                  <span className="text-[#6E5A4C]">
                    {opp.estimatedEffort} · {opp.estimatedCost}
                  </span>
                </div>
                <h3 className="font-display text-2xl font-black uppercase text-[#1E1412]">
                  {opp.title}
                </h3>
                <p className="text-sm text-[#3D2E29]">{opp.description}</p>
                <p className="text-xs text-[#6E5A4C]">
                  <strong>Experiment:</strong> {opp.suggestedExperiment}
                </p>

                <div className="flex flex-wrap gap-2 pt-2">
                  {(['saved', 'exploring', 'dismissed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateOpportunityStatus(opp.id, st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer border ${
                        opp.status === st
                          ? 'bg-[#D7192F] text-[#FFF4E2] border-[#1E1412]'
                          : 'bg-[#FFF9F0] text-[#1E1412] border-[#DFCBB1]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAskDrawer(
                        `Break down how I can test "${opp.title}" this week with step-by-step copy.`
                      )
                    }
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#F4E7D2] text-[#1E1412] border border-[#1E1412] cursor-pointer"
                  >
                    Ask Jammie
                  </button>
                </div>
              </div>
            ))}
          </div>

          {resolvedCollab && (
            <div className="jammie-card-dark rounded-3xl p-6 sm:p-7 space-y-5">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold text-[#FF8FA3] uppercase inline-flex items-center gap-1.5">
                    <Handshake className="w-4 h-4" aria-hidden="true" />
                    <span>Partner Finder · From Spill 04 (The Collab)</span>
                  </div>
                  <h2 className="font-display text-3xl font-black uppercase text-[#FFF4E2]">
                    Collaboration Archetypes to Explore
                  </h2>
                  <p className="text-xs text-[#D9C9BC] max-w-2xl">
                    {resolvedCollab.nonAgreementNote}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', 'All Angles'],
                      ['local', 'Local & Community'],
                      ['online', 'Online & Creators'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPartnerFilter(id)}
                      className={`px-3 py-1.5 rounded-full font-mono text-[11px] font-bold uppercase cursor-pointer border transition-colors ${
                        partnerFilter === id
                          ? 'bg-[#FFF4E2] text-[#1E1412] border-[#1E1412]'
                          : 'bg-[#160D0C] text-[#D9C9BC] border-[#3F2D28] hover:border-[#FF8FA3]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {resolvedCollab.partners
                  .filter((p) => {
                    if (partnerFilter === 'all') return true;
                    const text = `${p.partnerType} ${p.firstCollabIdea}`.toLowerCase();
                    const looksOnline =
                      /creator|newsletter|podcast|digital|online|subscriber/.test(text);
                    return partnerFilter === 'online' ? looksOnline : !looksOnline;
                  })
                  .map((partner, idx) => (
                    <div
                      key={partner.partnerType}
                      className="rounded-2xl border-2 border-[#1E1412] bg-[#FFF4E2] text-[#1E1412] p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase">
                          <span className="text-[#D7192F]">Partner 0{idx + 1}</span>
                          <OriginBadge
                            origin={
                              partner.tag === 'hypothesis'
                                ? 'ai_hypothesis'
                                : 'live_research'
                            }
                            compact
                          />
                        </div>
                        <h3 className="font-display text-2xl font-black uppercase leading-tight">
                          {partner.partnerType}
                        </h3>
                        <p className="text-xs text-[#3D2E29] leading-relaxed">
                          {partner.whyItFits}
                        </p>
                        <div className="rounded-xl bg-[#F4E7D2] border border-[#DFCBB1] p-3 text-xs space-y-1">
                          <div className="font-mono text-[10px] font-bold uppercase text-[#8E5718]">
                            First Collab Concept
                          </div>
                          <p className="font-medium text-[#1E1412]">
                            {partner.firstCollabIdea}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenAskDrawer(
                              `Write a short, friendly cold outreach message pitching "${partner.firstCollabIdea}" to "${partner.partnerType}". Keep it natural and honest.`
                            )
                          }
                          className="jammie-btn-primary px-3 py-2 rounded-xl text-[11px] font-extrabold cursor-pointer"
                        >
                          Draft Pitch
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void copyToClipboard(
                              `${partner.partnerType} — ${partner.firstCollabIdea}\nOutreach: ${partner.outreachAngle}`
                            );
                            setCopiedPartnerIdx(idx);
                            window.setTimeout(() => setCopiedPartnerIdx(null), 1800);
                          }}
                          className="jammie-btn-secondary px-3 py-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedPartnerIdx === idx ? (
                            <>
                              <Check className="w-3 h-3 text-[#1F7A3A]" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" aria-hidden="true" />
                              <span>Copy Angle</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: My Growth Plan */}
      {activeTab === 'plan' && reveals && (
        <GrowthPlanView
          plan={reveals.growthPlan}
          onUpdateTaskStatus={onUpdateTaskStatus}
          onOpenCard={onOpenJar}
        />
      )}

      {/* Tab 4: Market Watch */}
      {activeTab === 'watch' && (
        <div className="space-y-6">
          {!noticeDismissed && (workspace.researchNotice || workspace.isFounderDraftMode) && (
            <div className="rounded-xl border border-[#3F2D28] bg-[#160D0C] px-4 py-2.5 text-xs text-[#D9C9BC] flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-[#F5A54A] shrink-0"
                />
                <span>
                  {workspace.researchNotice || LIVE_RESEARCH_FALLBACK_NOTICE}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onRerunResearch}
                  className="font-mono text-xs font-bold text-[#F5A54A] hover:text-[#FFF4E2] underline underline-offset-4 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  <span>Retry live research</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNoticeDismissed(true)}
                  aria-label="Dismiss status note"
                  className="font-mono text-[11px] text-[#9D8C80] hover:text-[#FFF4E2] cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <div className="jammie-card-dark rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="font-mono text-xs font-bold text-[#FF8FA3] uppercase">
                Last Intelligence Run ·{' '}
                {new Date(workspace.updatedAt).toLocaleDateString()}
              </div>
              <h2 className="font-display text-3xl font-black uppercase text-[#FFF4E2] mt-1">
                Competitive Landscape & 7-Lens Monitor
              </h2>
            </div>
            <button
              type="button"
              onClick={onRerunResearch}
              className="jammie-btn-primary px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry live research</span>
            </button>
          </div>

          {reveals && reveals.competitors.length > 0 && (
            <RivalSelectorArena
              profile={workspace.profile}
              competitors={reveals.competitors}
              defaultExpandedComparison
              onEnrichCompetitor={onEnrichCompetitor}
              onAskJammieAbout={(comp: CompetitorItem) =>
                onOpenAskDrawer(
                  `Compare me directly against ${comp.name} and give me one low-cost move to win their underserved customers.`
                )
              }
            />
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workspace.modules.map((mod) => (
              <div
                key={mod.id}
                className="jammie-card-cream rounded-2xl p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="font-bold text-[#1E1412]">{mod.title}</span>
                  <OriginBadge
                    origin={
                      mod.id === 'company_xray' && workspace.profile.extractedSite
                        ? 'website_signal'
                        : mod.status === 'completed'
                          ? 'live_research'
                          : mod.id === 'company_xray'
                            ? 'founder_input'
                            : 'ai_hypothesis'
                    }
                    compact
                  />
                </div>
                <p className="text-sm text-[#3D2E29]">{mod.summary}</p>
                {mod.sources.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {mod.sources.slice(0, 3).map((src, idx) => {
                      const href = sanitizeExternalHref(src.sourceUrl);
                      return href ? (
                        <a
                          key={idx}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-xs text-[#1E1412] underline underline-offset-2 inline-flex items-center gap-1 hover:text-[#D7192F]"
                        >
                          <span>{src.sourceName.slice(0, 34)}</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ) : null;
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

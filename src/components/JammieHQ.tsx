import { useEffect, useState } from 'react';
import {
  Bookmark,
  Briefcase,
  CalendarCheck,
  ExternalLink,
  MessageCircle,
  Radar,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { trackEvent } from '../lib/analytics.ts';
import { sanitizeExternalHref } from '../lib/share.ts';
import type {
  AskJammieMessage,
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
import { RivalSelectorArena } from './gates/RivalSelectorArena.tsx';

export type HQTabId = 'business' | 'opportunities' | 'plan' | 'watch' | 'ask';

interface JammieHQProps {
  workspace: WorkspaceState;
  activeTab: HQTabId;
  revealGate?: RevealGateView;
  initialAskPrompt?: string | null;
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
  onAppendChatMessages: (messages: AskJammieMessage[]) => void;
  onRerunResearch: () => void;
  onResetWorkspace: () => void;
  onOpenReveal: () => void;
}

const SUGGESTED_ASK_PROMPTS = [
  'Challenge my blind spot — where could I be wrong?',
  'How do I execute Week 1 with near-zero budget?',
  'Which competitor weakness is easiest to win first?',
];

export function JammieHQ({
  workspace,
  activeTab,
  revealGate = 'overview',
  initialAskPrompt,
  initialShowCard,
  onChangeTab,
  onUpdateProfile,
  onUpdateOpportunityStatus,
  onEnrichCompetitor,
  onUpdateTaskStatus,
  onSaveRealityCard,
  onAppendChatMessages,
  onRerunResearch,
  onResetWorkspace,
  onOpenReveal,
}: JammieHQProps) {
  const [askInput, setAskInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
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

  useEffect(() => {
    if (initialShowCard) {
      setShowCardStudio(true);
    }
  }, [initialShowCard]);

  useEffect(() => {
    if (initialAskPrompt) {
      setAskInput(initialAskPrompt);
    }
  }, [initialAskPrompt]);

  const sendQuestion = async (overrideText?: string) => {
    const q = (overrideText ?? askInput).trim();
    if (!q || isAsking) return;

    const userMsg: AskJammieMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
      timestamp: new Date().toISOString(),
    };
    onAppendChatMessages([userMsg]);
    if (!overrideText) setAskInput('');
    setIsAsking(true);
    setAskError(null);
    trackEvent('ask_jammie_sent', { stage: workspace.profile.stage });

    try {
      const res = await fetch('/api/ask-jammie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          workspace,
          history: [...workspace.chatHistory, userMsg],
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        sources?: AskJammieMessage['sources'];
        message?: string;
      };
      if (!res.ok || !data.reply) {
        setAskError(
          data.message || 'Jammie could not answer live right now. Try again shortly.'
        );
      } else {
        onAppendChatMessages([
          {
            id: `j-${Date.now()}`,
            role: 'jammie',
            text: data.reply,
            timestamp: new Date().toISOString(),
            sources: data.sources,
          },
        ]);
      }
    } catch {
      setAskError('Network error reaching Ask Jammie.');
    } finally {
      setIsAsking(false);
    }
  };

  const tabs: Array<{ id: HQTabId; label: string; icon: typeof Briefcase }> = [
    { id: 'business', label: 'My Business', icon: Briefcase },
    { id: 'opportunities', label: 'My Opportunities', icon: Bookmark },
    { id: 'plan', label: '30-Day Growth Plan', icon: CalendarCheck },
    { id: 'watch', label: 'Market Watch', icon: Radar },
    { id: 'ask', label: 'Ask Jammie', icon: MessageCircle },
  ];

  const reveals = workspace.reveals;
  const backButtonLabel =
    revealGate === 'overview'
      ? 'Back to Five Spills'
      : `Back to Spill 0${revealGate}`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* HQ Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="font-mono text-xs font-bold text-[#FF8FA3] uppercase">
            Persistent Jammie HQ · Auto-saved locally & on server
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
            onClick={() => setShowCardStudio((v) => !v)}
            className="jammie-btn-primary px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
          >
            {showCardStudio ? 'Close Reality Card' : 'Reality Card Studio'}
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

      {/* Tab 2: My Opportunities */}
      {activeTab === 'opportunities' && reveals && (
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
                  onClick={() => {
                    setAskInput(
                      `Break down how I can test "${opp.title}" this week with step-by-step copy.`
                    );
                    onChangeTab('ask');
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#F4E7D2] text-[#1E1412] border border-[#1E1412] cursor-pointer"
                >
                  Ask Jammie
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: My Growth Plan */}
      {activeTab === 'plan' && reveals && (
        <GrowthPlanView
          plan={reveals.growthPlan}
          onUpdateTaskStatus={onUpdateTaskStatus}
          onOpenCard={() => setShowCardStudio(true)}
        />
      )}

      {/* Tab 4: Market Watch */}
      {activeTab === 'watch' && (
        <div className="space-y-6">
          <div className="jammie-card-dark rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="font-mono text-xs font-bold text-[#FF8FA3] uppercase">
                Last Intelligence Run ·{' '}
                {new Date(workspace.updatedAt).toLocaleDateString()}
              </div>
              <h2 className="font-display text-3xl font-black uppercase text-[#FFF4E2] mt-1">
                Competitive Landscape & 7-Module Monitor
              </h2>
            </div>
            <button
              type="button"
              onClick={onRerunResearch}
              className="jammie-btn-primary px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Re-run Live Investigation</span>
            </button>
          </div>

          {reveals && reveals.competitors.length > 0 && (
            <RivalSelectorArena
              profile={workspace.profile}
              competitors={reveals.competitors}
              onEnrichCompetitor={onEnrichCompetitor}
              onAskJammieAbout={(comp: CompetitorItem) => {
                setAskInput(
                  `Compare me directly against ${comp.name} and give me one low-cost move to win their underserved customers.`
                );
                onChangeTab('ask');
              }}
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
                  <span className="font-bold uppercase text-[#D7192F]">
                    {mod.status}
                  </span>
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

      {/* Tab 5: Ask Jammie */}
      {activeTab === 'ask' && (
        <div className="jammie-card-cream rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-mono text-xs font-bold text-[#D7192F] uppercase inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ask Jammie · Grounded in Your Workspace</span>
              </div>
              <h2 className="font-display text-3xl font-black uppercase text-[#1E1412]">
                Ask anything about your rivals, plan, or next bet
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {SUGGESTED_ASK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendQuestion(prompt)}
                className="px-3 py-1.5 rounded-lg border border-[#1E1412] bg-[#F4E7D2] hover:bg-[#FFF9F0] text-xs font-bold text-[#1E1412] cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {workspace.chatHistory.length === 0 ? (
              <div className="jammie-card-cream-soft rounded-2xl p-5 text-sm text-[#6E5A4C]">
                I remember your business profile, blind spot, opportunities, and 30-day roadmap progress. Ask me to pressure-test an idea or rewrite a headline!
              </div>
            ) : (
              workspace.chatHistory.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl p-4 text-sm space-y-2 ${
                    msg.role === 'user'
                      ? 'bg-[#281B18] text-[#FFF4E2] ml-8 border border-[#3F2D28]'
                      : 'bg-white border-2 border-[#1E1412] text-[#1E1412] mr-8'
                  }`}
                >
                  <div className="font-mono text-[11px] font-bold uppercase opacity-75">
                    {msg.role === 'user' ? 'You' : 'Jammie Detective'}
                  </div>
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {msg.sources.slice(0, 3).map((src, i) => {
                        const href = sanitizeExternalHref(src.sourceUrl);
                        return href ? (
                          <a
                            key={i}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-[11px] underline underline-offset-2 text-[#D7192F] inline-flex items-center gap-1"
                          >
                            <span>{src.sourceName}</span>
                            <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                          </a>
                        ) : null;
                      })}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {askError && (
            <p className="text-xs font-semibold text-[#D7192F]">{askError}</p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion();
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              value={askInput}
              onChange={(e) => setAskInput(e.target.value)}
              placeholder="Ask Jammie about your positioning, rivals, or Week 1..."
              className="flex-1 px-4 py-3 rounded-xl border-2 border-[#1E1412] bg-white text-sm text-[#1E1412]"
            />
            <button
              type="submit"
              disabled={isAsking || !askInput.trim()}
              className="jammie-btn-primary px-6 py-3 rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{isAsking ? 'Thinking...' : 'Ask Jammie'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  LayoutGrid,
  Sparkles,
} from 'lucide-react';
import type { FounderProfile, MirrorReveal } from '../../types/jammie.ts';
import { CrackJarPrompt, EvidenceBadge, OriginBadge, SourceLinkChip } from './GateHelpers.tsx';

interface GateMirrorProps {
  profile: FounderProfile;
  mirror: MirrorReveal;
  onUpdateProfile: (next: FounderProfile) => void;
  onGoToNextSpill?: () => void;
  onBackToOverview?: () => void;
  onCrackJar?: () => void;
}

type MirrorLens = 'split' | 'intention' | 'reflection';

export function GateMirror({
  profile,
  mirror,
  onUpdateProfile,
  onGoToNextSpill,
  onBackToOverview,
  onCrackJar,
}: GateMirrorProps) {
  const [lens, setLens] = useState<MirrorLens>('split');
  const [editing, setEditing] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  const [showEvidence, setShowEvidence] = useState(false);

  const [draftDescription, setDraftDescription] = useState(
    profile.businessDescription
  );
  const [draftCustomer, setDraftCustomer] = useState(profile.targetCustomer);
  const [draftGoal, setDraftGoal] = useState(profile.primaryGoal);

  const handleSave = () => {
    onUpdateProfile({
      ...profile,
      businessDescription: draftDescription.trim() || profile.businessDescription,
      targetCustomer: draftCustomer.trim() || profile.targetCustomer,
      primaryGoal: draftGoal.trim() || profile.primaryGoal,
    });
    setEditing(false);
  };

  const siteTitle = profile.extractedSite?.title;
  const siteUrl = profile.extractedSite?.url || profile.websiteUrl;

  const mirrorTiltStyle =
    lens === 'intention'
      ? 'rotateY(-4deg) rotateX(1deg)'
      : lens === 'reflection'
        ? 'rotateY(4deg) rotateX(1deg)'
        : 'rotateY(0deg) rotateX(1.5deg)';

  return (
    <div className="jammie-card-cream rounded-[2.2rem] p-6 sm:p-9 space-y-6">
      {/* 1. Chapter Eyebrow + One Clear Question */}
      <div className="space-y-3 border-b border-[#DFCBB1] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#D7192F] inline-flex items-center gap-1.5">
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>Spill 01 · The Mirror</span>
          </span>
          <EvidenceBadge
            tag={mirror.tag}
            confidence={mirror.confidence}
            compact
          />
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#1E1412] leading-[0.94]">
          Does your public story match what you mean to offer?
        </h1>
      </div>

      {/* 2. Main 3D Visual Metaphor: Interactive Jam-Glass Mirror */}
      <div className="perspective-stage">
        <div
          style={{
            transform: mirrorTiltStyle,
            transformStyle: 'preserve-3d',
            transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="rounded-t-[3.6rem] sm:rounded-t-[5.5rem] rounded-b-[1.8rem] border-[3px] border-[#1E1412] bg-gradient-to-b from-[#2A1B18] via-[#1E1412] to-[#120B0A] p-4 sm:p-6 shadow-[0_22px_48px_rgba(18,11,10,0.45),6px_6px_0px_#D7192F] relative overflow-hidden"
        >
          {/* Glossy Liquid Jam Sheen Sweeping Across the Mirror */}
          <div
            aria-hidden="true"
            className="jammie-mirror-sheen pointer-events-none absolute inset-y-0 w-44 bg-gradient-to-r from-transparent via-[#FF8FA3]/20 to-transparent"
          />

          {/* Interactive Lens Switcher */}
          <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 pb-5">
            {(
              [
                { id: 'split', label: 'Split Reflection' },
                { id: 'intention', label: 'Your Intention' },
                { id: 'reflection', label: 'Outside Reflection' },
              ] as const
            ).map((tab) => {
              const active = lens === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLens(tab.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-extrabold cursor-pointer border-2 transition-all min-h-[38px] ${
                    active
                      ? 'bg-[#D7192F] text-[#FFF4E2] border-[#FFF4E2] shadow-[0_3px_0_#120B0A]'
                      : 'bg-[#281B18] text-[#D9C9BC] border-[#4E3832] hover:border-[#FF8FA3] hover:text-[#FFF4E2]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* 3D Mirror Surface Panels */}
          <div
            className={`relative z-10 grid gap-4 ${
              lens === 'split' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {(lens === 'split' || lens === 'intention') && (
              <div className="rounded-2xl border-2 border-[#C98A3D] bg-gradient-to-b from-[#FFFDF8] to-[#F4E7D2] text-[#1E1412] p-5 space-y-2 shadow-[inset_0_2px_0_rgba(255,255,255,0.85),0_10px_22px_rgba(0,0,0,0.3)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8E5718]">
                    Founder Intention
                  </span>
                  <OriginBadge origin="founder_input" compact />
                </div>
                <p className="text-sm sm:text-base font-bold leading-snug">
                  {profile.businessDescription}
                </p>
                <p className="text-xs text-[#6E5A4C]">
                  Built for <strong className="text-[#1E1412]">{profile.targetCustomer}</strong>
                </p>
              </div>
            )}

            {(lens === 'split' || lens === 'reflection') && (
              <div className="rounded-2xl border-2 border-[#FF8FA3]/45 bg-gradient-to-b from-[#2E1E1B] to-[#1A100E] text-[#FFF4E2] p-5 space-y-2 shadow-[inset_0_1px_0_rgba(255,244,226,0.16),0_10px_24px_rgba(215,25,47,0.28)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF8FA3] inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    <span>Outside Reflection</span>
                  </span>
                  <EvidenceBadge
                    tag={mirror.tag}
                    origin={
                      siteUrl && mirror.tag === 'fact'
                        ? 'website_signal'
                        : mirror.tag === 'hypothesis'
                          ? 'ai_hypothesis'
                          : 'live_research'
                    }
                    compact
                  />
                </div>
                <p className="text-sm sm:text-base font-bold leading-snug">
                  {mirror.positioningSummary}
                </p>
                <p className="text-xs text-[#D9C9BC]">
                  Seen edge: <strong className="text-[#FFF4E2]">{mirror.keyDifferentiation}</strong>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. One Clear Readout Sentence */}
      <div className="rounded-2xl border-2 border-[#1E1412] bg-[#FFF9F0] p-4 sm:p-5">
        <p className="text-base sm:text-lg font-extrabold text-[#1E1412] leading-snug">
          Strangers grasp &ldquo;{mirror.whatYouOffer}&rdquo; quickly — your sharpest move is leading with {mirror.keyDifferentiation.toLowerCase()} for {profile.targetCustomer}.
        </p>
      </div>

      {/* 4. Up to 3 Concise Insight Points */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase text-[#8E5718]">
            Founder Intention
          </div>
          <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
            {profile.businessDescription}
          </p>
        </div>

        <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase text-[#D7192F]">
            Outside Reflection
          </div>
          <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
            {mirror.positioningSummary}
          </p>
        </div>

        <div className="rounded-2xl border-2 border-[#1E1412] bg-[#FDECEF] p-4 space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase text-[#B3122A]">
            1 Clarity Gap Insight
          </div>
          <p className="text-xs sm:text-sm font-semibold text-[#1E1412] leading-relaxed">
            Lead with {mirror.keyDifferentiation} before broad category labels so {mirror.whoYouServe} gets it in 5 seconds.
          </p>
        </div>
      </div>

      {/* 5. Progressive Disclosure Toggles: See why + Evidence & assumptions */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => setShowWhy((v) => !v)}
          className="px-3.5 py-2 rounded-xl border border-[#DFCBB1] bg-[#FFF9F0] hover:border-[#1E1412] text-xs font-bold text-[#1E1412] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>See why</span>
          {showWhy ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowEvidence((v) => !v)}
          className="px-3.5 py-2 rounded-xl border border-[#DFCBB1] bg-[#FFF9F0] hover:border-[#1E1412] text-xs font-bold text-[#1E1412] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>Evidence &amp; assumptions</span>
          {showEvidence ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {showWhy && (
        <div className="rounded-2xl border border-[#DFCBB1] bg-[#F4E7D2] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <span className="font-mono text-[10px] font-bold uppercase text-[#6E5A4C] block">
              Core Problem Seen
            </span>
            <p className="text-[#1E1412] font-medium leading-relaxed">
              {mirror.coreProblemSolved}
            </p>
          </div>
          <div className="space-y-1">
            <span className="font-mono text-[10px] font-bold uppercase text-[#6E5A4C] block">
              Audience Match
            </span>
            <p className="text-[#1E1412] font-medium leading-relaxed">
              Best understood by {mirror.whoYouServe} around {profile.geography}.
            </p>
          </div>
        </div>
      )}

      {showEvidence && (
        <div className="rounded-2xl border border-[#DFCBB1] bg-[#FFF9F0] p-4 sm:p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <OriginBadge origin="founder_input" compact />
            {siteUrl && <OriginBadge origin="website_signal" compact />}
            <OriginBadge
              origin={mirror.tag === 'hypothesis' ? 'ai_hypothesis' : 'live_research'}
              compact
            />
          </div>
          {mirror.unknownsNote && (
            <p className="text-[#3D2E29] leading-relaxed">{mirror.unknownsNote}</p>
          )}
          {siteTitle && siteUrl && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="font-mono text-[10px] uppercase text-[#6E5A4C]">
                Website signal:
              </span>
              <SourceLinkChip sourceName={siteTitle} sourceUrl={siteUrl} />
            </div>
          )}
        </div>
      )}

      {/* Inline Founder Message Sharpening Editor (opened by Main CTA) */}
      {editing && (
        <div className="rounded-2xl border-2 border-[#1E1412] bg-[#FFF9F0] p-5 space-y-4 shadow-[4px_4px_0px_#1E1412]">
          <div className="font-mono text-xs font-bold uppercase text-[#D7192F]">
            Sharpen what Jammie reflects back
          </div>
          <div>
            <label
              htmlFor="mirror-edit-desc"
              className="block font-mono text-xs font-bold uppercase text-[#6E5A4C] mb-1"
            >
              What you actually offer
            </label>
            <textarea
              id="mirror-edit-desc"
              rows={2}
              value={draftDescription}
              onChange={(e) => setDraftDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#1E1412] bg-white text-sm text-[#1E1412]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="mirror-edit-cust"
                className="block font-mono text-xs font-bold uppercase text-[#6E5A4C] mb-1"
              >
                Who you serve
              </label>
              <input
                id="mirror-edit-cust"
                type="text"
                value={draftCustomer}
                onChange={(e) => setDraftCustomer(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#1E1412] bg-white text-sm text-[#1E1412]"
              />
            </div>
            <div>
              <label
                htmlFor="mirror-edit-goal"
                className="block font-mono text-xs font-bold uppercase text-[#6E5A4C] mb-1"
              >
                Core goal
              </label>
              <input
                id="mirror-edit-goal"
                type="text"
                value={draftGoal}
                onChange={(e) => setDraftGoal(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#1E1412] bg-white text-sm text-[#1E1412]"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              className="jammie-btn-primary px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Sharpened Message</span>
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#6E5A4C] hover:text-[#1E1412] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* 6. One Clear Main CTA + Subtle Next Spill Navigation */}
      <div className="pt-3 border-t border-[#DFCBB1] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="jammie-btn-primary px-5 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{editing ? 'Hide Editor' : 'SHARPEN MY MESSAGE'}</span>
          </button>

          {onBackToOverview && (
            <button
              type="button"
              onClick={onBackToOverview}
              className="px-3.5 py-2.5 rounded-full text-xs font-bold text-[#6E5A4C] hover:text-[#1E1412] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Five Spills</span>
            </button>
          )}
        </div>

        {onGoToNextSpill && (
          <button
            type="button"
            onClick={onGoToNextSpill}
            className="font-mono text-xs font-bold text-[#1E1412] hover:text-[#D7192F] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Go to The Rivals</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <CrackJarPrompt onCrackJar={onCrackJar} />
    </div>
  );
}

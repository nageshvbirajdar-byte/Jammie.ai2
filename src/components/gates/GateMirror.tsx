import { useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  Sparkles,
  SplitSquareHorizontal,
} from 'lucide-react';
import type { FounderProfile, MirrorReveal } from '../../types/jammie.ts';
import { EvidenceBadge, SourceLinkChip } from './GateHelpers.tsx';

interface GateMirrorProps {
  profile: FounderProfile;
  mirror: MirrorReveal;
  onUpdateProfile: (next: FounderProfile) => void;
}

type MirrorLens = 'split' | 'intention' | 'reflection';

export function GateMirror({
  profile,
  mirror,
  onUpdateProfile,
}: GateMirrorProps) {
  const [lens, setLens] = useState<MirrorLens>('split');
  const [editing, setEditing] = useState(false);
  const [showUnknowns, setShowUnknowns] = useState(false);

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

  return (
    <div className="space-y-6">
      {/* Heirloom Arched Mirror Centerpiece */}
      <div className="relative rounded-t-[4.5rem] sm:rounded-t-[8rem] rounded-b-[2.2rem] border-[4px] border-[#1E1412] bg-[#FFF4E2] p-2 sm:p-3 shadow-[0_28px_64px_rgba(10,5,4,0.55),8px_8px_0px_#D7192F] text-[#1E1412]">
        {/* Inner Beveled Mirror Glass Rim */}
        <div className="relative rounded-t-[3.8rem] sm:rounded-t-[7.2rem] rounded-b-[1.75rem] border-2 border-[#C98A3D] bg-gradient-to-b from-[#FFF9F0] via-[#FFF4E2] to-[#F4E7D2] p-6 sm:p-10 overflow-hidden">
          {/* Animated Mirror Glass Sheen */}
          <div
            aria-hidden="true"
            className="jammie-mirror-sheen pointer-events-none absolute inset-y-0 w-40 bg-gradient-to-r from-transparent via-white/65 to-transparent"
          />

          {/* Mirror Crown & Question */}
          <div className="relative z-10 text-center max-w-3xl mx-auto space-y-3 pb-6 border-b border-[#DFCBB1]">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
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
              What do you think you are building — and what does the outside world actually see?
            </h1>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {(
                [
                  { id: 'split', label: 'Side-by-Side Glass' },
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
                    className={`px-3.5 py-2 rounded-full text-xs font-extrabold cursor-pointer border-2 transition-all min-h-[40px] whitespace-nowrap ${
                      active
                        ? 'bg-[#D7192F] text-[#FFF4E2] border-[#1E1412] shadow-[3px_3px_0px_#1E1412]'
                        : 'bg-[#FFF9F0] text-[#1E1412] border-[#DFCBB1] hover:border-[#1E1412]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="jammie-btn-secondary px-3.5 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer min-h-[40px] whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#D7192F]" aria-hidden="true" />
                <span>{editing ? 'Cancel Edit' : 'Correct Jammie'}</span>
              </button>
            </div>
          </div>

          {/* Inline Founder Correction Editor */}
          {editing && (
            <div className="relative z-10 mt-6 rounded-2xl border-2 border-[#1E1412] bg-[#FFF9F0] p-5 space-y-4 shadow-md">
              <div className="font-mono text-xs font-bold uppercase text-[#D7192F]">
                Teach Jammie what outsiders are missing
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
                    Core problem / goal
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
              <button
                type="button"
                onClick={handleSave}
                className="jammie-btn-primary px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save Correction</span>
              </button>
            </div>
          )}

          {/* Split Mirror Glass Surface */}
          <div
            className={`relative z-10 mt-6 grid gap-5 ${
              lens === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {/* LEFT GLASS: YOUR INTENTION */}
            {(lens === 'split' || lens === 'intention') && (
              <div className="rounded-3xl border-2 border-[#1E1412] bg-[#FFF9F0] p-6 space-y-5 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DFCBB1]">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#8E5718]">
                      Your Intention
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#F4E7D2] border border-[#C98A3D] text-[#1E1412]">
                      Founder input
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="font-mono text-[10px] font-bold uppercase text-[#6E5A4C]">
                      What You Offer
                    </div>
                    <p className="text-base sm:text-lg font-bold text-[#1E1412] leading-snug">
                      {profile.businessDescription}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="rounded-2xl bg-[#F4E7D2] border border-[#DFCBB1] p-3.5 space-y-1">
                      <div className="font-mono text-[10px] font-bold uppercase text-[#6E5A4C]">
                        Intended Audience
                      </div>
                      <p className="text-xs font-semibold text-[#1E1412] leading-relaxed">
                        {profile.targetCustomer}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#F4E7D2] border border-[#DFCBB1] p-3.5 space-y-1">
                      <div className="font-mono text-[10px] font-bold uppercase text-[#6E5A4C]">
                        Problem Solved
                      </div>
                      <p className="text-xs font-semibold text-[#1E1412] leading-relaxed">
                        {mirror.coreProblemSolved}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#DFCBB1] text-xs text-[#6E5A4C]">
                  <strong className="text-[#1E1412]">Primary Goal:</strong>{' '}
                  {profile.primaryGoal}
                </div>
              </div>
            )}

            {/* RIGHT GLASS: THE OUTSIDE REFLECTION */}
            {(lens === 'split' || lens === 'reflection') && (
              <div className="rounded-3xl border-2 border-[#1E1412] bg-[#1E1412] text-[#FFF4E2] p-6 space-y-5 flex flex-col justify-between shadow-[5px_5px_0px_#D7192F]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#3F2D28]">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF8FA3] inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>The Outside Reflection</span>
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
                      confidence={mirror.confidence}
                      compact
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="font-mono text-[10px] font-bold uppercase text-[#F5A54A]">
                      5-Second Stranger Readout
                    </div>
                    <p className="text-base sm:text-lg font-bold text-[#FFF4E2] leading-snug">
                      {mirror.positioningSummary}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="rounded-2xl bg-[#281B18] border border-[#3F2D28] p-3.5 space-y-1">
                      <div className="font-mono text-[10px] font-bold uppercase text-[#FF8FA3]">
                        Visible Offer & Fit
                      </div>
                      <p className="text-xs text-[#E6D8CE] leading-relaxed">
                        {mirror.whatYouOffer} · Best for {mirror.whoYouServe}.
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#281B18] border border-[#3F2D28] p-3.5 space-y-1">
                      <div className="font-mono text-[10px] font-bold uppercase text-[#4ADE80]">
                        Strongest Differentiation
                      </div>
                      <p className="text-xs text-[#E6D8CE] leading-relaxed">
                        {mirror.keyDifferentiation}
                      </p>
                    </div>
                  </div>
                </div>

                {siteTitle && siteUrl && (
                  <div className="pt-3 border-t border-[#3F2D28] flex flex-wrap items-center gap-2 text-xs text-[#BBA99C]">
                    <span className="font-mono text-[10px] uppercase">
                      Reflected From:
                    </span>
                    <SourceLinkChip
                      sourceName={siteTitle}
                      sourceUrl={siteUrl}
                      dark
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Clarity Gap Bridge + Collapsible Unverified Note */}
          <div className="relative z-10 mt-5 rounded-2xl border-2 border-[#1E1412] bg-[#D7192F] text-[#FFF4E2] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2">
                <SplitSquareHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>Clarity Gap Check</span>
              </span>
              {mirror.unknownsNote && (
                <button
                  type="button"
                  onClick={() => setShowUnknowns((v) => !v)}
                  className="font-mono text-[11px] font-bold uppercase bg-[#1E1412]/85 hover:bg-[#1E1412] text-[#FFF4E2] px-3 py-1 rounded-full inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Unverified Notes</span>
                  {showUnknowns ? (
                    <ChevronUp className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3 h-3" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>

            <p className="text-sm sm:text-base font-semibold leading-relaxed text-[#FFF4E2]">
              Strangers immediately pick up on &ldquo;{mirror.positioningSummary}&rdquo; Make sure your clearest edge ({mirror.keyDifferentiation}) leads above generic category copy for {profile.targetCustomer}.
            </p>

            {showUnknowns && mirror.unknownsNote && (
              <div className="rounded-xl bg-[#1E1412]/90 border border-[#3F2D28] px-4 py-3 flex items-start gap-2 text-xs text-[#E6D8CE]">
                <AlertCircle className="w-4 h-4 text-[#F5A54A] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{mirror.unknownsNote}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

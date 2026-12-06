import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  Linkedin,
  Lock,
  MessageCircle,
  Palette,
  RefreshCw,
  Share2,
  Sparkles,
} from 'lucide-react';
import { trackEvent } from '../lib/analytics.ts';
import {
  buildInstagramCaption,
  buildLinkedInShareUrl,
  buildRealityShareMessage,
  buildRealityShareUrl,
  buildWhatsAppShareUrl,
  buildWittyPersonalityCandidates,
  copyToClipboard,
  downloadRealityCardPng,
} from '../lib/share.ts';
import { resolveBrandMoveReveal, resolveMarketReveal } from '../lib/spillModel.ts';
import type {
  BusinessRealityCard as BusinessRealityCardType,
  FounderProfile,
  RealityCardTheme,
  RevealData,
} from '../types/jammie.ts';
import { JammieMascotBadge, JammieWordmark } from './BrandMark.tsx';

interface BusinessRealityCardProps {
  profile: FounderProfile;
  reveals: RevealData;
  marketCategory: string;
  founderName?: string;
  isFounderDraftMode?: boolean;
  savedCard?: BusinessRealityCardType | null;
  onCardSaved: (card: BusinessRealityCardType) => void;
}

const THEME_OPTIONS: Array<{
  id: RealityCardTheme;
  label: string;
  swatch: string;
}> = [
  { id: 'strawberry', label: 'Strawberry Press', swatch: 'bg-[#D7192F]' },
  { id: 'espresso', label: 'Espresso Noir', swatch: 'bg-[#281B18]' },
  { id: 'cream', label: 'Warm Cream', swatch: 'bg-[#FFF4E2]' },
];

export function BusinessRealityCard({
  profile,
  reveals,
  marketCategory,
  founderName,
  isFounderDraftMode = false,
  savedCard,
  onCardSaved,
}: BusinessRealityCardProps) {
  const [displayInput, setDisplayInput] = useState(
    founderName || profile.businessName || ''
  );
  const [hideBusinessName, setHideBusinessName] = useState(
    savedCard?.hideBusinessName ?? false
  );
  const [excludeSensitiveFindings, setExcludeSensitiveFindings] = useState(
    savedCard?.excludeSensitiveFindings ?? false
  );
  const [cardTheme, setCardTheme] = useState<RealityCardTheme>(
    savedCard?.cardTheme ?? 'cream'
  );

  const discoveryOptions = useMemo(() => {
    const resolvedMarket = resolveMarketReveal(profile, reveals);
    const resolvedBrand = resolveBrandMoveReveal(profile, reveals);
    return [
      {
        id: 'blindspot',
        title: reveals.blindSpot.title,
        text: reveals.blindSpot.explanation,
        tag: reveals.blindSpot.tag,
      },
      {
        id: 'market_shift',
        title: `Market Shift · ${resolvedMarket.geography}`,
        text: resolvedMarket.opportunityArea,
        tag: resolvedMarket.tag,
      },
      {
        id: 'brand_move',
        title: 'Brand Move Direction',
        text: resolvedBrand.positioningLine,
        tag: resolvedBrand.tag,
      },
      ...reveals.opportunities.map((o) => ({
        id: o.id,
        title: o.title,
        text: o.description,
        tag: o.tag,
      })),
    ];
  }, [profile, reveals]);

  const [selectedDiscoveryId, setSelectedDiscoveryId] = useState(
    discoveryOptions[0]?.id ?? 'blindspot'
  );

  const activeDiscovery =
    discoveryOptions.find((d) => d.id === selectedDiscoveryId) ??
    discoveryOptions[0];

  const wittyCandidates = useMemo(
    () =>
      buildWittyPersonalityCandidates({
        stage: profile.stage,
        marketCategory,
        featuredDiscoveryTitle: activeDiscovery.title,
        excludeSensitiveFindings,
        topCompetitorName: reveals.competitors[0]?.name,
      }),
    [
      profile.stage,
      marketCategory,
      activeDiscovery.title,
      excludeSensitiveFindings,
      reveals.competitors,
    ]
  );

  const [wittyIdx, setWittyIdx] = useState(0);
  const [customWitty, setCustomWitty] = useState(
    savedCard?.wittyHeadline ?? wittyCandidates[0]
  );

  useEffect(() => {
    if (!savedCard?.wittyHeadline) {
      setCustomWitty(wittyCandidates[wittyIdx % wittyCandidates.length]);
    }
  }, [wittyCandidates, wittyIdx, savedCard?.wittyHeadline]);

  const [shareUrl, setShareUrl] = useState<string | null>(
    savedCard?.id ? buildRealityShareUrl(savedCard.id) : null
  );
  const [isCreating, setIsCreating] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [instagramNotice, setInstagramNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewCard: BusinessRealityCardType = useMemo(
    () => ({
      id: savedCard?.id ?? 'preview',
      displayLabel: hideBusinessName
        ? 'Stealth / Anonymous Founder'
        : displayInput.trim() || profile.businessName || 'Independent Founder',
      hideBusinessName,
      excludeSensitiveFindings,
      stage: profile.stage,
      marketCategory,
      positioningSnapshot: reveals.mirror.positioningSummary,
      featuredDiscoveryTitle: excludeSensitiveFindings
        ? 'Focused Growth Experiment'
        : activeDiscovery.title,
      featuredDiscoveryText: excludeSensitiveFindings
        ? 'Sensitive blind-spot notes were excluded by the founder before sharing.'
        : activeDiscovery.text,
      nextMoveHeadline:
        reveals.growthPlan.tasks[0]?.whatToDo ||
        'Running a focused 30-day outside-in experiment.',
      evidenceTag: activeDiscovery.tag,
      isUnverifiedDraft: Boolean(
        isFounderDraftMode || activeDiscovery.tag === 'hypothesis'
      ),
      wittyHeadline: customWitty.trim(),
      cardTheme,
      createdAt: savedCard?.createdAt ?? new Date().toISOString(),
    }),
    [
      savedCard,
      hideBusinessName,
      excludeSensitiveFindings,
      displayInput,
      profile,
      marketCategory,
      reveals,
      activeDiscovery,
      isFounderDraftMode,
      customWitty,
      cardTheme,
    ]
  );

  const ensureShareCard = async (): Promise<BusinessRealityCardType | null> => {
    setIsCreating(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/share-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ card: previewCard }),
      });
      if (!res.ok) {
        setErrorMsg('Could not publish share card link right now.');
        return null;
      }
      const data = (await res.json()) as {
        shareCard: { id: string; card: BusinessRealityCardType };
      };
      const enrichedCard = {
        ...data.shareCard.card,
        wittyHeadline: previewCard.wittyHeadline,
        cardTheme: previewCard.cardTheme,
        isUnverifiedDraft: previewCard.isUnverifiedDraft,
      };
      const url = buildRealityShareUrl(data.shareCard.id);
      setShareUrl(url);
      onCardSaved(enrichedCard);
      trackEvent('share_card_created', {
        hideBusinessName,
        excludeSensitiveFindings,
        stage: profile.stage,
      });
      return enrichedCard;
    } catch {
      setErrorMsg('Network error creating share link.');
      return null;
    } finally {
      setIsCreating(false);
    }
  };

  // Pre-generate sanitized share URL so WhatsApp & LinkedIn work in one click
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/share-cards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ card: previewCard }),
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          shareCard: { id: string; card: BusinessRealityCardType };
        };
        if (!cancelled) {
          setShareUrl(buildRealityShareUrl(data.shareCard.id));
        }
      } catch {
        // Non-blocking
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    previewCard.displayLabel,
    previewCard.hideBusinessName,
    previewCard.excludeSensitiveFindings,
    previewCard.featuredDiscoveryTitle,
    previewCard.featuredDiscoveryText,
    previewCard.isUnverifiedDraft,
    previewCard.wittyHeadline,
    previewCard.cardTheme,
  ]);

  const effectiveShareUrl =
    shareUrl ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://jammie.ai');

  const handleCopyLink = async () => {
    const created = await ensureShareCard();
    if (!created) return;
    const url = buildRealityShareUrl(created.id);
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  const handleCopyCaption = async () => {
    const ok = await copyToClipboard(
      buildRealityShareMessage(previewCard, effectiveShareUrl)
    );
    if (ok) {
      setCopiedCaption(true);
      window.setTimeout(() => setCopiedCaption(false), 2200);
    }
  };

  const handleInstagramShare = async () => {
    const created = await ensureShareCard();
    const url = created ? buildRealityShareUrl(created.id) : effectiveShareUrl;
    const cardToShare = created ?? previewCard;
    downloadRealityCardPng(cardToShare, 'story');
    const caption = buildInstagramCaption(cardToShare, url);
    await copyToClipboard(caption);
    setInstagramNotice(true);
    window.setTimeout(() => setInstagramNotice(false), 7000);
  };

  const handleNativeShare = async () => {
    const created = await ensureShareCard();
    if (!created) return;
    const url = buildRealityShareUrl(created.id);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${created.displayLabel} — Business Reality Card`,
          text: created.wittyHeadline || `${created.featuredDiscoveryTitle} · Jammie`,
          url,
        });
      } catch {
        // Cancelled
      }
    } else {
      await handleCopyLink();
    }
  };

  const previewSurface =
    cardTheme === 'strawberry'
      ? 'bg-[#D7192F] text-[#FFF4E2] border-2 border-[#1E1412] shadow-[8px_8px_0px_#FFF4E2]'
      : cardTheme === 'espresso'
        ? 'bg-[#281B18] text-[#FFF4E2] border-2 border-[#3F2D28] shadow-[8px_8px_0px_#D7192F]'
        : 'bg-[#FFF4E2] text-[#1E1412] border-2 border-[#1E1412] shadow-[8px_8px_0px_#D7192F]';

  const previewInset =
    cardTheme === 'strawberry'
      ? 'bg-[#FFF4E2] text-[#1E1412] border-2 border-[#1E1412]'
      : cardTheme === 'espresso'
        ? 'bg-[#1E1412] text-[#FFF4E2] border border-[#3F2D28]'
        : 'bg-[#F4E7D2] text-[#1E1412] border-2 border-[#1E1412]';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Studio Controls & Direct Share Channels */}
      <div className="lg:col-span-5 jammie-card-dark rounded-3xl p-6 space-y-5">
        <div className="space-y-1">
          <div className="font-mono text-xs font-bold text-[#FF8FA3] uppercase">
            Business Reality Card Studio
          </div>
          <h2 className="font-display text-3xl font-black uppercase text-[#FFF4E2]">
            Style, privatize & share your card
          </h2>
          <p className="text-xs text-[#D9C9BC] leading-relaxed">
            Private HQ notes stay private. Only what appears inside the card on the right is exported or shared.
          </p>
        </div>

        {/* Theme Switcher */}
        <div className="space-y-2">
          <div className="font-mono text-xs font-bold text-[#F5A54A] uppercase inline-flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Card Edition</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {THEME_OPTIONS.map((t) => {
              const active = cardTheme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCardTheme(t.id)}
                  className={`px-2.5 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer border transition-colors ${
                    active
                      ? 'bg-[#FFF4E2] text-[#1E1412] border-[#1E1412]'
                      : 'bg-[#160D0C] text-[#D9C9BC] border-[#3F2D28] hover:border-[#FF8FA3]'
                  }`}
                >
                  <span
                    className={`w-3 h-3 rounded-full border border-[#1E1412] shrink-0 ${t.swatch}`}
                  />
                  <span className="truncate">{t.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3.5 text-sm">
          <div>
            <label
              htmlFor="card-display-name"
              className="block font-mono text-xs font-bold text-[#D9C9BC] uppercase mb-1.5"
            >
              Name or label on card
            </label>
            <input
              id="card-display-name"
              type="text"
              disabled={hideBusinessName}
              value={displayInput}
              onChange={(e) => setDisplayInput(e.target.value)}
              placeholder="e.g., Maya or CrumbCraft"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#3F2D28] bg-[#160D0C] text-[#FFF4E2] disabled:opacity-45"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="card-witty-line"
                className="font-mono text-xs font-bold text-[#D9C9BC] uppercase"
              >
                Witty Editorial Headline
              </label>
              <button
                type="button"
                onClick={() => {
                  const next = wittyIdx + 1;
                  setWittyIdx(next);
                  setCustomWitty(wittyCandidates[next % wittyCandidates.length]);
                }}
                className="font-mono text-[11px] text-[#F5A54A] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                <span>Swap Line</span>
              </button>
            </div>
            <input
              id="card-witty-line"
              type="text"
              value={customWitty}
              onChange={(e) => setCustomWitty(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#3F2D28] bg-[#160D0C] text-[#FFF4E2] text-xs"
            />
          </div>

          <div className="rounded-xl border border-[#3F2D28] bg-[#160D0C]/80 p-3 space-y-2.5">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#E6D8CE]">
              <input
                type="checkbox"
                checked={hideBusinessName}
                onChange={(e) => setHideBusinessName(e.target.checked)}
                className="mt-0.5 accent-[#D7192F]"
              />
              <span>
                <strong>Hide business name</strong> (Stealth / Anonymous)
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#E6D8CE]">
              <input
                type="checkbox"
                checked={excludeSensitiveFindings}
                onChange={(e) => setExcludeSensitiveFindings(e.target.checked)}
                className="mt-0.5 accent-[#D7192F]"
              />
              <span>
                <strong>Hide blind-spot details</strong> on shared card
              </span>
            </label>
          </div>

          <div>
            <label
              htmlFor="featured-discovery-select"
              className="block font-mono text-xs font-bold text-[#D9C9BC] uppercase mb-1.5"
            >
              Highlight to feature
            </label>
            <select
              id="featured-discovery-select"
              value={selectedDiscoveryId}
              onChange={(e) => setSelectedDiscoveryId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#3F2D28] bg-[#160D0C] text-[#FFF4E2] text-xs"
            >
              {discoveryOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Direct Social Share & PNG Exports */}
        <div className="space-y-2.5 pt-2 border-t border-[#3F2D28]">
          <div className="font-mono text-[11px] font-bold uppercase text-[#D9C9BC]">
            Share & Export
          </div>
          <div className="grid grid-cols-3 gap-2">
            <a
              href={buildWhatsAppShareUrl(previewCard, effectiveShareUrl)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackEvent('share_card_created', {
                  channel: 'whatsapp',
                  stage: profile.stage,
                })
              }
              className="px-3 py-2.5 rounded-xl text-xs font-bold text-center bg-[#1F7A3A] hover:bg-[#196630] text-[#FFF4E2] border border-[#1E1412] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>

            <a
              href={buildLinkedInShareUrl(previewCard, effectiveShareUrl)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackEvent('share_card_created', {
                  channel: 'linkedin',
                  stage: profile.stage,
                })
              }
              className="px-3 py-2.5 rounded-xl text-xs font-bold text-center bg-[#1E3A8A] hover:bg-[#1D4ED8] text-white border border-[#1E1412] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Linkedin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>LinkedIn</span>
            </a>

            <button
              type="button"
              onClick={() => void handleInstagramShare()}
              className="px-3 py-2.5 rounded-xl text-xs font-bold text-center bg-[#D7192F] hover:bg-[#B3122A] text-[#FFF4E2] border border-[#1E1412] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Instagram className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Instagram</span>
            </button>
          </div>

          {instagramNotice && (
            <div className="rounded-xl border border-[#F5A54A]/60 bg-[#160D0C] p-3 text-xs text-[#FFF4E2] flex items-center justify-between gap-2">
              <span>
                9:16 PNG downloaded & witty caption copied! Upload it manually inside Instagram.
              </span>
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#F5A54A] underline shrink-0 inline-flex items-center gap-1"
              >
                <span>Open</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isCreating}
              onClick={() => void handleCopyLink()}
              className="jammie-btn-primary px-3 py-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>{isCreating ? 'Creating...' : 'Copy Link'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleCopyCaption()}
              className="jammie-btn-secondary px-3 py-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copiedCaption ? (
                <>
                  <Check className="w-4 h-4 text-[#1F7A3A]" aria-hidden="true" />
                  <span>Caption Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy Caption</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => downloadRealityCardPng(previewCard, 'square')}
              className="jammie-btn-dark px-2 py-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              <span>1:1 PNG</span>
            </button>
            <button
              type="button"
              onClick={() => downloadRealityCardPng(previewCard, 'feed')}
              className="jammie-btn-dark px-2 py-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              <span>4:5 PNG</span>
            </button>
            <button
              type="button"
              onClick={() => downloadRealityCardPng(previewCard, 'story')}
              className="jammie-btn-dark px-2 py-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              <span>9:16 PNG</span>
            </button>
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="jammie-btn-dark px-2 py-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Share2 className="w-3 h-3" aria-hidden="true" />
              <span>More</span>
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-[#FF8FA3]">{errorMsg}</p>
          )}
        </div>
      </div>

      {/* Right: Live Collectible Reality Card Preview */}
      <div className="lg:col-span-7">
        <div className={`rounded-3xl overflow-hidden ${previewSurface}`}>
          {/* Top Branded Header + Jam Drip Edge */}
          <div className="relative">
            <div
              className={`px-6 py-4 flex items-center justify-between gap-3 border-b-2 border-[#1E1412] ${
                cardTheme === 'espresso' ? 'bg-[#D7192F]' : 'bg-[#1E1412]'
              }`}
            >
              <div className="flex items-center gap-3">
                <JammieMascotBadge size="sm" />
                <div>
                  <JammieWordmark heightClass="h-5 w-[90px]" className="text-[#FFF4E2]" />
                  <div className="font-mono text-[10px] text-[#FFF4E2]/85 uppercase tracking-wider">
                    Business Reality Card · {previewCard.stage} Stage
                  </div>
                </div>
              </div>
              <Lock className="w-4 h-4 text-[#4ADE80]" aria-hidden="true" />
            </div>

            {/* Decorative Strawberry Jam Drips */}
            <svg
              viewBox="0 0 400 22"
              preserveAspectRatio="none"
              className="w-full h-4 -mt-0.5 block pointer-events-none"
              aria-hidden="true"
            >
              <path
                d="M0 0 L400 0 L400 4 Q375 6 365 16 Q355 24 345 8 Q315 2 296 18 Q286 24 274 7 Q238 2 214 14 Q202 22 190 6 Q150 2 126 19 Q114 25 102 7 Q72 2 52 15 Q40 22 28 6 Q14 3 0 6 Z"
                fill={cardTheme === 'espresso' ? '#FF4259' : '#D7192F'}
              />
            </svg>
          </div>

          <div className="p-6 sm:p-8 pt-4 space-y-5">
            {previewCard.isUnverifiedDraft && (
              <div className="inline-flex items-center gap-2 rounded-full border border-[#F5A54A] bg-[#331A0F] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F5A54A]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F5A54A]" aria-hidden="true" />
                <span>Founder Input · AI Hypothesis (Unverified)</span>
              </div>
            )}
            <div className="space-y-1.5">
              <div
                className={`font-mono text-xs font-bold uppercase ${
                  cardTheme === 'cream' ? 'text-[#D7192F]' : 'text-[#FF8FA3]'
                }`}
              >
                {previewCard.marketCategory}
              </div>
              <h3 className="font-display text-4xl sm:text-5xl font-black uppercase leading-[0.95]">
                {previewCard.displayLabel}
              </h3>
              {previewCard.wittyHeadline && (
                <p className="text-base sm:text-lg font-bold pt-1 leading-snug">
                  &ldquo;{previewCard.wittyHeadline}&rdquo;
                </p>
              )}
            </div>

            <div className={`rounded-2xl p-5 space-y-2 ${previewInset}`}>
              <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase">
                <span
                  className={`inline-flex items-center gap-1 ${
                    cardTheme === 'espresso' ? 'text-[#FF8FA3]' : 'text-[#D7192F]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Memorable Discovery</span>
                </span>
                <span className="opacity-70">{previewCard.evidenceTag}</span>
              </div>
              <div className="font-display text-2xl font-black uppercase leading-tight">
                {previewCard.featuredDiscoveryTitle}
              </div>
              <p className="text-sm leading-relaxed opacity-90">
                {previewCard.featuredDiscoveryText}
              </p>
            </div>

            {!excludeSensitiveFindings && activeDiscovery.id !== 'blindspot' && (
              <div
                className={`rounded-xl px-4 py-3 border text-xs space-y-0.5 ${
                  cardTheme === 'strawberry'
                    ? 'bg-[#B3122A] border-[#FFF4E2]/30 text-[#FFF4E2]'
                    : cardTheme === 'espresso'
                      ? 'bg-[#160D0C] border-[#3F2D28] text-[#E6D8CE]'
                      : 'bg-[#FFF9F0] border-[#DFCBB1] text-[#1E1412]'
                }`}
              >
                <span className="font-mono text-[10px] font-bold uppercase opacity-80 block">
                  Surprising Blind Spot
                </span>
                <span className="font-bold">{reveals.blindSpot.title}</span>
              </div>
            )}

            <div>
              <div
                className={`font-mono text-xs font-bold uppercase ${
                  cardTheme === 'cream' ? 'text-[#6E5A4C]' : 'text-[#F5A54A]'
                }`}
              >
                Next 30-Day Bet
              </div>
              <p className="font-display text-xl font-black uppercase mt-1 leading-tight">
                {previewCard.nextMoveHeadline}
              </p>
            </div>
          </div>

          <div className="bg-[#160D0C] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs border-t-2 border-[#1E1412]">
            <span className="font-display text-sm font-extrabold uppercase tracking-wide text-[#F5A54A]">
              You know your business. See what the world sees.
            </span>
            <span className="font-mono text-[#FFF4E2]">jammie.ai</span>
          </div>
        </div>
      </div>
    </div>
  );
}

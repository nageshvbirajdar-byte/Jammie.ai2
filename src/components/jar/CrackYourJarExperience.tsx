import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  Lock,
  MessageCircle,
  RefreshCw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { recordPrototypeMetric, trackEvent } from '../../lib/analytics.ts';
import {
  buildFinalRealityCard,
  buildJarExperienceBundle,
} from '../../lib/jarEngine.ts';
import {
  formatWaitlistBadgeLabel,
  usePublicConfig,
} from '../../lib/publicConfig.ts';
import {
  buildInstagramCaption,
  buildLinkedInShareUrl,
  buildRealityShareMessage,
  buildRealityShareUrl,
  buildWhatsAppShareUrl,
  copyToClipboard,
  downloadRealityCardPng,
  type RealityCardExportFormat,
} from '../../lib/share.ts';
import { soundFx } from '../../lib/soundFx.ts';
import type {
  BusinessRealityCard,
  RealityCardTheme,
  RevealGateNumber,
  WorkspaceState,
} from '../../types/jammie.ts';
import { ArchetypeRevealStage } from './ArchetypeRevealStage.tsx';
import { BusinessLabelCardView } from './BusinessLabelCardView.tsx';
import { SaveTheSpreadGame } from './SaveTheSpreadGame.tsx';
import { SealedJarStage } from './SealedJarStage.tsx';

type JarFlowStage = 'sealed' | 'mini_game' | 'archetype' | 'card';

interface CrackYourJarExperienceProps {
  workspace: WorkspaceState;
  visitedGates: RevealGateNumber[];
  onExit: () => void;
  onInspectSpill?: (spillId: RevealGateNumber) => void;
  onUpdateBusinessInputs?: () => void;
  onSaveCard: (card: BusinessRealityCard) => void;
}

const EDITION_OPTIONS: {
  id: RealityCardTheme;
  label: string;
  swatch: string;
}[] = [
  { id: 'cream', label: 'Cream', swatch: 'bg-[#FFF4E2]' },
  { id: 'strawberry', label: 'Strawberry', swatch: 'bg-[#D7192F]' },
  { id: 'espresso', label: 'Espresso', swatch: 'bg-[#281B18]' },
];

function extractShareIdFromUrl(url: string): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.searchParams.get('ref') || parsed.searchParams.get('share') || undefined;
  } catch {
    return undefined;
  }
}

export function CrackYourJarExperience({
  workspace,
  visitedGates,
  onExit,
  onInspectSpill,
  onUpdateBusinessInputs,
  onSaveCard,
}: CrackYourJarExperienceProps) {
  const bundle = useMemo(
    () => buildJarExperienceBundle(workspace, visitedGates),
    [workspace, visitedGates]
  );
  const publicConfig = usePublicConfig();
  const waitlistLabel = formatWaitlistBadgeLabel(publicConfig);

  const hasSavedLabel = Boolean(workspace.savedRealityCard?.archetypeTitle);

  // If this workspace already has a generated final label, show it immediately and keep it stable
  const [stage, setStage] = useState<JarFlowStage>(
    hasSavedLabel ? 'card' : 'sealed'
  );
  const [shouldAnimateReveal, setShouldAnimateReveal] = useState<boolean>(
    !hasSavedLabel
  );
  const [cardSettled, setCardSettled] = useState<boolean>(hasSavedLabel);
  const [replayKey, setReplayKey] = useState(0);

  // Sound toggle defaults visually ON and tracks SoundFxManager state
  const [soundEnabled, setSoundEnabled] = useState<boolean>(soundFx.enabled);

  // Canonical persisted card state (never auto-cycles or regenerates silently)
  const [lockedCard, setLockedCard] = useState<BusinessRealityCard>(() => {
    if (workspace.savedRealityCard?.archetypeTitle) {
      return workspace.savedRealityCard;
    }
    return buildFinalRealityCard(bundle, workspace, {
      variantSeed: 0,
      cardTheme: workspace.savedRealityCard?.cardTheme || 'cream',
      hideBusinessName: workspace.savedRealityCard?.hideBusinessName ?? false,
      excludeSensitiveFindings:
        workspace.savedRealityCard?.excludeSensitiveFindings ?? false,
    });
  });

  // Track which generationId has already fired results_generated
  const recordedGenerationRef = useRef<Set<string>>(new Set());

  // Overlay sheets & share state
  const [shareOpen, setShareOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [publishingShare, setPublishingShare] = useState(false);
  const [shareUrl, setShareUrl] = useState<string>('');
  const [shareId, setShareId] = useState<string | undefined>(undefined);
  const [copiedLink, setCopiedLink] = useState(false);

  // Draft values inside Make It Mine before pressing Save
  const [draftTheme, setDraftTheme] = useState<RealityCardTheme>(
    lockedCard.cardTheme || 'cream'
  );
  const [draftHideName, setDraftHideName] = useState<boolean>(
    lockedCard.hideBusinessName
  );
  const [draftHideSensitive, setDraftHideSensitive] = useState<boolean>(
    lockedCard.excludeSensitiveFindings
  );
  const [draftBusinessName, setDraftBusinessName] = useState<string>(
    lockedCard.hideBusinessName ? bundle.businessName : lockedCard.displayLabel
  );
  const [draftTruthIdx, setDraftTruthIdx] = useState<number>(0);

  const onSaveCardRef = useRef(onSaveCard);
  onSaveCardRef.current = onSaveCard;

  useEffect(() => {
    const unsub = soundFx.subscribe(setSoundEnabled);
    trackEvent('jar_experience_started', {
      visitedCount: visitedGates.length,
    });
    return unsub;
  }, [workspace.workspaceId, visitedGates.length]);

  const recordGenerationOnce = useCallback((card: BusinessRealityCard) => {
    const genId =
      card.generationId || `gen_${card.id}_${card.variantSeed ?? 0}`;
    if (recordedGenerationRef.current.has(genId)) return;
    recordedGenerationRef.current.add(genId);
    recordPrototypeMetric('results_generated', genId);
  }, []);

  // If mounted directly onto an existing saved card, ensure generation was tracked (idempotent on backend too)
  useEffect(() => {
    if (hasSavedLabel && lockedCard.generationId) {
      recordGenerationOnce(lockedCard);
    }
  }, [hasSavedLabel, lockedCard, recordGenerationOnce]);

  const toggleSound = () => {
    const next = !soundEnabled;
    soundFx.enabled = next;
    setSoundEnabled(next);
    if (next) {
      soundFx.unlock();
      soundFx.playPop();
    }
  };

  // Called once when 3D reveal finishes settling
  const handleCardSettled = useCallback(() => {
    setCardSettled(true);
    onSaveCardRef.current(lockedCard);
    recordGenerationOnce(lockedCard);
  }, [lockedCard, recordGenerationOnce]);

  // Manual edition switch (never auto-rotates)
  const handleManualEditionSelect = (edition: RealityCardTheme) => {
    if (lockedCard.cardTheme === edition) return;
    const updated: BusinessRealityCard = {
      ...lockedCard,
      cardTheme: edition,
    };
    setLockedCard(updated);
    onSaveCardRef.current(updated);
    setShareUrl('');
    setShareId(undefined);
  };

  // Explicit regeneration 1: Try another label
  const handleTryAnotherLabel = () => {
    const nextVariant = (lockedCard.variantSeed ?? 0) + 1;
    const freshGenId = `gen_${workspace.workspaceId}_v${nextVariant}_${Date.now().toString(36)}`;
    const nextCard = buildFinalRealityCard(bundle, workspace, {
      generationId: freshGenId,
      variantSeed: nextVariant,
      cardTheme: lockedCard.cardTheme || 'cream',
      hideBusinessName: lockedCard.hideBusinessName,
      excludeSensitiveFindings: lockedCard.excludeSensitiveFindings,
      customBusinessName: lockedCard.hideBusinessName
        ? undefined
        : lockedCard.displayLabel,
    });
    setLockedCard(nextCard);
    onSaveCardRef.current(nextCard);
    recordGenerationOnce(nextCard);
    setShareUrl('');
    setShareId(undefined);
    setShouldAnimateReveal(true);
    setCardSettled(false);
    setReplayKey((k) => k + 1);
  };

  // Explicit regeneration 2: Refresh my card
  const handleRefreshCard = () => {
    const freshBundle = buildJarExperienceBundle(workspace, visitedGates);
    const freshGenId = `gen_${workspace.workspaceId}_r_${Date.now().toString(36)}`;
    const nextCard = buildFinalRealityCard(freshBundle, workspace, {
      generationId: freshGenId,
      variantSeed: 0,
      cardTheme: lockedCard.cardTheme || 'cream',
      hideBusinessName: lockedCard.hideBusinessName,
      excludeSensitiveFindings: lockedCard.excludeSensitiveFindings,
      customBusinessName: lockedCard.hideBusinessName
        ? undefined
        : lockedCard.displayLabel,
    });
    setLockedCard(nextCard);
    onSaveCardRef.current(nextCard);
    recordGenerationOnce(nextCard);
    setShareUrl('');
    setShareId(undefined);
    setShouldAnimateReveal(true);
    setCardSettled(false);
    setReplayKey((k) => k + 1);
  };

  // Publish sanitized public snapshot before generating /play?ref=<id> link
  const ensurePublishedShareUrl = useCallback(
    async (
      cardToPublish: BusinessRealityCard
    ): Promise<{ url: string; id?: string }> => {
      if (shareUrl) return { url: shareUrl, id: shareId };
      setPublishingShare(true);
      try {
        const response = await fetch('/api/share-cards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ card: cardToPublish }),
        });
        if (response.ok) {
          const data = (await response.json()) as {
            shareCard?: { id?: string };
          };
          if (data.shareCard?.id) {
            const fullUrl = buildRealityShareUrl(data.shareCard.id);
            setShareUrl(fullUrl);
            setShareId(data.shareCard.id);
            trackEvent('jar_label_shared_published', {
              shareId: data.shareCard.id,
              archetypeId: cardToPublish.archetypeId || bundle.archetype.id,
            });
            return { url: fullUrl, id: data.shareCard.id };
          }
        }
      } catch {
        // Fallback below
      } finally {
        setPublishingShare(false);
      }
      return { url: `${window.location.origin}/?ref=share` };
    },
    [shareUrl, shareId, bundle.archetype.id]
  );

  const recordShareAction = useCallback(
    (channel: string, resolvedShareId?: string) => {
      const nonce = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      recordPrototypeMetric(
        'shares_started',
        `sh_${channel}_${nonce}`,
        resolvedShareId
      );
    },
    []
  );

  const handleOpenShareSheet = async () => {
    setEditorOpen(false);
    setShareOpen(true);
    onSaveCardRef.current(lockedCard);
    if (!shareUrl) {
      await ensurePublishedShareUrl(lockedCard);
    }
  };

  const handleOpenEditor = () => {
    setShareOpen(false);
    setDraftTheme(lockedCard.cardTheme || 'cream');
    setDraftHideName(lockedCard.hideBusinessName);
    setDraftHideSensitive(lockedCard.excludeSensitiveFindings);
    setDraftBusinessName(
      lockedCard.hideBusinessName
        ? bundle.businessName
        : lockedCard.displayLabel
    );
    const matchingIdx = bundle.truthLineCandidates.findIndex(
      (c) => c === lockedCard.truthLine
    );
    setDraftTruthIdx(matchingIdx >= 0 ? matchingIdx : 0);
    setEditorOpen(true);
  };

  const handleSaveEditor = () => {
    const updatedTruth = draftHideSensitive
      ? bundle.sanitizedTruthLine
      : bundle.truthLineCandidates[draftTruthIdx] ||
        bundle.truthLineCandidates[0];
    const updatedCard: BusinessRealityCard = {
      ...lockedCard,
      cardTheme: draftTheme,
      hideBusinessName: draftHideName,
      excludeSensitiveFindings: draftHideSensitive,
      displayLabel: draftHideName
        ? 'AN INDEPENDENT FOUNDER'
        : draftBusinessName.trim() || bundle.businessName,
      featuredDiscoveryText: updatedTruth,
      truthLine: updatedTruth,
    };
    setLockedCard(updatedCard);
    onSaveCardRef.current(updatedCard);
    setShareUrl('');
    setShareId(undefined);
    setEditorOpen(false);
    setStatusNotice('Business Label updated.');
    window.setTimeout(() => setStatusNotice(null), 2600);
  };

  const handleDownloadCard = (
    format: RealityCardExportFormat = 'story',
    countAsShare = false
  ) => {
    const ok = downloadRealityCardPng(lockedCard, format, waitlistLabel);
    if (ok) {
      trackEvent('jar_label_downloaded', {
        format,
        archetypeId: lockedCard.archetypeId || bundle.archetype.id,
      });
      if (countAsShare) {
        recordShareAction(`dl_${format}`, shareId);
      }
      setStatusNotice('Business Label PNG downloaded.');
      window.setTimeout(() => setStatusNotice(null), 2600);
    }
  };

  const handleWhatsAppShare = async () => {
    const { url, id } = await ensurePublishedShareUrl(lockedCard);
    recordShareAction('whatsapp', id ?? extractShareIdFromUrl(url));
    window.open(
      buildWhatsAppShareUrl(lockedCard, url),
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleLinkedInShare = async () => {
    const { url, id } = await ensurePublishedShareUrl(lockedCard);
    recordShareAction('linkedin', id ?? extractShareIdFromUrl(url));
    window.open(
      buildLinkedInShareUrl(lockedCard, url),
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleInstagramShare = async () => {
    const { url, id } = await ensurePublishedShareUrl(lockedCard);
    recordShareAction('instagram', id ?? extractShareIdFromUrl(url));
    downloadRealityCardPng(lockedCard, 'story', waitlistLabel);
    const caption = buildInstagramCaption(lockedCard, url);
    await copyToClipboard(caption);

    // On mobile browsers supporting Web Share, let user pass caption/link to share sheet too (never claim auto-posting)
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: lockedCard.archetypeTitle || 'Jammie Business Label',
          text: caption,
        });
      } catch {
        // User dismissed native share; downloaded PNG + copied caption remain ready
      }
    }

    setStatusNotice(
      '9:16 portrait PNG downloaded & caption copied — open Instagram to post it manually.'
    );
    window.setTimeout(() => setStatusNotice(null), 4800);
  };

  const handleCopyShareLink = async () => {
    const { url, id } = await ensurePublishedShareUrl(lockedCard);
    recordShareAction('copy_link', id ?? extractShareIdFromUrl(url));
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) return;
    const { url, id } = await ensurePublishedShareUrl(lockedCard);
    recordShareAction('native', id ?? extractShareIdFromUrl(url));
    try {
      await navigator.share({
        title: `${lockedCard.archetypeTitle || 'Jammie Business Label'}`,
        text: buildRealityShareMessage(lockedCard, url),
        url,
      });
    } catch {
      // User canceled share sheet
    }
  };

  const previewCardInsideEditor: BusinessRealityCard = {
    ...lockedCard,
    cardTheme: draftTheme,
    hideBusinessName: draftHideName,
    excludeSensitiveFindings: draftHideSensitive,
    displayLabel: draftHideName
      ? 'AN INDEPENDENT FOUNDER'
      : draftBusinessName.trim() || bundle.businessName,
    truthLine: draftHideSensitive
      ? bundle.sanitizedTruthLine
      : bundle.truthLineCandidates[draftTruthIdx] ||
        bundle.truthLineCandidates[0],
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#120B0A] text-[#FFF4E2]">
      {/* Espresso + dramatic red spotlight ambient canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 50% 24%, rgba(215, 25, 47, 0.22) 0%, rgba(30, 20, 18, 0.94) 55%, #120B0A 100%)',
        }}
      />

      {/* Minimal Experience Chrome: ONLY Sound toggle + subtle Exit button */}
      <header className="relative z-30 mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[#3E2C27] bg-[#1E1412]/80 px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#E6D8CE] transition hover:border-[#FFF4E2] hover:text-[#FFF4E2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF4E2] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Exit</span>
        </button>

        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#CDBAB0]">
          {stage === 'sealed' && '01 · CRACK THE JAR'}
          {stage === 'mini_game' && '02 · SAVE THE SPREAD'}
          {stage === 'archetype' && '03 · YOUR LABEL'}
          {stage === 'card' && '04 · YOUR BUSINESS LABEL'}
        </span>

        <button
          type="button"
          onClick={toggleSound}
          aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          aria-pressed={soundEnabled}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[#3E2C27] bg-[#1E1412]/80 px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#E6D8CE] transition hover:border-[#F5A54A] hover:text-[#F5A54A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFF4E2] cursor-pointer"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="h-4 w-4 text-[#F5A54A]" />
              <span className="hidden sm:inline">Sound On</span>
            </>
          ) : (
            <>
              <VolumeX className="h-4 w-4" />
              <span className="hidden sm:inline">Muted</span>
            </>
          )}
        </button>
      </header>

      {/* Main Stage */}
      <main className="relative z-10 mx-auto max-w-5xl">
        {stage === 'sealed' && (
          <SealedJarStage
            bundle={bundle}
            onCrackComplete={() => {
              trackEvent('jar_cracked', { obstacleId: bundle.obstacle.id });
              setStage('mini_game');
            }}
          />
        )}

        {stage === 'mini_game' && (
          <SaveTheSpreadGame
            bundle={bundle}
            onComplete={() => {
              trackEvent('jar_spread_saved', {
                obstacleId: bundle.obstacle.id,
                archetypeId: bundle.archetype.id,
              });
              setStage('archetype');
            }}
          />
        )}

        {stage === 'archetype' && (
          <ArchetypeRevealStage
            bundle={bundle}
            onInspectSpill={onInspectSpill}
            onContinueToCard={() => {
              setShouldAnimateReveal(true);
              setCardSettled(false);
              setReplayKey((k) => k + 1);
              setStage('card');
            }}
          />
        )}

        {stage === 'card' && (
          <div className="flex flex-col items-center px-4 pb-14 pt-2 sm:px-6">
            <BusinessLabelCardView
              card={lockedCard}
              animateReveal={shouldAnimateReveal}
              replayKey={replayKey}
              shareId={shareId}
              onSettled={handleCardSettled}
              onReplay={() => {
                setShouldAnimateReveal(true);
                setCardSettled(false);
                setReplayKey((k) => k + 1);
              }}
            />

            {/* Actions directly below settled hero card */}
            {cardSettled && (
              <div className="mt-6 flex w-full max-w-[400px] flex-col gap-3">
                {/* Dominant Primary Share CTA */}
                <button
                  type="button"
                  onClick={handleOpenShareSheet}
                  className="jammie-btn-primary inline-flex min-h-[54px] w-full items-center justify-center gap-2 px-6 py-3.5 text-xl tracking-wider cursor-pointer"
                >
                  <Share2 className="h-5 w-5" aria-hidden="true" />
                  <span>SHARE MY LABEL</span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>

                {/* Manual Edition Picker (never auto-cycles) */}
                <div className="flex items-center justify-between gap-2 rounded-sm border border-[#3E2C27] bg-[#1E1412]/80 px-3 py-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#CDBAB0]">
                    Edition:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {EDITION_OPTIONS.map((edition) => {
                      const active = (lockedCard.cardTheme || 'cream') === edition.id;
                      return (
                        <button
                          key={edition.id}
                          type="button"
                          onClick={() => handleManualEditionSelect(edition.id)}
                          aria-pressed={active}
                          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                            active
                              ? 'border-[#FFF4E2] bg-[#FFF4E2] text-[#1E1412]'
                              : 'border-[#3E2C27] bg-[#140C0B] text-[#E6D8CE] hover:border-[#FF8FA3]'
                          }`}
                        >
                          <span
                            className={`h-2.5 w-2.5 rounded-full border border-[#1E1412] ${edition.swatch}`}
                          />
                          <span>{edition.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Secondary Download + Customize */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleDownloadCard('story', true)}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-sm border-2 border-[#FFF4E2] bg-[#1E1412] px-4 py-2.5 font-display text-base font-extrabold uppercase tracking-wider text-[#FFF4E2] transition hover:bg-[#2C1E1A] cursor-pointer"
                  >
                    <Download className="h-4 w-4 text-[#FF8FA3]" />
                    <span>DOWNLOAD CARD</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenEditor}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-sm border-2 border-[#4D3832] bg-[#1E1412] px-4 py-2.5 font-display text-base font-extrabold uppercase tracking-wider text-[#FFF4E2] transition hover:border-[#F5A54A] hover:text-[#F5A54A] cursor-pointer"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-[#F5A54A]" />
                    <span>MAKE IT MINE</span>
                  </button>
                </div>

                {/* Explicit manual regeneration actions only */}
                <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-[#342420] pt-3">
                  <button
                    type="button"
                    onClick={handleTryAnotherLabel}
                    className="inline-flex min-h-[36px] items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#E6D8CE] transition hover:text-[#F5A54A] cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#F5A54A]" />
                    <span>Try another label</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRefreshCard}
                    className="inline-flex min-h-[36px] items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#E6D8CE] transition hover:text-[#FF8FA3] cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#FF8FA3]" />
                    <span>Refresh my card</span>
                  </button>

                  {onUpdateBusinessInputs && (
                    <button
                      type="button"
                      onClick={onUpdateBusinessInputs}
                      className="inline-flex min-h-[36px] items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#CDBAB0] transition hover:text-[#FFF4E2] cursor-pointer"
                    >
                      <span>Update business inputs</span>
                    </button>
                  )}
                </div>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      setShouldAnimateReveal(true);
                      setStage('sealed');
                    }}
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#9D8C80] hover:text-[#FFF4E2] transition cursor-pointer"
                  >
                    Crack the jar experience again →
                  </button>
                </div>
              </div>
            )}

            {statusNotice && (
              <p
                role="status"
                aria-live="polite"
                className="mt-4 rounded-sm border border-[#F5A54A]/60 bg-[#281B18] px-4 py-2 text-center font-mono text-xs font-semibold text-[#FFDF9F]"
              >
                {statusNotice}
              </p>
            )}
          </div>
        )}
      </main>

      {/* SHARE MY LABEL Compact Sheet */}
      {shareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Share your Jammie Business Label"
        >
          <div className="w-full max-w-md border-t-4 border-[#1E1412] bg-[#FFF4E2] p-5 text-[#1E1412] shadow-[10px_10px_0px_#D7192F] sm:border-4 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#D7192F]">
                  SHARE YOUR BUSINESS LABEL
                </p>
                <h3 className="mt-1 font-display text-3xl font-black uppercase leading-none">
                  CHALLENGE ANOTHER FOUNDER
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="Close share sheet"
                className="inline-flex h-10 w-10 items-center justify-center rounded-sm border-2 border-[#1E1412] bg-white text-[#1E1412] hover:bg-[#F4E7D2] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Public Card Privacy Preview */}
            <div className="mt-4 rounded-sm border-2 border-[#1E1412] bg-[#F4E7D2] p-3.5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#1E1412]">
                <Lock className="h-3.5 w-3.5 text-[#D7192F]" />
                <span>ONLY THIS VISIBLE LABEL IS SHARED PUBLICLY</span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-[#3D2E29]">
                Public preview:{' '}
                <strong>
                  {lockedCard.hideBusinessName
                    ? 'AN INDEPENDENT FOUNDER'
                    : lockedCard.displayLabel}
                </strong>{' '}
                · {lockedCard.archetypeTitle} · Saved from{' '}
                {lockedCard.obstacleLabel}. Private spills and internal notes
                stay hidden.
              </p>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5">
              <button
                type="button"
                disabled={publishingShare}
                onClick={handleWhatsAppShare}
                className="flex min-h-[48px] items-center justify-between rounded-sm border-2 border-[#1E1412] bg-[#1E1412] px-4 py-2.5 text-left text-[#FFF4E2] transition hover:bg-[#2F211E] disabled:opacity-60 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold uppercase tracking-wider">
                  <MessageCircle className="h-4 w-4 text-[#F5A54A]" />
                  <span>Share on WhatsApp</span>
                </span>
                <ExternalLink className="h-4 w-4 opacity-80" />
              </button>

              <button
                type="button"
                disabled={publishingShare}
                onClick={handleLinkedInShare}
                className="flex min-h-[48px] items-center justify-between rounded-sm border-2 border-[#1E1412] bg-white px-4 py-2.5 text-left text-[#1E1412] transition hover:bg-[#F4E7D2] disabled:opacity-60 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold uppercase tracking-wider">
                  <Share2 className="h-4 w-4 text-[#D7192F]" />
                  <span>Share on LinkedIn</span>
                </span>
                <ExternalLink className="h-4 w-4 opacity-70" />
              </button>

              <button
                type="button"
                disabled={publishingShare}
                onClick={handleInstagramShare}
                className="flex min-h-[48px] items-center justify-between rounded-sm border-2 border-[#1E1412] bg-white px-4 py-2.5 text-left text-[#1E1412] transition hover:bg-[#F4E7D2] disabled:opacity-60 cursor-pointer"
              >
                <div>
                  <span className="inline-flex items-center gap-2 font-display text-lg font-extrabold uppercase tracking-wider">
                    <Instagram className="h-4 w-4 text-[#D7192F]" />
                    <span>Download for Instagram</span>
                  </span>
                  <p className="font-mono text-[10px] text-[#5C4942]">
                    Downloads 9:16 portrait PNG &amp; copies caption for manual upload
                  </p>
                </div>
                <Download className="h-4 w-4 shrink-0 opacity-70" />
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={publishingShare}
                  onClick={handleCopyShareLink}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-sm border-2 border-[#1E1412] bg-[#F4E7D2] px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#1E1412] hover:bg-[#EAD7BA] cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-4 w-4 text-[#D7192F]" />
                      <span>Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadCard('story', true)}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-sm border-2 border-[#1E1412] bg-[#F4E7D2] px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#1E1412] hover:bg-[#EAD7BA] cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Card</span>
                </button>
              </div>

              {typeof navigator !== 'undefined' &&
                typeof navigator.share === 'function' && (
                  <button
                    type="button"
                    disabled={publishingShare}
                    onClick={handleNativeShare}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-sm border-2 border-[#1E1412] bg-[#D7192F] px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#FFF4E2] hover:bg-[#B3122A] cursor-pointer"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>Native Share</span>
                  </button>
                )}
            </div>
          </div>
        </div>
      )}

      {/* MAKE IT MINE Optional Light Editor */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/80 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Make It Mine Business Label Editor"
        >
          <div className="my-auto w-full max-w-3xl border-t-4 border-[#1E1412] bg-[#FFF4E2] p-5 text-[#1E1412] shadow-[10px_10px_0px_#D7192F] sm:border-4 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#D7192F]">
                  MAKE IT MINE
                </p>
                <h3 className="mt-1 font-display text-3xl font-black uppercase leading-none">
                  CUSTOMIZE YOUR BUSINESS LABEL
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close editor"
                className="inline-flex h-10 w-10 items-center justify-center rounded-sm border-2 border-[#1E1412] bg-white text-[#1E1412] hover:bg-[#F4E7D2] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid gap-6 md:grid-cols-[1.15fr_0.85fr]">
              {/* Controls */}
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="jar-business-name-input"
                    className="block font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#1E1412]"
                  >
                    Business Name on Label
                  </label>
                  <input
                    id="jar-business-name-input"
                    type="text"
                    maxLength={48}
                    disabled={draftHideName}
                    value={draftHideName ? 'AN INDEPENDENT FOUNDER' : draftBusinessName}
                    onChange={(e) => setDraftBusinessName(e.target.value)}
                    className="mt-1.5 w-full rounded-sm border-2 border-[#1E1412] bg-white px-3 py-2 text-sm font-semibold text-[#1E1412] disabled:bg-[#EADBC4] disabled:text-[#6B544B]"
                  />
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#3D2E29]">
                    <input
                      type="checkbox"
                      checked={draftHideName}
                      onChange={(e) => setDraftHideName(e.target.checked)}
                      className="h-4 w-4 accent-[#D7192F]"
                    />
                    <span>Show as &ldquo;AN INDEPENDENT FOUNDER&rdquo; (anonymous)</span>
                  </label>
                </div>

                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#1E1412]">
                    Label Edition
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {EDITION_OPTIONS.map((edition) => {
                      const active = draftTheme === edition.id;
                      return (
                        <button
                          key={edition.id}
                          type="button"
                          onClick={() => setDraftTheme(edition.id)}
                          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-sm border-2 px-3 py-2 font-mono text-xs font-bold uppercase transition cursor-pointer ${
                            active
                              ? 'border-[#1E1412] bg-[#1E1412] text-[#FFF4E2]'
                              : 'border-[#1E1412]/35 bg-white text-[#1E1412] hover:border-[#1E1412]'
                          }`}
                        >
                          <span
                            className={`h-3 w-3 rounded-full border border-[#1E1412] ${edition.swatch}`}
                          />
                          <span>{edition.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#1E1412]">
                    Truth Line
                  </p>
                  <div className="mt-2 space-y-2">
                    {bundle.truthLineCandidates.map((candidate, idx) => {
                      const active = !draftHideSensitive && draftTruthIdx === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={draftHideSensitive}
                          onClick={() => setDraftTruthIdx(idx)}
                          className={`w-full rounded-sm border-2 p-2.5 text-left text-xs font-medium leading-snug transition disabled:opacity-50 cursor-pointer ${
                            active
                              ? 'border-[#D7192F] bg-white text-[#1E1412] shadow-[3px_3px_0px_#D7192F]'
                              : 'border-[#1E1412]/25 bg-[#F4E7D2] text-[#3D2E29] hover:border-[#1E1412]'
                          }`}
                        >
                          {candidate}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-sm border-2 border-[#1E1412]/30 bg-[#F4E7D2] p-3 text-xs font-semibold text-[#1E1412]">
                  <input
                    type="checkbox"
                    checked={draftHideSensitive}
                    onChange={(e) => setDraftHideSensitive(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#D7192F]"
                  />
                  <span>
                    Hide sensitive blind-spot detail (swaps in a safe public
                    positioning takeaway)
                  </span>
                </label>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="min-h-[44px] rounded-sm border-2 border-[#1E1412] bg-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#1E1412] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEditor}
                    className="jammie-btn-primary min-h-[44px] px-6 py-2 text-base cursor-pointer"
                  >
                    Save Label
                  </button>
                </div>
              </div>

              {/* Live Card Preview */}
              <div className="flex flex-col items-center justify-center rounded-sm border-2 border-[#1E1412] bg-[#1E1412] p-4">
                <p className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#FF8FA3]">
                  LIVE PREVIEW
                </p>
                <BusinessLabelCardView
                  card={previewCardInsideEditor}
                  compact
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

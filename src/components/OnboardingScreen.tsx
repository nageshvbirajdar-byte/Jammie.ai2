import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Globe,
  Loader2,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { trackEvent } from '../lib/analytics.ts';
import { soundFx } from '../lib/soundFx.ts';
import type {
  ConfirmedLocation,
  ExtractedSiteInfo,
  FounderProfile,
  FounderStage,
  ToasterDetectiveState,
} from '../types/jammie.ts';
import { LocationPickerMap } from './LocationPickerMap.tsx';
import { ToasterStage3D, type MascotGuideProp } from './ToasterStage3D.tsx';

interface OnboardingScreenProps {
  initialProfile?: FounderProfile | null;
  isSubmitting: boolean;
  onBack: () => void;
  onStartInvestigation: (profile: FounderProfile) => void;
}

type StoryStep = 1 | 2 | 3 | 4;

const STORY_STEPS: Array<{
  id: StoryStep;
  code: string;
  label: string;
}> = [
  { id: 1, code: '01', label: '01 — Your idea' },
  { id: 2, code: '02', label: '02 — Your stage' },
  { id: 3, code: '03', label: '03 — Your people' },
  { id: 4, code: '04', label: '04 — Your goal' },
];

const STAGE_STAMPS: Array<{
  value: FounderStage;
  title: string;
  tagline: string;
  tiltClass: string;
  accentBg: string;
  badgeColor: string;
}> = [
  {
    value: 'dreamer',
    title: 'DREAMER',
    tagline: 'Turning an idea into something real.',
    tiltClass: '-rotate-[1.5deg]',
    accentBg: 'from-[#FFF9EE] to-[#F6E6CA]',
    badgeColor: '#F5A54A',
  },
  {
    value: 'builder',
    title: 'BUILDER',
    tagline: 'Launched or gaining early traction.',
    tiltClass: 'rotate-[0.8deg]',
    accentBg: 'from-[#FFF9EE] to-[#F6E6CA]',
    badgeColor: '#D7192F',
  },
  {
    value: 'scaler',
    title: 'SCALER',
    tagline: 'Growing, expanding, or defending momentum.',
    tiltClass: '-rotate-[0.9deg]',
    accentBg: 'from-[#FFF9EE] to-[#F6E6CA]',
    badgeColor: '#1F7A3A',
  },
];

const GOAL_CHIPS: string[] = [
  'Will people understand what I offer?',
  'Who am I really competing with?',
  'Why would customers choose me?',
  'What should I improve before launch?',
  'What should I do next to grow?',
];

function StageStampSymbol({ stage, active }: { stage: FounderStage; active: boolean }) {
  const stroke = active ? '#FFF8EE' : '#1E1412';
  const fill = active ? '#FF8FA3' : '#D7192F';

  if (stage === 'dreamer') {
    return (
      <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill={fill} fillOpacity={active ? '0.32' : '0.14'} stroke={stroke} strokeWidth="2.5" strokeDasharray="4 3" />
        <path d="M24 11 L26.8 18.8 L35 20 L28.5 25 L30.2 33 L24 28.8 L17.8 33 L19.5 25 L13 20 L21.2 18.8 Z" fill={active ? '#FFF8EE' : '#F5A54A'} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (stage === 'builder') {
    return (
      <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
        <rect x="7" y="25" width="15" height="12" rx="3" fill={active ? '#FFF8EE' : '#F5A54A'} stroke={stroke} strokeWidth="2.4" />
        <rect x="26" y="25" width="15" height="12" rx="3" fill={active ? '#FF8FA3' : '#D7192F'} stroke={stroke} strokeWidth="2.4" />
        <rect x="16" y="11" width="16" height="12" rx="3" fill={active ? '#FFF8EE' : '#FFF4E2'} stroke={stroke} strokeWidth="2.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
      <circle cx="24" cy="24" r="19" fill={fill} fillOpacity={active ? '0.32' : '0.12'} stroke={stroke} strokeWidth="2.4" />
      <polygon points="24,10 30,24 24,20 18,24" fill={active ? '#FFF8EE' : '#D7192F'} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
      <polygon points="24,38 18,24 24,28 30,24" fill={active ? '#FF8FA3' : '#F5A54A'} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

export function OnboardingScreen({
  initialProfile,
  isSubmitting,
  onBack,
  onStartInvestigation,
}: OnboardingScreenProps) {
  const prefersReducedMotion = useReducedMotion();
  const [currentStep, setCurrentStep] = useState<StoryStep>(1);
  const [typingPulse, setTypingPulse] = useState(0);

  const [businessDescription, setBusinessDescription] = useState(
    initialProfile?.businessDescription ?? ''
  );
  const [stage, setStage] = useState<FounderStage>(
    initialProfile?.stage ?? 'builder'
  );
  const [targetCustomer, setTargetCustomer] = useState(
    initialProfile?.targetCustomer ?? ''
  );
  const [geography, setGeography] = useState(
    initialProfile?.geography ?? ''
  );
  const parseInitialGoalState = (): {
    chips: string[];
    custom: string;
  } => {
    if (!initialProfile) return { chips: [], custom: '' };
    const knownSet = new Set(GOAL_CHIPS);
    if (
      Array.isArray(initialProfile.selectedGoals) &&
      initialProfile.selectedGoals.length > 0
    ) {
      const chips = initialProfile.selectedGoals.filter((g) => knownSet.has(g));
      const parts = (initialProfile.primaryGoal ?? '')
        .split(/\s*·\s*/)
        .map((p) => p.trim())
        .filter((p) => p && !knownSet.has(p));
      return { chips, custom: parts.join(' · ') };
    }
    const rawParts = (initialProfile.primaryGoal ?? '')
      .split(/\s*·\s*/)
      .map((p) => p.trim())
      .filter(Boolean);
    const chips = rawParts.filter((p) => knownSet.has(p));
    const custom = rawParts.filter((p) => !knownSet.has(p)).join(' · ');
    return { chips, custom };
  };

  const initialGoalState = parseInitialGoalState();
  const [selectedGoals, setSelectedGoals] = useState<string[]>(
    initialGoalState.chips
  );
  const [customGoal, setCustomGoal] = useState(initialGoalState.custom);

  const combinedPrimaryGoal = [
    ...selectedGoals,
    customGoal.trim(),
  ]
    .filter(Boolean)
    .join(' · ');

  const [websiteUrl, setWebsiteUrl] = useState(initialProfile?.websiteUrl ?? '');
  const [showWebsiteInput, setShowWebsiteInput] = useState(
    Boolean(initialProfile?.websiteUrl || initialProfile?.extractedSite)
  );
  const [businessName, setBusinessName] = useState(
    initialProfile?.businessName ?? ''
  );
  const [industry, setIndustry] = useState(initialProfile?.industry ?? '');
  const [budgetRange, setBudgetRange] = useState(
    initialProfile?.budgetRange ?? ''
  );
  const [socialLinks, setSocialLinks] = useState(
    initialProfile?.socialLinks ?? ''
  );
  const [extractedSite, setExtractedSite] = useState<ExtractedSiteInfo | null>(
    initialProfile?.extractedSite ?? null
  );
  const [location, setLocation] = useState<ConfirmedLocation | null>(
    initialProfile?.location ?? null
  );
  const [showLocationEditor, setShowLocationEditor] = useState(
    Boolean(initialProfile?.location || initialProfile?.extractedSite?.detectedLocation)
  );
  const [showAllAnswersDrawer, setShowAllAnswersDrawer] = useState(false);

  const [isExtracting, setIsExtracting] = useState(false);
  const [extractMessage, setExtractMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const extractSessionRef = useRef(0);

  const hasAnyInput = Boolean(
    businessDescription ||
      targetCustomer ||
      geography ||
      selectedGoals.length > 0 ||
      customGoal ||
      websiteUrl ||
      businessName ||
      industry ||
      budgetRange ||
      socialLinks ||
      location
  );

  const bumpPulse = () => setTypingPulse((p) => p + 1);

  const handleToggleGoalChip = (chip: string) => {
    setSelectedGoals((prev) =>
      prev.includes(chip) ? prev.filter((item) => item !== chip) : [...prev, chip]
    );
    setValidationError(null);
    soundFx.playChoice(20);
    bumpPulse();
  };

  const handleClearForm = () => {
    extractSessionRef.current += 1;
    setBusinessDescription('');
    setStage('builder');
    setTargetCustomer('');
    setGeography('');
    setSelectedGoals([]);
    setCustomGoal('');
    setWebsiteUrl('');
    setShowWebsiteInput(false);
    setBusinessName('');
    setIndustry('');
    setBudgetRange('');
    setSocialLinks('');
    setExtractedSite(null);
    setLocation(null);
    setShowLocationEditor(false);
    setShowAllAnswersDrawer(false);
    setExtractMessage(null);
    setValidationError(null);
    setCurrentStep(1);
    soundFx.playScreenSwitch();
  };

  const handleWebsiteUrlChange = (nextVal: string) => {
    setWebsiteUrl(nextVal);
    setValidationError(null);
    bumpPulse();
    if (extractedSite) {
      const normalizedNext = nextVal.trim().toLowerCase();
      const normalizedPrev = extractedSite.url.toLowerCase();
      if (
        !normalizedNext ||
        !normalizedPrev.includes(normalizedNext.replace(/^https?:\/\//, ''))
      ) {
        setExtractedSite(null);
        setExtractMessage(null);
        if (location?.detectedFromUrl) {
          setLocation(null);
        }
      }
    }
  };

  const handleExtractWebsite = async (): Promise<ExtractedSiteInfo | null> => {
    const clean = websiteUrl.trim();
    if (!clean) return null;
    const reqId = extractSessionRef.current + 1;
    extractSessionRef.current = reqId;
    setIsExtracting(true);
    setExtractMessage(null);
    setValidationError(null);

    const prevExtractedUrl = extractedSite?.url;

    try {
      const res = await fetch('/api/extract-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: clean }),
      });
      if (reqId !== extractSessionRef.current) return null;

      const data = (await res.json()) as {
        site?: ExtractedSiteInfo;
        message?: string;
      };
      if (!res.ok || !data.site) {
        setExtractMessage(
          data.message ||
            'Could not inspect that URL right now. Tell Jammie your idea in a quick sentence above.'
        );
        setExtractedSite(null);
        if (location?.detectedFromUrl) {
          setLocation(null);
        }
        return null;
      }

      const isSwitchingSite = Boolean(
        prevExtractedUrl && prevExtractedUrl !== data.site.url
      );
      setExtractedSite(data.site);
      setWebsiteUrl(data.site.url);

      if (isSwitchingSite || !businessName.trim()) {
        setBusinessName(
          data.site.title
            ? data.site.title.split('|')[0].split('—')[0].trim().slice(0, 60)
            : ''
        );
      }
      if (isSwitchingSite || !businessDescription.trim()) {
        const nextDesc = [data.site.h1, data.site.description]
          .filter(Boolean)
          .join(' — ')
          .slice(0, 320);
        if (nextDesc || isSwitchingSite) {
          setBusinessDescription(nextDesc);
        }
      }
      if (isSwitchingSite) {
        setIndustry('');
        setTargetCustomer('');
        setSelectedGoals([]);
        setCustomGoal('');
      }

      const detected = data.site.detectedLocation;
      if (detected) {
        setShowLocationEditor(true);
        if (detected.cityRegion) {
          setGeography(detected.cityRegion);
        }
        setLocation({
          operationModel:
            detected.operationModelGuess !== 'unknown'
              ? detected.operationModelGuess
              : 'single_location',
          formattedAddress: detected.primaryAddress,
          cityRegion: detected.cityRegion || (isSwitchingSite ? '' : geography),
          country: detected.country,
          lat: detected.coordinates?.lat,
          lng: detected.coordinates?.lng,
          serviceAreas: detected.serviceAreas,
          branches: detected.branches.map((b, i) => ({
            label: i === 0 ? 'Primary' : `Branch ${i + 1}`,
            address: b,
          })),
          confirmedByFounder: false,
          detectedFromUrl: true,
          detectionConfidence: detected.confidence,
        });
      } else if (isSwitchingSite || location?.detectedFromUrl) {
        setLocation(null);
        if (isSwitchingSite) setGeography('');
      }

      setExtractMessage(`Read live public context from ${data.site.title}`);
      soundFx.playPop();
      trackEvent('url_extracted', {
        hasDescription: Boolean(data.site.description),
        hasDetectedLocation: Boolean(
          detected?.primaryAddress || detected?.cityRegion
        ),
      });
      bumpPulse();
      return data.site;
    } catch {
      setExtractMessage(
        'Network error inspecting that URL. You can write a quick description above instead.'
      );
      return null;
    } finally {
      setIsExtracting(false);
    }
  };

  const buildProfile = (): FounderProfile => ({
    businessDescription: businessDescription.trim(),
    stage,
    targetCustomer: targetCustomer.trim(),
    geography: geography.trim() || location?.cityRegion || 'Global / Online',
    primaryGoal: combinedPrimaryGoal,
    selectedGoals: selectedGoals.length > 0 ? selectedGoals : undefined,
    websiteUrl: websiteUrl.trim() || undefined,
    businessName: businessName.trim() || undefined,
    industry: industry.trim() || undefined,
    budgetRange: budgetRange.trim() || undefined,
    socialLinks: socialLinks.trim() || undefined,
    extractedSite,
    location,
  });

  const validateCurrentStep = (step: StoryStep): boolean => {
    if (step === 1) {
      if (businessDescription.trim().length < 8) {
        setValidationError(
          'Give Jammie at least a short sentence about what your business or idea does.'
        );
        return false;
      }
    } else if (step === 3) {
      if (targetCustomer.trim().length < 3) {
        setValidationError(
          'Tell Jammie who you are trying to help (even a quick guess works).'
        );
        return false;
      }
    } else if (step === 4) {
      if (selectedGoals.length === 0 && customGoal.trim().length < 4) {
        setValidationError(
          'Choose at least one focus area above or tell Jammie what you want answered first.'
        );
        return false;
      }
    }
    setValidationError(null);
    return true;
  };

  const handleContinue = async () => {
    if (currentStep === 1) {
      if (
        businessDescription.trim().length < 8 &&
        showWebsiteInput &&
        websiteUrl.trim().length >= 4 &&
        !extractedSite
      ) {
        const site = await handleExtractWebsite();
        const extractedText = site
          ? [site.h1, site.description].filter(Boolean).join(' — ').trim()
          : '';
        if (extractedText.length >= 8) {
          soundFx.playScreenSwitch();
          setCurrentStep(2);
          return;
        }
      }
      if (!validateCurrentStep(1)) return;
      soundFx.playScreenSwitch();
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      setValidationError(null);
      soundFx.playScreenSwitch();
      setCurrentStep(3);
      return;
    }

    if (currentStep === 3) {
      if (!validateCurrentStep(3)) return;
      soundFx.playScreenSwitch();
      setCurrentStep(4);
      return;
    }

    if (currentStep === 4) {
      if (!validateCurrentStep(4)) return;
      const profile = buildProfile();
      soundFx.playRevealStart();
      trackEvent('onboarding_completed', {
        stage: profile.stage,
        hasWebsite: Boolean(profile.websiteUrl),
        hasBudget: Boolean(profile.budgetRange),
        hasConfirmedLocation: Boolean(profile.location?.confirmedByFounder),
      });
      onStartInvestigation(profile);
    }
  };

  const handleBackNavigation = () => {
    setValidationError(null);
    if (currentStep === 1) {
      soundFx.playScreenSwitch();
      onBack();
      return;
    }
    soundFx.playScreenSwitch();
    setCurrentStep((prev) => (prev - 1) as StoryStep);
  };

  const mascotConfig: { mood: ToasterDetectiveState; guideProp: MascotGuideProp } =
    currentStep === 1
      ? {
          mood: isExtracting ? 'investigating' : 'listening',
          guideProp: 'loupe',
        }
      : currentStep === 2
        ? { mood: 'encouraging', guideProp: 'stamps' }
        : currentStep === 3
          ? { mood: 'thinking', guideProp: 'pin' }
          : selectedGoals.length > 0 || customGoal.trim().length >= 4
            ? { mood: 'celebrating', guideProp: 'jar' }
            : { mood: 'listening', guideProp: 'notebook' };

  const activeStepMeta = STORY_STEPS.find((s) => s.id === currentStep)!;

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { scale: 1.06, opacity: 0.78 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex flex-col justify-between min-h-[calc(100vh-5.5rem)] bg-gradient-to-b from-[#D1162C] via-[#C31026] to-[#A40B1D] text-[#FFF9F0] overflow-hidden"
    >
      {/* Faceted Geometric Crimson Backdrop Planes Matching Landing Page */}
      <svg
        viewBox="0 0 1440 820"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <defs>
          <radialGradient id="intakeWarmGlow" cx="50%" cy="32%" r="55%">
            <stop offset="0%" stopColor="#FF526A" stopOpacity="0.3" />
            <stop offset="65%" stopColor="#D1162C" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#7A0614" stopOpacity="0.3" />
          </radialGradient>
        </defs>
        <polygon points="0,0 520,0 210,440 0,320" fill="#E6223A" fillOpacity="0.28" />
        <polygon points="980,0 1440,0 1440,420 1140,510" fill="#9A091B" fillOpacity="0.32" />
        <polygon points="0,360 470,580 0,720" fill="#8C0717" fillOpacity="0.24" />
        <polygon points="1040,420 1440,280 1440,700 960,620" fill="#E01D35" fillOpacity="0.18" />
        <rect width="1440" height="820" fill="url(#intakeWarmGlow)" />
      </svg>

      {/* Top Subtle Back Control + 4-Step Story Progress Indicator */}
      <div className="relative z-20 max-w-4xl w-full mx-auto px-4 sm:px-6 pt-4 sm:pt-5 flex items-center justify-between gap-3">
        <button
          type="button"
          onMouseEnter={() => soundFx.playHover()}
          onClick={handleBackNavigation}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#FFF8EE]/90 hover:text-[#FFFFFF] px-2.5 py-1.5 rounded-full hover:bg-black/15 transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        {/* Desktop 4-Step Story Bar */}
        <nav
          aria-label="Story progress"
          className="hidden sm:flex items-center gap-1.5 bg-[#6E0613]/55 border border-[#FFF8EE]/25 rounded-full p-1 backdrop-blur-sm"
        >
          {STORY_STEPS.map((st) => {
            const isActive = st.id === currentStep;
            const isPast = st.id < currentStep;
            return (
              <button
                key={st.id}
                type="button"
                disabled={st.id > currentStep}
                onClick={() => {
                  if (st.id <= currentStep) {
                    setValidationError(null);
                    soundFx.playScreenSwitch();
                    setCurrentStep(st.id);
                  }
                }}
                className={`px-3 py-1 rounded-full font-mono text-[11px] font-bold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[#FFF8EE] text-[#B30E22] shadow-[0_2px_0_#1E1412]'
                    : isPast
                      ? 'text-[#FFF8EE] hover:bg-[#FFF8EE]/15 cursor-pointer'
                      : 'text-[#FFF8EE]/55 cursor-default'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </nav>

        {/* Mobile Concise Step Indicator */}
        <div
          aria-label={activeStepMeta.label}
          className="sm:hidden flex items-center gap-2 bg-[#6E0613]/65 border border-[#FFF8EE]/25 rounded-full px-3 py-1"
        >
          <span className="font-mono text-[11px] font-bold text-[#FFF8EE]">
            {activeStepMeta.label}
          </span>
        </div>
      </div>

      {/* Main Conversational Stage: Mascot Guide + Single Focused Step */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pt-2 pb-28 sm:pb-6">
        <div className="max-w-2xl w-full mx-auto flex flex-col items-center">
          {/* Animated Entry 3D Jammie Toaster Mascot Guide */}
          <motion.div
            initial={
              prefersReducedMotion
                ? false
                : { y: -32, scale: 0.82, rotate: -5, opacity: 0 }
            }
            animate={{ y: 0, scale: 1, rotate: 0, opacity: 1 }}
            transition={{
              type: 'spring',
              stiffness: 250,
              damping: 20,
              delay: prefersReducedMotion ? 0 : 0.1,
            }}
            className="relative flex items-center justify-center mb-1"
          >
            {/* Subtle decorative cream spark rays */}
            <svg
              viewBox="0 0 44 60"
              aria-hidden="true"
              className="w-7 h-10 sm:w-9 sm:h-12 -mr-1 text-[#FFF8EE]/85 drop-shadow-[0_3px_0_#6C0613]"
            >
              <line x1="36" y1="14" x2="12" y2="6" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              <line x1="34" y1="32" x2="8" y2="32" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              <line x1="36" y1="48" x2="14" y2="54" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            </svg>

            <div className="relative w-[158px] h-[126px] sm:w-[190px] sm:h-[148px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(255,248,238,0.26),transparent_70%)] blur-md"
              />
              <ToasterStage3D
                mood={mascotConfig.mood}
                guideProp={mascotConfig.guideProp}
                typingPulse={typingPulse}
                compact
                frameless
                showPlaques={false}
              />
            </div>

            <svg
              viewBox="0 0 44 60"
              aria-hidden="true"
              className="w-7 h-10 sm:w-9 sm:h-12 -ml-1 text-[#FFF8EE]/85 drop-shadow-[0_3px_0_#6C0613]"
            >
              <line x1="8" y1="14" x2="32" y2="6" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              <line x1="10" y1="32" x2="36" y2="32" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              <line x1="8" y1="48" x2="30" y2="54" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </motion.div>

          {/* Animated Single-Step Conversation Content */}
          <AnimatePresence mode="wait">
            {currentStep === 1 && (
              <motion.section
                key="step-1"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: 0.28, delay: prefersReducedMotion ? 0 : 0.08 }}
                className="w-full space-y-5 text-center"
              >
                <div className="space-y-1.5">
                  <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-black uppercase tracking-tight leading-[0.94] text-[#FFF9F0] jammie-text-3d">
                    WHAT ARE WE INVESTIGATING?
                  </h1>
                  <p className="text-sm sm:text-base font-medium text-[#FFF8EE]/90">
                    Start with the simple version. Jammie will ask only what it needs.
                  </p>
                </div>

                {/* Friendly Cream Story Card */}
                <div className="rounded-3xl border-[2.5px] border-[#1E1412] bg-[#FFF8EE] text-[#1E1412] shadow-[0_8px_0_#5E0510,0_24px_44px_rgba(24,3,6,0.36)] p-5 sm:p-7 text-left space-y-4">
                  <div className="space-y-2">
                    <label
                      htmlFor="business-desc"
                      className="block text-base sm:text-lg font-extrabold text-[#1E1412]"
                    >
                      Tell us what your business or idea does.
                    </label>
                    <textarea
                      id="business-desc"
                      rows={3}
                      value={businessDescription}
                      onChange={(e) => {
                        setBusinessDescription(e.target.value);
                        setValidationError(null);
                        bumpPulse();
                      }}
                      placeholder="“A neighbourhood sourdough bakery with pre-order morning pickup.”"
                      className="w-full px-4 py-3.5 rounded-2xl border-2 border-[#1E1412] bg-white text-base text-[#1E1412] placeholder:text-[#7E6C5E] focus:outline-none focus:ring-3 focus:ring-[#D7192F]/30 shadow-[inset_0_2px_4px_rgba(30,20,18,0.06)]"
                    />
                  </div>

                  {/* Single Optional Link to Reveal Website Input */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowWebsiteInput((v) => !v)}
                      className="text-sm font-bold text-[#B30E22] hover:text-[#1E1412] underline underline-offset-4 cursor-pointer transition-colors"
                    >
                      {showWebsiteInput
                        ? 'Hide website link'
                        : 'I have a website instead →'}
                    </button>

                    <AnimatePresence>
                      {showWebsiteInput && (
                        <motion.div
                          initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 pt-3 border-t border-[#DFCBB1] space-y-2.5">
                            <label
                              htmlFor="website-quick-input"
                              className="block text-xs sm:text-sm font-bold text-[#3D2E29]"
                            >
                              Paste your website and Jammie will help fill in the basics.
                            </label>
                            <div className="flex flex-col sm:flex-row gap-2.5">
                              <div className="relative flex-1">
                                <Globe
                                  className="w-4 h-4 text-[#6E5A4C] absolute left-3.5 top-1/2 -translate-y-1/2"
                                  aria-hidden="true"
                                />
                                <input
                                  id="website-quick-input"
                                  type="url"
                                  value={websiteUrl}
                                  onChange={(e) =>
                                    handleWebsiteUrlChange(e.target.value)
                                  }
                                  placeholder="https://yourcompany.com"
                                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border-2 border-[#1E1412] bg-white text-sm text-[#1E1412] placeholder:text-[#8E7C6E] focus:outline-none focus:ring-2 focus:ring-[#D7192F]/25"
                                />
                              </div>
                              <button
                                type="button"
                                onMouseEnter={() => soundFx.playHover()}
                                onClick={() => void handleExtractWebsite()}
                                disabled={isExtracting || !websiteUrl.trim()}
                                className="jammie-btn-secondary px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 shrink-0"
                              >
                                {isExtracting ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                                    <span>Reading...</span>
                                  </>
                                ) : (
                                  <span>Auto-Fill from Site</span>
                                )}
                              </button>
                            </div>
                            {extractMessage && (
                              <p className="text-xs font-semibold text-[#1F7A3A]">
                                {extractMessage}
                              </p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {validationError && (
                    <p className="text-sm font-bold text-[#B30E22]" role="alert">
                      {validationError}
                    </p>
                  )}

                  <p className="text-xs font-medium text-[#5D4B40]">
                    Takes about 30 seconds. You can edit anything Jammie understands.
                  </p>
                </div>
              </motion.section>
            )}

            {currentStep === 2 && (
              <motion.section
                key="step-2"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: 0.28 }}
                className="w-full space-y-6 text-center"
              >
                <div className="space-y-1.5">
                  <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-black uppercase tracking-tight leading-[0.94] text-[#FFF9F0] jammie-text-3d">
                    WHERE ARE YOU RIGHT NOW?
                  </h1>
                  <p className="text-sm sm:text-base font-medium text-[#FFF8EE]/90">
                    Pick the stage stamp that feels closest today.
                  </p>
                </div>

                {/* Three Expressive Jammie-Themed Stage Stamps */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 pt-1">
                  {STAGE_STAMPS.map((opt) => {
                    const active = stage === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onMouseEnter={() => soundFx.playHover()}
                        onClick={() => {
                          setStage(opt.value);
                          soundFx.playChoice(20);
                          bumpPulse();
                        }}
                        aria-pressed={active}
                        className={`relative group rounded-[2rem] border-[2.5px] border-[#1E1412] p-5 sm:p-6 flex flex-col items-center text-center cursor-pointer transition-all duration-200 ${opt.tiltClass} ${
                          active
                            ? 'bg-gradient-to-b from-[#1E1412] to-[#2F211E] text-[#FFF8EE] -translate-y-1.5 scale-[1.03] shadow-[0_10px_0_#5E0510,0_22px_36px_rgba(18,4,6,0.45)]'
                            : `bg-gradient-to-b ${opt.accentBg} text-[#1E1412] shadow-[0_7px_0_#5E0510,0_16px_28px_rgba(24,3,6,0.3)] hover:-translate-y-1`
                        }`}
                      >
                        {/* Perforated Stamp Inner Dashed Seal */}
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-2 rounded-[1.5rem] border border-dashed ${
                            active ? 'border-[#FF8FA3]/55' : 'border-[#1E1412]/25'
                          }`}
                        />

                        {/* Selected Wax Seal Check */}
                        {active && (
                          <span className="absolute -top-2.5 -right-2.5 w-8 h-8 rounded-full bg-[#1F7A3A] text-white border-2 border-[#1E1412] flex items-center justify-center shadow-[0_3px_0_#1E1412]">
                            <Check className="w-4 h-4" aria-hidden="true" />
                          </span>
                        )}

                        <div className="relative z-10 flex flex-col items-center gap-2.5">
                          <StageStampSymbol stage={opt.value} active={active} />
                          <div className="font-display text-3xl font-black uppercase tracking-wide leading-none">
                            {opt.title}
                          </div>
                          <p
                            className={`text-xs sm:text-sm font-medium leading-snug ${
                              active ? 'text-[#F6E6CA]' : 'text-[#4B3B32]'
                            }`}
                          >
                            {opt.tagline}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.section>
            )}

            {currentStep === 3 && (
              <motion.section
                key="step-3"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: 0.28 }}
                className="w-full space-y-5 text-center"
              >
                <div className="space-y-1.5">
                  <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-black uppercase tracking-tight leading-[0.94] text-[#FFF9F0] jammie-text-3d">
                    WHO SHOULD WE SEE THIS THROUGH?
                  </h1>
                </div>

                <div className="rounded-3xl border-[2.5px] border-[#1E1412] bg-[#FFF8EE] text-[#1E1412] shadow-[0_8px_0_#5E0510,0_24px_44px_rgba(24,3,6,0.36)] p-5 sm:p-7 text-left space-y-5">
                  {/* Question 1: Who */}
                  <div className="space-y-2">
                    <label
                      htmlFor="target-customer"
                      className="block text-base sm:text-lg font-extrabold text-[#1E1412]"
                    >
                      Who are you trying to help?
                    </label>
                    <input
                      id="target-customer"
                      type="text"
                      value={targetCustomer}
                      onChange={(e) => {
                        setTargetCustomer(e.target.value);
                        setValidationError(null);
                        bumpPulse();
                      }}
                      placeholder="e.g., Busy neighborhood families, solo design studios"
                      className="w-full px-4 py-3.5 rounded-2xl border-2 border-[#1E1412] bg-white text-base text-[#1E1412] placeholder:text-[#7E6C5E] focus:outline-none focus:ring-3 focus:ring-[#D7192F]/30"
                    />
                  </div>

                  {/* Question 2: Where (Optional + Pin Map Toggle) */}
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <label
                        htmlFor="geography"
                        className="block text-base sm:text-lg font-extrabold text-[#1E1412]"
                      >
                        Where are they?
                      </label>
                      <span className="text-xs font-semibold text-[#6E5A4C]">
                        Optional
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        id="geography"
                        type="text"
                        value={geography}
                        onChange={(e) => {
                          setGeography(e.target.value);
                          bumpPulse();
                        }}
                        placeholder="e.g., Brooklyn NY, Austin TX, or Online / Global"
                        className="flex-1 px-4 py-3 rounded-2xl border-2 border-[#1E1412] bg-white text-base text-[#1E1412] placeholder:text-[#7E6C5E] focus:outline-none focus:ring-3 focus:ring-[#D7192F]/30"
                      />
                      <button
                        type="button"
                        onMouseEnter={() => soundFx.playHover()}
                        onClick={() => setShowLocationEditor((v) => !v)}
                        className="jammie-btn-secondary px-4 py-3 rounded-2xl text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <MapPin className="w-4 h-4 text-[#D7192F]" aria-hidden="true" />
                        <span>
                          {showLocationEditor ? 'Hide Map' : 'Pin a location'}
                        </span>
                      </button>
                    </div>

                    <p className="text-xs font-medium text-[#5D4B40]">
                      Location helps Jammie identify nearby alternatives.
                    </p>
                  </div>

                  {showLocationEditor && (
                    <LocationPickerMap
                      value={location}
                      detectedLocation={extractedSite?.detectedLocation}
                      geographyFallback={geography}
                      onChange={(nextLoc, cityText) => {
                        setLocation(nextLoc);
                        if (cityText) setGeography(cityText);
                        bumpPulse();
                      }}
                    />
                  )}

                  {validationError && (
                    <p className="text-sm font-bold text-[#B30E22]" role="alert">
                      {validationError}
                    </p>
                  )}
                </div>
              </motion.section>
            )}

            {currentStep === 4 && (
              <motion.section
                key="step-4"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: 0.28 }}
                className="w-full space-y-5 text-center"
              >
                <div className="space-y-1.5">
                  <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-black uppercase tracking-tight leading-[0.94] text-[#FFF9F0] jammie-text-3d">
                    WHAT DO YOU WANT ANSWERED FIRST?
                  </h1>
                  <p className="text-sm sm:text-base font-medium text-[#FFF8EE]/90">
                    What is the biggest thing you need to figure out right now?
                  </p>
                </div>

                <div className="rounded-3xl border-[2.5px] border-[#1E1412] bg-[#FFF8EE] text-[#1E1412] shadow-[0_8px_0_#5E0510,0_24px_44px_rgba(24,3,6,0.36)] p-5 sm:p-7 text-left space-y-4">
                  {/* Accessible Multi-Select Prompt Chips */}
                  <div
                    role="group"
                    aria-label="Focus areas to investigate first"
                    className="flex flex-wrap gap-2.5"
                  >
                    {GOAL_CHIPS.map((chip) => {
                      const active = selectedGoals.includes(chip);
                      return (
                        <button
                          key={chip}
                          type="button"
                          role="checkbox"
                          aria-checked={active}
                          onMouseEnter={() => soundFx.playHover()}
                          onClick={() => handleToggleGoalChip(chip)}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold border-2 transition-all cursor-pointer ${
                            active
                              ? 'border-[#1E1412] bg-[#C81127] text-[#FFF8EE] shadow-[0_3px_0_#1E1412] -translate-y-0.5'
                              : 'border-[#1E1412]/30 bg-[#F4E7D2] text-[#1E1412] hover:border-[#1E1412] hover:bg-white'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                              active
                                ? 'bg-[#FFF8EE] border-[#1E1412] text-[#C81127]'
                                : 'bg-white/70 border-[#1E1412]/35'
                            }`}
                          >
                            {active ? (
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            ) : (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#1E1412]/20" />
                            )}
                          </span>
                          <span>{chip}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Live Multi-Select Summary */}
                  <div className="flex items-center justify-between gap-2 text-xs font-mono font-bold">
                    <span
                      aria-live="polite"
                      className={
                        selectedGoals.length > 0
                          ? 'text-[#B30E22]'
                          : 'text-[#6E5A4C]'
                      }
                    >
                      {selectedGoals.length > 0
                        ? `${selectedGoals.length} ${selectedGoals.length === 1 ? 'question' : 'questions'} selected`
                        : 'Choose at least one focus area'}
                    </span>
                    {selectedGoals.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedGoals([]);
                          soundFx.playScreenSwitch();
                        }}
                        className="text-[#6E5A4C] hover:text-[#1E1412] underline underline-offset-4 cursor-pointer"
                      >
                        Clear picks
                      </button>
                    )}
                  </div>

                  {/* Custom Words Input */}
                  <div className="space-y-1.5 pt-1">
                    <label
                      htmlFor="primary-goal"
                      className="block text-xs sm:text-sm font-extrabold text-[#3D2E29]"
                    >
                      Or tell Jammie in your own words
                    </label>
                    <textarea
                      id="primary-goal"
                      rows={2}
                      value={customGoal}
                      onChange={(e) => {
                        setCustomGoal(e.target.value);
                        setValidationError(null);
                        bumpPulse();
                      }}
                      placeholder="e.g., Stand out from neighborhood cafes and get my first 25 repeat orders."
                      className="w-full px-4 py-3 rounded-2xl border-2 border-[#1E1412] bg-white text-base text-[#1E1412] placeholder:text-[#7E6C5E] focus:outline-none focus:ring-3 focus:ring-[#D7192F]/30"
                    />
                  </div>

                  {validationError && (
                    <p className="text-sm font-bold text-[#B30E22]" role="alert">
                      {validationError}
                    </p>
                  )}

                  {/* Progressive Disclosure: Edit All Answers & Optional Context */}
                  <div className="pt-2 border-t border-[#DFCBB1]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAllAnswersDrawer((v) => !v)}
                        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#B30E22] hover:text-[#1E1412] cursor-pointer"
                      >
                        <span>
                          {showAllAnswersDrawer
                            ? 'Hide answer summary & optional details'
                            : 'Review answers or add name, category & budget'}
                        </span>
                        {showAllAnswersDrawer ? (
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>

                      {hasAnyInput && (
                        <button
                          type="button"
                          onClick={handleClearForm}
                          className="text-xs font-semibold text-[#6E5A4C] hover:text-[#1E1412] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>

                    {showAllAnswersDrawer && (
                      <div className="mt-4 space-y-4 rounded-2xl bg-[#F4E7D2] border border-[#DFCBB1] p-4 text-xs sm:text-sm">
                        {/* Quick Jump Edit Summary */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                          <button
                            type="button"
                            onClick={() => setCurrentStep(1)}
                            className="text-left rounded-xl bg-white border border-[#DFCBB1] hover:border-[#1E1412] p-2.5 cursor-pointer"
                          >
                            <div className="font-mono font-bold text-[#B30E22] uppercase">
                              01 · Edit Idea
                            </div>
                            <div className="text-[#1E1412] font-medium line-clamp-2 mt-0.5">
                              {businessDescription || 'Add description'}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setCurrentStep(2)}
                            className="text-left rounded-xl bg-white border border-[#DFCBB1] hover:border-[#1E1412] p-2.5 cursor-pointer"
                          >
                            <div className="font-mono font-bold text-[#B30E22] uppercase">
                              02 · Edit Stage
                            </div>
                            <div className="text-[#1E1412] font-bold uppercase mt-0.5">
                              {stage}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setCurrentStep(3)}
                            className="text-left rounded-xl bg-white border border-[#DFCBB1] hover:border-[#1E1412] p-2.5 cursor-pointer"
                          >
                            <div className="font-mono font-bold text-[#B30E22] uppercase">
                              03 · Edit People
                            </div>
                            <div className="text-[#1E1412] font-medium line-clamp-2 mt-0.5">
                              {targetCustomer || 'Add audience'} ·{' '}
                              {geography || location?.cityRegion || 'Global'}
                            </div>
                          </button>
                        </div>

                        {/* Optional Metadata Fields Preserved */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor="biz-name-quick"
                              className="block text-xs font-bold text-[#3D2E29] mb-1"
                            >
                              Business name (optional)
                            </label>
                            <input
                              id="biz-name-quick"
                              type="text"
                              value={businessName}
                              onChange={(e) => setBusinessName(e.target.value)}
                              placeholder="e.g., CrumbCraft Bakery"
                              className="w-full px-3 py-2 rounded-xl border border-[#1E1412]/35 bg-white text-xs text-[#1E1412]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="biz-category-quick"
                              className="block text-xs font-bold text-[#3D2E29] mb-1"
                            >
                              Category / Industry (optional)
                            </label>
                            <input
                              id="biz-category-quick"
                              type="text"
                              value={industry}
                              onChange={(e) => setIndustry(e.target.value)}
                              placeholder="e.g., Artisan Bakery, B2B SaaS"
                              className="w-full px-3 py-2 rounded-xl border border-[#1E1412]/35 bg-white text-xs text-[#1E1412]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="biz-budget"
                              className="block text-xs font-bold text-[#3D2E29] mb-1"
                            >
                              Monthly marketing budget (optional)
                            </label>
                            <input
                              id="biz-budget"
                              type="text"
                              value={budgetRange}
                              onChange={(e) => setBudgetRange(e.target.value)}
                              placeholder="e.g., $0 organic, $500/mo"
                              className="w-full px-3 py-2 rounded-xl border border-[#1E1412]/35 bg-white text-xs text-[#1E1412]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="biz-social"
                              className="block text-xs font-bold text-[#3D2E29] mb-1"
                            >
                              Social handle or community (optional)
                            </label>
                            <input
                              id="biz-social"
                              type="text"
                              value={socialLinks}
                              onChange={(e) => setSocialLinks(e.target.value)}
                              placeholder="e.g., @crumbcraft on Instagram"
                              className="w-full px-3 py-2 rounded-xl border border-[#1E1412]/35 bg-white text-xs text-[#1E1412]"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Rising Sculpted Cream Horizon Floor + Primary Action Button */}
      <motion.section
        initial={prefersReducedMotion ? false : { y: 76, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{
          duration: 0.44,
          delay: prefersReducedMotion ? 0 : 0.05,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="fixed bottom-0 inset-x-0 sm:static z-30"
      >
        <div className="hidden sm:block relative w-full overflow-hidden leading-none">
          <svg
            viewBox="0 0 1440 72"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="w-full h-10 sm:h-12 block"
          >
            <path
              d="M0,62 Q720,-10 1440,62 L1440,72 L0,72 Z"
              fill="#5A040E"
              fillOpacity="0.2"
            />
            <path
              d="M0,66 Q720,0 1440,66 L1440,72 L0,72 Z"
              fill="#FFF8EE"
            />
            <path
              d="M0,66 Q720,0 1440,66"
              fill="none"
              stroke="#1E1412"
              strokeWidth="3"
            />
          </svg>
        </div>

        <div className="bg-[#FFF8EE] text-[#1E1412] border-t-2 border-[#1E1412] sm:border-t-0 px-4 sm:px-6 py-3.5 sm:pb-8 sm:pt-1 flex flex-col items-center text-center gap-2.5">
          <button
            type="button"
            disabled={isSubmitting || isExtracting}
            onMouseEnter={() => soundFx.playHover()}
            onClick={() => void handleContinue()}
            className="jammie-pill-3d w-full sm:w-auto px-9 sm:px-12 py-3.5 rounded-full font-display font-extrabold text-xl sm:text-2xl tracking-wide inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap min-h-[54px] disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span>Starting Investigation...</span>
              </>
            ) : currentStep === 4 ? (
              <>
                <span>OPEN THE FIVE SPILLS</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </>
            ) : (
              <>
                <span>Continue</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </>
            )}
          </button>

          {currentStep === 4 && (
            <p className="text-[11px] sm:text-xs font-medium text-[#4B3B32]">
              Jammie will separate evidence, founder input, and AI hypotheses.
            </p>
          )}
        </div>
      </motion.section>
    </motion.div>
  );
}

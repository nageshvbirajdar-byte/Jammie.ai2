import type {
  BusinessRealityCard,
  RealityCardTheme,
} from '../types/jammie.ts';

export const JAMMIE_SITE_URL = 'https://jammie.ai';

export function sanitizeExternalHref(raw?: string): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function buildWittyPersonalityCandidates(
  card: Pick<
    BusinessRealityCard,
    'stage' | 'marketCategory' | 'featuredDiscoveryTitle' | 'excludeSensitiveFindings'
  > & { topCompetitorName?: string }
): string[] {
  const cat = card.marketCategory || 'my market';
  if (card.excludeSensitiveFindings) {
    return [
      `Checked what the outside world actually sees in ${cat}. Spoilers: eye-opening.`,
      `Running my 30-day outside-in bet instead of guessing in ${cat}.`,
      `Turns out strangers decode your positioning faster than your pitch deck.`,
    ];
  }
  const titleHint = card.featuredDiscoveryTitle.replace(/\.$/, '');
  const rivalLine = card.topCompetitorName
    ? `Turns out, your real rival in ${cat} isn't just ${card.topCompetitorName}.`
    : `Turns out, your biggest competitor isn't who you thought.`;
  return [
    rivalLine,
    `Thought I had ${cat} figured out — then Jammie spilled "${titleHint}".`,
    `What insiders assume vs. what buyers actually notice in ${cat}.`,
    `Plot twist: my ${card.stage}-stage wake-up call was "${titleHint}".`,
  ];
}

export function buildRealityShareUrl(
  shareId: string,
  currentHref?: string
): string {
  const fallbackOrigin = JAMMIE_SITE_URL;
  const raw =
    currentHref ??
    (typeof window !== 'undefined' ? window.location.href : fallbackOrigin);
  try {
    const url = new URL(raw);
    return `${url.origin}/play?ref=${encodeURIComponent(shareId)}`;
  } catch {
    return `${fallbackOrigin}/play?ref=${encodeURIComponent(shareId)}`;
  }
}

export function buildRealityShareMessage(
  card: BusinessRealityCard,
  shareUrl: string
): string {
  if (card.archetypeTitle) {
    const cleanObstacle = (card.obstacleLabel || 'TOO VAGUE').replace(
      /^LIKELY FRICTION:\s*/i,
      ''
    );
    return (
      `Jammie said my business is ${card.archetypeTitle}. I saved my spread from "${cleanObstacle}." What would Jammie find in yours?\n\n` +
      `${shareUrl}`
    );
  }
  const hook =
    card.wittyHeadline?.trim() ||
    `${card.displayLabel} just ran a Jammie Outside-In Reveal (${card.marketCategory}).`;
  return (
    `${hook}\n\n` +
    `Discovery: "${card.featuredDiscoveryTitle}" — ${card.featuredDiscoveryText}\n` +
    `Next move: ${card.nextMoveHeadline}\n\n` +
    `See what the world sees in your business (30 seconds): ${shareUrl}`
  );
}

export function buildWhatsAppShareUrl(
  card: BusinessRealityCard,
  shareUrl: string
): string {
  const text = buildRealityShareMessage(card, shareUrl);
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildLinkedInShareUrl(
  card: BusinessRealityCard,
  shareUrl: string
): string {
  if (card.archetypeTitle) {
    const cleanObstacle = (card.obstacleLabel || 'TOO VAGUE').replace(
      /^LIKELY FRICTION:\s*/i,
      ''
    );
    const text = `Jammie said my business is ${card.archetypeTitle}. I saved my spread from "${cleanObstacle}." What would Jammie find in yours? ${shareUrl}`;
    return `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`;
  }
  const text = buildRealityShareMessage(card, shareUrl);
  return `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`;
}

export function buildInstagramCaption(
  card: BusinessRealityCard,
  shareUrl: string
): string {
  if (card.archetypeTitle) {
    const cleanObstacle = (card.obstacleLabel || 'TOO VAGUE').replace(
      /^LIKELY FRICTION:\s*/i,
      ''
    );
    const truth = card.truthLine || card.featuredDiscoveryText;
    const bet = card.nextMove || card.nextMoveHeadline;
    return (
      `Jammie said my business is ${card.archetypeTitle}. I saved my spread from "${cleanObstacle}." What would Jammie find in yours?\n\n` +
      `${truth}\n` +
      `NEXT BET: ${bet}\n\n` +
      `Crack yours: ${shareUrl}\n#JammieAI #CrackYourBusinessJar #FounderLabel`
    );
  }
  const hook =
    card.wittyHeadline?.trim() ||
    `${card.displayLabel} — Business Reality Card (${card.marketCategory})`;
  return (
    `${hook}\n\n` +
    `What the world sees: ${card.featuredDiscoveryTitle}\n` +
    `${card.featuredDiscoveryText}\n\n` +
    `Next 30-day bet: ${card.nextMoveHeadline}\n` +
    `Run yours in 30s: ${shareUrl}\n#JammieAI #FounderRealityCard #StartupGrowth`
  );
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
  return false;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

const THEME_PALETTES: Record<
  RealityCardTheme,
  {
    bgOuter: string;
    cardBg: string;
    shadowColor: string;
    headerBg: string;
    headerText: string;
    headerSub: string;
    titleText: string;
    bodyText: string;
    accent: string;
    boxBg: string;
    boxBorder: string;
    footerBg: string;
    footerHighlight: string;
  }
> = {
  strawberry: {
    bgOuter: '#1E1412',
    cardBg: '#D7192F',
    shadowColor: '#FFF4E2',
    headerBg: '#1E1412',
    headerText: '#FFF4E2',
    headerSub: '#FF8FA3',
    titleText: '#FFF4E2',
    bodyText: '#FFF4E2',
    accent: '#FFF4E2',
    boxBg: '#FFF4E2',
    boxBorder: '#1E1412',
    footerBg: '#1E1412',
    footerHighlight: '#F5A54A',
  },
  espresso: {
    bgOuter: '#120B0A',
    cardBg: '#281B18',
    shadowColor: '#D7192F',
    headerBg: '#D7192F',
    headerText: '#FFF4E2',
    headerSub: '#FFF4E2',
    titleText: '#FFF4E2',
    bodyText: '#E6D8CE',
    accent: '#FF8FA3',
    boxBg: '#1E1412',
    boxBorder: '#3F2D28',
    footerBg: '#160D0C',
    footerHighlight: '#F5A54A',
  },
  cream: {
    bgOuter: '#1E1412',
    cardBg: '#FFF4E2',
    shadowColor: '#D7192F',
    headerBg: '#1E1412',
    headerText: '#FFF4E2',
    headerSub: '#FF8FA3',
    titleText: '#1E1412',
    bodyText: '#3D2E29',
    accent: '#D7192F',
    boxBg: '#F4E7D2',
    boxBorder: '#1E1412',
    footerBg: '#1E1412',
    footerHighlight: '#F5A54A',
  },
};

export type RealityCardExportFormat = 'square' | 'feed' | 'story';

function drawArchetypeEmblemCanvas(
  ctx: CanvasRenderingContext2D,
  archetypeId: string | undefined,
  cx: number,
  cy: number,
  radius: number,
  strokeColor: string,
  fillAccent: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = fillAccent;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Badge outer ring
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(215, 25, 47, 0.14)';
  ctx.fill();
  ctx.stroke();

  const r = radius * 0.56;
  ctx.fillStyle = fillAccent;
  ctx.strokeStyle = strokeColor;

  switch (archetypeId) {
    case 'hidden_gem': {
      // Faceted diamond
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, -r * 0.55);
      ctx.lineTo(r * 0.6, -r * 0.55);
      ctx.lineTo(r, -r * 0.1);
      ctx.lineTo(0, r * 0.9);
      ctx.lineTo(-r, -r * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.1);
      ctx.lineTo(r, -r * 0.1);
      ctx.moveTo(-r * 0.4, -r * 0.55);
      ctx.lineTo(0, r * 0.9);
      ctx.lineTo(r * 0.4, -r * 0.55);
      ctx.stroke();
      break;
    }
    case 'local_legend': {
      // Map pin + inner star dot
      ctx.beginPath();
      ctx.arc(0, -r * 0.25, r * 0.65, Math.PI, 0, false);
      ctx.quadraticCurveTo(r * 0.65, r * 0.2, 0, r * 0.95);
      ctx.quadraticCurveTo(-r * 0.65, r * 0.2, -r * 0.65, -r * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.25, r * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF4E2';
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'category_shaker': {
      // Lightning bolt
      ctx.beginPath();
      ctx.moveTo(r * 0.18, -r * 0.9);
      ctx.lineTo(-r * 0.55, r * 0.05);
      ctx.lineTo(0, r * 0.05);
      ctx.lineTo(-r * 0.2, r * 0.9);
      ctx.lineTo(r * 0.55, -r * 0.08);
      ctx.lineTo(0, -r * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'trust_builder': {
      // Shield + checkmark
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.85);
      ctx.lineTo(r * 0.72, -r * 0.55);
      ctx.quadraticCurveTo(r * 0.7, r * 0.35, 0, r * 0.92);
      ctx.quadraticCurveTo(-r * 0.7, r * 0.35, -r * 0.72, -r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.3, 0);
      ctx.lineTo(-r * 0.06, r * 0.26);
      ctx.lineTo(r * 0.36, -r * 0.24);
      ctx.strokeStyle = '#FFF4E2';
      ctx.lineWidth = 5;
      ctx.stroke();
      break;
    }
    case 'quiet_powerhouse': {
      // Stacked monolith / anvil bars
      ctx.fillRect(-r * 0.72, r * 0.28, r * 1.44, r * 0.36);
      ctx.strokeRect(-r * 0.72, r * 0.28, r * 1.44, r * 0.36);
      ctx.fillRect(-r * 0.52, -r * 0.22, r * 1.04, r * 0.38);
      ctx.strokeRect(-r * 0.52, -r * 0.22, r * 1.04, r * 0.38);
      ctx.beginPath();
      ctx.arc(0, -r * 0.6, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'crowd_pleaser': {
      // Crown
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, r * 0.5);
      ctx.lineTo(-r * 0.85, -r * 0.45);
      ctx.lineTo(-r * 0.32, r * 0.05);
      ctx.lineTo(0, -r * 0.68);
      ctx.lineTo(r * 0.32, r * 0.05);
      ctx.lineTo(r * 0.85, -r * 0.45);
      ctx.lineTo(r * 0.8, r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'attention_thief': {
      // Eye + spark iris
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, 0);
      ctx.quadraticCurveTo(0, -r * 0.78, r * 0.9, 0);
      ctx.quadraticCurveTo(0, r * 0.78, -r * 0.9, 0);
      ctx.closePath();
      ctx.fillStyle = '#FFF4E2';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = fillAccent;
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'next_big_thing': {
      // Rising starburst / rocket arrow
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.92);
      ctx.lineTo(r * 0.5, -r * 0.15);
      ctx.lineTo(r * 0.2, -r * 0.15);
      ctx.lineTo(r * 0.2, r * 0.78);
      ctx.lineTo(-r * 0.2, r * 0.78);
      ctx.lineTo(-r * 0.2, -r * 0.15);
      ctx.lineTo(-r * 0.5, -r * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    default: {
      // Comeback story: bold rising loop arrow / phoenix crest
      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.65, Math.PI * 0.2, Math.PI * 1.75, false);
      ctx.strokeStyle = fillAccent;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.32, -r * 0.78);
      ctx.lineTo(r * 0.78, -r * 0.42);
      ctx.lineTo(r * 0.28, -r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 3;
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function drawJarToastStampCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  strokeColor: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 3;
  // Tiny jam jar silhouette
  ctx.fillStyle = '#D7192F';
  ctx.fillRect(-26, -12, 30, 34);
  ctx.strokeRect(-26, -12, 30, 34);
  ctx.fillStyle = '#F5A54A';
  ctx.fillRect(-24, -20, 26, 8);
  ctx.strokeRect(-24, -20, 26, 8);
  // Tiny toast slice overlapping
  ctx.fillStyle = '#FFF4E2';
  ctx.fillRect(6, -6, 26, 28);
  ctx.strokeRect(6, -6, 26, 28);
  ctx.fillStyle = '#D7192F';
  ctx.fillRect(11, 1, 16, 12);
  ctx.restore();
}

let cachedMascotImg: HTMLImageElement | null = null;
let cachedWordmarkImg: HTMLImageElement | null = null;

if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
  const mascot = new Image();
  mascot.src = '/assets/jammie-mascot.png';
  cachedMascotImg = mascot;

  const wordmark = new Image();
  wordmark.src = '/assets/jammie-wordmark.png';
  cachedWordmarkImg = wordmark;
}

function drawTintedWordmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  color: string
): boolean {
  if (
    !cachedWordmarkImg ||
    !cachedWordmarkImg.complete ||
    cachedWordmarkImg.naturalWidth === 0 ||
    typeof document === 'undefined'
  ) {
    return false;
  }
  const width = Math.round(
    height * (cachedWordmarkImg.naturalWidth / cachedWordmarkImg.naturalHeight)
  );
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const octx = off.getContext('2d');
  if (!octx) return false;
  octx.drawImage(cachedWordmarkImg, 0, 0, width, height);
  octx.globalCompositeOperation = 'source-in';
  octx.fillStyle = color;
  octx.fillRect(0, 0, width, height);
  ctx.drawImage(off, x, y, width, height);
  return true;
}

export function downloadRealityCardPng(
  card: BusinessRealityCard,
  format: RealityCardExportFormat = 'story',
  waitlistBadgeText?: string | null
): boolean {
  if (typeof document === 'undefined') return false;
  const width = 1080;
  const height = format === 'story' ? 1920 : format === 'feed' ? 1350 : 1080;
  const themeKey: RealityCardTheme = card.cardTheme || 'cream';
  const pal = THEME_PALETTES[themeKey];

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Deep espresso stage backdrop
  ctx.fillStyle = pal.bgOuter;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(540, 260, 40, 540, 260, 620);
  glow.addColorStop(0, 'rgba(215, 25, 47, 0.28)');
  glow.addColorStop(1, 'rgba(30, 20, 18, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const cardX = 56;
  const cardY = 56;
  const cardW = 968;
  const cardH = height - 112;

  // Offset tactile Jammie shadow
  ctx.fillStyle = pal.shadowColor;
  ctx.fillRect(cardX + 14, cardY + 14, cardW, cardH);

  // Main collectible card frame
  ctx.fillStyle = pal.cardBg;
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = '#1E1412';
  ctx.lineWidth = 6;
  ctx.strokeRect(cardX, cardY, cardW, cardH);

  // Header band + Decorative Strawberry Jam Drips
  const headerH = 144;
  ctx.fillStyle = pal.headerBg;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Glossy Crimson Jam Drip Scallop Along Header Edge
  ctx.fillStyle = themeKey === 'espresso' ? '#FF4259' : '#D7192F';
  ctx.beginPath();
  ctx.moveTo(cardX, cardY + headerH);
  const dripCenters = [78, 172, 268, 392, 514, 646, 762, 874];
  const dripDepths = [22, 36, 18, 42, 26, 34, 19, 30];
  let prevX = cardX;
  for (let i = 0; i < dripCenters.length; i++) {
    const cx = cardX + dripCenters[i];
    const depth = dripDepths[i];
    const midX = (prevX + cx) / 2;
    ctx.quadraticCurveTo(midX, cardY + headerH + 4, cx - 18, cardY + headerH + 8);
    ctx.quadraticCurveTo(cx, cardY + headerH + depth, cx + 18, cardY + headerH + 8);
    prevX = cx + 18;
  }
  ctx.lineTo(cardX + cardW, cardY + headerH);
  ctx.closePath();
  ctx.fill();

  const isBusinessLabel = Boolean(card.archetypeTitle);

  if (isBusinessLabel) {
    // Top Brand Lockup: Jammie Mascot + jammie.ai wordmark
    let brandX = cardX + 46;
    if (
      cachedMascotImg &&
      cachedMascotImg.complete &&
      cachedMascotImg.naturalWidth > 0
    ) {
      ctx.save();
      ctx.strokeStyle = '#FFF4E2';
      ctx.lineWidth = 4;
      ctx.drawImage(cachedMascotImg, brandX, cardY + 26, 76, 76);
      ctx.strokeRect(brandX, cardY + 26, 76, 76);
      ctx.restore();
      brandX += 98;
    }

    const drewWordmark = drawTintedWordmark(
      ctx,
      brandX,
      cardY + 30,
      68,
      pal.headerText
    );
    if (!drewWordmark) {
      ctx.fillStyle = pal.headerText;
      ctx.font = '900 44px "Sofia Sans Extra Condensed", "Hanken Grotesk", sans-serif';
      ctx.fillText('jammie.ai', brandX, cardY + 76);
    }

    // Right side of header: BUSINESS REALITY LABEL + ONE compact trust label
    ctx.textAlign = 'right';
    ctx.fillStyle = pal.headerText;
    ctx.font = '900 28px "Sofia Sans Extra Condensed", "Hanken Grotesk", sans-serif';
    ctx.fillText('BUSINESS REALITY LABEL', cardX + cardW - 46, cardY + 56);

    const trustText =
      card.isUnverifiedDraft || card.evidenceTag === 'hypothesis'
        ? 'Founder input + AI hypothesis'
        : 'Live research supported';
    ctx.fillStyle = pal.headerSub;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(trustText.toUpperCase(), cardX + cardW - 46, cardY + 94);
    ctx.textAlign = 'left';

    let y = cardY + headerH + 74;

    // Business name or AN INDEPENDENT FOUNDER
    const ownerLabel = card.hideBusinessName
      ? 'AN INDEPENDENT FOUNDER'
      : card.displayLabel.toUpperCase();
    ctx.fillStyle = pal.accent;
    ctx.font = '700 26px "JetBrains Mono", monospace';
    const ownerLines = wrapCanvasText(ctx, ownerLabel, cardW - 92).slice(0, 2);
    for (const line of ownerLines) {
      ctx.fillText(line, cardX + 46, y);
      y += 34;
    }

    // Archetype Emblem + Huge Archetype Title
    y += 38;
    const emblemRadius = format === 'square' ? 46 : 56;
    drawArchetypeEmblemCanvas(
      ctx,
      card.archetypeId,
      cardX + 46 + emblemRadius,
      y + emblemRadius - 18,
      emblemRadius,
      themeKey === 'cream' ? '#1E1412' : '#FFF4E2',
      themeKey === 'strawberry' ? '#F5A54A' : '#D7192F'
    );

    ctx.fillStyle = pal.titleText;
    ctx.font =
      format === 'square'
        ? '900 66px "Sofia Sans Extra Condensed", "Hanken Grotesk", sans-serif'
        : '900 84px "Sofia Sans Extra Condensed", "Hanken Grotesk", sans-serif';
    const archetypeLines = wrapCanvasText(
      ctx,
      (card.archetypeTitle || 'THE HIDDEN GEM').toUpperCase(),
      cardW - 92 - emblemRadius * 2 - 34
    ).slice(0, 2);
    let archY = y + 26;
    for (const line of archetypeLines) {
      ctx.fillText(line, cardX + 46 + emblemRadius * 2 + 28, archY);
      archY += format === 'square' ? 68 : 84;
    }

    y = Math.max(y + emblemRadius * 2 + 28, archY + 18);

    // SAVED MY SPREAD FROM: <OBSTACLE>
    const obstacleText = (card.obstacleLabel || 'TOO VAGUE').toUpperCase();
    const stampH = 88;
    ctx.fillStyle = themeKey === 'strawberry' ? '#1E1412' : '#D7192F';
    ctx.fillRect(cardX + 46, y, cardW - 92, stampH);
    ctx.strokeStyle = '#1E1412';
    ctx.lineWidth = 4;
    ctx.strokeRect(cardX + 46, y, cardW - 92, stampH);

    ctx.fillStyle = '#FFDF9F';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText('SAVED MY SPREAD FROM:', cardX + 74, y + 32);

    ctx.fillStyle = '#FFF4E2';
    ctx.font = '900 36px "Sofia Sans Extra Condensed", "Hanken Grotesk", sans-serif';
    ctx.fillText(obstacleText.slice(0, 42), cardX + 74, y + 70);

    y += stampH + 40;

    // One-line truth inset paper block
    const footerH = 128;
    const truthBoxH = format === 'story' ? 360 : format === 'feed' ? 230 : 170;
    ctx.fillStyle = pal.boxBg;
    ctx.fillRect(cardX + 46, y, cardW - 92, truthBoxH);
    ctx.strokeStyle = pal.boxBorder;
    ctx.lineWidth = 4;
    ctx.strokeRect(cardX + 46, y, cardW - 92, truthBoxH);

    const insideDarkBox = themeKey === 'espresso';
    ctx.fillStyle = insideDarkBox ? '#FF8FA3' : '#D7192F';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText('THE OUTSIDE-IN TRUTH', cardX + 76, y + 46);

    const truthText =
      card.truthLine || card.featuredDiscoveryText || card.archetypeSummary || '';
    ctx.fillStyle = insideDarkBox ? '#FFF4E2' : '#1E1412';
    ctx.font =
      format === 'story'
        ? '700 36px "Hanken Grotesk", sans-serif'
        : '700 28px "Hanken Grotesk", sans-serif';
    const truthLines = wrapCanvasText(ctx, truthText, cardW - 152).slice(
      0,
      format === 'story' ? 5 : 3
    );
    let ty = y + 98;
    for (const line of truthLines) {
      ctx.fillText(line, cardX + 76, ty);
      ty += format === 'story' ? 48 : 36;
    }

    // NEXT BET: <MOVE>
    const nextY = y + truthBoxH + 46;
    const availableForNext = cardY + cardH - footerH - nextY - 20;
    if (availableForNext > 72) {
      ctx.fillStyle = pal.accent;
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText('NEXT BET', cardX + 46, nextY);

      ctx.fillStyle = pal.titleText;
      ctx.font = '700 28px "Hanken Grotesk", sans-serif';
      const moveText = card.nextMove || card.nextMoveHeadline;
      const moveLines = wrapCanvasText(ctx, moveText, cardW - 92).slice(
        0,
        format === 'story' ? 3 : 2
      );
      let my = nextY + 40;
      for (const line of moveLines) {
        ctx.fillText(line, cardX + 46, my);
        my += 36;
      }
    }

    // Glossy diagonal print sheen overlay
    const sheen = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    sheen.addColorStop(0.38, 'rgba(255, 255, 255, 0.02)');
    sheen.addColorStop(0.65, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(1, 'rgba(255, 244, 226, 0.06)');
    ctx.fillStyle = sheen;
    ctx.fillRect(cardX, cardY, cardW, cardH);

    // Footer
    const footerY = cardY + cardH - footerH;
    ctx.fillStyle = pal.footerBg;
    ctx.fillRect(cardX, footerY, cardW, footerH);
    ctx.fillStyle = pal.footerHighlight;
    ctx.font = '800 28px "Sofia Sans Extra Condensed", "Hanken Grotesk", sans-serif';
    ctx.fillText(
      'I CRACKED MY BUSINESS JAR. WHAT WILL JAMMIE FIND IN YOURS?',
      cardX + 46,
      footerY + 50
    );

    drawJarToastStampCanvas(ctx, cardX + cardW - 82, footerY + 64, '#FFF4E2');

    ctx.fillStyle = '#FFF4E2';
    ctx.font = '700 21px "JetBrains Mono", monospace';
    const subLine = waitlistBadgeText
      ? `jammie.ai  ·  ${waitlistBadgeText.replace(/\s*→$/, '')}`
      : 'jammie.ai  ·  Cracked with Jammie';
    ctx.fillText(subLine.slice(0, 56), cardX + 46, footerY + 92);

    const link = document.createElement('a');
    const slug = (card.archetypeTitle || card.displayLabel)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    link.download = `jammie-business-label-${slug || 'founder'}-${format}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  }

  // Legacy Reality Card rendering (preserved for backward compatibility)
  ctx.fillStyle = pal.headerText;
  ctx.font = '800 34px "Sofia Sans Extra Condensed", "Hanken Grotesk", sans-serif';
  ctx.fillText('JAMMIE.AI  ·  THE BUSINESS NOBODY SEES', cardX + 46, cardY + 58);

  ctx.fillStyle = pal.headerSub;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText(
    `BUSINESS REALITY CARD  ·  ${card.stage.toUpperCase()} STAGE`,
    cardX + 46,
    cardY + 96
  );

  const showUnverifiedBadge =
    Boolean(card.isUnverifiedDraft) || card.evidenceTag === 'hypothesis';

  // Category & Display Name
  let y = cardY + headerH + 62;

  if (showUnverifiedBadge) {
    ctx.fillStyle = '#331A0F';
    ctx.fillRect(cardX + 46, y - 24, 590, 34);
    ctx.strokeStyle = '#F5A54A';
    ctx.lineWidth = 2;
    ctx.strokeRect(cardX + 46, y - 24, 590, 34);
    ctx.fillStyle = '#F5A54A';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(
      'FOUNDER INPUT · AI HYPOTHESIS (UNVERIFIED)',
      cardX + 60,
      y - 2
    );
    y += 42;
  }

  ctx.fillStyle = pal.accent;
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText(card.marketCategory.toUpperCase().slice(0, 46), cardX + 46, y);

  y += 60;
  ctx.fillStyle = pal.titleText;
  ctx.font = '900 56px "Sofia Sans Extra Condensed", "Hanken Grotesk", sans-serif';
  const nameLines = wrapCanvasText(ctx, card.displayLabel.toUpperCase(), 870).slice(0, 2);
  for (const line of nameLines) {
    ctx.fillText(line, cardX + 46, y);
    y += 58;
  }

  // Witty Headline (if present)
  if (card.wittyHeadline?.trim()) {
    y += 8;
    ctx.fillStyle = pal.bodyText;
    ctx.font = '700 29px "Hanken Grotesk", sans-serif';
    const wittyLines = wrapCanvasText(ctx, `"${card.wittyHeadline.trim()}"`, 870).slice(
      0,
      format === 'square' ? 2 : 3
    );
    for (const line of wittyLines) {
      ctx.fillText(line, cardX + 46, y);
      y += 38;
    }
  } else {
    y += 8;
    ctx.fillStyle = pal.bodyText;
    ctx.font = '500 26px "Hanken Grotesk", sans-serif';
    const posLines = wrapCanvasText(ctx, card.positioningSnapshot, 870).slice(0, 2);
    for (const line of posLines) {
      ctx.fillText(line, cardX + 46, y);
      y += 36;
    }
  }

  // Featured Discovery Inset Box
  y += 26;
  const footerH = 114;
  const remainingH = cardY + cardH - footerH - y - 160;
  const boxH = Math.max(240, Math.min(format === 'story' ? 460 : 320, remainingH));

  ctx.fillStyle = pal.boxBg;
  ctx.fillRect(cardX + 46, y, cardW - 92, boxH);
  ctx.strokeStyle = pal.boxBorder;
  ctx.lineWidth = 4;
  ctx.strokeRect(cardX + 46, y, cardW - 92, boxH);

  const insideDarkBox = themeKey === 'espresso';
  ctx.fillStyle = insideDarkBox ? '#FF8FA3' : '#D7192F';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText(
    `WHAT THE WORLD SEES  ·  ${card.evidenceTag.toUpperCase()}`,
    cardX + 76,
    y + 44
  );

  ctx.fillStyle = insideDarkBox ? '#FFF4E2' : '#1E1412';
  ctx.font = '900 36px "Sofia Sans Extra Condensed", "Hanken Grotesk", sans-serif';
  const discTitleLines = wrapCanvasText(
    ctx,
    card.featuredDiscoveryTitle.toUpperCase(),
    cardW - 152
  ).slice(0, 2);
  let dy = y + 96;
  for (const line of discTitleLines) {
    ctx.fillText(line, cardX + 76, dy);
    dy += 42;
  }

  dy += 10;
  ctx.fillStyle = insideDarkBox ? '#E6D8CE' : '#3D2E29';
  ctx.font = '500 24px "Hanken Grotesk", sans-serif';
  const discBodyLines = wrapCanvasText(
    ctx,
    card.featuredDiscoveryText,
    cardW - 152
  ).slice(0, format === 'story' ? 6 : format === 'feed' ? 3 : 2);
  for (const line of discBodyLines) {
    ctx.fillText(line, cardX + 76, dy);
    dy += 33;
  }

  // Next Move Line
  const nextY = y + boxH + 48;
  ctx.fillStyle = pal.accent;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('NEXT 30-DAY BET', cardX + 46, nextY);

  ctx.fillStyle = pal.titleText;
  ctx.font = '700 28px "Hanken Grotesk", sans-serif';
  const moveLines = wrapCanvasText(ctx, card.nextMoveHeadline, cardW - 92).slice(
    0,
    2
  );
  let my = nextY + 38;
  for (const line of moveLines) {
    ctx.fillText(line, cardX + 46, my);
    my += 36;
  }

  // Footer
  const footerY = cardY + cardH - footerH;
  ctx.fillStyle = pal.footerBg;
  ctx.fillRect(cardX, footerY, cardW, footerH);
  ctx.fillStyle = pal.footerHighlight;
  ctx.font = '800 26px "Sofia Sans Extra Condensed", "Hanken Grotesk", sans-serif';
  ctx.fillText(
    'YOU KNOW YOUR BUSINESS. SEE WHAT THE WORLD SEES.',
    cardX + 46,
    footerY + 48
  );
  ctx.fillStyle = '#FFF4E2';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('jammie.ai  ·  Reveal yours in 30 seconds', cardX + 46, footerY + 84);

  const link = document.createElement('a');
  const slug = card.displayLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `jammie-reality-card-${slug || 'founder'}-${format}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}

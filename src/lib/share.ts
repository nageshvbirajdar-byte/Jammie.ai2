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
    url.search = '';
    url.hash = '';
    url.searchParams.set('share', shareId);
    url.searchParams.set('ref', 'share');
    return url.toString();
  } catch {
    return `${fallbackOrigin}/?share=${encodeURIComponent(shareId)}&ref=share`;
  }
}

export function buildRealityShareMessage(
  card: BusinessRealityCard,
  shareUrl: string
): string {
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
  const text = buildRealityShareMessage(card, shareUrl);
  return `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`;
}

export function buildInstagramCaption(
  card: BusinessRealityCard,
  shareUrl: string
): string {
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

export function downloadRealityCardPng(
  card: BusinessRealityCard,
  format: RealityCardExportFormat = 'feed'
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
  glow.addColorStop(0, 'rgba(215, 25, 47, 0.24)');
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
  const headerH = 128;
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

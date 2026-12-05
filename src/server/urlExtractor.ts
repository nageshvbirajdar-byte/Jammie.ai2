import dns from 'node:dns/promises';
import net from 'node:net';
import type {
  DetectedSiteLocation,
  ExtractedSiteInfo,
  OperationModel,
} from '../types/jammie.ts';
import { geocodeAddressBestEffort } from './locationService.ts';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  '169.254.169.254',
  '0.0.0.0',
]);

export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.split('%')[0].toLowerCase();

  if (clean.startsWith('::ffff:')) {
    const mapped = clean.slice(7);
    if (net.isIPv4(mapped)) {
      return isPrivateOrReservedIp(mapped);
    }
  }

  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0) return true;
    if (a === 10) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 192 && b === 0 && parts[2] === 0) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a >= 224) return true;
    return false;
  }

  if (net.isIPv6(clean)) {
    if (clean === '::' || clean === '::1') return true;
    if (clean.startsWith('fc') || clean.startsWith('fd')) return true;
    if (
      clean.startsWith('fe8') ||
      clean.startsWith('fe9') ||
      clean.startsWith('fea') ||
      clean.startsWith('feb')
    ) {
      return true;
    }
    if (clean.startsWith('ff')) return true;
    return false;
  }

  return true;
}

export function normalizeAndValidateUrlSyntax(rawUrl: string): URL | null {
  if (typeof rawUrl !== 'string') return null;
  let candidate = rawUrl.trim();
  if (!candidate || candidate.length > 500) return null;

  const hasExplicitScheme =
    /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//i.test(candidate) ||
    /^(javascript|data|vbscript|file|ftp|blob|about|mailto):/i.test(candidate);

  if (!hasExplicitScheme) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }
  if (parsed.username || parsed.password) {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || BLOCKED_HOSTNAMES.has(host)) return null;
  if (
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost') ||
    host.endsWith('.arpa')
  ) {
    return null;
  }

  if (net.isIP(host) && isPrivateOrReservedIp(host)) {
    return null;
  }

  return parsed;
}

export async function assertPublicResolvableUrl(parsed: URL): Promise<void> {
  const host = parsed.hostname.toLowerCase();
  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('SSRF_BLOCKED_IP');
    }
    return;
  }

  const records = await dns.lookup(host, { all: true, verbatim: true });
  if (!records.length) {
    throw new Error('DNS_RESOLUTION_EMPTY');
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('SSRF_BLOCKED_IP');
    }
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '')
    .replace(/&gt;/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTagsAndClean(raw: string, maxLen: number): string {
  return decodeHtmlEntities(raw.replace(/<[^>]*>/g, ' '))
    .replace(/[<>]/g, '')
    .slice(0, maxLen)
    .trim();
}

function extractMetaContent(html: string, names: string[]): string {
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re1 = new RegExp(
      `<meta[^>]+(?:name|property)=["']${escaped}["'][^>]+content=["']([^"']{1,400})["'][^>]*>`,
      'i'
    );
    const re2 = new RegExp(
      `<meta[^>]+content=["']([^"']{1,400})["'][^>]+(?:name|property)=["']${escaped}["'][^>]*>`,
      'i'
    );
    const m = html.match(re1) || html.match(re2);
    if (m?.[1]) {
      return stripTagsAndClean(m[1], 320);
    }
  }
  return '';
}

function formatPostalAddress(addr: unknown): {
  formatted?: string;
  cityRegion?: string;
  country?: string;
} {
  if (!addr) return {};
  if (typeof addr === 'string') {
    const clean = stripTagsAndClean(addr, 180);
    return { formatted: clean, cityRegion: clean };
  }
  if (typeof addr !== 'object') return {};

  const obj = addr as Record<string, unknown>;
  const street = typeof obj.streetAddress === 'string' ? stripTagsAndClean(obj.streetAddress, 100) : '';
  const locality = typeof obj.addressLocality === 'string' ? stripTagsAndClean(obj.addressLocality, 60) : '';
  const region = typeof obj.addressRegion === 'string' ? stripTagsAndClean(obj.addressRegion, 40) : '';
  const postal = typeof obj.postalCode === 'string' ? stripTagsAndClean(obj.postalCode, 20) : '';
  const country = typeof obj.addressCountry === 'string'
    ? stripTagsAndClean(obj.addressCountry, 40)
    : typeof obj.addressCountry === 'object' && obj.addressCountry && 'name' in obj.addressCountry
      ? stripTagsAndClean(String((obj.addressCountry as { name?: unknown }).name ?? ''), 40)
      : '';

  const cityRegion = [locality, region, !region ? country : ''].filter(Boolean).join(', ');
  const formatted = [street, locality, region, postal, country].filter(Boolean).join(', ');
  return {
    formatted: formatted || undefined,
    cityRegion: cityRegion || undefined,
    country: country || undefined,
  };
}

function collectJsonLdNodes(node: unknown, out: Array<Record<string, unknown>>) {
  if (!node) return;
  if (Array.isArray(node)) {
    for (const item of node) collectJsonLdNodes(item, out);
    return;
  }
  if (typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    out.push(obj);
    if (Array.isArray(obj['@graph'])) {
      collectJsonLdNodes(obj['@graph'], out);
    }
    if (obj.location) collectJsonLdNodes(obj.location, out);
    if (obj.subOrganization) collectJsonLdNodes(obj.subOrganization, out);
    if (obj.department) collectJsonLdNodes(obj.department, out);
  }
}

export function extractLocationSignalsFromHtml(html: string): DetectedSiteLocation {
  const addresses: Array<{ formatted?: string; cityRegion?: string; country?: string }> = [];
  const serviceAreas = new Set<string>();
  const branches = new Set<string>();
  let coords: { lat: number; lng: number } | null = null;

  // 1. Inspect JSON-LD structured data before removing script tags
  const jsonLdMatches = html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );
  for (const match of jsonLdMatches) {
    const rawJson = match[1]?.trim();
    if (!rawJson || rawJson.length > 100_000) continue;
    try {
      const parsed = JSON.parse(rawJson);
      const nodes: Array<Record<string, unknown>> = [];
      collectJsonLdNodes(parsed, nodes);

      for (const node of nodes) {
        if (node.address) {
          const parsedAddr = formatPostalAddress(node.address);
          if (parsedAddr.formatted) {
            addresses.push(parsedAddr);
            branches.add(parsedAddr.formatted);
          }
        }
        if (node.geo && typeof node.geo === 'object') {
          const g = node.geo as Record<string, unknown>;
          const lat = Number(g.latitude);
          const lng = Number(g.longitude);
          if (
            Number.isFinite(lat) &&
            Number.isFinite(lng) &&
            lat >= -90 &&
            lat <= 90 &&
            lng >= -180 &&
            lng <= 180 &&
            !coords
          ) {
            coords = { lat, lng };
          }
        }
        if (node.areaServed) {
          const areas = Array.isArray(node.areaServed)
            ? node.areaServed
            : [node.areaServed];
          for (const a of areas) {
            const label =
              typeof a === 'string'
                ? stripTagsAndClean(a, 60)
                : typeof a === 'object' && a && 'name' in a
                  ? stripTagsAndClean(String((a as { name?: unknown }).name ?? ''), 60)
                  : '';
            if (label) serviceAreas.add(label);
          }
        }
      }
    } catch {
      // Ignore invalid JSON-LD blocks
    }
  }

  // 2. Inspect semantic <address> tags & footer/contact patterns
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ');

  const addressTags = withoutScripts.matchAll(/<address[^>]*>([\s\S]*?)<\/address>/gi);
  for (const m of addressTags) {
    const clean = stripTagsAndClean(m[1], 180);
    if (clean.length >= 8) {
      addresses.push({ formatted: clean, cityRegion: clean });
      branches.add(clean);
    }
  }

  const plainText = stripTagsAndClean(withoutScripts, 8000);

  // Street address heuristic on visible text if no structured JSON-LD address found
  if (addresses.length === 0) {
    const streetRegex =
      /\b\d{1,5}\s+[A-Za-z0-9.\-'\s]{2,40}\s(?:Street|St|Avenue|Ave|Boulevard|Blvd|Road|Rd|Drive|Dr|Lane|Ln|Way|Plaza|Square|Sq)\b(?:[,\s]+[A-Za-z.\s]{2,30}){1,2}/gi;
    const hits = plainText.match(streetRegex) ?? [];
    for (const h of hits.slice(0, 4)) {
      const clean = stripTagsAndClean(h, 140);
      if (clean.length >= 10) {
        addresses.push({ formatted: clean, cityRegion: clean });
        branches.add(clean);
      }
    }
  }

  // Service-area wording heuristic ("serving Austin, TX", "available across Brooklyn")
  const serviceMatches = plainText.matchAll(
    /\b(?:serving|available (?:in|across)|delivering across|operating in)\s+([A-Z][A-Za-z.\-'\s,]{2,48}?)(?:[.!;|•\n]|$)/g
  );
  for (const m of serviceMatches) {
    const area = stripTagsAndClean(m[1], 60);
    if (area.length >= 3) serviceAreas.add(area);
  }

  // Multi-location cues
  const hasMultiLocationCopy =
    branches.size > 1 ||
    /\b(?:our locations|all locations|find a store|visit our stores|multiple branches|\d+\s+locations)\b/i.test(
      plainText
    );

  const primary = addresses[0];
  let operationModelGuess: OperationModel | 'unknown' = 'unknown';
  let confidence: 'high' | 'medium' | 'low' = 'low';
  let detectionNote =
    'No clear physical address or local service area was visible on this page. Please confirm your location manually.';

  if (hasMultiLocationCopy) {
    operationModelGuess = 'multi_location';
    confidence = branches.size > 1 ? 'high' : 'medium';
    detectionNote =
      branches.size > 1
        ? `Detected ${branches.size} address/branch references on the website. Confirm your primary hub and branches below.`
        : 'Found multi-location language on the website. Confirm your primary address or add branches.';
  } else if (primary?.formatted) {
    operationModelGuess = serviceAreas.size > 0 ? 'service_area' : 'single_location';
    confidence = coords ? 'high' : 'medium';
    detectionNote = `Detected address signal "${primary.formatted}" from your website. Please confirm or adjust on the map.`;
  } else if (serviceAreas.size > 0) {
    operationModelGuess = 'service_area';
    confidence = 'medium';
    detectionNote = `Detected service area mention (${Array.from(serviceAreas).slice(0, 2).join(', ')}). Confirm on the map for local competitor precision.`;
  } else if (
    /\b(?:saas|cloud platform|download app|chrome extension|worldwide shipping|digital product)\b/i.test(
      plainText
    )
  ) {
    operationModelGuess = 'online_only';
    confidence = 'low';
    detectionNote =
      'Website reads like an online/digital business with no street address listed. Confirm if online-only or add a primary market location.';
  }

  return {
    operationModelGuess,
    confidence,
    primaryAddress: primary?.formatted,
    cityRegion: primary?.cityRegion || Array.from(serviceAreas)[0],
    country: primary?.country,
    serviceAreas: Array.from(serviceAreas).slice(0, 5),
    branches: Array.from(branches).slice(0, 6),
    coordinates: coords,
    detectionNote,
  };
}

export function parseHtmlSummary(html: string, finalUrl: string): ExtractedSiteInfo {
  const detectedLocation = extractLocationSignalsFromHtml(html);

  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ');

  const titleMatch = withoutScripts.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTagsAndClean(titleMatch[1], 140) : '';

  const description = extractMetaContent(withoutScripts, [
    'description',
    'og:description',
    'twitter:description',
  ]);

  const h1Match = withoutScripts.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h1 = h1Match ? stripTagsAndClean(h1Match[1], 180) : '';

  const textSummary = stripTagsAndClean(withoutScripts, 750);

  return {
    url: finalUrl,
    title: title || new URL(finalUrl).hostname,
    description,
    h1,
    textSummary,
    fetchedAt: new Date().toISOString(),
    detectedLocation,
  };
}

export async function extractPublicWebsite(
  rawUrl: string
): Promise<{ ok: true; site: ExtractedSiteInfo } | { ok: false; error: string; message: string }> {
  let currentUrl = normalizeAndValidateUrlSyntax(rawUrl);
  if (!currentUrl) {
    return {
      ok: false,
      error: 'INVALID_OR_PRIVATE_URL',
      message: 'Enter a valid public http(s) website URL.',
    };
  }

  try {
    for (let hop = 0; hop < 3; hop++) {
      await assertPublicResolvableUrl(currentUrl);

      const res = await fetch(currentUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(4200),
        headers: {
          'User-Agent': 'JammieResearchBot/1.0 (+https://jammie.ai)',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) {
          return {
            ok: false,
            error: 'REDIRECT_ERROR',
            message: 'Website redirected without a destination.',
          };
        }
        const nextUrl = normalizeAndValidateUrlSyntax(
          new URL(location, currentUrl).toString()
        );
        if (!nextUrl) {
          return {
            ok: false,
            error: 'BLOCKED_REDIRECT',
            message: 'Redirect target is not a valid public URL.',
          };
        }
        currentUrl = nextUrl;
        continue;
      }

      if (!res.ok) {
        return {
          ok: false,
          error: 'FETCH_HTTP_ERROR',
          message: `Website responded with HTTP ${res.status}.`,
        };
      }

      const contentType = res.headers.get('content-type') || '';
      if (
        contentType &&
        !contentType.includes('text/html') &&
        !contentType.includes('application/xhtml+xml') &&
        !contentType.includes('text/plain')
      ) {
        return {
          ok: false,
          error: 'UNSUPPORTED_CONTENT_TYPE',
          message: 'URL did not return a readable web page.',
        };
      }

      const reader = res.body?.getReader();
      if (!reader) {
        return {
          ok: false,
          error: 'EMPTY_RESPONSE',
          message: 'Website returned an empty response.',
        };
      }

      const chunks: Uint8Array[] = [];
      let totalBytes = 0;
      const MAX_BYTES = 250 * 1024;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          chunks.push(value);
          if (totalBytes >= MAX_BYTES) {
            await reader.cancel().catch(() => {});
            break;
          }
        }
      }

      const combined = Buffer.concat(chunks);
      const html = combined.toString('utf8');
      const site = parseHtmlSummary(html, currentUrl.toString());

      // Best-effort geocoding for extracted address when coordinates weren't embedded in JSON-LD
      if (
        site.detectedLocation &&
        !site.detectedLocation.coordinates &&
        (site.detectedLocation.primaryAddress || site.detectedLocation.cityRegion)
      ) {
        const lookupText =
          site.detectedLocation.primaryAddress || site.detectedLocation.cityRegion || '';
        const geocoded = await geocodeAddressBestEffort(lookupText);
        if (geocoded) {
          site.detectedLocation.coordinates = {
            lat: geocoded.lat,
            lng: geocoded.lng,
          };
          if (!site.detectedLocation.cityRegion) {
            site.detectedLocation.cityRegion = geocoded.cityRegion;
          }
          if (!site.detectedLocation.country) {
            site.detectedLocation.country = geocoded.country;
          }
        }
      }

      return { ok: true, site };
    }

    return {
      ok: false,
      error: 'TOO_MANY_REDIRECTS',
      message: 'Website had too many redirects.',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'FETCH_FAILED';
    if (msg === 'SSRF_BLOCKED_IP') {
      return {
        ok: false,
        error: 'INVALID_OR_PRIVATE_URL',
        message: 'Private or local network URLs are not allowed.',
      };
    }
    return {
      ok: false,
      error: 'FETCH_FAILED',
      message: 'Could not reach that website right now. You can continue without it.',
    };
  }
}

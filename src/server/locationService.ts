export interface LocationSearchResult {
  label: string;
  formattedAddress: string;
  cityRegion: string;
  country: string;
  lat: number;
  lng: number;
  placeType: string;
}

interface NominatimAddress {
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  county?: string;
  state?: string;
  postcode?: string;
  country?: string;
}

interface NominatimItem {
  display_name?: string;
  lat?: string;
  lon?: string;
  type?: string;
  addresstype?: string;
  address?: NominatimAddress;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const searchCache = new Map<string, CacheEntry<LocationSearchResult[]>>();
const reverseCache = new Map<string, CacheEntry<LocationSearchResult | null>>();
const CACHE_TTL_MS = 1000 * 60 * 30;
const MAX_CACHE = 200;

function pruneCache<T>(map: Map<string, CacheEntry<T>>) {
  const now = Date.now();
  for (const [k, v] of map.entries()) {
    if (v.expiresAt <= now) map.delete(k);
  }
  while (map.size >= MAX_CACHE) {
    const first = map.keys().next().value;
    if (!first) break;
    map.delete(first);
  }
}

function formatCityRegion(addr?: NominatimAddress, fallback = ''): string {
  if (!addr) return fallback;
  const locality =
    addr.city ||
    addr.town ||
    addr.village ||
    addr.municipality ||
    addr.suburb ||
    addr.county ||
    '';
  const region = addr.state || '';
  const country = addr.country || '';
  const parts = [locality, region, !region ? country : ''].filter(Boolean);
  return parts.join(', ') || fallback;
}

function mapNominatimItem(item: NominatimItem): LocationSearchResult | null {
  const lat = Number(item.lat);
  const lng = Number(item.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const display = (item.display_name || '').trim();
  const addr = item.address;
  const street = [addr?.house_number, addr?.road].filter(Boolean).join(' ');
  const cityRegion = formatCityRegion(
    addr,
    display.split(',').slice(0, 2).join(',').trim()
  );
  const country = addr?.country || '';

  return {
    label: street ? `${street}, ${cityRegion}` : display.split(',').slice(0, 3).join(', ').trim(),
    formattedAddress: display,
    cityRegion: cityRegion || display.split(',')[0]?.trim() || 'Selected Area',
    country,
    lat,
    lng,
    placeType: item.addresstype || item.type || 'place',
  };
}

export function isValidLatLng(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeBearingDeg(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dLambda = toRad(lng2 - lng1);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export async function searchLocationSuggestions(
  rawQuery: string,
  limit = 6
): Promise<{
  ok: boolean;
  results: LocationSearchResult[];
  message?: string;
}> {
  const query = rawQuery.trim().slice(0, 180);
  if (query.length < 2) {
    return { ok: true, results: [] };
  }

  const cacheKey = `${query.toLowerCase()}::${limit}`;
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { ok: true, results: cached.value };
  }

  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', query);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('limit', String(Math.min(Math.max(limit, 1), 8)));

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(3500),
      headers: {
        'User-Agent': 'JammieResearchBot/1.0 (+https://jammie.ai)',
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      return {
        ok: false,
        results: [],
        message: 'Location search temporarily unavailable. Enter city or click the map directly.',
      };
    }

    const data = (await res.json()) as NominatimItem[];
    const results = Array.isArray(data)
      ? data
          .map(mapNominatimItem)
          .filter((item): item is LocationSearchResult => item !== null)
      : [];

    pruneCache(searchCache);
    searchCache.set(cacheKey, {
      value: results,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return { ok: true, results };
  } catch {
    return {
      ok: false,
      results: [],
      message: 'Could not reach geocoding service right now. You can pick directly on the map or enter your city.',
    };
  }
}

export async function reverseGeocodeCoordinates(
  lat: number,
  lng: number
): Promise<{
  ok: boolean;
  location: LocationSearchResult | null;
  message?: string;
}> {
  if (!isValidLatLng(lat, lng)) {
    return { ok: false, location: null, message: 'Invalid coordinates.' };
  }

  const roundedKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  const cached = reverseCache.get(roundedKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { ok: true, location: cached.value };
  }

  try {
    const url = new URL('https://nominatim.openstreetmap.org/reverse');
    url.searchParams.set('lat', String(lat));
    url.searchParams.set('lon', String(lng));
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '1');

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(3200),
      headers: {
        'User-Agent': 'JammieResearchBot/1.0 (+https://jammie.ai)',
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      return {
        ok: false,
        location: null,
        message: 'Could not resolve street address for this pin.',
      };
    }

    const data = (await res.json()) as NominatimItem;
    const mapped = mapNominatimItem(data);
    pruneCache(reverseCache);
    reverseCache.set(roundedKey, {
      value: mapped,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return { ok: true, location: mapped };
  } catch {
    return {
      ok: false,
      location: null,
      message: 'Reverse geocoding timed out; coordinates are still saved.',
    };
  }
}

export async function geocodeAddressBestEffort(
  addressOrName: string
): Promise<LocationSearchResult | null> {
  const res = await searchLocationSuggestions(addressOrName, 1);
  return res.results[0] ?? null;
}

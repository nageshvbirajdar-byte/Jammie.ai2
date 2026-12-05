import type { EvidenceSource, FounderProfile } from '../types/jammie.ts';

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeSafeUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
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

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 6000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function searchGoogleNewsRss(
  query: string,
  limit = 6
): Promise<{ lines: string[]; sources: EvidenceSource[] }> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
  const res = await fetchWithTimeout(
    url,
    {
      headers: {
        'User-Agent': 'JammieAI-Research/1.0',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
    },
    6000
  );
  if (!res.ok) return { lines: [], sources: [] };
  const xml = await res.text();
  const now = new Date().toISOString();
  const lines: string[] = [];
  const sources: EvidenceSource[] = [];

  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;
  while ((match = itemRegex.exec(xml)) !== null && sources.length < limit) {
    const block = match[1];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
    const pubDateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);

    const title = titleMatch ? decodeXmlEntities(titleMatch[1]) : '';
    const link = linkMatch ? sanitizeSafeUrl(decodeXmlEntities(linkMatch[1])) : undefined;
    const publisher = sourceMatch ? decodeXmlEntities(sourceMatch[1]) : 'Google News';
    const pubDate = pubDateMatch ? decodeXmlEntities(pubDateMatch[1]) : '';

    if (title && link) {
      lines.push(`- [News: ${publisher}${pubDate ? `, ${pubDate}` : ''}] ${title} (${link})`);
      sources.push({
        sourceName: `${publisher}: ${title}`.slice(0, 90),
        sourceUrl: link,
        accessedAt: now,
      });
    }
  }

  return { lines, sources };
}

interface NominatimPlace {
  osm_type?: string;
  osm_id?: number;
  name?: string;
  display_name?: string;
  type?: string;
  class?: string;
  lat?: string;
  lon?: string;
}

async function searchOsmPlaces(
  query: string,
  lat?: number,
  lng?: number,
  limit = 6
): Promise<{ lines: string[]; sources: EvidenceSource[] }> {
  const params = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    limit: String(limit),
    addressdetails: '1',
  });
  if (typeof lat === 'number' && typeof lng === 'number') {
    const delta = 0.14;
    params.set(
      'viewbox',
      `${(lng - delta).toFixed(4)},${(lat + delta).toFixed(4)},${(lng + delta).toFixed(4)},${(lat - delta).toFixed(4)}`
    );
  }

  const res = await fetchWithTimeout(
    `https://nominatim.openstreetmap.org/search?${params.toString()}`,
    {
      headers: {
        'User-Agent': 'JammieAI-Research/1.0 (https://jammie.ai)',
        Accept: 'application/json',
      },
    },
    6000
  );
  if (!res.ok) return { lines: [], sources: [] };
  const data = (await res.json()) as NominatimPlace[];
  if (!Array.isArray(data)) return { lines: [], sources: [] };

  const now = new Date().toISOString();
  const lines: string[] = [];
  const sources: EvidenceSource[] = [];

  for (const place of data) {
    const name = (place.name || place.display_name?.split(',')[0] || '').trim();
    const address = (place.display_name || '').trim();
    const osmUrl =
      place.osm_type && place.osm_id
        ? `https://www.openstreetmap.org/${place.osm_type}/${place.osm_id}`
        : undefined;
    if (!name) continue;
    const coords =
      place.lat && place.lon ? ` [coords: ${Number(place.lat).toFixed(5)}, ${Number(place.lon).toFixed(5)}]` : '';
    lines.push(`- [Local Place] ${name} (${place.type || place.class || 'business'}) — ${address}${coords}`);
    if (osmUrl) {
      sources.push({
        sourceName: `${name} (OpenStreetMap)`.slice(0, 90),
        sourceUrl: osmUrl,
        accessedAt: now,
      });
    }
  }

  return { lines, sources };
}

async function searchWikipedia(
  query: string,
  limit = 4
): Promise<{ lines: string[]; sources: EvidenceSource[] }> {
  const params = new URLSearchParams({
    action: 'query',
    list: 'search',
    srsearch: query,
    format: 'json',
    srlimit: String(limit),
  });
  const res = await fetchWithTimeout(
    `https://en.wikipedia.org/w/api.php?${params.toString()}`,
    {
      headers: {
        'User-Agent': 'JammieAI-Research/1.0',
        Accept: 'application/json',
      },
    },
    5500
  );
  if (!res.ok) return { lines: [], sources: [] };
  const json = (await res.json()) as {
    query?: { search?: Array<{ title?: string; pageid?: number; snippet?: string }> };
  };
  const items = json.query?.search ?? [];
  const now = new Date().toISOString();
  const lines: string[] = [];
  const sources: EvidenceSource[] = [];

  for (const item of items) {
    if (!item.title || !item.pageid) continue;
    const pageUrl = `https://en.wikipedia.org/?curid=${item.pageid}`;
    const snippet = decodeXmlEntities(item.snippet || '');
    lines.push(`- [Wikipedia: ${item.title}] ${snippet} (${pageUrl})`);
    sources.push({
      sourceName: `${item.title} — Wikipedia`.slice(0, 90),
      sourceUrl: pageUrl,
      accessedAt: now,
    });
  }

  return { lines, sources };
}

async function searchHackerNews(
  query: string,
  limit = 4
): Promise<{ lines: string[]; sources: EvidenceSource[] }> {
  const res = await fetchWithTimeout(
    `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&hitsPerPage=${limit}`,
    { headers: { Accept: 'application/json' } },
    5500
  );
  if (!res.ok) return { lines: [], sources: [] };
  const json = (await res.json()) as {
    hits?: Array<{ objectID?: string; title?: string; url?: string; num_comments?: number }>;
  };
  const hits = json.hits ?? [];
  const now = new Date().toISOString();
  const lines: string[] = [];
  const sources: EvidenceSource[] = [];

  for (const hit of hits) {
    if (!hit.title || !hit.objectID) continue;
    const discussionUrl = `https://news.ycombinator.com/item?id=${hit.objectID}`;
    const targetUrl = sanitizeSafeUrl(hit.url) ?? discussionUrl;
    lines.push(
      `- [Founder/Tech Forum] ${hit.title} (${hit.num_comments ?? 0} comments) — ${targetUrl}`
    );
    sources.push({
      sourceName: hit.title.slice(0, 90),
      sourceUrl: targetUrl,
      accessedAt: now,
    });
  }

  return { lines, sources };
}

function deriveSearchKeywords(profile: FounderProfile): string {
  const raw = [profile.industry, profile.businessName, profile.businessDescription]
    .filter(Boolean)
    .join(' ');
  const cleaned = raw
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 6)
    .join(' ');
  return cleaned || profile.businessDescription.slice(0, 60);
}

export async function runLiveWebFallbackSearch(params: {
  profile: FounderProfile;
  focus: 'quick' | 'competitors_market' | 'customers_distribution' | 'competitor_deep';
  competitorName?: string;
}): Promise<{ notes: string; sources: EvidenceSource[] }> {
  const { profile, focus, competitorName } = params;
  const keywords = deriveSearchKeywords(profile);
  const marketTarget = profile.location?.cityRegion || profile.geography || '';
  const isLocal =
    profile.location?.operationModel !== 'online_only' &&
    !/^(global|online|remote|worldwide)/i.test(marketTarget);

  const tasks: Array<Promise<{ lines: string[]; sources: EvidenceSource[] }>> = [];

  if (focus === 'competitor_deep' && competitorName) {
    const q = `${competitorName} ${marketTarget}`.trim();
    tasks.push(searchGoogleNewsRss(q, 5));
    tasks.push(searchOsmPlaces(q, profile.location?.lat, profile.location?.lng, 4));
    tasks.push(searchWikipedia(competitorName, 3));
  } else if (focus === 'competitors_market') {
    const catHint = profile.industry || keywords.split(' ').slice(0, 3).join(' ');
    if (isLocal && marketTarget) {
      tasks.push(
        searchOsmPlaces(
          `${catHint} ${marketTarget}`.trim(),
          profile.location?.lat,
          profile.location?.lng,
          7
        )
      );
    }
    tasks.push(searchGoogleNewsRss(`${catHint} ${marketTarget} competitors OR market`.trim(), 6));
    tasks.push(searchWikipedia(catHint, 3));
  } else if (focus === 'customers_distribution') {
    const audienceQuery = `${profile.industry || keywords} ${profile.targetCustomer} trends OR challenges`.trim();
    tasks.push(searchGoogleNewsRss(audienceQuery, 5));
    tasks.push(searchHackerNews(`${keywords} ${profile.targetCustomer}`.slice(0, 80), 4));
  } else {
    // quick
    const q = `${profile.industry || keywords} ${isLocal ? marketTarget : ''}`.trim();
    tasks.push(searchGoogleNewsRss(q, 5));
    if (isLocal && marketTarget) {
      tasks.push(
        searchOsmPlaces(q, profile.location?.lat, profile.location?.lng, 5)
      );
    } else {
      tasks.push(searchHackerNews(keywords, 4));
    }
  }

  const settled = await Promise.allSettled(tasks);
  const allLines: string[] = [];
  const allSources: EvidenceSource[] = [];
  const seenUrls = new Set<string>();

  for (const res of settled) {
    if (res.status !== 'fulfilled') continue;
    allLines.push(...res.value.lines);
    for (const src of res.value.sources) {
      if (src.sourceUrl && !seenUrls.has(src.sourceUrl)) {
        seenUrls.add(src.sourceUrl);
        allSources.push(src);
      }
    }
  }

  if (profile.extractedSite?.url && !seenUrls.has(profile.extractedSite.url)) {
    allSources.unshift({
      sourceName: profile.extractedSite.title || 'Founder Website',
      sourceUrl: profile.extractedSite.url,
      accessedAt: profile.extractedSite.fetchedAt,
    });
  }

  const notes = allLines.length
    ? `LIVE SERVER WEB & PLACE SEARCH RESULTS:\n${allLines.join('\n')}`
    : 'No direct live search snippets returned; rely carefully on founder context and mark directional insights as estimate or hypothesis.';

  return {
    notes,
    sources: allSources.slice(0, 14),
  };
}

import type { Paper } from "@/types/paper";

export const CACHE_TTL_MS = 10 * 60 * 1000;

type CacheEntry = {
  papers: Paper[];
  cachedAt: number;
};

const cache = new Map<string, CacheEntry>();

export function buildArxivCacheKey(params: {
  keywords: string;
  startYear?: string;
  endYear?: string;
  maxResults?: number;
}): string {
  const keywords = params.keywords.trim().replace(/\s+/g, " ");
  const startYear = params.startYear ?? "";
  const endYear = params.endYear ?? "";
  const maxResults = String(params.maxResults ?? 20);
  return `${keywords}|${startYear}|${endYear}|${maxResults}`;
}

export function getCachedArxivPapers(key: string): Paper[] | null {
  const entry = cache.get(key);
  if (!entry) return null;

  if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }

  return entry.papers;
}

export function setCachedArxivPapers(key: string, papers: Paper[]): void {
  cache.set(key, {
    papers,
    cachedAt: Date.now(),
  });
}

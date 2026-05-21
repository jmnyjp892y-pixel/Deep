export interface SearchCriteria {
  researchField: string;
  keywords: string[];
  startYear: string;
  endYear: string;
  detailDescription: string;
  abstractText: string;
}

const STORAGE_KEY = "deepfake_paperscout_search_criteria";

export function saveSearchCriteria(criteria: SearchCriteria): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(criteria));
}

export function getSearchCriteria(): SearchCriteria | null {
  if (typeof window === "undefined") return null;

  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as SearchCriteria;
  } catch {
    return null;
  }
}

export function clearSearchCriteria(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

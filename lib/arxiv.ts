import { XMLParser } from "fast-xml-parser";
import type { Paper, PaperLabel } from "@/types/paper";
import {
  buildArxivCacheKey,
  getCachedArxivPapers,
  setCachedArxivPapers,
} from "@/lib/arxivCache";

const ARXIV_API_URL = "https://export.arxiv.org/api/query";
const FETCH_TIMEOUT_MS = 6000;
const COOLDOWN_MS = 10 * 60 * 1000; // 10 分钟冷却期

// arXiv 冷却机制：模块级变量
let arxivCooldownUntil: number | null = null;

const STRONG_GROUP_A = ["deepfake", "forgery", "manipulation"];
const STRONG_GROUP_B = ["frequency", "spatial", "fusion", "generalization"];

export type ArxivSearchResult = {
  papers: Paper[];
  cached: boolean;
  error?: string;
  errorDetail?: string;
};

type ArxivAuthor = { name?: string };
type ArxivEntry = {
  id?: string;
  title?: string;
  summary?: string;
  published?: string;
  author?: ArxivAuthor | ArxivAuthor[];
};

function cleanText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function buildSearchQuery(keywords: string): string {
  const cleanKeywords = keywords.trim().replace(/\s+/g, " ") || "deepfake";
  return `all:${cleanKeywords}`;
}

function extractArxivId(entryId: string): string {
  const absMatch = entryId.match(/arxiv\.org\/abs\/([^/?#]+)/i);
  if (absMatch) return absMatch[1].replace(/v\d+$/i, "");

  const rawMatch = entryId.match(/(\d{4}\.\d{4,5})/);
  if (rawMatch) return rawMatch[1];

  return entryId.replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 32) || "unknown";
}

function extractAuthors(entry: ArxivEntry): string {
  if (!entry.author) return "Unknown Authors";

  const authors = Array.isArray(entry.author) ? entry.author : [entry.author];
  const names = authors
    .map((author) => cleanText(String(author.name ?? "")))
    .filter(Boolean);

  return names.length > 0 ? names.join(", ") : "Unknown Authors";
}

function extractYear(published: string): number {
  const yearMatch = published.match(/^(\d{4})/);
  if (yearMatch) return Number.parseInt(yearMatch[1], 10);
  return new Date().getFullYear();
}

function containsAny(text: string, terms: string[]): boolean {
  const lower = text.toLowerCase();
  return terms.some((term) => lower.includes(term));
}

function assignLabel(title: string, abstract: string): PaperLabel {
  const combined = `${title} ${abstract}`.toLowerCase();
  const hasGroupA = containsAny(combined, STRONG_GROUP_A);
  const hasGroupB = containsAny(combined, STRONG_GROUP_B);
  return hasGroupA && hasGroupB ? "strong" : "extended";
}

function buildRelevanceReason(label: PaperLabel): string {
  if (label === "strong") {
    return "该论文标题或摘要与深度伪造检测及用户输入的关键方向高度相关，适合作为核心阅读文献。";
  }
  return "该论文与深度伪造检测或相关视觉任务有关，可作为扩展阅读或背景补充。";
}

function buildReviewCategory(title: string, abstract: string): string {
  const combined = `${title} ${abstract}`.toLowerCase();
  if (combined.includes("frequency") && combined.includes("spatial")) {
    return "空间-频域融合检测方法";
  }
  if (combined.includes("frequency")) {
    return "频域特征检测方法";
  }
  if (
    combined.includes("generalization") ||
    combined.includes("cross-dataset")
  ) {
    return "跨数据集泛化检测方法";
  }
  if (combined.includes("transformer")) {
    return "Transformer-based Deepfake Detection";
  }
  return "深度伪造检测相关方法";
}

function buildSupportedClaim(category: string): string {
  if (category.includes("频域特征")) {
    return "频域线索能够补充空间纹理特征，有助于识别伪造痕迹。";
  }
  if (category.includes("空间-频域")) {
    return "空间域与频域信息融合有助于提升深度伪造检测的鲁棒性。";
  }
  if (category.includes("泛化")) {
    return "跨数据集泛化能力是深度伪造检测方法落地应用的重要挑战。";
  }
  if (category.includes("Transformer")) {
    return "Transformer 架构可以增强模型对全局伪造线索的建模能力。";
  }
  return "该论文可用于支撑深度伪造检测方法综述中的背景与方法发展部分。";
}

function buildCitation(
  authors: string,
  year: number,
  title: string,
  arxivId: string,
): string {
  const firstAuthor = authors.split(",")[0]?.trim() || "Unknown Authors";
  return `${firstAuthor}, et al. (${year}). ${title}. arXiv preprint arXiv:${arxivId}.`;
}

function entryToPaper(entry: ArxivEntry): Paper | null {
  const rawId = cleanText(String(entry.id ?? ""));
  const title = cleanText(String(entry.title ?? ""));
  const abstract = cleanText(String(entry.summary ?? ""));
  const published = cleanText(String(entry.published ?? ""));

  if (!rawId || !title) return null;

  const arxivId = extractArxivId(rawId);
  const authors = extractAuthors(entry);
  const year = extractYear(published);
  const label = assignLabel(title, abstract);
  const reviewCategory = buildReviewCategory(title, abstract);

  return {
    id: arxivId,
    title,
    authors,
    year,
    arxivLink: `https://arxiv.org/abs/${arxivId}`,
    label,
    abstract,
    relevanceReason: buildRelevanceReason(label),
    reviewCategory,
    supportedClaim: buildSupportedClaim(reviewCategory),
    citation: buildCitation(authors, year, title, arxivId),
  };
}

function parseArxivEntries(xml: string): Paper[] {
  const parser = new XMLParser({ ignoreAttributes: false });
  const parsed = parser.parse(xml) as {
    feed?: { entry?: ArxivEntry | ArxivEntry[] };
  };

  // 1. XML 解析后日志
  console.log("[arxiv] parsed feed keys:", Object.keys(parsed?.feed || {}));

  const feed = parsed.feed;
  const rawEntries = feed?.entry;
  const entries = Array.isArray(rawEntries)
    ? rawEntries
    : rawEntries
      ? [rawEntries]
      : [];

  // 2. entry 提取后日志
  console.log("[arxiv] raw entries count:", entries.length);

  if (entries.length === 0) {
    console.log("[arxiv] no entries found in feed");
    return [];
  }

  const papers: Paper[] = [];
  for (const entry of entries) {
    const paper = entryToPaper(entry);
    if (paper) papers.push(paper);
  }

  // 3. 转换 Paper 后、年份过滤前日志
  const papersBeforeFilter = papers;
  console.log("[arxiv] papers before year filter:", papersBeforeFilter.length);
  console.log("[arxiv] candidate years:", papersBeforeFilter.map(p => ({ title: p.title, year: p.year })));

  return papersBeforeFilter;
}

function filterByYear(
  papers: Paper[],
  startYear?: string,
  endYear?: string,
): Paper[] {
  const start = startYear ? Number.parseInt(startYear, 10) : null;
  const end = endYear ? Number.parseInt(endYear, 10) : null;

  const filteredPapers = papers.filter((paper) => {
    // 只有 startYear 是有效数字时才做 start 过滤
    if (start !== null && !Number.isNaN(start) && paper.year < start) {
      return false;
    }
    // 只有 endYear 是有效数字时才做 end 过滤
    if (end !== null && !Number.isNaN(end) && paper.year > end) {
      return false;
    }
    return true;
  });

  // 5. 年份过滤后日志
  console.log("[arxiv] papers after year filter:", filteredPapers.length);

  return filteredPapers;
}

async function fetchArxivPapersFromApi(params: {
  keywords: string;
  startYear?: string;
  endYear?: string;
  maxResults?: number;
}): Promise<Paper[]> {
  const maxResults = params.maxResults ?? 20;

  // 修复 maxResults 策略：先拉更多候选，再做年份过滤，最后截取 maxResults
  // 用户传入的 maxResults 代表"最终展示数量"
  const rawMaxResults = Math.min(Math.max(maxResults * 10, 50), 100);

  const searchQuery = buildSearchQuery(params.keywords);

  // 第一次尝试：按降序获取最新论文
  const url = new URL(ARXIV_API_URL);
  url.searchParams.set("search_query", searchQuery);
  url.searchParams.set("start", "0");
  url.searchParams.set("max_results", String(rawMaxResults));
  url.searchParams.set("sortBy", "submittedDate");
  url.searchParams.set("sortOrder", "descending");

  console.log("[arxiv] url:", url.toString());

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        "User-Agent": "DeepfakePaperScout/0.1 local-dev",
        Accept: "application/atom+xml",
      },
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("arXiv fetch timeout after 6000ms");
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }

  console.log("[arxiv] response status:", response.status);

  if (response.status === 429) {
    const retryAfter = response.headers.get("Retry-After");
    console.log("[arxiv] rate limited, Retry-After:", retryAfter);
    throw new Error("ARXIV_RATE_LIMITED");
  }

  if (!response.ok) {
    throw new Error(`arXiv API responded with status ${response.status}`);
  }

  const xml = await response.text();
  console.log("[arxiv] xml length:", xml.length);

  // 解析 entry（包含调试日志）
  const papers = parseArxivEntries(xml);

  // 年份过滤（包含调试日志）
  let filteredPapers = filterByYear(papers, params.startYear, params.endYear);

  // 如果降序排序导致年份过滤后结果为空，尝试按升序获取较旧论文
  if (filteredPapers.length === 0) {
    console.log("[arxiv] no papers after year filter with descending order, trying ascending order");

    const ascUrl = new URL(ARXIV_API_URL);
    ascUrl.searchParams.set("search_query", searchQuery);
    ascUrl.searchParams.set("start", "0");
    ascUrl.searchParams.set("max_results", String(rawMaxResults));
    ascUrl.searchParams.set("sortBy", "submittedDate");
    ascUrl.searchParams.set("sortOrder", "ascending");

    console.log("[arxiv] ascending url:", ascUrl.toString());

    const ascController = new AbortController();
    const ascTimeoutId = setTimeout(() => ascController.abort(), FETCH_TIMEOUT_MS);

    try {
      response = await fetch(ascUrl.toString(), {
        signal: ascController.signal,
        headers: {
          "User-Agent": "DeepfakePaperScout/0.1 local-dev",
          Accept: "application/atom+xml",
        },
        cache: "no-store",
      });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        console.log("[arxiv] ascending fetch timeout");
      } else {
        console.log("[arxiv] ascending fetch error:", error);
      }
      // 升序请求失败，继续尝试放宽年份限制
    } finally {
      clearTimeout(ascTimeoutId);
    }

    if (response.ok) {
      const ascXml = await response.text();
      console.log("[arxiv] ascending xml length:", ascXml.length);

      const ascPapers = parseArxivEntries(ascXml);
      filteredPapers = filterByYear(ascPapers, params.startYear, params.endYear);
      console.log("[arxiv] papers after year filter (ascending):", filteredPapers.length);
    }

    // 如果升序也失败，尝试只使用 startYear 过滤（忽略 endYear）
    if (filteredPapers.length === 0 && params.endYear) {
      console.log("[arxiv] ascending order also returned no papers, trying without endYear restriction");
      const relaxedPapers = filterByYear(papers, params.startYear, undefined);
      if (relaxedPapers.length > 0) {
        filteredPapers = relaxedPapers;
        console.log("[arxiv] papers after relaxed year filter:", filteredPapers.length);
      }
    }
  }

  // 最终返回前：截取 maxResults
  const finalPapers = filteredPapers.slice(0, maxResults);

  // 6. 最终返回前日志
  console.log("[arxiv] final papers count:", finalPapers.length);

  return finalPapers;
}

export async function searchArxivPapers(params: {
  keywords: string;
  startYear?: string;
  endYear?: string;
  maxResults?: number;
}): Promise<ArxivSearchResult> {
  // Safe Mode: 检查环境变量
  const useRealArxiv = process.env.USE_REAL_ARXIV === "true";

  if (!useRealArxiv) {
    console.log("[arxiv] Safe Mode: USE_REAL_ARXIV is not enabled, returning mock-disabled");
    return {
      papers: [],
      cached: false,
      error: "ARXIV_DISABLED_IN_DEV",
      errorDetail: "当前开发模式未启用真实 arXiv 检索，已展示本地模拟数据。",
    };
  }

  // 检查是否处于冷却期
  if (arxivCooldownUntil && Date.now() < arxivCooldownUntil) {
    const remainingMs = arxivCooldownUntil - Date.now();
    const remainingMinutes = Math.ceil(remainingMs / 60000);
    console.log(`[arxiv] in cooldown, remaining: ${remainingMinutes} minutes`);
    return {
      papers: [],
      cached: false,
      error: "ARXIV_COOLDOWN",
      errorDetail: `arXiv 仍在冷却期内（剩余约 ${remainingMinutes} 分钟），临时展示本地模拟数据。`,
    };
  }

  const cacheKey = buildArxivCacheKey(params);
  const cachedPapers = getCachedArxivPapers(cacheKey);

  if (cachedPapers) {
    console.log("[arxiv] cache hit:", cacheKey);
    return { papers: cachedPapers, cached: true };
  }

  console.log("[arxiv] cache miss:", cacheKey);

  try {
    const papers = await fetchArxivPapersFromApi(params);
    setCachedArxivPapers(cacheKey, papers);
    return { papers, cached: false };
  } catch (error) {
    // 处理 429 限流：设置冷却期
    if (error instanceof Error && error.message.includes("ARXIV_RATE_LIMITED")) {
      arxivCooldownUntil = Date.now() + COOLDOWN_MS;
      console.log(`[arxiv] rate limited, set cooldown until ${new Date(arxivCooldownUntil).toISOString()}`);
      return {
        papers: [],
        cached: false,
        error: "ARXIV_RATE_LIMITED",
        errorDetail: "arXiv 当前限流，已进入 10 分钟冷却期，临时展示本地模拟数据。",
      };
    }
    // 其他错误也设置冷却期
    arxivCooldownUntil = Date.now() + COOLDOWN_MS;
    return {
      papers: [],
      cached: false,
      error: "ARXIV_FETCH_FAILED",
      errorDetail: error instanceof Error ? error.message : "arXiv 检索失败",
    };
  }
}

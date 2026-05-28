"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import ResultSummary, { type FilterTab } from "@/components/ResultSummary";
import PaperCard from "@/components/PaperCard";
import PaperDetailModal from "@/components/PaperDetailModal";
import { mockPapers } from "@/data/mockPapers";
import { getSearchCriteria, type SearchCriteria } from "@/lib/storage";
import type { Paper } from "@/types/paper";

const DEFAULT_CRITERIA: SearchCriteria = {
  researchField: "Deepfake Detection",
  keywords: ["spatial frequency fusion"],
  startYear: "2020",
  endYear: "2025",
  detailDescription: "",
  abstractText: "",
};

function filterPapers(papers: Paper[], tab: FilterTab): Paper[] {
  if (tab === "strong") return papers.filter((p) => p.label === "strong");
  if (tab === "extended") return papers.filter((p) => p.label === "extended");
  return papers;
}

function buildKeywordsQuery(keywords: string[]): string {
  const joined = keywords.map((k) => k.trim()).filter(Boolean).join(" ");
  return joined || "deepfake detection";
}

export default function ResultsPage() {
  const [criteria, setCriteria] = useState<SearchCriteria>(DEFAULT_CRITERIA);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [selectedPaper, setSelectedPaper] = useState<Paper | null>(null);
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [usingMock, setUsingMock] = useState(false);
  const hasFetchedRef = useRef(false);

  useEffect(() => {
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;

    let cancelled = false;

    const saved = getSearchCriteria();
    const activeCriteria = saved ?? DEFAULT_CRITERIA;
    if (saved) {
      setCriteria(saved);
    }

    async function fetchPapers() {
      setLoading(true);
      setStatusMessage(null);
      setInfoMessage(null);
      setUsingMock(false);

      const keywords = buildKeywordsQuery(activeCriteria.keywords);
      const params = new URLSearchParams({
        keywords,
        startYear: activeCriteria.startYear,
        endYear: activeCriteria.endYear,
        maxResults: "20",
      });

      const apiUrl = `/api/arxiv/search?${params.toString()}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      try {
        const response = await fetch(apiUrl, { signal: controller.signal });
        const data = (await response.json()) as {
          papers?: Paper[];
          error?: string;
          errorDetail?: string;
          source?: string;
          cached?: boolean;
          shouldFallbackToMock?: boolean;
        };

        if (cancelled) return;

        if (
          data.shouldFallbackToMock ||
          data.error ||
          !data.papers ||
          data.papers.length === 0
        ) {
          console.log("[results] fallback to mockPapers:", data.error);
          setPapers(mockPapers);
          setUsingMock(true);

          // 根据错误类型显示不同提示
          if (data.error === "ARXIV_DISABLED_IN_DEV") {
            setStatusMessage(data.errorDetail ?? "当前开发模式未启用真实 arXiv 检索，已展示本地模拟数据。");
          } else if (data.error === "ARXIV_COOLDOWN") {
            setStatusMessage(data.errorDetail ?? "arXiv 仍在冷却期内，临时展示本地模拟数据。");
          } else if (data.error === "ARXIV_RATE_LIMITED") {
            setStatusMessage(data.errorDetail ?? "arXiv 当前限流，已进入 10 分钟冷却期，临时展示本地模拟数据。");
          } else if (data.error === "ARXIV_TIMEOUT") {
            setStatusMessage(data.errorDetail ?? "arXiv 检索超时，当前展示本地模拟数据。");
          } else if (data.error) {
            setStatusMessage(data.errorDetail ?? `arXiv 检索失败，当前展示本地模拟数据。错误信息：${data.error}`);
          } else {
            setStatusMessage("未检索到符合条件的 arXiv 论文，当前展示本地模拟数据");
          }
          return;
        }

        setPapers(data.papers);
        setUsingMock(false);

        // 设置数据来源信息
        if (data.source === "arxiv-cache" || data.cached) {
          setInfoMessage("数据来源：arXiv 缓存结果");
        } else if (data.source === "arxiv" && data.papers.length > 0) {
          setInfoMessage("数据来源：arXiv 真实检索结果");
        }
      } catch (error) {
        if (cancelled) return;
        setPapers(mockPapers);
        setUsingMock(true);
        if (error instanceof Error && error.name === "AbortError") {
          setStatusMessage("arXiv 请求超时，当前展示本地模拟数据。");
        } else {
          setStatusMessage("arXiv 请求失败，当前展示本地模拟数据。");
        }
      } finally {
        clearTimeout(timeoutId);
        setLoading(false);
      }
    }

    fetchPapers();

    return () => {
      cancelled = true;
    };
  }, []);

  const strongCount = papers.filter((p) => p.label === "strong").length;
  const extendedCount = papers.filter((p) => p.label === "extended").length;

  const filteredPapers = useMemo(
    () => filterPapers(papers, activeTab),
    [papers, activeTab],
  );

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <main className="pt-14">
        <div className="mx-auto w-full max-w-7xl px-6 pb-12">
          <h1 className="pt-6 text-3xl font-semibold text-gray-900">结果</h1>

          {loading && (
            <p className="mt-4 text-base text-gray-600">
              正在从 arXiv 检索论文...
            </p>
          )}

          {!loading && statusMessage && (
            <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-base text-amber-800">
              {statusMessage}
            </p>
          )}

          {!loading && infoMessage && (
            <p className="mt-4 text-base text-gray-500">{infoMessage}</p>
          )}

          {!loading && !usingMock && !infoMessage && (
            <p className="mt-4 text-base text-gray-500">
              数据来源：arXiv 真实检索结果
            </p>
          )}

          {!loading && usingMock && (
            <p className="mt-4 text-base text-gray-500">
              数据来源：本地模拟数据
            </p>
          )}

          <section className="mt-4 rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="mb-3 text-base font-medium text-gray-500">
              检索条件
            </h2>
            <dl className="grid gap-3 text-base sm:grid-cols-2">
              <div>
                <dt className="text-gray-500">研究领域</dt>
                <dd className="mt-0.5 font-medium text-gray-900">
                  {criteria.researchField}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">关键词</dt>
                <dd className="mt-0.5 font-medium text-gray-900">
                  {criteria.keywords.join(", ")}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">年份范围</dt>
                <dd className="mt-0.5 font-medium text-gray-900">
                  {criteria.startYear} - {criteria.endYear}
                </dd>
              </div>
              {criteria.detailDescription.trim() && (
                <div className="sm:col-span-2">
                  <dt className="text-gray-500">细节描述</dt>
                  <dd className="mt-0.5 text-gray-900">
                    {criteria.detailDescription}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {!loading && (
            <>
              <ResultSummary
                activeTab={activeTab}
                onTabChange={setActiveTab}
                strongCount={strongCount}
                extendedCount={extendedCount}
                papers={filteredPapers}
              />

              <div className="space-y-8 pt-6">
                {filteredPapers.map((paper) => (
                  <PaperCard
                    key={paper.id}
                    paper={paper}
                    onViewDetail={setSelectedPaper}
                  />
                ))}

                <div className="flex justify-center pb-4">
                  <Link
                    href="/"
                    className="rounded-md bg-blue-900 px-8 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800"
                  >
                    返回搜索页
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      {selectedPaper && (
        <PaperDetailModal
          paper={selectedPaper}
          onClose={() => setSelectedPaper(null)}
        />
      )}
    </div>
  );
}

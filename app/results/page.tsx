"use client";

import { useEffect, useMemo, useState } from "react";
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

export default function ResultsPage() {
  const [criteria, setCriteria] = useState<SearchCriteria>(DEFAULT_CRITERIA);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [selectedPaper, setSelectedPaper] = useState<Paper | null>(null);

  useEffect(() => {
    const saved = getSearchCriteria();
    if (saved) {
      setCriteria(saved);
    }
  }, []);

  const strongCount = mockPapers.filter((p) => p.label === "strong").length;
  const extendedCount = mockPapers.filter((p) => p.label === "extended").length;

  const filteredPapers = useMemo(
    () => filterPapers(mockPapers, activeTab),
    [activeTab],
  );

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <main className="pt-14">
        <div className="mx-auto w-full max-w-7xl px-6 pb-12">
          <h1 className="pt-6 text-3xl font-semibold text-gray-900">结果</h1>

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

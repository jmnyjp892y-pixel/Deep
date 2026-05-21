import type { Paper } from "@/types/paper";
import ExportButton from "@/components/ExportButton";

export type FilterTab = "all" | "strong" | "extended";

interface ResultSummaryProps {
  activeTab: FilterTab;
  onTabChange: (tab: FilterTab) => void;
  strongCount: number;
  extendedCount: number;
  papers: Paper[];
}

const TABS: { key: FilterTab; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "strong", label: "强相关" },
  { key: "extended", label: "扩展阅读" },
];

export default function ResultSummary({
  activeTab,
  onTabChange,
  strongCount,
  extendedCount,
  papers,
}: ResultSummaryProps) {
  return (
    <>
      <section className="border-b border-gray-200 bg-white py-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 text-base text-gray-700">
            <p>
              强相关论文：
              <span className="font-medium text-gray-900">{strongCount} 篇</span>
            </p>
            <p>
              扩展阅读论文：
              <span className="font-medium text-gray-900">
                {extendedCount} 篇
              </span>
            </p>
            <p className="text-gray-500">已过滤不推荐论文</p>
          </div>

          <ExportButton papers={papers} />
        </div>
      </section>

      <div className="sticky top-16 z-40 border-b border-gray-200 bg-white shadow-sm">
        <div className="flex gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => onTabChange(tab.key)}
              className={`-mb-px border-b-2 px-6 py-3.5 text-base font-medium transition-colors ${
                activeTab === tab.key
                  ? "border-blue-900 text-blue-900"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import Navbar from "@/components/Navbar";

const EXAMPLE_QUERIES = [
  "哪些论文做了空间域和频域融合？",
  "哪些论文使用 wavelet、fourier、dct 或 curvelet 进行频域检测？",
  "哪些论文关注 temporal 或 lip-sync deepfake？",
  "哪些论文做了跨数据集泛化或鲁棒性实验？",
  "哪些论文包含消融实验，它们验证了什么模块？",
];

const SECTION_OPTIONS = [
  { value: "abstract", label: "摘要" },
  { value: "intro", label: "引言" },
  { value: "method", label: "方法" },
  { value: "experiment", label: "实验" },
  { value: "dataset", label: "数据集" },
  { value: "ablation", label: "消融" },
  { value: "generalization", label: "泛化" },
  { value: "spatialFrequency", label: "空间/频域" },
];

type RagEvidence = {
  chunkId?: string;
  paperId?: string;
  title?: string;
  year?: number;
  section?: string;
  score?: number;
  textPreview?: string;
  usedInAnswer?: boolean;
};

type RagAnswerResponse = {
  query?: string;
  answer?: string;
  keyFindings?: string[];
  evidence?: RagEvidence[];
  limitations?: string;
  suggestedFollowUpQuestions?: string[];
  retrieval?: {
    totalChunks?: number;
    matchedCount?: number;
    topK?: number;
  };
  model?: string;
  fallbackType?: string;
};

type ApiError = {
  error?: string;
  message?: string;
  suggestion?: string;
};

function normalizeRagAnswer(data: RagAnswerResponse): Required<RagAnswerResponse> {
  return {
    query: data.query ?? "",
    answer: data.answer ?? "",
    keyFindings: Array.isArray(data.keyFindings) ? data.keyFindings : [],
    evidence: Array.isArray(data.evidence) ? data.evidence : [],
    limitations: data.limitations ?? "",
    suggestedFollowUpQuestions: Array.isArray(data.suggestedFollowUpQuestions)
      ? data.suggestedFollowUpQuestions
      : [],
    retrieval: {
      totalChunks: data.retrieval?.totalChunks ?? 0,
      matchedCount: data.retrieval?.matchedCount ?? 0,
      topK: data.retrieval?.topK ?? 0,
    },
    model: data.model ?? "",
    fallbackType: data.fallbackType ?? "none",
  };
}

export default function RagPage() {
  const [query, setQuery] = useState("");
  const [topK, setTopK] = useState(8);
  const [sectionFilter, setSectionFilter] = useState<string[]>(["method", "spatialFrequency"]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Required<RagAnswerResponse> | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      setError("请输入问题");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/rag/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: trimmedQuery,
          topK,
          sectionFilter: sectionFilter.length > 0 ? sectionFilter : undefined,
          answerLanguage: "zh",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorData = data as ApiError;
        throw new Error(errorData.message || errorData.error || "RAG 问答请求失败");
      }

      setResult(normalizeRagAnswer(data as RagAnswerResponse));
    } catch (err) {
      const message = err instanceof Error ? err.message : "未知错误";
      setError(message.includes("编码")
        ? "输入内容编码异常，请刷新页面后重新输入。"
        : `请求失败：${message}`
      );
    } finally {
      setLoading(false);
    }
  }

  function toggleSection(section: string) {
    setSectionFilter((prev) =>
      prev.includes(section)
        ? prev.filter((item) => item !== section)
        : [...prev, section]
    );
  }

  function handleUseQuestion(nextQuery: string) {
    setQuery(nextQuery);
    setError(null);
    setResult(null);
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <main className="pt-14">
        <div className="mx-auto w-full max-w-5xl px-6 pb-12">
          <section className="pt-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-blue-700">
              DeepfakePaperScout RAG
            </p>
            <h1 className="mt-4 text-3xl font-semibold text-gray-950">
              RAG 论文库问答
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-gray-600">
              基于 45 篇有效论文的结构化 chunks，回答问题并返回证据来源。
            </p>
          </section>

          <form
            onSubmit={handleSubmit}
            className="mx-auto mt-8 max-w-3xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
          >
            <label htmlFor="rag-query" className="block text-sm font-medium text-gray-700">
              输入问题
            </label>
            <textarea
              id="rag-query"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              rows={4}
              placeholder="例如：哪些论文做了空间域和频域融合？"
              className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />

            <div className="mt-5 grid gap-5 md:grid-cols-[160px_1fr]">
              <div>
                <label htmlFor="topK" className="block text-sm font-medium text-gray-700">
                  TopK
                </label>
                <select
                  id="topK"
                  value={topK}
                  onChange={(event) => setTopK(Number(event.target.value))}
                  className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                >
                  <option value={5}>5</option>
                  <option value={8}>8（默认）</option>
                  <option value={10}>10</option>
                  <option value={12}>12</option>
                </select>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700">Section 过滤</p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {SECTION_OPTIONS.map((option) => (
                    <label
                      key={option.value}
                      className="flex items-center rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      <input
                        type="checkbox"
                        checked={sectionFilter.includes(option.value)}
                        onChange={() => toggleSection(option.value)}
                        className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-600"
                      />
                      <span className="ml-2">{option.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-6 w-full rounded-lg bg-blue-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "正在检索论文 chunks 并生成回答..." : "开始问答"}
            </button>
          </form>

          <section className="mx-auto mt-6 max-w-3xl">
            <p className="text-sm font-medium text-gray-500">示例问题</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {EXAMPLE_QUERIES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => handleUseQuestion(example)}
                  className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs text-blue-700 hover:bg-blue-100"
                >
                  {example}
                </button>
              ))}
            </div>
          </section>

          {error && (
            <div className="mx-auto mt-8 max-w-3xl rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {result && (
            <section className="mx-auto mt-8 max-w-3xl space-y-6">
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
                <h2 className="text-lg font-semibold text-blue-950">AI 回答</h2>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-blue-950">
                  {result.answer || "暂无回答。"}
                </p>
              </div>

              {result.keyFindings.length > 0 && (
                <div className="rounded-xl border border-green-200 bg-green-50 p-6">
                  <h2 className="text-lg font-semibold text-green-950">关键发现</h2>
                  <ol className="mt-3 space-y-2">
                    {result.keyFindings.map((finding, index) => (
                      <li key={`${finding}-${index}`} className="flex gap-3 text-sm leading-6 text-green-950">
                        <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-green-200 text-xs font-semibold text-green-900">
                          {index + 1}
                        </span>
                        <span>{finding}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {result.evidence.length > 0 && (
                <div className="rounded-xl border border-gray-200 bg-white p-6">
                  <h2 className="text-lg font-semibold text-gray-950">
                    证据来源（{result.evidence.length}）
                  </h2>
                  <div className="mt-4 space-y-4">
                    {result.evidence.map((item, index) => (
                      <article
                        key={item.chunkId || `${item.paperId}-${index}`}
                        className={`rounded-lg border p-4 ${
                          item.usedInAnswer
                            ? "border-blue-300 bg-blue-50"
                            : "border-gray-200 bg-gray-50"
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded bg-gray-900 px-2 py-0.5 font-medium text-white">
                            {item.paperId || "Unknown"}
                          </span>
                          {item.year ? <span className="text-gray-500">{item.year}</span> : null}
                          {item.section ? (
                            <span className="rounded bg-gray-200 px-2 py-0.5 text-gray-700">
                              {item.section}
                            </span>
                          ) : null}
                          {typeof item.score === "number" ? (
                            <span className="text-gray-500">Score: {item.score}</span>
                          ) : null}
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-medium ${
                              item.usedInAnswer
                                ? "bg-blue-100 text-blue-800"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {item.usedInAnswer ? "已用于回答" : "召回但未直接采用"}
                          </span>
                        </div>

                        <h3 className="mt-2 text-sm font-medium leading-6 text-gray-950">
                          {item.title || "Untitled"}
                        </h3>
                        {item.chunkId ? (
                          <p className="mt-1 text-xs text-gray-500">chunkId: {item.chunkId}</p>
                        ) : null}
                        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                          {item.textPreview || "暂无片段预览。"}
                        </p>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {result.limitations && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
                  <h2 className="text-lg font-semibold text-amber-950">局限性</h2>
                  <p className="mt-2 text-sm leading-6 text-amber-900">
                    {result.limitations}
                  </p>
                </div>
              )}

              {result.suggestedFollowUpQuestions.length > 0 && (
                <div className="rounded-xl border border-purple-200 bg-purple-50 p-6">
                  <h2 className="text-lg font-semibold text-purple-950">推荐追问</h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {result.suggestedFollowUpQuestions.map((followUp) => (
                      <button
                        key={followUp}
                        type="button"
                        onClick={() => handleUseQuestion(followUp)}
                        className="rounded-full border border-purple-200 bg-white px-3 py-1.5 text-xs text-purple-700 hover:bg-purple-100"
                      >
                        {followUp}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
                <h2 className="text-sm font-semibold text-gray-800">检索信息</h2>
                <dl className="mt-3 grid grid-cols-2 gap-4 text-xs sm:grid-cols-5">
                  <div>
                    <dt className="text-gray-500">总 Chunks</dt>
                    <dd className="mt-1 font-medium text-gray-950">{result.retrieval.totalChunks}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">匹配数</dt>
                    <dd className="mt-1 font-medium text-gray-950">{result.retrieval.matchedCount}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">TopK</dt>
                    <dd className="mt-1 font-medium text-gray-950">{result.retrieval.topK}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">模型</dt>
                    <dd className="mt-1 font-medium text-gray-950">{result.model || "unknown"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Fallback</dt>
                    <dd className="mt-1 font-medium text-gray-950">{result.fallbackType}</dd>
                  </div>
                </dl>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

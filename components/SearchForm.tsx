"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveSearchCriteria } from "@/lib/storage";

const KEYWORD_PLACEHOLDERS = [
  "spatial frequency fusion",
  "face forgery detection",
  "generalization",
];

export default function SearchForm() {
  const router = useRouter();
  const [keywords, setKeywords] = useState(["", "", ""]);
  const [startYear, setStartYear] = useState("2020");
  const [endYear, setEndYear] = useState("2025");
  const [detailDescription, setDetailDescription] = useState("");
  const [abstractText, setAbstractText] = useState("");
  const [error, setError] = useState("");

  const handleKeywordChange = (index: number, value: string) => {
    setKeywords((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
    if (error) setError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const filledKeywords = keywords
      .map((k) => k.trim())
      .filter((k) => k.length > 0);

    if (filledKeywords.length === 0) {
      setError("请至少输入一个关键词");
      return;
    }

    saveSearchCriteria({
      researchField: "Deepfake Detection",
      keywords: filledKeywords,
      startYear,
      endYear,
      detailDescription,
      abstractText,
    });

    router.push("/results");
  };

  const labelClass = "text-lg text-gray-600";
  const inputClass =
    "w-full rounded-md border border-gray-300 px-4 text-base text-gray-900 placeholder:text-gray-400 focus:border-blue-900 focus:outline-none focus:ring-1 focus:ring-blue-900";

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-5xl">
      <div className="space-y-10">
        <div className="grid grid-cols-[12rem_1fr] items-center gap-x-10">
          <label className={labelClass}>研究领域</label>
          <span className="text-lg font-bold text-gray-900">
            Deepfake Detection
          </span>
        </div>

        <div className="grid grid-cols-[12rem_1fr] items-start gap-x-10">
          <label className={`pt-3 ${labelClass}`}>关键词（必填）</label>
          <div className="max-w-4xl space-y-3">
            <div className="grid grid-cols-3 gap-5">
              {KEYWORD_PLACEHOLDERS.map((placeholder, index) => (
                <input
                  key={placeholder}
                  type="text"
                  value={keywords[index]}
                  onChange={(e) => handleKeywordChange(index, e.target.value)}
                  placeholder={placeholder}
                  className={`${inputClass} h-12`}
                />
              ))}
            </div>
            {error && (
              <p className="text-base text-red-600" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-[12rem_1fr] items-center gap-x-10">
          <label className={labelClass}>年份范围</label>
          <div className="flex max-w-md items-center gap-6">
            <input
              type="text"
              value={startYear}
              onChange={(e) => setStartYear(e.target.value)}
              className={`${inputClass} h-12 w-32`}
            />
            <span className="text-lg text-gray-400">—</span>
            <input
              type="text"
              value={endYear}
              onChange={(e) => setEndYear(e.target.value)}
              className={`${inputClass} h-12 w-32`}
            />
          </div>
        </div>

        <div className="grid grid-cols-[12rem_1fr] items-center gap-x-10">
          <label className={labelClass}>细节描述</label>
          <input
            type="text"
            value={detailDescription}
            onChange={(e) => setDetailDescription(e.target.value)}
            placeholder='选填，例如"找到空间域和频域特征协同作用提升泛化能力的论文"'
            className={`${inputClass} h-12 max-w-4xl`}
          />
        </div>

        <div className="grid grid-cols-[12rem_1fr] items-start gap-x-10">
          <label className={`pt-3 ${labelClass}`}>上传摘要</label>
          <textarea
            value={abstractText}
            onChange={(e) => setAbstractText(e.target.value)}
            rows={7}
            placeholder="选填，可以粘贴你的论文题目、摘要或研究问题"
            className={`resize-y ${inputClass} max-w-4xl py-3 leading-relaxed`}
          />
        </div>
      </div>

      <div className="mt-14 flex justify-center">
        <button
          type="submit"
          className="h-[52px] w-[200px] rounded-md bg-blue-900 text-lg font-medium text-white transition-colors hover:bg-blue-800"
        >
          开始检索
        </button>
      </div>
    </form>
  );
}

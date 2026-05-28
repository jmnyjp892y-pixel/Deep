import { NextRequest, NextResponse } from "next/server";
import { searchArxivPapers } from "@/lib/arxiv";

export async function GET(request: NextRequest) {
  console.log("[arxiv route] HIT /api/arxiv/search");

  const { searchParams } = request.nextUrl;

  // debug=1 快速返回，不请求 arXiv
  if (searchParams.get("debug") === "1") {
    return NextResponse.json({
      ok: true,
      message: "arxiv search route is working",
      time: new Date().toISOString(),
    });
  }

  const keywords =
    searchParams.get("keywords")?.trim() || "deepfake detection";
  const startYear = searchParams.get("startYear") ?? undefined;
  const endYear = searchParams.get("endYear") ?? undefined;
  const maxResults = Number.parseInt(
    searchParams.get("maxResults") ?? "20",
    10,
  );

  console.log("[arxiv route] request received");
  console.log("[arxiv route] params:", {
    keywords,
    startYear,
    endYear,
    maxResults,
  });

  // 不使用 timeout，让 lib/arxiv.ts 自己处理 Safe Mode 和冷却
  const { papers, cached, error, errorDetail } = await searchArxivPapers({
    keywords,
    startYear,
    endYear,
    maxResults: Number.isNaN(maxResults) ? 20 : maxResults,
  });

  // 如果有错误，返回 fallback 响应
  if (error) {
    console.log("[arxiv route] returned with error:", error);
    return NextResponse.json({
      papers,
      source: error === "ARXIV_DISABLED_IN_DEV" ? "mock-disabled" :
              error === "ARXIV_COOLDOWN" ? "arxiv-cooldown" :
              error === "ARXIV_RATE_LIMITED" ? "arxiv-rate-limited" : "arxiv-error",
      error,
      errorDetail,
      shouldFallbackToMock: true,
    });
  }

  console.log("[arxiv route] success papers count:", papers.length);

  return NextResponse.json({
    papers,
    source: cached ? "arxiv-cache" : "arxiv",
    cached,
  });
}

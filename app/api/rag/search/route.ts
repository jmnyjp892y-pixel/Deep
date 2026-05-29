import { NextRequest, NextResponse } from 'next/server';
import { searchRagChunks, type RagChunkSearchResponse } from '@/lib/rag/chunkSearch';

export interface RagSearchRequest {
  query: string;
  topK?: number;
  sectionFilter?: string[];
  paperIds?: string[];
}

/**
 * POST /api/rag/search
 *
 * RAG chunk 检索接口
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { query, topK, sectionFilter, paperIds }: RagSearchRequest = body;

    // 验证 query
    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return NextResponse.json(
        {
          error: '缺少查询参数 query',
          message: 'query 必须是非空字符串'
        },
        { status: 400 }
      );
    }

    // 限制 topK 范围
    const safeTopK = topK ? Math.min(Math.max(Number(topK), 1), 30) : 10;

    console.log('[api/rag/search] 收到请求:', {
      query,
      topK: safeTopK,
      sectionFilter: sectionFilter || [],
      paperIds: paperIds || []
    });

    // 执行搜索
    const result = await searchRagChunks({
      query,
      topK: safeTopK,
      sectionFilter,
      paperIds
    });

    const response: RagChunkSearchResponse = {
      query: result.query,
      topK: result.topK,
      totalChunks: result.totalChunks,
      matchedCount: result.matchedCount,
      results: result.results
    };

    console.log('[api/rag/search] 返回结果:', {
      query: result.query,
      matchedCount: result.matchedCount,
      topK: result.topK
    });

    return NextResponse.json(response);
  } catch (error) {
    console.error('[api/rag/search] 错误:', error);

    const errorMessage = error instanceof Error ? error.message : '未知错误';

    return NextResponse.json(
      {
        error: '检索失败',
        message: errorMessage
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/rag/search
 *
 * 健康检查
 */
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    message: 'RAG search API is available'
  });
}

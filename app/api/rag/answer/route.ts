import { NextRequest, NextResponse } from 'next/server';
import { generateRagAnswer } from '@/lib/rag/ragAnswer';
import * as fs from 'fs';
import * as path from 'path';

export interface RagAnswerRequest {
  query: string;
  topK?: number;
  sectionFilter?: string[];
  answerLanguage?: 'zh' | 'en';
}

const LOGS_DIR = path.join(process.cwd(), 'logs');
const ANSWER_EVENTS_PATH = path.join(LOGS_DIR, 'rag-answer-events.jsonl');

/**
 * 记录日志到 jsonl 文件
 */
function appendToLog(filePath: string, data: Record<string, unknown>) {
  try {
    if (!fs.existsSync(LOGS_DIR)) {
      fs.mkdirSync(LOGS_DIR, { recursive: true });
    }
    const line = JSON.stringify(data) + '\n';
    fs.appendFileSync(filePath, line, 'utf8');
  } catch (error) {
    console.error('[rag/answer] 日志记录失败:', error);
  }
}

/**
 * POST /api/rag/answer
 *
 * 基于 RAG chunks 生成 AI 证据型回答
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const requestBody = await request.json();

    const { query, topK, sectionFilter, answerLanguage }: RagAnswerRequest = requestBody;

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

    const safeTopK = topK ? Math.min(Math.max(Number(topK), 1), 12) : 8;

    console.log('[api/rag/answer] 收到请求:', {
      query,
      topK: safeTopK,
      sectionFilter: sectionFilter || [],
      answerLanguage: answerLanguage || 'zh'
    });

    // 生成回答
    const result = await generateRagAnswer({
      query,
      topK: safeTopK,
      sectionFilter,
      answerLanguage
    });

    const latencyMs = Date.now() - startTime;

    // 记录成功日志
    appendToLog(ANSWER_EVENTS_PATH, {
      timestamp: new Date().toISOString(),
      query,
      topK: safeTopK,
      matchedCount: result.retrieval.matchedCount,
      chunkIds: result.evidence.map(e => e.chunkId),
      model: result.model,
      latencyMs,
      fallbackType: result.fallbackType,
      errorMessage: ''
    });

    console.log('[api/rag/answer] 返回结果:', {
      query,
      matchedCount: result.retrieval.matchedCount,
      latencyMs,
      fallbackType: result.fallbackType
    });

    return NextResponse.json(result);
  } catch (error) {
    const latencyMs = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : '未知错误';

    console.error('[api/rag/answer] 错误:', error);

    // 记录错误日志
    appendToLog(ANSWER_EVENTS_PATH, {
      timestamp: new Date().toISOString(),
      query: 'unknown',
      topK: 8,
      matchedCount: 0,
      chunkIds: [],
      model: 'qwen-plus',
      latencyMs,
      fallbackType: 'api_error',
      errorMessage
    });

    return NextResponse.json(
      {
        error: '回答生成失败',
        message: errorMessage,
        answer: '处理请求时发生错误。',
        keyFindings: [],
        evidence: [],
        limitations: errorMessage,
        suggestedFollowUpQuestions: [],
        retrieval: { totalChunks: 0, matchedCount: 0, topK: 0 },
        model: 'qwen-plus',
        fallbackType: 'api_error'
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/rag/answer
 *
 * 健康检查
 */
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    message: 'RAG answer API is available'
  });
}

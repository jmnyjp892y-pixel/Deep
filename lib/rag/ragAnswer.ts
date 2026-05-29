/**
 * RAG Answer - Phase 4C
 *
 * 基于检索到的 chunks 使用 Qwen 生成证据型回答
 */

import { searchRagChunks, type RagChunkSearchResult } from './chunkSearch';

const QWEN_BASE_URL =
  process.env.QWEN_BASE_URL ??
  "https://dashscope.aliyuncs.com/compatible-mode/v1";

const QWEN_MODEL = process.env.QWEN_MODEL ?? "qwen-plus";

const API_KEY = process.env.DASHSCOPE_API_KEY;

const QWEN_TIMEOUT_MS = parseInt(
  process.env.QWEN_TIMEOUT_MS ?? "120000",
  10
) || 120000;

const MAX_ANSWER_TOKENS = 2000;

export interface RagAnswerEvidence {
  chunkId: string;
  paperId: string;
  title: string;
  year: number;
  section: string;
  score: number;
  textPreview: string;
  usedInAnswer: boolean;
}

export interface RagAnswerUsedEvidence {
  chunkId: string;
  paperId: string;
  reason: string;
}

export interface RagAnswerResponse {
  query: string;
  answer: string;
  keyFindings: string[];
  evidence: RagAnswerEvidence[];
  limitations: string;
  suggestedFollowUpQuestions: string[];
  retrieval: {
    totalChunks: number;
    matchedCount: number;
    topK: number;
  };
  model: string;
  fallbackType: string;
}

export interface AnswerParams {
  query: string;
  topK?: number;
  sectionFilter?: string[];
  answerLanguage?: 'zh' | 'en';
}

interface QwenAnswerResponse {
  answer: string;
  keyFindings: string[];
  usedEvidence: RagAnswerUsedEvidence[];
  limitations: string;
  suggestedFollowUpQuestions: string[];
}

/**
 * 格式化 chunks 为 Qwen 的 evidence context
 */
function formatEvidenceContext(chunks: RagChunkSearchResult[]): string {
  return chunks.map((chunk, index) => {
    const textPreview = chunk.textPreview.substring(0, 1000);
    return `[${index + 1}] ${chunk.paperId} - ${chunk.title}
Section: ${chunk.section}
Keywords: ${chunk.keywords.slice(0, 5).join(', ')}
Content: ${textPreview}
---`;
  }).join('\n\n');
}

/**
 * 构建 RAG Answer Prompt
 */
function buildAnswerPrompt(
  query: string,
  evidenceContext: string,
  language: 'zh' | 'en'
): string {
  return `你是一位论文综述助手。你的任务是基于给定的 evidence chunks 回答用户问题。

## 重要规则

1. **只能基于给定 evidence 回答**，不要编造任何未出现在 chunks 中的数据、指标、模型结构或实验结果。
2. **如果证据不足**，必须明确说明"当前证据不足"或"基于现有证据无法确定"。
3. **引用论文明确**：回答中要标注 paperId（如 P003、P033）和 section（如 method、spatialFrequency）。
4. **归纳而非罗列**：按主题归类，不要简单堆砌论文标题。
5. **使用${language === 'zh' ? '中文' : 'English'}回答**。
6. **输出严格 JSON**：不要 markdown，不要 \`\`\`json，不要解释文字。

## 用户问题

${query}

## Evidence Chunks

${evidenceContext}

## 输出格式

请返回如下 JSON 结构（不要有任何额外文字）：

{
  "answer": "基于检索到的论文片段，……（详细归纳回答，200-400 字）",
  "keyFindings": [
    "发现 1：……",
    "发现 2：……",
    "发现 3：……"
  ],
  "usedEvidence": [
    {
      "chunkId": "P033-spatialFrequency-001",
      "paperId": "P033",
      "reason": "该片段直接说明了空间 - 频域特征融合方法的具体实现。"
    }
  ],
  "limitations": "当前证据主要来自摘要和章节片段，仍需阅读全文确认具体实验设置。",
  "suggestedFollowUpQuestions": [
    "哪些论文做了跨数据集泛化实验？",
    "这些方法是否包含消融实验？"
  ]
}`;
}

/**
 * 调用 Qwen API
 */
async function callQwenForAnswer(messages: Array<{ role: string; content: string }>): Promise<string> {
  if (!API_KEY) {
    throw new Error('DASHSCOPE_API_KEY 未配置');
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), QWEN_TIMEOUT_MS);

  try {
    const response = await fetch(`${QWEN_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: QWEN_MODEL,
        messages,
        temperature: 0.1,
        max_tokens: MAX_ANSWER_TOKENS,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text().catch(() => '未知错误');
      throw new Error(
        `Qwen API 调用失败：${response.status} ${response.statusText} - ${errorText}`
      );
    }

    const data = await response.json();

    if (!data.choices || !data.choices[0]?.message?.content) {
      throw new Error('Qwen 返回格式异常');
    }

    return data.choices[0].message.content;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

/**
 * 解析 Qwen JSON 响应
 */
function parseQwenAnswerResponse(content: string): QwenAnswerResponse {
  try {
    // 尝试清理可能的 markdown 包裹
    let cleanedContent = content.trim();
    cleanedContent = cleanedContent.replace(/^```json\s*/i, '').replace(/```\s*$/, '');
    cleanedContent = cleanedContent.replace(/^```\s*/i, '').replace(/```\s*$/, '');

    const parsed = JSON.parse(cleanedContent);

    return {
      answer: typeof parsed.answer === 'string' ? parsed.answer : '解析失败',
      keyFindings: Array.isArray(parsed.keyFindings) ? parsed.keyFindings : [],
      usedEvidence: Array.isArray(parsed.usedEvidence) ? parsed.usedEvidence : [],
      limitations: typeof parsed.limitations === 'string' ? parsed.limitations : '',
      suggestedFollowUpQuestions: Array.isArray(parsed.suggestedFollowUpQuestions) ? parsed.suggestedFollowUpQuestions : [],
    };
  } catch (error) {
    throw new Error(`JSON 解析失败：${error instanceof Error ? error.message : '未知错误'}`);
  }
}

/**
 * 生成 fallback 回答
 */
function generateFallbackAnswer(
  chunks: RagChunkSearchResult[],
  fallbackType: string
): Omit<RagAnswerResponse, 'query' | 'retrieval'> {
  const evidence = chunks.map(chunk => ({
    chunkId: chunk.chunkId,
    paperId: chunk.paperId,
    title: chunk.title,
    year: chunk.year,
    section: chunk.section,
    score: chunk.score,
    textPreview: chunk.textPreview.substring(0, 300),
    usedInAnswer: true
  }));

  let answer: string;
  if (fallbackType === 'no_evidence') {
    answer = '当前论文库中未检索到足够证据来回答这个问题。建议：\n\n1. 尝试使用更具体的关键词，如论文 ID（P001、P033 等）。\n2. 放宽检索范围，移除过于具体的限定词。\n3. 使用不同的表述方式重新提问。';
  } else {
    answer = 'AI 回答生成暂时失败。以下是检索到的相关证据片段，可供人工查看：\n\n' +
      evidence.slice(0, 3).map(e => `- [${e.paperId}] ${e.title} (${e.section}): ${e.textPreview.substring(0, 100)}...`).join('\n');
  }

  return {
    answer,
    keyFindings: [],
    evidence,
    limitations: fallbackType === 'no_evidence'
      ? '当前检索未找到相关证据。'
      : '由于 Qwen 输出解析失败，本次未生成完整综合回答。',
    suggestedFollowUpQuestions: [],
    model: QWEN_MODEL,
    fallbackType
  };
}

/**
 * 主函数：基于 RAG chunks 生成 AI 回答
 */
export async function generateRagAnswer(
  params: AnswerParams
): Promise<RagAnswerResponse> {
  const { query, topK = 8, sectionFilter, answerLanguage = 'zh' } = params;

  if (!query || query.trim().length === 0) {
    throw new Error('查询不能为空');
  }

  const safeTopK = Math.min(Math.max(Number(topK) || 8, 1), 12);

  // Step 1: 检索 chunks
  const searchResult = await searchRagChunks({
    query,
    topK: safeTopK,
    sectionFilter
  });

  // Step 2: 检查是否有召回
  if (searchResult.matchedCount === 0 || searchResult.results.length === 0) {
    const fallbackResponse = generateFallbackAnswer([], 'no_evidence');
    return {
      query,
      ...fallbackResponse,
      retrieval: {
        totalChunks: searchResult.totalChunks,
        matchedCount: searchResult.matchedCount,
        topK: safeTopK
      }
    } as RagAnswerResponse;
  }

  const chunks = searchResult.results;

  // Step 3: 格式化 evidence context
  const evidenceContext = formatEvidenceContext(chunks);

  // Step 4: 构建 prompt 并调用 Qwen
  const prompt = buildAnswerPrompt(query, evidenceContext, answerLanguage);

  const messages = [
    {
      role: 'system',
      content: '你是一位论文综述助手，专门基于给定的论文片段证据回答用户问题。你必须严格基于证据回答，不能编造。输出必须是纯 JSON，不要 markdown。'
    },
    {
      role: 'user',
      content: prompt
    }
  ];

  console.log('[rag/answer] 开始调用 Qwen API...');
  console.log('[rag/answer] query:', query);
  console.log('[rag/answer] topK:', safeTopK);
  console.log('[rag/answer] matchedCount:', searchResult.matchedCount);

  const startTime = Date.now();

  try {
    const qwenContent = await callQwenForAnswer(messages);
    const latencyMs = Date.now() - startTime;

    console.log('[rag/answer] Qwen 响应耗时:', latencyMs, 'ms');

    // Step 5: 解析 Qwen 响应
    const qwenResponse = parseQwenAnswerResponse(qwenContent);

    // Step 6: 构建完整响应
    const evidence: RagAnswerEvidence[] = chunks.map(chunk => ({
      chunkId: chunk.chunkId,
      paperId: chunk.paperId,
      title: chunk.title,
      year: chunk.year,
      section: chunk.section,
      score: chunk.score,
      textPreview: chunk.textPreview.substring(0, 500),
      usedInAnswer: qwenResponse.usedEvidence.some(ue => ue.chunkId === chunk.chunkId)
    }));

    return {
      query,
      answer: qwenResponse.answer,
      keyFindings: qwenResponse.keyFindings,
      evidence,
      limitations: qwenResponse.limitations,
      suggestedFollowUpQuestions: qwenResponse.suggestedFollowUpQuestions,
      retrieval: {
        totalChunks: searchResult.totalChunks,
        matchedCount: searchResult.matchedCount,
        topK: safeTopK
      },
      model: QWEN_MODEL,
      fallbackType: 'none'
    };
  } catch (error) {
    const latencyMs = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : '未知错误';

    console.warn('[rag/answer] Qwen 调用或解析失败，返回 fallback:', errorMessage);
    console.log('[rag/answer] 耗时:', latencyMs, 'ms');

    // 返回 fallback 响应
    const fallbackResponse = generateFallbackAnswer(chunks, 'qwen_parse_failed');
    return {
      query,
      ...fallbackResponse,
      evidence: chunks.map(chunk => ({
        chunkId: chunk.chunkId,
        paperId: chunk.paperId,
        title: chunk.title,
        year: chunk.year,
        section: chunk.section,
        score: chunk.score,
        textPreview: chunk.textPreview.substring(0, 300),
        usedInAnswer: true
      })),
      retrieval: {
        totalChunks: searchResult.totalChunks,
        matchedCount: searchResult.matchedCount,
        topK: safeTopK
      }
    } as RagAnswerResponse;
  }
}

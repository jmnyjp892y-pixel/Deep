/**
 * RAG Chunk Search - Phase 4B
 *
 * 基于关键词和 BM25 近似的轻量级 chunk 检索
 */

import * as fs from 'fs';
import * as path from 'path';

export interface RagChunkSearchResult {
  chunkId: string;
  paperId: string;
  title: string;
  year: number;
  section: string;
  score: number;
  matchedTerms: string[];
  textPreview: string;
  keywords: string[];
}

export interface RagChunkSearchResponse {
  query: string;
  topK: number;
  totalChunks: number;
  matchedCount: number;
  results: RagChunkSearchResult[];
}

export interface SearchParams {
  query: string;
  topK?: number;
  sectionFilter?: string[];
  paperIds?: string[];
}

// 同义词扩展映射
const SYNONYM_MAP: Record<string, string[]> = {
  '空间域': ['spatial'],
  '频域': ['frequency', 'spectral'],
  '傅里叶': ['fourier', 'fft'],
  '小波': ['wavelet'],
  '曲波': ['curvelet'],
  '时序': ['temporal', 'spatiotemporal'],
  '泛化': ['generalization', 'cross-dataset'],
  '消融': ['ablation'],
  '数据集': ['dataset'],
  '鲁棒性': ['robustness', 'compression', 'degradation'],
  '唇形同步': ['lip-sync', 'mouth', 'audio-visual'],
  'lip-sync': ['lip-sync', 'mouth', 'audio-visual'],
  'temporal': ['temporal', 'spatiotemporal'],
  'spatial': ['spatial'],
  'frequency': ['frequency', 'spectral'],
  'wavelet': ['wavelet'],
  'curvelet': ['curvelet'],
  'fourier': ['fourier', 'fft'],
  'fft': ['fourier', 'fft'],
  'dct': ['dct', 'cosine'],
  'generalization': ['generalization', 'cross-dataset'],
  'ablation': ['ablation'],
  'dataset': ['dataset'],
  'robustness': ['robustness', 'compression', 'degradation'],
};

/**
 * 读取 chunks.jsonl 文件
 */
async function loadChunks(): Promise<Array<Record<string, unknown>>> {
  const chunksPath = path.join(process.cwd(), 'data', 'rag', 'chunks.jsonl');

  if (!fs.existsSync(chunksPath)) {
    throw new Error('chunks.jsonl 文件不存在');
  }

  const content = fs.readFileSync(chunksPath, 'utf8');
  const lines = content.split('\n').filter(line => line.trim());

  return lines.map(line => JSON.parse(line));
}

/**
 * 文本分词
 */
function tokenize(text: string): string[] {
  // 提取英文单词（小写）
  const enTokens = text.toLowerCase().match(/[a-z0-9-]+/g) || [];

  // 提取中文词组（简单的双字/三字组合）
  const cnTokens = text.match(/[一-龥]{2,4}/g) || [];

  return [...enTokens, ...cnTokens];
}

/**
 * 扩展查询词（同义词）
 */
function expandQueryTerms(terms: string[]): string[] {
  const expanded = new Set<string>();

  for (const term of terms) {
    expanded.add(term.toLowerCase());

    // 检查是否有同义词扩展
    for (const [key, synonyms] of Object.entries(SYNONYM_MAP)) {
      if (term.toLowerCase().includes(key.toLowerCase()) ||
          synonyms.some(s => term.toLowerCase().includes(s.toLowerCase()))) {
        synonyms.forEach(s => expanded.add(s.toLowerCase()));
        expanded.add(key.toLowerCase());
      }
    }
  }

  return Array.from(expanded);
}

/**
 * 计算 BM25 近似分数
 */
function calculateBM25Score(
  chunk: Record<string, unknown>,
  queryTerms: string[],
  expandedTerms: string[],
  sectionFilter?: string[]
): { score: number; matchedTerms: string[] } {
  let score = 0;
  const matchedTerms = new Set<string>();

  const title = (chunk.title as string || '').toLowerCase();
  const text = (chunk.text as string || '').toLowerCase();
  const section = (chunk.section as string || '');
  const keywords = (chunk.keywords as string[]) || [];
  const paperId = (chunk.paperId as string || '');

  // 1. title 命中：+10
  for (const term of queryTerms) {
    if (title.includes(term.toLowerCase())) {
      score += 10;
      matchedTerms.add(term);
    }
  }

  // 2. section 命中：+5
  if (queryTerms.some(t => section.toLowerCase().includes(t.toLowerCase()))) {
    score += 5;
    matchedTerms.add(section);
  }

  // 3. keywords 命中：+8
  for (const keyword of keywords) {
    const keywordLower = keyword.toLowerCase();
    for (const term of expandedTerms) {
      if (keywordLower.includes(term) || term.includes(keywordLower)) {
        score += 8;
        matchedTerms.add(keyword);
      }
    }
  }

  // 4. text 短语命中（2 词以上）：+12
  const biWords = [];
  for (let i = 0; i < queryTerms.length - 1; i++) {
    biWords.push(`${queryTerms[i]} ${queryTerms[i + 1]}`);
  }
  for (const biWord of biWords) {
    if (text.includes(biWord)) {
      score += 12;
      matchedTerms.add(biWord);
    }
  }

  // 5. text 单词命中：+3
  for (const term of expandedTerms) {
    if (term.length > 2 && text.includes(term)) {
      score += 3;
      matchedTerms.add(term);
    }
  }

  // 6. paperId 精确命中：+20
  if (queryTerms.some(t => t.toLowerCase() === paperId.toLowerCase())) {
    score += 20;
    matchedTerms.add(paperId);
  }

  // 7. sectionFilter 匹配：额外 +5
  if (sectionFilter && sectionFilter.includes(section)) {
    score += 5;
  }

  return { score, matchedTerms: Array.from(matchedTerms) };
}

/**
 * 生成文本预览
 */
function generatePreview(text: string, maxLength: number = 500): string {
  if (text.length <= maxLength) {
    return text;
  }

  // 尝试在句子边界截断
  const truncated = text.substring(0, maxLength);
  const lastPeriod = truncated.lastIndexOf('.');
  const lastChinesePeriod = truncated.lastIndexOf('。');
  const lastBreak = Math.max(lastPeriod, lastChinesePeriod);

  if (lastBreak > maxLength * 0.7) {
    return truncated.substring(0, lastBreak + 1);
  }

  return truncated + '...';
}

/**
 * 主搜索函数
 */
export async function searchRagChunks(
  params: SearchParams
): Promise<RagChunkSearchResponse> {
  const { query, topK = 10, sectionFilter, paperIds } = params;

  if (!query || query.trim().length === 0) {
    throw new Error('查询不能为空');
  }

  const safeTopK = Math.min(Math.max(Number(topK) || 10, 1), 30);

  // 加载 chunks
  const chunks = await loadChunks();
  const totalChunks = chunks.length;

  // 分词和扩展
  const queryTerms = tokenize(query);
  const expandedTerms = expandQueryTerms(queryTerms);

  console.log('[rag/search] 查询词:', queryTerms);
  console.log('[rag/search] 扩展词:', expandedTerms);

  // 打分和排序
  const scoredChunks = chunks
    .map(chunk => {
      // 如果指定了 paperIds 过滤
      if (paperIds && paperIds.length > 0) {
        if (!paperIds.includes(chunk.paperId as string)) {
          return null;
        }
      }

      const { score, matchedTerms } = calculateBM25Score(
        chunk,
        queryTerms,
        expandedTerms,
        sectionFilter
      );

      return {
        chunk,
        score,
        matchedTerms
      };
    })
    .filter((result): result is { chunk: Record<string, unknown>; score: number; matchedTerms: string[] } => result !== null && result.score > 0)
    .sort((a, b) => b.score - a.score);

  // 取 topK
  const topResults = scoredChunks.slice(0, safeTopK);

  // 格式化结果
  const results: RagChunkSearchResult[] = topResults.map(({ chunk, score, matchedTerms }) => ({
    chunkId: chunk.chunkId as string,
    paperId: chunk.paperId as string,
    title: chunk.title as string,
    year: chunk.year as number,
    section: chunk.section as string,
    score: Math.round(score * 100) / 100,
    matchedTerms,
    textPreview: generatePreview(chunk.text as string, 500),
    keywords: chunk.keywords as string[]
  }));

  return {
    query,
    topK: safeTopK,
    totalChunks,
    matchedCount: results.length,
    results
  };
}

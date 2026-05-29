#!/usr/bin/env node

/**
 * RAG Chunk Builder - Phase 4A
 *
 * 基于 papers.json 和 data/paper-sections 生成结构化 RAG chunks
 * 输出：data/rag/chunks.jsonl 和 data/rag/chunk-build-report.json
 */

const fs = require('fs');
const path = require('path');

// ==================== 配置常量 ====================

const PAPERS_JSON_PATH = path.join(__dirname, '..', 'public', 'paper', 'papers.json');
const SECTIONS_DIR = path.join(__dirname, '..', 'data', 'paper-sections');
const RAG_DIR = path.join(__dirname, '..', 'data', 'rag');
const CHUNKS_JSONL_PATH = path.join(RAG_DIR, 'chunks.jsonl');
const REPORT_PATH = path.join(RAG_DIR, 'chunk-build-report.json');

// 排除的 partial_enriched 论文
const EXCLUDED_IDS = ['P021', 'P044', 'P048', 'P049'];

// Chunk 切分参数
const MAX_CHARS = 4000;
const OVERLAP_CHARS = 500;
const MIN_CHUNK_CHARS = 200;

// Section 类型映射
const SECTION_TYPES = [
  'abstract',
  'intro',
  'method',
  'experiment',
  'dataset',
  'ablation',
  'generalization',
  'spatialFrequency'
];

const SECTION_TO_FIELD = {
  abstract: 'abstractSnippet',
  intro: 'introSnippet',
  method: 'methodSnippet',
  experiment: 'experimentSnippet',
  dataset: 'datasetSnippet',
  ablation: 'ablationSnippet',
  generalization: 'generalizationSnippet',
  spatialFrequency: 'spatialFrequencySnippet'
};

const SECTION_TO_SOURCE = {
  abstract: 'abstractSnippet',
  intro: 'introSnippet',
  method: 'sectionSnippet',
  experiment: 'sectionSnippet',
  dataset: 'sectionSnippet',
  ablation: 'sectionSnippet',
  generalization: 'sectionSnippet',
  spatialFrequency: 'sectionSnippet'
};

const CHUNK_TYPE_MAP = {
  abstract: 'summary',
  intro: 'summary',
  method: 'evidence',
  experiment: 'evidence',
  dataset: 'evidence',
  ablation: 'evidence',
  generalization: 'evidence',
  spatialFrequency: 'evidence'
};

// 关键词词库
const KEYWORD_VOCAB = [
  'deepfake', 'forgery', 'detection', 'spatial', 'frequency', 'temporal',
  'wavelet', 'fourier', 'fft', 'dct', 'curvelet', 'transformer', 'attention',
  'generalization', 'dataset', 'ablation', 'compression', 'robustness',
  'lip-sync', 'audio-visual', 'localization', 'artifact', 'texture',
  'high-frequency', 'low-frequency', 'faceforensics', 'ff++', 'gan',
  'vision transformer', 'vit', 'cnn', 'resnet', 'xception', 'mesonet',
  'cross-dataset', 'domain adaptation', 'few-shot', 'zero-shot',
  'video', 'frame', 'sequence', 'rnn', 'lstm', '3d cnn', 'i3d',
  'frequency domain', 'spectral', 'dft', 'fdct', 'multi-scale',
  'directional', 'wedge', 'scale-aware', 'attention mechanism',
  'regularization', 'adversarial training', 'data augmentation',
  'facial', 'identity', 'expression', 'morphable model', 'landmark',
  'reenactment', 'manipulation', 'synthesis', 'diffusion', 'autoencoder'
];

// ==================== 工具函数 ====================

/**
 * 按语义边界切分文本
 * 优先按句号、分号、换行切分
 */
function splitIntoChunks(text, section) {
  const chunks = [];

  if (!text || text.trim().length === 0) {
    return chunks;
  }

  const cleanText = text.trim();

  // 如果文本较短，直接作为一个 chunk
  if (cleanText.length <= MAX_CHARS) {
    if (cleanText.length >= MIN_CHUNK_CHARS || section === 'abstract' || section === 'intro') {
      chunks.push(cleanText);
    }
    return chunks;
  }

  // 长文本需要切分
  let remaining = cleanText;

  while (remaining.length > 0) {
    // 尝试在句子边界切分
    let cutPoint = Math.min(MAX_CHARS, remaining.length);

    if (cutPoint < remaining.length) {
      // 在 cutPoint 附近寻找合适的切分点（句号、分号、换行）
      const searchStart = Math.max(0, cutPoint - 200);
      const searchEnd = cutPoint;
      const searchRegion = remaining.substring(searchStart, searchEnd);

      // 优先找句号
      let lastSentenceEnd = searchRegion.lastIndexOf('。');
      if (lastSentenceEnd === -1) lastSentenceEnd = searchRegion.lastIndexOf('.');

      // 找分号
      let lastSemiEnd = searchRegion.lastIndexOf('；');
      if (lastSemiEnd === -1) lastSemiEnd = searchRegion.lastIndexOf(';');

      // 找换行
      let lastNewlineEnd = searchRegion.lastIndexOf('\n');

      const bestEnd = Math.max(lastSentenceEnd, lastSemiEnd, lastNewlineEnd);

      if (bestEnd > searchStart + 50) {
        // 找到了合适的切分点
        cutPoint = searchStart + bestEnd + 1;
      }
    }

    const chunk = remaining.substring(0, cutPoint).trim();

    if (chunk.length >= MIN_CHUNK_CHARS || section === 'abstract' || section === 'intro') {
      chunks.push(chunk);
    }

    // 移动剩余文本，考虑 overlap
    if (cutPoint >= remaining.length) {
      break;
    }

    const overlapStart = Math.max(0, cutPoint - OVERLAP_CHARS);
    remaining = remaining.substring(overlapStart).trim();

    // 避免死循环
    if (remaining.length === 0 || remaining.length === cutPoint) {
      break;
    }
  }

  return chunks;
}

/**
 * 从文本中提取关键词
 */
function extractKeywords(title, text, section) {
  const keywords = new Set();
  const searchText = `${title} ${text}`.toLowerCase();

  for (const keyword of KEYWORD_VOCAB) {
    if (searchText.includes(keyword.toLowerCase())) {
      keywords.add(keyword.toLowerCase());
    }
  }

  // 添加 section 相关的关键词
  if (section === 'spatialFrequency') {
    keywords.add('spatial');
    keywords.add('frequency');
  }
  if (section === 'ablation') {
    keywords.add('ablation');
  }
  if (section === 'generalization') {
    keywords.add('generalization');
    keywords.add('cross-dataset');
  }
  if (section === 'dataset') {
    keywords.add('dataset');
    keywords.add('benchmark');
  }
  if (section === 'experiment') {
    keywords.add('experiment');
    keywords.add('evaluation');
  }
  if (section === 'method') {
    keywords.add('method');
    keywords.add('architecture');
  }

  return Array.from(keywords).sort();
}

/**
 * 估算 token 数量（粗略估计：中文字符数/2 + 英文字符数）
 */
function estimateTokens(text) {
  if (!text) return 0;
  const chineseChars = (text.match(/[一-龥]/g) || []).length;
  const otherChars = text.length - chineseChars;
  return Math.ceil(chineseChars / 2 + otherChars / 4);
}

/**
 * 生成 chunkId
 */
function generateChunkId(paperId, section, index) {
  return `${paperId}-${section}-${String(index).padStart(3, '0')}`;
}

// ==================== 主逻辑 ====================

/**
 * 读取 section 文件
 */
function loadSectionFile(paperId) {
  const sectionPath = path.join(SECTIONS_DIR, `${paperId}.sections.json`);

  if (!fs.existsSync(sectionPath)) {
    return null;
  }

  try {
    const content = fs.readFileSync(sectionPath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.warn(`[WARN] 读取 section 文件失败：${paperId}`, error.message);
    return null;
  }
}

/**
 * 处理单篇论文，生成 chunks
 */
function processPaper(paper, sectionsData) {
  const chunks = [];
  const processedSections = [];

  for (const section of SECTION_TYPES) {
    let text = null;

    // 获取文本内容
    if (section === 'abstract' || section === 'intro') {
      text = paper[SECTION_TO_FIELD[section]];
    } else if (sectionsData && sectionsData.sections) {
      text = sectionsData.sections[SECTION_TO_FIELD[section]];
    }

    if (!text || text.trim().length === 0) {
      continue;
    }

    // 切分文本
    const sectionChunks = splitIntoChunks(text, section);

    for (let i = 0; i < sectionChunks.length; i++) {
      const chunkText = sectionChunks[i];
      const chunkIndex = i + 1;

      const chunk = {
        chunkId: generateChunkId(paper.id, section, chunkIndex),
        paperId: paper.id,
        title: paper.title,
        year: paper.year,
        section: section,
        chunkType: CHUNK_TYPE_MAP[section],
        text: chunkText,
        source: SECTION_TO_SOURCE[section],
        parentField: SECTION_TO_FIELD[section],
        chunkIndex: chunkIndex,
        tokenEstimate: estimateTokens(chunkText),
        charLength: chunkText.length,
        keywords: extractKeywords(paper.title, chunkText, section),
        createdAt: new Date().toISOString()
      };

      chunks.push(chunk);
    }

    if (sectionChunks.length > 0) {
      processedSections.push(section);
    }
  }

  return { chunks, processedSections };
}

/**
 * 主函数
 */
function main() {
  console.log('='.repeat(60));
  console.log('RAG Chunk Builder - Phase 4A');
  console.log('='.repeat(60));
  console.log();

  const startTime = Date.now();
  const builtAt = new Date().toISOString();

  // 确保输出目录存在
  if (!fs.existsSync(RAG_DIR)) {
    fs.mkdirSync(RAG_DIR, { recursive: true });
  }

  // 备份旧文件
  if (fs.existsSync(CHUNKS_JSONL_PATH)) {
    const timestamp = Date.now();
    const backupPath = path.join(RAG_DIR, `chunks.backup.${timestamp}.jsonl`);
    fs.copyFileSync(CHUNKS_JSONL_PATH, backupPath);
    console.log(`[INFO] 已备份旧 chunks 文件：${backupPath}`);
  }

  // 读取 papers.json
  console.log('[INFO] 读取 papers.json...');
  const papers = JSON.parse(fs.readFileSync(PAPERS_JSON_PATH, 'utf8'));
  const paperTotal = papers.length;
  console.log(`[INFO] 论文总数：${paperTotal}`);

  // 统计目标论文
  const targetPapers = papers.filter(paper => {
    // 排除 partial_enriched
    if (EXCLUDED_IDS.includes(paper.id)) {
      return false;
    }

    // 检查 metadataStatus
    if (paper.metadataStatus !== 'enriched') {
      return false;
    }

    // 至少有一个非空片段
    const hasAbstract = paper.abstractSnippet && paper.abstractSnippet.trim().length > 0;
    const hasIntro = paper.introSnippet && paper.introSnippet.trim().length > 0;

    return hasAbstract || hasIntro;
  });

  const targetPaperCount = targetPapers.length;
  console.log(`[INFO] 目标论文数：${targetPaperCount}`);
  console.log(`[INFO] 跳过的 partial_enriched: ${EXCLUDED_IDS.join(', ')}`);
  console.log();

  // 初始化统计
  const stats = {
    builtAt,
    paperTotal,
    targetPaperCount,
    skippedPartialIds: EXCLUDED_IDS,
    processedPaperCount: 0,
    totalChunkCount: 0,
    chunkCountBySection: {},
    chunksPerPaper: [],
    missingSectionFiles: [],
    emptySectionFields: [],
    warnings: [],
    nextStepSuggestion: '下一步进行 4B：基于 chunks.jsonl 实现关键词/BM25 检索。'
  };

  // 初始化 section 计数
  SECTION_TYPES.forEach(sec => {
    stats.chunkCountBySection[sec] = 0;
  });

  // 处理每篇论文
  const allChunks = [];
  const missingSectionIds = [];

  for (const paper of targetPapers) {
    // 加载 section 文件
    const sectionsData = loadSectionFile(paper.id);

    if (!sectionsData) {
      missingSectionIds.push(paper.id);
      stats.warnings.push(`论文 ${paper.id} 缺少 section 文件，仅使用 abstract/intro`);
    }

    const { chunks, processedSections } = processPaper(paper, sectionsData);

    if (chunks.length > 0) {
      allChunks.push(...chunks);
      stats.processedPaperCount++;
      stats.totalChunkCount += chunks.length;

      // 统计每个 section 的 chunk 数
      chunks.forEach(chunk => {
        stats.chunkCountBySection[chunk.section]++;
      });

      // 记录每篇论文的 chunk 信息
      stats.chunksPerPaper.push({
        paperId: paper.id,
        title: paper.title,
        chunkCount: chunks.length,
        sections: processedSections
      });
    } else {
      stats.warnings.push(`论文 ${paper.id} 未生成任何 chunk`);
    }
  }

  stats.missingSectionFiles = missingSectionIds;

  // 写入 chunks.jsonl
  console.log('[INFO] 写入 chunks.jsonl...');
  const jsonlContent = allChunks.map(chunk => JSON.stringify(chunk)).join('\n');
  fs.writeFileSync(CHUNKS_JSONL_PATH, jsonlContent, 'utf8');
  console.log(`[INFO] 已写入 ${allChunks.length} 条 chunks`);

  // 写入报告
  console.log('[INFO] 写入 chunk-build-report.json...');
  fs.writeFileSync(REPORT_PATH, JSON.stringify(stats, null, 2), 'utf8');

  const elapsedMs = Date.now() - startTime;

  // 输出摘要
  console.log();
  console.log('='.repeat(60));
  console.log('构建完成');
  console.log('='.repeat(60));
  console.log(`总论文数：${paperTotal}`);
  console.log(`目标论文数：${targetPaperCount}`);
  console.log(`跳过 partial_enriched: ${EXCLUDED_IDS.length} 篇 (${EXCLUDED_IDS.join(', ')})`);
  console.log(`成功处理论文数：${stats.processedPaperCount}`);
  console.log(`总 chunk 数：${stats.totalChunkCount}`);
  console.log();
  console.log('各 section chunk 数:');
  SECTION_TYPES.forEach(sec => {
    console.log(`  - ${sec}: ${stats.chunkCountBySection[sec]}`);
  });
  console.log();
  console.log(`缺失 section 文件：${stats.missingSectionFiles.length} 篇`);
  if (stats.missingSectionFiles.length > 0) {
    console.log(`  ID: ${stats.missingSectionFiles.slice(0, 10).join(', ')}${stats.missingSectionFiles.length > 10 ? '...' : ''}`);
  }
  console.log();
  console.log(`警告数：${stats.warnings.length}`);
  console.log();
  console.log(`chunks.jsonl 路径：${CHUNKS_JSONL_PATH}`);
  console.log(`chunk-build-report.json 路径：${REPORT_PATH}`);
  console.log();
  console.log(`构建耗时：${elapsedMs}ms`);
  console.log();
  console.log('='.repeat(60));
  console.log('允许进入 4B：关键词/BM25 检索实现');
  console.log('='.repeat(60));
}

// 执行
main();

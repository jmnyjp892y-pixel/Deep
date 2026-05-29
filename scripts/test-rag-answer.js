#!/usr/bin/env node

/**
 * RAG Answer Test Script - Phase 4C
 *
 * 测试 5 个问题，验证 RAG 回答效果
 */

const fs = require('fs');
const path = require('path');
const http = require('http');

const BASE_URL = 'http://localhost:3010';
const LOGS_DIR = path.join(__dirname, '..', 'logs');
const REPORT_PATH = path.join(LOGS_DIR, 'rag-answer-test-report.json');

// 测试问题
const TEST_QUERIES = [
  {
    name: '空间域频域融合',
    query: '哪些论文做了空间域和频域融合？',
    topK: 8,
    sectionFilter: ['method', 'spatialFrequency']
  },
  {
    name: '频域检测 wavelet fourier dct curvelet',
    query: '哪些论文使用 wavelet、fourier、dct 或 curvelet 进行频域检测？',
    topK: 8,
    sectionFilter: ['method', 'spatialFrequency']
  },
  {
    name: 'temporal lip-sync deepfake',
    query: '哪些论文关注 temporal 或 lip-sync deepfake？',
    topK: 8,
    sectionFilter: ['method', 'experiment']
  },
  {
    name: '跨数据集泛化鲁棒性',
    query: '哪些论文做了跨数据集泛化或鲁棒性实验？',
    topK: 8,
    sectionFilter: ['generalization', 'experiment', 'ablation']
  },
  {
    name: '消融实验',
    query: '哪些论文包含消融实验，它们验证了什么模块？',
    topK: 8,
    sectionFilter: ['ablation', 'experiment']
  }
];

/**
 * 执行单个查询
 */
async function executeQuery(name, query, topK = 8, sectionFilter = []) {
  console.log(`\n[${name}] 执行查询...`);

  const startTime = Date.now();

  return new Promise((resolve) => {
    const postData = JSON.stringify({ query, topK, sectionFilter });

    const options = {
      hostname: 'localhost',
      port: BASE_URL.split(':')[2],
      path: '/api/rag/answer',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => { responseData += chunk; });
      res.on('end', () => {
        const latencyMs = Date.now() - startTime;

        if (res.statusCode !== 200) {
          console.error(`[${name}] 请求失败:`, res.statusCode, responseData.substring(0, 200));
          resolve({
            name,
            query,
            success: false,
            error: `HTTP ${res.statusCode}: ${responseData.substring(0, 200)}`,
            latencyMs
          });
          return;
        }

        try {
          const data = JSON.parse(responseData);

          console.log(`[${name}] 生成回答成功，耗时 ${latencyMs}ms`);
          console.log(`[${name}] fallbackType: ${data.fallbackType || 'none'}`);

          // 格式化结果
          const result = {
            name,
            query,
            success: true,
            latencyMs,
            fallbackType: data.fallbackType || 'none',
            model: data.model || 'unknown',
            matchedCount: data.retrieval?.matchedCount || 0,
            answer: data.answer,
            answerPreview: data.answer ? data.answer.substring(0, 500) + (data.answer.length > 500 ? '...' : '') : '',
            keyFindings: data.keyFindings || [],
            evidencePaperIds: (data.evidence || []).map(e => e.paperId),
            evidenceSections: [...new Set((data.evidence || []).map(e => e.section))],
            limitations: data.limitations || '',
            suggestedFollowUpQuestions: data.suggestedFollowUpQuestions || []
          };

          resolve(result);
        } catch (e) {
          resolve({
            name,
            query,
            success: false,
            error: `JSON parse error: ${e.message}`,
            latencyMs
          });
        }
      });
    });

    req.on('error', (e) => {
      const latencyMs = Date.now() - startTime;
      console.error(`[${name}] 异常:`, e.message);
      resolve({
        name,
        query,
        success: false,
        error: e.message,
        latencyMs
      });
    });

    req.write(postData);
    req.end();
  });
}

/**
 * 主函数
 */
async function main() {
  console.log('='.repeat(60));
  console.log('RAG Answer Test - Phase 4C');
  console.log('='.repeat(60));

  // 确保 logs 目录存在
  if (!fs.existsSync(LOGS_DIR)) {
    fs.mkdirSync(LOGS_DIR, { recursive: true });
  }

  const startTime = Date.now();
  const testResults = [];

  // 执行测试
  for (const testCase of TEST_QUERIES) {
    const result = await executeQuery(
      testCase.name,
      testCase.query,
      testCase.topK,
      testCase.sectionFilter
    );
    testResults.push(result);
  }

  const totalLatencyMs = Date.now() - startTime;

  // 生成报告
  const report = {
    testedAt: new Date().toISOString(),
    totalQueries: TEST_QUERIES.length,
    successfulQueries: testResults.filter(r => r.success).length,
    failedQueries: testResults.filter(r => !r.success).length,
    totalLatencyMs,
    avgLatencyMs: Math.round(totalLatencyMs / TEST_QUERIES.length),
    testResults: testResults.map(r => ({
      name: r.name,
      query: r.query,
      success: r.success,
      latencyMs: r.latencyMs,
      fallbackType: r.fallbackType || 'none',
      model: r.model || 'unknown',
      matchedCount: r.matchedCount || 0,
      answerPreview: r.answerPreview || '',
      keyFindings: r.keyFindings || [],
      evidencePaperIds: r.evidencePaperIds || [],
      evidenceSections: r.evidenceSections || [],
      limitations: r.limitations || '',
      suggestedFollowUpQuestions: r.suggestedFollowUpQuestions || []
    }))
  };

  // 写入报告
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');

  // 输出摘要
  console.log();
  console.log('='.repeat(60));
  console.log('测试完成');
  console.log('='.repeat(60));
  console.log(`总查询数：${TEST_QUERIES.length}`);
  console.log(`成功：${report.successfulQueries}`);
  console.log(`失败：${report.failedQueries}`);
  console.log(`总耗时：${totalLatencyMs}ms`);
  console.log(`平均耗时：${report.avgLatencyMs}ms`);
  console.log();
  console.log(`报告路径：${REPORT_PATH}`);
  console.log();

  // 输出每个查询的摘要
  console.log('各查询回答摘要:');
  console.log('-'.repeat(60));
  testResults.forEach(result => {
    console.log(`[${result.name}]`);
    if (result.success) {
      console.log(`  Fallback: ${result.fallbackType}`);
      console.log(`  Model: ${result.model}`);
      console.log(`  Matched: ${result.matchedCount} chunks`);
      console.log(`  Answer: ${result.answerPreview}`);
      console.log(`  Evidence Papers: ${result.evidencePaperIds.slice(0, 5).join(', ')}...`);
      console.log(`  Sections: ${result.evidenceSections.join(', ')}`);
      if (result.keyFindings.length > 0) {
        console.log(`  Key Findings: ${result.keyFindings.slice(0, 2).join('; ')}`);
      }
    } else {
      console.log(`  失败：${result.error}`);
    }
    console.log();
  });

  console.log('='.repeat(60));
  console.log('Phase 4C 完成');
  console.log('='.repeat(60));
}

// 执行
main().catch(console.error);

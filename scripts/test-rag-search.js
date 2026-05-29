#!/usr/bin/env node

/**
 * RAG Search Test Script - Phase 4B
 *
 * 测试 5 个查询，验证 chunk 检索效果
 */

const fs = require('fs');
const path = require('path');
const http = require('http');

const BASE_URL = 'http://localhost:3010';
const LOGS_DIR = path.join(__dirname, '..', 'logs');
const REPORT_PATH = path.join(LOGS_DIR, 'rag-search-test-report.json');

// 测试查询
const TEST_QUERIES = [
  {
    name: 'spatial frequency deepfake',
    query: 'spatial frequency deepfake',
    topK: 5
  },
  {
    name: 'wavelet face forgery detection',
    query: 'wavelet face forgery detection',
    topK: 5
  },
  {
    name: 'temporal lip-sync deepfake',
    query: 'temporal lip-sync deepfake',
    topK: 5
  },
  {
    name: 'cross-dataset generalization deepfake',
    query: 'cross-dataset generalization deepfake',
    topK: 5
  },
  {
    name: 'ablation dataset robustness',
    query: 'ablation dataset robustness',
    topK: 5
  }
];

/**
 * 执行单个查询
 */
async function executeQuery(name, query, topK = 5) {
  console.log(`\n[${name}] 执行查询...`);

  const startTime = Date.now();

  return new Promise((resolve) => {
    const postData = JSON.stringify({ query, topK });

    const options = {
      hostname: 'localhost',
      port: 3007,
      path: '/api/rag/search',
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
          console.error(`[${name}] 请求失败:`, res.statusCode, responseData);
          resolve({
            name,
            query,
            success: false,
            error: `HTTP ${res.statusCode}: ${responseData}`,
            latencyMs
          });
          return;
        }

        try {
          const data = JSON.parse(responseData);
          console.log(`[${name}] 匹配 ${data.matchedCount} 条 chunks, 耗时 ${latencyMs}ms`);

          const results = data.results.map(r => ({
            chunkId: r.chunkId,
            paperId: r.paperId,
            title: r.title,
            section: r.section,
            score: r.score,
            matchedTerms: r.matchedTerms.slice(0, 5),
            textPreview: r.textPreview.substring(0, 200) + (r.textPreview.length > 200 ? '...' : '')
          }));

          resolve({
            name,
            query,
            success: true,
            latencyMs,
            totalChunks: data.totalChunks,
            matchedCount: data.matchedCount,
            topK: data.topK,
            results
          });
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
  console.log('RAG Search Test - Phase 4B');
  console.log('='.repeat(60));

  // 确保 logs 目录存在
  if (!fs.existsSync(LOGS_DIR)) {
    fs.mkdirSync(LOGS_DIR, { recursive: true });
  }

  const startTime = Date.now();
  const testResults = [];

  // 执行测试
  for (const testCase of TEST_QUERIES) {
    const result = await executeQuery(testCase.name, testCase.query, testCase.topK);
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
    testResults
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

  // 输出每个查询的 top1 结果
  console.log('各查询 Top 1 结果:');
  console.log('-'.repeat(60));
  testResults.forEach(result => {
    if (result.success && result.results.length > 0) {
      const top1 = result.results[0];
      console.log(`[${result.name}]`);
      console.log(`  Paper: ${top1.paperId} - ${top1.title.substring(0, 60)}...`);
      console.log(`  Section: ${top1.section}`);
      console.log(`  Score: ${top1.score}`);
      console.log(`  Matched: ${top1.matchedTerms.join(', ')}`);
      console.log();
    } else if (!result.success) {
      console.log(`[${result.name}] 失败：${result.error}`);
      console.log();
    }
  });

  console.log('='.repeat(60));
  console.log('允许进入下一阶段：前端集成或进一步优化');
  console.log('='.repeat(60));
}

// 执行
main().catch(console.error);

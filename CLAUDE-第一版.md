# DeepfakePaperScout - AI 编程助手开发指南

## 项目概述

DeepfakePaperScout 是一个面向计算机视觉硕士生的深度伪造检测文献相关性判断 Agent MVP。

**当前阶段目标**：优先保证产品闭环，而非复杂架构。

**核心流程**：
```
搜索页输入条件 → 结果页展示论文 → 论文筛选 → 查看详情 → 导出 Excel
```

**后续规划**：逐步接入真实 arXiv 数据、大模型相关性判断、评测体系。

---

## 项目结构

```
app/
├── page.tsx                      # 搜索页
├── results/page.tsx              # 结果页
├── layout.tsx                    # 根布局
├── globals.css                   # 全局样式
└── api/arxiv/search/route.ts     # arXiv 检索 API

components/
├── Navbar.tsx                    # 顶部导航
├── SearchForm.tsx                # 搜索表单
├── ResultSummary.tsx             # 结果统计与 Tab 筛选
├── PaperCard.tsx                 # 论文卡片
├── PaperDetailModal.tsx          # 论文详情弹窗
└── ExportButton.tsx              # Excel 导出按钮

data/
└── mockPapers.ts                 # Mock 论文数据

types/
└── paper.ts                      # Paper 类型定义

lib/
├── storage.ts                    # localStorage 封装
├── exportExcel.ts                # Excel 导出逻辑
└── arxiv.ts                      # arXiv 检索逻辑
```

**结构约束**：
1. 不要随意移动或重命名文件。
2. 不要创建重复项目文件夹。
3. 页面、组件、工具函数、类型、mock 数据要分层管理。
4. 不要把所有逻辑堆进一个文件。

---

## 不可破坏的现有功能

后续开发**严禁破坏**以下功能：

- [ ] 搜索页可以输入关键词、年份范围、细节描述、摘要。
- [ ] 不填写关键词时会提示错误。
- [ ] 填写关键词后可以跳转到 /results。
- [ ] 结果页可以读取搜索条件。
- [ ] 结果页可以展示论文列表。
- [ ] Tab 筛选可以切换：全部 / 强相关 / 扩展阅读。
- [ ] 论文详情弹窗可以打开和关闭。
- [ ] Excel 导出可以导出当前筛选状态下的数据。
- [ ] arXiv 检索失败时必须回退 mock 数据，不能让页面崩溃。
- [ ] 页面不能无限 loading，接口失败必须有兜底返回。

---

## 开发边界规则

**每次开发必须遵守**：

1. 每次只做一个明确任务，不要一次性扩展多个功能。
2. 修改前先理解现有逻辑。
3. 不要删除已有功能。
4. 不要重构与当前任务无关的代码。
5. 不要修改 `package.json`，除非任务明确需要新增依赖。
6. 不要安装无关依赖。
7. 不要引入新的 UI 框架（如 shadcn/ui、lucide-react），除非明确要求。
8. 不要接入数据库，除非任务明确要求。
9. 不要接入大模型 API，除非任务明确进入 AI 判断阶段。
10. 不要改变现有 UI 风格，只做必要优化。
11. 如需修改不在任务范围内的文件，先说明原因。
12. 如果发现已有文件已实现目标，则跳过，不要重复生成。

---

## arXiv 检索规则

1. **必须通过 Next.js API Route**，前端组件禁止直接请求 arXiv。
2. **API 路径**：`/api/arxiv/search`
3. **检索逻辑放在**：`lib/arxiv.ts`
4. **错误处理**：请求失败、429、超时或无结果时，必须返回 JSON，不能让页面无限等待。
5. **超时设置**：arXiv 请求必须设置超时（当前为 6000ms）。
6. **429 限流**：不要频繁重试，返回错误信息让前端展示友好提示。
7. **缓存**：相同查询可使用短时间缓存。
8. **XML 解析**：arXiv 返回 XML，需解析成统一的 `Paper` 数据结构。
9. **年份过滤**：在本地完成，不要依赖 arXiv 参数。
10. **召回策略**：先召回更多候选（`rawMaxResults = min(max(maxResults * 10, 50), 100)`），再过滤年份，再截取最终数量。
11. **失败兜底**：arXiv 失败时结果页应回退到 `mockPapers`。
12. **Safe Mode（默认启用）**：
    - 环境变量 `USE_REAL_ARXIV !== "true"` 时，不请求 arXiv，直接返回 `ARXIV_DISABLED_IN_DEV`。
    - 开发时默认使用 `.env.local` 设置 `USE_REAL_ARXIV=false`。
    - 需要真实测试时，在 `.env.local` 中设置 `USE_REAL_ARXIV=true`。
13. **冷却机制**：
    - arXiv 返回 429 或其他错误时，设置 10 分钟冷却期。
    - 冷却期内不再请求 arXiv，直接返回 `ARXIV_COOLDOWN`。
14. **数据来源显示**：
    - `source === "arxiv"` 且 `papers.length > 0`：显示"数据来源：arXiv 真实检索结果"
    - `source === "arxiv-cache"`：显示"数据来源：arXiv 缓存结果"
    - `shouldFallbackToMock === true`：显示"数据来源：本地模拟数据"

---

## Paper 类型规范

统一 `Paper` 类型定义（`types/paper.ts`）：

```typescript
type Paper = {
  id: string;
  title: string;
  authors: string;
  year: number;
  arxivLink: string;
  label: "strong" | "extended";
  abstract: string;
  relevanceReason: string;
  reviewCategory: string;
  supportedClaim: string;
  citation: string;
};
```

**label 说明**：
- `strong` → 强相关
- `extended` → 扩展阅读

---

## Excel 导出规则

1. **导出逻辑放在**：`lib/exportExcel.ts`
2. **ExportButton** 只负责触发导出。
3. **导出范围**：当前 Tab 筛选后的论文，不要永远导出全部。
4. **文件名**：`DeepfakePaperScout_Results.xlsx`
5. **导出字段**：
   - Title
   - Authors
   - Year
   - arXiv Link
   - Relevance Label
   - Abstract
   - Relevance Reason
   - Review Category
   - Supported Claim
   - Citation

---

## 结果页体验规则

1. 搜索条件和统计信息可以正常随页面滚动。
2. 只固定 Tab 筛选栏（全部 / 强相关 / 扩展阅读）。
3. 论文列表应有足够阅读区域。
4. 避免内外双滚动条。
5. 详情弹窗层级应高于 Tab。
6. 页面字体和输入框不能过小，要保证可读性。

---

## 错误处理规则

1. API 不能无限等待。
2. 前端 `loading` 必须在 `finally` 中结束。
3. 外部服务失败时要显示友好提示。
4. arXiv 失败时使用 mock 数据兜底。
5. `localStorage` 只能在客户端访问（`"use client"` 组件中）。
6. Next.js 页面如果使用 `useState`/`useEffect`，需要添加 `"use client"`。
7. 每次修复错误优先做最小修改，不要大改架构。

---

## 验收命令

**每次任务完成后必须执行**：

```bash
npm run dev
npm run build
```

**检查清单**：

- [ ] 搜索页是否正常
- [ ] 结果页是否正常
- [ ] Tab 筛选是否正常
- [ ] 详情弹窗是否正常
- [ ] Excel 导出是否正常
- [ ] arXiv 失败时是否能回退 mock 数据
- [ ] 是否有 TypeScript 报错
- [ ] 是否有页面无限 loading

---

## 技术栈

- Next.js 15 (App Router)
- TypeScript
- Tailwind CSS
- fast-xml-parser（arXiv XML 解析）
- xlsx（Excel 导出）

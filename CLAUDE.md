# DeepfakePaperScout - AI 编程助手开发指南

## 项目概述

DeepfakePaperScout 是一个面向计算机视觉硕士生的本地论文库检索与相关性整理 Agent MVP。

**长期目标**：帮助用户从本地论文库中快速找到与研究问题相关的论文，并输出相关性判断、综述分类、可支撑观点和导出结果。

**当前已完成阶段**：本地论文库标题检索。  
**下一阶段目标（Phase 3A）**：在不改变现有检索闭环的基础上，接入大模型，优先基于 `papers.json` 中的 `title` 与用户输入做相关性判断。

当前阶段不做：
- 不接 arXiv
- 不请求外部网站
- 不写爬虫
- 不解析 PDF 全文
- 不引入向量库
- 不改变现有本地检索闭环

如后续进入摘要提取、PDF 内容解析或 RAG 阶段，需要单独更新本指南。

---

## 核心流程

当前基础闭环：

```text
搜索页输入条件
→ 读取 public/paper/papers.json
→ 基于 title 做关键词检索
→ 结果页展示论文
→ Tab 筛选
→ 查看详情
→ 导出 Excel
```

Phase 3A 增强闭环：

```text
本地标题检索得到候选论文
→ 大模型基于用户输入 + 论文 title 做相关性判断
→ 输出 strong / extended / not_recommended
→ 生成推荐理由、综述分类、可支撑观点
→ 结果页展示 AI 判断结果
```

---

## 数据源规则

当前数据来源：

```text
public/paper/papers.json
public/paper/*.pdf
```

`papers.json` 当前只要求最小字段：

```json
[
  {
    "id": "P001",
    "file": "P001.pdf",
    "title": "Spatial-Frequency Collaborative Learning for Deepfake Detection"
  }
]
```

规则：
1. 当前阶段只读取 `public/paper/papers.json`。
2. PDF 链接格式为 `/paper/{file}`。
3. `arxivLink` 字段可继续复用为 PDF 路径。
4. 当前标题检索只基于 `title` 字段。
5. 不从 PDF 文件名推断标题。
6. 不解析 PDF 正文。
7. 不显示 arXiv 相关数据来源文案。

数据来源文案：
- 本地检索成功：`数据来源：本地 PDF 论文库`
- 回退 mock 数据：`数据来源：本地模拟数据`

---

## Phase 3A 大模型接入规则

Phase 3A 只做标题级 AI 相关性判断。

允许输入给大模型的信息：
- 用户关键词
- 用户细节描述
- 用户上传摘要或研究问题（如已有）
- `papers.json` 中的论文 `id / file / title`
- 当前标题检索产生的候选论文

暂不允许：
- 不解析 PDF 全文
- 不引入向量库
- 不做 RAG
- 不改变现有本地检索流程
- 不让大模型直接替代本地检索

大模型输出建议格式：

```json
{
  "id": "P001",
  "label": "strong",
  "relevanceReason": "该论文标题与用户的 deepfake 检索主题高度相关。",
  "reviewCategory": "深度伪造检测方法",
  "supportedClaim": "该论文可作为深度伪造检测方向的本地参考文献。"
}
```

`label` 只能使用：
- `strong`
- `extended`
- `not_recommended`

展示规则：
- `strong` → 强相关
- `extended` → 扩展阅读
- `not_recommended` → 不展示给用户

---

## 不可破坏功能

后续开发严禁破坏：

- 搜索页输入和跳转正常
- 不填关键词会提示错误
- 结果页能展示论文列表
- Tab 筛选：全部 / 强相关 / 扩展阅读
- 详情弹窗正常
- Excel 导出正常
- PDF 可以通过“打开论文 PDF”访问
- 无匹配或接口失败时必须回退 `mockPapers`
- 页面不能显示 0 篇论文的空结果状态
- 页面不能无限 loading

---

## Fallback 规则

触发条件（满足任意一项）：
- `papers.json` 不存在、为空、格式错误
- 无匹配结果
- PDF 文件缺失
- API 报错
- 大模型判断失败或返回结构异常

Fallback 行为：
- 使用 `data/mockPapers.ts`
- 显示 `数据来源：本地模拟数据`
- 不显示 0 篇论文
- 不阻断 Tab、详情弹窗、Excel 导出

结果页禁止直接使用 API 返回的 `papers` 作为最终展示数据。  
必须先经过统一 fallback 处理。  
如果 `papers` 为空或接口异常，必须回退 `mockPapers`。

---

## Paper 类型规范

继续使用现有 `Paper` 类型：

```ts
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

当前阶段：
- `authors` 可为空或不展示
- `year` 可暂时为 `0`
- `arxivLink` 复用为 PDF 路径
- `abstract` 可使用占位文案
- `relevanceReason / reviewCategory / supportedClaim` 可由标题规则或 Phase 3A 大模型生成

---

## 推荐项目结构

保留现有结构，不要随意移动或重命名文件。

重点文件：

```text
app/
├── page.tsx
├── results/page.tsx
└── api/
    └── local-papers/
        └── search/
            └── route.ts

components/
├── Navbar.tsx
├── SearchForm.tsx
├── ResultSummary.tsx
├── PaperCard.tsx
├── PaperDetailModal.tsx
└── ExportButton.tsx

data/
└── mockPapers.ts

types/
└── paper.ts

lib/
├── storage.ts
├── exportExcel.ts
└── localPapers.ts

public/
└── paper/
    ├── papers.json
    └── *.pdf
```

如进入 Phase 3A，可新增 AI 相关文件，但不得破坏现有本地检索闭环。

---

## 开发约束

每次开发必须遵守：

1. 每次只做一个明确任务。
2. 不要重构无关代码。
3. 不要删除已有功能。
4. 不要随意移动或重命名文件。
5. 不要修改 `package.json`，除非任务明确要求。
6. 不要引入新的 UI 框架。
7. 不要请求外部网站，除非任务明确进入某个 API 接入阶段。
8. 不要恢复 arXiv 逻辑，除非任务明确要求。
9. 如已有实现则跳过，不要重复生成。
10. 修复错误优先最小修改。
11. 大模型接入必须有失败兜底，不能影响本地检索和 mock fallback。

---

## Excel 导出规则

1. 导出逻辑放在 `lib/exportExcel.ts`。
2. `ExportButton` 只负责触发导出。
3. 导出当前 Tab 筛选后的论文。
4. 文件名：`DeepfakePaperScout_Results.xlsx`
5. 导出字段保持现有结构，不因 Phase 3A 破坏导出功能。

---

## 结果页体验规则

1. 搜索条件和统计信息可以正常随页面滚动。
2. 只固定 Tab 筛选栏：全部 / 强相关 / 扩展阅读。
3. 论文列表应有足够阅读区域。
4. 避免内外双滚动条。
5. 详情弹窗层级应高于 Tab。
6. 页面字体和输入框不能过小。
7. 调试面板只允许在开发阶段临时存在，功能完成后应移除或隐藏。

---

## 错误处理规则

1. API 不能无限等待。
2. 前端 `loading` 必须在 `finally` 中结束。
3. `localStorage` 只能在客户端访问。
4. 使用 `useState/useEffect` 的页面必须添加 `"use client"`。
5. 每次修复错误优先最小修改，不要大改架构。
6. 大模型 API 失败时必须回退到本地标题检索结果或 `mockPapers`。

---

## 验收方式

每次开发完成后执行：

```bash
npm run dev
npm run build
```

检查清单：
- 搜索页正常
- 结果页正常
- 本地 `papers.json` 检索正常
- 无匹配时回退 `mockPapers`
- Tab 筛选正常
- 详情弹窗正常
- Excel 导出正常
- PDF 打开正常
- 没有 arXiv 相关展示
- 没有 TypeScript 报错
- 页面不会无限 loading
- 页面不会显示 0 篇空状态

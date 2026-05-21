import * as XLSX from "xlsx";
import type { Paper } from "@/types/paper";

const EXPORT_FILENAME = "DeepfakePaperScout_Results.xlsx";

function getRelevanceLabel(label: Paper["label"]): string {
  return label === "strong" ? "强相关" : "扩展阅读";
}

export function exportPapersToExcel(papers: Paper[]): void {
  if (papers.length === 0) {
    alert("暂无可导出的论文数据");
    return;
  }

  const rows = papers.map((paper) => ({
    Title: paper.title,
    Authors: paper.authors,
    Year: paper.year,
    "arXiv Link": paper.arxivLink,
    "Relevance Label": getRelevanceLabel(paper.label),
    Abstract: paper.abstract,
    "Relevance Reason": paper.relevanceReason,
    "Review Category": paper.reviewCategory,
    "Supported Claim": paper.supportedClaim,
    Citation: paper.citation,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Results");
  XLSX.writeFile(workbook, EXPORT_FILENAME);
}

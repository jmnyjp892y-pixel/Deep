"use client";

import { exportPapersToExcel } from "@/lib/exportExcel";
import type { Paper } from "@/types/paper";

interface ExportButtonProps {
  papers: Paper[];
}

export default function ExportButton({ papers }: ExportButtonProps) {
  const isEmpty = papers.length === 0;

  return (
    <button
      type="button"
      disabled={isEmpty}
      onClick={() => exportPapersToExcel(papers)}
      className="rounded-md border border-blue-900 bg-white px-5 py-2.5 text-base font-medium text-blue-900 transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      导出 Excel
    </button>
  );
}

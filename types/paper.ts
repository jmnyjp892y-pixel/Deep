export type PaperLabel = "strong" | "extended";

export interface Paper {
  id: string;
  title: string;
  authors: string;
  year: number;
  arxivLink: string;
  label: PaperLabel;
  abstract: string;
  relevanceReason: string;
  reviewCategory: string;
  supportedClaim: string;
  citation: string;
}

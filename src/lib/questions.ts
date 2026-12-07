/// <reference types="vite/client" />

export type QuestionType = 'single' | 'multiple' | 'judge' | 'fill' | 'calc';

export interface QuestionOption {
  key: string;
  html: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  difficulty: number;
  stemHtml: string;
  figure: string | null;
  options: QuestionOption[] | null;
  answer: string[];
  analysisHtml: string | null;
  blankWidth: number;
  blankLines: number;
}

export interface Paper {
  slug: string;
  name: string;
  topic: string;
  category: string;
  introHtml: string;
  showIdentity: boolean;
  questions: Question[];
}

export interface PaperIndexEntry {
  slug: string;
  name: string;
  topic: string;
  category: string;
  path: string;
  printPath: string;
  count: number;
  byType: Record<QuestionType, number>;
  introHtml: string;
  showIdentity: boolean;
}

export interface PaperIndex {
  papers: PaperIndexEntry[];
}

const modules = import.meta.glob<{ default: Paper }>('../generated/questions/*.json', {
  eager: true,
});

const papersBySlug = new Map<string, Paper>();
let index: PaperIndex = { papers: [] };

for (const [file, mod] of Object.entries(modules)) {
  if (file.endsWith('/index.json')) {
    index = mod.default as unknown as PaperIndex;
    continue;
  }
  const paper = mod.default;
  if (paper && typeof paper.slug === 'string') {
    papersBySlug.set(paper.slug, paper);
  }
}

export const paperIndex: PaperIndex = index;

export const getPaperIndexEntry = (slug: string): PaperIndexEntry | null =>
  paperIndex.papers.find((paper) => paper.slug === slug) ?? null;

export const getPaper = (slug: string): Paper | null => papersBySlug.get(slug) ?? null;

export const questionTypeLabels: Record<QuestionType, string> = {
  single: '单选题',
  multiple: '多选题',
  judge: '判断题',
  fill: '填空题',
  calc: '解答题',
};

export const paperPdfUrl = (slug: string): string => `/papers/${slug}.pdf`;
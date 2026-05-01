// Shape produced by the lab's "Export rating dataset" button.
export type DatasetEntry = {
  id: string;
  label: string;
  imageUrl: string;
  model: string;        // alias e.g. "3.1", "gemini-pro"
  modelUsed?: string;   // resolved Gemini modelVersion string
  scenario: string;
  brief: string;
  roomGenerationPrompt: string;
  ts: number;
};

export type Verdict = "good" | "bad" | "unsure";

export type Vote = {
  email: string;
  imageId: string;
  imageLabel: string;
  verdict: Verdict;
  notes: string;
  ts: number;
};

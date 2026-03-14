export interface ExcelRow {
  number?: number | string;
  Scenarios?: string;
  "Sub-scenarios"?: string;
  Topic?: string;
  Keywords?: string;
  Outline?: string;
  "Contents examples"?: string;
  [key: string]: any; // Allow other columns
}

export type ProcessingStatus = 'idle' | 'processing' | 'completed' | 'error';

export interface ProcessingState {
  status: ProcessingStatus;
  progress: number;
  total: number;
  message?: string;
}

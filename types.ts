export enum AlgorithmType {
  FIFO = 'FIFO',
  LRU = 'LRU',
  LFU = 'LFU',
  OPT = 'OPT',
  CLOCK = 'CLOCK'
}

export interface SimulationStep {
  stepIndex: number;
  pageRequest: number;
  frames: (number | null)[]; // null represents an empty frame
  isHit: boolean;
  victimFrameIndex: number | null; // Index of the frame that was evicted, if any
  evictedPage: number | null;
  faultCount: number;
  hitCount: number;
}

export interface SimulationConfig {
  frameCount: number;
  referenceString: number[];
  algorithm: AlgorithmType;
}

export interface SimulationResult {
  steps: SimulationStep[];
  totalFaults: number;
  totalHits: number;
  hitRatio: number;
  faultRatio: number;
}

export interface TraceRequest {
  description: string;
  length: number;
  range: number; // Max page ID
}

export interface StabilityAnalysis {
  riskScore: number; // 0 to 100
  status: 'STABLE' | 'WARNING' | 'CRITICAL';
  explanation: string;
}
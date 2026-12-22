export type JevEvaluationPhase =
  | "first-step"
  | "next-step"
  | "resolved"
  | "rejected"
  | "error";

export interface JevEvaluationEvent {
  readonly timestamp: number;
  readonly phase: JevEvaluationPhase;
  readonly inputDigest: string;
  readonly toolCount: number;
  readonly primaryStep?: string;
  readonly primaryConfidence?: number;
  readonly nextStep?: string;
  readonly nextConfidence?: number;
  readonly isMultiStep?: number;
  readonly sequence?: string;
  readonly reason?: string;
}

export interface IJevEvaluationSink {
  record(event: JevEvaluationEvent): void;
}

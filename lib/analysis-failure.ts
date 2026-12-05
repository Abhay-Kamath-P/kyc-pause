export type AnalysisFailureCategory =
  | "provider_timeout"
  | "provider_quota"
  | "upstream_failure"
  | "malformed_model_output"
  | "rejected_evidence";

export class AnalysisFailure extends Error {
  constructor(readonly category: AnalysisFailureCategory) {
    super(category);
  }
}

export function recordAnalysisFailure(category: AnalysisFailureCategory) {
  // This is the only diagnostic payload. Never pass the request or exception here.
  console.warn("kyc_analysis_unavailable", category);
}

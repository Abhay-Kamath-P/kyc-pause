import { createAnalyzeHandler } from "../../../lib/analysis";
import { recordAnalysisFailure } from "../../../lib/analysis-failure";
import { assessWithGemini } from "../../../lib/gemini";

export const maxDuration = 12;
export const POST = createAnalyzeHandler(assessWithGemini, 8000, recordAnalysisFailure);

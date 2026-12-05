import { createAnalyzeHandler } from "../../../lib/analysis";
import { assessWithGemini } from "../../../lib/gemini";

export const maxDuration = 12;
export const POST = createAnalyzeHandler(assessWithGemini);

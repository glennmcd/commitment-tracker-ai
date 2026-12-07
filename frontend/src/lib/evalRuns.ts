import type { ApiClient } from "@/api/client";
import type { components } from "@/api/schema";
import { codeOf, type ErrorCode, explain, explainFailure, NETWORK } from "./apiErrors";

type EvalRunRequest = components["schemas"]["EvalRunRequest"];
type EvalRunStatus = components["schemas"]["EvalRunStatus"];

export async function startEvalRun(
  client: ApiClient,
  choice: { set: string; configuration: string; offline: boolean },
): Promise<{ ok: true; run: EvalRunStatus } | { ok: false; code?: ErrorCode; message: string }> {
  try {
    const { data, error, response } = await client.POST("/eval-runs", { body: choice });
    if (data) return { ok: true, run: data };
    return { ok: false, code: codeOf(error), message: explainFailure(error, response) };
  } catch {
    return { ok: false, message: NETWORK };
  }
}

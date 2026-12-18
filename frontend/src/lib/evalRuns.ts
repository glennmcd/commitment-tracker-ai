import type { ApiClient } from "@/api/client";
import type { components } from "@/api/schema";
import { dollars, type EvalIndex } from "@/lib/evals";
import { codeOf, type ErrorCode, explainFailure, NETWORK } from "./apiErrors";
import { type PollOptions, pollUntil } from "./polling";
import config from "../../next.config";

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

const MAX_POLLS = 60;

/** Polls an evaluation run once a second until it is done or failed. */
export async function pollEvalRun(
  client: ApiClient,
  runId: string,
  options: PollOptions<EvalRunStatus> = {},
): Promise<{ ok: true; run: EvalRunStatus } | { ok: false; message: string; cancelled?: boolean }> {
  const result = await pollUntil(() => client.GET("/eval-runs/{run_id}", { params: { path: { run_id: runId } } }), {
    ...options,
    maxPolls: options.maxPolls ?? MAX_POLLS,
  });
  return result.ok ? { ok: true, run: result.value } : result;
}

export function progressText(run: EvalRunStatus): string {
  if (run.status === "queued") return "Queued.";
  if (run.status === "done") return `Finished ${run.items_done} items for ${dollars(run.cost_usd)}.`;
  const costText = run.cost_usd != null ? `, ${dollars(run.cost_usd)} so far` : "";
  return `${run.items_done} of ${run.items_total} items${costText}.`;
}

export function runChoices(index: EvalIndex): { sets: string[]; configurations: string[] } {
  const sets = index.sets.map((s) => s.name);
  const configurations:string[] = [];

 for (const set of index.sets) {
   const rows = index.results[set.name];
   if (!rows) continue;
   for (const row of rows) {
     const config = row.configuration;
     if (!configurations.includes(config)) configurations.push(config);
   }
 }
  return { sets, configurations };
}
import type { components } from "@/api/schema";
import { singleRun } from "@/test/evalFixtures";

type EvalRunStatus = components["schemas"]["EvalRunStatus"];

export const RUN_ID = "20261028T200000Z-haiku";

export function runStatus(over: Partial<EvalRunStatus> = {}): EvalRunStatus {
  return {
    run_id: RUN_ID,
    status: "running",
    items_done: 0,
    items_total: 68,
    cost_usd: null,
    error_code: null,
    report: null,
    ...over,
  };
}

export const doneRun = runStatus({
  status: "done",
  items_done: 68,
  cost_usd: 0.41,
  report: singleRun,
});

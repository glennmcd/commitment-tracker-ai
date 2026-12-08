import type { ApiClient } from "@/api/client";
import type { components } from "@/api/schema";
import { explainFailure, NETWORK } from "./apiErrors";
import { type PollOptions as BasePollOptions, pollUntil } from "./polling";
import type { TurnInput } from "./transcript";

export type Job = components["schemas"]["JobResponse"];

export type JobResult = { ok: true; job: Job } | { ok: false; message: string; cancelled?: boolean };

export async function startTextJob(client: ApiClient, transcript: TurnInput[], callDate: string): Promise<JobResult> {
  try {
    const { data, error, response } = await client.POST("/jobs", { body: { transcript, call_date: callDate } });
    if (data) return { ok: true, job: data };
    return { ok: false, message: explainFailure(error, response) };
  } catch {
    return { ok: false, message: NETWORK };
  }
}

export type PollOptions = BasePollOptions<Job>;

const MAX_POLLS = 150; // two and a half minutes

/** Polls a job once a second until it is done or failed. */
export async function pollJob(client: ApiClient, jobId: string, options: PollOptions = {}): Promise<JobResult> {
  const result = await pollUntil(() => client.GET("/jobs/{job_id}", { params: { path: { job_id: jobId } } }), {
    ...options,
    maxPolls: options.maxPolls ?? MAX_POLLS,
  });
  return result.ok ? { ok: true, job: result.value } : result;
}

import { explain, explainFailure, NETWORK } from "./apiErrors";

/** A resource the API reports progress on until it is done or failed. */
export interface Pollable {
  status: string;
  error_code?: string | null;
}

/** One GET as openapi-fetch returns it. */
export interface Fetched<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

export interface PollOptions<T> {
  onUpdate?: (value: T) => void;
  signal?: AbortSignal;
  /** Pauses between polls; replaced in tests. */
  wait?: () => Promise<void>;
  maxPolls?: number;
}

export type PollResult<T> = { ok: true; value: T } | { ok: false; message: string; cancelled?: boolean };

const POLL_MS = 1000;
const MAX_NETWORK_FAILURES = 3;

/**
 * Calls `fetchOnce` once a second until the resource is done or failed, the caller aborts, the API answers with an
 * error, three calls in a row fail to reach it, or `maxPolls` runs out.
 */
export async function pollUntil<T extends Pollable>(
  fetchOnce: () => Promise<Fetched<T>>,
  options: PollOptions<T> & { maxPolls: number },
): Promise<PollResult<T>> {
  const wait = options.wait ?? (() => new Promise<void>((resolve) => setTimeout(resolve, POLL_MS)));
  let networkFailures = 0;
  for (let poll = 0; poll < options.maxPolls; poll++) {
    if (options.signal?.aborted) return { ok: false, message: "Cancelled.", cancelled: true };
    try {
      const { data, error, response } = await fetchOnce();
      networkFailures = 0;
      if (!data) return { ok: false, message: explainFailure(error, response) };
      options.onUpdate?.(data);
      if (data.status === "done") return { ok: true, value: data };
      if (data.status === "failed") return { ok: false, message: explain(data.error_code, null) };
    } catch {
      networkFailures++;
      if (networkFailures >= MAX_NETWORK_FAILURES) return { ok: false, message: NETWORK };
    }
    await wait();
  }
  return { ok: false, message: "This is taking longer than expected. Try again." };
}

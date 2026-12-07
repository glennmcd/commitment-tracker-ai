import { describe, expect, it } from "vitest";
import { startEvalRun } from "@/lib/evalRuns";
import { failure, fakeClient, ok } from "@/lib/testExports";
import { RUN_ID, runStatus } from "@/test/evalRunFixtures";
import { type ErrorCode, explain, NETWORK } from "./apiErrors";

describe("startEvalRun", () => {
  it("posts the set, configuration and offline flag, and returns the run", async () => {
    const { client, post } = fakeClient([ok(runStatus({ status: "queued" }), 202)]);
    const choice = { set: "test", configuration: "haiku", offline: true };

    const result = await startEvalRun(client, choice);

    expect(post).toHaveBeenCalledWith("/eval-runs", { body: choice });
    expect(result).toMatchObject({ ok: true, run: { run_id: RUN_ID, status: "queued" } });
  });
  it.each<[ErrorCode, number]>([
    ["run_in_progress", 409],
    ["set_not_found", 404],
  ])("errors with code %s", async (code, status) => {
    const { client, post } = fakeClient([failure(code, status)]);
    const choice = { set: "test", configuration: "haiku", offline: true };

    const result = await startEvalRun(client, choice);

    expect(post).toHaveBeenCalledWith("/eval-runs", { body: choice });
    expect(result).toMatchObject({ ok: false, code: code, message: expect.any(String) });
    if (code === "run_not_found") {
      expect(explain("run_not_found", null)).toBe("The specified run could not be found.");
    } else if (code === "set_not_found") {
      expect(explain("set_not_found", null)).toBe("The specified set could not be found.");
    }
  });
  it.each<[string]>([["cache_miss"], ["eval_budget_exceeded"]])("errors with code %s", async (code: string) => {
    const { client, post } = fakeClient([
      ok(runStatus({ status: "failed", error_code: code === "cache_miss" ? "cache_miss" : "eval_budget_exceeded" })),
    ]);
    const choice = { set: "test", configuration: "haiku", offline: true };

    const result = await startEvalRun(client, choice);

    expect(post).toHaveBeenCalledWith("/eval-runs", { body: choice });
    expect(result).toMatchObject({ ok: true, run: { run_id: RUN_ID, status: "failed", error_code: code } });
    if (code === "cache_miss") {
      expect(explain("cache_miss", null)).toBe("An offline run hit an uncached item.");
    } else if (code === "eval_budget_exceeded") {
      expect(explain("eval_budget_exceeded", null)).toBe("The evaluation budget has been exceeded.");
    }
  });
  it("returns network error on exception", async () => {
    const { client, post } = fakeClient([]);
    const choice = { set: "test", configuration: "haiku", offline: true };

    post.mockRejectedValueOnce(new Error("Network error"));

    const result = await startEvalRun(client, choice);

    expect(result).toMatchObject({ ok: false, message: NETWORK });
  });
});

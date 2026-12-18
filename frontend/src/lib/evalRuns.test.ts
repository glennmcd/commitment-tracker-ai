import { describe, expect, it } from "vitest";
import { pollEvalRun, progressText, runChoices, startEvalRun } from "@/lib/evalRuns";
import { failure, fakeClient, ok } from "@/lib/testExports";
import { index } from "@/test/evalFixtures";
import { doneRun, RUN_ID, runStatus } from "@/test/evalRunFixtures";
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

describe("pollEvalRun", () => {
  const noWait = async () => {};

  it("reports each status until the run is done", async () => {
    const { client, get } = fakeClient(
      [],
      [ok(runStatus({ items_done: 10 })), ok(runStatus({ items_done: 40 })), ok(doneRun)],
    );
    const seen: number[] = [];

    const result = await pollEvalRun(client, RUN_ID, { wait: noWait, onUpdate: (run) => seen.push(run.items_done) });

    expect(seen).toEqual([10, 40, 68]);
    expect(get).toHaveBeenCalledTimes(3);
    expect(get).toHaveBeenCalledWith("/eval-runs/{run_id}", { params: { path: { run_id: RUN_ID } } });
    expect(result).toMatchObject({ ok: true, run: { status: "done", report: doneRun.report } });
  });
  it("failed status returns error_code", async () => {
    const { client, get } = fakeClient([], [ok(runStatus({ status: "failed", error_code: "cache_miss" }))]);

    const result = await pollEvalRun(client, RUN_ID, { wait: noWait });

    expect(result).toMatchObject({ ok: false, message: explain("cache_miss", null) });
  });
  it("AbortSignal doesn't call GET", async () => {
    const { client, get } = fakeClient([], [ok(runStatus({ items_done: 10 }))]);
    const controller = new AbortController();
    controller.abort();

    const result = await pollEvalRun(client, RUN_ID, { wait: noWait, signal: controller.signal });

    expect(get).not.toHaveBeenCalled();
    expect(result).toMatchObject({ ok: false, message: "Cancelled.", cancelled: true });
  });
  it("returns network error after max network failures", async () => {
    const { client, get } = fakeClient([], []);
    get.mockRejectedValue(new Error("Network error"));

    const result = await pollEvalRun(client, RUN_ID, { wait: noWait, maxPolls: 5 });

    expect(result).toMatchObject({ ok: false, message: NETWORK });
  });
  it("No error if network error is less than max network failures", async () => {
    const seen: number[] = [];
    const { client, get } = fakeClient([], []);
    get.mockRejectedValueOnce(new Error("Network error"));
    get.mockResolvedValueOnce(ok(runStatus({ items_done: 10 })));
    get.mockResolvedValueOnce(ok(doneRun));

    const result = await pollEvalRun(client, RUN_ID, {
      wait: noWait,
      maxPolls: 5,
      onUpdate: (run) => seen.push(run.items_done),
    });

    expect(result).toMatchObject({ ok: true, run: { status: "done", report: doneRun.report } });
    expect(seen).toEqual([10, 68]);
  });
  it("reports longer than expected if maxPolls is reached before completion", async () => {
    const { client, get } = fakeClient(
      [],
      [ok(runStatus({ items_done: 10 })), ok(runStatus({ items_done: 40 })), ok(doneRun)],
    );
    const seen: number[] = [];

    const result = await pollEvalRun(client, RUN_ID, {
      wait: noWait,
      maxPolls: 2,
      onUpdate: (run) => seen.push(run.items_done),
    });

    expect(seen).toEqual([10, 40]);
    expect(get).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({ ok: false, message: "This is taking longer than expected. Try again." });
  });

  it.each([
    ["queued", runStatus({ status: "queued" }), "Queued."],
    ["in_progress", runStatus({ items_done: 40, cost_usd: 0.12 }), "40 of 68 items, $0.1200 so far."],
    ["in_progress_no_cost", runStatus({ items_done: 40, cost_usd: null }), "40 of 68 items."],
    ["done", doneRun, "Finished 68 items for $0.4100."],
  ])("describes %s", (_message, run, text) => expect(progressText(run)).toBe(text));
});

describe("runChoices", () => {
  it("reads the set names and configuration names from the committed index", () => {
    expect(runChoices(index)).toEqual({ sets: ["test"], configurations: ["haiku", "two-stage"] });
  });
});

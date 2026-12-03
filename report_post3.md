Only PRs #74, #81, #82, #85, #86: their authors' and reviewers' calls.

## Per week (index: 100 = baseline)

| Week | Calls | Raw tokens | Raw/line | Weighted tokens | Cost $ | Models | Index | Merged PRs | Per PR idx | Per line idx | Cache reads | Reads % of cost | Cache expiry | Median ctx | Ctx >=150k | 1st-turn write | Author 1st ctx |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2026-W47 | 38 | 1,356,957 | 19,955 | 386,702 | $0.41 | opus-5-5 63%, sonnet-5-5 31%, haiku-5-5 6% | 100 | 1 | 100 | 100 | 89.4% | 18.5% | 0.0% | 28,615 | 0.0% | 22,178 | 23,173 |
| 2026-W48 | 245 | 9,967,382 | 12,444 | 2,029,071 | $1.55 | opus-5-5 72%, sonnet-5-5 18%, haiku-5-5 10% | 525 | 4 | 131 | 45 | 94.4% | 23.2% | 0.0% | 38,394 | 0.0% | 9,167 | 23,270 |
| Total | 283 | 11,324,339 | 13,031 | 2,415,773 | $1.96 | opus-5-5 70%, sonnet-5-5 21%, haiku-5-5 9% | - | 5 | 125 | 49 | 93.8% | 22.2% | 0.0% | 37,233 | 0.0% | 15,672 | 23,270 |

Models and Reads % of cost: shares of dollars.

## Per model (share of dollars)

| Model | Calls | Raw tokens | Weighted tokens | Cost $ | Share |
|---|---|---|---|---|---|
| claude-opus-5-5 | 65 | 1,657,199 | 420,202 | $1.38 | 70.3% |
| claude-sonnet-5-5 | 26 | 348,862 | 201,660 | $0.40 | 20.5% |
| claude-haiku-5-5 | 192 | 9,318,278 | 1,793,911 | $0.18 | 9.1% |

## Per role and model (share of dollars)

| Role | Model | Calls | Raw tokens | Weighted tokens | Cost $ | Share |
|---|---|---|---|---|---|---|
| reviewer | claude-opus-5-5 | 65 | 1,657,199 | 420,202 | $1.38 | 70.3% |
| reviewer subagent | claude-sonnet-5-5 | 26 | 348,862 | 201,660 | $0.40 | 20.5% |
| author | claude-haiku-5-5 | 192 | 9,318,278 | 1,793,911 | $0.18 | 9.1% |

FLEETWRIGHT_MODEL sets the author's and reviewer's own model; subagents use their own.

## Top 10 branches by weighted tokens

| Branch | Weighted tokens | PR | Lines | Per line |
|---|---|---|---|---|
| HEAD | 621,862 | - | - | - |
| issue/84 | 545,261 | 86 | 626 | 871.0 |
| issue/83 | 487,721 | 85 | 7 | 69,674.4 |
| issue/80 | 274,114 | 81 | 93 | 2,947.5 |
| issue/73 | 245,629 | 74 | 68 | 3,612.2 |
| issue/79 | 241,185 | 82 | 75 | 3,215.8 |
---
name: good-tests
description: >
  Write and review tests that catch real bugs and stay readable. Use whenever
  writing, reviewing, refactoring or debugging tests, choosing mocks vs fakes,
  naming tests, or judging whether a test is worth keeping. Distills Google's
  Testing on the Toilet (TotT) series and matklad's "How to Test" into
  good-vs-bad test rules.
---

# Good Tests vs Bad Tests

Distilled from Google's [Testing on the Toilet](https://testing.googleblog.com/search/label/TotT)
series and matklad's [How to Test](https://matklad.github.io/2021/05/31/how-to-test.html).
A good test **fails on a real behavior bug** and **survives a behavior-preserving
refactor**. If it does neither, it is noise.

## Good vs Bad

| Good test | Bad test |
| --- | --- |
| Asserts observable behavior: return value, state, rendered output, persisted data | Mirrors implementation: asserts every internal call, order, or private helper |
| Tests through the public API / user-facing path | Reaches into internals callers never use |
| Would fail when the behavior breaks | "Change-detector": passes for both correct and incorrect code, fails on renames/refactors |
| Prefers real objects → fakes → stubs → mocks | Mocks everything, including types you don't own |
| Verifies an interaction only when the call *is* the contract (charge once, send one email) | `verify` on every getter/query or a long mock script |
| One behavior per test, clear arrange–act–assert | Many behaviors and shared setup far from the assertions |
| DAMP: relevant inputs and expected values visible right in the test | Over-DRY: helpers hide the very values being tested |
| Literal expected values, distinct non-default inputs (`"alice"`, not `""` / `0` / first enum) | Computes expectations with loops or the same logic as production; test data matches defaults |
| Narrow assertions on the fields under test | Full-object/string/screenshot equality when only one field matters |
| Descriptive name: `scenario_expectedOutcome` | `testFoo`, `test1`, `works` |
| Actionable failure: shows what was expected vs actual | `assertTrue(result)` with no context; failure needs extra logging |
| Deterministic: injected clock, unique temp data, event waits | `sleep()`, real `now()`, shared fixtures/rows, live network or disk |
| Covers both sides of a branch, including the implicit `else` | Only the happy path, or exhaustive input combinatorics |
| Risk-driven: picks the cheapest layer that catches the named risk; small e2e set | 100% coverage as a goal; huge end-to-end suite asserting copy/layout |
| Proven to fail: see red for the bug, then green | Written once, never seen fail; tautology or mock-script with no logic |
| Tests survive internal rewrites; cases are data through one `check` helper | Every case calls the API directly, so a signature change breaks dozens of tests |
| Would still pass if the implementation were swapped for an opaque black box | Only passes against today's internal call graph |
| Core logic is pure (values in, values out); IO lives at the edges | Testability depends on real IO; `sleep` used to wait for spawned work |
| Integrated tests at each layer (`L1`, `L1+L2`, ...) | Only end-to-end tests, so touching a leaf recompiles everything |
| Slow tests are isolated and opt-in (env var); timings printed | Slow tests run every time and hide their cost |

## Rules of thumb

1. **Name the bug first.** Before writing a test, state the concrete wrong behavior it must
   catch. If you can't, don't write it.
2. **Assert outcomes, not calls.** State/return/output first. Interaction verification is
   reserved for side-effecting calls that are themselves the spec.
3. **Pick the cheapest faithful layer.** Pure logic → unit test through the public API.
   Owned in-process collaborators → real objects or an owner-maintained fake. HTTP/service
   contracts → fake or hermetic server, not a handwritten request mock. UI wiring → drive
   the rendered control. Cross-system critical path → a tiny e2e set.
4. **Don't mock what you don't own.** Wrap the third-party API in your own port; mock the
   port; test the wrapper against the real library. Inject long-lived collaborators in the
   constructor; pass per-call work as arguments.
5. **Test behavior, not methods.** One behavior per test. Keep cause, effect and expectation
   adjacent in the body; use helpers only for irrelevant setup.
6. **Keep tests hermetic.** Inject the clock and tick it; wait on events/latches with a
   timeout; isolate data per test; force rare failures through the double.
7. **Prove it can fail.** Run green, then break production (or invert the assertion) and
   confirm red. When refactoring tests, put production in a known-broken state first so
   dropped assertions show up.
8. **Don't add worthless tests.** A tautology, a mock script of the implementation, or
   wiring with no logic is worse than no test — report the missing seam instead.

## matklad's additions

- **Test features, not code.** Apply the *neural network test*: would this suite still
  be useful if the whole implementation were replaced by an opaque model that returns
  the right answer? Test at the boundary — public API or what the user sees.
- **Use the `check` idiom.** Wrap the API in one `check(input, expected)` helper so tests
  are data tables; an API change updates only `check`, never every test case.
- **Minimize test friction.** Adding a test should be cheaper than skipping it. Use
  literal cases, inline snapshots/expect tests for large outputs, and data files when
  needed.
- **Sans-IO.** Keep core logic pure; push IO to the edges. IO, sleeps and outliers — not
  code volume — make tests slow. Test each layer (`L1`, `L1+L2`, ...), not just the top.
- **No fire-and-forget concurrency.** Spawned work must be awaitable, or the API is
  untestable; never paper over it with sleeps.
- **Beyond examples:** property-based tests, exhaustive coverage of small inputs, and
  fuzzing. Consider tests for formatting, docs, licences and linear scaling too.

Deep dive: [`references/matklad-how-to-test.md`](references/matklad-how-to-test.md).

## Review checklist

- [ ] Would fail on a real behavior bug, not only a rename/extract
- [ ] Asserts a result/state unless the interaction itself is the contract
- [ ] Goes through the public API or user-facing path
- [ ] Cause and effect visible in the body; name states the outcome
- [ ] Deterministic clock, IO and test data
- [ ] Failure message alone is enough to start fixing

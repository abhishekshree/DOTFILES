# matklad — How to Test (2021)

Source: <https://matklad.github.io/2021/05/31/how-to-test.html>

Key ideas to apply alongside the TotT rules:

## Test features, not code

- Test at the boundary: the public API for a library, what a human sees for an
  application. Don't test internal helpers or a particular decomposition.
- **Neural network test**: would this test suite still be useful if the whole
  implementation were replaced by an opaque model that returns the right
  answer? If not, it's testing code, not features.
- Good tests help design in the large (the data model), not design in the
  small (function signatures). Don't expect them to pick your APIs.

## The `check` idiom (data-driven tests)

- Put one `check(input, expected)` function between tests and the API under
  test. Each test is then a table of input/expected pairs.
- When the API changes, update only `check` — the test cases stay put. Tests
  should not stand in the way of refactoring.
- **Test friction matters**: make adding a test cheaper than skipping it.
  Lowering the typing/cognitive cost is the point.
- Prefer literal data inputs/outputs; consider inline snapshots / expect tests
  (e.g. `insta`, `expect-test`) when gold outputs are large or change often.
- Externalize cases to data files when useful, but keep a literal smoke test
  for IDE/tooling integration.

## Architecture for testability

- **Sans-IO**: keep the core a pure function (values in, values out); let the
  caller do input/output. Test runtime is dominated by IO, sleeps and outliers,
  not by code volume — integrated tests over pure code can still be fast.
- **Integrated tests per layer**: for `L1 <- L2 <- L3 <- L4`, test
  `L1`, then `L2` with `L1`, then `L3`... rather than only testing through
  `L4`. Testing `L4` then requires recompiling only `L4`.
- **Structured concurrency**: never spawn background work without a way to
  wait for it. If a test needs `sleep` to pass, the API is untestable — fix
  the API, don't add the sleep.
- When IO is unavoidable, accept slower tests, isolate them, and keep the
  core suite fast and deterministic. Use an env var (not build tags) to skip
  slow tests by default; print per-test timings.
- Make internal state observable via explicit output (verbose log mode,
  coverage marks) instead of reaching inside.

## Beyond examples

- **Property-based testing** and **full/exhaustive coverage** of small input
  domains (verify against a naive reference implementation).
- **Coverage-guided / structured fuzzing** for parsers and binary formats.
- **Test everything**: formatting, dependency licences, docs presence, and
  performance bounds (linear scaling) can all be ordinary tests.
- The best mechanism is a merge bot that only merges when the whole test
  suite passes — it applies constant pressure to keep tests fast and
  non-flaky.

## Less useful

Fluent assertion libraries, heavy mocking, and BDD ceremony. Start with plain
asserts and write a good message the first time a real failure needs one.

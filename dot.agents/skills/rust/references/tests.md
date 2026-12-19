# Tests

Tests exist to fail on real bugs and pass on real behavior. A test that breaks
when you rename a private function is a liability.

## What to test

- **Behavior and properties**, not implementation: round-trips, monotonicity,
  idempotency, invariants, error cases. Not mirrored branches or restated
  constants (`assert_eq!(MAX, 5)`).
- One logical behavior per test. The name says scenario and expected outcome:
  `rejects_expired_token`, `parses_date_without_timezone`.
- Arrange - Act - Assert, with a blank line between phases.
- **Bug fix:** write the failing test first, watch it fail for the right
  reason, then fix.
- Cover each feature combination and each platform-specific path.
- Edge cases worth naming: empty input, one element, max length, invalid
  UTF-8, overflow boundaries, `None` where `Some` is the norm.

## Where tests live

- Unit tests for private internals: `#[cfg(test)] mod tests { use super::*; }`
  at the bottom of the file.
- Integration tests in `tests/` for anything reachable through the public API.
  When either would do, prefer `tests/` - it proves the API is usable from
  outside.
- Doc examples are tests too; keep them runnable and `?`-based.

## Quality bar

- **DAMP over DRY in tests.** Each test should be readable on its own: setup
  inline, one shared fixture at most. A helper that hides what a test arranges
  makes failures hard to read. Duplication in tests is fine.
- **No change-detector tests.** If a behavior-preserving refactor breaks it
  (mock call order, exact internal calls, snapshot of a private struct),
  rewrite it to assert observable behavior or delete it.
- **Guard clauses over nesting** - in tests and production: `let Some(x) = ..
  else { return .. };` instead of a pyramid of `if`s.
- **Positive boolean names:** `is_valid`, `has_items`; avoid `not_invalid` and
  `disable_x = true`.
- **YAGNI:** no speculative fixture parameters, flags, or base classes for
  tests that don't exist yet.
- Assertions carry context so failures read well:
  `assert_eq!(got, want, "input {input:?}")`.

## Determinism and boundaries

- No network, DB, clock, or randomness in unit tests. Inject them: a clock
  parameter, a client trait, a seeded RNG.
- Anything doing I/O, time, randomness or network must be mockable:
  `new_mocked() -> (Self, MockCtrl)` behind a `test-util` feature - not a
  `Default` impl that quietly does I/O.
- Test the pure function; mock only at the true boundary.

## Running tests

- `cargo nextest run` - the default runner. One process per test, faster,
  clearer failure output. Note: nextest does **not** run doc tests.
- `cargo nextest run --all-features` when features change behavior.
- `cargo nextest run -- --nocapture` to see test output; `-E 'test(name)'`
  filters by expression.
- `cargo test --doc` for doctests (and `cargo test` as the fallback runner
  when nextest isn't installed).
- `cargo +nightly miri test` for every crate with `unsafe` code.
- `cargo fuzz run <target>` for parsers of untrusted input.
- Benchmarks: `criterion` or `divan`, with `std::hint::black_box`.

## Property-based and adversarial tests

For input-heavy logic, `proptest` beats hand-written cases: state the property
(round-trip, no panic, monotonic), let the framework shrink a failing input.
For parsers and decoders, fuzz. For unsafe code, Miri plus adversarial inputs.

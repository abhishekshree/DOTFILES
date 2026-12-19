---
name: rust
description: >
  Write, review, refactor and test idiomatic Rust. Use whenever a task touches
  Rust: .rs files, Cargo.toml, the borrow checker, lifetimes, traits, error
  types, async, unsafe or FFI, clippy or rustfmt, tests, benchmarks, rustdoc or
  code comments. Covers design (types, ownership, errors, API), everyday
  idioms, comment and documentation rules, testing, review reports, and
  porting C, C++, Python, Go or JavaScript to Rust.
---

# Rust

One skill for all Rust work: writing, reviewing, refactoring, testing, porting.
The core rules are here; the depth for each topic lives in `references/` - read
the one file the router points at, not all of them.

## Mindset

- **Write Rust-shaped code.** Don't port C++, Java, C#, or Python constructs one-to-one.
  Model errors with `Result`, resources with ownership and `Drop`, polymorphism with
  traits and enums, and nullability with `Option`. Inheritance-flavored tricks (`Deref` to
  a "base" struct, `Manager`/`Factory` types, `throw_if_null` helpers) are smells.
- **Make invalid states unrepresentable.** Push invariants into types: enums instead of
  bool flags and "must be X if Y" comments, newtypes for units and IDs, fallible
  constructors that validate once. Then the compiler enforces what a comment only requests.
- **Application code is not library code.** Library code (anything with external users)
  follows the API-design rules strictly. Application code favors simplicity and
  directness: concrete types, `String` or `&str` rather than `impl Into<String>`
  parameters, `anyhow`-style errors, no speculative generality.
- **Let the tools do the work.** rustfmt owns formatting, clippy owns idiom checks, the
  compiler owns memory safety. Spend your attention on design.
- **Need a crate?** Look at the curated list at <https://blessed.rs/crates> first: prefer
  a well-maintained existing crate over hand-rolling, and justify each dependency.

## Workflow

Run these before handing back code and fix everything they report:

```bash
cargo fmt
cargo clippy --all-targets --all-features -- -D warnings
cargo test
cargo doc --no-deps   # libraries: catches broken doc links and missing docs
```

Fix a lint rather than silencing it. When a lint is genuinely wrong for one
item, use `#[expect(clippy::name, reason = "...")]` on the narrowest item;
`expect` warns when the lint stops firing, so stale suppressions get cleaned up.
Use `#[allow]` only in generated code or macro output. Configure lints once in
`Cargo.toml` (`[lints]` / `[workspace.lints]`), never `#![deny(warnings)]` in source.

## Non-negotiables

Signature-level rules for every Rust change (details and exceptions in
`references/design.md`):

- `&str`, `&[T]`, `&Path`, `&T` in parameters - never `&String`, `&Vec<T>`, `&Box<T>`.
  Take ownership only when you store or consume the value.
- No `unwrap()` outside tests. `expect("reason")` only for a proven invariant, and every
  panic message carries the relevant values.
- `Result` for recoverable failures, `panic!` only for bugs. Library error types implement
  `std::error::Error + Display + Send + Sync + 'static`; applications use `anyhow` with
  `.context()`.
- No `bool` parameters in public or shared signatures - a two-variant enum or two methods.
- Newtypes or enums over raw primitives for domain values; `Option` over sentinels.
- Implement `From` / `TryFrom`, never `Into` / `TryInto` directly.
- Derive `Debug` on every public type; hand-write it to redact secrets.
- Exhaustive `match` on your own enums; `_` only for external input.
- No glob imports (except `use super::*` in tests and a framework's documented prelude).
- No `.clone()` whose only job is to satisfy the borrow checker.
- No `as` for narrowing conversions - `TryFrom`. No direct indexing of untrusted lengths.
- Explicit `.clone()` on non-`Copy` types; no hidden clones in closures.

## Comments and docs

Default to deleting a comment. `///` is a public contract: one-line summary, then
`# Errors`, `# Panics`, `# Safety` where they apply. `//` explains why, never what.
Full gate: `references/comments.md`.

## Tests

Write the failing test first for a bug. Unit tests in `#[cfg(test)] mod tests`,
integration tests in `tests/` against the public API. Assert observable behavior, not
implementation. Full guidance, plus nextest, doc tests, Miri and fuzzing:
`references/tests.md`.

## Router

| Task | Read |
|---|---|
| New type, field, trait or API surface; ownership/lifetime decision; error types | `references/design.md` |
| Choosing a pattern (newtype, builder, typestate, RAII, strategy) or fixing an anti-pattern | `references/idioms.md` |
| Writing or reviewing doc comments and code comments | `references/comments.md` |
| Writing, reviewing, or running tests | `references/tests.md` |
| A full code review with a written report | `references/review.md` |
| `unsafe`, FFI, `#[repr(C)]`, bindgen | `references/unsafe.md` |
| async, tokio, threads, locks, channels | `references/async-concurrency.md` |
| Performance work, profiling, allocators | `references/performance.md` |
| Cargo.toml, workspace layout, dependencies, features, MSRV, lints | `references/cargo-workspace.md` |

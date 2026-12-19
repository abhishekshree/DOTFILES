# Cargo, workspace, and project layout

## Crates and modules

- Small, single-purpose crates in a flat `crates/` workspace; never nest a
  crate inside another crate's `src/`. Split when a crate grows a second
  purpose.
- `main.rs` stays minimal - logic lives in `lib.rs`; extra binaries in
  `src/bin/`.
- Leaf modules are named after their primary item (`Foo` in `foo.rs`).
  Non-leaf modules contain only `mod` declarations and re-exports.
- Group modules by use case (`account`, `network`), not by kind (`traits`,
  `errors`).
- Re-export individually (`pub use foo::{A, B};`), never with a glob. Don't
  define your own prelude.
- `pub(crate)` for internals, `pub(super)` for parent-only, `pub use` for the
  public surface.

## Dependencies

- Every dependency costs compile time, binary size, and supply-chain exposure
  - including `build.rs` and proc macros. Justify each one.
- Version ranges (`"1"`, `"1.4"`), never `"*"` or a needless `"="`. Commit
  `Cargo.lock` for binaries.
- Audit with `cargo tree --duplicates`, `cargo deny`, `cargo udeps`,
  `cargo audit`.
- Share versions through `[workspace.dependencies]`.

## Features

- Features are additive and bare-named: `std`, `serde`, `alloc`, `test-util`.
  Never `no-std` or `use-serde`, never a feature that removes or changes a
  public item.
- Don't feature-gate struct fields or trait methods. Mocks and fakes go behind
  `test-util`.

## Lints and CI

- Configure lints once in `Cargo.toml` (`[lints]` / `[workspace.lints]`), not
  with scattered crate attributes and never `#![deny(warnings)]` in source.
- Keep clippy's default groups on: `correctness` deny, `suspicious` / `style`
  / `complexity` / `perf` warn, and fail CI on their warnings:
  `cargo clippy --all-targets --all-features -- -D warnings`.
- Enable `clippy::pedantic` selectively, not wholesale. Prefer
  `#[expect(lint, reason = "...")]` over `#[allow]`.

## Editions, MSRV, semver

- Latest stable edition for new crates; declare `rust-version` (MSRV) and test
  it in CI.
- A dependency cooldown (minimum publish age) protects against brand-new
  malicious releases.
- Breaking changes: removing/renaming public items, adding a variant to a
  non-`non_exhaustive` enum, adding a field to a publicly constructible
  struct, adding a trait bound, making a trait non-object-safe. Deprecate in a
  minor release, remove in a major.
- Don't run code before `main()` (`ctor`-style crates); no unstable features on
  stable.

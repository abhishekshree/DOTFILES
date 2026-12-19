# Review

A review produces a prioritized report where every finding cites a location
and a rule, and shows the smallest fix. It is not a rewrite.

## Scope

- Review exactly what the user pointed at: a file, a module, a crate, a diff.
  For a diff, review the changed lines and anything they break - not the whole
  file.
- Decide library or application: look for `lib.rs`, `pub` items used by other
  crates, a published `Cargo.toml`. Library code is held to the API rules
  strictly; application code gets the simplicity rules. Say which you assumed.
- Read edition and MSRV from `Cargo.toml` so you don't recommend features the
  project can't use.

## Run the tools first

If a toolchain is available, run and fold the results in:

```bash
cargo fmt --check
cargo clippy --all-targets --all-features -- -W clippy::pedantic
cargo nextest run
cargo doc --no-deps        # libraries
```

Don't paste raw clippy output: group repeated warnings into one finding and
skip pedantic lints that don't matter here. If tools aren't available, say so.

## Priority order

Work top to bottom; the first two groups are where real bugs live.

1. **Correctness and soundness** - UB, `unsafe` without a `// SAFETY:`
   comment, `transmute` to cast enums or extend lifetimes, `unsafe impl
   Send`/`Sync` used to silence the compiler, a safe function that can cause UB
   through safe calls. Reachable panics: `unwrap()`, `expect()`, indexing,
   wrapping `as` casts, overflow. Trait-contract violations: hand-written `Ord`
   with derived `PartialEq`, `Hash` disagreeing with `Eq` - these silently
   corrupt `BTreeMap`, `HashMap`, `sort`, `dedup`. Lock hazards: a
   `MutexGuard` held across `.await` or returned to the caller, user closures
   under a lock, poisoned-lock recovery via `into_inner`. Destructors that
   panic, block, or fail.
2. **Error handling** - `()`, `String`, `Box<dyn Error>` or `anyhow::Error` as a
   library's public error type; error enums without `Display` and
   `std::error::Error`; `map_err(|_| ..)` and missing `source()` that lose the
   cause; panics used for expected failures; `catch_unwind` as control flow.
3. **API design** (strict for libraries) - `&String`/`&Vec<T>`/`&Box<T>`
   parameters, `bool` parameters, ownership taken then cloned, borrows cloned
   internally to fake ownership; `impl Into<T>` in application code; a library
   collecting into `Vec` only to return it; public fields that should be
   private; `Rc`/`RefCell`/`Arc` in public signatures; third-party types
   leaking; missing `Debug`/`Display`/`Default`/`FromStr`; `get_` getters and
   `as_`/`to_`/`into_` mismatching cost; missing `#[non_exhaustive]` or sealed
   traits.
4. **Idiom and clarity** - clones that only satisfy the borrow checker,
   check-then-unwrap, `match` vs combinator, `+` string building, hand loops
   that obscure intent, `HashMap` iteration order leaking into output or
   tests, `#![deny(warnings)]`, `#[allow]` without reason, glob imports of
   external crates.
5. **Documentation and tests** - public items without docs, docs restating
   the name, missing `# Errors` / `# Panics` / `# Safety`, doc examples using
   `unwrap()`, logic with no tests, tests that restate constants.

## Coverage discipline

Do not sample. Every group above gets a verdict:

| Verdict | Requires |
|---|---|
| `VIOLATED` | `file:line` + the fix |
| `OK` | what you checked: the grep you ran or the `file:line` that proves it |
| `N/A` | why the group cannot apply to this codebase - "nothing found" is not a reason |

Mechanical checks are greps over the whole target, not a read of a sample:

```sh
rg -n 'unwrap\(\)|expect\(' --type rust
rg -n '\bas (u8|u16|u32|u64|i8|i16|i32|i64|usize|isize|f32)\b' --type rust
rg -n 'use .*::\*;' --type rust
rg -n 'unsafe' --type rust
rg -n '\.clone\(\)' --type rust
rg -n 'ptrn\[|\[[a-z_][a-z0-9_.]*\]' --type rust
```

Report the command and its hit count in the evidence, e.g.
`rg unwrap: 5 hits, all in #[cfg(test)]` -> `OK`.

## Report format

~~~markdown
# Rust review: <what was reviewed>

<One paragraph: what the code does, library or application, overall verdict,
the single most important fix. Say whether clippy and tests ran.>

## Must fix
### 1. <Short title> (`src/file.rs:42`)
**Rule:** <rule and source, e.g. "errors implement std::error::Error (C-GOOD-ERR)">
**Problem:** <what is wrong and the concrete consequence>
**Fix:**
```rust
<the smallest change that fixes it>
```

## Should fix
## Consider
## What's already good
- <2 to 4 specific things the code does well>
~~~

- **Must fix:** a bug, a soundness hole, a reachable panic, or an API mistake
  that becomes a breaking change once published.
- **Should fix:** works, but violates a rule with a real cost (worse errors,
  harder testing, confusing API).
- **Consider:** style, naming, polish.
- Group repeats: one finding for eight `unwrap()` calls, listing the lines.
- Cite the rule with its source: an API Guidelines code (`C-GETTER`), a clippy
  lint, an Effective Rust item, a Microsoft guideline code, or the Google Rust
  Style Guide - a reader should be able to look it up.
- Respect intent: behavior documented in a comment or README is deliberate -
  put it under Consider with the trade-off, never Must fix.
- Stay proportionate: five to ten findings for a short file; don't pad, and
  don't bury a bug among nits.
- "What's already good" is required: it tells the author what to keep.

# Comments and documentation

One rule: a comment exists to say what the code cannot. Everything else is
deleted.

## Code comments (`//`)

Default stance: delete. Keep one only if it earns its place:

**ALLOW**
- WHY the code is what it is: a non-obvious reason, a performance trade-off, an
  ordering constraint, a workaround with a link, where a magic value came from,
  why this test input is invalid.
- `// SAFETY:` above every `unsafe` block or impl - why the invariants hold.
- `// TODO(issue-123):` - with a tracker link, never a bare TODO.

**DELETE on sight**
- A what-comment that restates the next line (`// increment i` over `i += 1`).
- Commented-out code, banner/separator lines, `// region` decoration.
- Design journals, "why we chose X" essays, rule-compliance tables.
- A comment that exists because the code is unclear.

Test: if a Rust developer can infer it from the next line, delete it. If the
code needs a what-comment to be understood, rename or restructure the code
instead of commenting it.

```rust
// bad: restates the code
// loop over the actions
for action in actions { .. }

// good: says what the code cannot
// The FDA publishes press notes only on weekdays; skipping the weekend window
// keeps the cursor from stalling on stale articles.
```

## Doc comments (`///`, `//!`)

- `///` on every public item; `//!` at the top of every public module and the
  crate root.
- The first sentence is one line of about fifteen words - it becomes the
  summary in listings and search results.
- Sections, in this order, only as applicable: `# Examples`, `# Errors`,
  `# Panics`, `# Safety`.
  - `# Errors`: every failure condition a `Result` can return and when.
  - `# Panics`: every reachable panic and its precondition.
  - `# Safety`: on every `unsafe fn` - what the caller must uphold.
- Examples use `?` (hide `fn main` behind `# ` lines), never `unwrap()`,
  because users copy them verbatim.
- Document what the signature cannot say: preconditions, side effects,
  ownership transfer, complexity, units, edge cases, and why.
- Don't restate the type or the name: `/// Removes an element.` on
  `remove_element` is noise.
- Link items with `` [`Type`] ``; hide impls users never trigger with
  `#[doc(hidden)]`.
- Private items get docs only when non-obvious.

```rust
/// Parses one FDA action row, keeping the outlet name as written.
///
/// # Errors
/// Returns [`ParseError::MissingDate`] when the row has no date, and
/// [`ParseError::BadDate`] when it is not `DD MMM YYYY`.
///
/// # Examples
/// ```
/// # fn main() -> Result<(), fda::ParseError> {
/// let row = fda::parse_row("11 Dec 2026 | Torii | Suspended")?;
/// # Ok(())
/// # }
/// ```
```

## Library documentation

- Crate root `//!`: what the crate does, a one-sentence model of the main
  types, one working example, and links to the entry points.
- Module docs: what the module is for and how its items relate, not a list of
  names.
- README: short - what it is, one example, where the full docs live. Don't
  duplicate rustdoc.
- Docs are a contract: when behavior changes, the doc changes in the same
  commit. `cargo doc --no-deps` in CI catches broken links.
- `#![warn(missing_docs)]` is reasonable on library crates; application crates
  usually don't need it.
- Write docs for the reader who lands from a search result: self-contained,
  with the example they can paste.

## Gate

For every comment you touch, classify it: ALLOW or DELETE, explicitly. Never
let one pass silently. When in doubt, delete.

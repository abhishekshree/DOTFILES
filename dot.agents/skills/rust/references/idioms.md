# Idioms, functional style, and patterns

How idiomatic Rust reads, which pattern to reach for, and what a smell looks
like next to the fix. Advice, not recipes - apply the trade-off, not the code
literally.

## Think in expressions, iterators, and immutable data

- **Expressions over statements.** `if`, `match` and blocks return values.
  Return the value from the branch instead of assigning in each arm; it kills
  uninitialized-variable bugs and shows data flow in one place.
- **Immutability by default.** `let` over `let mut`, and freeze after setup:
  build with `let mut`, then `let data = data;`. Shadowing is the idiomatic way
  to do this.
- **Enums, not booleans or nulls.** A `bool` flag plus a comment "only valid
  when X" is an enum that hasn't been written yet. `Option<T>` is the only
  representation of absence.
- **Pure core, effectful edges.** Keep computations as functions that take data
  and return data; push I/O, logging, time and randomness to the boundary where
  they are visible and mockable.

## Map-reduce style

Prefer transforming collections declaratively when the pipeline reads
top-down:

- `map` to transform, `filter` to select, `filter_map` to do both,
  `flat_map` to expand, `fold` to reduce, `collect` once at the end.
- Fallible pipelines: collect into `Result<Vec<_>, _>` and apply `?` once:
  `items.iter().map(parse).collect::<Result<Vec<_>, _>>()?`. The destination
  type chooses the control flow: `Vec<Result<..>>` keeps every result,
  `Result<Vec<..>>` stops at the first error.
- Aggregate with `sum`, `product`, `min/max_by_key`, `count`, `any`, `all`,
  `position`, `find`, `try_fold` (early exit with `?`).
- Chain lazily and collect once. Don't collect between steps, and don't build a
  `Vec` you only iterate.
- Zip parallel slices: `for (a, b) in xs.iter().zip(&ys)` beats indexed loops.

Keep an explicit `for` loop when the body is large, does several jobs, mutates
several accumulators, or needs awkward early returns. A loop you can read at a
glance beats a chain you have to decode. Bind long chains to a named variable
rather than inlining them in a `for` header, and prefer `for x in it` over
`.for_each(|x| ..)`.

## Everyday idioms

- **Combinators when clearer than `match`:** `map`, `and_then`, `ok_or_else`,
  `unwrap_or_else`, `as_ref`, `as_deref`; `match` when they are not.
- **`format!` / `write!`** with inline args (`format!("{name}: {count}")`) for
  concatenation, never chained `+`; `write!` into a reused buffer in hot paths.
- **Explicit types where inference obscures intent:** on `.into()`, `.parse()`,
  `.collect()` and complex iterator results. `let x: Vec<u32> = ..` beats a
  turbofish.
- **Drop guards for cleanup** that must run on early return: bind them
  (`let _guard = ..`) - `let _ = ..` drops immediately.
- **Closures capturing mixed ownership:** rebind in a block, then `move`:

  ```rust
  let job = {
      let cfg = cfg.clone();
      move || run(cfg, data)
  };
  ```

- **Import style:** one `use` per module path, grouped
  (`use foo::bar::{Bar, Baz};`); types and traits unqualified; free functions
  qualified by module (`mem::take`, `fs::read`). Import a trait inside the
  function that needs it unless the whole file uses it. No globs except
  `use super::*` in tests, `use Enum::*` inside a function matching on it, and
  a framework's documented prelude.
- **Magic numbers** become named `const`s with a comment on where the value
  comes from and what changing it affects.
- **Logging:** structured events through `tracing` / `log`, not `println!` /
  `dbg!` (a CLI's own stdout is the exception).
- **`mem::take` / `mem::replace` / `Option::take`** to move a value out of
  `&mut` without cloning.

## The refinement loop

When code feels clunky, don't rewrite from scratch - hunt wrinkles in this order:

1. **Read the std docs first.** Most boilerplate already has a std method:
   `read_to_string`, `str::lines`, `split_once`, `is_empty`, `starts_with`.
2. **Let inference work.** Drop explicit types until ambiguity actually
   forces one.
3. **Pattern-match, never index.** `parts[0]` hides a panic; `split_once`
   plus `match` makes the failure visible.
4. **Don't gloss over errors.** Return `Result`, propagate with `?`, and add
   `.context()` so a failure reads well (`anyhow` in application code).
5. **Break up responsibilities.** One function or type per job, so each is
   testable in isolation.
6. **A stringy signature is a missing abstraction.** `Result<Option<(String,
   String)>>` wants an enum naming the outcomes; a raw `(String, String)`
   wants a `KeyValue` newtype with `TryFrom<&str>`.
7. **Make boundaries ergonomic.** Accept `impl BufRead` (or `&str`, `&[T]`)
   instead of a path or concrete type - files, strings, streams and test
   fixtures all fit.
8. Repeat: move more logic into the type system until the wrinkles stop.

## Thinking in traits

Traits describe **capabilities**, not taxonomies - ask what a type can *do*,
not what it *is*. `Read` and `Write` are separate because they are orthogonal:
a `TcpStream` implements both, a `&[u8]` only `Read`.

- **The value of an abstraction is the code that no longer needs to exist
  between its users.** `collect()` works because `Iterator` (producer) and
  `FromIterator` (consumer) meet through a shared item type - each side
  extends independently.
- **Small traits, better contracts.** Split a fat trait by capability
  (`Fetch`, `Store`) instead of one `Context` that also runs the app.
  Functions ask for exactly the bounds they use; tests fake one capability at
  a time.
- **Enum or trait?** Enum = closed set: you know every variant, and
  exhaustive `match` helps refactors in application code. Trait = open set:
  other crates implement it without touching yours (open/closed principle).
  A sealed trait is the middle: usable but not implementable externally.
- **Put bounds on impls, not types.** `impl<T: Clone> Clone for Batch<T>`
  keeps `Batch<TcpStream>` valid; a bound on the struct would not. Blanket
  impls (`ToString` for every `Display`) express reusable implications -
  implement `From` and get `Into` for free.
- **Wrappers preserve contracts.** `File -> BufReader<File> ->
  Take<BufReader<File>>` still implements `Read`: each layer adds a
  capability and the parser stays ignorant of how its input was assembled.
  Iterator adapters work the same way, including conditional extras like
  `DoubleEndedIterator` when the source is double-ended.
- **Write concretely first.** Introduce a trait when the same implementation
  is copied across types - by then you have real examples to test the
  abstraction against. Give every trait a contract you can state in one
  sentence.
- **Count the cost.** Abstraction costs readers (bounds spread across
  files); generics cost compile time and binary size through
  monomorphization; `dyn` trades inlining for one compiled caller. Not every
  trait is dyn-compatible.
- **The destination type can define behavior.** The same
  `input.iter().map(parse)` yields `Vec<Result<..>>` (every result kept) or
  `Result<Vec<..>>` (stops at the first error) - `collect()` just calls the
  destination's `FromIterator`.

## Pattern catalog

Pick by the force, not by fashion. Each entry: use when - avoid when.

**Newtype.** Use for units, IDs, and any value with an invariant
(`struct Meters(f64)`, `struct UserId(u64)`): it makes mixing impossible and
gives one place to validate. Avoid wrapping when the type adds nothing and the
raw type never gets mixed up - a wrapper nobody could misuse is noise.

**Parse, don't validate.** Convert unstructured input into a type whose
constructor checked everything (`TryFrom<&str>`, `FromStr`) at the boundary.
Downstream code then needs no re-checks. Avoid when the "validated" type has no
invariant - it is just a rename.

**Type-state.** Encode a protocol's phases as types (`Request<Draft>` ->
`Request<Sent>`) so illegal transitions don't compile. Use for builders and
state machines with real ordering rules. Avoid when the states don't constrain
methods - a plain enum field is simpler.

**Builder.** Use for many optional fields or validating construction:
`Foo::builder().timeout(d).build()?`. Setters infallible, `build` validates
once (cross-field checks included), `#[must_use]` on the builder and on
`build` when discarding is a bug. Avoid for structs with one or two simple
fields - `new` plus `with_x` is enough.

**Extension trait.** Use to add methods to a foreign type without a wrapper
(`trait StrExt { fn slugify(&self) -> String; } impl StrExt for str`). Name it
`FooExt`, keep it in one module, and implement it for the broadest type that
makes sense. Avoid when a free function reads fine (`slugify(s)`) - traits add
an import requirement.

**RAII guard.** Use when cleanup must run on every path (files, locks,
transactions, spans): acquire in `new`, release in `Drop`. Pair with an
explicit `close(self) -> Result<()>` for fallible teardown, because `Drop`
cannot fail. Avoid if there is nothing to release.

**Interior mutability.** `Cell`/`RefCell` single-threaded, `Mutex`/`RwLock`
across threads. Use only when the borrow structure genuinely needs it (caches,
observers, graph nodes). Keep it local, keep locks short, and never expose
`RefCell` or `MutexGuard` to callers.

**Smart pointers.** `Box` for heap ownership or big enum variants, `Rc`/`Arc`
for shared ownership, `Cow` for borrow-or-own at a boundary. Prefer plain
borrows first; reach for a pointer only when sharing or indirection demands it.

**Strategy.** Three shapes, in order of preference: an enum with a `match`
(closed set, no allocation), a generic parameter (`S: Store`, static dispatch),
a trait object (`Arc<dyn Store>`, open set, runtime choice). Use the lightest
that fits. Avoid a trait when the enum has two variants and no external
implementors.

**Singleton.** In Rust this is a `static` - prefer `OnceLock`/`LazyLock` with a
private initializer, or better, construct once in `main` and pass it down.
Avoid global mutable state: it hides dependencies and defeats tests. A
singleton is acceptable for logging, a global allocator, or a truly
process-wide handle.

**Visitor.** Use for walking an AST/IR with many node kinds where the operation
changes more often than the data. Avoid for simple trees - a recursive function
with a `match` is clearer.

**Fold and Command.** Fold for reduction (`fold`, `try_fold`); Command for
queueing operations as values (undo stacks, job queues) - an enum of variants
with an `execute` method.

**Sealed trait.** Use when you want callers to *use* but not *implement* a
trait. Avoid in internal code where nobody outside can implement anything
anyway.

## Smell -> good code

Each pair: the smell, then the idiomatic shape.

**Bool flag parameter**

```rust
// smell
fn report(items: &[Item], verbose: bool)
// good
enum Verbosity { Summary, Full }
fn report(items: &[Item], verbosity: Verbosity)
```

**Clone to escape the borrow checker**

```rust
// smell
let name = self.cfg.name.clone();
self.register(&name);
// good: borrow ends before the next use, or move out with mem::take
let name = std::mem::take(&mut self.cfg.name);
```

**Stringly-typed errors**

```rust
// smell
fn parse(s: &str) -> Result<Ast, String>
// good
fn parse(s: &str) -> Result<Ast, ParseError>   // enum + thiserror
```

**Over-abstracted parameter**

```rust
// smell
fn read(input: &String, buf: &Vec<u8>)
// good
fn read(input: &str, buf: &mut Vec<u8>)
```

**`get_` getter and weasel names**

```rust
// smell
fn get_user_by_id(&self, id: u64) -> Option<&User>   // struct UserManager
// good
fn user(&self, id: UserId) -> Option<&User>          // struct Users
```

**Check-then-unwrap**

```rust
// smell
if opt.is_some() { return opt.unwrap(); }
// good
let Some(v) = opt else { return None };
```

**Unwrap in production**

```rust
// smell
let cfg = std::fs::read_to_string(path).unwrap();
// good
let cfg = std::fs::read_to_string(path).with_context(|| format!("reading {path}"))?;
```

**Nested conditional pyramid**

```rust
// smell
fn handle(req: Option<Request>) -> Response {
    if let Some(r) = req {
        if r.authed {
            ...
// good: guard clauses
fn handle(req: Option<Request>) -> Response {
    let Some(r) = req else { return Response::bad_request("missing") };
    if !r.authed { return Response::unauthorized() };
    ...
}
```

**Mutable accumulator loop**

```rust
// smell
let mut total = 0;
for o in orders { if o.shipping > 0 { total += o.shipping; } }
// good
let total: u32 = orders.iter().map(|o| o.shipping).filter(|s| *s > 0).sum();
```

**Interior mutability in a signature**

```rust
// smell
fn update(state: &Rc<RefCell<State>>)
// good
fn update(state: &mut State)   // caller decides ownership
```

**Deref for reuse**

```rust
// smell (fake inheritance)
struct User { base: EntityBase }
impl Deref for User { type Target = EntityBase; ... }
// good: delegation with explicit methods, or composition
impl User { fn id(&self) -> &EntityId { self.base.id() } }
```

**Ignored guard**

```rust
// smell - guard dropped immediately, cleanup never runs
let _ = mutex.lock();
// good
let _guard = mutex.lock().expect("lock poisoned");
```

**Over-generic**

```rust
// smell
fn process<T: AsRef<str> + Into<String> + Clone + Debug>(t: T)
// good
fn process(t: &str)   // add a bound only when a second caller needs it
```

**Manual split and index**

```rust
// smell: allocates, indexes, hides a panic on lines without '='
let parts = line.split('=').collect::<Vec<_>>();
let k = parts[0].trim();
if k.len() > 0 {
    cfg.insert(k.to_string(), parts[1].trim().to_string());
}
// good: no allocation, failure is visible and explicit
match line.split_once('=') {
    Some((k, v)) if !k.trim().is_empty() => {
        cfg.insert(k.trim().to_string(), v.trim().to_string());
    }
    _ => return Err(ParseError::InvalidLine(line.to_string())),
}
```

**Unnamed outcomes in the signature**

```rust
// smell: which is it - missing, empty, comment, or error?
fn parse_line(line: &str) -> Result<Option<(String, String)>, ParseError>
// good: every outcome is named
enum ParsedLine { KeyValue(KeyValue), Comment(String), Empty }
fn parse_line(line: &str) -> Result<ParsedLine, ParseError>
```

**`Default` hiding fields**

```rust
// smell
Config { retries: 3, ..Default::default() }
// good: set every field that matters, or make the builder explicit
Config::builder().retries(3).build()
```

## Anti-patterns

- Clone to satisfy the borrow checker (see `design.md` for the ordered fixes).
- `#![deny(warnings)]` in source - enforce in CI.
- Deref polymorphism to fake inheritance.
- Premature abstraction: generics, traits or macros before a second real use.
- Hidden state: globals, lazy statics that do I/O, `Default` impls that do work.
- Stringly typed everything: errors, paths, IDs, states.
- `unwrap`/`expect` on external input; panicking in library code.
- `Rc<RefCell<..>>` as a first resort; locks held across `.await`.
- Collecting only to iterate again; `Vec` returns where an iterator would do.
- Error enums that grow one variant per call site instead of per cause.

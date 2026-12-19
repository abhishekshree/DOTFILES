# Design: ownership, types, API, errors

The rules that shape Rust code before it is written. Read this for any new type,
field, trait, function signature, or error type.

## Ownership and borrowing

**Prefer unique ownership.** Reach for `Rc`/`Arc` only when shared ownership is part of
the design, and `RefCell`/`Mutex` only when interior mutability is. They are not
failures, but they move checking from compile time to run time - use them on purpose.

**Don't clone to make the borrow checker stop complaining.** A clone that exists only
to end a borrow produces a silent copy whose later changes are lost. Try, in order:

1. Extend a temporary with a named `let`, or shorten a borrow with a block.
2. Split a long expression into typed intermediates so the failing step is visible.
3. Move a field out of `&mut self` with `std::mem::take` (needs `Default`),
   `std::mem::replace`, or `Option::take` instead of cloning it.
4. Split a large struct into smaller ones so disjoint fields can be borrowed
   separately. The compiler tracks disjoint field borrows inside one function, but
   not across method calls.
5. Clone small, immutable data deliberately, and say so in a comment if not obvious.
6. Use indices into an owning `Vec`, or `Rc<RefCell<_>>` with `Weak` back-pointers, as a
   last resort. Avoid self-referential structs.

```rust
// Move out of a &mut enum without cloning.
fn a_to_b(e: &mut MyEnum) {
    if let MyEnum::A { name, x: 0 } = e {
        *e = MyEnum::B { name: std::mem::take(name) };
    }
}
```

**Accept the most general borrowed type.** `&str` not `&String`, `&[T]` not `&Vec<T>`,
`&T` not `&Box<T>`, `Option<&T>` not `&Option<T>`. Deref coercion then lets callers pass
owned values, borrows, or literals. Where you only read a path, string, or byte buffer,
`impl AsRef<Path>` / `impl AsRef<str>` / `impl AsRef<[u8]>` is fine on parameters (never on
struct fields; store `PathBuf` and `String`). Library code that only iterates should take
`impl IntoIterator<Item = T>`; application code may simply take `&[T]`.

**Take ownership only when you need it, and then take it by value.** If a function
stores or consumes its argument, take `T`, not `&T` plus an internal `.clone()`. If it
only reads, take `&T`; if it mutates in place, `&mut T`. Return multiple values as a tuple
or struct, not through `&mut` out-parameters (reusing a caller-owned buffer, as
`Read::read` does, is the exception).

**Prefer owned data in structs.** A struct holding `&'a T` forces a lifetime onto every
container. Owning a `String` or `Vec<u8>` is usually simpler and rarely the bottleneck.
When a type does carry a lifetime, give it a descriptive name (`'src`, `'conn`); `'_`
and `'a` are fine on simple functions.

**Freeze after setup.** Build with `let mut`, then rebind `let data = data;` so later
code cannot mutate it by accident.

**Keep `Rc`, `Arc`, `Box`, and `RefCell` out of public signatures.** Take `&T`, `&mut T`,
or `T` and let callers decide how to own things. A service that must be shared implements
a cheap `Clone` by wrapping its state in `Arc<Inner>` internally.

**Lifetimes last.** Most code needs no explicit lifetimes; add them only when the
compiler cannot infer the relationship. If you are fighting lifetimes, the problem is
usually the API design, not the syntax - restructure ownership instead of annotating.

## Naming

| Item | Case | Notes |
|---|---|---|
| Types, traits, enum variants | `UpperCamelCase` | Acronyms are one word: `Uuid`, `HttpClient` |
| Functions, methods, modules, locals | `snake_case` | |
| Constants, statics | `SCREAMING_SNAKE_CASE` | |
| Type parameters | short, from the main bound | `T`, `R: Read`, `W: Write` |
| Lifetimes | short lowercase | descriptive when on a type |

- No `get_` prefix on getters: `fn len(&self)`, `fn name(&self) -> &str`,
  `fn name_mut(&mut self)`. Bare `get` only when there is one obvious thing
  (`Cell::get`). Related: `set_foo(T)`, `take_foo()`, `with_foo(|f| ..)` for closure
  access, and unsafe `_unchecked` siblings for checked accessors.
- Conversion prefixes signal cost and ownership: `as_` (free, borrow to borrow), `to_`
  (expensive, borrow to owned or borrow to borrow), `into_` (consumes `self`). Put `mut`
  in type order: `as_mut_slice`, not `as_slice_mut`.
- Constructors: `new` (primary), `with_capacity` / `new_with_foo` (variants), `try_new`
  (fallible), `from_foo` (conversion; pair important ones with a `From` impl). I/O
  resources use domain verbs: `File::open`, `TcpStream::connect`.
- `iter` / `iter_mut` / `into_iter` return types named `Iter` / `IterMut` / `IntoIter`;
  `keys()` returns `Keys`.
- Error types read verb-object-error: `ParseBoolError`, not `BoolParseError`.
- Avoid weasel suffixes `Service`, `Manager`, `Factory`, `Helper`, `Util`. Name the thing
  it is (`Bookings`, `Dispatcher`, `FooBuilder`). Don't repeat the module name in the type
  (`foo::Id`, not `foo::FooId`). Avoid abbreviations an outsider wouldn't know.
- If you implement `len()`, implement `is_empty()`.
- Feature names are bare: `std`, `serde`, `alloc` - never `use-std` or `no-std`.

## Model the domain with types

- **Newtypes** for semantic distinctions: `struct Miles(f64)` and `struct Kilometers(f64)`
  cannot be mixed, where a type alias can. Add `#[repr(transparent)]` when layout matters,
  and derive or forward the traits you need (`derive_more` cuts the boilerplate). A newtype
  that encodes an invariant (`Month`) validates in a fallible constructor (`TryFrom`,
  `FromStr`, `try_new`) and never offers an infallible `From` from the raw type.
- **No `bool` parameters in public or shared signatures.** `report(true)` is unreadable at
  the call site and cannot grow a third mode. Use a two-variant enum
  (`Verbosity::Summary`, `Verbosity::Full`) or two methods (`report()`,
  `report_verbose()`): `Widget::new(Size::Small, Shape::Round)`, not
  `Widget::new(true, false)`. The only exception is a private helper whose call sites sit
  a few lines away. When refactoring, an existing `bool` parameter is a smell to remove,
  not a detail to preserve.
- **Named fields over tuples**, except single-field newtypes and very local code.
- **`Option` for absence, never sentinels** such as `-1` or `""`. **Data-carrying enums**
  instead of "field X is only meaningful when Y is set" - use enums to represent state and
  make illegal states unrepresentable.
- **Use the strongest std type:** `PathBuf` / `&Path` for paths, `Duration` for spans,
  `NonZeroU32` internally only (keep plain integers at API boundaries).
- **Independent flags** use `bitflags`; an enum models exactly one choice.
- **Match on slices, don't index.** `v[0]` after `is_empty()` is two operations that can drift apart. `match v.as_slice() { [] => .., [one] => .., _ => .. }` binds the element only when it exists and forces the other lengths to be handled.

## Derive and implement the standard traits eagerly

Downstream crates cannot add std traits to your types (orphan rule), so you must.
Derive whenever every field supports it: `Debug` (on every public type; hand-write it to
redact secrets), `Clone` (except unique resources and key material), `Copy` (only small
bitwise-copyable types - the compiler copies silently), `PartialEq` / `Eq`,
`PartialOrd` / `Ord` (never ship `PartialOrd` without `Ord` when a total order exists),
`Hash` (consistent with `Eq`), `Default`. Implement `Display` for anything meant to be
read: error types, string-like wrappers. Add `#[must_use]` to pure functions and to
types, such as errors and lazy values, whose discarding is a bug.

Implement `From` / `TryFrom`, never `Into` / `TryInto` directly (blanket impls give you
those). Prefer `from` / `into` over `as`, which silently allows lossy casts. Implement
`FromStr` rather than an ad-hoc `from_str` method, `FromIterator` and `Extend` on
collections, and `IntoIterator` for both owned and borrowed forms. Implement `Deref` only
on smart pointers and owning collections (`Vec<T>` to `[T]`), never to fake inheritance.
Overload operators only for their mathematical meaning.

Don't put derivable trait bounds on struct definitions: `#[derive(Clone)] struct Good<T>`,
not `struct Bad<T: Clone + Debug>`. Bounds belong on the `impl` blocks that need them.

If you hand-write `Ord`, hand-write `PartialEq`, `PartialOrd`, and `Hash` to agree with
it (compare the same fields, ignore the same fields). A derived `PartialEq` next to a
custom `Ord` breaks the std contract and misbehaves in `BTreeMap` and `sort`/`dedup`.
Say in the docs which fields equality ignores.

## Constructors, builders, defaults

- Provide `new()` even when `Default` exists, and make them agree (one delegates to the
  other). Derive or implement `Default` so callers can write `..Default::default()`;
  bag-of-options structs with public fields should always have it.
- Up to two optional parameters: inherent constructors (`new`, `with_a`, `with_b`).
  Beyond that, or when construction validates or has side effects, add a builder:
  `Foo::builder()` returns `FooBuilder`, setters are named after fields (`timeout(d)`,
  not `set_timeout`) and infallible, and `build() -> Result<Foo, Error>` does all
  validation including cross-field checks. Prefer non-consuming setters
  (`&mut self -> &mut Self`) unless `build` must move a value out.
- A constructor with four or more loose arguments should group them into semantic
  types: `Deposit::new(account, amount)` rather than four `&str` / `u64` parameters.

## Visibility and evolution

- Private by default. Fields stay private unless the struct is passive C-style data.
  Widen to `pub(crate)` or `pub(super)` before `pub`. Making an item more public later
  is non-breaking; the reverse is breaking, and every `pub` item is a promise.
- Mark public enums and public-field structs that cross crate boundaries
  `#[non_exhaustive]` unless the set is a stable ontology. When matching one, list the
  variants you handle and add a wildcard arm.
- Seal traits you don't want implemented downstream, and say so in the docs:

  ```rust
  pub trait TheTrait: private::Sealed { /* ... */ }
  mod private {
      pub trait Sealed {}
      impl Sealed for usize {}
  }
  ```

- Library code returns iterators, not a `Vec` collected only to return it, behind `impl
  Iterator<Item = T>` (internal APIs) or a newtype (public APIs you must keep stable).
- Expose each public item at exactly one path. Don't `pub use` a foreign crate's items
  unless you are an umbrella crate. Avoid leaking third-party types into your public API;
  feature-gate `serde` impls behind a feature named `serde`. If a dependency's type must
  appear, re-export it so callers can name the matching version.
- Mark a function `const` only if it will stay `const`. Don't expose `ErrorKind` enums
  or other internals that lock in failure modes you consider private.
- Semver: removing or renaming public items, adding an enum variant (without
  `#[non_exhaustive]`), adding a field to a publicly constructible struct, adding a trait
  bound, or making a trait non-object-safe are all breaking. Deprecate in a minor release
  before removing in a major one.

## Traits and generics

- Define a trait only for generic programming (`T: Trait`, `impl Trait`, `dyn Trait`) or
  as an extension trait (`FooExt`). Don't use traits merely to organize code. Put
  essential functionality in inherent methods and have trait impls forward to them, so
  callers need no import.
- Prefer, in order: concrete types; generics (`T: Trait`, `impl Trait`); `dyn Trait`,
  ideally wrapped in your own struct (`struct DynStore(Arc<dyn Store>)`). Generics give
  static dispatch and inlining; trait objects give heterogeneous collections and smaller
  binaries. Don't nest generics on service-level types (`Service<Backend>` is fine;
  `Service<Backend<Store>>` is not).
- Decide early whether a trait must be object-safe. Generic methods or `Self` outside the
  receiver break it; exclude such methods with `where Self: Sized`.
- Keep required trait methods minimal and provide defaults for everything derivable from
  them, as `Iterator` does from `next`.
- If a function has a clear receiver, make it a method. A computation with no receiver is
  a free function, not `Database::check(params)`. Associated functions are for
  construction.
- Closures: use the most general bound that works (`FnOnce` if called once, `FnMut` if it
  mutates, else `Fn`) and prefer `Fn*` bounds to bare `fn` pointers. Closure parameters go
  last; don't take more than one.
- Keep parameter order consistent across a crate: call-specific first, ubiquitous
  context (loggers, allocators) last.
- Reach for a macro only when functions, generics, and traits cannot do the job. Prefer
  `macro_rules!` to proc macros, make macro input look like the output it generates, and
  never let a macro change a type's kind or a function's signature.

## Errors and panics

Pick the mechanism by contract:

| Situation | Use |
|---|---|
| Absence is normal (`first()`, `checked_add`) | `Option<T>` |
| The caller may need to know what went wrong | `Result<T, E>` |
| A bug or violated invariant inside your code | `panic!` / `assert!` / `expect("why")` |

**Panics are not exceptions.** A panic means "stop now". Never use one to report bad
input, never rely on `catch_unwind` for control flow (it does nothing under
`panic = "abort"` and can leave state inconsistent), and never catch a panic and continue
inside a library. Where a panicking convenience is justified, pair it with a fallible API
(`v[i]` / `v.get(i)`, `new` / `try_new`) and document it under `# Panics`.

**Every intentional panic carries a message with the relevant values:**
`assert!(buf.len() >= HEADER, "buffer too small: {} bytes", buf.len())`,
`expect("config is loaded before workers start")`. Prefer `expect("reason")` to
`unwrap()`. Don't restate the condition as the message.

**Pattern-match instead of check-then-unwrap:** `if let Some(v) = opt { .. }` or
`let Some(v) = opt else { return .. };`, never `if opt.is_some() { opt.unwrap() }`.

**Lock poisoning is fatal:** `.lock().expect("lock poisoned")`. Don't recover with
`into_inner`.

**Library error types** (any `E` in a public `Result`):

- Implement `std::error::Error` (which requires `Debug` + `Display`), be
  `Send + Sync + 'static`, and implement `source()` for wrapped causes. Never use `()`,
  `String`, or `Box<dyn Error>` as a library's public error type.
- `Display` messages are lowercase, concise, and have no trailing punctuation:
  `"invalid header length"`.
- Implement `From<Upstream>` so `?` converts. Use `map_err` only for foreign errors or
  to add context.
- Two sound shapes: an enum with one variant per cause (`thiserror` generates this
  well), or a struct per situation with a private `kind` plus `is_xxx()` and accessor
  methods. Either way, don't make one crate-wide enum that lists every failure mode in
  the crate, and don't expose details callers cannot act on.
- If a fallible function consumes an argument, return it inside the error so the caller
  can retry without cloning (`FromUtf8Error::into_bytes`).
- Never expose `anyhow::Error` in a library's public API.

**Application error handling:** `anyhow` or `eyre` with `.context("opening config")` is
the right tool. Use one app-level error type, not several. `main` may return
`Result<(), anyhow::Error>`.

**Destructors never fail, panic, or block.** Provide `close(self) -> Result<()>` for
fallible teardown and let `Drop` do best-effort cleanup.

**Document failure modes:** `# Errors` for any `Result`, `# Panics` for any reachable
panic, `# Safety` for every `unsafe fn`.

## Refactoring someone else's code

- Fix every smell the request is about, not just the cheap ones: clones that only
  satisfy the borrow checker, `&String` / `&Vec<T>` parameters, `unwrap` on fallible
  paths, `Rc<RefCell<_>>` in signatures, `get_` getters, `bool` parameters, `+` string
  concatenation, `#![deny(warnings)]`, error types without `Error`, nondeterministic
  `HashMap` iteration in output.
- Keep public behavior identical unless changing it is the point: the same operations,
  the same success and failure semantics, the same output bytes. Turning a panic into an
  `Err` is the change callers want. Dropping an error variant, removing a derive, or
  changing what a constructor takes is not; if a signature must change, show the before
  and after in the change list and say why.
- Preserve quirks you don't understand and flag them, rather than silently "fixing" them.
- When the module has no tests, pin the current behavior with a few before you touch it.

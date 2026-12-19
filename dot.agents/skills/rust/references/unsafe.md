# Unsafe and FFI

`unsafe` is a promise you keep on behalf of every caller. Write it only for
one of three reasons: a novel abstraction safe code can't express, a
benchmarked performance need, or FFI and platform calls. Reach for std and
well-reviewed crates first - they already contain the audited `unsafe`.

## Rules

- Every `unsafe` block or impl gets a `// SAFETY:` comment stating why the
  invariants hold. Every `unsafe fn` gets a `# Safety` doc section listing
  exactly what the caller must uphold.
- Keep `unsafe` in the smallest scope that can uphold the invariant - mark
  only the operation that needs it, not the surrounding safe code - and wrap
  it in a safe API. The module boundary is the soundness boundary.
- A safe function that can cause undefined behavior through any sequence of
  safe calls is unsound, and unsound code is never acceptable.
- Mark a function `unsafe` only when misuse can cause UB, not because it is
  "dangerous": `delete_database()` is a safe function.
- Enable `unsafe_op_in_unsafe_fn` (the 2024 edition lint) so `unsafe fn`
  bodies still require explicit blocks.
- No `transmute` to cast enums or to dodge lifetimes. No `unsafe impl
  Send`/`Sync` to silence the compiler; when it is genuinely needed, document
  the invariants that make it sound.
- Use `MaybeUninit<T>` for uninitialized memory. Never `mem::uninitialized()`
  or `mem::zeroed()` for types with validity invariants.
- Rust 2024: `unsafe extern { }` blocks with each item annotated `safe` or
  `unsafe`; `#[unsafe(no_mangle)]`, `#[unsafe(export_name = "...")]`,
  `#[unsafe(link_section = "...")]` instead of the bare attributes.
- Test unsafe code under Miri and with adversarial inputs.

## FFI

- `#[repr(C)]` on shared structs, sized integer types (`u32` not `usize` on
  the ABI unless it is a size), `CString` / `CStr` for strings.
- Allocate and free on the same side of the boundary.
- Wrap C-owned pointers in an RAII type whose `Drop` frees them; check for
  null and return `Result` instead of dereferencing blindly.
- Stop panics at the boundary with `catch_unwind` (unwinding across FFI is UB
  unless the target explicitly supports it).
- Generate bindings with `bindgen` in a `foo-sys` crate; keep business logic
  in a safe core crate.
- Threading: a C callback may run on any thread - don't capture non-`Send`
  state, and document the threading contract.

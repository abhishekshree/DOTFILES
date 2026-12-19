# Performance

Design for usability first; optimize only after measuring. Most "optimizations"
without a profile are noise or regressions.

## Measure first

- Benchmark with `criterion` or `divan` and `std::hint::black_box`; profile with
  `perf` / flamegraph under a realistic workload.
- Optimize the measured hot spot, re-benchmark after each change, keep the
  change only if the benchmark improves. A micro-benchmark that doesn't
  resemble the real workload proves nothing.

## Common wins, in order

- **Algorithmic first:** better data structure or fewer passes beats any
  micro-tuning. `HashMap` -> `BTreeMap` only when ordering is needed; avoid
  quadratic scans.
- **Avoid needless allocation:** `Vec::with_capacity` for known sizes,
  `collect` over push loops, reuse buffers in hot APIs
  (`fn read_into(&mut self, buf: &mut Vec<u8>)`), `drain`/`extend` to reuse
  allocations, `mem::take` instead of clone.
- **Write into buffers:** `write!` into a reused `String` instead of `format!`
  in loops; `&'static str` where text is fixed.
- **Entry API** for map insert-or-update; `extend` for batch inserts.
- **I/O buffering:** `BufReader`/`BufWriter` for many small reads/writes.
- **Zero-copy:** borrow `&str` / `&[u8]` and use `Bytes` instead of copying.
- **Compact long-lived data:** `Box<[T]>`, `Box<str>`, `Arc<str>` for immutable
  sequences; `shrink_to_fit` on collections built by pushing that live long.
- **Box large enum variants** so the enum's size doesn't pay for the biggest
  variant.
- **Faster hashers** (`foldhash`, `FxHash`, `ahash`) only for trusted keys -
  never where hash flooding is a threat.
- **Allocator:** `mimalloc` / `jemalloc` as `#[global_allocator]` for
  allocation-heavy applications; keep it only if benchmarks improve.
- **Release profile:** tune `opt-level`, `lto`, `codegen-units` in
  `Cargo.toml` when the workload justifies it, and measure the result.

## Don't

- Reach for `SmallVec`, `ArrayVec`, arenas, or compact strings before a profile
  shows the allocation matters.
- Clone to dodge borrows in a hot path (see `design.md` for the ordered fixes).
- Trade clarity for speed in code that isn't hot.
- Add a dependency for a few lines you can write.

Prefer `iter()`/adapters over indexed loops; keep iterators lazy and collect
once.

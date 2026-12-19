# Async and concurrency

## Async fundamentals

- Write `async fn` rather than `fn -> impl Future`, except in traits or when
  setup must run outside the async block for a hot path.
- Futures returned by public types should be `Send` (and usually `Sync`). Pin
  it with a compile-time check so a refactor can't silently regress it:

  ```rust
  const _: () = {
      const fn assert_send<T: Send>() {}
      assert_send::<MyClient>();
  };
  ```

  Holding an `Rc` or a `RefCell` borrow across `.await` makes the future
  `!Send`.
- Long CPU-bound work inside async must yield (`tokio::task::yield_now().await`
  every tens of microseconds) or move to `spawn_blocking`.
- Library code doesn't spawn raw threads or assume a runtime: take an
  executor, a spawn function, or `impl AsyncRead` / `impl Read` from the
  caller.
- Prefer structured concurrency: `join!` / `try_join!` for independent
  futures, `JoinSet` for dynamic sets, and keep `tokio::spawn` for detached
  work you truly own.
- Cancellation: `select!` drops the losing future at an await point. Write
  futures that are cancellation-safe (idempotent, no partial state left
  behind) and document where it isn't.

## Locks

- Prefer message passing (channels) to shared state; `mpsc` for fan-in,
  `oneshot` for replies, bounded channels for backpressure.
- When sharing is necessary: keep data with linked invariants under one lock,
  keep lock scopes to a few lines, never call user closures while holding a
  lock, never return a `MutexGuard` from a public method, and never hold a
  guard across `.await`.
- `std::sync::Mutex` for short critical sections in async code;
  `tokio::sync::Mutex` only when you must hold across an await (and then
  re-check the design). `RwLock` when reads dominate writes.
- Lock poisoning is fatal: `.lock().expect("lock poisoned")`, don't recover
  with `into_inner`.

## Threads

- Concurrency is structure, parallelism is execution, threads are an OS
  resource - choose by workload, don't default to `thread::spawn`.
- `std::thread::scope` for parallelism that borrows stack data; `JoinHandle`
  + `join()` for structured parallelism.
- Atomics for flags and counters; keep a `Mutex` for anything with more than
  one word of invariant.
- Don't share `&mut` across threads by hand - let the borrow checker and
  `Send`/`Sync` decide; if you need `unsafe impl`, see `unsafe.md`.

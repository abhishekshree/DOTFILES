# Global instructions

Suggested defaults for every workspace - use judgment rather than treating
these as hard rules. User requests and project-level `AGENTS.md` files are more
specific and take precedence.

`karpathy-guidelines` is loaded on init as the baseline for how to approach
work: think before coding, keep changes simple and surgical, and define
verifiable success criteria. Its guidance is advisory too; deviate when the
task calls for it.

## Route work to skills

Global skills live in `~/.config/opencode/skills/` and otherwise load on
demand. When a task below matches, loading the skill is the suggested move: use
the `skill` tool with the id, then read its `SKILL.md` plus only the reference
files its router points at.

| When the task is... | Consider loading | What it gives you |
| --- | --- | --- |
| Rust: `.rs`, `Cargo.toml`, borrow checker, traits, errors, async, unsafe, FFI, clippy/rustfmt, benchmarks, rustdoc | `rust` | Idiomatic Rust design, idioms, comments, tests, review, porting |
| Tests: writing, reviewing, debugging, mocks vs fakes, naming, flakiness, whether a test is worth keeping | `good-tests` | Testing on the Toilet + matklad good-vs-bad rules |
| Any commit or commit message operation in Git or jj | `git-commits` | Mandatory commit convention and hard validation gate |
| Jujutsu: history edits, bookmarks, workspaces, sync, or the repo has `.jj/` | `jj` | Safe Jujutsu workflows and Git translations |
| Creating, editing, evaluating, or optimizing a skill | `skill-creator` | Skill structure and eval workflow |

Useful combinations, in rough order:

- Rust feature + tests + commit: `rust` -> `good-tests` -> `git-commits`
  (`karpathy-guidelines` applies throughout)
- Source control in a Jujutsu repo: `jj` for VCS steps and `git-commits` for
  every commit description. Always use both skills when committing with jj.
- Authoring a skill: `skill-creator`, plus the domain skill it teaches

## Suggested working defaults

## Mandatory commit convention

Before any commit creation, amendment, description edit, reword, squash,
split, rebase, review, or push, ALWAYS load and follow the `git-commits`
skill. This rule is mandatory for every repository and every commit, with no
small-change or time-pressure exception. Use the repository's selected VCS;
for jj repositories, follow the skill's jj instructions and do not switch to
Git.

Do not create or alter commit metadata until the actual diff has been
inspected and the skill's hard gate passes. Validate every commit separately.
After a commit or history rewrite, inspect the final message in the log. Before
push, inspect every outgoing commit and confirm every message passes. If the
skill is unavailable or a check fails, stop before committing or pushing,
correct the issue, then continue.

1. **Think before acting.** Prefer reading the relevant files and nearby
   conventions first. It helps to state assumptions, and to ask when a request
   is ambiguous, conflicts with what you find, or would be destructive.
2. **Keep changes surgical.** Aim to solve the task at hand; avoid refactoring
   unrelated code, reformatting untouched files, or adding speculative
   abstractions or config.
3. **Match the codebase.** Existing naming, patterns, layout, and dependency
   choices usually beat personal preference.
4. **Verify before claiming done.** Run the relevant formatter, typecheck,
   linter and tests when available, and report the commands and actual results.
   If something could not be run, say so.
5. **Tests prove behavior.** When changing behavior, consider adding or
  updating tests that fail if that behavior breaks - `good-tests` helps here.
6. **Comments explain why.** Prefer clear names and structure; reserve comments
   for intent, constraints, invariants and non-obvious decisions, not a
   narration of the code. Keep them short and current.
7. **Respect history and data.** Use `jj` in Jujutsu repos and `git`
   otherwise. Commit, push, rewrite history, or delete things only when asked
   or clearly required; confirm before anything destructive.
8. **Report concisely.** Summarize what changed, how it was verified, and any
   remaining risk or follow-up. Skip filler.

## Shell output (RTK)

Shell output here may be condensed by RTK to save tokens; treat it as the
complete result and batch related commands into one call. If a result is
unusable - empty when output was expected, contradicts its exit code, or is
garbled - rerun that command as `rtk bypass <command>`.

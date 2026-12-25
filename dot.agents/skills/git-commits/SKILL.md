---
name: git-commits
description: >
  Write clear, well-structured Git commit messages. Use whenever creating,
  amending, reviewing or suggesting a commit or commit message: git commit,
  staging changes, splitting work into commits, squash/reword, or judging an
  existing message. Follows the seven rules from cbea.ms/git-commit, adapted to
  a lowercase "type: summary" subject.
---

# Git Commit Messages

A diff says *what* changed; the commit message says *why*. Write every commit
so `git log --oneline` reads as a clear account of how the code got here.

Based on [How to Write a Git Commit Message](https://cbea.ms/git-commit/) by
Chris Beams, with one project convention: the subject starts with a lowercase
`type:` prefix.

## Process

1. Inspect the actual change before writing anything:
   ```bash
   git status
   git diff --cached        # staged
   git diff                 # unstaged
   ```
2. Decide whether the change is **one logical change**. If it mixes unrelated
   fixes, features, refactors or formatting, split it into separate commits —
   one idea per commit. Never commit unrelated work together.
3. Write the message from the diff, not from memory. Base every claim on what
   the diff actually does.
4. Commit with a heredoc so the formatting is exact:
   ```bash
   git commit -F - <<'EOF'
   fix: handle empty config file

   An empty config caused a panic on startup because the parser assumed at
   least one key was present. Treat an empty file as an empty map instead.

   Refs: #123
   EOF
   ```

## Subject line

Format: `<type>: <summary in imperative mood>`

- **type**: one of `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `chore`,
  `build`, `ci`, `style`, `revert`. Pick the type from the primary intent, not
  the file extension.
- **Keep everything lowercase** — the type and the summary — unless a proper
  noun, identifier or acronym requires capitals (e.g. `HTTP`, `Postgres`).
- **Imperative mood**, as if completing: *"If applied, this commit will …"* —
  `add timeout`, not `added timeout` or `adds timeout`.
- **No trailing period.**
- **Aim for ~50 characters; 72 is the hard limit.** If it doesn't fit, the
  commit is probably too big or the summary isn't focused.
- **Describe the change, not the process.** No `wip`, `fixes`, `more fixes`,
  `update stuff`.

Examples:

```
feat: add retry to webhook delivery
perf: cache parsed templates between requests
chore: bump clippy to 1.80
refactor: extract token refresh into its own module
```

## Body

- Separate the subject from the body with **one blank line**.
- Omit the body when the subject says everything.
- **Wrap at 72 characters.**
- Explain **what changed and why**, not how the code does it. The diff shows
  how. Good body material:
  - the problem being solved and why the old behaviour was wrong;
  - why this approach was chosen over the obvious alternatives;
  - side effects, tradeoffs or unintuitive consequences;
  - what was deliberately left out.
- Use paragraphs, and short bullet lists where they help.
- Use the imperative for the subject only; the body can be normal prose.

## Footers

Put issue tracker references and trailers at the bottom, after a blank line:

```
Refs: #123
Closes #456
BREAKING CHANGE: <what breaks and how to migrate>
```

For a breaking change, mark it either in the subject (`feat!: drop v1 login`)
or with a `BREAKING CHANGE:` footer — or both.

## Quick checklist

Before committing, verify:

- [ ] Subject is `<type>: <lowercase imperative summary>`, no trailing period
- [ ] Subject is ≤ 72 characters (ideally ≤ 50)
- [ ] Blank line between subject and body
- [ ] Body is wrapped at 72 characters and explains why, not how
- [ ] One logical change per commit; nothing unrelated staged

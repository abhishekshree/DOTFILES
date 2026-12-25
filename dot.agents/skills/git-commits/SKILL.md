---
name: git-commits
description: >
  Mandatory commit convention for every Git and Jujutsu commit. Use before
  creating, amending, describing, rewording, splitting, squashing, rebasing,
  reviewing, or suggesting any commit or commit message. Never create or alter
  commit metadata without following this skill.
---

# Git Commit Messages

ALWAYS follow this skill for every commit and every commit message operation.
There are no exceptions for small changes, routine maintenance, generated
changes, urgency, a user-provided draft, or prior knowledge of the rules. The
same convention applies to Git and Jujutsu. Do not create, amend, describe,
reword, squash, or rewrite a commit until its message passes the hard gate
below. Every commit in a multi-commit change must pass independently.

A diff says what changed; the commit message says why. Write every message so
`git log --oneline` or `jj log` reads as a clear account of how the code got
here.

Based on [How to Write a Git Commit Message](https://cbea.ms/git-commit/) by
Chris Beams, with one project convention: the subject starts with a lowercase
`type:` prefix.

## Mandatory process

1. Read this skill before touching commit metadata. If the skill cannot be
   loaded, stop before committing and report that it is unavailable.
2. Inspect the actual change and repository state. Use `git status` and the
   staged and unstaged diffs for Git. Use `jj status` and `jj diff` for jj.
   Inspect all affected commits before rewriting history.
3. Decide whether each change is one logical change. Split unrelated work
   into separate commits. Do not include unrelated staged files.
4. Draft each message from its diff. State the reason and user-visible effect,
   not a summary of the work process.
5. Apply every item in the hard gate below to every message. Fix failures
   before creating or changing the commit.
6. After committing or rewriting, inspect the resulting messages in `git log`
   or `jj log`. Before pushing, inspect the exact commits that will be pushed
   and confirm each message passes the same gate.

## Subject line

Format: `<type>: <imperative summary>`

- Use one of: `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `chore`,
  `build`, `ci`, `style`, `revert`.
- Use lowercase for the type and summary. Capitalize only proper nouns,
  identifiers, and acronyms when required.
- Use imperative mood, as if completing: `add timeout`, not `added timeout`
  or `adds timeout`.
- Do not end the subject with a period.
- Keep the subject at 50 characters when practical. The hard maximum is 72
  characters.
- Describe the change, not the process. Do not write `wip`, `fixes`,
  `more fixes`, or `update stuff`.

Examples:

```
feat: add retry to webhook delivery
perf: cache parsed templates between requests
chore: bump clippy to 1.80
refactor: extract token refresh into its own module
```

## Body

- Put one blank line between the subject and body.
- Omit the body when the subject says everything.
- Wrap body lines at 72 characters.
- Explain why the change is needed and any important tradeoffs. The diff
  already shows how the implementation works.
- Use normal prose or short bullets. The body does not need imperative mood.

## Footers

Put issue references and trailers at the bottom, after a blank line:

```
Refs: #123
Closes #456
BREAKING CHANGE: explain what breaks and how to migrate
```

Mark breaking changes in the subject with `!`, in a `BREAKING CHANGE:` footer,
or both.

## Git and Jujutsu commands

For Git, pass the complete message through a quoted heredoc so blank lines
and wrapping are preserved:

```bash
git commit -F - <<'EOF'
fix: handle empty config file

An empty config caused a startup panic because the parser expected at least
one key. Treat an empty file as an empty map instead.
EOF
```

In a Jujutsu repository, keep using jj. Inspect with `jj status` and `jj diff`,
then set the complete description with `jj describe -m` or `jj describe
--stdin`. Jj records the working-copy commit automatically. Use `jj new` only
when the workflow needs a new empty working-copy commit. Do not switch to Git
just to write or validate a message. After an edit or history rewrite, inspect
the affected revisions with `jj log` and validate every description again.

## Hard gate

Do not create, alter, or push a commit unless all applicable checks pass:

- [ ] The actual diff was inspected and the message accurately describes it.
- [ ] The subject uses an allowed lowercase `type:` prefix.
- [ ] The summary is imperative and begins in lowercase, except required
      proper nouns, identifiers, and acronyms.
- [ ] The subject has no trailing period and is at most 72 characters.
- [ ] The change is one logical unit; unrelated changes are split out.
- [ ] If a body exists, one blank line separates it from the subject and each
      body line is at most 72 characters.
- [ ] The body explains why or important tradeoffs instead of narrating the
      implementation.
- [ ] After commit or rewrite, the final message was inspected in the log.
- [ ] Before push, every outgoing commit message was inspected and passes all
      applicable checks.

If any check fails, correct the message or split the change before proceeding.
Never waive the gate silently.

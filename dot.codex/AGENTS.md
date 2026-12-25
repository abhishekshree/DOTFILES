@RTK.md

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

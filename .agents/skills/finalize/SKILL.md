---
name: finalize
description: The steps for finalizing a PanPhy Labs change (commit, push, open a pull request, wait for its checks, merge, return to main and clean up). Use when asked to finalize, ship, or "commit, push, merge and cleanup".
---

# Finalizing a change

Carry the change all the way to `main` in one go. Stop only for a check that fails and cannot be fixed.

1. Review the final diff once, deleted lines included, and run only the checks the change still needs (skill `verify`). Finalizing alone needs no new test or browser pass.
2. Commit on the task's `claude/` or `codex/` branch and push. Commit messages and the pull request description never link to an agent session.
3. Open a pull request. `.github/workflows/checks.yml` runs on it.
4. Wait for the run to finish, once, without fetching logs again and again or rerunning checks that passed: `gh pr checks <number> --watch`. `main` has no required checks, so `gh pr merge --auto` merges at once, before the run ends; never use it. Never pipe the watch command into another one either, because the pipe hides a failed check.
5. When the checks are green, squash-merge: `gh pr merge <number> --squash`. Merge without another review or test cycle unless files changed, a check failed or a concrete concern remains.
6. Return to an up-to-date `main`. After a change that touched hundreds of files (rebuilt PDFs), move it with `git fetch; git branch -f main origin/main; git checkout main` once the branch's tree equals `origin/main`, because Dropbox can interrupt a large checkout and leave empty files.
7. Delete only the task's local branch and its temporary worktrees in `.tmp/`; GitHub deletes the remote branch.

Do not wait for the Pages deployment or repeat browser checks unless asked or investigating a deployment problem.

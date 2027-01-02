---
name: ship-branch
description: Ship a feature branch to GitHub (push, structured Issue, Project #2 item, and ready PR with Closes) and finalize it once ready (verify Quality gate and resolved review threads, squash merge, delete local and remote branches, pull main, and confirm Project #2 Done status). Use when the user says a branch/task is ready to integrate, open issue and PR, or finish/finalize/merge the PR and thread.
---

# Ship Branch

Orchestrates the repository's GitHub delivery lifecycle on `jairoduarteribeiro/finance-manager` and Project `#2` (*Finance Manager*, `https://github.com/users/jairoduarteribeiro/projects/2`).

Follow `github-issues` for Issue structure/templates and `pr-writer` for PR titles/descriptions, with the repository-specific overrides below.

## Repository Conventions (Override Defaults)

- **Language & Vocabulary**: Write Issue and PR titles and bodies in **English**, using canonical domain terms from `GLOSSARY.md`.
- **Issue Type + Labels (both required)**: Override `github-issues`'s preference to omit labels when `type` is set. Set **both** the Issue `type` (`Feature`, `Bug`, or `Task`) via `gh api` **and** matching repository `labels` (discover with `gh label list`), and replicate the same `labels` on the PR.
- **Ready PR by default**: Override `pr-writer`'s `--draft` default. Open PRs ready for review (omit `--draft`) unless the user explicitly asks for a draft.
- **PR body + closing link**: Use `pr-writer`'s concise reviewer-facing style (no boilerplate `## Summary` / `## Test Plan` or routine validation dumps unless relevant to risk/evidence) and end with `Closes #<issue-number>`.
- **Single Project Item**: In GitHub Projects V2, adding the Issue to Project `#2` creates the board item directly. Do **not** create a separate Draft Item.
- **Assignee precedence**:
  1. Explicit GitHub handle given in the prompt (or existing requester/issue assignee);
  2. Authenticated `gh` user (`gh api user --jq '.login'`);
  3. Fallback to repository owner (`gh repo view --json owner --jq '.owner.login'` → `jairoduarteribeiro`) if unavailable or not assignable.
- **Host execution**: Run `git` and `gh` directly on the host (never inside the devcontainer).

---

## Phase 1: Open / Ship (Branch Ready to Integrate)

Execute end-to-end in one pass once the user signals the branch is ready to integrate.

### 1. Validate Git State

```bash
branch=$(git branch --show-current)
git status --porcelain
```

- Stop and ask if `$branch` is `main` (never ship directly from `main`).
- Stop and ask if `git status --porcelain` is non-empty (do not silently auto-commit or discard changes).

### 2. Push Branch and Inspect Full Diff

```bash
git push -u origin "$branch"
git log origin/main..HEAD --oneline
git diff origin/main...HEAD --stat
```

Inspect the full branch diff (and commit messages) before drafting the Issue and PR.

### 3. Create or Reuse the Issue

Check whether an open Issue already exists for this task/branch (`gh issue list --state open`).

- **If an open Issue already exists**: reuse and update it via `gh api repos/jairoduarteribeiro/finance-manager/issues/<n> -X PATCH` so it accurately reflects everything delivered.
- **Otherwise**: write the Markdown body to `/tmp/issue-body.md` using the matching template in `.agents/skills/github-issues/references/templates.md` (describing everything implemented and acceptance criteria), then create the Issue via `gh api` (required to set `type`):

```bash
owner=$(gh repo view --json owner --jq '.owner.login')
assignee=$(gh api user --jq '.login' 2>/dev/null || printf '%s' "$owner")

gh api repos/jairoduarteribeiro/finance-manager/issues \
  -X POST \
  -f title="<Specific English title>" \
  -f type="<Feature|Bug|Task>" \
  -f 'labels[]=<label1>' \
  -f 'assignees[]='"$assignee" \
  -F body=@/tmp/issue-body.md \
  --jq '{number, html_url}'
```

Repeat `-f 'labels[]=...'` (quoted for zsh) for each applicable label. If assignment fails for `$assignee`, retry with `$owner`.

### 4. Link Issue to Project `#2` (`Status = In Progress`)

Add the Issue to Project `#2` (idempotent if already present) and set `Status` to `In Progress`:

```bash
project_id=$(gh project view 2 --owner jairoduarteribeiro --format json --jq '.id')
item_id=$(gh project item-add 2 --owner jairoduarteribeiro --url "<issue-url>" --format json --jq '.id')
status_field_id=$(gh project field-list 2 --owner jairoduarteribeiro --format json --jq '.fields[] | select(.name == "Status") | .id')
in_progress_id=$(gh project field-list 2 --owner jairoduarteribeiro --format json --jq '.fields[] | select(.name == "Status") | .options[] | select(.name == "In Progress") | .id')

gh project item-edit \
  --project-id "$project_id" \
  --id "$item_id" \
  --field-id "$status_field_id" \
  --single-select-option-id "$in_progress_id"
```

### 5. Create or Update the PR

Write the PR body to `/tmp/pr-body.md` following `pr-writer`, ending with `Closes #<issue-number>`.

Check if an open PR already exists for the branch (`gh pr view --json number,url`).

- **If no PR exists**:

```bash
gh pr create \
  --title "<type>(<scope>): <subject>" \
  --body-file /tmp/pr-body.md \
  --label "<label1>" \
  --assignee "$assignee"
```

- **If an open PR already exists**: refresh title, body (preserving `Closes #<issue-number>`), labels, and assignee with `gh pr edit`.

Report the Issue URL, Project `#2` status (`In Progress`), and PR URL.

---

## Phase 2: Finish / Merge (Finalize PR and Thread)

Execute only when the user explicitly asks to finalize/merge the PR and close out the branch. **Never** use `--admin` and **never** auto-resolve review threads.

### 1. Validate Local Git State

```bash
branch=$(git branch --show-current)
git status --porcelain
git rev-list --count "@{u}..HEAD"
```

Abort and report if:
- `$branch` is `main`;
- Working tree has uncommitted changes;
- There are unpushed local commits (`ahead > 0`).

### 2. Verify All Merge Preconditions on GitHub

Query the PR's status, checks, mergeability, closing issues, and review threads:

```bash
pr_number=$(gh pr view --json number --jq '.number')

gh api graphql -f owner='jairoduarteribeiro' -f repo='finance-manager' -F number="$pr_number" -f query='
query($owner: String!, $repo: String!, $number: Int!) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) {
      state
      isDraft
      mergeable
      mergeStateStatus
      headRefName
      closingIssuesReferences(first: 10) {
        nodes { number url state }
      }
      reviewThreads(first: 100) {
        nodes { isResolved isOutdated path }
      }
      commits(last: 1) {
        nodes {
          commit {
            statusCheckRollup {
              state
              contexts(first: 50) {
                nodes {
                  ... on CheckRun { name status conclusion }
                  ... on StatusContext { context state }
                }
              }
            }
          }
        }
      }
    }
  }
}'
```

**Abort without merging** and report every blocker if any check fails:
- `state` is not `OPEN`, or `isDraft` is `true`;
- `mergeable` is not `MERGEABLE` or `mergeStateStatus` is not `CLEAN` (e.g., `BEHIND`, `DIRTY`, `BLOCKED`, `UNSTABLE`);
- `Quality gate` is missing, still running, or not `SUCCESS`, or any other check run failed/is pending;
- Any review thread has `isResolved == false`.

### 3. Squash Merge and Clean Up Branches

```bash
gh pr merge "$pr_number" --squash --delete-branch
```

Confirm the PR state is `MERGED` (`gh pr view "$pr_number" --json state --jq '.state'`), then ensure local and remote cleanup and an up-to-date `main`:

```bash
git switch main
git pull --ff-only origin main
git branch -D "$branch" 2>/dev/null || true
git push origin --delete "$branch" 2>/dev/null || true
git fetch --prune origin
```

(`git branch -D` is only used **after** confirming PR state is `MERGED`, because squash merges rewrite the commit SHA so `git branch -d` rejects the branch as unmerged.)

### 4. Confirm Project `#2` Item Is `Done`

For each closed/linked issue from `closingIssuesReferences`, verify its Project `#2` `Status` is `Done`; if it is still `In Progress` (or not `Done`), update it via `gh project item-edit`:

```bash
project_id=$(gh project view 2 --owner jairoduarteribeiro --format json --jq '.id')
status_field_id=$(gh project field-list 2 --owner jairoduarteribeiro --format json --jq '.fields[] | select(.name == "Status") | .id')
done_id=$(gh project field-list 2 --owner jairoduarteribeiro --format json --jq '.fields[] | select(.name == "Status") | .options[] | select(.name == "Done") | .id')
item_id=$(gh project item-list 2 --owner jairoduarteribeiro --limit 100 --format json --jq '.items[] | select(.content.number == <issue-number>) | .id')

gh project item-edit \
  --project-id "$project_id" \
  --id "$item_id" \
  --field-id "$status_field_id" \
  --single-select-option-id "$done_id"
```

Report the merged PR URL, closed Issue number, Project `#2` status (`Done`), deleted local/remote branch, and `main` HEAD SHA.

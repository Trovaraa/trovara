# Updating shared npm packages

[Dependency automation](dependency-automation.md) can propose and merge eligible stable updates when enabled. The sync workflow only opens PRs. The separate coordinator verifies each project and merges qualified PRs. Follow the manual procedure below for changes that require review or when automation is paused.

Edit [shared-npm.json](../shared-npm.json) once in the Marketing checkout. Use the reviewed stable version with the existing prefix. For example, `^3.5.47` declares a compatible range and locks 3.5.47. An exact pin such as `14.0.8` stays exact. Keep app-specific packages, Node versions, build steps and security controls in their own repositories.

## Open coordinated pull requests

1. Change only `shared-npm.json` in a Marketing pull request. The shared check validates the proposal and checks the current install against the last approved version. Review and merge the catalog PR first.
2. The [sync workflow](https://github.com/Trovaraa/trovara/actions/workflows/shared-npm-sync.yml) runs on the push to `main`. It reads each project's default branch, resolves lockfiles without running install scripts and prepares all three sets of changes before opening any PRs. Each project records the applied catalog commit in `.github/shared-npm.sha`. Projects that already match the new pin and catalog are skipped.
3. Review the `automation/shared-npm-<catalog commit>` PRs in Marketing, Shop and OS. Check lockfile changes and each project's CI before merging. A project that doesn't use a changed package may only need a pin update. Each merge follows that project's release process. The sync has no merge, approval or deployment step.

Finish one batch before proposing the next. Dependency PRs with stale pins fail the shared check. If a newer catalog supersedes an unmerged batch, close the stale PRs and use the newer batch. A failed publication can leave some PRs open. Rerun from the Actions page on `main`. The manual run defaults to a read-only preview. Uncheck **Preview** to publish. The workflow skips existing open PRs, refuses closed proposals and never overwrites branches. A matching branch left by a partial run can resume if its single commit has the expected parent, message and exact tree. Investigate collisions or a changed base before retrying. After declining a PR, submit a corrected catalog through review.

The GitHub App needs Contents and Pull requests read/write on just these three repositories. Store its client ID in `SHARED_NPM_APP_CLIENT_ID` and private key in the `SHARED_NPM_APP_PRIVATE_KEY` secret in Marketing's `shared-npm-sync` environment, restricted to the `main` branch. The workflow issues a short-lived installation token. No personal token, workflow write access or organization-wide repository access is needed. The public workflow log omits private repo file data and PR links. For private resolution failures, reproduce locally using the commands below.

## Local troubleshooting

Use a supported Node 24 installation and npm 11. Start on review branches with clean manifests and lockfiles. Run these commands from Marketing, substituting the paths to your other checkouts.

```sh
# After editing shared-npm.json
git add shared-npm.json
git commit -m "Update shared npm versions"
npm run deps:sync -- ../trovara-shop ../trovara-os
npm run deps:check -- . ../trovara-shop ../trovara-os
```

Local sync includes Marketing automatically. It updates existing direct dependencies in their original sections, including workspace manifests, and refreshes the corresponding lockfiles and data pins. This local command does not push, open PRs or deploy. If one checkout already has a newer direct version, reconcile that version in the catalog first. A failed resolution stops the run before it writes to any checkout.

Review each diff, especially any transitive changes. Run `npm ci`, lint, tests, type checking and builds in each checkout. For manual recovery, use the actual approved catalog commit on Marketing main and avoid duplicating existing PRs.

## How CI checks versions

Shop and OS pin the executable reusable workflow to a reviewed commit. Upgrade that workflow separately when checker code changes. The checker reads the latest approved catalog from Marketing main as JSON and requires a matching data pin in the caller. It runs on dependency PRs or by manual dispatch with read-only permissions. It receives no cross-repository write secret.

Dependabot continues to propose updates in each repository, including GitHub Actions. For a shared package, review the proposal and update the catalog. For an app-specific package, use that repository’s normal PR. Add new shared packages to the catalog when a second app adopts them. The check compares both the declared range and the installed version, including nested workspace installations.

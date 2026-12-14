# Updating shared npm packages

Edit [shared-npm.json](../shared-npm.json) once in the Marketing checkout. Use the reviewed stable version with the existing prefix. For example, `^3.5.47` declares a compatible range and locks 3.5.47. An exact pin such as `14.0.8` stays exact. Keep app-specific packages, Node versions, build steps and security controls in their own repositories.

## One update across three checkouts

Use a supported Node 24 installation and npm 11. Start on review branches with clean manifests and lockfiles. Run these commands from Marketing, substituting the paths to your other checkouts.

```sh
# After editing shared-npm.json
git add shared-npm.json
git commit -m "Update shared npm versions"
npm run deps:sync -- ../trovara-shop ../trovara-os
npm run deps:check -- . ../trovara-shop ../trovara-os
```

The catalog commit gives the other repositories an immutable workflow reference. Sync includes Marketing automatically. It updates existing direct dependencies in their original sections, including workspace manifests, and refreshes the corresponding lockfiles with install scripts disabled in temporary directories. It also updates the caller workflow pins. It never adds unused dependencies, pushes branches, opens PRs or deploys. If one checkout already has a newer direct version, reconcile that version in the catalog first. A failed resolution stops the run before it writes to any checkout.

Review each diff, especially any transitive changes. Run `npm ci`, lint, tests, type checking and builds in each checkout. Commit the resulting changes and push Marketing first so the other PRs can find the pinned revision. Keep the referenced commit reachable when merging, for example by using a merge commit. Each repository retains its own review, checks and deployment.

## How CI checks versions

The shared workflow reads the caller’s manifests and lockfile, then reads the catalog and checker from the same commit as the workflow. It runs on dependency PRs or by manual dispatch with read-only permissions. It receives no cross-repository write secret. Each caller checks its pinned catalog, so a change to Marketing alone cannot update or run code in another repository.

Dependabot continues to propose updates in each repository, including GitHub Actions. For a shared package, review the proposal, update the catalog, and sync all affected checkouts. For an app-specific package, use that repository’s normal PR. Add new shared packages to the catalog when a second app adopts them. The check compares both the declared range and the installed version, including nested workspace installations.

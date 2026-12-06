# GitHub Release Automation Setup

This project includes an automated GitHub Actions workflow that creates releases when code is pushed from `dev` to `master`.

## How It Works

1. **Push to `dev` branch**: Make your changes and push them to the `dev` branch
2. **Merge to `master`**: Create a pull request from `dev` to `master` and merge it
3. **Automatic Release**: GitHub Actions will automatically:
   - Read the version number from [`manifest.json`](./manifest.json)
   - Create a new release with tag format `vX.Y.Z` (e.g., `v1.0.1`)
   - Generate a release description with installation instructions

## Setup Instructions

### 1. Initialize Git Repository (if not already done)

```bash
cd video-overlay-extension
git init
git add .
git commit -m "Initial commit"
```

### 2. Create Branches

```bash
# Create dev branch from master
git checkout -b dev
git push origin dev

# Make your changes and push to dev
git add .
git commit -m "Your changes here"
git push origin dev
```

### 3. Merge to Master (Triggers Release)

Create a pull request on GitHub:
- Source branch: `dev`
- Target branch: `master`

When you merge the PR, GitHub Actions will automatically create a release!

## Workflow Details

The workflow (`release.yml`) does the following:

1. **Checks out your code** from the repository
2. **Extracts version number** from [`manifest.json`](./manifest.json)
3. **Creates a release** with:
   - Tag name: `v{version}` (e.g., `v1.0.1`)
   - Release title: "Release v{version}"
   - Body text with installation instructions and feature summary

## Important Notes

- The workflow only triggers when pushing to the **`dev`** branch
- Merging from `dev` to `master` will trigger the release creation
- Make sure your version number in [`manifest.json`](./manifest.json) is updated before merging
- GitHub Actions requires a valid `GITHUB_TOKEN` (automatically provided by the workflow)

## Updating Version Numbers

Before each release, update the version in [`manifest.json`](./manifest.json):

```json
{
  "version": "1.0.2",  // Update this number before merging to master
  ...
}
```

## Optional: Custom Release Notes

To include custom release notes, you can modify the workflow file or add a `CHANGELOG.md` file that gets automatically included in releases.

---

For more information about GitHub Actions, see the [GitHub Actions documentation](https://docs.github.com/actions).
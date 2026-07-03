---
description: Ensure every new feature is written in a separate branch and merged only on explicit user request.
---

1. Before starting any new development or modification, check the current branch using `git branch --show-current`.
2. If currently on a main branch (e.g., `master` or `main`):
    - Ask the user for a descriptive name for the new feature or improvement.
    - Create and switch to a new branch using `git checkout -b feature/[name]`.
3. All code modifications, new files, and commits MUST take place on this feature branch only.
4. Provide regular updates and verify the changes on the feature branch.
5. Once the feature is fully implemented and tested:
    - Inform the user that the feature is ready and show the results (e.g., screenshots or walkthrough).
    - **Wait** for the user's explicit command to merge (e.g., "Merge it to main").
6. After receiving explicit approval to merge:
    - Switch back to the main branch: `git checkout master` (or `main`).
    - Merge the feature branch: `git merge feature/[name]`.
    - Push the updated main branch to the remote: `git push origin master`.
    - Optionally delete the local feature branch: `git branch -d feature/[name]`.

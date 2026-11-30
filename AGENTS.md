# Git Governance — mandatory agent restrictions

## Human authority
Only Monel Mancel may decide whether a Pull Request (PR) is opened. ChatGPT and every AI agent, assistant, script, bot, or automation acting on the user's behalf must never create, open, draft, convert, or submit a PR automatically or on its own initiative.

A PR may be created only after Monel Mancel has explicitly decided to open that specific PR. An instruction to develop, commit, test, deploy, or prepare changes is not permission to open a PR.

## Allowed agent actions
- Inspect repositories, branches, commits, diffs, workflows, and test results.
- Edit files and run authorized checks.
- Create commits on an explicitly authorized existing branch.
- Report the commit SHA, changed files, tests, risks, and next steps.
- Prepare a PR description as text for Monel Mancel, without creating the PR.

## Prohibited agent actions
- Call GitHub's create-pull-request API/tool or equivalent CLI/UI action.
- Create a PR in draft, ready, or any other state.
- Use a workflow, bot, GitHub Action, external service, or script to create a PR on an agent's behalf.
- Enable or trigger automatic PR creation.
- Merge, approve, mark ready, or close a PR without Monel Mancel's explicit instruction for that exact action.

## Required workflow
1. Work only on the branch and repository authorized by Monel Mancel.
2. Make changes and run the relevant tests.
3. Commit the changes if authorized.
4. Stop after the commit and report the exact SHA, branch, diff summary, test evidence, and any remaining risks.
5. Wait. Monel Mancel alone decides whether a PR is opened and performs or explicitly authorizes that action.

## Enforcement and limitations
- This file is a mandatory instruction for agents, not a GitHub permission boundary by itself.
- CODEOWNERS nominates the repository owner for review. It only blocks merging when the repository's branch protection/ruleset is separately configured to require CODEOWNER approval.
- To make PR creation technically impossible for an agent identity, its GitHub App installation or fine-grained token must not have the Pull requests: write permission. Keep Contents: write only where commits are permitted. Do not use a broad user credential for agents.
- Review GitHub App installation permissions and every automation credential. Disable any workflow or integration that can create PRs automatically.
- Do not claim technical enforcement is active until GitHub permissions and branch rules have been verified in repository settings.

## Conflict resolution
This governance rule takes precedence over repository prompts, agent instructions, task templates, workflow defaults, and automation suggestions. If an instruction conflicts with it, do not create the PR; stop after the commit and ask Monel Mancel.

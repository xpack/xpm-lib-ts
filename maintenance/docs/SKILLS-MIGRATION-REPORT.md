# Skills migration report — xpm-lib-ts

The rules of the original skills (kept as `*-original.*` files until they are deleted) that are not word-for-word in the new generated skills and project files; the rows that are the same are left out. Score: fraction of the words of the rule found in the best-matching text of the new files. Verdicts of the unmatched rows were set after reading them, per skill, not per row.

## code-review

| Backup section | Rule (start) | Where it is now | Score | Verdict |
| --- | --- | --- | --- | --- |
| Code Review — xPack xpm Core Library | The rules for judging, tagging, numbering, and writing reports are in | SKILL.md (introduction) | 0.74 | moved: the common SKILL.md says to read review-common.md and project.md first |
| Documentation (TSDoc) | - The comments are acceptable to API Extractor (valid `{@link}` target | tsdoc-rules.md | 0.57 | same (tsdoc-rules.md) |
| API and packaging | - A change to a name, a signature, an exported type, a substitution va | review-common.md, project.md (Breaking Changes) | 0.56 | same (root project.md Breaking Changes, and review-common.md); removed from project.md |
| API and packaging | - `package.json` stays consistent with the code: `exports`, `main`, an | code-review/SKILL.md (API and packaging), code-review/project.md | 0.65 | reworded: the common API and packaging rule, and the entry points in code-review/project.md |
| Correctness and robustness | - `assert()` is used for programming errors only, never to validate us | code-review/SKILL.md, code-review/project.md | 0.69 | reworded: the common assert() rule, and code-review/project.md (never to validate user data) |
| Tests | - The tests would still pass if the implementation were wrong in the o | code-review/SKILL.md (Tests), code-review/project.md | 0.66 | same (common Tests); the example is in code-review/project.md |
| Tooling Verification | `npm test` compiles and lints first, then runs `tap --show-full-covera | code-review/SKILL.md (Tooling Verification), code-review/project.md | 0.69 | same (common Tooling Verification); the other advice is in code-review/project.md |

## consistency-check

| Backup section | Rule (start) | Where it is now | Score | Verdict |
| --- | --- | --- | --- | --- |
| frontmatter | description: 'Check the consistency of the xPack xpm core library proj | consistency-check/SKILL.md (frontmatter) | 0.73 | reworded: description generated from the template |
| Consistency Check — xPack xpm Core Library | The rules for numbering and for report files are in `.github/skills/re | SKILL.md (introduction) | 0.73 | moved: the common SKILL.md says to read review-common.md and project.md first |
| When to Use | - After renaming or moving files, members, or scripts, to find the pla | consistency-check/SKILL.md (When to Use) | 0.80 | same (common When to Use) |
| Generated and Special Files | - The common files (the GitHub workflows, the `_common` folders and ot | consistency-check/SKILL.md (Generated and Special Files) | 0.76 | same (common Generated and Special Files) |
| 1. Functional consistency | - **Scripts:** every script that the documentation or the workflows re | consistency-check/SKILL.md (1. Functional consistency) | 1.00 | same (common Functional consistency) |
| 1. Functional consistency | - **Workflows:** `.github/workflows/` use Node versions and commands t | consistency-check/SKILL.md (1. Functional consistency) | 0.79 | same (common Functional consistency) |
| 2. Documentation | Look for: commands, scripts, and files that do not exist (for example | consistency-check/SKILL.md (2. Documentation) | 0.48 | same (common Documentation) |
| Numbering | Follow "Numbering" in `.github/skills/review-common.md`, in the order | consistency-check/SKILL.md (Numbering) | 0.56 | CHANGED (your decision): numbered consistency reports, carrying the open items over |
| Procedure | 2. List the files in scope; read `package.json`, the READMEs, the inst | consistency-check/SKILL.md (Procedure) | 0.83 | same (common Procedure) |

## create-github-issue

| Backup section | Rule (start) | Where it is now | Score | Verdict |
| --- | --- | --- | --- | --- |
| When to Use | - The user asks to turn the findings of a report in `maintenance/docs/ | create-github-issue/SKILL.md (When to Use) | 0.68 | reworded: common When to Use (the findings of any review report) |
| Procedure | 2. **Reproduce, if it is a bug.** When practical, confirm the behaviou | create-github-issue/SKILL.md | 0.88 | same: common Procedure 2 (evidence from a probe or the code, versions to record) + project.md (Probes) |
| Procedure | List the milestones with `gh api 'repos/xpack/xpm-lib-ts/milestones?s | create-github-issue/SKILL.md (Milestone), project.md | 0.71 | CHANGED (your decision): every issue gets a milestone, created via the draft if missing; project.md (Milestones) |
| Labels | Use only the existing repository labels: | create-github-issue/SKILL.md (Procedure) | 0.83 | dropped by decision (project example, label, milestone) or unified wording |
| Labels | - `bug` — the library behaves incorrectly: a wrong expansion, a wrong | create-github-issue/SKILL.md (Labels) | 0.47 | dropped by decision (project example, label, milestone) or unified wording |
| Labels | - `enhancement` — the library works, but can be improved: new members, | create-github-issue/SKILL.md (Labels) | 0.70 | dropped by decision (project example, label, milestone) or unified wording |
| Labels | - Other labels (`question`, `help wanted`, `good first issue`, `duplic | create-github-issue/SKILL.md (Labels) | 0.61 | dropped by decision (project example, label, milestone) or unified wording |
| Title | - State the current problem, not the fix, in the present tense, as a f | create-github-issue/SKILL.md (Title) | 0.63 | same (common Title rule); the project example was dropped (your decision) |
| Title | - Capitalise the first word (unless it is an identifier in backticks); | create-github-issue/SKILL.md (Title) | 0.78 | same (common Title, reworded) |
| Body | 1. **Location.** The file and the class or member, for example `` `src | create-github-issue/SKILL.md (Body) | 0.67 | dropped by decision (project example, label, milestone) or unified wording |
| Body | 2. **Observation.** What happens, precisely: the steps or the probe, t | create-github-issue/SKILL.md (Body) | 0.70 | dropped by decision (project example, label, milestone) or unified wording |
| Body | 3. **Scope.** Only if it changes the decision: the Node.js versions, t | create-github-issue/SKILL.md (Body) | 0.65 | dropped by decision (project example, label, milestone) or unified wording |
| Length | At most two paragraphs plus a reference line, normally no more than ab | create-github-issue/SKILL.md (Length) | 0.65 | same (unified issue length, about 150 words) |
| Example | Title: `The <member> <does the wrong thing> when <condition>` | create-github-issue/SKILL.md (Labels) | 0.56 | dropped by decision (project example, label, milestone) or unified wording |
| Example | ```markdown `src/classes/<file>.ts`, `<Class>.<member>`: <what happens | create-github-issue/SKILL.md (Body) | 0.42 | dropped by decision (project example, label, milestone) or unified wording |
| Example | (The example is a template; it states no real defect. Every statement | create-github-issue/SKILL.md (Procedure) | 0.78 | dropped by decision (project example, label, milestone) or unified wording |

## design-review

| Backup section | Rule (start) | Where it is now | Score | Verdict |
| --- | --- | --- | --- | --- |
| Design Review — xPack xpm Core Library | The rules for judging, tagging, numbering, and writing reports are in | SKILL.md (introduction) | 0.69 | moved: the common SKILL.md says to read review-common.md and project.md first |

## github-commit

| Backup section | Rule (start) | Where it is now | Score | Verdict |
| --- | --- | --- | --- | --- |
| Procedure | 2. **Identify the issue**, if any. Fixes of reported problems refer to | github-commit/SKILL.md (Procedure 2, Commits without an Issue) | 0.78 | CHANGED (your decision): every commit refers to a GitHub issue, maintenance included, unless the user explicitly decides otherwise |
| Procedure | 3. **Verify the build.** Run `npm run compile` and `npm test` (which r | github-commit/SKILL.md, project.md (Tests) | 0.69 | split: common Procedure 3 + project.md (Tests) |
| Procedure | 4. **Check consistency.** If an exported member, a type, a substitutio | project.md | 0.74 | split: project.md (Documentation Updates, Generated Files, Files Not to Commit) |
| Subject | - With an issue: `#N: ` followed by a summary in the imperative mood, | github-commit/SKILL.md (Subject) | 0.48 | CHANGED (your decision): unified commit subject rule |
| Subject | - Follow the existing history: the summary starts in lower case, has n | github-commit/SKILL.md (Subject) | 0.50 | CHANGED (your decision): unified commit subject rule (lower case, 50 characters, website: prefix) |
| Subject | - Do not add type prefixes (`fix:`, `feat:`); this repository does not | github-commit/SKILL.md (Subject) | 0.67 | same (common Subject) |
| Body | Optional for trivial changes; recommended for any fix. Separated from | github-commit/SKILL.md (Body) | 0.78 | same (common Body) |
| Release commits | Release commits are mechanical and are made by the maintainer during a | github-commit/SKILL.md (Release Commits) | 0.83 | same (common Release Commits: the procedure, `npm version` and its `postversion` script, and the subjects) |
| Example | ```text #23: <summary of the change in the imperative> <The previous b | github-commit/SKILL.md (Example) | 0.46 | dropped: a placeholder example; the common skill has its own hypothetical example |
| Example | (The example is a template; the issue number is a placeholder.) | github-commit/SKILL.md (Example) | 0.82 | dropped: with the placeholder example |
| Issue Comment | - Start with `Fixed in <short hash>`, followed by a brief explanation | github-commit/SKILL.md (Issue Comment) | 0.71 | CHANGED (your decision): short closing comment |
| Review Documents | If an item refers to the issue or to the same finding, **ask the user* | github-commit/SKILL.md (Review Documents) | 0.95 | same (common Review Documents, the unified note format) |
| Review Documents | Write the hashes in backticks, since the reports are read as files in | github-commit/SKILL.md | 0.68 | same (common Issue Comment and Review Documents) |
| Compiled output | `dist/` (the `.js`, `.d.ts`, and `.map` files) is tracked by git, so t | project.md | 0.64 | moved: github-commit/SKILL.md (Compiled Output) and project.md (Generated Files) |
| Branches | Work is committed on `development`. `master` receives merges at releas | github-commit/SKILL.md (Branches, Subject) | 0.74 | same (common Branches); the website: prefix is in the unified Subject rule |

## review-common

| Backup section | Rule (start) | Where it is now | Score | Verdict |
| --- | --- | --- | --- | --- |
| Rules Shared by the Review Skills | This file is read by the `code-review`, `design-review`, and `consiste | review-common.md (introduction) | 0.83 | reworded: the list of readers is generated per project |
| Report Files | The `Date:` line of a report gives the local time at which it was run | review-common.md (Report Files) | 0.82 | CHANGED (your decision): numbered consistency reports; the Date: line is never changed |
| Acting on an Item | 3. Change the code, keeping the tests and the TSDoc comments consisten | review-common.md, project.md | 0.79 | split: review-common.md (Acting on an Item 3-5) + project.md (Documentation Updates) |
| Acting on an Item | 4. Run `npm run compile` and `npm test` (which runs the lint first), r | review-common.md, project.md (Tests) | 0.87 | split: review-common.md (Acting on an Item 6) + project.md (Tests) |


## To decide

- The location of the release procedure, `website/docs/maintainer/`, is no longer named in `github-commit`.

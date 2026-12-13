---
name: design-review
description: 'Review the design and implementation of the whole xpm Core Library library (@xpack/xpm-lib): defects, usability for a new user (tasks done from the documentation and the typings alone), the public API, the ES module only packaging, structure, naming and consistency, simplicity, modern TypeScript usage, performance, and security. Confirm suspected defects with probe programs. Each review is fresh (the earlier reports are not read); report the problems found in a new numbered report, each with a permanent number, and suggest improvements. Use when the user asks for a "design review", an "API review", an "architecture review", a "full review" of the library, to "analyse the design", or for a review before a release.'
argument-hint: 'Optional: file or folder to review; defaults to src/ and the packaging in package.json'
---

<!--
DO NOT EDIT! Automatically generated from template file:
npm-packages-helper/templates/common/.github/skills/_xpack/design-review/SKILL-liquid.md;
put the project rules in .github/skills/project.md (all the skills) or
in .github/skills/design-review/project.md (this skill only);
see .github/skills/README.md.
-->

# Design Review — xpm Core Library

## When to Use

- The user asks for a review of the design, the architecture, or the
  implementation of the library as a whole, or of a part of it.
- Before a release, to collect the changes worth making, in
  particular those that change the contract with the users.
- After a large change to the public API or the packaging, to check
  that the design is still consistent.

This skill judges the library as a user and a maintainer meet it:
through its API, its documentation, its packaging, and its code. It
reports problems and suggests improvements; it does not change the
code, unless the user asks for that separately (see "Acting on an
Item" in `.github/skills/review-common.md`).

Related skills, with different scopes:

- `code-review`: the conventions, documentation, and correctness of a
  change (a diff, a set of commits, or a path); cheap, and run often;
- `consistency-check`: the consistency between the code, the TSDoc
  documentation, the website, the packaging, the tests, and the other
  project files.

Read first `.github/skills/review-common.md` (the rules shared by the
review skills), and then the project facts:
`.github/skills/project-defaults.md` (the defaults),
`.github/skills/project.md` (the differences of the project), and
`project.md` in this folder, if it exists. A heading that is absent from
`project.md` keeps the default; where the project facts disagree, the
later file in this list takes precedence, and the project facts take
precedence over the other files and over this one. In particular,
`project.md` in this folder lists the newcomer tasks, the reading order,
and the questions specific to this library, and the restrictions (the
deliberate decisions that must not be reported as problems), if any.

## A Fresh Review Each Time

**Each review is independent of the previous ones.** Do not read the
earlier reviews (`maintenance/docs/DESIGN-REVIEW-*.md` and
`maintenance/docs/CODE-REVIEW-*.md`), the other reports in
`maintenance/docs/` (for example the consistency checks), or the
commit messages and GitHub issues that refer to their items. Judge the
library as it is now, as if for the first time: the earlier
conclusions must not decide what is examined, what is reported, or how
it is classified. A problem that an earlier review already reported,
and that is still present, is reported again.

The only use of the earlier reports is their file names, to choose
the number of the new report. Never modify an earlier report as part
of a new review.

## Scope

If the user specifies a file or a folder, review only that (but read
whatever it depends on). Otherwise review:

- all the sources in `src/`;
- the packaging in `package.json` (`exports`, `main`, `types`, `type`,
  `engines`, `dependencies`, `devDependencies`, `scripts`) and
  `.npmignore`;
- the TypeScript configuration (`tsconfig.json` and
  `maintenance/config/tsconfig-*.json`);
- the tests, as a statement of the intended behaviour.

Do not review `node_modules/`, or `website/` (the website is
reviewed only for the claims that it makes about the API; see
"Using the Library as a Newcomer"). Do not review the generated common
files, which are produced by `generate-top-commons`.

State the scope, the branch, and the commit (`git rev-parse --short
HEAD`) at the top of the report.

## Using the Library as a Newcomer

Before reading the implementation, use the library as a new user
would, to find what makes it hard to learn and to use. This exercise
comes first: once the implementation has been read, it can no longer
be done without that knowledge.

If the agent can start a sub-agent, give the exercise to a fresh one,
with only this section (and the list of tasks of `project.md` in this
folder) as its instructions, and use its notes. Otherwise do it before
reading `src/`.

The newcomer reads only what a user sees: `README.md`, the published
typings (the `.d.ts` files of `dist/`, after `npm run compile`), and
the pages of the project website in `website/docs/` (getting started,
install, and the generated API reference).

The newcomer does not read `src/`, the tests, or the earlier reports.
For each task (listed in `project.md` in this folder; without such a
list, the five to eight tasks that a new user would attempt first, from
the installation and the first use from an ES module, a CommonJS, and a
TypeScript program, to the advanced uses), write down the steps, and
write the program in `<scratch>/newcomer/`, then run it.

For each task, record what had to be looked up and where it was found,
or not found; the places where several ways are offered for the same
thing; the places where the documentation, the typings, and the
behaviour disagree; and the terms used for one concept.

The findings go to section 2 ("Usability"). A problem whose only cause
is stale documentation goes to the incidental observations, with the
`consistency-check` skill named as the one that covers it.

## Reading the Code

Read **every** file in scope in full; do not skim and do not rely on
searches alone. Read from the entry points inwards: `package.json` and
`src/index.ts` (what is exported, and how a consumer resolves it), then
the types and the constants, then the classes and the functions that
the users call first, and the tests last, to see which behaviour is
specified, and which is not; `project.md` in this folder may give the
order for this library.

While reading, note for each member: who calls it, what it costs, and
what it does that its name does not say.

Run the tooling, and report every error and warning:

```sh
npm run compile
npm run lint
npm test
```

Check what would be published with `npm pack --dry-run`, and compare
it with the intention of `.npmignore` and of the `files` list.

## Checks

### 1. Defects

Wrong results, lost or duplicated data, exceptions, and unhandled
cases. Probe each one (see "Confirming Findings with Probes" in
`.github/skills/review-common.md`). Look in particular at the questions
listed in `project.md` in this folder, and at:

- the handling of `undefined`, `null`, empty values, and unexpected
  types, at the boundary of the API;
- the asynchronous code: promises that are not awaited, errors that are
  lost, and operations that may run twice or in the wrong order;
- the `assert()` calls: whether they remain in the published code,
  what the caller sees, and whether they validate the parameters
  completely;
- the state kept between the calls, and what happens when a method is
  called twice, out of order, or not at all.

### 2. Usability

The findings of the newcomer exercise, and:

- the clarity of the names, and of their relationship to the concepts
  of the documentation;
- whether the errors tell the caller what to do;
- the documentation in the TSDoc comments: accuracy, examples that
  work, completeness for the generated reference, and the structure of
  the comments (see `.github/skills/tsdoc-rules.md`);
- the use of the library from both module systems and from TypeScript.

### 3. Structure and layering

- The size and the responsibilities of the classes and the modules.
- The visibility of the members (`protected` versus `private`): what a
  subclass may rely on, and whether the protected surface is part of
  the contract.
- The ES module only packaging: the `exports` map (the `types`
  condition, the `default`), the `files` list, the compiled output, the
  declaration files, and the consequences for CommonJS consumers
  (`require()` of an ES module, the minimum Node.js version in
  `engines`).
- The `dependencies`: whether each one is used by `src/`, or only by the
  tests, and so belongs in `devDependencies`.
- The `engines` field against `@types/node`, the `target` and `lib` of
  the compiler, and the syntax emitted.

### 4. Naming and consistency

- Names of members, types, and files; a consistent vocabulary in the
  code, the comments, and the documentation.
- Consistency between similar members: the same treatment of
  arguments, the same documentation pattern, the same conventions.
- The use of `any`, and of the exported type names.

### 5. Simplicity and duplication

- Near-identical members or functions: whether the repetition is
  justified or removable without changing the behaviour.
- Code that is not needed, state that can be derived, and paths that
  can never be taken.

### 6. Modern TypeScript

- The compiler options against the current practice (`strict`,
  `exactOptionalPropertyTypes`, and the others in
  `maintenance/config/tsconfig-common.json`), and the TypeScript version
  pinned in `devDependencies` against the syntax that the code could
  use.
- Static members used as mutable global state: whether they are
  `readonly`, `as const`, or modifiable by a consumer.
- String unions and separate maps of values that can drift apart.
- Parameter objects typed inline, and the use of `assert` for argument
  validation instead of type guards.

### 7. Performance and resources

- The cost of the work done when it is not needed (formatting,
  allocations, file system accesses).
- The memory kept alive, and the work repeated on each call.
- The cost of loading the module, and the size of the package.

Measure, do not guess: write a probe that repeats the operation many
times, and report the time.

### 8. Security

- The handling of untrusted input: paths, file contents, environment
  variables, and strings that reach a shell, a template engine, or a
  terminal (control sequences, injection).
- Prototype pollution, and getter side effects, when objects from the
  input are merged or formatted.
- The supply chain: the dependencies, the lock file, the scripts that
  run on install or publish, and the files published in the package.

### 9. Incidental observations

Everything noticed that belongs to another category, or to another
skill, with the skill named.

### 10. Reviewed and found sound

Record the areas checked and found sound, so that the next review
knows what was covered.

## Judging Findings and Numbering

Follow "Judging Findings" and "Numbering" in
`.github/skills/review-common.md`.

## Report

Write the report to a new file, `maintenance/docs/DESIGN-REVIEW-<n>.md`
(see "Report Files" in `.github/skills/review-common.md`):

```markdown
# Design review

Date: <YYYY-MM-DD HH:MM>, on branch `<branch>`, commit `<hash>`.

Scope: <files and packaging reviewed>.

Method: <how the code was read, the number of files and lines, the
tooling results, how the probes were built, and who did the newcomer
exercise (a sub-agent, or the reviewer before reading the code)>.

Independence: the earlier reports in `maintenance/docs/`, and the
commits and issues that refer to them, were deliberately not
consulted.

Summary: <n> problems. <The most serious problems, by number, and the suggested
order of work: defects first, then non-breaking clean-ups, then the
breaking changes, grouped for one major release.>

<the meaning of the tags [breaking], [internal], and [confirmed]>

## 1. Defects

- **#1 — <short title>.** **[breaking]** **[confirmed]**
  `<file>` lines <n> to <m>: <what is wrong, the evidence, and the
  suggested change>

## 2. Usability

## 3. Structure and layering

## 4. Naming and consistency

## 5. Simplicity and duplication

## 6. Modern TypeScript

## 7. Performance and resources

## 8. Security

## 9. Incidental observations

## 10. Reviewed and found sound

- <parts checked without problems>
```

## Procedure

1. Determine the scope, and the number of the new report (from the
   file names only; do not read the earlier reports).
2. Do the newcomer exercise, or start the sub-agent that does it,
   before reading anything else.
3. Run the tooling (compile, lint, test, `npm pack --dry-run`).
4. Read every file in scope in the order given, noting suspected
   problems with their file and line.
5. Write probes for every suspected defect that can be probed, and
   reproduction steps for the others; record the outcome.
6. Classify, tag, and number the findings, including those of the
   newcomer exercise; check them against the restrictions, if any.
7. Write the report to the new file, and check the numbering.
8. Give the user a short summary: the counts, the most serious
   problems by number, and the decisions needed. Do not change the
   code unless asked.

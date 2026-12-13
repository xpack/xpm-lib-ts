# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code)
when working with code in this repository.
It includes the rules common to all projects; the project-specific
rules are in `.claude/project.md`:

@.claude/project.md

<!--
DO NOT EDIT! Automatically generated from template file:
npm-packages-helper/templates/common/CLAUDE-liquid.md.
-->

## Project Overview

This is the **xpm Core Library** project, part of
the xPack Reproducible Build Framework.

## General

- Avoid sycophantic behaviour; for all conversation, never soften criticism
  to protect the person's ego.
- If something has a flaw, say so directly.
- When the meaning of a question is uncertain, say so and ask questions
  rather than guess.
- When multiple valid answers are possible, say so and ask questions to
  identify the most appropriate one, rather than assuming a single
  correct answer.
- This applies to every response.
- Avoid running `find /` commands that search the entire filesystem, as
  this always times out.

## Language and Tone

- Use British English spelling and grammar (e.g., "behaviour", "colour",
  "organise", "analyse", "favour", "initialise", etc.).
- Maintain a professional and formal tone in all generated content.
- Avoid colloquialisms, slang, or informal expressions.
- Avoid humour, jokes, or casual remarks.
- Use clear, precise, and professional language appropriate for technical
  documentation.
- Avoid contractions (e.g., use "do not" instead of "don't").
- Use the Oxford comma in lists for clarity.
- Maintain consistency in terminology throughout the codebase.
- Prefer "folder" to "directory".

## TypeScript Code Style

- Follow the existing ESLint TypeScript conventions (the rules defined
  by the `typescript-eslint` and Prettier projects).
- Use consistent formatting and naming conventions, based on the
  Prettier and ESLint configurations.
- For TypeScript and JavaScript, the naming convention is camelCase.

## Documentation

- Add comprehensive TSDoc comments accepted by API Extractor.
- Document all classes, methods, properties, parameters, and return
  types.
- Document private and protected members as well.
- Keep the line length below 80 characters.
- If the code already includes documentation, review and possibly
  improve it.
- Preserve the `// eslint-disable-next-line` comments when present.
- Use `@remarks` for additional detailed notes or explanations within
  TSDoc comments; place it after the summary and before any tags.
- Use `@param` and `@returns` tags appropriately in TSDoc comments;
  place the `@param` tags immediately after the summary and before
  `@returns`.
- Use `@throws {@link ExceptionName}` for exceptions, and place these
  tags after `@returns`.
- Precede the `@throws` tags with an empty line, and place the
  description on the next line.
- Do not document the exceptions thrown by assertions.
- Do not add `@public` or `@internal` tags.
- When writing lists in TSDoc `@remarks` comments, use the HTML `<ol>`
  and `<li>` tags for ordered lists, and the `<ul>` and `<li>` tags for
  unordered lists.
- Inside HTML lists, do not use the Markdown syntax for bold or
  italics; use the `<b>` and `<i>` HTML tags instead.
- Inside HTML lists, do not use the Markdown syntax for code; use the
  `<code>` HTML tags instead.
- Inside HTML lists, do not use the `{@link name}` syntax for links;
  use the `<code>` HTML tags instead.
- Outside HTML lists, use the Markdown syntax for code (`code`) and
  links (`{@link name}`).
- In the `@remarks` section, first explain why the method or property
  is useful, then explain how to use it, and finally provide any
  additional notes or details.

## Folder Structure

- `/src`: contains the TypeScript source code.
- `/tests`: contains the test suites and test cases.
- `/templates`: contains any template files used for code generation
  or project scaffolding.

## Reviews

When asked for one of the following reviews, follow the separate
instructions of the corresponding skill:

- a design review, or an API review:
  `.github/skills/design-review/SKILL.md`;
- a code review: `.github/skills/code-review/SKILL.md`;
- a website review: `.github/skills/website-review/SKILL.md`;
- a review of the API reference pages:
  `.github/skills/website-api-review/SKILL.md`;
- a consistency check: `.github/skills/consistency-check/SKILL.md`.

The review skills share the rules in `.github/skills/review-common.md`,
and all the skills read the facts of this project in
`.github/skills/project-defaults.md` (the defaults) and in
`.github/skills/project.md` (the differences of the project). Most
skills are generated from the `npm-packages-helper` templates
(`npm run generate-top-commons`), so the project-specific rules go in
`.github/skills/project.md`, or in a `project.md` file in the folder of
the skill, never in a generated `SKILL.md` (see
`.github/skills/README.md`).

## Git Commits

- When asked to commit, or to write a commit message, follow the separate
  instructions in `.github/skills/github-commit/SKILL.md`, which cover the
  commit message format, the GitHub issue references, and the closing
  comment of the GitHub issue.
- Do not commit without user review and approval.

## Issues

- When asked to open an issue, follow the separate instructions in
  `.github/skills/create-github-issue/SKILL.md`.
- After a commit with a `Fixes #N` trailer is pushed, add the closing
  comment to that GitHub issue, as described in
  `.github/skills/github-commit/SKILL.md` ("Issue Comment").

## Verbal Questions

When more input from the user is required, first ask a short version
of the question aloud, with the macOS `say` program, and only then show
the full question in the chat window (in the text of the reply, or in a
question dialog), so that the spoken question draws the attention of
the user before the text appears.

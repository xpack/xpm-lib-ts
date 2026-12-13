# Project Facts for the Skills — xpm Core Library

This file is owned by the project; it was created once from the
template `npm-packages-helper/templates/first-time/.github/skills/project-liquid.md`, and it is never regenerated.

The skills in `.github/skills/` read the facts of the project from
`.github/skills/project-defaults.md` (generated, with the defaults for
the organisation and the project) and from this file. Add below, under
the same heading, only what differs from the default: the text of a
heading extends the default, or overrides it where the two disagree (a
heading that says "None", or "Not applicable", removes the default). A
heading that is absent keeps the default. The headings are: Tests,
Probes, Generated Files, Files Not to Commit, Review Documents, Breaking Changes, Documentation Updates, and Paths
(see `.github/skills/README.md`).

A skill folder may also have its own `project.md`, for the rules of that
skill only; it takes precedence over this file.

## Tests

- Run `npm test` (which compiles, type checks the tests, lints, and
  checks the coverage); it must pass.
- A defect fix needs a new test in `tests/tap/` (in the file that
  mirrors the changed source file) that fails without the fix, and the
  100% coverage thresholds in `.taprc` must still hold.
- Changes limited to `website/` or to the generated common files do not
  need the library tests; say so.

## Probes

1. Run `npm run compile`, so that `dist/` is current.
2. Write an ES module probe (`.mjs`) that imports the library by the
   absolute path of `dist/index.js`. The package is ES module only;
   there is no CommonJS entry point.
3. Build the inputs in memory (a `package.json` object, an `xpack`
   section, a minimal `Context`), or use the folders in
   `tests/fixtures/`; pass a `Logger` from `@xpack/logger` created with
   the level `silent` or `debug`, as the case requires. For file system
   behaviour, work in a new folder under the scratchpad.
4. Run the probe with `node`, and keep the output as the evidence.

Do not use `ts-node` or edit the sources to build a probe. For a
suspected defect that the existing tests could show, prefer reading
`tests/tap/` and running the single test (see `CLAUDE.md`).

## Generated Files

- `website/docs/api/` and `website/tsdoc/` are generated from the TSDoc
  comments by `npm run generate-website-tsdoc`, run in `website/`.
- Some properties of `package.json` are merged from the helper templates
  (see `maintenance/docs/README-TOP-COMMONS.md`).

## Files Not to Commit

- The `*.tgz` files (they are ignored).
- `dist/`, together with source changes (see "Compiled Output" in
  `github-commit/SKILL.md`).

## Review Documents

- The reports of the review skills, in `maintenance/docs/`; the earlier
  code review is the unnumbered `CODE-REVIEW.md`, which counts as the
  first one.
- The formats of the notes are those of "Review Documents" in
  `github-commit/SKILL.md`.

## Breaking Changes

The contract with the users of the library (xpm itself and the xpm
enabled projects that import it): the names exported by
`src/index.ts`, the signatures and behaviour of the exported classes
and functions (including the two-phase `initialise()` protocol), the
shape of the types in `src/types/`, the names and values of the
substitution variables (`env`, `os`, `path`, `package`, `properties`,
`configuration`, `matrix`), the Liquid filters, the inheritance and
matrix expansion rules, the error classes and their messages that
callers match, the `xpack` JSON properties that are accepted, the
`exports` map and the files shipped in the package, or the minimum
supported Node.js version.

## Documentation Updates

- The hand-written website pages are mainly in the `_project/` folders
  under `website/docs/`.

- Keep the TSDoc comments consistent with the code (see
  `.github/skills/tsdoc-rules.md`).
- If an exported member, a type, a substitution variable, or the
  packaging changed, the TSDoc comments, the tests, `src/README.md`,
  and the website pages that describe it must be updated in the same
  commit.
- Skip `website/docs/api/` (generated) and the files that start with a
  `DO NOT EDIT!` header.

## Paths

- The source files may be cited from `src/` (for example
  `classes/actions.ts`), when the context is unambiguous.

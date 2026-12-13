# consistency-check — xpm Core Library

The rules of this skill that are specific to this project. This file is
owned by the project, and it is never regenerated; it extends the
generated `SKILL.md` in this folder, and takes precedence over it where
they differ.

## Scope

If the user specifies a folder, check only that folder. Otherwise check
the whole project, excluding `node_modules/`, `.git/`, `.tap/`,
`coverage/`, `*.tgz` files, and the `node_modules/`, `build/`, and
`.docusaurus/` folders under `website/`. `dist/` is checked only
against the sources (see below).

## Generated and Special Files

- `dist/` is compiled output, but it is tracked by git (although
  `.gitignore` lists `*.d.ts` and `*.js.map`). Check that it is not
  stale: after `npm run compile`, `git status --short dist` must show
  no changes; report stale or missing files once, as a single item.

- `src/README.md`, `tests/README.md`, `tests/CODE-REVIEW.md`, and `tests/tap/README.md` are reference
  material that may describe scripts, files, or line counts that no
  longer match; verify what they claim, and report the differences
  once per file.

- `xpack-xpm-lib-*.tgz` in the root is an `npm pack` archive; report
  it as a stray file if it does not match the current version.

- `README-long.md`, `README-MAINTAINER.md`, and `TODO.md`, in
  `maintenance/docs/`, are not part of the npm package; check their claims
  like any other documentation.

## 1. Functional consistency

- **Entry points:** `main`, `typings`, and the `exports` map in
  `package.json` point to files that exist after `npm run compile`;
  `"type"` is `"module"`; `src/index.ts` exports every source file
  that is meant to be public (compare with the files in `src/`) and
  everything that the documentation describes.

- **Build:** `tsconfig.json`, `tests/tsconfig.json`, and
  `maintenance/config/tsconfig-common.json`,
  `tsconfig-declarations.json`, and
  `maintenance/config/tsconfig-tests.json` agree on the included folders, the
  module system, and the output folder (`dist`); the `clean` script
  removes what the build creates; the `compile-watch` script refers to
  an existing project.

- **Scripts:** every script that the documentation or the workflows
  refer to exists, and the examples in `src/README.md` use the real
  script names (for example `compile-clean`, `watch`, and `lint-fix`
  do not exist here: `clean`, `compile-watch`, and `fix` do); scripts
  that refer to missing files or packages are reported. The `test-one`
  script takes the test file as an argument.

- **Lint:** `npm run lint` passes; `maintenance/config/eslint.config.js`
  and `maintenance/config/.prettierrc.json` match the style stated in
  `CLAUDE.md` and `.claude/project.md`.

- **Tests:** `npm test` passes with the 100% thresholds of `.taprc`;
  the `files` pattern covers the test files; the tests mirror `src/`
  (each source file has a test file, and the folder layout of
  `tests/tap/` follows `src/`); the mapping in `tests/coverage-map.js`
  resolves each test to an existing source file; the fixtures in `tests/fixtures/` are all used.

- **Dependencies:** `dependencies` and `devDependencies` are the ones
  that `src/` and `tests/` actually import (for example, `liquidjs`
  appears in both lists; the `@types/*` packages match the runtime
  dependencies that are used); `engines.node`, `@types/node`, and the
  compiler `target` are mutually compatible; the Node versions in
  `githubActionsNodeVersions` in
  `maintenance/config/top-templates.json` match `engines`;
  `package-lock.json` matches `package.json`.

- **Packaging:** `.npmignore` excludes the development files (`src/`
  is shipped deliberately, see `files`; `tests/`, `website/`,
  `maintenance/`, `.github/`, and `.claude/` are not) and
  keeps what the package needs; check with `npm pack --dry-run`.

- **Website:** the version, the install instructions, the examples, the
  API names, and the links in `website/docs/` and `website/src/` match
  `package.json` and the code; the generated API reference
  (`website/docs/api/`, `website/tsdoc/`) matches the exported API;
  the releases pages cover the current version.

## 2. Documentation

- `README.md` (the badges, the version and the tag in the source link,
  the description);

- the READMEs and review notes in `src/`, `tests/`, and `tests/tap/`;

- `CHANGELOG.md` (releases and dates in order; hashes that exist; the
  link to the issues points to this repository, `xpack/xpm-lib-ts`);

## 3. Names

- Source and test file names are lower-case words separated by dashes,
  match their content, and tests mirror the name of the source file
  that they cover; the file header comment matches the file; the
  names in the file listing of `src/README.md` exist.

- Stray, duplicated, or unused files (for example `.tgz` archives in
  the root, `.DS_Store`, empty placeholder files, unused exports).
